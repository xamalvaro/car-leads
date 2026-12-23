import AxeBuilder from "@axe-core/playwright";
import type { Locator, Page } from "@playwright/test";
import { LANGUAGES } from "@/language/language";
import { fill, wordsFor, type Words } from "@/words/words";
import { expect, expectToFillWindow, layoutProblems, test } from "./checks";

const heading = (page: Page) => page.getByRole("heading", { level: 1 });
const button = (page: Page, name: string) =>
  page.getByRole("button", { name, exact: true });

type Press = (target: Locator) => Promise<void>;
const tap: Press = (target) => target.click();
const pressEnter: Press = async (target) => {
  await target.focus();
  await target.press("Enter");
};

/** Answers the five questions after the car, by the text on each button. */
async function answerAll(page: Page, words: Words, answers: string[], press = tap) {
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
async function expectGoodScreen(page: Page) {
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

for (const language of LANGUAGES) {
  const words = wordsFor(language);
  const { questions, plan } = words;

  test.describe(() => {
    test.use({ colorScheme: "dark", contextOptions: { reducedMotion: "reduce" } });

    test(`every kind of screen is readable at night in ${language}`, async ({ page }) => {
      await page.goto(`/${language}`);
      await expect(page.locator("html")).toHaveAttribute("data-daylight", "night");
      await expectGoodScreen(page);
      await button(page, words.carUse.family).click();
      await expect(heading(page)).toHaveText(questions.total.title);
      await expectGoodScreen(page);
      await answerAll(page, words, ["$600", "$150", "$100", "$1,000", words.timing.thisWeek]);
      await expectGoodScreen(page);
    });
  });

  test(`questions lead to a plan in ${language}`, async ({ page }) => {
    await page.goto(`/${language}?utm_source=ad`);
    await expectGoodScreen(page);
    await button(page, words.carUse.family).click();

    await expect(heading(page)).toHaveText(questions.total.title);
    await expect(page.locator("[aria-pressed=true]"), "nothing is prefilled").toHaveCount(0);
    await expectGoodScreen(page);

    // An amount that makes no sense is refused, and 400 means $400
    await button(page, questions.otherAmount).click();
    const amount = page.getByLabel(questions.typeAmount);
    await expect(amount).toBeFocused();
    await expect(amount).toHaveValue("");
    await amount.fill("0");
    await button(page, questions.useAmount).click();
    await expect(page.getByText(fill(questions.wrongAmount, { least: "$1", most: "$99,999" }))).toBeVisible();
    await expectGoodScreen(page);
    await amount.fill("");
    await amount.pressSequentially("400");
    await amount.press("Enter");

    await expect(heading(page)).toHaveText(questions.insurance.title);
    await expectGoodScreen(page);

    // Back shows the typed amount, and Next goes on without answering again
    await button(page, questions.back).click();
    await expect(button(page, "$400")).toHaveAttribute("aria-pressed", "true");
    await button(page, questions.next).click();

    await button(page, "$100").click();
    await expect(heading(page)).toHaveText(questions.gas.title);
    await expectGoodScreen(page);
    await button(page, "$50").click();
    await expect(heading(page)).toHaveText(questions.downPayment.title);
    await expectGoodScreen(page);
    await button(page, words.noDownPayment).click();
    await expect(heading(page)).toHaveText(questions.timing.title);
    await expectGoodScreen(page);
    await button(page, words.timing.thisWeek).click();

    await expect(heading(page)).toHaveText(plan.title);
    await expect(page.getByText(`$250 ${plan.left.complete}`)).toBeVisible();
    await expect(page.getByRole("main")).toContainText(plan.carType.family.title);
    await expect(page).toHaveURL(`/${language}?utm_source=ad&step=plan`);
    await expectGoodScreen(page);
  });

  test(`a shopper can change, copy and keep the plan in ${language}`, async ({ page, context }) => {
    await context.grantPermissions(["clipboard-read", "clipboard-write"]);
    await page.goto(`/${language}`);
    await button(page, words.carUse.work).click();
    await answerAll(page, words, ["$600", "$150", "$100", "$1,000", words.timing.thisMonth]);
    await expect(page.getByText(`$350 ${plan.left.complete}`)).toBeVisible();

    // One answer changes, the others stay
    await button(page, `${words.answerNames.gas} $100`).click();
    await button(page, "$200").click();
    await expect(page.getByText(`$250 ${plan.left.complete}`)).toBeVisible();

    await button(page, plan.copy).click();
    await expect(page.getByRole("status").filter({ hasText: plan.copied })).toBeVisible();
    const copied = await page.evaluate(() => navigator.clipboard.readText());
    expect(copied).toContain(`$250 ${plan.left.complete}`);

    // Switching language keeps the plan, and so do reloading and the Back button
    const other = language === "en" ? "es" : "en";
    const otherWords = wordsFor(other);
    await page.getByRole("link", { name: other.toUpperCase() }).click();
    await expect(heading(page)).toHaveText(otherWords.plan.title);
    await expect(page.getByText(`$250 ${otherWords.plan.left.complete}`)).toBeVisible();
    await page.reload();
    await expect(page.getByText(`$250 ${otherWords.plan.left.complete}`)).toBeVisible();
    await page.goBack();
    await expect(heading(page)).toHaveText(questions.gas.title);

    // Changing the car goes straight back to the plan too
    await page.goForward();
    await button(page, `${otherWords.answerNames.carUse} ${otherWords.carUse.work}`).click();
    await button(page, otherWords.carUse.school).click();
    await expect(page.getByRole("main")).toContainText(otherWords.plan.carType.school.title);
  });

  test.describe(() => {
    test.use({ contextOptions: { reducedMotion: "reduce" } });

    test(`works by keyboard, and unknown costs are never car money, in ${language}`, async ({ page }) => {
      await page.goto(`/${language}`);
      await pressEnter(button(page, words.carUse.errands));
      const { unsure } = questions;
      await answerAll(
        page,
        words,
        ["$600", unsure, unsure, unsure, words.timing.justLooking],
        pressEnter,
      );
      const main = page.getByRole("main");
      await expect(page.getByText(`$600 ${plan.left.insuranceAndGas}`)).toBeVisible();
      await expect(main).toContainText(plan.missing.title);
      await expect(main).not.toContainText(plan.left.complete);
      await expect(main).not.toContainText(fill(plan.askDealer.car, { amount: "$600" }));
      await expectGoodScreen(page);
    });

    for (const [total, amount, warning] of [
      ["$400", `$150 ${plan.left.complete}`, plan.tooLittle.title],
      ["$300", `$50 ${plan.left.complete}`, plan.tooLittle.title],
      ["200", `$50 ${plan.left.over}`, plan.overspent.title],
    ]) {
      test(`${amount} suggests no car and no dealer in ${language}`, async ({ page }) => {
        await page.goto(`/${language}`);
        await button(page, words.carUse.family).click();
        if (total.startsWith("$")) {
          await button(page, total).click();
        } else {
          await button(page, questions.otherAmount).click();
          await page.getByLabel(questions.typeAmount).fill(total);
          await button(page, questions.useAmount).click();
        }
        for (const answer of ["$150", "$100", "$500", words.timing.thisWeek]) {
          await button(page, answer).click();
        }
        const main = page.getByRole("main");
        await expect(page.getByText(amount)).toBeVisible();
        await expect(main).toContainText(warning);
        await expect(main).not.toContainText(plan.carType.family.title);
        await expect(main).not.toContainText(plan.askDealer.title);
        await expectGoodScreen(page);
        await button(page, plan.changeNumbers).click();
        await expect(heading(page)).toHaveText(questions.total.title);
      });
    }
  });
}

test.describe(() => {
  test.use({ contextOptions: { reducedMotion: "reduce" } });

  test("an answer given the instant a question appears still counts", async ({ page }) => {
    const { carUse, questions, plan } = wordsFor("en");
    await page.goto("/en");
    await page.evaluate(
      ({ titles, answer }) => {
        const seen = new Set<string>();
        new MutationObserver(() => {
          const title = document.querySelector("h1")?.textContent ?? "";
          if (!titles.includes(title) || seen.has(title)) return;
          seen.add(title);
          [...document.querySelectorAll("button")]
            .find((element) => element.textContent === answer)
            ?.click();
        }).observe(document.body, { childList: true, subtree: true, characterData: true });
      },
      {
        titles: [questions.insurance.title, questions.gas.title, questions.downPayment.title],
        answer: questions.unsure,
      },
    );
    await button(page, carUse.errands).click();
    await button(page, "$600").click();
    await expect(heading(page)).toHaveText(questions.timing.title);
    await button(page, wordsFor("en").timing.thisWeek).click();
    await expect(heading(page)).toHaveText(plan.title);
  });
});

test("a hurried shopper only answers what they saw", async ({ page }) => {
  const { carUse, questions } = wordsFor("en");
  await page.goto("/en");

  // Tapping twice on a car, where the next screen has an amount
  const car = (await button(page, carUse.errands).boundingBox())!;
  const spot = [car.x + car.width / 2, car.y + car.height / 2] as const;
  await page.mouse.click(...spot);
  await expect(heading(page)).toHaveText(questions.total.title);
  await page.mouse.click(...spot);
  await expect(page.locator("[aria-pressed=true]")).toHaveCount(0);

  // Asking to type an amount cancels moving on after a wrong tap
  await button(page, "$300").click();
  await button(page, questions.otherAmount).click();
  await page.waitForTimeout(800);
  await expect(heading(page)).toHaveText(questions.total.title);
  await expect(page.getByLabel(questions.typeAmount)).toBeVisible();
});
