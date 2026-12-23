import { useState } from "react";
import type { Language } from "@/language/language";
import { visitDays } from "@/leads/californiaDay";
import {
  CONTACT_METHODS,
  DOWN_PAYMENTS,
  INCOME_RANGES,
  INCOME_SOURCES,
  INCOME_TIMES,
  PAYMENTS,
  PRICE_RANGES,
  REQUESTS,
  TIMES_OF_DAY,
  TIMINGS,
  TRADE_INS,
  type Details,
} from "@/leads/newLead";
import { formatDollars } from "@/money/dollars";
import { fill, type Words } from "@/words/words";
import { Choice, Choices } from "./Choice";
import { PanelButton } from "./PanelButton";
import { Progress } from "./Progress";
import styles from "./QuestionScreen.module.css";
import type { RequestStep } from "./requestSteps";

/** The steps of a request that are answered with one tap. */
export type TapStep = Exclude<RequestStep, "details" | "send">;

const REQUIRED: readonly TapStep[] = ["request", "visitDay", "visitTime", "contactMethod"];
const PRIVATE: readonly TapStep[] = ["incomeRange", "incomeSource", "incomeTime"];

/** One question about the shopper's request, answered with one tap. */
export function RequestQuestion({
  step,
  steps,
  details,
  language,
  words,
  onAnswer,
  onClear,
  onBack,
  onNext,
}: {
  step: TapStep;
  steps: readonly RequestStep[];
  details: Details;
  language: Language;
  words: Words;
  onAnswer: (changed: Partial<Details>) => void;
  /** Takes back an answer that is not needed, and stays here. */
  onClear: (changed: Partial<Details>) => void;
  onBack: () => void;
  onNext: () => void;
}) {
  const { contact, questions } = words;
  const chosen = details[step];
  // Only for a shopper who comes back: a first answer moves on by itself
  const [answeredBefore] = useState(chosen !== null);
  const required = REQUIRED.includes(step);
  const number = steps.indexOf(step) + 1;
  const { title, help } = contact.steps[step];
  const choices = choicesFor(step, contact, language);

  return (
    <div className={styles.screen}>
      <Progress number={number} count={steps.length} share={number / (steps.length + 1)} words={words} />
      <h1 id="question" className={styles.question} tabIndex={-1} aria-describedby="progress help">
        {title}
      </h1>
      <p id="help">{help}</p>
      <div role="group" aria-labelledby="question">
        <Choices stacked={choices.length < 4}>
          {choices.map(([value, label]) => (
            <Choice
              key={value}
              label={label}
              selected={value === chosen}
              onClick={() => {
                if (value === chosen && !required) onClear({ [step]: null });
                else onAnswer({ [step]: value });
              }}
            />
          ))}
        </Choices>
      </div>
      <div className={styles.navigation}>
        <PanelButton onClick={onBack}>{questions.back}</PanelButton>
        {answeredBefore && chosen !== null ? (
          <PanelButton main onClick={onNext}>
            {questions.next}
          </PanelButton>
        ) : (
          !required && (
            <PanelButton
              onClick={() => {
                onClear({ [step]: null });
                onNext();
              }}
            >
              {PRIVATE.includes(step) ? contact.noIncome : contact.skip}
            </PanelButton>
          )
        )}
      </div>
    </div>
  );
}

function choicesFor(
  step: TapStep,
  words: Words["contact"],
  language: Language,
): (readonly [value: string | number, label: string])[] {
  switch (step) {
    case "timing":
      return TIMINGS.map((value) => [value, words.timings[value]]);
    case "priceRange":
      return PRICE_RANGES.map((value) => [value, words.priceRanges[value]]);
    case "request":
      return REQUESTS.map((value) => [value, words.requests[value]]);
    case "visitDay":
      return visitDays().map((value) => [value, dayName(value, language)]);
    case "callTime":
    case "visitTime":
      return TIMES_OF_DAY.map((value) => [value, words.timesOfDay[value]]);
    case "contactMethod":
      return CONTACT_METHODS.map((value) => [value, words.contactMethods[value]]);
    case "tradeIn":
      return TRADE_INS.map((value) => [value, words.tradeIns[value]]);
    case "downPayment":
      return DOWN_PAYMENTS.map((value, index) => {
        const amount = formatDollars(value);
        if (value === 0) return [value, words.noDownPayment];
        const last = index === DOWN_PAYMENTS.length - 1;
        return [value, last ? fill(words.orMore, { amount }) : amount];
      });
    case "payment":
      return PAYMENTS.map((value) => [value, words.payments[value]]);
    case "incomeRange":
      return INCOME_RANGES.map((value) => [value, words.incomeRanges[value]]);
    case "incomeSource":
      return INCOME_SOURCES.map((value) => [value, words.incomeSources[value]]);
    case "incomeTime":
      return INCOME_TIMES.map((value) => [value, words.incomeTimes[value]]);
  }
}

function dayName(day: string, language: Language) {
  return new Intl.DateTimeFormat(`${language}-US`, {
    timeZone: "UTC",
    weekday: "short",
    month: "short",
    day: "numeric",
  }).format(new Date(day));
}
