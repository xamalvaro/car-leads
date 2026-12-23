import { CAR_USES } from "@/cars/carUse";
import { isDollars } from "@/money/dollars";
import { TIMINGS, UNSURE, type Answers } from "./budgetPlan";

export type Question = keyof Answers;

/** In the order they are asked. */
export const QUESTIONS = [
  "carUse",
  "total",
  "insurance",
  "gas",
  "downPayment",
  "timing",
] as const satisfies readonly Question[];

export function isComplete(answers: Partial<Answers>): answers is Answers {
  return QUESTIONS.every((question) => answers[question] !== undefined);
}

const isAmount = (value: unknown) => value === UNSURE || isDollars(value);
const isOneOf = (options: readonly unknown[]) => (value: unknown) =>
  options.includes(value);

const IS_VALID: Record<Question, (value: unknown) => boolean> = {
  carUse: isOneOf(CAR_USES),
  total: (value) => isDollars(value) && value > 0,
  insurance: isAmount,
  gas: isAmount,
  downPayment: isAmount,
  timing: isOneOf(TIMINGS),
};

/** Keeps only the answers that make sense, from anything the browser hands over. */
export function validAnswers(values: unknown): Partial<Answers> {
  if (typeof values !== "object" || values === null) return {};
  return Object.fromEntries(
    Object.entries(values).filter(([key, value]) => {
      const question = QUESTIONS.find((name) => name === key);
      return question && IS_VALID[question](value);
    }),
  );
}
