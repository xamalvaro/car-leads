export const LANGUAGES = ["en", "es"] as const;

export type Language = (typeof LANGUAGES)[number];

const DEFAULT_LANGUAGE: Language = "en";

export function isLanguage(value: string): value is Language {
  return LANGUAGES.some((language) => language === value);
}

/** The address of the same page in another language. */
export function samePageIn(language: Language, path: string, query: string) {
  const page = path.replace(/^\/[^/]+/, "");
  return `/${language}${page}${query && `?${query}`}`;
}

/** Picks the language a browser prefers, from its Accept-Language header. */
export function preferredLanguage(acceptLanguage: string | null): Language {
  const accepted = (acceptLanguage ?? "")
    .split(",")
    .map((entry) => {
      const [tag, ...options] = entry.trim().toLowerCase().split(";");
      const weight = options
        .map((option) => option.trim())
        .find((option) => option.startsWith("q="));
      return {
        language: tag.split("-")[0],
        weight: weight ? Number(weight.slice(2)) : 1,
      };
    })
    .filter(({ weight }) => weight > 0)
    .sort((a, b) => b.weight - a.weight);

  for (const { language } of accepted) {
    if (isLanguage(language)) return language;
  }
  return DEFAULT_LANGUAGE;
}
