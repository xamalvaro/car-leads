import AxeBuilder from "@axe-core/playwright";
import type { Locator, Page } from "@playwright/test";
import type { Words } from "@/words/words";
import { expect, expectToFillWindow, layoutProblems } from "./checks";

export const heading = (page: Page) => page.getByRole("heading", { level: 1 });
export const button = (page: Page, name: string) =>
  page.getByRole("button", { name, exact: true });

type Press = (target: Locator) => Promise<void>;
const tap: Press = (target) => target.click();

/** Answers the five questions after the car, by the text on each button. */
export async function answerAll(page: Page, words: Words, answers: string[], press = tap) {
  const { total, insurance, gas, downPayment, timing } = words.questions;
  const questions = [total, insurance, gas, downPayment, timing];
  for (const [index, { title }] of questions.entries()) {
    await expect(heading(page)).toHaveText(title);
    await expect(heading(page)).toBeFocused();
    await press(button(page, answers[index]));
  }
  await expect(heading(page)).toHaveText(words.plan.title);
}

/** Checks the screen as it is, and again with the shopper's text size doubled. */
export async function expectGoodScreen(page: Page) {
  await page.getByRole("main").evaluate((main) =>
    Promise.all(
      main
        .getAnimations({ subtree: true })
        .filter(({ effect }) => !(effect as KeyframeEffect).target?.closest("[aria-hidden]"))
        .map((animation) => animation.finished),
    ),
  );
  expect(await layoutProblems(page)).toEqual([]);
  await expectToFillWindow(page);
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
  const largeText = await page.addStyleTag({ content: "html { font-size: 200% }" });
  expect(await layoutProblems(page), "with large text").toEqual([]);
  await largeText.evaluate((style) => style.parentNode?.removeChild(style));
}
