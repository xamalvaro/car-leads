"use client";

import Link from "next/link";
import type { Language } from "@/language/language";
import type { Words } from "@/words/words";
import styles from "./About.module.css";
import { StreetSign } from "./StreetSign";

type Props = { names: string[]; language: Language; words: Words };

/** The dealers a shopper's request can go to. */
export function Dealerships({ names, language, words }: Props) {
  const { about, dealerships } = words;

  return (
    <StreetSign title={dealerships.title} language={language} words={words}>
      <p>{names.length > 0 ? dealerships.help : dealerships.none}</p>
      {names.length > 0 && (
        <ul className={styles.names}>
          {names.map((name) => (
            <li key={name}>{name}</li>
          ))}
        </ul>
      )}
      <p>{dealerships.money}</p>
      {/* Opens the furthest screen their answers allow */}
      <Link className={styles.start} href={`/${language}?step=send`}>
        {about.start}
      </Link>
    </StreetSign>
  );
}
