import { requiredSetting } from "@/database/settings";
import type { Language } from "@/language/language";

/** Where dealers sign in, written out in full. */
export function signInAddress(language: Language) {
  // A fixed address, because the one in the request can be faked to steal a link.
  return `${requiredSetting("SITE_ADDRESS")}/${language}/dealer/sign-in`;
}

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
  // Now, so that a missing address also fails before anyone's email is looked up.
  requiredSetting("SITE_ADDRESS");
  return (email, language, token) =>
    console.log(`Sign-in link for ${email}: ${signInAddress(language)}/link?token=${token}`);
}
