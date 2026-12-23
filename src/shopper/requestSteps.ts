import { detailProblems, type Details, type Problem } from "@/leads/newLead";

/** What we ask, one screen each, to send a request to a dealer. */
export type RequestStep =
  | "timing"
  | "priceRange"
  | "request"
  | "callTime"
  | "visitDay"
  | "visitTime"
  | "contactMethod"
  | "tradeIn"
  | "downPayment"
  | "payment"
  | "incomeRange"
  | "incomeSource"
  | "incomeTime"
  | "details"
  | "send";

/** The steps for this shopper, in order. They depend on what was answered before. */
export function requestSteps(
  { request, incomeSource }: Pick<Details, "request" | "incomeSource">,
  askIncome: boolean,
): RequestStep[] {
  return [
    "timing",
    "priceRange",
    "request",
    ...(request === "visit" ? (["visitDay", "visitTime"] as const) : (["callTime"] as const)),
    "contactMethod",
    "tradeIn",
    "downPayment",
    "payment",
    ...(askIncome ? (["incomeRange", "incomeSource"] as const) : []),
    ...(askIncome && incomeSource ? (["incomeTime"] as const) : []),
    "details",
    "send",
  ];
}

const STEP_OF_PROBLEM: Partial<Record<Problem, RequestStep>> = {
  request: "request",
  visitDay: "visitDay",
  visitTime: "visitTime",
  contactMethod: "contactMethod",
  name: "details",
  mobile: "details",
  cannotText: "details",
  email: "details",
  wantedCar: "details",
};

/** Where the shopper can solve the first of these problems. */
export function stepToSolve(problems: Problem[]): RequestStep {
  return (problems[0] && STEP_OF_PROBLEM[problems[0]]) ?? "send";
}

/** As far as the shopper can go: the first step they cannot skip, or the last one. */
export function furthestRequestStep(details: Details): RequestStep {
  return stepToSolve(detailProblems(details));
}
