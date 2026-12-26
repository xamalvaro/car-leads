import { randomUUID } from "node:crypto";
import { Timestamp } from "firebase-admin/firestore";
import {
  consentRecords, dealers, leadsOf, people, stockOf, type ConsentDocument, type LeadDocument,
} from "@/database/collections";
import type { Language } from "@/language/language";
import type { Car } from "@/stock/car";
import { MADE_UP_STOCK } from "../database/madeUpStock.mts";

// These write to the database directly, past the site's own checks. For setup and for checking.

const made: string[] = [];

/** Deletes the dealers made here since the last time. Their leads stay, where nobody lists them. */
export async function removeMadeDealers() {
  await Promise.all(made.splice(0).map((id) => dealers().doc(id).delete()));
}

/** A made-up dealer that nobody signs in for yet. */
export async function makePlainDealer(
  name: string,
  zipCodes: string[],
  languages: Language[] = ["en"],
) {
  const now = Timestamp.now();
  const { id } = await dealers().add({
    name, zipCodes, languages, paused: false, createdAt: now, waitingSince: now,
  });
  made.push(id);
  return id;
}

/** A made-up dealer with one person and one lead, which is as old as the site: nothing was recorded on it. */
export async function makeDealer(name = "Test dealer", person = "person") {
  const email = `${person}-${randomUUID()}@example.com`;
  const dealerId = await makePlainDealer(name, ["92553"]);
  const createdAt = Timestamp.now();
  await people().doc(email).set({ role: "dealer", dealerId, createdAt });
  const { id: leadId } = await leadsOf(dealers().doc(dealerId)).add({
    language: "en", status: "new", name: "Test Shopper", mobile: "951-555-0100", email: null,
    zipCode: "92553", carUse: "family", timing: "thisWeek", priceRange: null, contactMethod: "call", request: "call",
    visitDay: null, callTime: null, wantedCar: null, tradeIn: null,
    downPayment: null, payment: null, incomeRange: null, incomeSource: null, incomeTime: null,
    ad: { source: null, campaign: null, content: null },
    duplicateMobile: false, offer: null, createdAt,
  });
  await consentRecords().doc(leadId).set({
    dealerId, dealerName: name, wording: `Made-up consent for ${name}`,
    language: "en", formVersion: "made-up", agreedAt: createdAt,
  });
  return { email, dealerId, leadId };
}

/** Gives a dealer cars to sell, in place of the ones it had. */
export async function setStock(dealerId: string, cars: Car[] = MADE_UP_STOCK) {
  await stockOf(dealers().doc(dealerId)).set({ cars, updatedAt: Timestamp.now() });
}

export async function makeAdmin() {
  const email = `${randomUUID()}@example.com`;
  await people().doc(email).set({ role: "admin", createdAt: Timestamp.now() });
  return { email };
}

/** A dealer's leads, oldest first, each with its consent record. */
export async function savedLeads(
  dealerId: string,
): Promise<(LeadDocument & { id: string; consent: ConsentDocument | undefined })[]> {
  const { docs } = await leadsOf(dealers().doc(dealerId)).orderBy("createdAt").get();
  return Promise.all(
    docs.map(async (lead) => ({
      ...lead.data(),
      id: lead.id,
      consent: (await consentRecords().doc(lead.id).get()).data(),
    })),
  );
}
