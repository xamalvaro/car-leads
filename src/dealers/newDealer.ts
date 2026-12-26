import { isLanguage, type Language } from "@/language/language";
import { isSignInEmail } from "@/signIn/email";
import type { Words } from "@/words/words";

/** What the admin types about a dealer, to add or to edit one. */
export type DealerDetails = {
  name: string;
  /** Everyone who signs in for it. */
  emails: string[];
  zipCodes: string[];
  languages: Language[];
};

/** A problem, with the typed parts that are wrong when the message names them. */
export type Problem = { name: keyof Words["admin"]["problems"]; wrong?: string[] };

/** What was typed, kept so the form can show it again next to the problems. */
export type Typed = { name: string; emails: string; zipCodes: string; languages: string[] };

export function readForm(form: FormData): Typed {
  return {
    name: String(form.get("name") ?? "").trim(),
    emails: String(form.get("emails") ?? "").trim(),
    zipCodes: String(form.get("zipCodes") ?? "").trim(),
    languages: form.getAll("languages").map(String),
  };
}

/** Each thing once, in a text with spaces, commas or new lines between them. */
const split = (typed: string) => [...new Set(typed.split(/[\s,;]+/).filter(Boolean))];

/** Checks what was typed. There is a dealer only if there are no problems. */
export function checkDealer(
  typed: Typed,
): { dealer: DealerDetails; problems: [] } | { dealer: null; problems: Problem[] } {
  const emails = split(typed.emails.toLowerCase());
  const zipCodes = split(typed.zipCodes);
  const languages = [...new Set(typed.languages.filter(isLanguage))];
  const wrongEmails = emails.filter((email) => !isSignInEmail(email));
  const wrongZipCodes = zipCodes.filter((zip) => !/^\d{5}$/.test(zip));

  const problems: Problem[] = [];
  if (!typed.name || typed.name.length > 100) problems.push({ name: "name" });
  if (!emails.length) problems.push({ name: "emails" });
  if (wrongEmails.length) problems.push({ name: "emailsWrong", wrong: wrongEmails });
  if (!zipCodes.length) problems.push({ name: "zipCodes" });
  if (wrongZipCodes.length) problems.push({ name: "zipCodesWrong", wrong: wrongZipCodes });
  if (!languages.length) problems.push({ name: "languages" });

  if (problems.length) return { dealer: null, problems };
  return { dealer: { name: typed.name, emails, zipCodes, languages }, problems: [] };
}

export type Change<T> = { added: T[]; removed: T[] };

/** Only what is different, so that a save leaves the rest alone. */
export function changesTo(before: DealerDetails, after: DealerDetails) {
  return {
    name: before.name === after.name ? null : after.name,
    emails: change(before.emails, after.emails),
    zipCodes: change(before.zipCodes, after.zipCodes),
    languages: change(before.languages, after.languages),
  };
}

function change<T>(before: T[], after: T[]): Change<T> {
  return {
    added: after.filter((one) => !before.includes(one)),
    removed: before.filter((one) => !after.includes(one)),
  };
}
