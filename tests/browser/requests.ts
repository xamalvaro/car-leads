import { randomInt } from "node:crypto";
import type { Page } from "@playwright/test";
import type { Language } from "@/language/language";
import { matchDealers } from "@/matching/matching";
import { fill, wordsFor } from "@/words/words";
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

type Words = ReturnType<typeof wordsFor>;
type TapStep = Exclude<keyof Words["contact"]["steps"], "details">;

/** Starts the free list, for a family car. */
export async function openList(page: Page, language: Language, site = "") {
  const words = wordsFor(language);
  await page.goto(`${site}/${language}?utm_source=ad`);
  await button(page, words.landing.start).click();
  await expect(heading(page)).toHaveText(words.carUseQuestion);
  await button(page, words.carUse.family).click();
}

/** From the free list to a ZIP code, which says about how many questions come next. */
export async function askDealer(page: Page, { list, zipCode }: Words, typed: string, ask = list.ask) {
  await expect(heading(page)).toHaveText(list.title);
  await button(page, ask).click();
  await expect(heading(page)).toHaveText(zipCode.title);
  await expect(page.getByText(fill(zipCode.next, { count: "5" }))).toBeVisible();
  await page.getByLabel(zipCode.label).fill(typed);
  await page.keyboard.press("Enter");
}

/** A free list without answers, then a ZIP code. */
export async function openRequest(page: Page, language: Language, zipCode: string, site = "") {
  const words = wordsFor(language);
  const { steps, skip } = words.contact;
  await openList(page, language, site);
  for (const step of ["payment", "downPayment", "tradeIn"] as const) {
    await expect(heading(page)).toHaveText(steps[step].title);
    await button(page, skip).click();
  }
  await askDealer(page, words, zipCode);
}

/** Answers each question with a tap, checking that it is the one on the screen. */
export async function tapThrough(
  page: Page,
  { contact }: Words,
  answers: [TapStep, string][],
  then = contact.steps.details.title,
) {
  for (const [step, answer] of answers) {
    await expect(heading(page)).toHaveText(contact.steps[step].title);
    await expect(heading(page)).toBeFocused();
    await expectGoodScreen(page);
    await button(page, answer).click();
  }
  await expect(heading(page)).toHaveText(then);
}
