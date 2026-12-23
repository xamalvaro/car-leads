import type { Answers } from "@/budgetPlan/budgetPlan";

export type Question = keyof Answers;

export const QUESTIONS = [
  "carUse",
  "total",
  "insurance",
  "gas",
  "downPayment",
  "timing",
] as const satisfies readonly Question[];

/** One screen of the shopper's visit. The first question is the landing page. */
export type Step = Question | "plan";

const STEPS: readonly Step[] = [...QUESTIONS, "plan"];

export function isComplete(answers: Partial<Answers>): answers is Answers {
  return QUESTIONS.every((question) => answers[question] !== undefined);
}

/** The first unanswered question, or the plan once there is none. */
export function nextStep(answers: Partial<Answers>): Step {
  return QUESTIONS.find((question) => answers[question] === undefined) ?? "plan";
}

/** Where "Back" goes. A shopper changing an answer returns to their plan. */
export function previousStep(question: Question, answers: Partial<Answers>): Step {
  return isComplete(answers) ? "plan" : QUESTIONS[QUESTIONS.indexOf(question) - 1];
}

/** The step an address asks for, unless earlier questions are still open. */
export function stepToShow(requested: string | null, answers: Partial<Answers>): Step {
  const asked = STEPS.findIndex((step) => step === requested);
  const reachable = STEPS.indexOf(nextStep(answers));
  return STEPS[Math.max(0, Math.min(asked, reachable))];
}
