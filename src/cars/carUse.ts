/** What the shopper will mostly use the car for. */
export const CAR_USES = ["family", "work", "school", "errands"] as const;

export type CarUse = (typeof CAR_USES)[number];
