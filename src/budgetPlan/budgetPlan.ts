import type { CarUse } from "@/cars/carUse";

export const UNSURE = "unsure";

/** Whole dollars, or the shopper does not know. */
export type Amount = number | typeof UNSURE;

export const TIMINGS = ["thisWeek", "thisMonth", "justLooking"] as const;

export type Timing = (typeof TIMINGS)[number];

export type Answers = {
  carUse: CarUse;
  /** Everything the shopper can spend each month: car, insurance and gas. */
  total: number;
  insurance: Amount;
  gas: Amount;
  /** Paid once, on the day they buy. */
  downPayment: Amount;
  timing: Timing;
};

export type BudgetPlan = {
  /**
   * The total minus the monthly costs the shopper knows. Below zero when they
   * are over. While a cost is missing, this is not car money.
   */
  left: number;
  missing: "insurance" | "gas" | "insuranceAndGas" | null;
  verdict: Verdict;
};

export type Verdict =
  | {
      kind: "enough";
      /** The use the suggested type of car should suit. */
      carUse: CarUse;
      /** The amount to give a dealer, and what it has to cover. */
      tellDealer: { covers: "car" | "carInsuranceAndGas"; amount: number };
    }
  // No car is suggested and no dealer is offered for these two.
  | { kind: "tooLittle" }
  | { kind: "overspent" };

/** At this much a month or less, we suggest no car. Our own cutoff. */
const TOO_LITTLE = 150;

/** Works only from the shopper's own numbers. It never fills in an average. */
export function budgetPlan(answers: Answers): BudgetPlan {
  const { total, insurance, gas } = answers;
  const left = total - known(insurance) - known(gas);
  const missing = missingCosts(insurance, gas);
  return { left, missing, verdict: verdictFor(answers, left, missing) };
}

function known(cost: Amount) {
  return cost === UNSURE ? 0 : cost;
}

function missingCosts(insurance: Amount, gas: Amount): BudgetPlan["missing"] {
  if (insurance === UNSURE) return gas === UNSURE ? "insuranceAndGas" : "insurance";
  return gas === UNSURE ? "gas" : null;
}

function verdictFor(
  { carUse, total }: Answers,
  left: number,
  missing: BudgetPlan["missing"],
): Verdict {
  if (left <= 0) return { kind: "overspent" };
  if (left <= TOO_LITTLE) return { kind: "tooLittle" };
  return {
    kind: "enough",
    carUse,
    tellDealer: missing
      ? { covers: "carInsuranceAndGas", amount: total }
      : { covers: "car", amount: left },
  };
}
