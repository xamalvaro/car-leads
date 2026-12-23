import type { RequestStep } from "./requestSteps";

/** One screen of the shopper's visit. The first one is the landing page. */
export type Step = "carUse" | "zipCode" | RequestStep | "code" | "sent";

/** How far a shopper is with asking for a dealer. */
export type RequestProgress = {
  carChosen: boolean;
  dealersFound: boolean;
  /** The steps of the request, and the furthest one they can open. */
  steps: readonly RequestStep[];
  furthest: RequestStep;
  codeSent: boolean;
  sent: boolean;
};

function furthestStep({ carChosen, dealersFound, furthest, codeSent }: RequestProgress): Step {
  if (!carChosen) return "carUse";
  if (!dealersFound) return "zipCode";
  return codeSent ? "code" : furthest;
}

/** The step an address asks for, unless something before it is still open. */
export function stepToShow(requested: string | null, progress: RequestProgress): Step {
  const steps: readonly Step[] = ["carUse", "zipCode", ...progress.steps, "code", "sent"];
  const asked = steps.findIndex((step) => step === requested);
  // The Back button must not lead to sending the same request twice.
  if (progress.sent && asked > 0) return "sent";
  const reachable = steps.indexOf(furthestStep(progress));
  return steps[Math.max(0, Math.min(asked, reachable))];
}
