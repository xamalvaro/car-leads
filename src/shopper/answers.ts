import { useSyncExternalStore } from "react";
import type { Answers } from "@/budgetPlan/budgetPlan";
import { validAnswers, type Question } from "@/budgetPlan/questions";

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

/** Keeps only the answers that still make sense. */
export function parseAnswers(saved: string | null): Partial<Answers> {
  return validAnswers(JSON.parse(saved ?? "{}"));
}
