import { useSyncExternalStore } from "react";
import { TIMINGS, UNSURE, type Answers } from "@/budgetPlan/budgetPlan";
import { CAR_USES } from "@/cars/carUse";
import { isDollars } from "@/money/dollars";
import { QUESTIONS, type Question } from "./steps";

// Kept in this browser tab only, so answers survive a reload or a change of
// language, and are gone once the tab is closed.
const STORAGE_KEY = "answers";
const NO_ANSWERS: Partial<Answers> = {};

let answers: Partial<Answers> | null = null;
const listeners = new Set<() => void>();

export function useAnswers() {
  return useSyncExternalStore(subscribe, currentAnswers, () => NO_ANSWERS);
}

export function currentAnswers(): Partial<Answers> {
  answers ??= readSaved();
  return answers;
}

export function saveAnswer<Q extends Question>(question: Q, answer: Answers[Q]) {
  answers = { ...currentAnswers(), [question]: answer };
  try {
    sessionStorage.setItem(STORAGE_KEY, JSON.stringify(answers));
  } catch {
    // The browser blocks storage. The answers still last until a reload.
  }
  listeners.forEach((notify) => notify());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

function readSaved(): Partial<Answers> {
  try {
    return parseAnswers(sessionStorage.getItem(STORAGE_KEY));
  } catch {
    return NO_ANSWERS;
  }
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

/** Keeps only the answers that still make sense. */
export function parseAnswers(saved: string | null): Partial<Answers> {
  const values: unknown = JSON.parse(saved ?? "{}");
  if (typeof values !== "object" || values === null) return NO_ANSWERS;
  return Object.fromEntries(
    Object.entries(values).filter(([key, value]) => {
      const question = QUESTIONS.find((name) => name === key);
      return question && IS_VALID[question](value);
    }),
  );
}
