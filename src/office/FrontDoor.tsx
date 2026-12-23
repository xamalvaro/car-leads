import type { ReactNode } from "react";
import { CarDrawing } from "@/cars/CarDrawing";
import type { Words } from "@/words/words";
import styles from "./frontDoor.module.css";

type Props = { title: string; words: Words["signIn"]; children: ReactNode };

/** The frame of the signed-out screens: a parked car, and the form next to it. */
export function FrontDoor({ title, words, children }: Props) {
  return (
    <div className={styles.door} data-fills-window>
      <aside className={styles.scene}>
        <p className={styles.claim}>{words.claim}</p>
        <div className={styles.wall}>
          <CarDrawing use="family" className={styles.car} />
        </div>
        <ul className={styles.facts}>
          {Object.values(words.facts).map((fact) => (
            <li key={fact.title}>
              <strong>{fact.title}</strong>
              {fact.text}
            </li>
          ))}
        </ul>
      </aside>
      <main className={styles.desk}>
        <h1 className={styles.title}>{title}</h1>
        {children}
      </main>
    </div>
  );
}
