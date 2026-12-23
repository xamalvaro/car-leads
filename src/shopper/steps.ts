import { budgetPlan, type Answers } from "@/budgetPlan/budgetPlan";
import { isComplete, QUESTIONS, type Question } from "@/budgetPlan/questions";
import type { RequestStep } from "./requestSteps";

/** One screen of the shopper's visit. The first question is the landing page. */
export type Step = Question | "plan" | "zipCode" | RequestStep | "code" | "sent";

/** How far a shopper is with asking for a dealer, after their plan. */
export type RequestProgress = {
  dealersFound: boolean;
  /** The steps of the request, and the furthest one they can open. */
  steps: readonly RequestStep[];
  furthest: RequestStep;
  codeSent: boolean;
  sent: boolean;
};

/** The first unanswered question, or the plan once there is none. */
export function nextStep(answers: Partial<Answers>): Step {
  return QUESTIONS.find((question) => answers[question] === undefined) ?? "plan";
}

/** Where "Back" goes. A shopper changing an answer returns to their plan. */
export function previousStep(question: Question, answers: Partial<Answers>): Step {
  return isComplete(answers) ? "plan" : QUESTIONS[QUESTIONS.indexOf(question) - 1];
}

function furthestStep(
  answers: Partial<Answers>,
  { dealersFound, furthest, codeSent }: RequestProgress,
): Step {
  // Without room for a car, the plan offers no dealer.
  if (!isComplete(answers)) return nextStep(answers);
  if (budgetPlan(answers).verdict.kind !== "enough") return "plan";
  if (!dealersFound) return "zipCode";
  return codeSent ? "code" : furthest;
}

/** The step an address asks for, unless something before it is still open. */
export function stepToShow(
  requested: string | null,
  answers: Partial<Answers>,
  progress: RequestProgress,
): Step {
  const steps: readonly Step[] = [
    ...QUESTIONS,
    "plan",
    "zipCode",
    ...progress.steps,
    "code",
    "sent",
  ];
  const asked = steps.findIndex((step) => step === requested);
  // The Back button must not lead to sending the same request twice.
  if (progress.sent && asked > steps.indexOf("plan")) return "sent";
  const reachable = steps.indexOf(furthestStep(answers, progress));
  return steps[Math.max(0, Math.min(asked, reachable))];
}
