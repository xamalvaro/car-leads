import { CAR_USES, type CarUse } from "@/cars/carUse";
import type { Words } from "@/words/words";
import { visitDays } from "./californiaDay";

/** How soon the shopper needs a car. */
export const TIMINGS = ["thisWeek", "thisMonth", "justLooking"] as const;
/** The price the shopper has in mind. A hint for the dealer, who picks the cars. */
export const PRICE_RANGES = ["under15000", "from15000", "from20000", "from30000"] as const;
/**
 * A visit, or only to be contacted. "call" is the older name for the second one: how the
 * dealer should get in touch, which can be a text or an email, is in `contactMethod`.
 */
export const REQUESTS = ["call", "visit"] as const;
export const TIMES_OF_DAY = ["morning", "afternoon", "evening"] as const;
export const CONTACT_METHODS = ["call", "text", "email"] as const;
/** A car the shopper would trade in, and whether they still owe on it. */
export const TRADE_INS = ["paidOff", "stillPaying", "none"] as const;
/** Whole dollars the shopper could pay on the day they buy. The last one means "or more". */
export const DOWN_PAYMENTS = [0, 500, 1000, 2000, 3000, 5000] as const;
export const PAYMENTS = ["cash", "dealerFinancing", "ownBank", "notSure"] as const;
/** Monthly income before tax. Each range is named after where it starts. */
export const INCOME_RANGES = ["under2000", "from2000", "from3000", "from4000", "from6000"] as const;
export const INCOME_SOURCES = ["job", "ownBusiness", "other"] as const;
/** How long they have had that income. */
export const INCOME_TIMES = ["under6months", "from6months", "from2years"] as const;

/** Change it with every change to the contact form. It is saved with each consent. */
export const FORM_VERSION = "2026-12-26.2";

export type Timing = (typeof TIMINGS)[number];

/** What the shopper filled in. Nothing is chosen for them, so choices start empty. */
export type Details = {
  timing: Timing | null;
  priceRange: (typeof PRICE_RANGES)[number] | null;
  request: (typeof REQUESTS)[number] | null;
  /** Null for a visit means they are not sure yet. */
  visitDay: string | null;
  /** The best time to call, for a shopper who asks for a call. */
  callTime: (typeof TIMES_OF_DAY)[number] | null;
  /** How to contact them first. For a visit, how to agree on the time. */
  contactMethod: (typeof CONTACT_METHODS)[number] | null;
  name: string;
  mobile: string;
  email: string;
  wantedCar: string;
  tradeIn: (typeof TRADE_INS)[number] | null;
  downPayment: (typeof DOWN_PAYMENTS)[number] | null;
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
  /** Who got the request before this one, if the shopper sent one since opening the page. */
  sentTo: string | null;
  /** What the car is for. */
  carUse: CarUse;
  details: Details;
  ad: Ad;
  agreed: boolean;
  /** The words next to the consent box, as they were on the screen. */
  consentShown: string;
  /** Hidden from people. Only a program fills it in. */
  website: string;
};

/** The answers given with a tap. They say nothing about who the shopper is. */
export type TappedAnswers = Omit<Details, "name" | "mobile" | "email" | "wantedCar">;

export type Problem = keyof Words["contact"]["problems"];

/** A request that passed every check, in the form it is saved. */
export type NewLead = {
  zipCode: string;
  dealerId: string;
  carUse: CarUse;
  ad: Ad;
  name: string;
  contactMethod: (typeof CONTACT_METHODS)[number];
  mobile: string | null;
  email: string | null;
  wantedCar: string | null;
  request: (typeof REQUESTS)[number];
  visitDay: string | null;
} & Pick<
  Details,
  | "timing"
  | "priceRange"
  | "callTime"
  | "tradeIn"
  | "downPayment"
  | "payment"
  | "incomeRange"
  | "incomeSource"
  | "incomeTime"
>;

/** Whether this request needs a mobile number, and whether it needs an email. */
export function needs({ contactMethod }: Pick<Details, "contactMethod">) {
  return {
    mobile: contactMethod === "call" || contactMethod === "text",
    email: contactMethod === "email",
  };
}

/** Whether the shopper asked for a call, not for a visit, a text or an email. */
export function asksCall({ request, contactMethod }: Pick<Details, "request" | "contactMethod">) {
  return request === "call" && contactMethod === "call";
}

