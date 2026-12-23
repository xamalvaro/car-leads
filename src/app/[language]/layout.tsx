import type { Metadata } from "next";
import { Rubik } from "next/font/google";
import { notFound } from "next/navigation";
import { DaylightButton } from "@/daylight/DaylightButton";
import { DaylightScript } from "@/daylight/DaylightScript";
import { isLanguage, LANGUAGES } from "@/language/language";
import { LanguageSwitch } from "@/language/LanguageSwitch";
import { BRAND } from "@/words/names";
import { wordsFor } from "@/words/words";
import "@/theme/theme.css";
import "@/theme/base.css";
import styles from "./layout.module.css";

const rubik = Rubik({ subsets: ["latin"], variable: "--font-rubik" });

export const dynamicParams = false;

export function generateStaticParams() {
  return LANGUAGES.map((language) => ({ language }));
}

export async function generateMetadata({
  params,
}: LayoutProps<"/[language]">): Promise<Metadata> {
  const { language } = await params;
  if (!isLanguage(language)) notFound();
  const { landing } = wordsFor(language);
  return { title: landing.headline, description: landing.intro };
}

export default async function LanguageLayout({
  children,
  params,
}: LayoutProps<"/[language]">) {
  const { language } = await params;
  if (!isLanguage(language)) notFound();
  const words = wordsFor(language);

  return (
    <html lang={language} className={rubik.variable} suppressHydrationWarning>
      <head>
        <DaylightScript />
      </head>
      <body>
        <div className={styles.page}>
          <header className={styles.header}>
            <span className={styles.brand}>{BRAND}</span>
            <div className={styles.switches}>
              <DaylightButton label={words.nightView} />
              <LanguageSwitch current={language} label={words.languageSwitch} />
            </div>
          </header>
          {children}
        </div>
      </body>
    </html>
  );
}
