import { LEAD_STATUSES, type LeadStatus } from "./status";

/** How a salesperson looks at the list: which leads, and in what order. */
export type ListView = { status?: LeadStatus; urgent: boolean };

/** Reads it from a page's address, which can hold anything. */
export function readListView({ status, sort }: Record<string, unknown>): ListView {
  return { status: LEAD_STATUSES.find((name) => name === status), urgent: sort === "urgent" };
}

/**
 * The part of an address that says it. The pages of the leads carry it along, so that the
 * way back leads to the same list.
 */
export function listQuery({ status, urgent }: ListView): string {
  const choices = new URLSearchParams({ ...(status && { status }), ...(urgent && { sort: "urgent" }) });
  return choices.size ? `?${choices}` : "";
}
