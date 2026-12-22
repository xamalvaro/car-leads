import type { ReactNode } from "react";
import styles from "./PanelButton.module.css";

export function PanelButton({
  main = false,
  onClick,
  children,
}: {
  /** The one button a screen wants pressed. */
  main?: boolean;
  onClick: () => void;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      className={main ? `${styles.button} ${styles.main}` : styles.button}
      onClick={onClick}
    >
      {children}
    </button>
  );
}
