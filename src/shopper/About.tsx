"use client";

import Link from "next/link";
import type { Language } from "@/language/language";
import type { Words } from "@/words/words";
import styles from "./About.module.css";
import { ContactEmail } from "./ContactEmail";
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
        <ContactEmail />
      </p>
      {/* Opens the furthest screen their answers allow */}
      <Link className={styles.start} href={`/${language}?step=send`}>
        {about.start}
      </Link>
    </StreetSign>
  );
}
