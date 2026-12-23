import { requiredSetting } from "@/database/settings";
import type { PhoneCodes } from "./phoneCodes";

/** What Twilio answers when the number is the problem, such as a landline. */
const NUMBER_REFUSED = [400, 403, 429];

/**
 * Twilio Verify makes, texts and checks the codes, so we never store one.
 * https://www.twilio.com/docs/verify/api/verification
 */
export function twilioCodes(): PhoneCodes {
  const service = requiredSetting("TWILIO_VERIFY_SERVICE");
  const account = `${requiredSetting("TWILIO_ACCOUNT_SID")}:${requiredSetting("TWILIO_AUTH_TOKEN")}`;

  function ask(path: string, values: Record<string, string>) {
    return fetch(`https://verify.twilio.com/v2/Services/${service}/${path}`, {
      method: "POST",
      headers: { Authorization: `Basic ${Buffer.from(account).toString("base64")}` },
      body: new URLSearchParams(values),
      signal: AbortSignal.timeout(10_000),
    });
  }

  return {
    async send(mobile, language) {
      const answer = await ask("Verifications", {
        To: international(mobile),
        Channel: "sms",
        Locale: language,
      });
      if (answer.ok) return true;
      // The reason, without the shopper's number, which Twilio puts in its message.
      const { code } = (await answer.json().catch(() => ({}))) as { code?: number };
      console.error(`Twilio did not text a code: status ${answer.status}, error ${code}`);
      if (NUMBER_REFUSED.includes(answer.status)) return false;
      throw new Error("Could not text a code");
    },

    async check(mobile, code) {
      const answer = await ask("VerificationCheck", { To: international(mobile), Code: code });
      // The code was used, is too old, or was tried too often.
      if (answer.status === 404) return false;
      if (!answer.ok) throw new Error(`Twilio could not check a code: status ${answer.status}`);
      const { status } = (await answer.json()) as { status: string };
      return status === "approved";
    },
  };
}

function international(mobile: string) {
  return `+1${mobile.replaceAll("-", "")}`;
}
