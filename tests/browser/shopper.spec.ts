import { randomUUID } from "node:crypto";
import { LANGUAGES } from "@/language/language";
import { fill, wordsFor } from "@/words/words";
import { expect, test } from "./checks";
import { askDealer, openList, openRequest, twoDealers } from "./requests";
import { button, expectGoodScreen, heading } from "./shopperPages";

test.beforeEach(({ context }) => context.setExtraHTTPHeaders({ "x-forwarded-for": randomUUID() }));

for (const language of LANGUAGES) {
  const words = wordsFor(language);
  const { contact, questions } = words;

  test.describe(() => {
    test.use({ colorScheme: "dark", contextOptions: { reducedMotion: "reduce" } });

    test(`screens are readable at night in ${language}`, async ({ page }) => {
      const { zipCode } = await twoDealers();
      await page.goto(`/${language}`);
      await expect(page.locator("html")).toHaveAttribute("data-daylight", "night");
      await expectGoodScreen(page);
      await openRequest(page, language, zipCode);
      await expect(heading(page)).toHaveText(contact.steps.priceRange.title);
      await expectGoodScreen(page);
    });
  });

  test(`an answer moves on by itself, and Back shows it again in ${language}`, async ({ page }) => {
    const { zipCode } = await twoDealers();
    await openRequest(page, language, zipCode);
    await expect(heading(page)).toHaveText(contact.steps.priceRange.title);
    await expect(page).toHaveURL(`/${language}?utm_source=ad&step=priceRange`);
    // As many as the ZIP code screen said
    await expect(page.getByText(fill(questions.progress, { number: "1", count: "6" }))).toBeVisible();
    await expect(page.locator("[aria-pressed=true]"), "nothing is prefilled").toHaveCount(0);
    await button(page, contact.priceRanges.from15000).click();
    await expect(heading(page)).toHaveText(contact.steps.timing.title);

    await page.goBack();
    await expect(button(page, contact.priceRanges.from15000)).toHaveAttribute("aria-pressed", "true");
    await button(page, questions.next).click();
    await expect(heading(page)).toHaveText(contact.steps.timing.title);
  });

  test.describe(() => {
    test.use({ contextOptions: { reducedMotion: "reduce" } });

    test(`works by keyboard in ${language}`, async ({ page }) => {
      const { zipCode } = await twoDealers();
      await page.goto(`/${language}`);
      await button(page, words.landing.start).press("Enter");
      await expect(heading(page)).toHaveText(words.carUseQuestion);
      await expect(heading(page)).toBeFocused();
      await button(page, words.carUse.errands).press("Enter");
      const answer = async (step: "payment" | "downPayment" | "tradeIn", name: string) => {
        await expect(heading(page)).toHaveText(contact.steps[step].title);
        await expect(heading(page)).toBeFocused();
        await button(page, name).press("Enter");
      };
      await answer("payment", contact.payments.dealerFinancing);
      await answer("downPayment", contact.noDownPayment);
      await answer("tradeIn", contact.tradeIns.none);
      await expect(heading(page)).toHaveText(words.list.title);
      await expect(heading(page)).toBeFocused();
      await button(page, words.list.ask).press("Enter");
      await page.getByLabel(words.zipCode.label).fill(zipCode);
      await page.keyboard.press("Enter");
      for (const [step, answer] of [
        ["priceRange", contact.priceRanges.under15000],
        ["timing", contact.timings.justLooking],
        ["request", contact.requests.call],
        ["callTime", contact.skip],
      ] as const) {
        await expect(heading(page)).toHaveText(contact.steps[step].title);
        await expect(heading(page)).toBeFocused();
        await button(page, answer).press("Enter");
      }
      await expect(heading(page)).toHaveText(contact.steps.details.title);
    });
  });
}

test("a hurried shopper only answers what they saw", async ({ page, hasTouch }) => {
  const { contact, list, questions } = wordsFor("en");
  const { zipCode } = await twoDealers();
  /** Two quick taps with a finger, or a double click with a mouse, in the middle of a button. */
  async function tapTwice(name: string) {
    await button(page, name).hover();
    const box = (await button(page, name).boundingBox())!;
    const spot = [box.x + box.width / 2, box.y + box.height / 2] as const;
    if (!hasTouch) return page.mouse.dblclick(...spot);
    await page.touchscreen.tap(...spot);
    await page.touchscreen.tap(...spot);
  }

  // The second of two quick taps is the same answer, and does not take it back
  await openList(page, "en");
  for (const [step, answer, next] of [
    ["payment", contact.payments.notSure, contact.steps.downPayment.title],
    ["downPayment", "$1,000", contact.steps.tradeIn.title],
    ["tradeIn", contact.tradeIns.paidOff, list.title],
  ] as const) {
    await expect(heading(page)).toHaveText(contact.steps[step].title);
    await tapTwice(answer);
    await expect(heading(page)).toHaveText(next);
  }
  await expect(page.getByText(list.tradeIn.paidOff)).toBeVisible();
  await expect(page.getByText("$1,000")).toBeVisible();
  await askDealer(page, wordsFor("en"), zipCode);
  await expect(heading(page)).toHaveText(contact.steps.priceRange.title);
  await tapTwice(contact.priceRanges.under15000);
  await expect(heading(page)).toHaveText(contact.steps.timing.title);
  await button(page, questions.back).click();
  await expect(button(page, contact.priceRanges.under15000)).toHaveAttribute("aria-pressed", "true");

  // Tapping again, where the next question has an answer too
  await button(page, contact.priceRanges.from15000).click();
  await expect(heading(page)).toHaveText(contact.steps.timing.title);
  await button(page, questions.back).click();
  const answer = button(page, contact.priceRanges.under15000);
  await answer.hover();
  const box = (await answer.boundingBox())!;
  const spot = [box.x + box.width / 2, box.y + box.height / 2] as const;
  await page.mouse.click(...spot);
  await expect(heading(page)).toHaveText(contact.steps.timing.title);
  await page.mouse.click(...spot);
  await expect(page.locator("[aria-pressed=true]")).toHaveCount(0);

  // Taking an answer back cancels moving on
  await button(page, questions.back).click();
  await answer.click();
  await expect(answer).toHaveAttribute("aria-pressed", "false");
  await page.waitForTimeout(800);
  await expect(heading(page)).toHaveText(contact.steps.priceRange.title);
});
