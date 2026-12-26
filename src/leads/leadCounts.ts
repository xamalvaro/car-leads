import { Timestamp } from "firebase-admin/firestore";
import { adminOnly } from "@/database/access";
import { dealers, leadsOf } from "@/database/collections";
import { californiaDay } from "./californiaDay";
import { leadsPerWeek } from "./leadsPerWeek";

const HOUR = 60 * 60 * 1000;
/** Reading more would cost more, for a dealer who has clearly stopped looking. */
const MOST_READ = 200;

/** Numbers and times only. The admin never sees who the shoppers are. */
export type LeadCounts = {
  thisWeek: number;
  stillNew: number;
  /** When the lead that has waited longest came in. Null if none is new. */
  oldestNew: Date | null;
  /** Not every new lead was looked at, so one may have waited even longer. */
  maybeOlder: boolean;
};

/** For the admin: how many leads each dealer got, and how many are still waiting. */
export async function leadCounts(
  session: string,
  dealerIds: string[],
  now = new Date(),
): Promise<LeadCounts[]> {
  await adminOnly(session);
  const weekStart = Timestamp.fromDate(startOfWeek(now));
  return Promise.all(
    dealerIds.map(async (dealerId) => {
      const leads = leadsOf(dealers().doc(dealerId));
      const stillNew = leads.where("status", "==", "new");
      // The oldest one is picked here, because having the database sort them by time
      // needs an index of its own. Nothing but the times leaves the database.
      const [thisWeek, waiting] = await Promise.all([
        leads.where("createdAt", ">=", weekStart).count().get(),
        stillNew.select("createdAt").limit(MOST_READ).get(),
      ]);
      const cameIn = waiting.docs.map((lead) => (lead.get("createdAt") as Timestamp).toMillis());
      const all =
        waiting.size < MOST_READ ? waiting.size : (await stillNew.count().get()).data().count;
      return {
        thisWeek: thisWeek.data().count,
        stillNew: all,
        oldestNew: cameIn.length ? new Date(Math.min(...cameIn)) : null,
        maybeOlder: all > waiting.size,
      };
    }),
  );
}

/** Midnight in Southern California on the day this week started in `leadsPerWeek`. */
function startOfWeek(now: Date): Date {
  const { monday } = leadsPerWeek([], now).at(-1)!;
  const date = monday.toISOString().slice(0, 10);
  // Seven hours behind UTC in summer, eight in winter.
  const summer = new Date(monday.getTime() + 7 * HOUR);
  return californiaDay(summer) === date ? summer : new Date(monday.getTime() + 8 * HOUR);
}
