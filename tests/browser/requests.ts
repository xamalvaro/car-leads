import { randomInt } from "node:crypto";
import type { Page } from "@playwright/test";
import type { Language } from "@/language/language";
import { matchDealers } from "@/matching/matching";
import { wordsFor } from "@/words/words";
import { makePlainDealer } from "../madeUpPeople";
import { expect } from "./checks";
import { button, expectGoodScreen, heading } from "./shopperPages";

/** Two dealers in a ZIP code of their own. The first has waited longer. */
export async function twoDealers() {
  const newZipCode = () => String(randomInt(10_000, 90_000));
  let zipCode = newZipCode();
  // Another test may have picked it, and its dealers would then get this one's requests.
  while ((await matchDealers(zipCode, "en")).length) zipCode = newZipCode();
  const names = [`Primero ${zipCode}`, `Segundo ${zipCode}`];
  const ids: string[] = [];
  for (const name of names) ids.push(await makePlainDealer(name, [zipCode], ["en", "es"]));
  return { zipCode, names, ids };
}

/** A car, then a ZIP code. */
export async function openRequest(page: Page, language: Language, zipCode: string, site = "") {
  const words = wordsFor(language);
  await page.goto(`${site}/${language}?utm_source=ad`);
  await button(page, words.carUse.family).click();
  await expect(heading(page)).toHaveText(words.zipCode.title);
  await page.getByLabel(words.zipCode.label).fill(zipCode);
  await page.keyboard.press("Enter");
}

type Words = ReturnType<typeof wordsFor>;
type TapStep = Exclude<keyof Words["contact"]["steps"], "details">;

/** Answers each question of the request with a tap, checking that it is the one on the screen. */
export async function tapThrough(page: Page, { contact }: Words, answers: [TapStep, string][]) {
  for (const [step, answer] of answers) {
    await expect(heading(page)).toHaveText(contact.steps[step].title);
    await expect(heading(page)).toBeFocused();
    await expectGoodScreen(page);
    await button(page, answer).click();
  }
  await expect(heading(page)).toHaveText(contact.steps.details.title);
}
