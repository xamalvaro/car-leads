import AxeBuilder from "@axe-core/playwright";
import type { Page } from "@playwright/test";
import type { Language } from "@/language/language";
import { fill, wordsFor } from "@/words/words";
import { expect, layoutProblems } from "./checks";
import { signInLinks } from "./serverLog";

/** Nothing cut off, also with text at double size, and no accessibility problems. */
export async function expectGoodLayout(page: Page) {
  // Moving between pages leaves no title for a moment.
  await expect(page).toHaveTitle(/./);
  expect(await layoutProblems(page)).toEqual([]);
  for (const daylight of ["day", "night"]) {
    await page.evaluate((now) => (document.documentElement.dataset.daylight = now), daylight);
    expect((await new AxeBuilder({ page }).analyze()).violations, daylight).toEqual([]);
  }
  // Between the phone and computer layouts, and on a large screen.
  const screen = page.viewportSize()!;
  for (const width of [768, 900, 1100, 1280, 1920]) {
    await page.setViewportSize({ width, height: screen.height });
    expect(await layoutProblems(page), `${width} px wide`).toEqual([]);
  }
  await page.setViewportSize(screen);
  const largeText = await page.addStyleTag({ content: "html { font-size: 200% }" });
  expect(await layoutProblems(page)).toEqual([]);
  await largeText.evaluate((style) => style.parentNode?.removeChild(style));
}

export async function askForLink(page: Page, language: Language, email: string) {
  const { signIn } = wordsFor(language);
  await page.goto(`/${language}/dealer/sign-in`);
  await page.getByLabel(signIn.email).fill(email);
  await page.keyboard.press("Enter");
  await expect(page.getByRole("status")).toContainText(signIn.sentTitle);
  // It shows what was typed and keeps it, so that a typing mistake is easy to see and correct.
  await expect(page.getByRole("status")).toContainText(fill(signIn.sent, { email }));
  await expect(page.getByLabel(signIn.email)).toHaveValue(email);
}

export async function signIn(page: Page, language: Language, email: string) {
  await askForLink(page, language, email);
  const [link] = await signInLinks(email);
  await page.goto(link);
  await page.getByRole("button", { name: wordsFor(language).signIn.confirm }).click();
  return link;
}
