import { wordsFor } from "@/words/words";
import { expect, layoutProblems, test } from "./checks";
import { expectGoodScreen } from "./shopperPages";

for (const [language, other] of [["en", "es"], ["es", "en"]] as const) {
  const words = wordsFor(language);
  const otherWords = wordsFor(other);

  test(`landing page works in ${language}`, async ({ page }) => {
    await page.goto(`/${language}?utm_source=ad`);
    await expect(page.locator("html")).toHaveAttribute("lang", language);
    await expect(page).toHaveTitle(words.landing.headline);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(words.landing.headline);

    for (const phrase of [otherWords.landing.intro, ...Object.values(otherWords.landing.things)]) {
      await expect(page.getByText(phrase, { exact: true })).toHaveCount(0);
    }

    await expect(page.getByRole("main").getByRole("listitem")).toHaveText(Object.values(words.landing.things));
    // Only something to tap looks like something to tap: no empty boxes in front of these
    const mark = await page.getByRole("main").getByRole("listitem").first()
      .evaluate((item) => getComputedStyle(item, "::before").borderRadius);
    expect(mark).toBe("50%");
    // The way in is there without scrolling
    await expect(page.getByRole("button", { name: words.landing.start })).toBeInViewport({ ratio: 1 });

    // Waits for the card to finish fading in, which would look like weak contrast
    await expectGoodScreen(page);

    // Still fits when the shopper's text size is doubled, on this screen and at
    // a width just past a phone's.
    const screen = page.viewportSize()!;
    const largeText = await page.addStyleTag({ content: "html { font-size: 200% }" });
    expect(await layoutProblems(page)).toEqual([]);
    await page.setViewportSize({ width: 701, height: 800 });
    expect(await layoutProblems(page)).toEqual([]);
    await page.setViewportSize(screen);
    await largeText.evaluate((style) => style.parentNode?.removeChild(style));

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
