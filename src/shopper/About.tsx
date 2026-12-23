"use client";

import Link from "next/link";
import type { Language } from "@/language/language";
import { CONTACT_EMAIL } from "@/words/names";
import type { Words } from "@/words/words";
import styles from "./About.module.css";
import { StreetSign } from "./StreetSign";

/** Who we are. */
export function About({ language, words }: { language: Language; words: Words }) {
  const { about } = words;

  return (
    <StreetSign title={about.title} language={language} words={words}>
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
    </StreetSign>
  );
}
