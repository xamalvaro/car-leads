import type { Language } from "@/language/language";
import { loggedCodes } from "./loggedCodes";
import { twilioCodes } from "./twilioCodes";

/**
 * Texts a code to a mobile number, and checks the code the shopper typed. A code
 * works once, for 10 minutes, and stops working after five wrong tries.
 * Numbers are written as 951-555-0100.
 */
export type PhoneCodes = {
  /** False if this number cannot get texts. */
  send: (mobile: string, language: Language) => Promise<boolean>;
  check: (mobile: string, code: string) => Promise<boolean>;
};

/** The way codes are sent here, from the setting PHONE_CODES. Null while they are off. */
export function phoneCodes(): PhoneCodes | null {
  const way = process.env.PHONE_CODES || "off";
  if (way === "off") return null;
  if (way === "log") return loggedCodes;
  if (way === "twilio") return twilioCodes();
  throw new Error('PHONE_CODES can only be "off", "log" or "twilio".');
}
