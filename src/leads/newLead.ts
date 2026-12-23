import type { Answers } from "@/budgetPlan/budgetPlan";
import { isComplete, validAnswers } from "@/budgetPlan/questions";
import type { Words } from "@/words/words";
import { visitDays } from "./californiaDay";

export const REQUESTS = ["call", "visit"] as const;
export const TIMES_OF_DAY = ["morning", "afternoon", "evening"] as const;
export const CONTACT_METHODS = ["call", "text", "email"] as const;
/** A car the shopper would trade in, and whether they still owe on it. */
export const TRADE_INS = ["paidOff", "stillPaying", "none"] as const;
export const PAYMENTS = ["cash", "dealerFinancing", "ownBank", "notSure"] as const;
/** Monthly income before tax. Each range is named after where it starts. */
export const INCOME_RANGES = ["under2000", "from2000", "from3000", "from4000", "from6000"] as const;
export const INCOME_SOURCES = ["job", "ownBusiness", "other"] as const;
/** How long they have had that income. */
export const INCOME_TIMES = ["under6months", "from6months", "from2years"] as const;

/** Change it with every change to the contact form. It is saved with each consent. */
export const FORM_VERSION = "2026-12-23";

/** What the shopper filled in. Nothing is chosen for them, so choices start empty. */
export type Details = {
  request: (typeof REQUESTS)[number] | null;
  visitDay: string | null;
  visitTime: (typeof TIMES_OF_DAY)[number] | null;
  /** The best time to call, for a shopper who asks for a call. */
  callTime: (typeof TIMES_OF_DAY)[number] | null;
  contactMethod: (typeof CONTACT_METHODS)[number] | null;
  name: string;
  mobile: string;
  email: string;
  wantedCar: string;
  tradeIn: (typeof TRADE_INS)[number] | null;
  payment: (typeof PAYMENTS)[number] | null;
  // The income answers are null when not asked, not answered, or "I'd rather not say"
  incomeRange: (typeof INCOME_RANGES)[number] | null;
  incomeSource: (typeof INCOME_SOURCES)[number] | null;
  incomeTime: (typeof INCOME_TIMES)[number] | null;
};

/** The ad that brought the shopper, from its link. */
export type Ad = { source?: string; campaign?: string; content?: string };

/** Everything the browser sends for one request. */
export type TypedRequest = {
  zipCode: string;
  dealerId: string;
  details: Details;
  answers: Answers;
  ad: Ad;
  agreed: boolean;
  /** The words next to the consent box, as they were on the screen. */
  consentShown: string;
  /** Hidden from people. Only a program fills it in. */
  website: string;
};

export type Problem = keyof Words["contact"]["problems"];

/** A request that passed every check, in the form it is saved. */
export type NewLead = {
  zipCode: string;
  dealerId: string;
  answers: Answers;
  ad: Ad;
  name: string;
  contactMethod: (typeof CONTACT_METHODS)[number];
  mobile: string | null;
  email: string | null;
  wantedCar: string | null;
  request: (typeof REQUESTS)[number];
  visitDay: string | null;
  visitTime: (typeof TIMES_OF_DAY)[number] | null;
} & Pick<Details, "callTime" | "tradeIn" | "payment" | "incomeRange" | "incomeSource" | "incomeTime">;

/** Whether this request needs a mobile number, and whether it needs an email. */
export function needs({ request, contactMethod }: Pick<Details, "request" | "contactMethod">) {
  return {
    mobile: request === "call" || contactMethod === "call" || contactMethod === "text",
    email: contactMethod === "email",
  };
}

export function isZipCode(typed: unknown): typed is string {
  return typeof typed === "string" && /^\d{5}$/.test(typed);
}

/** Writes a mobile number in the United States as 951-555-0100. Null if it is not one. */
export function readMobile(typed: string): string | null {
  const digits = typed.replace(/[\s().+-]/g, "").replace(/^1/, "");
  const match = /^([2-9]\d{2})([2-9]\d{2})(\d{4})$/.exec(digits);
  return match && match.slice(1).join("-");
}

const text = (value: unknown) => (typeof value === "string" ? value.trim() : "");

function oneOf<T extends string>(options: readonly T[], value: unknown): T | null {
  return options.find((option) => option === value) ?? null;
}

function adText(value: unknown) {
  return text(value).slice(0, 100) || undefined;
}

/**
 * Checks a request on the server. What the browser sends can be anything, whatever
 * its type says. There is a lead only if there are no problems.
 */
export function checkNewLead(
  typed: TypedRequest,
  { askIncome, now }: { askIncome: boolean; now?: Date },
): { lead: NewLead; problems: [] } | { lead: null; problems: Problem[] } {
  const { details } = typed;
  const answers = validAnswers(typed.answers);
  // The form cannot send these, so there is nobody to explain it to.
  if (!isComplete(answers) || !isZipCode(typed.zipCode)) throw new Error("Not from the form");

  const request = oneOf(REQUESTS, details.request);
  const contactMethod = oneOf(CONTACT_METHODS, details.contactMethod);
  const needed = needs({ request, contactMethod });
  const visitDay = request === "visit" ? oneOf(visitDays(now), details.visitDay) : null;
  const visitTime = request === "visit" ? oneOf(TIMES_OF_DAY, details.visitTime) : null;
  const name = text(details.name);
  const mobile = needed.mobile ? readMobile(text(details.mobile)) : null;
  const typedEmail = text(details.email).toLowerCase();
  const validEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(typedEmail) && typedEmail.length <= 254;
  const email = needed.email && validEmail ? typedEmail : null;
  const wantedCar = text(details.wantedCar);
  const incomeSource = askIncome ? oneOf(INCOME_SOURCES, details.incomeSource) : null;

  const problems: Problem[] = [];
  if (!request) problems.push("request");
  if (request === "visit" && !visitDay) problems.push("visitDay");
  if (request === "visit" && !visitTime) problems.push("visitTime");
  if (!contactMethod) problems.push("contactMethod");
  if (!name || name.length > 100) problems.push("name");
  if (needed.mobile && !mobile) problems.push("mobile");
  if (needed.email && !email) problems.push("email");
  if (wantedCar.length > 200) problems.push("wantedCar");
  if (typed.agreed !== true) problems.push("consent");

  if (problems.length || !request || !contactMethod) return { lead: null, problems };
  return {
    lead: {
      zipCode: typed.zipCode,
      dealerId: text(typed.dealerId),
      answers,
      ad: {
        source: adText(typed.ad?.source),
        campaign: adText(typed.ad?.campaign),
        content: adText(typed.ad?.content),
      },
      name,
      contactMethod,
      mobile,
      email,
      wantedCar: wantedCar || null,
      request,
      visitDay,
      visitTime,
      callTime: request === "call" ? oneOf(TIMES_OF_DAY, details.callTime) : null,
      tradeIn: oneOf(TRADE_INS, details.tradeIn),
      payment: oneOf(PAYMENTS, details.payment),
      incomeRange: askIncome ? oneOf(INCOME_RANGES, details.incomeRange) : null,
      incomeSource,
      incomeTime: incomeSource && oneOf(INCOME_TIMES, details.incomeTime),
    },
    problems: [],
  };
}
