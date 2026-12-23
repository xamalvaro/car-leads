import { randomInt, randomUUID } from "node:crypto";
import { LANGUAGES } from "@/language/language";
import { visitDays } from "@/leads/californiaDay";
import { CONTACT_EMAIL, MAKER } from "@/words/names";
import { wordsFor } from "@/words/words";
import { expect, test } from "./checks";
import { INCOME_SERVER_LOG, INCOME_SITE, textedCode } from "./serverLog";
import { savedLeads } from "../madeUpPeople";
import { openRequest, tapThrough, twoDealers } from "./requests";
import { button, expectGoodScreen, heading } from "./shopperPages";

// Each test is its own shopper, so together they do not reach the hourly limit.
test.beforeEach(({ context }) => context.setExtraHTTPHeaders({ "x-forwarded-for": randomUUID() }));

const newMobile = () => `951-55${randomInt(5, 8)}-${String(randomInt(10_000)).padStart(4, "0")}`;

test.use({ contextOptions: { reducedMotion: "reduce" } });

for (const language of LANGUAGES) {
  const words = wordsFor(language);
  const { contact, code, sent } = words;

  test(`a shopper asks a dealer for a call in ${language}`, async ({ page }) => {
    const { zipCode, names, ids } = await twoDealers();
    const mobile = newMobile();
    await openRequest(page, language, zipCode);
    await tapThrough(page, words, [
      ["timing", contact.timings.thisWeek],
      ["priceRange", contact.priceRanges.from15000],
      ["request", contact.requests.call],
      ["callTime", contact.timesOfDay.evening],
      ["contactMethod", contact.contactMethods.text],
      ["tradeIn", contact.tradeIns.paidOff],
      ["downPayment", "$1,000"],
      ["payment", contact.skip],
    ]);
    await expectGoodScreen(page);

    // Nothing filled in: every problem is named, and the first one is next.
    await button(page, words.questions.next).click();
    const { name, mobile: noMobile, consent } = contact.problems;
    for (const problem of [name, noMobile]) await expect(page.getByText(problem)).toBeVisible();
    await expect(page.getByLabel(contact.name)).toBeFocused();
    await expectGoodScreen(page);
    await page.getByLabel(contact.name).fill("Test Shopper");
    await page.getByLabel(contact.mobile).fill(mobile);

    // An optional answer: a second tap takes it back.
    for (const step of ["payment", "downPayment", "tradeIn"] as const) {
      await button(page, words.questions.back).click();
      await expect(heading(page)).toHaveText(contact.steps[step].title);
    }
    const paidOff = button(page, contact.tradeIns.paidOff);
    await expect(paidOff).toHaveAttribute("aria-pressed", "true");
    await paidOff.click();
    await expect(paidOff).toHaveAttribute("aria-pressed", "false");
    await button(page, contact.skip).click();
    await expect(button(page, "$1,000")).toHaveAttribute("aria-pressed", "true");
    await button(page, words.questions.next).click();
    await button(page, contact.payments.cash).click();
    await expect(page.getByLabel(contact.name)).toHaveValue("Test Shopper");
    await button(page, words.questions.next).click();
    await expect(heading(page)).toHaveText(contact.title);
    await expectGoodScreen(page);

    // The dealers in the area are never named.
    const box = page.getByRole("checkbox");
    await expect(box).not.toBeChecked();
    await expect(box).toHaveAccessibleName(contact.consent);
    await expect(page.getByText(contact.next.offer)).toBeVisible();
    for (const name of names) await expect(page.getByText(name)).toHaveCount(0);
    await button(page, contact.send).click();
    await expect(page.getByText(consent)).toBeVisible();
    await expect(box).toBeFocused();
    await box.check();
    await button(page, contact.send).click();

    await expect(heading(page)).toHaveText(code.title);
    await expectGoodScreen(page);
    const field = page.getByLabel(code.label, { exact: true });
    await field.fill("12");
    await page.keyboard.press("Enter");
    await expect(page.getByText(code.wrong)).toBeVisible();
    await expect(field).toBeFocused();
    await expectGoodScreen(page);
    expect(await savedLeads(ids[0])).toEqual([]);

    const first = await textedCode(mobile);
    await button(page, code.again).click();
    await expect(page.getByText(code.sentAgain)).toBeVisible();
    const second = await textedCode(mobile);
    if (first !== second) {
      await field.fill(first);
      await button(page, code.confirm).click();
      await expect(page.getByText(code.wrong)).toBeVisible();
    }
    await field.fill(second);
    await button(page, code.confirm).click();

    await expect(heading(page)).toHaveText(sent.title);
    await expect(page.getByText(sent.call)).toBeVisible();
    await expectGoodScreen(page);
    expect(await savedLeads(ids[1])).toEqual([]);
    expect(await savedLeads(ids[0])).toMatchObject([
      {
        language, mobile, request: "call", callTime: "evening", contactMethod: "text",
        tradeIn: null, payment: "cash", carUse: "family", timing: "thisWeek", priceRange: "from15000", downPayment: 1000,
        ad: { source: "ad" }, consent: { wording: contact.consent },
      },
    ]);

    // Going back does not lead to sending it twice.
    await page.goBack();
    await expect(heading(page)).toHaveText(sent.title);
    await button(page, sent.again).click();
    await expect(heading(page)).toHaveText(words.landing.headline);
    // Another request starts from nothing.
    await button(page, words.carUse.work).click();
    await expect(page.getByLabel(words.zipCode.label)).toHaveValue(zipCode);
  });

  test(`a shopper asks for a visit by email in ${language}`, async ({ page }) => {
    const { zipCode, ids } = await twoDealers();
    await openRequest(page, language, zipCode);
    await button(page, contact.skip).click();
    await expect(heading(page)).toHaveText(contact.steps.priceRange.title);
    await button(page, contact.skip).click();
    await button(page, contact.requests.visit).click();
    await expect(heading(page)).toHaveText(contact.steps.visitDay.title);
    await expect(page.getByRole("group").getByRole("button")).toHaveCount(7);
    await expectGoodScreen(page);
    // A visit needs a day and a time, whatever the address says.
    await expect(button(page, contact.skip)).toHaveCount(0);
    await page.getByRole("group").getByRole("button").last().click();
    await tapThrough(page, words, [
      ["visitTime", contact.timesOfDay.evening],
      ["contactMethod", contact.contactMethods.email],
      ["tradeIn", contact.skip],
      ["downPayment", contact.skip],
      ["payment", contact.skip],
    ]);
    await expect(page.getByLabel(contact.mobile)).toHaveCount(0);
    await page.getByLabel(contact.name).fill("Test Shopper");
    await page.getByLabel(contact.email, { exact: true }).fill("shopper@example");
    await button(page, words.questions.next).click();
    await expect(page.getByText(contact.problems.email)).toBeVisible();
    await expectGoodScreen(page);
    const address = `${randomUUID()}@example.com`;
    await page.getByLabel(contact.email, { exact: true }).fill(address);
    await button(page, words.questions.next).click();
    await page.getByRole("checkbox").check();

    // A change of language keeps the answers and the place, but not the consent. Another
    // language can mean other dealers, so it checks the ZIP code again.
    const other = language === "en" ? "es" : "en";
    await page.getByRole("link", { name: other.toUpperCase() }).click();
    await button(page, wordsFor(other).zipCode.check).click();
    await expect(heading(page)).toHaveText(wordsFor(other).contact.title);
    await expect(page.getByRole("checkbox")).not.toBeChecked();
    await page.getByRole("link", { name: language.toUpperCase() }).click();
    await button(page, words.zipCode.check).click();
    await expect(page.getByRole("checkbox")).not.toBeChecked();
    await page.getByRole("checkbox").check();
    await button(page, contact.send).click();

    await expect(heading(page)).toHaveText(sent.title);
    await expect(page.getByText(sent.visit)).toBeVisible();
    expect(await savedLeads(ids[0])).toMatchObject([
      { email: address, mobile: null, timing: null, priceRange: null, downPayment: null, visitDay: visitDays()[6], visitTime: "evening" },
    ]);
  });

  test(`outside the area there is no form in ${language}`, async ({ page }) => {
    await openRequest(page, language, "9255");
    await expect(page.getByText(words.zipCode.problem)).toBeVisible();
    await expectGoodScreen(page);
    await page.getByLabel(words.zipCode.label).fill("99999");
    await button(page, words.zipCode.check).click();
    await expect(page.getByText(words.zipCode.outsideTitle)).toBeVisible();
    await expect(page.getByRole("checkbox")).toHaveCount(0);
    await expectGoodScreen(page);
    await button(page, words.questions.back).click();
    await expect(heading(page)).toHaveText(words.landing.headline);
    // An address never opens the form by itself.
    await page.goto(`/${language}?step=details`);
    await expect(heading(page)).toHaveText(words.landing.headline);
  });

  test(`the income questions can be switched on and skipped in ${language}`, async ({ page }) => {
    const { zipCode, ids } = await twoDealers();
    const mobile = newMobile();
    await openRequest(page, language, zipCode, INCOME_SITE);
    await tapThrough(page, words, [
      ["timing", contact.timings.thisWeek],
      ["priceRange", contact.priceRanges.from30000],
      ["request", contact.requests.call],
      ["callTime", contact.skip],
      ["contactMethod", contact.contactMethods.call],
      ["tradeIn", contact.tradeIns.none],
      ["downPayment", contact.noDownPayment],
      ["payment", contact.payments.notSure],
      ["incomeRange", contact.noIncome],
      ["incomeSource", contact.incomeSources.job],
      ["incomeTime", contact.incomeTimes.from2years],
    ]);
    // Without a source, the question that depends on it goes too.
    await button(page, words.questions.back).click();
    await button(page, words.questions.back).click();
    await button(page, contact.incomeSources.job).click();
    await button(page, contact.noIncome).click();
    await expect(heading(page)).toHaveText(contact.steps.details.title);
    await page.getByLabel(contact.name).fill("Test Shopper");
    await page.getByLabel(contact.mobile).fill(mobile);
    await button(page, words.questions.next).click();
    await page.getByRole("checkbox").check();
    await button(page, contact.send).click();
    await expect(heading(page)).toHaveText(code.title);
    await page.getByLabel(code.label, { exact: true }).fill(await textedCode(mobile, INCOME_SERVER_LOG));
    await button(page, code.confirm).click();
    await expect(heading(page)).toHaveText(sent.title);
    expect(await savedLeads(ids[0])).toMatchObject([
      { incomeRange: null, incomeSource: null, incomeTime: null },
    ]);
  });

  test(`about us is one tap away and leads back to where they were in ${language}`, async ({ page }) => {
    const { about, footer } = words;
    await page.goto(`/${language}`);
    await button(page, words.carUse.family).click();
    await expect(page.getByRole("link", { name: `${footer.builtBy} ${MAKER.name}` })).toHaveAttribute(
      "href",
      MAKER.address,
    );
    await page.getByRole("link", { name: about.link }).click();
    await expect(heading(page)).toHaveText(about.title);
    await expect(page).toHaveTitle(about.link);
    await expect(page.getByRole("link", { name: CONTACT_EMAIL })).toHaveAttribute(
      "href",
      `mailto:${CONTACT_EMAIL}`,
    );
    await expectGoodScreen(page);
    await page.getByRole("link", { name: about.start }).click();
    await expect(heading(page)).toHaveText(words.zipCode.title);
  });

  test(`the footer opens the list of dealerships in ${language}`, async ({ page }) => {
    const { names } = await twoDealers();
    await page.goto(`/${language}`);
    await page.getByRole("link", { name: words.dealerships.title }).click();
    await expect(heading(page)).toHaveText(words.dealerships.title);
    await expect(page).toHaveTitle(words.dealerships.title);
    for (const name of names) await expect(page.getByText(name, { exact: true })).toBeVisible();
    await expectGoodScreen(page);
  });
}

