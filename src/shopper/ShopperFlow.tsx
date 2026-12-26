"use client";

import { useSearchParams } from "next/navigation";
import {
  Suspense,
  useEffect,
  useLayoutEffect,
  useRef,
  useTransition,
  type ComponentProps,
  type ReactNode,
} from "react";
import { CarScene } from "@/cars/CarScene";
import type { Language } from "@/language/language";
import { asksIncome } from "@/leads/actions";
import { mayNeedLoan, type Details } from "@/leads/newLead";
import { motionTime } from "@/theme/motion";
import { wordsFor } from "@/words/words";
import { rememberAd } from "./ad";
import { CarUseScreen } from "./CarUseScreen";
import { changeDealerRequest, currentDealerRequest, useDealerRequest } from "./dealerRequest";
import { DetailsScreen } from "./DetailsScreen";
import { ListScreen } from "./ListScreen";
import { ListSoFar } from "./ListSoFar";
import { RequestQuestion, type TapStep } from "./RequestQuestion";
import { contactSteps, furthestRequestStep, listSteps, type RequestStep } from "./requestSteps";
import { SendScreen } from "./SendScreen";
import { SentScreen } from "./SentScreen";
import styles from "./ShopperFlow.module.css";
import { StartScreen } from "./StartScreen";
import { allSteps, stepToShow, type Step } from "./steps";
import { ZipCodeScreen } from "./ZipCodeScreen";

/** The shopper's visit: a free list of what to bring, then their request to a dealer. */
export function ShopperFlow({ language }: { language: Language }) {
  const words = wordsFor(language);
  // The prerendered page has no query, so it always shows the landing page.
  return (
    <Suspense
      fallback={
        <Street use="school" at="start" language={language} words={words} lookAt={null}>
          <StartScreen words={words} onStart={() => {}} />
        </Street>
      }
    >
      <Steps language={language} />
    </Suspense>
  );
}

function Steps({ language }: { language: Language }) {
  const words = wordsFor(language);
  const query = useSearchParams();
  const request = useDealerRequest();
  const { details } = request;
  const askIncome = !!request.askIncome;
  // Which dealers fit depends on the language, so a change of language asks again
  const found = request.found?.language === language ? request.found : null;
  const steps = allSteps(details, askIncome);
  const requested = query.get("step");
  const step = stepToShow(requested, {
    started: request.askIncome !== null,
    carChosen: !!request.carUse,
    dealersFound: !!found?.dealers.length,
    steps,
    furthest: furthestRequestStep(details),
    sent: !!request.sent,
  });
  const { advance, stay } = useStepChange(step);
  const [starting, startStarting] = useTransition();
  const forList = listSteps(details, askIncome);
  const forContact = contactSteps(details);

  useEffect(() => rememberAd(new URLSearchParams(query)), [query]);

  function start() {
    startStarting(async () => {
      // Without an answer from the server, the income questions stay out
      const askIncome = await asksIncome().catch(() => false);
      // Once more, after an earlier request was sent
      changeDealerRequest({ askIncome, sent: null });
      openStep("carUse");
    });
  }

  function changeDetails(changed: Partial<Details>) {
    const all = { ...currentDealerRequest().details, ...changed };
    if (!mayNeedLoan(all)) Object.assign(all, { incomeRange: null, incomeSource: null });
    // For how long means nothing without a source
    if (!all.incomeSource) all.incomeTime = null;
    changeDealerRequest({ details: all });
  }

  /** The step after this one, or before it, which can depend on the answer just given. */
  function besideStep(step: Step, by: 1 | -1): Step {
    const steps = allSteps(currentDealerRequest().details, askIncome);
    return steps[steps.indexOf(step) + by];
  }

  const goBack = () => openStep(besideStep(step, -1));
  const goOn = () => openStep(besideStep(step, 1));

  return (
    <Street
      use={request.carUse ?? "school"}
      at={step}
      language={language}
      words={words}
      details={isRequestStep(step) ? details : undefined}
      lookAt={isTapStep(step) || step === "details" ? step : null}
      leaving={step === "sent"}
    >
      {step === "start" && <StartScreen words={words} busy={starting} onStart={start} />}
      {step === "carUse" && (
        <CarUseScreen
          words={words}
          carUse={request.carUse}
          onAnswer={(carUse) => {
            changeDealerRequest({ carUse });
            advance(motionTime("--motion-answer"), () => besideStep(step, 1));
          }}
          onBack={goBack}
        />
      )}
      {isTapStep(step) && forList.includes(step) && (
        <ListSoFar details={details} askIncome={askIncome} words={words} />
      )}
      {isTapStep(step) && (
        <RequestQuestion
          key={step}
          step={step}
          steps={forList.includes(step) ? forList : forContact}
          details={details}
          language={language}
          words={words}
          onAnswer={(changed) => {
            changeDetails(changed);
            advance(motionTime("--motion-answer"), () => besideStep(step, 1));
          }}
          onClear={(changed) => {
            changeDetails(changed);
            stay();
          }}
          onBack={goBack}
          onNext={goOn}
        />
      )}
      {step === "list" && (
        <ListScreen details={details} words={words} onNext={goOn} onBack={goBack} />
      )}
      {step === "zipCode" && (
        <ZipCodeScreen
          request={request}
          language={language}
          words={words}
          // After a change of language, back to the question they were at
          onFound={() => {
            if (!forContact.some((name) => name === requested)) goOn();
          }}
          onBack={goBack}
        />
      )}
      {step === "details" && found && (
        <DetailsScreen
          request={request}
          steps={forContact}
          words={words}
          onNext={goOn}
          onBack={goBack}
        />
      )}
      {step === "send" && found && (
        <SendScreen
          request={request}
          steps={forContact}
          found={found}
          language={language}
          words={words}
          onSent={goOn}
          onSolve={openStep}
          onBack={goBack}
        />
      )}
      {step === "sent" && request.sent && (
        <SentScreen sent={request.sent} words={words} onAgain={() => openStep("start")} />
      )}
    </Street>
  );
}

