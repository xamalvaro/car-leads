import AxeBuilder from "@axe-core/playwright";
import { expect, test as base, type Page } from "@playwright/test";
import { wordsFor } from "@/words/words";

const test = base.extend<{ failOnPageErrors: void }>({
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

/** Names every element that is cut off, too small to tap, or too small to read. */
function layoutProblems(page: Page) {
  return page.evaluate(() => {
    const problems: string[] = [];
    const root = document.documentElement;
    if (root.scrollWidth > root.clientWidth) problems.push("page scrolls sideways");
    for (const element of document.querySelectorAll<HTMLElement>("body *")) {
      const { left, right, height } = element.getBoundingClientRect();
      const name = `${element.tagName} "${element.textContent?.trim().slice(0, 30)}"`;
      if (left < 0 || right > root.clientWidth) problems.push(`off screen: ${name}`);
      if (element.scrollWidth > element.clientWidth + 1 && element.clientWidth > 0) {
        problems.push(`text does not fit: ${name}`);
      }
      if (element.matches("a, button") && height < 44) problems.push(`hard to tap: ${name}`);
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

for (const [language, other] of [["en", "es"], ["es", "en"]] as const) {
  const words = wordsFor(language);
  const otherWords = wordsFor(other);

  test(`landing page works in ${language}`, async ({ page }) => {
    await page.goto(`/${language}?utm_source=ad`);
    await expect(page.locator("html")).toHaveAttribute("lang", language);
    await expect(page).toHaveTitle(words.landing.headline);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(words.landing.headline);

    for (const phrase of [otherWords.landing.intro, ...Object.values(otherWords.carUse)]) {
      await expect(page.getByText(phrase, { exact: true })).toHaveCount(0);
    }

    const cars = page
      .getByRole("group", { name: words.landing.carUseQuestion })
      .getByRole("button");
    await expect(cars).toHaveText(Object.values(words.carUse));

    expect(await layoutProblems(page)).toEqual([]);
    expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);

    // Still fits when the shopper's text size is doubled, on this screen and at
    // the width where the four cars are squeezed into one row.
    const screen = page.viewportSize()!;
    const largeText = await page.addStyleTag({ content: "html { font-size: 200% }" });
    expect(await layoutProblems(page)).toEqual([]);
    await page.setViewportSize({ width: 701, height: 800 });
    expect(await layoutProblems(page)).toEqual([]);
    await page.setViewportSize(screen);
    await largeText.evaluate((style) => style.parentNode?.removeChild(style));

    // By keyboard, then by tapping: one car is chosen at a time.
    await cars.first().focus();
    await page.keyboard.press("Tab");
    await page.keyboard.press("Enter");
    await expect(cars.nth(1)).toHaveAttribute("aria-pressed", "true");
    await cars.nth(3).click();
    await expect(cars.nth(3)).toHaveAttribute("aria-pressed", "true");
    await expect(page.locator("[aria-pressed=true]")).toHaveCount(1);

    // The switch keeps the page and where the shopper came from.
    await page.getByRole("link", { name: other.toUpperCase() }).click();
    await expect(page).toHaveURL(`/${other}?utm_source=ad`);
    await expect(page.locator("html")).toHaveAttribute("lang", other);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(otherWords.landing.headline);
  });

  test.describe(() => {
    test.use({ locale: language === "es" ? "es-MX" : "en-US" });

    test(`"/" opens in the browser's language, ${language}`, async ({ page }) => {
      await page.goto("/?utm_source=ad");
      await expect(page).toHaveURL(`/${language}?utm_source=ad`);
    });
  });
}
