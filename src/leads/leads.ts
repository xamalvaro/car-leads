import { randomUUID } from "node:crypto";
import { FieldValue, Timestamp } from "firebase-admin/firestore";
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
import { standing, triesOf, type BadReason, type LeadEvent } from "./status";

/** What the list shows of a lead, without the answers that only its own page needs. */
export type Lead = Pick<
  LeadDocument,
  | "status"
  | "language"
  | "name"
  | "mobile"
  | "email"
  | "zipCode"
  | "timing"
  | "request"
  | "visitDay"
  | "callTime"
  | "contactMethod"
> & {
  id: string;
  receivedAt: Date;
  /** Nobody has answered it: see `isWaiting`. */
  waiting: boolean;
  /** When this dealer's other leads with the same number or email came in, newest first. */
  alsoAsked: Date[];
  /** How many cars salespeople said they sent, in all, and when the last ones went out. */
  carsSent: number;
  lastSentAt: Date | null;
  /** Cars are waiting for someone to say whether the message left. */
  unconfirmed: boolean;
  /** How many calls had no answer. */
  tries: number;
};

/** One lead with everything the shopper answered and what salespeople did since. */
export type OpenLead = Omit<
  LeadDocument,
  "ad" | "duplicateMobile" | "createdAt" | "badReason" | "history" | "offer" | "offers"
> & {
  id: string;
  receivedAt: Date;
  /** Nobody has answered it: see `isWaiting`. */
  waiting: boolean;
  badReason: BadReason | null;
  history: LeadEvent[];
  /** Every sending, oldest first. */
  offers: Offer[];
  /** This dealer's other leads with the same number or email, newest first. */
  alsoAsked: ({ id: string; receivedAt: Date } & Pick<
    LeadDocument, "status" | "wantedCar" | "priceRange"
  >)[];
};

export type Offer = Omit<OfferDocument, "sentAt" | "confirmed"> & {
  sentAt: Date;
  /** Someone said that the message left. */
  confirmed: boolean;
};

/** The ID of the one sending that an old lead could have. */
const OLD_OFFER = "first";

/** Nobody was asked about the old ones, so those count as sent. */
function offersOf({ offer, offers = [] }: Pick<LeadDocument, "offer" | "offers">): Offer[] {
  return [
    ...(offer ? [{ ...offer, id: OLD_OFFER, confirmed: true }] : []),
    ...offers.map((one) => ({ ...one, confirmed: one.confirmed !== null })),
  ].map((one) => ({ ...one, sentAt: one.sentAt.toDate() }));
}

const historyOf = ({ history = [] }: LeadDocument): LeadEvent[] =>
  history.map((event) => ({ ...event, at: event.at.toDate() }));

/** All that says whether a lead is still waiting. */
export const WAITING_FIELDS = ["status", "history", "offer", "offers"] as const;

/**
 * Whether a lead still waits for a first answer: it is new, no call was tried and no
 * message with cars is confirmed as sent. Taking those back makes it wait again. It is
 * worked out, not saved, so it is right for old leads too.
 */
export function isWaiting(lead: Pick<LeadDocument, (typeof WAITING_FIELDS)[number]>): boolean {
  return (
    lead.status === "new" &&
    !standing(lead.history ?? []).some(({ call }) => call) &&
    !offersOf(lead).some(({ confirmed }) => confirmed)
  );
}

/** The signed-in dealer's leads, newest first. */
export async function listLeads(session: string): Promise<Lead[]> {
  const { docs } = await leadsOf(await ownDealerOnly(session)).orderBy("createdAt", "desc").get();
  const byContact = new Map<string, typeof docs>();
  for (const document of docs) {
    for (const contact of contactsOf(document.data())) {
      byContact.set(contact, [...(byContact.get(contact) ?? []), document]);
    }
  }
  return docs.map((document) => {
    const lead = document.data();
    const offers = offersOf(lead);
    const sent = offers.filter(({ confirmed }) => confirmed);
    const {
      status, language, name, mobile, email, zipCode, timing, request, visitDay, callTime, contactMethod,
    } = lead;
    const sameShopper = new Set(contactsOf(lead).flatMap((contact) => byContact.get(contact) ?? []));
    sameShopper.delete(document);
    return {
      id: document.id,
      status, language, name, mobile, email, zipCode, timing, request, visitDay, callTime, contactMethod,
      receivedAt: lead.createdAt.toDate(),
      waiting: isWaiting(lead),
      alsoAsked: [...sameShopper]
        .map((other) => other.data().createdAt.toDate())
        .sort((a, b) => b.getTime() - a.getTime()),
      carsSent: sent.reduce((count, { cars }) => count + cars.length, 0),
      lastSentAt: sent.at(-1)?.sentAt ?? null,
      unconfirmed: sent.length < offers.length,
      tries: triesOf(historyOf(lead)).count,
    };
  });
}

const contactsOf = ({ mobile, email }: LeadDocument) =>
  [mobile, email].flatMap((contact) => contact || []);