test.describe(() => {
  test.use({ contextOptions: { reducedMotion: "no-preference" } });

  test("the car drives away once the request is sent", async ({ page }) => {
    const { contact, code, sent } = wordsFor("en");
    const { zipCode } = await twoDealers();
    await openRequest(page, "en", zipCode);
    await tapThrough(page, wordsFor("en"), [
      ["timing", contact.timings.thisWeek],
      ["priceRange", contact.skip],
      ["request", contact.requests.call],
      ["callTime", contact.skip],
      ["contactMethod", contact.contactMethods.text],
      ["tradeIn", contact.tradeIns.paidOff],
      ["downPayment", contact.skip],
      ["payment", contact.skip],
    ]);
    const mobile = newMobile();
    await page.getByLabel(contact.name).fill("Test Shopper");
    await page.getByLabel(contact.mobile).fill(mobile);
    await button(page, wordsFor("en").questions.next).click();
    await page.getByRole("checkbox").check();
    await button(page, contact.send).click();
    await expect(heading(page)).toHaveText(code.title);
    await page.getByLabel(code.label, { exact: true }).fill(await textedCode(mobile));
    await button(page, code.confirm).click();
    await expect(heading(page)).toHaveText(sent.title);
    // The body of the family car
    const car = page.locator('main svg path[d^="M10 84V50"]');
    await expect
      .poll(async () => (await car.boundingBox())!.x)
      .toBeGreaterThan(page.viewportSize()!.width);
  });
});
