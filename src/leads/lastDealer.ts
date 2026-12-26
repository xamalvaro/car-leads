import { Timestamp } from "firebase-admin/firestore";
import { lastDealers } from "@/database/collections";
import { inTransaction } from "@/database/database";
import type { MatchedDealer } from "@/matching/matching";
import { hash } from "./attempts";
import type { NewLead } from "./newLead";

const KEPT_FOR = 90 * 24 * 60 * 60 * 1000;

/**
 * The dealer who gets this request: the one who got the last request from the same open page
 * (`sentTo`), or else from the same mobile number or email. Only if it is still one of these
 * matches, because the browser can say anything. Otherwise the one the form was for.
 * It remembers the dealer before the lead is saved, so that a second request at the same
 * moment, or another try after a failure, goes to that dealer too.
 */
export async function pickDealer(
  { mobile, email, dealerId }: Pick<NewLead, "mobile" | "email" | "dealerId">,
  matches: MatchedDealer[],
  sentTo: string | null,
): Promise<string> {
  const contacts = [mobile, email].filter((contact) => contact !== null);
  const documents = contacts.map((contact) => lastDealers().doc(hash(`dealer ${contact}`)));
  const matching = (dealer: string | null | undefined) => matches.find(({ id }) => id === dealer)?.id;
  return inTransaction(async (transaction) => {
    const saved = (await transaction.getAll(...documents)).map((document) => document.data());
    const now = Date.now();
    // Firestore can take days to delete what has expired
    const last = saved.find((one) => one && one.expiresAt.toMillis() > now && matching(one.dealerId));
    const picked = matching(sentTo) ?? last?.dealerId ?? dealerId;
    const expiresAt = Timestamp.fromMillis(now + KEPT_FOR);
    for (const document of documents) transaction.set(document, { dealerId: picked, expiresAt });
    return picked;
  });
}
