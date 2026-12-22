"use client";

import { useState } from "react";
import { CarDrawing } from "./CarDrawing";
import { CAR_USES, type CarUse } from "./carUse";
import styles from "./ParkingLot.module.css";

/** Four parked cars. Tapping one answers what the car is mostly for. */
export function ParkingLot({
  question,
  useNames,
}: {
  question: string;
  useNames: Record<CarUse, string>;
}) {
  const [selected, setSelected] = useState<CarUse | null>(null);

  return (
    <section
      role="group"
      aria-labelledby="car-use-question"
      className={styles.lot}
    >
      <h2 id="car-use-question" className={styles.question}>
        {question}
      </h2>
      <div className={styles.bays}>
        {CAR_USES.map((use) => (
          <button
            key={use}
            type="button"
            className={styles.bay}
            aria-pressed={selected === use}
            onClick={() => setSelected(use)}
          >
            <CarDrawing use={use} className={styles.car} />
            <span>{useNames[use]}</span>
          </button>
        ))}
      </div>
    </section>
  );
}
