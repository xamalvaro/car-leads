"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { isLanguage } from "@/language/language";
import { wordsFor } from "@/words/words";
import styles from "./About.module.css";
import { Footer } from "./Footer";
import { StreetSign } from "./StreetSign";

/** For an address that has no page. It gets no properties, so it reads the language itself. */
export function NotFound() {
  const [, first] = usePathname().split("/");
  const language = isLanguage(first) ? first : "en";
  const words = wordsFor(language);

  return (
    <>
      <StreetSign title={words.notFound.title} language={language} words={words}>
        <p>{words.notFound.help}</p>
        <Link className={styles.start} href={`/${language}`}>
          {words.notFound.start}
        </Link>
      </StreetSign>
      <Footer language={language} words={words} />
    </>
  );
}
