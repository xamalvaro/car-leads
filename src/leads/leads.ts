import { FieldValue } from "firebase-admin/firestore";
import { ownDealerOnly } from "@/database/access";
import { consentRecords, dealers, leadsOf, type LeadDocument } from "@/database/collections";
import { inTransaction } from "@/database/database";
import type { Language } from "@/language/language";
import { serves } from "@/matching/matching";
import type { NewLead } from "./newLead";

export const LEAD_STATUSES = ["new", "reached", "came_in", "sold"] as const;

export type LeadStatus = (typeof LEAD_STATUSES)[number];

export type Lead = Pick<
  LeadDocument,
  "status" | "language" | "name" | "mobile" | "email" | "zipCode"
> & { id: string; receivedAt: Date };

/** The signed-in dealer's leads, newest first. */
export async function listLeads(session: string): Promise<Lead[]> {
  const { docs } = await leadsOf(await ownDealerOnly(session)).orderBy("createdAt", "desc").get();
  return docs.map((document) => {
    const { status, language, name, mobile, email, zipCode, createdAt } = document.data();
    return {
      id: document.id,
      status,
      language,
      name,
      mobile,
      email,
      zipCode,
      receivedAt: createdAt.toDate(),
    };
  });
}

export type Consent = { wording: string; formVersion: string };

/**
 * Saves a lead together with the shopper's consent, or neither. False if the dealer
 * is not a match for this shopper, or no longer, which also stops anyone who skips
 * the form. The only code that creates a lead.
 */
export async function createLead(
  { dealerId, ad, ...answers }: NewLead,
  language: Language,
  { wording, formVersion }: Consent,
  mobileConfirmed: boolean,
): Promise<boolean> {
  if (!wording || !formVersion) throw new Error("A lead needs a complete consent record");
  // Not the name of one document, so it cannot be a dealer.
  if (!dealerId || dealerId.includes("/")) return false;

  const dealer = dealers().doc(dealerId);
  const lead = leadsOf(dealer).doc();
  return inTransaction(async (transaction) => {
    // Every request changes its dealer, so two at once wait for each other and two
    // with the same number are noticed.
    const matched = (await transaction.get(dealer)).data();
    if (!matched || !serves(matched, answers.zipCode, language)) return false;
    const { mobile } = answers;
    const sameMobile =
      mobile && (await transaction.get(leadsOf(dealer).where("mobile", "==", mobile).limit(1)));

    const now = FieldValue.serverTimestamp();
    transaction.create(lead, {
      ...answers,
      ad: {
        source: ad.source ?? null,
        campaign: ad.campaign ?? null,
        content: ad.content ?? null,
      },
      language,
      status: "new",
      mobileConfirmed,
      duplicateMobile: sameMobile ? !sameMobile.empty : false,
      createdAt: now,
    });
    transaction.create(consentRecords().doc(lead.id), {
      dealerId,
      dealerName: matched.name,
      wording,
      language,
      formVersion,
      agreedAt: now,
    });
    transaction.update(dealer, { waitingSince: now });
    return true;
  });
}
