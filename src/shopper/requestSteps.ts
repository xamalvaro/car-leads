import { asksCall, detailProblems, mayNeedLoan, type Details, type Problem } from "@/leads/newLead";

/** What we ask, one screen each, to send a request to a dealer. */
export type RequestStep =
  | "payment"
  | "incomeRange"
  | "incomeSource"
  | "incomeTime"
  | "downPayment"
  | "tradeIn"
  | "priceRange"
  | "timing"
  | "request"
  | "callTime"
  | "visitDay"
  | "contactMethod"
  | "details"
  | "send";

/** What a dealership looks at to say if someone qualifies. The shopper's free list is made from it. */
export function listSteps(
  details: Pick<Details, "payment" | "incomeSource">,
  askIncome: boolean,
): RequestStep[] {
  const income = askIncome && mayNeedLoan(details);
  return [
    "payment",
    ...(income ? (["incomeRange", "incomeSource"] as const) : []),
    ...(income && details.incomeSource ? (["incomeTime"] as const) : []),
    ...(details.payment === "cash" ? [] : (["downPayment"] as const)),
    "tradeIn",
  ];
}

/** The car, and how to reach the shopper. Asked once they want a dealer to answer. */
export function contactSteps(details: Pick<Details, "request" | "contactMethod">): RequestStep[] {
  const call = !details.request || asksCall(details);
  return [
    "priceRange",
    "timing",
    "request",
    ...(call ? (["callTime"] as const) : []),
    ...(details.request === "visit" ? (["visitDay", "contactMethod"] as const) : []),
    "details",
    "send",
  ];
}

/** The steps of a request for a call. */
const LONGEST_REQUEST = contactSteps({ request: null, contactMethod: null });

/** How many steps the ZIP code screen promises. */
export const REQUEST_LENGTH = LONGEST_REQUEST.length;

/**
 * Where a step is, such as 2 of 6. It counts the steps that an answer can take away too,
 * and skips over them, so that neither number ever goes down along the way.
 */
export function placeOf(step: RequestStep, askIncome: boolean): Place {
  const list = listSteps({ payment: null, incomeSource: "job" }, askIncome);
  const all = list.includes(step) ? list : LONGEST_REQUEST;
  // A visit asks two questions where a call asks one
  const at = step === "visitDay" || step === "contactMethod" ? "callTime" : step;
  return { number: all.indexOf(at) + 1, count: all.length };
}

export type Place = { number: number; count: number };

const STEP_OF_PROBLEM: Partial<Record<Problem, RequestStep>> = {
  request: "request",
  visitDay: "visitDay",
  contactMethod: "contactMethod",
  name: "details",
  mobile: "details",
  email: "details",
  wantedCar: "details",
};

/** Where the shopper can solve the first of these problems. */
export function stepToSolve(problems: Problem[]): RequestStep {
  return (problems[0] && STEP_OF_PROBLEM[problems[0]]) ?? "send";
}

/** The question that decides whether a step is part of the visit at all. */
export const DECIDED_BY: Partial<Record<RequestStep, RequestStep>> = {
  incomeRange: "payment",
  incomeSource: "payment",
  incomeTime: "payment",
  downPayment: "payment",
  callTime: "request",
  visitDay: "request",
  contactMethod: "request",
};

/** As far as the shopper can go: the first step they cannot skip, or the last one. */
export function furthestRequestStep(details: Details): RequestStep {
  return stepToSolve(detailProblems(details));
}
