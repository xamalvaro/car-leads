import { randomInt } from "node:crypto";
import type { Page } from "@playwright/test";
import { Pool } from "pg";
import type { Language } from "@/language/language";
import { wordsFor } from "@/words/words";
import { ownerAddress, PORTS } from "../../database/addresses.mts";
import { expect } from "./checks";
import { button, expectGoodScreen, heading } from "./shopperPages";

/** Shared by every test file, so none of them closes it. */
export const owner = new Pool({
  connectionString: ownerAddress(PORTS.browserTests),
  allowExitOnIdle: true,
});

/** Two dealers in a ZIP code of their own. The first has waited longer. */
export async function twoDealers() {
  const zipCode = String(randomInt(10_000, 90_000));
  const names = [`Primero ${zipCode}`, `Segundo ${zipCode}`];
  for (const name of names) {
    await owner.query(
      `with dealer as (insert into app.dealers (name) values ($1) returning id),
         zip as (insert into app.dealer_zip_codes select id, $2 from dealer)
       insert into app.dealer_languages select id, unnest(array['en', 'es']) from dealer`,
      [name, zipCode],
    );
  }
  return { zipCode, names };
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
