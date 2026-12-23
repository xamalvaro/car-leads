import { createHash, randomBytes } from "node:crypto";
import { getApps, initializeApp } from "firebase-admin/app";
import { getFirestore, type Firestore, type Transaction } from "firebase-admin/firestore";

/** The secret half of a sign-in link or session. The database only gets its hash. */
export function newToken() {
  return randomBytes(32).toString("base64url");
}

export function hashToken(token: string) {
  return createHash("sha256").update(token).digest("hex");
}

/**
 * The Firestore database. Firebase tells a hosted site which one is its own. On your
 * computer, FIRESTORE_EMULATOR_HOST points at the local one.
 *
 * It skips firestore.rules, which shut out everyone else, so reach a dealer's data
 * through ./access, which checks who is asking.
 */
export function database(): Firestore {
  return getFirestore(getApps()[0] ?? initializeApp());
}

/**
 * Saves everything in `work` together, or nothing if it throws. When someone else
 * changes the same thing at that moment, Firestore runs `work` again.
 */
export function inTransaction<T>(work: (transaction: Transaction) => Promise<T>): Promise<T> {
  return database().runTransaction(work, { maxAttempts: 10 });
}
