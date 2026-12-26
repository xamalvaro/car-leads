"use server";

import { redirect } from "next/navigation";
import { isLanguage, type Language } from "@/language/language";
import { signInLinkSender } from "./sendSignInLink";
import { forgetSession, homePage, readSession, saveSession } from "./session";
import { createSignInLink, endSession, startSession, userOf } from "./signIn";

/** What the browser sends can be anything, whatever its type says here. */
function checkLanguage(language: Language) {
  if (!isLanguage(language)) throw new Error("Unknown language");
}

/**
 * Always answers with just the email that was typed, so nobody can find out which emails
 * are dealers.
 */
export async function requestSignInLink(
  language: Language,
  _: string | null,
  form: FormData,
): Promise<string> {
  checkLanguage(language);
  // First, so that a missing setting also fails the same for every email.
  const send = signInLinkSender();
  const email = String(form.get("email"));
  const link = await createSignInLink(email);
  if (link) send(link.email, language, link.token);
  return email.trim().slice(0, 254);
}

export async function signIn(language: Language, form: FormData) {
  checkLanguage(language);
  const session = await startSession(String(form.get("token")));
  const user = session && (await userOf(session));
  if (!user) redirect(`/${language}/dealer/sign-in?link=expired`);

  await saveSession(session);
  redirect(homePage(language, user.role));
}

export async function signOut(language: Language) {
  checkLanguage(language);
  const session = await readSession();
  if (session) await endSession(session);
  await forgetSession();
  redirect(`/${language}/dealer/sign-in`);
}
