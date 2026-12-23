"use server";

import { headers } from "next/headers";
import { isOn } from "@/database/settings";
import { isLanguage, type Language } from "@/language/language";
import { matchDealers, type MatchedDealer } from "@/matching/matching";
import { phoneCodes } from "@/phoneCodes/phoneCodes";
import { wordsFor } from "@/words/words";
import { allowRequest } from "./attempts";
import { createLead } from "./leads";
import { checkNewLead, FORM_VERSION, isZipCode, type Problem, type TypedRequest } from "./newLead";

export type FoundDealers = {
  dealers: MatchedDealer[];
  /** Whether the contact form asks about income: how much, from where and for how long. */
  askIncome: boolean;
  /** Whether we text a code to a mobile number before the request goes out. */
  textsCode: boolean;
};

export async function findDealers(language: Language, zipCode: string): Promise<FoundDealers> {
  if (!isLanguage(language) || !isZipCode(zipCode)) throw new Error("Not from the form");
  return {
    dealers: await matchDealers(zipCode, language),
    askIncome: isOn("INCOME_QUESTION"),
    textsCode: phoneCodes() !== null,
  };
}

export type RequestResult =
  | { status: "saved" }
  /** We texted a code. Send the request again with it. */
  | { status: "codeSent"; mobile: string }
  | { status: "wrongCode" }
  | { status: "problems"; problems: Problem[] };

const refused = (...problems: Problem[]): RequestResult => ({ status: "problems", problems });

/**
 * Saves a shopper's request as a lead. While texted codes are on, one with a mobile
 * number is only saved with the code, so a mistyped number never reaches a dealer.
 */
export async function sendRequest(
  language: Language,
  typed: TypedRequest,
  code: string | null,
): Promise<RequestResult> {
  if (!isLanguage(language)) throw new Error("Unknown language");
  // Let the program that filled this in believe it worked.
  if (typed.website) return { status: "saved" };

  const { lead, problems } = checkNewLead(typed, { askIncome: isOn("INCOME_QUESTION") });
  if (!lead) return refused(...problems);

  const dealers = await matchDealers(lead.zipCode, language);
  if (!dealers.some(({ id }) => id === lead.dealerId)) return refused("dealerGone");
  const wording = wordsFor(language).contact.consent;
  // The page is older than the site. What we save must be what the shopper saw.
  if (typed.consentShown !== wording) return refused("formChanged");

  const codes = lead.mobile ? phoneCodes() : null;
  // With a code, it was counted when we texted it.
  if (code === null || !codes) {
    if (!(await allowRequest(await senderAddress(), lead.mobile ?? lead.email!))) {
      return refused("tooMany");
    }
  }
  if (lead.mobile && codes) {
    if (code === null) {
      const sent = await codes.send(lead.mobile, language);
      return sent ? { status: "codeSent", mobile: lead.mobile } : refused("cannotText");
    }
    const digits = String(code).replace(/\D/g, "");
    if (digits.length !== 6 || !(await codes.check(lead.mobile, digits))) {
      return { status: "wrongCode" };
    }
  }

  const consent = { wording, formVersion: FORM_VERSION };
  const saved = await createLead(lead, language, consent, codes !== null);
  return saved ? { status: "saved" } : refused("dealerGone");
}

/**
 * The internet address the request came from. SENDER_HEADER names the header where the
 * host writes it: a sender can put anything in one that the host does not write itself.
 */
async function senderAddress() {
  const header = process.env.SENDER_HEADER || "x-forwarded-for";
  return (await headers()).get(header)?.split(",")[0].trim() ?? "unknown";
}
