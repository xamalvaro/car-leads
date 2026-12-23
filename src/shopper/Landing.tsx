import { ParkingLot } from "@/cars/ParkingLot";
import type { CarUse } from "@/cars/carUse";
import type { Words } from "@/words/words";
import styles from "./Landing.module.css";
import { PanelButton } from "./PanelButton";

export function Landing({
  words,
  carUse,
  onChoose,
  onNext,
}: {
  words: Words;
  carUse?: CarUse;
  onChoose: (use: CarUse, car: DOMRect) => void;
  onNext: () => void;
}) {
  const { landing } = words;

  return (
    <main className={styles.landing} data-fills-window data-under-sky>
      <div className={styles.hero}>
        <h1 className={styles.headline} tabIndex={-1}>
          {landing.headline}
        </h1>
        <p>{landing.intro}</p>
        <ul className={styles.promises}>
          {Object.values(landing.promises).map((promise) => (
            <li key={promise}>{promise}</li>
          ))}
        </ul>
      </div>
      <ParkingLot
        question={landing.carUseQuestion}
        useNames={words.carUse}
        selected={carUse}
        onChoose={onChoose}
      />
      {carUse && (
        <div className={styles.next}>
          <PanelButton main onClick={onNext}>
            {words.questions.next}
          </PanelButton>
        </div>
      )}
    </main>
  );
}
