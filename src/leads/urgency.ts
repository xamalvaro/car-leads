import type { Language } from "@/language/language";
import { askedFor } from "./askedFor";
import type { Lead } from "./leads";

type Urgent = Pick<
  Lead,
  "status" | "timing" | "request" | "contactMethod" | "visitDay" | "receivedAt"
>;

/**
 * The most urgent first: a visit coming up, then new leads who need a car this week or
 * have to be asked for their day, then other new ones, then the ones already reached. The
 * finished ones are last. Among equals, the soonest visit or the longest wait is first.
 */
export function byUrgency<T extends Urgent>(leads: T[], now = new Date()): T[] {
  const turn = (lead: T) => {
    const { kind, day, coming } = askedFor(lead, now);
    if (lead.status !== "new" && lead.status !== "reached") return 4;
    if (coming) return 0;
    if (lead.status === "reached") return 3;
    return lead.timing === "thisWeek" || (kind === "visit" && !day) ? 1 : 2;
  };
  return [...leads].sort((a, b) => {
    const turns = turn(a) - turn(b);
    if (turns) return turns;
    const days = turn(a) === 0 ? a.visitDay!.localeCompare(b.visitDay!) : 0;
    return days || a.receivedAt.getTime() - b.receivedAt.getTime();
  });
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
