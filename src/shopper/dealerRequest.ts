import { useSyncExternalStore } from "react";
import type { CarUse } from "@/cars/carUse";
import type { FoundDealers } from "@/leads/actions";
import { mayNeedLoan, needs, readMobile, type Details, type Problem } from "@/leads/newLead";
import type { Language } from "@/language/language";
import { forgetAnswers, keepAnswers, keptAnswers } from "./keptAnswers";

/** The shopper's request to a dealer, while they are working on it. */
export type DealerRequest = {
  /** Whether we ask about income. Null until they start. */
  askIncome: boolean | null;
  /** What they said the car is for. */
  carUse: CarUse | null;
  zipCode: string;
  /** The dealers for this ZIP code and language. The request goes to the first one. */
  found: (FoundDealers & { language: Language }) | null;
  details: Details;
  /** What the shopper still has to correct. */
  problems: Problem[];
  /** What the confirmation shows, until they go back to the first page. */
  sent: SentRequest | null;
  /** The dealer who got their last request since this page was opened. Null if they sent none. */
  sentTo: string | null;
};

export type SentRequest = Pick<Details, "request" | "contactMethod" | "visitDay"> & {
  /** The mobile number or email where the dealer reaches them. */
  contact: string;
  loan: boolean;
};

const NOTHING: DealerRequest = {
  askIncome: null,
  carUse: null,
  zipCode: "",
  found: null,
  details: {
    timing: null,
    priceRange: null,
    request: null,
    visitDay: null,
    callTime: null,
    contactMethod: null,
    name: "",
    mobile: "",
    email: "",
    wantedCar: "",
    tradeIn: null,
    downPayment: null,
    payment: null,
    incomeRange: null,
    incomeSource: null,
    incomeTime: null,
  },
  problems: [],
  sent: null,
  sentTo: null,
};

// The tapped answers and the ZIP code are also kept for this tab (./keptAnswers), so a
// reload does not lose them. Who the shopper is stays in memory only, and so does
// everything after sending: others may use the same phone or computer.
let current = typeof window === "undefined" ? NOTHING : restored();
const listeners = new Set<() => void>();

export function useDealerRequest() {
  return useSyncExternalStore(
    subscribe,
    () => current,
    () => NOTHING,
  );
}

export function currentDealerRequest() {
  return current;
}

export function changeDealerRequest(change: Partial<DealerRequest>) {
  current = { ...current, ...change };
  // Not started, or sent: then there is nothing to come back to
  if (current.askIncome === null) forgetAnswers();
  else keepAnswers(current);
  listeners.forEach((notify) => notify());
}

/** Forgets the request once it is with the dealer, except what the confirmation shows. */
export function finishDealerRequest(sentTo: string) {
  const { carUse, zipCode, details } = current;
  const { request, contactMethod, visitDay } = details;
  const sent = {
    request, contactMethod, visitDay, contact: contactShown(details), loan: mayNeedLoan(details),
  };
  changeDealerRequest({ ...NOTHING, carUse, zipCode, sent, sentTo });
}

/** The mobile number or email the dealer will use, written the way it is saved. */
export function contactShown(details: Details) {
  if (needs(details).email) return details.email.trim();
  return readMobile(details.mobile) ?? details.mobile;
}

function restored(): DealerRequest {
  const kept = keptAnswers();
  return kept ? { ...NOTHING, ...kept, details: { ...NOTHING.details, ...kept.details } } : NOTHING;
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}