/** Whether there may be a dealership loan to qualify for. Cash and the shopper's own bank need none. */
export function mayNeedLoan({ payment }: Pick<Details, "payment">) {
  return payment !== "cash" && payment !== "ownBank";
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

function oneOf<T extends string | number>(options: readonly T[], value: unknown): T | null {
  return options.find((option) => option === value) ?? null;
}

function adText(value: unknown) {
  return text(value).slice(0, 100) || undefined;
}

/**
 * Reads the tapped answers, from the browser's storage or the internet, so they can be
 * anything. What is missing, wrong or does not go with the other answers is null.
 */
export function readTapped(typed: Partial<TappedAnswers>, now?: Date): TappedAnswers {
  const request = oneOf(REQUESTS, typed.request);
  const contactMethod = oneOf(CONTACT_METHODS, typed.contactMethod);
  const payment = oneOf(PAYMENTS, typed.payment);
  // Only a loan makes income matter, so nobody else's is kept
  const loan = mayNeedLoan({ payment });
  const incomeSource = loan ? oneOf(INCOME_SOURCES, typed.incomeSource) : null;
  return {
    timing: oneOf(TIMINGS, typed.timing),
    priceRange: oneOf(PRICE_RANGES, typed.priceRange),
    request,
    visitDay: request === "visit" ? oneOf(visitDays(now), typed.visitDay) : null,
    callTime: asksCall({ request, contactMethod }) ? oneOf(TIMES_OF_DAY, typed.callTime) : null,
    contactMethod,
    tradeIn: oneOf(TRADE_INS, typed.tradeIn),
    // Someone who pays the whole price pays nothing "down"
    downPayment: payment === "cash" ? null : oneOf(DOWN_PAYMENTS, typed.downPayment),
    payment,
    incomeRange: loan ? oneOf(INCOME_RANGES, typed.incomeRange) : null,
    incomeSource,
    // For how long means nothing without a source
    incomeTime: incomeSource && oneOf(INCOME_TIMES, typed.incomeTime),
  };
}

/** Reads what was filled in. Anything that is missing or wrong is null. */
function readDetails(details: Details, now?: Date) {
  const tapped = readTapped(details, now);
  const needed = needs(tapped);
  const email = text(details.email).toLowerCase();
  const validEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) && email.length <= 254;
  return {
    tapped,
    needed,
    name: text(details.name),
    mobile: needed.mobile ? readMobile(text(details.mobile)) : null,
    email: needed.email && validEmail ? email : null,
    wantedCar: text(details.wantedCar),
  };
}

/** What is still missing or wrong, in the order the shopper is asked for it. */
export function detailProblems(details: Details, now?: Date): Problem[] {
  const read = readDetails(details, now);
  const { request, visitDay, contactMethod } = read.tapped;
  const problems: Problem[] = [];
  if (!request || (request === "call" && !contactMethod)) problems.push("request");
  // No day is an answer too, but a day that has passed is not
  if (request === "visit" && details.visitDay && !visitDay) problems.push("visitDay");
  if (request === "visit" && !contactMethod) problems.push("contactMethod");
  if (!read.name || read.name.length > 100) problems.push("name");
  if (read.needed.mobile && !read.mobile) problems.push("mobile");
  if (read.needed.email && !read.email) problems.push("email");
  if (read.wantedCar.length > 200) problems.push("wantedCar");
  return problems;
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
  const carUse = oneOf(CAR_USES, typed.carUse);
  // The form cannot send these, so there is nobody to explain it to.
  if (!carUse || !isZipCode(typed.zipCode)) throw new Error("Not from the form");

  const { tapped, name, mobile, email, wantedCar } = readDetails(details, now);
  const { request, contactMethod } = tapped;
  const problems = detailProblems(details, now);
  if (typed.agreed !== true) problems.push("consent");

  if (problems.length || !request || !contactMethod) return { lead: null, problems };
  return {
    lead: {
      zipCode: typed.zipCode,
      dealerId: text(typed.dealerId),
      carUse,
      ad: {
        source: adText(typed.ad?.source),
        campaign: adText(typed.ad?.campaign),
        content: adText(typed.ad?.content),
      },
      name,
      mobile,
      email,
      wantedCar: wantedCar || null,
      ...tapped,
      ...(askIncome ? {} : { incomeRange: null, incomeSource: null, incomeTime: null }),
      request,
      contactMethod,
    },
    problems: [],
  };
}
