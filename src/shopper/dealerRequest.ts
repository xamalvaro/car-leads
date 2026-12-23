import { useSyncExternalStore } from "react";
import type { FoundDealers } from "@/leads/actions";
import type { Details, Problem, TypedRequest } from "@/leads/newLead";
import type { Language } from "@/language/language";

/** The shopper's request to a dealer, while they are working on it. */
export type DealerRequest = {
  zipCode: string;
  /** The dealers for this ZIP code, for a shopper who speaks this language. */
  found: (FoundDealers & { language: Language }) | null;
  /** The dealer the shopper picked instead of the suggested one. */
  dealerId: string | null;
  details: Details;
  /** What the shopper still has to correct. */
  problems: Problem[];
  /** Filled in and ready, waiting for the code we texted. */
  waiting: { request: TypedRequest; mobile: string; dealer: string } | null;
  sent: { dealer: string; request: "call" | "visit" } | null;
};

const NOTHING: DealerRequest = {
  zipCode: "",
  found: null,
  dealerId: null,
  details: {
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
    payment: null,
    incomeRange: null,
    incomeSource: null,
    incomeTime: null,
  },
  problems: [],
  waiting: null,
  sent: null,
};

// In memory only: it survives a change of language, but contact details are never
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
  changeDealerRequest({ ...NOTHING, zipCode: current.zipCode, sent });
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}
