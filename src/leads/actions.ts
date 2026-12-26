"use server";

import { headers } from "next/headers";
import { isOn } from "@/database/settings";
import { isLanguage, type Language } from "@/language/language";
import { matchDealers, type MatchedDealer } from "@/matching/matching";
import { wordsFor } from "@/words/words";
import { allowRequest } from "./attempts";
import { pickDealer } from "./lastDealer";
import { createLead } from "./leads";
import { checkNewLead, FORM_VERSION, isZipCode, type Problem, type TypedRequest } from "./newLead";

export type FoundDealers = {
  dealers: MatchedDealer[];
};

/** Whether the site asks about income: how much, from where and for how long. */
export async function asksIncome(): Promise<boolean> {
  return isOn("INCOME_QUESTION");
}

export async function findDealers(language: Language, zipCode: string): Promise<FoundDealers> {
  if (!isLanguage(language) || !isZipCode(zipCode)) throw new Error("Not from the form");
  return { dealers: await matchDealers(zipCode, language) };
}

export type RequestResult =
  /** With the ID of the dealer who got it, for the shopper's next request. */
  | { status: "saved"; dealerId: string }
  | { status: "problems"; problems: Problem[] };

const refused = (...problems: Problem[]): RequestResult => ({ status: "problems", problems });

/** Saves a shopper's request as a lead. Nobody has checked that the mobile number is theirs. */
export async function sendRequest(
  language: Language,
  typed: TypedRequest,
): Promise<RequestResult> {
  if (!isLanguage(language)) throw new Error("Unknown language");
  // Let the program that filled this in believe it worked.
  if (typed.website) return { status: "saved", dealerId: typed.dealerId };

  const { lead, problems } = checkNewLead(typed, { askIncome: isOn("INCOME_QUESTION") });
  if (!lead) return refused(...problems);

  const dealers = await matchDealers(lead.zipCode, language);
  if (!dealers.some(({ id }) => id === lead.dealerId)) return refused("dealerGone");
  const wording = wordsFor(language).contact.consent;
  // The page is older than the site. What we save must be what the shopper saw.
  if (typed.consentShown !== wording) return refused("formChanged");

  if (!(await allowRequest(await senderAddress(), lead.mobile ?? lead.email!))) {
    return refused("tooMany");
  }

  // Someone who asks again is not handed to a second dealer
  const dealerId = await pickDealer(lead, dealers, typed.sentTo);
  const consent = { wording, formVersion: FORM_VERSION };
  const saved = await createLead({ ...lead, dealerId }, language, consent);
  return saved ? { status: "saved", dealerId } : refused("dealerGone");
}

/**
 * The internet address the request came from. SENDER_HEADER names the header where the
 * host writes it: a sender can put anything in one that the host does not write itself.
 */
async function senderAddress() {
  const header = process.env.SENDER_HEADER || "x-forwarded-for";
  return (await headers()).get(header)?.split(",")[0].trim() ?? "unknown";
}
