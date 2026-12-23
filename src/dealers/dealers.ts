import { FieldValue } from "firebase-admin/firestore";
import { adminOnly, ownDealerOnly } from "@/database/access";
import { dealers, people, type DealerDocument } from "@/database/collections";
import { inTransaction } from "@/database/database";
import type { Language } from "@/language/language";
import type { NewDealer } from "./newDealer";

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

/** Saves a dealer and the first person who signs in for it. */
export async function addDealer(
  session: string,
  { name, email, zipCodes, languages }: NewDealer,
): Promise<"added" | "emailTaken"> {
  await adminOnly(session);
  const dealer = dealers().doc();
  const person = people().doc(email);
  return inTransaction(async (transaction) => {
    if ((await transaction.get(person)).exists) return "emailTaken";
    const now = FieldValue.serverTimestamp();
    transaction.create(dealer, {
      name,
      paused: false,
      zipCodes: [...zipCodes].sort(),
      languages: [...languages].sort(),
      createdAt: now,
      waitingSince: now,
    });
    transaction.create(person, { role: "dealer", dealerId: dealer.id, createdAt: now });
    return "added";
  });
}

/** Pauses a dealer, so it gets no new leads, or lets it get leads again. */
export async function setPaused(session: string, dealerId: string, paused: boolean) {
  await adminOnly(session);
  // Fails if there is no such dealer.
  await dealers().doc(dealerId).update({ paused });
}
