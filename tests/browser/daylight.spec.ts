import type { Page } from "@playwright/test";
import { wordsFor } from "@/words/words";
import { expect, test } from "./checks";

const expectDaylight = (page: Page, daylight: "day" | "night") =>
  expect(page.locator("html")).toHaveAttribute("data-daylight", daylight);
const nightButton = (page: Page, language: "en" | "es") =>
  page.getByRole("button", { name: wordsFor(language).nightView });

test("day or night follows the device until the shopper chooses", async ({ page }) => {
  await page.emulateMedia({ colorScheme: "light" });
  await page.goto("/en");
  await expectDaylight(page, "day");
  await expect(nightButton(page, "en")).toHaveAttribute("aria-pressed", "false");
  await page.emulateMedia({ colorScheme: "dark" });
  await expectDaylight(page, "night");
  await expect(nightButton(page, "en")).toHaveAttribute("aria-pressed", "true");

  // The choice wins over the device, also in the other language and after a reload
  await nightButton(page, "en").click();
  await expectDaylight(page, "day");
  await page.getByRole("link", { name: "ES" }).click();
  await expect(nightButton(page, "es")).toHaveAttribute("aria-pressed", "false");
  await expectDaylight(page, "day");
  await page.reload();
  await expectDaylight(page, "day");
  await nightButton(page, "es").click();
  await page.emulateMedia({ colorScheme: "light" });
  await expectDaylight(page, "night");
});

test("night is there before the page's own code has loaded", async ({ page }) => {
  await page.route("**/_next/static/**/*.js*", (route) =>
    route.fulfill({ contentType: "text/javascript", body: "" }),
  );
  await page.emulateMedia({ colorScheme: "dark" });
  await page.goto("/en");
  await expectDaylight(page, "night");
});
