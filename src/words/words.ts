import type { Language } from "@/language/language";
import { en } from "./en";
import { es } from "./es";

/**
 * English sets the shape. A phrase that is missing in Spanish is a type error,
 * which fails the build.
 */
export type Words = typeof en;

const WORDS: Record<Language, Words> = { en, es };

export function wordsFor(language: Language): Words {
  return WORDS[language];
}

/** Puts values into a phrase's {gaps}. A gap left without a value is an error. */
export function fill(phrase: string, values: Record<string, string>) {
  return phrase.replace(/\{(\w+)\}/g, (_, gap: string) => {
    if (!(gap in values)) throw new Error(`No value for {${gap}} in "${phrase}"`);
    return values[gap];
  });
}
