import { createHmac } from "node:crypto";
import { Timestamp } from "firebase-admin/firestore";
import { attempts } from "@/database/collections";
import { inTransaction } from "@/database/database";
import { requiredSetting } from "@/database/settings";

const HOUR = 60 * 60 * 1000;
const DAY = 24 * HOUR;

/** Hides who it is, also from someone who can read the database. */
export function hash(who: string) {
  return createHmac("sha256", requiredSetting("LIMITS_SECRET")).update(who).digest("hex");
}

/** Counts one more attempt, and says whether it is within the limit. */
async function allowAttempt(who: string, most: number, period: number): Promise<boolean> {
  const document = attempts().doc(hash(who));
  return inTransaction(async (transaction) => {
    const saved = (await transaction.get(document)).data();
    const now = Date.now();
    const recent = (saved?.madeAt ?? []).filter((moment) => moment.toMillis() > now - period);
    if (recent.length >= most) return false;
    transaction.set(document, {
      madeAt: [...recent, Timestamp.fromMillis(now)],
      expiresAt: Timestamp.fromMillis(now + period),
    });
    return true;
  });
}

/**
 * Counts a request, and says whether it may go on. Many shoppers can share one
 * phone company address, so that limit is the wider one.
 */
export async function allowRequest(sender: string, contact: string): Promise<boolean> {
  return (
    (await allowAttempt(`sender ${sender}`, 20, HOUR)) &&
    (await allowAttempt(`contact ${contact}`, 5, DAY))
  );
}
