import Link from "next/link";
import type { Language } from "@/language/language";
import { MAKER } from "@/words/names";
import type { Words } from "@/words/words";
import styles from "./Footer.module.css";

/** At the bottom of the shopper's pages. */
export function Footer({ language, words: { about, dealerships, footer } }: { language: Language; words: Words }) {
  return (
    <footer className={styles.footer}>
      <Link href={`/${language}/about`}>{about.link}</Link>
      <Link href={`/${language}/dealerships`}>{dealerships.title}</Link>
      {/* Not loaded ahead: hardly any shopper opens it */}
      <Link href={`/${language}/dealer/sign-in`} prefetch={false}>{footer.signIn}</Link>
      <a href={MAKER.address}>
        {footer.builtBy} {MAKER.name}
      </a>
    </footer>
  );
}
