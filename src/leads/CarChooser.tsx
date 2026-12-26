"use client";

import { useEffect, useRef, useState } from "react";
import forms from "@/forms/forms.module.css";
import { formatDollars } from "@/money/dollars";
import { carName, formatMiles } from "@/stock/car";
import { findCars, type Suggestion } from "@/stock/pickCars";
import { fill, type Words } from "@/words/words";
import styles from "./carPicks.module.css";

const SHOWN = 8;

type Props = {
  /** The best first. */
  suggestions: Suggestion[];
  words: Words;
  onChoose: (suggestion: Suggestion) => void;
  onClose: () => void;
};

/** Every other car in stock, the best ones first, over the page. */
export function CarChooser({ suggestions, words, onChoose, onClose }: Props) {
  const { bodyTypes, carPicks } = words;
  const { chooser } = carPicks;
  const dialog = useRef<HTMLDialogElement>(null);
  const [typed, setTyped] = useState("");
  const found = findCars(suggestions, typed, words.bodyTypes);

  useEffect(() => dialog.current?.showModal(), []);

  return (
    <dialog ref={dialog} className={styles.chooser} aria-labelledby="chooser" onClose={onClose}>
      <div className={styles.chooserTop}>
        <h2 id="chooser" className={forms.title}>{chooser.title}</h2>
        <button className={forms.quietButton} onClick={() => dialog.current?.close()}>
          {chooser.close}
        </button>
      </div>
      <div className={forms.field}>
        <label className={forms.label} htmlFor="find-car">{chooser.search}</label>
        <input
          id="find-car"
          className={forms.input}
          autoComplete="off"
          value={typed}
          onChange={(event) => setTyped(event.target.value)}
        />
      </div>
      <ul className={styles.found}>
        {found.slice(0, SHOWN).map((suggestion) => {
          const { car, price, alreadySent } = suggestion;
          return (
            <li key={car.id}>
              <button onClick={() => onChoose(suggestion)}>
                <strong>{carName(car)}</strong>
                <span>
                  {bodyTypes[car.bodyType]}, {fill(carPicks.miles, { miles: formatMiles(car.miles) })},{" "}
                  {formatDollars(car.price)}
                </span>
                {alreadySent && <span className={styles.quiet}>{carPicks.alreadySent}</span>}
                {price && <span className={styles.quiet}>{carPicks.price[price]}</span>}
              </button>
            </li>
          );
        })}
      </ul>
      <p role="status" className={styles.quiet}>
        {!found.length ? chooser.none : found.length > SHOWN && chooser.more}
      </p>
    </dialog>
  );
}
