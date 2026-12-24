import type { Details } from "@/leads/newLead";
import { contactSteps, listSteps, type RequestStep } from "./requestSteps";

/** One screen of the shopper's visit. The first one is the landing page. */
export type Step = "start" | "carUse" | "list" | "zipCode" | RequestStep | "sent";

/** How far a shopper is with asking for a dealer. */
export type RequestProgress = {
  started: boolean;
  carChosen: boolean;
  dealersFound: boolean;
  /** Every screen of this visit, and the furthest step of the request they can open. */
  steps: readonly Step[];
  furthest: RequestStep;
  sent: boolean;
};

/** Every screen for this shopper, in order. It depends on what was answered before. */
export function allSteps(details: Details, askIncome: boolean): Step[] {
  return [
    "start",
    "carUse",
    ...listSteps(details, askIncome),
    "list",
    "zipCode",
    ...contactSteps(details),
    "sent",
  ];
}

function furthestStep({ started, carChosen, dealersFound, furthest }: RequestProgress): Step {
  if (!started) return "start";
  if (!carChosen) return "carUse";
  if (!dealersFound) return "zipCode";
  return furthest;
}

/** The step an address asks for, unless something before it is still open. */
export function stepToShow(requested: string | null, progress: RequestProgress): Step {
  const { steps } = progress;
  const asked = steps.findIndex((step) => step === requested);
  // The Back button must not lead to sending the same request twice.
  if (progress.sent && asked > 0) return "sent";
  const reachable = steps.indexOf(furthestStep(progress));
  return steps[Math.max(0, Math.min(asked, reachable))];
}
