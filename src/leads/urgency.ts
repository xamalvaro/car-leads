import type { Language } from "@/language/language";
import { fill, type Words } from "@/words/words";
import { askedFor } from "./askedFor";
import type { Lead } from "./leads";
import { isOpen } from "./status";

type Urgent = Pick<
  Lead,
  "status" | "waiting" | "timing" | "request" | "contactMethod" | "visitDay" | "receivedAt"
>;

/**
 * The most urgent first: a visit day that passed without an answer, then a visit coming up.
 * Then the other leads nobody has answered, those who need a car this week or have to be
 * asked for their day before the rest. Then the ones who got an answer, then the ones
 * already reached. The finished ones are last. Among equals, the soonest visit or the
 * longest wait is first.
 */
export function byUrgency<T extends Urgent>(leads: T[], now = new Date()): T[] {
  const inTurn = leads.map((lead) => {
    const { kind, day, coming, passed } = askedFor(lead, now);
    const { status, waiting, timing } = lead;
    const turn = () => {
      if (!isOpen(status)) return 6;
      if (waiting && passed) return 0;
      // Someone who only got cars has not said yet that they still want to come.
      if (coming && (waiting || status === "reached")) return 1;
      if (waiting) return timing === "thisWeek" || (kind === "visit" && !day) ? 2 : 3;
      return status === "new" ? 4 : 5;
    };
    return { lead, turn: turn(), visit: (coming && isOpen(status) && day) || "none" };
  });
  return inTurn
    .sort(
      (a, b) =>
        a.turn - b.turn ||
        // A digit comes before "none".
        a.visit.localeCompare(b.visit) ||
        a.lead.receivedAt.getTime() - b.lead.receivedAt.getTime(),
    )
    .map(({ lead }) => lead);
}

/** How long ago, in the largest unit that still says enough, such as "3 hours". */
export function timeSince(moment: Date, language: Language, now = new Date()) {
  const minutes = Math.max(1, Math.floor((now.getTime() - moment.getTime()) / 60_000));
  const [count, unit] =
    minutes < 60
      ? [minutes, "minute"]
      : minutes < 48 * 60
        ? [Math.floor(minutes / 60), "hour"]
        : [Math.floor(minutes / (24 * 60)), "day"];
  return new Intl.NumberFormat(`${language}-US`, { style: "unit", unit, unitDisplay: "long" }).format(count);
}

/** What a new lead waits for. Null once it got further, or after only a call without an answer. */
export function waitingText(
  { status, waiting, receivedAt }: Pick<Lead, "status" | "waiting" | "receivedAt">,
  carsSent: boolean,
  language: Language,
  { dealerHome }: Words,
) {
  if (waiting) return fill(dealerHome.waiting, { time: timeSince(receivedAt, language) });
  return status === "new" && carsSent ? dealerHome.awaitsReply : null;
}
