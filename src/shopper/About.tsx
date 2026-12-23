"use client";

import Link from "next/link";
import { CarScene } from "@/cars/CarScene";
import type { Language } from "@/language/language";
import { CONTACT_EMAIL } from "@/words/names";
import type { Words } from "@/words/words";
import styles from "./About.module.css";
import screen from "./QuestionScreen.module.css";
import flow from "./ShopperFlow.module.css";

/** Who we are, on the same sign in the same street as the questions. */
export function About({ language, words }: { language: Language; words: Words }) {
  const { about } = words;

  return (
    <main className={flow.flow} data-fills-window data-under-sky>
      <CarScene
        use="school"
        answers={{}}
        language={language}
        words={words}
        lookAt={null}
        drivingFrom={null}
        onArrived={() => {}}
      />
      <div className={flow.panel}>
        <div className={screen.screen}>
          <h1 className={screen.question}>{about.title}</h1>
          <p>{about.why}</p>
          <p>{about.plan}</p>
          <p>{about.dealer}</p>
          <p>
            <strong>{about.moneyTitle}</strong> {about.money}
          </p>
          <p>
            {about.questions}{" "}
            <a className={styles.email} href={`mailto:${CONTACT_EMAIL}`}>
              {CONTACT_EMAIL}
            </a>
          </p>
          {/* Opens the furthest screen their answers allow */}
          <Link className={styles.start} href={`/${language}?step=plan`}>
            {about.start}
          </Link>
        </div>
      </div>
    </main>
  );
}
