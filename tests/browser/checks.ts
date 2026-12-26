import { expect, test as base, type Page } from "@playwright/test";
import { removeMadeDealers } from "../madeUpPeople";

export { expect };

export const test = base.extend<{ failOnPageErrors: void; cleanUp: void }>({
  // The admin page lists every dealer, so it would get slower with each test.
  cleanUp: [
    async ({}, use) => {
      await use();
      await removeMadeDealers();
    },
    { auto: true },
  ],
  failOnPageErrors: [
    async ({ page }, use) => {
      const errors: string[] = [];
      page.on("pageerror", (error) => errors.push(error.message));
      page.on("console", (message) => {
        if (message.type() === "error") errors.push(message.text());
      });
      await use();
      expect(errors, "errors in the browser console").toEqual([]);
    },
    { auto: true },
  ],
});

/** On a computer, the page and its footer use the whole window: no empty margins around them. */
export async function expectToFillWindow(page: Page) {
  const { width, height } = page.viewportSize()!;
  if (width < 900) return;
  const main = (await page.getByRole("main").boundingBox())!;
  expect(main.x).toBe(0);
  expect(main.width).toBe(width);
  const footer = (await page.getByRole("contentinfo").boundingBox())!;
  expect(footer.y).toBeCloseTo(main.y + main.height, 0);
  expect(footer.y + footer.height).toBeGreaterThanOrEqual(height);
}

/**
 * Names every element that is cut off, too small to tap, or too small to read.
 * Skips decoration, which is hidden from screen readers.
 */
export function layoutProblems(page: Page) {
  return page.evaluate(() => {
    const problems: string[] = [];
    const root = document.documentElement;
    if (root.scrollWidth > root.clientWidth) problems.push("page scrolls sideways");
    for (const element of document.querySelectorAll<HTMLElement>("body *")) {
      if (element.closest("[aria-hidden=true]")) continue;
      const { left, right, height } = element.getBoundingClientRect();
      const name = `${element.tagName} "${element.textContent?.trim().slice(0, 30)}"`;
      if (left < 0 || right > root.clientWidth) problems.push(`off screen: ${name}`);
      // What someone types may be longer than its field
      if (!element.matches("input") && element.scrollWidth > element.clientWidth + 1 && element.clientWidth > 0) {
        problems.push(`text does not fit: ${name}`);
      }
      if (element.matches("a, button") && height < 44) problems.push(`hard to tap: ${name}`);
      if (element.matches("button, [data-tag]")) {
        const text = document.createRange();
        text.selectNodeContents(element);
        const lines = new Set([...text.getClientRects()].map(({ top }) => Math.round(top)));
        if (lines.size > 1 && !element.childElementCount && !element.textContent?.trim().includes(" ")) {
          problems.push(`word broken in two: ${name}`);
        }
      }
      const hasText = [...element.childNodes].some(
        (node) => node.nodeType === Node.TEXT_NODE && node.textContent?.trim(),
      );
      if (hasText && parseFloat(getComputedStyle(element).fontSize) < 16) {
        problems.push(`small text: ${name}`);
      }
    }
    return problems;
  });
}
