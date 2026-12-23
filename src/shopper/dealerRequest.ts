import { useSyncExternalStore } from "react";
import type { CarUse } from "@/cars/carUse";
import type { FoundDealers } from "@/leads/actions";
import type { Details, Problem, TypedRequest } from "@/leads/newLead";
import type { Language } from "@/language/language";

/** The shopper's request to a dealer, while they are working on it. */
export type DealerRequest = {
  /** The car they tapped on the landing page. */
  carUse: CarUse | null;
  zipCode: string;
  /** The dealers for this ZIP code and language. The request goes to the first one. */
  found: (FoundDealers & { language: Language }) | null;
  details: Details;
  /** What the shopper still has to correct. */
  problems: Problem[];
  /** Filled in and ready, waiting for the code we texted. */
  waiting: { request: TypedRequest; mobile: string } | null;
  sent: { request: "call" | "visit" } | null;
};

const NOTHING: DealerRequest = {
  carUse: null,
  zipCode: "",
  found: null,
  details: {
    timing: null,
    priceRange: null,
    request: null,
    visitDay: null,
    visitTime: null,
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
  waiting: null,
  sent: null,
};

// In memory only: it survives a change of language, but nothing is ever
// written to a phone or computer that others may use too.
let current = NOTHING;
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
  listeners.forEach((notify) => notify());
}

/** Forgets the contact details once they are with the dealer. */
export function finishDealerRequest(sent: DealerRequest["sent"]) {
  changeDealerRequest({ ...NOTHING, carUse: current.carUse, zipCode: current.zipCode, sent });
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}
