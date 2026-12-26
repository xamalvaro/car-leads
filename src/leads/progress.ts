import { Timestamp } from "firebase-admin/firestore";
import { ownDealerOnly, signedInPerson } from "@/database/access";
import { leadsOf, type LeadDocument } from "@/database/collections";
import { inTransaction } from "@/database/database";
import { isLeadId } from "./leads";
import { BAD_REASONS, LEAD_STATUSES, standing, type LeadChange, type LeadState } from "./status";

export type ChangeResult = "saved" | "changedMeanwhile";

/**
 * Records what happened with a lead of the signed-in salesperson's dealer, with who and
 * when. `seen` is how many things were recorded when their page was made. If someone
 * recorded another one since, nothing is saved, so nobody overwrites what they never saw.
 */
export async function changeLead(
  session: string,
  leadId: string,
  seen: number,
  change: LeadChange,
): Promise<ChangeResult> {
  const dealer = await ownDealerOnly(session);
  const person = await signedInPerson(session);
  if (!person || !isLeadId(leadId) || !isChange(change)) throw new Error("Not from the page");

  const document = leadsOf(dealer).doc(leadId);
  return inTransaction(async (transaction) => {
    const lead = (await transaction.get(document)).data();
    if (!lead) throw new Error("This dealer has no such lead");
    const history = lead.history ?? [];
    if (history.length !== seen) return "changedMeanwhile";

    const before: LeadState = { status: lead.status, badReason: lead.badReason ?? null };
    const event = {
      before,
      ...whatHappens(change, before, history),
      by: person.email,
      at: Timestamp.now(),
    };
    const { after, call, undoes } = event;
    const same = after.status === before.status && after.badReason === before.badReason;
    if (same && !call && undoes === null) return "saved";
    transaction.update(document, { ...after, history: [...history, event] });
    return "saved";
  });
}

function whatHappens(
  change: LeadChange,
  before: LeadState,
  history: NonNullable<LeadDocument["history"]>,
): Pick<(typeof history)[number], "after" | "call" | "undoes"> {
  switch (change.kind) {
    case "status":
      return { after: { status: change.status, badReason: change.badReason }, call: null, undoes: null };
    case "call": {
      // Someone who came in or bought was reached long ago.
      const moves = change.result === "reached" && ["new", "bad"].includes(before.status);
      return {
        after: moves ? { status: "reached", badReason: null } : before,
        call: change.result,
        undoes: null,
      };
    }
    case "undo": {
      const last = standing(history).at(-1);
      if (!last) throw new Error("Nothing to undo");
      return { after: last.before, call: null, undoes: last.place };
    }
  }
}

/** What the browser sends can be anything, whatever its type says. */
function isChange(change: LeadChange): boolean {
  switch (change?.kind) {
    case "status":
      return (
        LEAD_STATUSES.includes(change.status) &&
        (change.status === "bad"
          ? !!change.badReason && BAD_REASONS.includes(change.badReason)
          : change.badReason === null)
      );
    case "call":
      return change.result === "reached" || change.result === "noAnswer";
    default:
      return change?.kind === "undo";
  }
}
