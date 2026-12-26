/** Where a lead stands. "bad" is one that nobody can sell a car to, with a reason. */
export const LEAD_STATUSES = ["new", "reached", "came_in", "sold", "bad"] as const;
export type LeadStatus = (typeof LEAD_STATUSES)[number];

export const BAD_REASONS = ["wrongNumber", "duplicate", "notLooking"] as const;
export type BadReason = (typeof BAD_REASONS)[number];

/** Someone may still sell them a car. */
export const isOpen = (status: LeadStatus) => status === "new" || status === "reached";

/** A bad lead always has a reason, and no other lead has one. */
export type LeadState = { status: LeadStatus; badReason: BadReason | null };

export type CallResult = "reached" | "noAnswer";

/** What a salesperson can record with one tap. */
export type LeadChange =
  | ({ kind: "status" } & LeadState)
  | { kind: "call"; result: CallResult }
  | { kind: "undo" };

/** One thing that was recorded, with how the lead was before and after it. */
export type LeadEvent = {
  before: LeadState;
  after: LeadState;
  /** How a call went, if this was one. */
  call: CallResult | null;
  /** The place in the history of what this took back. Null if it took nothing back. */
  undoes: number | null;
  by: string;
  at: Date;
};

/** What was recorded and not taken back since, oldest first, each with its place in the history. */
export function standing<T extends Pick<LeadEvent, "undoes">>(history: T[]): (T & { place: number })[] {
  const undone = new Set(history.map(({ undoes }) => undoes));
  return history
    .map((event, place) => ({ ...event, place }))
    .filter(({ undoes, place }) => undoes === null && !undone.has(place));
}

/** Where the lead stood at that moment. */
export function statusAt(
  { status, history }: { status: LeadStatus; history: LeadEvent[] },
  moment: Date,
): LeadStatus {
  const last = history.findLast(({ at }) => at <= moment);
  return last?.after.status ?? history[0]?.before.status ?? status;
}

/** The calls without an answer. */
export function triesOf(history: LeadEvent[]): { count: number; last: Date | null } {
  const tries = standing(history).filter(({ call }) => call === "noAnswer");
  return { count: tries.length, last: tries.at(-1)?.at ?? null };
}
