import { FieldValue } from "firebase-admin/firestore";
import { adminOnly, ownDealerOnly } from "@/database/access";
import { dealers, people, type DealerDocument } from "@/database/collections";
import { inTransaction } from "@/database/database";
import type { Language } from "@/language/language";
import { accessOf } from "@/signIn/signIn";
import { changesTo, type Change, type DealerDetails } from "./newDealer";

export type Dealer = {
  id: string;
  name: string;
  paused: boolean;
  zipCodes: string[];
  languages: Language[];
  emails: string[];
};

type OwnDealer = Pick<Dealer, "name" | "paused" | "zipCodes" | "languages">;

const readDealer = ({ name, paused, zipCodes, languages }: DealerDocument): OwnDealer => ({
  name,
  paused,
  zipCodes,
  languages,
});

/** Every dealer, for the admin. */
export async function listDealers(session: string): Promise<Dealer[]> {
  await adminOnly(session);
  const [saved, users] = await Promise.all([
    dealers().orderBy("createdAt").get(),
    people().where("role", "==", "dealer").get(),
  ]);
  const emails = new Map<string, string[]>();
  // Firestore lists them by ID, which is the email.
  for (const user of users.docs) {
    const dealerId: string = user.get("dealerId");
    emails.set(dealerId, [...(emails.get(dealerId) ?? []), user.id]);
  }
  return saved.docs
    .map((dealer) => ({
      id: dealer.id,
      ...readDealer(dealer.data()),
      emails: emails.get(dealer.id) ?? [],
    }))
    .sort((a, b) => a.name.localeCompare(b.name, "en"));
}

/** The signed-in dealer user's own dealer. */
export async function ownDealer(session: string): Promise<OwnDealer> {
  const dealer = (await (await ownDealerOnly(session)).get()).data();
  if (!dealer) throw new Error("This person's dealer is missing");
  return readDealer(dealer);
}

/** Whether another dealer has this name already. Capital letters make no difference. */
export async function isNameUsed(
  session: string,
  name: string,
  exceptDealerId?: string,
): Promise<boolean> {
  await adminOnly(session);
  const { docs } = await dealers().select("name").get();
  return docs.some(
    (dealer) =>
      dealer.id !== exceptDealerId && dealer.get("name").toLowerCase() === name.toLowerCase(),
  );
}

/**
 * Which of these ZIP codes would have no active dealer left without this one. None if
 * this dealer is paused, because then it changes nothing for shoppers.
 */
export async function onlyServedBy(
  session: string,
  dealerId: string,
  zipCodes?: string[],
): Promise<string[]> {
  await adminOnly(session);
  const { docs } = await dealers().where("paused", "==", false).select("zipCodes").get();
  const served = (dealer: (typeof docs)[number]): string[] => dealer.get("zipCodes");
  const own = docs.filter(({ id }) => id === dealerId).flatMap(served);
  const others = new Set(docs.filter(({ id }) => id !== dealerId).flatMap(served));
  return own.filter((zip) => !others.has(zip) && (!zipCodes || zipCodes.includes(zip))).sort();
}

/** Emails that already sign in, so they cannot be given to a dealer. */
type EmailsTaken = { emailsTaken: string[] };

/** Saves a dealer and the people who sign in for it. */
export async function addDealer(
  session: string,
  { name, emails, zipCodes, languages }: DealerDetails,
): Promise<"added" | EmailsTaken> {
  await adminOnly(session);
  const dealer = dealers().doc();
  const newPeople = emails.map((email) => people().doc(email));
  return inTransaction(async (transaction) => {
    const taken = (await transaction.getAll(...newPeople)).filter(({ exists }) => exists);
    if (taken.length) return { emailsTaken: taken.map(({ id }) => id) };
    const now = FieldValue.serverTimestamp();
    transaction.create(dealer, {
      name,
      paused: false,
      zipCodes: [...zipCodes].sort(),
      languages: [...languages].sort(),
      createdAt: now,
      waitingSince: now,
    });
    for (const person of newPeople) {
      transaction.create(person, { role: "dealer", dealerId: dealer.id, createdAt: now });
    }
    return "added";
  });
}

/**
 * Saves what was changed between `before`, as the form opened, and `after`. Anything else
 * stays as it is now, so it cannot undo someone else's newer change. An email that is
 * taken off cannot sign in any more, and whoever is signed in with it is out at once.
 */
export async function changeDealer(
  session: string,
  dealerId: string,
  before: DealerDetails,
  after: DealerDetails,
): Promise<"saved" | "changedMeanwhile" | EmailsTaken> {
  await adminOnly(session);
  const changes = changesTo(before, after);
  const dealer = dealers().doc(dealerId);
  return inTransaction(async (transaction) => {
    const [saved, ownPeople] = await Promise.all([
      transaction.get(dealer),
      transaction.get(people().where("dealerId", "==", dealerId)),
    ]);
    const now = saved.data();
    if (!now) throw new Error("There is no such dealer");

    const own = ownPeople.docs.map(({ id }) => id);
    const emails = apply(changes.emails, own);
    const added = emails.filter((email) => !own.includes(email));
    const removed = own.filter((email) => !emails.includes(email));
    const addedPeople = added.map((email) => people().doc(email));
    const taken = added.length
      ? (await transaction.getAll(...addedPeople)).filter(({ exists }) => exists)
      : [];
    if (taken.length) return { emailsTaken: taken.map(({ id }) => id) };

    const zipCodes = apply(changes.zipCodes, now.zipCodes);
    const languages = apply(changes.languages, now.languages);
    const newName = changes.name !== null && changes.name !== now.name;
    // Two people changed the name, or together they took away the last of something.
    if (newName && now.name !== before.name) return "changedMeanwhile";
    if (!emails.length || !zipCodes.length || !languages.length) return "changedMeanwhile";

    const access = await accessOf(transaction, removed);
    // With only an email changed this is empty, which Firestore refuses.
    const fields = {
      ...(newName && { name: after.name }),
      ...(isChange(changes.zipCodes) && { zipCodes }),
      ...(isChange(changes.languages) && { languages }),
    };
    if (Object.keys(fields).length) transaction.update(dealer, fields);
    for (const person of addedPeople) {
      transaction.create(person, {
        role: "dealer", dealerId, createdAt: FieldValue.serverTimestamp(),
      });
    }
    for (const email of removed) transaction.delete(people().doc(email));
    for (const token of access) transaction.delete(token);
    return "saved";
  });
}

const isChange = ({ added, removed }: Change<string>) => added.length + removed.length > 0;

/** A list as it is now, with only this change made to it. */
function apply<T extends string>({ added, removed }: Change<T>, now: T[]): T[] {
  return [...new Set([...now, ...added])].filter((one) => !removed.includes(one)).sort();
}

/** Pauses a dealer, so it gets no new leads, or lets it get leads again. */
export async function setPaused(session: string, dealerId: string, paused: boolean) {
  await adminOnly(session);
  // Fails if there is no such dealer.
  await dealers().doc(dealerId).update({ paused });
}
