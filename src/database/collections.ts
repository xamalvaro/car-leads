import type {
  CollectionReference,
  DocumentReference,
  Timestamp,
} from "firebase-admin/firestore";
import type { Language } from "@/language/language";
import type { NewLead } from "@/leads/newLead";
import type { LeadEvent, LeadState } from "@/leads/status";
import type { Car } from "@/stock/car";
import { database } from "./database";

export type DealerDocument = {
  name: string;
  /** A paused dealer gets no new leads. Its people can still sign in. */
  paused: boolean;
  zipCodes: string[];
  languages: Language[];
  createdAt: Timestamp;
  /** When it last got a lead, or was added. The dealer who has waited longest is next. */
  waitingSince: Timestamp;
};

/** Everyone who can sign in: dealer users, and Alvaro as admin. The ID is the email. */
export type PersonDocument =
  | { role: "admin"; createdAt: Timestamp }
  | { role: "dealer"; dealerId: string; createdAt: Timestamp };

/** The dealer is not in here, because a lead is kept inside its dealer. */
export type LeadDocument = Omit<NewLead, "dealerId" | "ad"> & {
  status: LeadState["status"];
  /** Only a bad lead has one. Missing on leads from before 2026-12-26. */
  badReason?: LeadState["badReason"];
  /** Everything salespeople recorded, oldest first. Nothing leaves it: an undo is added too. */
  history?: (Omit<LeadEvent, "at"> & { at: Timestamp })[];
  language: Language;
  /** This dealer already had a lead with the same mobile number. */
  duplicateMobile: boolean;
  /** Every time a salesperson sent cars to the shopper, oldest first. */
  offers?: OfferDocument[];
  /** The one sending that leads from before 2026-12-26 could have. It comes before `offers`. */
  offer?: Omit<OfferDocument, "id" | "confirmed"> | null;
  /** Where the shopper came from, as written in the ad's link. */
  ad: { source: string | null; campaign: string | null; content: string | null };
  createdAt: Timestamp;
};

/** The cars as they were when they were sent, because the stock changes every day. */
export type OfferDocument = {
  id: string;
  cars: Car[];
  by: "text" | "email";
  sentAt: Timestamp;
  /** The email of the person who sent them. */
  sentBy: string;
  /**
   * Who said that the message really left, and when. Null until someone answers: our site
   * only opens their texting or email app.
   */
  confirmed: { by: string; at: Timestamp } | null;
};

/**
 * Every car a dealer has for sale, in one document: a dealer's list arrives whole and
 * is replaced whole, and opening a lead costs one read instead of hundreds.
 */
export type StockDocument = { cars: Car[]; updatedAt: Timestamp };

/** Proof of what the shopper agreed to. The ID is the lead's. Keep each one for five years. */
export type ConsentDocument = {
  dealerId: string;
  /** Who got the request. The wording itself only says "a dealership near me". */
  dealerName: string;
  /** Exactly as it was on the shopper's screen. */
  wording: string;
  language: Language;
  formVersion: string;
  agreedAt: Timestamp;
};

/** A sign-in link or a session. The ID is its token's hash, which is not enough to sign in. */
export type TokenDocument = { email: string; expiresAt: Timestamp };

/** Recent requests, to hold back spam. The ID is a hash, so it names nobody. */
export type AttemptsDocument = { madeAt: Timestamp[]; expiresAt: Timestamp };

/** Who got a shopper's last request, so the next one goes there too. The ID is a hash of their contact. */
export type LastDealerDocument = { dealerId: string; expiresAt: Timestamp };

function collection<T>(name: string) {
  return database().collection(name) as CollectionReference<T>;
}

export const dealers = () => collection<DealerDocument>("dealers");
export const people = () => collection<PersonDocument>("people");
export const consentRecords = () => collection<ConsentDocument>("consentRecords");
// Firestore deletes these four by itself after expiresAt, once firestore.indexes.json is deployed.
export const signInLinks = () => collection<TokenDocument>("signInLinks");
export const sessions = () => collection<TokenDocument>("sessions");
export const attempts = () => collection<AttemptsDocument>("attempts");
export const lastDealers = () => collection<LastDealerDocument>("lastDealers");

/** One dealer's leads. There is no way here to ask for everyone's. */
export function leadsOf(dealer: DocumentReference<DealerDocument>) {
  return dealer.collection("leads") as CollectionReference<LeadDocument>;
}

export function stockOf(dealer: DocumentReference<DealerDocument>) {
  return (dealer.collection("stock") as CollectionReference<StockDocument>).doc("current");
}
