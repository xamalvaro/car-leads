import AxeBuilder from "@axe-core/playwright";
import { wordsFor } from "@/words/words";
import { expect, layoutProblems, test } from "./checks";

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
