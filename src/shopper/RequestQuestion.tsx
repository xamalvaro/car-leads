import { useRef, useState } from "react";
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
  TIMES_OF_DAY,
  TIMINGS,
  TRADE_INS,
  type Details,
} from "@/leads/newLead";
import { formatDollars } from "@/money/dollars";
import { fill, type Words } from "@/words/words";
import { Choice, Choices } from "./Choice";
import { PanelButton } from "./PanelButton";
import { dayName } from "./dayName";
import { Progress } from "./Progress";
import styles from "./QuestionScreen.module.css";
import type { Place, RequestStep } from "./requestSteps";

/** The steps of a request that are answered with one tap. */
export type TapStep = Exclude<RequestStep, "details" | "send">;

const REQUIRED: readonly TapStep[] = ["request", "contactMethod"];
const PRIVATE: readonly TapStep[] = ["incomeRange", "incomeSource", "incomeTime"];

/** One question about the shopper's request, answered with one tap. */
export function RequestQuestion({
  step,
  place,
  details,
  news,
  language,
  words,
  onAnswer,
  onClear,
  onBack,
  onNext,
}: {
  step: TapStep;
  place: Place;
  details: Details;
  /** Something good to know before this question. */
  news?: string;
  language: Language;
  words: Words;
  onAnswer: (changed: Partial<Details>) => void;
  /** Takes back an answer that is not needed, and stays here. */
  onClear: (changed: Partial<Details>) => void;
  onBack: () => void;
  onNext: () => void;
}) {
  const { contact, questions } = words;
  const choices = choicesFor(step, contact, language);
  const answer = step === "request" ? waySaved(details) : details[step];
  // A day they picked before may have passed
  const chosen = choices.some(([value]) => value === answer) ? answer : null;
  // Only for a shopper who comes back: a first answer moves on by itself
  const [answeredBefore] = useState(chosen !== null);
  // The answer just given is on its way to the next question. Another tap on it, such as the
  // second one of a double tap, means the same answer. Only an earlier one can be taken back.
  const given = useRef<string | number>(null);
  const required = REQUIRED.includes(step);
  const { title, help } = contact.steps[step];

  return (
    <div className={styles.screen}>
      <Progress place={place} words={words} />
      {news && <p id="news"><strong>{news}</strong></p>}
      <h1
        id="question"
        className={styles.question}
        tabIndex={-1}
        aria-describedby={news ? "progress news help" : "progress help"}
      >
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
                if (value === given.current) return;
                if (value === chosen && !required) return onClear({ [step]: null });
                given.current = value;
                if (step === "request") onAnswer(wayAnswered(value as Way));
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
              {skipWords(step, contact)}
            </PanelButton>
          )
        )}
      </div>
    </div>
  );
}

/** The words for an answer to this step. Null if it was skipped. */
export function answerShown(step: TapStep, details: Details, { contact }: Words, language: Language) {
  return choicesFor(step, contact, language).find(([value]) => value === details[step])?.[1] ?? null;
}

/** One question asks for two saved answers: whether to visit, and the way to get in touch. */
const WAYS = [...CONTACT_METHODS, "visit"] as const;

type Way = (typeof WAYS)[number];

function waySaved({ request, contactMethod }: Details): Way | null {
  return request === "visit" ? "visit" : contactMethod;
}

function wayAnswered(way: Way): Partial<Details> {
  // How to agree on the time of a visit is a question of its own
  if (way === "visit") return { request: "visit", contactMethod: null };
  return { request: "call", contactMethod: way };
}

function skipWords(step: TapStep, words: Words["contact"]) {
  if (step === "visitDay") return words.noVisitDay;
  return PRIVATE.includes(step) ? words.noIncome : words.skip;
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
      return WAYS.map((value) => [value, words.requests[value]]);
    case "visitDay":
      return visitDays().map((value) => [value, dayName(value, language)]);
    case "callTime":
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
