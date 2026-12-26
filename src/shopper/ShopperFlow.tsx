"use client";

import { useSearchParams } from "next/navigation";
import {
  Suspense,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  useTransition,
  type ComponentProps,
  type ReactNode,
} from "react";
import { CarScene } from "@/cars/CarScene";
import type { Language } from "@/language/language";
import { asksIncome } from "@/leads/actions";
import { readTapped, type Details } from "@/leads/newLead";
import { motionTime } from "@/theme/motion";
import { wordsFor } from "@/words/words";
import { rememberAd } from "./ad";
import { CarUseScreen } from "./CarUseScreen";
import { changeDealerRequest, currentDealerRequest, useDealerRequest } from "./dealerRequest";
import { DetailsScreen } from "./DetailsScreen";
import { ListScreen } from "./ListScreen";
import { ListSoFar } from "./ListSoFar";
import { RequestQuestion, type TapStep } from "./RequestQuestion";
import { contactSteps, furthestRequestStep, listSteps, placeOf, type RequestStep } from "./requestSteps";
import { SendScreen } from "./SendScreen";
import type { Correctable } from "./SendSummary";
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
  // Correcting one answer from the last screen, and then straight back to it. These are the
  // steps there were at that moment.
  const [stepsAtSend, setStepsAtSend] = useState<Step[] | null>(null);
  const forList = listSteps(details, askIncome);
  const forContact = contactSteps(details);
  const correcting = stepsAtSend !== null && isCorrectable(step);

  useEffect(() => rememberAd(new URLSearchParams(query)), [query]);

  // The address says where they are, so that filling in what was missing, such as a name
  // after a reload, does not jump ahead while they type. The ZIP code is the exception:
  // after a change of language, it leads back to the question they were at.
  useEffect(() => {
    if (requested && requested !== step && step !== "zipCode") {
      window.history.replaceState(null, "", addressOf(step));
    }
  }, [requested, step]);

  // However they came back to the first page, the confirmation has done its work
  useEffect(() => {
    if (step === "start" && request.sent) changeDealerRequest({ sent: null });
  }, [step, request.sent]);

  function start() {
    startStarting(async () => {
      // Without an answer from the server, the income questions stay out
      const askIncome = await asksIncome().catch(() => false);
      changeDealerRequest({ askIncome });
      openStep("carUse");
    });
  }

  function changeDetails(changed: Partial<Details>) {
    const all = { ...currentDealerRequest().details, ...changed };
    // Drops what no longer goes with the other answers
    changeDealerRequest({ details: { ...all, ...readTapped(all) } });
  }

  /** The step after this one, or before it, which can depend on the answer just given. */
  function besideStep(step: Step, by: 1 | -1): Step {
    const steps = allSteps(currentDealerRequest().details, askIncome);
    return steps[steps.indexOf(step) + by];
  }

  function nextStep(): Step {
    if (!correcting) return besideStep(step, 1);
    // First what the correction brought up: a new question without an answer, or something it needs
    const { details } = currentDealerRequest();
    const after = allSteps(details, askIncome);
    const open = after.slice(after.indexOf(step) + 1).find(
      (next) => isTapStep(next) && !stepsAtSend.includes(next) && details[next] === null,
    );
    return open ?? furthestRequestStep(details);
  }

  function goBack() {
    if (correcting) return window.history.back();
    setStepsAtSend(null);
    openStep(besideStep(step, -1));
  }

  const goOn = () => openStep(nextStep());

  function correct(step: Correctable) {
    setStepsAtSend(steps);
    openStep(step);
  }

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
      {step === "start" && (
        <StartScreen words={words} sentBefore={request.sentTo !== null} busy={starting} onStart={start} />
      )}
      {step === "carUse" && (
        <CarUseScreen
          words={words}
          carUse={request.carUse}
          onAnswer={(carUse) => {
            changeDealerRequest({ carUse });
            advance(motionTime("--motion-answer"), nextStep);
          }}
          onBack={goBack}
        />
      )}
      {isTapStep(step) && forList.includes(step) && !correcting && (
        <ListSoFar details={details} askIncome={askIncome} words={words} />
      )}
      {isTapStep(step) && (
        <RequestQuestion
          key={step}
          step={step}
          place={placeOf(step, askIncome)}
          details={details}
          news={step === forContact[0] && !correcting ? words.zipCode.inside : undefined}
          language={language}
          words={words}
          onAnswer={(changed) => {
            changeDetails(changed);
            advance(motionTime("--motion-answer"), nextStep);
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
          key={language}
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
          place={placeOf(step, askIncome)}
          words={words}
          onNext={goOn}
          onBack={goBack}
        />
      )}
      {step === "send" && found && (
        <SendScreen
          request={request}
          place={placeOf(step, askIncome)}
          found={found}
          language={language}
          words={words}
          onSent={() => {
            setStepsAtSend(null);
            openStep("sent");
          }}
          onSolve={openStep}
          onCorrect={correct}
          onBack={goBack}
        />
      )}
      {step === "sent" && request.sent && (
        <SentScreen sent={request.sent} language={language} words={words} onAgain={() => openStep("start")} />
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

/** Whether the last screen can lead here to change an answer. */
function isCorrectable(step: Step): step is Correctable {
  return step === "carUse" || step === "zipCode" || (isRequestStep(step) && step !== "send");
}

function isTapStep(step: Step): step is TapStep {
  const others: readonly Step[] = ["start", "carUse", "list", "zipCode", "details", "send", "sent"];
  return !others.includes(step);
}

/** Puts the step in the address, so the browser's Back button works. */
function openStep(step: Step) {
  window.history.pushState(null, "", addressOf(step));
}

function addressOf(step: Step) {
  const query = new URLSearchParams(window.location.search);
  if (step === "start") query.delete("step");
  else query.set("step", step);
  const search = query.size ? `?${query}` : "";
  return `${window.location.pathname}${search}`;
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
