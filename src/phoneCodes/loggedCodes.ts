import { randomInt } from "node:crypto";
import type { PhoneCodes } from "./phoneCodes";

const TEN_MINUTES = 10 * 60 * 1000;
const MOST_TRIES = 5;

// In this one server's memory, which is enough on your own computer.
const waiting = new Map<string, { code: string; expiresAt: number; tries: number }>();

/** Texts nobody: writes the code to the server's log. */
export const loggedCodes: PhoneCodes = {
  async send(mobile) {
    const code = String(randomInt(1_000_000)).padStart(6, "0");
    waiting.set(mobile, { code, expiresAt: Date.now() + TEN_MINUTES, tries: 0 });
    console.log(`Code for ${mobile}: ${code}`);
    return true;
  },

  async check(mobile, code) {
    const sent = waiting.get(mobile);
    if (!sent) return false;
    sent.tries += 1;
    const right = sent.code === code && Date.now() < sent.expiresAt;
    if (right || sent.tries >= MOST_TRIES) waiting.delete(mobile);
    return right;
  },
};
