import { Timestamp } from "firebase-admin/firestore";
import { signedInPerson } from "@/database/access";
import { people, sessions, signInLinks } from "@/database/collections";
import { hashToken, inTransaction, newToken } from "@/database/database";
import { isSignInEmail } from "./email";

export type User = { email: string; role: "admin" | "dealer" };

const MINUTE = 60 * 1000;
const DAY = 24 * 60 * MINUTE;
const MOST_LINKS = 5;

/**
 * Makes a sign-in link, or null if nobody has this email or they already have five
 * links that still work. Send it only to the email returned here: what was typed can
 * be a look-alike, which toLowerCase() turns into someone else's.
 */
export async function createSignInLink(
  typedEmail: string,
): Promise<{ email: string; token: string } | null> {
  const email = typedEmail.trim().toLowerCase();
  if (!isSignInEmail(email)) return null;

  const token = newToken();
  const person = people().doc(email);
  const made = await inTransaction(async (transaction) => {
    if (!(await transaction.get(person)).exists) return false;
    const links = await transaction.get(signInLinks().where("email", "==", email));
    const now = Date.now();
    const working = links.docs.filter((link) => link.data().expiresAt.toMillis() > now);
    if (working.length >= MOST_LINKS) return false;
    transaction.create(signInLinks().doc(hashToken(token)), {
      email,
      expiresAt: Timestamp.fromMillis(now + 15 * MINUTE),
    });
    return true;
  });
  return made ? { email, token } : null;
}

/**
 * Swaps a link's token for a new session. Null if the link was used or is too old.
 * The link is deleted in the same step, so it works only once.
 */
export async function startSession(linkToken: string): Promise<string | null> {
  const session = newToken();
  const link = signInLinks().doc(hashToken(linkToken));
  const worked = await inTransaction(async (transaction) => {
    const saved = (await transaction.get(link)).data();
    const now = Date.now();
    if (!saved || saved.expiresAt.toMillis() <= now) return false;
    transaction.delete(link);
    transaction.create(sessions().doc(hashToken(session)), {
      email: saved.email,
      expiresAt: Timestamp.fromMillis(now + 30 * DAY),
    });
    return true;
  });
  return worked ? session : null;
}

export async function endSession(session: string): Promise<void> {
  await sessions().doc(hashToken(session)).delete();
}

export async function userOf(session: string): Promise<User | null> {
  const person = await signedInPerson(session);
  return person && { email: person.email, role: person.role };
}
