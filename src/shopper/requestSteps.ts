import { detailProblems, mayNeedLoan, type Details, type Problem } from "@/leads/newLead";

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
    "downPayment",
    "tradeIn",
  ];
}

/** The car, and how to reach the shopper. Asked once they want a dealer to answer. */
export function contactSteps({ request }: Pick<Details, "request">): RequestStep[] {
  return [
    "priceRange",
    "timing",
    "request",
    request === "visit" ? "visitDay" : "callTime",
    "contactMethod",
    "details",
    "send",
  ];
}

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

/** As far as the shopper can go: the first step they cannot skip, or the last one. */
export function furthestRequestStep(details: Details): RequestStep {
  return stepToSolve(detailProblems(details));
}
