import { requiredSetting } from "@/database/settings";
import type { Language } from "@/language/language";

type Send = (email: string, language: Language, token: string) => void;

/**
 * The way to send a sign-in link. Until ticket 5 adds email, that is writing it to
 * the server's log, and only where SIGN_IN_LINKS says so: anyone who can read the
 * log can sign in with it.
 */
export function signInLinkSender(): Send {
  if (requiredSetting("SIGN_IN_LINKS") !== "log") {
    throw new Error('SIGN_IN_LINKS can only be "log" until email is set up.');
  }
  // A fixed address, because the one in the request can be faked to steal a link.
  const site = requiredSetting("SITE_ADDRESS");
  return (email, language, token) =>
    console.log(`Sign-in link for ${email}: ${site}/${language}/dealer/sign-in/link?token=${token}`);
}
