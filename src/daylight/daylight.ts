import { useSyncExternalStore } from "react";

/** The parking lot by day or by night. */
export type Daylight = "day" | "night";

const STORAGE_KEY = "daylight";
const DARK_DEVICE = "(prefers-color-scheme: dark)";

let chosen: Daylight | null = null;
const listeners = new Set<() => void>();

/**
 * Runs before the page is first drawn, so it never flashes the wrong one. It
 * repeats what currentDaylight does, because no other code has loaded yet.
 */
export const FIRST_DAYLIGHT_SCRIPT = `(function(){var d;try{d=localStorage.getItem("${STORAGE_KEY}")}catch(e){}
if(d!=="day"&&d!=="night")d=matchMedia("${DARK_DEVICE}").matches?"night":"day";
document.documentElement.dataset.daylight=d})()`;

export function useDaylight() {
  return useSyncExternalStore(subscribe, currentDaylight, () => "day" as const);
}

/** Keeps the shopper's choice, in place of their device's setting. */
export function chooseDaylight(daylight: Daylight) {
  chosen = daylight;
  try {
    localStorage.setItem(STORAGE_KEY, daylight);
  } catch {
    // The browser blocks storage. The choice still lasts until a reload.
  }
  listeners.forEach((notify) => notify());
}

function currentDaylight(): Daylight {
  return (
    chosen ??
    savedDaylight() ??
    (window.matchMedia(DARK_DEVICE).matches ? "night" : "day")
  );
}

function savedDaylight(): Daylight | null {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    return saved === "day" || saved === "night" ? saved : null;
  } catch {
    return null;
  }
}

function subscribe(listener: () => void) {
  const device = window.matchMedia(DARK_DEVICE);
  listeners.add(listener);
  device.addEventListener("change", listener);
  return () => {
    listeners.delete(listener);
    device.removeEventListener("change", listener);
  };
}
