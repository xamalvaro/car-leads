import { randomInt, randomUUID } from "node:crypto";
import { LANGUAGES } from "@/language/language";
import { visitDays } from "@/leads/californiaDay";
import { CONTACT_EMAIL, MAKER } from "@/words/names";
import { fill, wordsFor } from "@/words/words";
import { expect, test } from "./checks";
import { INCOME_SITE } from "./serverLog";
import { savedLeads } from "../madeUpPeople";
import { askDealer, openList, openRequest, tapThrough, twoDealers } from "./requests";
import { button, expectGoodScreen, heading } from "./shopperPages";

// Each test is its own shopper, so together they do not reach the hourly limit.
test.beforeEach(({ context }) => context.setExtraHTTPHeaders({ "x-forwarded-for": randomUUID() }));

const newMobile = () => `951-55${randomInt(5, 8)}-${String(randomInt(10_000)).padStart(4, "0")}`;

test.use({ contextOptions: { reducedMotion: "reduce" } });
// A whole visit, with every screen checked twice, takes a while on a busy machine
test.describe.configure({ timeout: 60_000 });

for (const language of LANGUAGES) {
  const words = wordsFor(language);
  const { contact, list, sent } = words;

  test(`a shopper asks a dealer for a call in ${language}`, async ({ page }) => {
    const { zipCode, names, ids } = await twoDealers();
    const mobile = newMobile();
    await openList(page, language);
    await tapThrough(
      page,
      words,
      [
        ["payment", contact.payments.notSure],
        ["downPayment", "$1,000"],
        ["tradeIn", contact.tradeIns.paidOff],
      ],
      list.title,
    );
    // The list says what to bring for these answers, and that nobody has approved anything.
    await expect(page.getByText(list.help)).toBeVisible();
    await expect(page.getByText(list.income.title)).toBeVisible();
    await expect(page.getByText(list.tradeIn.paidOff)).toBeVisible();
    await expect(page.getByText(fill(list.downPayment.some, { amount: "$1,000" }))).toBeVisible();
    await expectGoodScreen(page);

    // An optional answer: a second tap takes it back, and off the list.
    for (const step of ["tradeIn", "downPayment", "payment"] as const) {
      await button(page, words.questions.back).click();
      await expect(heading(page)).toHaveText(contact.steps[step].title);
    }
    // Paying cash, there is no loan to qualify for
    await button(page, contact.payments.cash).click();
    await expect(button(page, "$1,000")).toHaveAttribute("aria-pressed", "true");
    await button(page, words.questions.next).click();
    const paidOff = button(page, contact.tradeIns.paidOff);
    await expect(paidOff).toHaveAttribute("aria-pressed", "true");
    await paidOff.click();
    await expect(paidOff).toHaveAttribute("aria-pressed", "false");
    await button(page, contact.skip).click();
    await expect(page.getByText(list.cash.text)).toBeVisible();
    await expect(page.getByText(list.income.title)).toHaveCount(0);
    await expect(page.getByText(list.tradeIn.title)).toHaveCount(0);
    await askDealer(page, words, zipCode, list.askCars);
    await tapThrough(page, words, [
      ["priceRange", contact.priceRanges.from15000],
      ["timing", contact.timings.thisWeek],
      ["request", contact.requests.call],
      ["callTime", contact.timesOfDay.evening],
      ["contactMethod", contact.contactMethods.text],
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
    await button(page, words.landing.start).click();
    await button(page, words.carUse.work).click();
    await expect(heading(page)).toHaveText(contact.steps.payment.title);
    await expect(page.locator("[aria-pressed=true]")).toHaveCount(0);
  });

  test(`a shopper asks for a visit by email in ${language}`, async ({ page }) => {
    const { zipCode, ids } = await twoDealers();
    await openRequest(page, language, zipCode);
    await expect(heading(page)).toHaveText(contact.steps.priceRange.title);
    await button(page, contact.skip).click();
    await expect(heading(page)).toHaveText(contact.steps.timing.title);
    await button(page, contact.skip).click();
    await button(page, contact.requests.visit).click();
    await expect(heading(page)).toHaveText(contact.steps.visitDay.title);
    await expect(page.getByRole("group").getByRole("button")).toHaveCount(7);
    await expectGoodScreen(page);
    // A visit needs a day, whatever the address says.
    await expect(button(page, contact.skip)).toHaveCount(0);
    await page.getByRole("group").getByRole("button").last().click();
    await tapThrough(page, words, [
      ["contactMethod", contact.contactMethods.email],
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
    await expect(heading(page)).toHaveText(contact.qualify.title);
    await expect(page.getByText(contact.qualify.credit)).toBeVisible();
    await expectGoodScreen(page);
    await page.getByRole("checkbox").check();

    // A change of language keeps the answers and the place, but not the consent. Another
    // language can mean other dealers, so it checks the ZIP code again.
    const other = language === "en" ? "es" : "en";
    await page.getByRole("link", { name: other.toUpperCase() }).click();
    await button(page, wordsFor(other).zipCode.check).click();
    await expect(heading(page)).toHaveText(wordsFor(other).contact.qualify.title);
    await expect(page.getByRole("checkbox")).not.toBeChecked();
    await page.getByRole("link", { name: language.toUpperCase() }).click();
    await button(page, words.zipCode.check).click();
    await expect(page.getByRole("checkbox")).not.toBeChecked();
    await page.getByRole("checkbox").check();
    await button(page, contact.qualify.send).click();

    // Nobody has checked anything, and it says so.
    await expect(heading(page)).toHaveText(sent.title);
    await expect(page.getByText(sent.qualify.visit)).toBeVisible();
    await expect(page.getByText(sent.qualify.notYet)).toBeVisible();
    await expectGoodScreen(page);
    expect(await savedLeads(ids[0])).toMatchObject([
      { email: address, mobile: null, timing: null, priceRange: null, downPayment: null, visitDay: visitDays()[6] },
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
    // The list is theirs all the same.
    await button(page, words.questions.back).click();
    await expect(heading(page)).toHaveText(list.title);
    // An address never opens the form by itself.
    await page.goto(`/${language}?step=details`);
    await expect(heading(page)).toHaveText(words.landing.headline);
  });

  test(`the income questions can be switched on and skipped in ${language}`, async ({ page }) => {
    const { zipCode, ids } = await twoDealers();
    const mobile = newMobile();
    await openList(page, language, INCOME_SITE);
    await tapThrough(
      page,
      words,
      [
        ["payment", contact.payments.notSure],
        ["incomeRange", contact.incomeRanges.from3000],
        ["incomeSource", contact.incomeSources.job],
        ["incomeTime", contact.incomeTimes.under6months],
      ],
      contact.steps.downPayment.title,
    );
    // Another language does not lose their place.
    const other = wordsFor(language === "en" ? "es" : "en");
    await page.getByRole("link", { name: language === "en" ? "ES" : "EN" }).click();
    await expect(heading(page)).toHaveText(other.contact.steps.downPayment.title);
    await page.getByRole("link", { name: language.toUpperCase() }).click();
    await button(page, contact.noDownPayment).click();
    await button(page, contact.tradeIns.none).click();
    await expect(page.getByText(`${list.income.job} ${list.income.short}`)).toBeVisible();
    await expect(page.getByText(list.downPayment.none)).toBeVisible();

    // Without a source, the question that depends on it goes too.
    for (const step of ["tradeIn", "downPayment", "incomeTime", "incomeSource"] as const) {
      await button(page, words.questions.back).click();
      await expect(heading(page)).toHaveText(contact.steps[step].title);
    }
    await button(page, contact.incomeSources.job).click();
    await button(page, contact.noIncome).click();
    await expect(heading(page)).toHaveText(contact.steps.downPayment.title);
    // Their own bank decides, so the income questions go and their answers with them.
    for (const step of ["incomeSource", "incomeRange", "payment"] as const) {
      await button(page, words.questions.back).click();
      await expect(heading(page)).toHaveText(contact.steps[step].title);
    }
    await button(page, contact.payments.ownBank).click();
    await expect(heading(page)).toHaveText(contact.steps.downPayment.title);
    await button(page, words.questions.next).click();
    await button(page, words.questions.next).click();
    await expect(page.getByText(list.ownBank.text)).toBeVisible();
    await askDealer(page, words, zipCode, list.askCars);
    await tapThrough(page, words, [
      ["priceRange", contact.priceRanges.from30000],
      ["timing", contact.timings.thisWeek],
      ["request", contact.requests.call],
      ["callTime", contact.skip],
      ["contactMethod", contact.contactMethods.call],
    ]);
    await page.getByLabel(contact.name).fill("Test Shopper");
    await page.getByLabel(contact.mobile).fill(mobile);
    await button(page, words.questions.next).click();
    await page.getByRole("checkbox").check();
    await button(page, contact.send).click();
    await expect(heading(page)).toHaveText(sent.title);
    expect(await savedLeads(ids[0])).toMatchObject([
      { incomeRange: null, incomeSource: null, incomeTime: null },
    ]);
  });

  test(`about us is one tap away and leads back to where they were in ${language}`, async ({ page }) => {
    const { about, footer } = words;
    await page.goto(`/${language}`);
    await button(page, words.landing.start).click();
    await expect(heading(page)).toHaveText(words.carUseQuestion);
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
    await expect(heading(page)).toHaveText(words.carUseQuestion);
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
    const { contact, sent } = wordsFor("en");
    const { zipCode } = await twoDealers();
    await openRequest(page, "en", zipCode);
    await tapThrough(page, wordsFor("en"), [
      ["priceRange", contact.skip],
      ["timing", contact.timings.thisWeek],
      ["request", contact.requests.call],
      ["callTime", contact.skip],
      ["contactMethod", contact.contactMethods.text],
    ]);
    const mobile = newMobile();
    await page.getByLabel(contact.name).fill("Test Shopper");
    await page.getByLabel(contact.mobile).fill(mobile);
    await button(page, wordsFor("en").questions.next).click();
    await page.getByRole("checkbox").check();
    await button(page, contact.qualify.send).click();
    await expect(heading(page)).toHaveText(sent.title);
    // The body of the family car
    const car = page.locator('main svg path[d^="M10 84V50"]');
    await expect
      .poll(async () => (await car.boundingBox())!.x)
      .toBeGreaterThan(page.viewportSize()!.width);
  });
});
