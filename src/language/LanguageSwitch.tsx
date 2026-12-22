"use client";

import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { Suspense } from "react";
import { LANGUAGES, type Language } from "./language";
import styles from "./LanguageSwitch.module.css";

// A language is always named in itself, so these are not translated.
const NAMES: Record<Language, string> = { en: "English", es: "Español" };

type Props = { current: Language; label: string };

/** Links to the same page in each language, keeping the ad details in the address. */
export function LanguageSwitch(props: Props) {
  // The prerendered page has no query, so its links work before scripts load.
  return (
    <Suspense fallback={<LanguageLinks {...props} query="" />}>
      <LanguageLinksWithQuery {...props} />
    </Suspense>
  );
}

function LanguageLinksWithQuery(props: Props) {
  return <LanguageLinks {...props} query={useSearchParams().toString()} />;
}

function LanguageLinks({ current, label, query }: Props & { query: string }) {
  const page = usePathname().replace(/^\/[^/]+/, "");

  return (
    <nav aria-label={label} className={styles.switch}>
      {LANGUAGES.map((language) => (
        <Link
          key={language}
          href={`/${language}${page}${query && `?${query}`}`}
          lang={language}
          hrefLang={language}
          aria-label={`${language.toUpperCase()}, ${NAMES[language]}`}
          aria-current={language === current ? "true" : undefined}
          className={styles.link}
          replace
        >
          {language.toUpperCase()}
        </Link>
      ))}
    </nav>
  );
}
