import { Timestamp } from "firebase-admin/firestore";
import { adminOnly } from "@/database/access";
import { dealers, leadsOf, type LeadDocument } from "@/database/collections";
import { californiaDay } from "./californiaDay";
import { isWaiting, WAITING_FIELDS } from "./leads";
import { leadsPerWeek } from "./leadsPerWeek";

const HOUR = 60 * 60 * 1000;
/** Reading more would cost more, for a dealer who has clearly stopped looking. */
const MOST_READ = 200;

/** Numbers and times only. The admin never sees who the shoppers are. */
export type LeadCounts = {
  thisWeek: number;
  /** How many leads nobody has answered. */
  waiting: number;
  /** When the one that has waited longest came in. Null if none is waiting. */
  waitingSince: Date | null;
  /** Not every new lead was looked at, so more may be waiting, and longer. */
  maybeMore: boolean;
};

/** For the admin: how many leads each dealer got, and how many nobody has answered. */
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
      // The oldest one is picked here, because having the database sort them by time
      // needs an index of its own. One more than we look at says whether there are more.
      const [thisWeek, stillNew] = await Promise.all([
        leads.where("createdAt", ">=", weekStart).count().get(),
        leads
          .where("status", "==", "new")
          .select("createdAt", ...WAITING_FIELDS)
          .limit(MOST_READ + 1)
          .get(),
      ]);
      const cameIn = stillNew.docs
        .slice(0, MOST_READ)
        .map((lead) => lead.data() as Pick<LeadDocument, "createdAt" | (typeof WAITING_FIELDS)[number]>)
        .filter(isWaiting)
        .map(({ createdAt }) => createdAt.toMillis());
      return {
        thisWeek: thisWeek.data().count,
        waiting: cameIn.length,
        waitingSince: cameIn.length ? new Date(Math.min(...cameIn)) : null,
        maybeMore: stillNew.size > MOST_READ,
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
