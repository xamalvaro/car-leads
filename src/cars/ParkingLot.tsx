import { CarDrawing } from "./CarDrawing";
import { CAR_USES, type CarUse } from "./carUse";
import styles from "./ParkingLot.module.css";
import { Skyline } from "./Skyline";

/** Four parked cars. Tapping one answers what the car is mostly for. */
export function ParkingLot({
  question,
  useNames,
  selected,
  onChoose,
}: {
  question: string;
  useNames: Record<CarUse, string>;
  selected?: CarUse;
  /** Also says where the car is on the screen, so it can drive on from there. */
  onChoose: (use: CarUse, car: DOMRect) => void;
}) {
  return (
    <section
      role="group"
      aria-labelledby="car-use-question"
      className={styles.lot}
    >
      <div className={styles.skyline} aria-hidden="true">
        <svg viewBox="-300 -72 900 72" preserveAspectRatio="xMidYMax meet">
          <Skyline sunX={400} />
        </svg>
      </div>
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
            onClick={({ currentTarget }) => {
              const car = currentTarget.querySelector("svg") ?? currentTarget;
              onChoose(use, car.getBoundingClientRect());
            }}
          >
            <CarDrawing use={use} className={styles.car} />
            <span>{useNames[use]}</span>
          </button>
        ))}
      </div>
    </section>
  );
}
