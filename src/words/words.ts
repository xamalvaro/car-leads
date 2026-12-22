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
