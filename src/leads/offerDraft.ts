import { useMemo, useSyncExternalStore } from "react";
import { formatDollars } from "@/money/dollars";
import type { Suggestion } from "@/stock/pickCars";
import { californiaDay } from "./californiaDay";

/** A car on its way to the shopper. */
export type Choice = {
  id: string;
  /** The price as typed. */
  price: string;
  /** The price in the car list when it was chosen. Another one now has to be checked again. */
  listed: number;
  /** Someone checked that it is here and priced right. */
  checked: boolean;
};

export const chosen = ({ car }: Suggestion): Choice => ({
  id: car.id,
  price: formatDollars(car.price),
  listed: car.price,
  checked: false,
});

const listeners = new Set<() => void>();
/** For a browser that does not let us keep anything. */
const memory = new Map<string, string>();

/** One for each sending, and only for today: tomorrow a car may be gone. */
const keyOf = (leadId: string, after: string | null) =>
  `cars for ${leadId} after ${after ?? "none"} on ${californiaDay(new Date())}`;

function read(key: string) {
  try {
    return sessionStorage.getItem(key);
  } catch {
    return memory.get(key) ?? null;
  }
}

/**
 * Keeps the cars being checked in this browser tab, so they are still there after a look
 * at the list. Only car numbers and prices, nothing about the shopper.
 */
export function saveDraft(leadId: string, after: string | null, choices: Choice[]) {
  const key = keyOf(leadId, after);
  const text = JSON.stringify(choices);
  try {
    sessionStorage.setItem(key, text);
  } catch {
    memory.set(key, text);
  }
  listeners.forEach((listener) => listener());
}

function listen(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

/** The cars being checked for the sending after this one. Null if nobody changed the bot's cars. */
export function useDraft(leadId: string, after: string | null): Choice[] | null {
  const text = useSyncExternalStore(listen, () => read(keyOf(leadId, after)), () => null);
  return useMemo(() => text && JSON.parse(text), [text]);
}
