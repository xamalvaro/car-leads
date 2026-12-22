import { useRef, useState } from "react";
import { formatDollars, MAX_DOLLARS, parseDollars } from "@/money/dollars";
import { fill, type Words } from "@/words/words";
import styles from "./OtherAmount.module.css";
import { PanelButton } from "./PanelButton";

/** Lets the shopper type an amount we did not suggest. */
export function OtherAmount({
  words,
  least,
  initial,
  onUse,
}: {
  words: Words["questions"];
  least: number;
  initial?: number;
  onUse: (amount: number) => void;
}) {
  const [typed, setTyped] = useState(initial === undefined ? "" : String(initial));
  const [wrong, setWrong] = useState(false);
  const input = useRef<HTMLInputElement>(null);

  function use() {
    const amount = parseDollars(typed);
    const usable = amount !== null && amount >= least;
    setWrong(!usable);
    if (usable) onUse(amount);
    else input.current?.focus();
  }

  return (
    <form
      className={styles.form}
      noValidate
      onSubmit={(event) => {
        event.preventDefault();
        use();
      }}
    >
      <label htmlFor="amount">{words.typeAmount}</label>
      <div className={styles.row}>
        <span aria-hidden="true">$</span>
        <input
          id="amount"
          ref={input}
          className={styles.input}
          inputMode="numeric"
          autoComplete="off"
          autoFocus
          value={typed}
          onChange={(event) => setTyped(event.target.value)}
          // So typing replaces an earlier amount instead of adding to it
          onFocus={(event) => event.target.select()}
          aria-invalid={wrong}
          aria-describedby={wrong ? "amount-error" : undefined}
        />
        <PanelButton onClick={use}>{words.useAmount}</PanelButton>
      </div>
      {wrong && (
        <p id="amount-error" className={styles.error} role="alert">
          {fill(words.wrongAmount, {
            least: formatDollars(least),
            most: formatDollars(MAX_DOLLARS),
          })}
        </p>
      )}
    </form>
  );
}
