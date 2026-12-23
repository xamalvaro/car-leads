import type { ReactNode } from "react";
import styles from "./PanelButton.module.css";

type Props = {
  /** The one button a screen wants pressed. */
  main?: boolean;
  /** Waiting for an answer from the server. */
  busy?: boolean;
  children: ReactNode;
} & (
  | { onClick: () => void; submit?: false }
  /** Sends the form it is in. */
  | { onClick?: undefined; submit: true }
);

export function PanelButton({ main = false, busy = false, submit, onClick, children }: Props) {
  return (
    <button
      type={submit ? "submit" : "button"}
      className={main ? `${styles.button} ${styles.main}` : styles.button}
      aria-disabled={busy || undefined}
      onClick={
        busy
          ? // Not `disabled`, which would lose the keyboard's place on the page
            (event) => event.preventDefault()
          : onClick
      }
    >
      {children}
    </button>
  );
}
