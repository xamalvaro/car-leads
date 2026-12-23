"use client";

import { useLayoutEffect } from "react";
import { chooseDaylight, useDaylight } from "./daylight";
import styles from "./DaylightButton.module.css";

/** Turns night on and off. Starts from the device's own light or dark setting. */
export function DaylightButton({ label }: { label: string }) {
  const daylight = useDaylight();

  // Again after a change of language, which draws the whole document anew
  useLayoutEffect(() => {
    document.documentElement.dataset.daylight = daylight;
  }, [daylight]);

  return (
    <button
      type="button"
      className={styles.button}
      aria-label={label}
      title={label}
      aria-pressed={daylight === "night"}
      onClick={() => chooseDaylight(daylight === "night" ? "day" : "night")}
    >
      {/* Both are drawn, and the stylesheet shows the one a tap leads to */}
      <svg viewBox="0 0 24 24" aria-hidden="true" className={styles.moon}>
        <path d="M20 14.5A8.5 8.5 0 0 1 9.5 4a8.5 8.5 0 1 0 10.5 10.5z" />
      </svg>
      <svg viewBox="0 0 24 24" aria-hidden="true" className={styles.sun}>
        <circle cx="12" cy="12" r="4.5" />
        <path d="M12 2v3M12 19v3M2 12h3M19 12h3M4.9 4.9 7 7M17 17l2.1 2.1M4.9 19.1 7 17M17 7l2.1-2.1" />
      </svg>
    </button>
  );
}