/** One of the signed-in dealer's own leads. Null if this dealer has no such lead. */
export async function openLead(session: string, leadId: string): Promise<OpenLead | null> {
  const dealer = await ownDealerOnly(session);
  if (!isLeadId(leadId)) return null;
  const lead = (await leadsOf(dealer).doc(leadId).get()).data();
  if (!lead) return null;
  const {
    status, language, name, mobile, email, zipCode, carUse, wantedCar, timing, priceRange,
    request, visitDay, callTime, contactMethod, tradeIn, downPayment, payment,
    incomeRange, incomeSource, incomeTime,
  } = lead;

  const sameShopper = await Promise.all(
    (["mobile", "email"] as const).flatMap((field) =>
      lead[field] ? [leadsOf(dealer).where(field, "==", lead[field]).get()] : [],
    ),
  );
  const alsoAsked = new Map(
    sameShopper.flatMap(({ docs }) => docs.map((other) => [other.id, other.data()])),
  );
  alsoAsked.delete(leadId);

  return {
    id: leadId,
    status, language, name, mobile, email, zipCode, carUse, wantedCar, timing, priceRange,
    request, visitDay, callTime, contactMethod, tradeIn, downPayment, payment,
    incomeRange, incomeSource, incomeTime,
    badReason: lead.badReason ?? null,
    receivedAt: lead.createdAt.toDate(),
    waiting: isWaiting(lead),
    history: historyOf(lead),
    offers: offersOf(lead),
    alsoAsked: [...alsoAsked]
      .map(([id, { createdAt, status, wantedCar, priceRange }]) => ({
        id, receivedAt: createdAt.toDate(), status, wantedCar, priceRange,
      }))
      .sort((a, b) => b.receivedAt.getTime() - a.receivedAt.getTime()),
  };
}

/** It comes from the page's address, which can hold anything. */
export const isLeadId = (typed: string) => /^[A-Za-z0-9]{1,100}$/.test(typed);

/** A car the salesperson checked, with the total price they confirmed. */
export type CheckedCar = Pick<Car, "id" | "price">;

export type SaveOfferResult = "saved" | "alreadySent" | "carGone";

/**
 * Records that the signed-in salesperson is sending these cars, as they are in stock right
 * now but with the prices they confirmed. It sends nothing itself, so it is not confirmed
 * until someone says that the message left.
 *
 * `after` is the last sending that their page showed. If there is a newer one, nothing is
 * saved: two salespeople at the same moment cannot both send cars to one shopper.
 */
export async function saveOffer(
  session: string,
  leadId: string,
  checked: CheckedCar[],
  after: string | null,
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
    const last = offersOf(lead).at(-1);
    if ((last?.id ?? null) !== after || last?.confirmed === false) return "alreadySent";
    const stock = (await transaction.get(stockOf(dealer))).data()?.cars ?? [];
    const cars = checked.flatMap(({ id, price }) => {
      const car = stock.find((one) => one.id === id);
      return car ? [{ ...car, price }] : [];
    });
    if (cars.length < checked.length) return "carGone";
    const offer = {
      id: randomUUID(), cars, by: sendsBy(lead), sentAt: Timestamp.now(), sentBy: person.email, confirmed: null,
    };
    transaction.update(document, { offers: [...(lead.offers ?? []), offer] });
    return "saved";
  });
}

/** "changedMeanwhile" if someone else answered first. Then nothing is saved. */
export type AnswerOfferResult = "saved" | "changedMeanwhile";

/** For a salesperson who says that the message with these cars left. */
export async function confirmOffer(
  session: string,
  leadId: string,
  offerId: string,
): Promise<AnswerOfferResult> {
  return changeOffer(session, leadId, offerId, false, (offer, by) => [
    { ...offer, confirmed: { by, at: Timestamp.now() } },
  ]);
}

/**
 * For a salesperson who did not send the message after all. Every other sending stays.
 * `seenConfirmed` is whether their page showed it as sent.
 */
export async function takeBackOffer(
  session: string,
  leadId: string,
  offerId: string,
  seenConfirmed: boolean,
): Promise<AnswerOfferResult> {
  return changeOffer(session, leadId, offerId, seenConfirmed, () => []);
}

async function changeOffer(
  session: string,
  leadId: string,
  offerId: string,
  seenConfirmed: boolean,
  change: (offer: OfferDocument, by: string) => OfferDocument[],
): Promise<AnswerOfferResult> {
  const dealer = await ownDealerOnly(session);
  const person = await signedInPerson(session);
  if (!person || !isLeadId(leadId)) throw new Error("Not from the page");
  const document = leadsOf(dealer).doc(leadId);
  return inTransaction(async (transaction) => {
    const lead = (await transaction.get(document)).data();
    if (!lead) throw new Error("This dealer has no such lead");
    const seen = offersOf(lead).find(({ id }) => id === offerId);
    if (seen?.confirmed !== seenConfirmed) return "changedMeanwhile";
    transaction.update(
      document,
      offerId === OLD_OFFER
        ? // It always counts as sent, so it can only be taken back.
          { offer: null }
        : {
            offers: (lead.offers ?? []).flatMap((offer) =>
              offer.id === offerId ? change(offer, person.email) : [offer],
            ),
          },
    );
    return "saved";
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
      badReason: null,
      history: [],
      offers: [],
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
