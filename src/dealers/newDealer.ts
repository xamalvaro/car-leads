import { isLanguage, type Language } from "@/language/language";
import { isSignInEmail } from "@/signIn/email";
import type { Words } from "@/words/words";

export type NewDealer = {
  name: string;
  email: string;
  zipCodes: string[];
  languages: Language[];
};

export type Problem = keyof Words["admin"]["problems"];

/** What was typed, kept so the form can show it again next to the problems. */
export type Typed = { name: string; email: string; zipCodes: string; languages: string[] };

export function readForm(form: FormData): Typed {
  return {
    name: String(form.get("name") ?? "").trim(),
    email: String(form.get("email") ?? "").trim().toLowerCase(),
    zipCodes: String(form.get("zipCodes") ?? "").trim(),
    languages: form.getAll("languages").map(String),
  };
}

/** Checks what was typed. There is a dealer only if there are no problems. */
export function checkNewDealer(
  typed: Typed,
): { dealer: NewDealer; problems: [] } | { dealer: null; problems: Problem[] } {
  const zipCodes = [...new Set(typed.zipCodes.split(/[\s,]+/).filter(Boolean))];
  const languages = [...new Set(typed.languages.filter(isLanguage))];

  const problems: Problem[] = [];
  if (!typed.name || typed.name.length > 100) problems.push("name");
  if (!isSignInEmail(typed.email)) problems.push("email");
  if (!zipCodes.length || !zipCodes.every((zip) => /^\d{5}$/.test(zip))) problems.push("zipCodes");
  if (!languages.length) problems.push("languages");

  if (problems.length) return { dealer: null, problems };
  return { dealer: { name: typed.name, email: typed.email, zipCodes, languages }, problems: [] };
}
