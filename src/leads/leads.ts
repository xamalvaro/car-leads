import { FieldValue } from "firebase-admin/firestore";
import { ownDealerOnly, signedInPerson } from "@/database/access";
import {
  consentRecords, dealers, leadsOf, stockOf, type LeadDocument, type OfferDocument,
} from "@/database/collections";
import { inTransaction } from "@/database/database";
import type { Language } from "@/language/language";
import { serves } from "@/matching/matching";
import type { Car } from "@/stock/car";
import { MOST_CARS } from "@/stock/pickCars";
import type { NewLead } from "./newLead";
import { isPrice, sendsBy } from "./offerMessage";

export const LEAD_STATUSES = ["new", "reached", "came_in", "sold"] as const;

export type LeadStatus = (typeof LEAD_STATUSES)[number];

export type Lead = Pick<
  LeadDocument,
  "status" | "language" | "name" | "mobile" | "email" | "zipCode"
> & {
  id: string;
  receivedAt: Date;
  /** How many cars a salesperson has sent. */
  carsSent: number;
};

/** One lead with what a salesperson needs to pick and send cars. */
export type OpenLead = Pick<
  LeadDocument,
  | "status"
  | "language"
  | "name"
  | "mobile"
  | "email"
  | "contactMethod"
  | "carUse"
  | "priceRange"
  | "wantedCar"
  | "timing"
> & { id: string; receivedAt: Date; offer: Offer | null };

export type Offer = Omit<OfferDocument, "sentAt"> & { sentAt: Date };

/** The signed-in dealer's leads, newest first. */
export async function listLeads(session: string): Promise<Lead[]> {
  const { docs } = await leadsOf(await ownDealerOnly(session)).orderBy("createdAt", "desc").get();
  return docs.map((document) => {
    const { status, language, name, mobile, email, zipCode, createdAt, offer } = document.data();
    return {
      id: document.id,
      status,
      language,
      name,
      mobile,
      email,
      zipCode,
      receivedAt: createdAt.toDate(),
      carsSent: offer?.cars.length ?? 0,
    };
  });
}

/** One of the signed-in dealer's own leads. Null if this dealer has no such lead. */
export async function openLead(session: string, leadId: string): Promise<OpenLead | null> {
  const dealer = await ownDealerOnly(session);
  if (!isLeadId(leadId)) return null;
  const lead = (await leadsOf(dealer).doc(leadId).get()).data();
  if (!lead) return null;
  const {
    status, language, name, mobile, email, contactMethod, carUse, priceRange, wantedCar, timing,
  } = lead;
  return {
    id: leadId,
    status, language, name, mobile, email, contactMethod, carUse, priceRange, wantedCar, timing,
    receivedAt: lead.createdAt.toDate(),
    offer: lead.offer && { ...lead.offer, sentAt: lead.offer.sentAt.toDate() },
  };
}

/** It comes from the page's address, which can hold anything. */
const isLeadId = (typed: string) => /^[A-Za-z0-9]{1,100}$/.test(typed);

/** A car the salesperson checked, with the total price they confirmed. */
export type CheckedCar = Pick<Car, "id" | "price">;

export type SaveOfferResult = "saved" | "alreadySent" | "carGone";

/**
 * Records that the signed-in salesperson sends these cars, as they are in stock right
 * now but with the prices they confirmed. It sends nothing itself. Two salespeople at
 * the same moment cannot both send cars to one shopper.
 */
export async function saveOffer(
  session: string,
  leadId: string,
  checked: CheckedCar[],
): Promise<SaveOfferResult> {
  const dealer = await ownDealerOnly(session);
  const person = await signedInPerson(session);
  const ids = new Set(checked.map(({ id }) => id));
  const pricesAreRight = checked.every(({ price }) => isPrice(price));
  if (!person || !isLeadId(leadId) || !pricesAreRight) throw new Error("Not from the page");
  if (!checked.length || checked.length > MOST_CARS || ids.size !== checked.length) {
    throw new Error("Not from the page");
  }

  const document = leadsOf(dealer).doc(leadId);
  return inTransaction(async (transaction) => {
    const lead = (await transaction.get(document)).data();
    if (!lead) throw new Error("This dealer has no such lead");
    if (lead.offer) return "alreadySent";
    const stock = (await transaction.get(stockOf(dealer))).data()?.cars ?? [];
    const cars = checked.flatMap(({ id, price }) => {
      const car = stock.find((one) => one.id === id);
      return car ? [{ ...car, price }] : [];
    });
    if (cars.length < checked.length) return "carGone";
    transaction.update(document, {
      offer: {
        cars, by: sendsBy(lead), sentAt: FieldValue.serverTimestamp(), sentBy: person.email,
      },
    });
    return "saved";
  });
}

/** For a salesperson who did not send the message after all. */
export async function takeBackOffer(session: string, leadId: string): Promise<void> {
  const dealer = await ownDealerOnly(session);
  if (!isLeadId(leadId)) throw new Error("Not from the page");
  // Fails if this dealer has no such lead.
  await leadsOf(dealer).doc(leadId).update({ offer: null });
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
      duplicateMobile: sameMobile ? !sameMobile.empty : false,
      offer: null,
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
