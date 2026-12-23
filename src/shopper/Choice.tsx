import type { ReactNode } from "react";
import styles from "./Choice.module.css";

/** Answers to tap, two in a row or one under the other. */
export function Choices({ stacked = false, children }: { stacked?: boolean; children: ReactNode }) {
  return (
    <div className={stacked ? `${styles.choices} ${styles.stacked}` : styles.choices}>
      {children}
    </div>
  );
}

export function Choice({
  label,
  selected,
  onClick,
}: {
  label: string;
  selected: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      className={styles.choice}
      aria-pressed={selected}
      onClick={onClick}
    >
      {label}
    </button>
  );
}