/** The car in its street, and the sign or card with what is asked now. */
function Street({ children, ...scene }: ComponentProps<typeof CarScene> & { children: ReactNode }) {
  const long: readonly Step[] = ["start", "list", "details", "send"];
  return (
    <main
      className={long.includes(scene.at) ? `${styles.flow} ${styles.longForm}` : styles.flow}
      data-fills-window
      data-under-sky
      data-road-trip
    >
      <CarScene {...scene} />
      <div className={styles.panel}>{children}</div>
    </main>
  );
}

function isRequestStep(step: Step): step is RequestStep {
  return isTapStep(step) || step === "details" || step === "send";
}

function isTapStep(step: Step): step is TapStep {
  const others: readonly Step[] = ["start", "carUse", "list", "zipCode", "details", "send", "sent"];
  return !others.includes(step);
}

/** Puts the step in the address, so the browser's Back button works. */
function openStep(step: Step) {
  const query = new URLSearchParams(window.location.search);
  if (step === "start") query.delete("step");
  else query.set("step", step);
  const search = query.size ? `?${query}` : "";
  window.history.pushState(null, "", `${window.location.pathname}${search}`);
}

/** Starts each new step at the top, with its heading read out. */
function useStepChange(step: Step) {
  const shown = useRef(step);
  const waiting = useRef<number | undefined>(undefined);

  useLayoutEffect(() => {
    if (shown.current === step) return;
    shown.current = step;
    window.scrollTo(0, 0);
    document
      .querySelector<HTMLElement>("main h1")
      ?.focus({ preventScroll: true });
  }, [step]);

  // Leaving by another route, such as the browser's Back button, cancels the
  // wait. A plain effect may run late, and cancel the answer after this one.
  useLayoutEffect(() => () => window.clearTimeout(waiting.current), [step]);

  /** Moves on once the answer has appeared on the car. A second tap restarts it. */
  function advance(delay: number, next: () => Step) {
    stay();
    waiting.current = window.setTimeout(
      () => openStep(next()),
      delay,
    );
  }

  /** Stays here after all, because the shopper is still answering. */
  function stay() {
    window.clearTimeout(waiting.current);
  }

  return { advance, stay };
}
