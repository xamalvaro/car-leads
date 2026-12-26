import type { DocumentReference } from "firebase-admin/firestore";
import { dealers, people, sessions, type DealerDocument, type PersonDocument } from "./collections";
import { hashToken } from "./database";

/** The person whose session this is. Null if it ended, is too old or never existed. */
export async function signedInPerson(
  session: string,
): Promise<(PersonDocument & { email: string }) | null> {
  const saved = (await sessions().doc(hashToken(session)).get()).data();
  if (!saved || saved.expiresAt.toMillis() <= Date.now()) return null;
  const person = (await people().doc(saved.email).get()).data();
  return person ? { ...person, email: saved.email } : null;
}

/**
 * The signed-in person's own dealer, and the only way to a dealer's leads. They are
 * kept inside it, so forgetting a filter still shows nothing of another dealer.
 */
export async function ownDealerOnly(session: string): Promise<DocumentReference<DealerDocument>> {
  const person = await signedInPerson(session);
  if (person?.role !== "dealer") throw new Error("Only for a signed-in dealer");
  return dealers().doc(person.dealerId);
}

/** Stops anyone but the admin. */
export async function adminOnly(session: string): Promise<void> {
  if ((await signedInPerson(session))?.role !== "admin") throw new Error("Only for the admin");
}
