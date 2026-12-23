"use client";

import { useSearchParams } from "next/navigation";
import { Suspense, useEffect, useLayoutEffect, useRef, useState } from "react";
import { CarScene } from "@/cars/CarScene";
import type { CarUse } from "@/cars/carUse";
import type { Language } from "@/language/language";
import type { Details } from "@/leads/newLead";
import { motionTime } from "@/theme/motion";
import { wordsFor } from "@/words/words";
import { rememberAd } from "./ad";
import { CodeScreen } from "./CodeScreen";
import { changeDealerRequest, currentDealerRequest, useDealerRequest } from "./dealerRequest";
import { DetailsScreen } from "./DetailsScreen";
import { Landing } from "./Landing";
import { RequestQuestion, type TapStep } from "./RequestQuestion";
import { furthestRequestStep, requestSteps, type RequestStep } from "./requestSteps";
import { SendScreen } from "./SendScreen";
import { SentScreen } from "./SentScreen";
import styles from "./ShopperFlow.module.css";
import { stepToShow, type Step } from "./steps";
import { ZipCodeScreen } from "./ZipCodeScreen";

/** The shopper's visit: a car, their ZIP code, then their request to a dealer. */
export function ShopperFlow({ language }: { language: Language }) {
  // The prerendered page has no query, so it always shows the landing page.
  return (
    <Suspense
      fallback={
        <Landing
          words={wordsFor(language)}
          onChoose={() => {}}
          onNext={() => {}}
        />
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
  // Which dealers fit depends on the language, so a change of language asks again
  const found = request.found?.language === language ? request.found : null;
  const asked = requestSteps(request.details, !!found?.askIncome);
  const requested = query.get("step");
  const step = stepToShow(requested, {
    carChosen: !!request.carUse,
    dealersFound: !!found?.dealers.length,
    steps: asked,
    furthest: furthestRequestStep(request.details),
    codeSent: !!request.waiting,
    sent: !!request.sent,
  });
  const { advance, stay } = useStepChange(step);
  // Where the tapped car was on the landing page, until it has driven in
  const [drivingFrom, setDrivingFrom] = useState<DOMRect | null>(null);

  useEffect(() => rememberAd(new URLSearchParams(query)), [query]);

  function chooseCar(use: CarUse, car: DOMRect) {
    // Once more, after an earlier request was sent
    changeDealerRequest({ carUse: use, sent: null });
    setDrivingFrom(car);
    openStep("zipCode");
  }

  function changeDetails(changed: Partial<Details>) {
    const { details } = currentDealerRequest();
    // For how long means nothing without a source
    const noSource = changed.incomeSource === null && { incomeTime: null };
    changeDealerRequest({ details: { ...details, ...changed, ...noSource } });
  }

  /** The step after this one, or before it, which can depend on the answer just given. */
  function besideStep(step: RequestStep, by: 1 | -1): Step {
    const steps = requestSteps(currentDealerRequest().details, !!found?.askIncome);
    return steps[steps.indexOf(step) + by] ?? "zipCode";
  }

  const isLongForm = step === "details" || step === "send";
  // Later steps are only reachable with a car chosen
  if (step === "carUse" || !request.carUse) {
    return (
      <Landing
        words={words}
        carUse={request.carUse ?? undefined}
        onChoose={chooseCar}
        onNext={() => openStep("zipCode")}
      />
    );
  }

  return (
    <main
      className={isLongForm ? `${styles.flow} ${styles.longForm}` : styles.flow}
      data-fills-window
      data-under-sky
      data-road-trip
    >
      <CarScene
        use={request.carUse}
        at={step}
        language={language}
        words={words}
        details={isRequestStep(step) || step === "code" ? request.details : undefined}
        lookAt={isTapStep(step) || step === "details" || step === "code" ? step : null}
        leaving={step === "sent"}
        drivingFrom={drivingFrom}
        onArrived={() => setDrivingFrom(null)}
      />
      <div className={styles.panel}>
        {step === "zipCode" && (
          <ZipCodeScreen
            request={request}
            language={language}
            words={words}
            // After a change of language, back to the question they were at
            onFound={() => {
              if (requested === "code") openStep("send");
              else if (!asked.some((name) => name === requested)) openStep("timing");
            }}
            onBack={() => openStep("carUse")}
          />
        )}
        {isTapStep(step) && (
          <RequestQuestion
            key={step}
            step={step}
            steps={asked}
            details={request.details}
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
            onBack={() => openStep(besideStep(step, -1))}
            onNext={() => openStep(besideStep(step, 1))}
          />
        )}
        {step === "details" && found && (
          <DetailsScreen
            request={request}
            steps={asked}
            textsCode={found.textsCode}
            words={words}
            onNext={() => openStep("send")}
            onBack={() => openStep(besideStep("details", -1))}
          />
        )}
        {step === "send" && found && (
          <SendScreen
            request={request}
            steps={asked}
            found={found}
            language={language}
            words={words}
            onCodeSent={() => openStep("code")}
            onSent={() => openStep("sent")}
            onSolve={openStep}
            onBack={() => openStep("details")}
          />
        )}
        {step === "code" && request.waiting && (
          <CodeScreen
            waiting={request.waiting}
            language={language}
            words={words}
            onSent={() => openStep("sent")}
            onBack={() => openStep("details")}
          />
        )}
        {step === "sent" && request.sent && (
          <SentScreen sent={request.sent} words={words} onAgain={() => openStep("carUse")} />
        )}
      </div>
    </main>
  );
}

function isRequestStep(step: Step): step is RequestStep {
  return isTapStep(step) || step === "details" || step === "send";
}

function isTapStep(step: Step): step is TapStep {
  const others: readonly Step[] = ["carUse", "zipCode", "details", "send", "code", "sent"];
  return !others.includes(step);
}

/** Puts the step in the address, so the browser's Back button works. */
function openStep(step: Step) {
  const query = new URLSearchParams(window.location.search);
  if (step === "carUse") query.delete("step");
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
