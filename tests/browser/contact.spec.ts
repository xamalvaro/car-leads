import { randomInt, randomUUID } from "node:crypto";
import type { Page } from "@playwright/test";
import { Pool } from "pg";
import { LANGUAGES, type Language } from "@/language/language";
import { visitDays } from "@/leads/californiaDay";
import { CONTACT_EMAIL, MAKER } from "@/words/names";
import { fill, wordsFor } from "@/words/words";
import { ownerAddress, PORTS } from "../../database/addresses.mts";
import { expect, test } from "./checks";
import { INCOME_SERVER_LOG, INCOME_SITE, textedCode } from "./serverLog";
import { answerAll, button, expectGoodScreen, heading } from "./shopperPages";

const owner = new Pool({ connectionString: ownerAddress(PORTS.browserTests) });
test.afterAll(() => owner.end());

// Each test is its own shopper, so together they do not reach the hourly limit.
test.beforeEach(({ context }) => context.setExtraHTTPHeaders({ "x-forwarded-for": randomUUID() }));

const newMobile = () => `951-55${randomInt(5, 8)}-${String(randomInt(10_000)).padStart(4, "0")}`;

/** Two dealers in a ZIP code of their own. The first has waited longer. */
async function twoDealers() {
  const zipCode = String(randomInt(10_000, 90_000));
  const names = [`Primero ${zipCode}`, `Segundo ${zipCode}`];
  for (const name of names) {
    await owner.query(
      `with dealer as (insert into app.dealers (name) values ($1) returning id),
         zip as (insert into app.dealer_zip_codes select id, $2 from dealer)
       insert into app.dealer_languages select id, unnest(array['en', 'es']) from dealer`,
      [name, zipCode],
    );
  }
  return { zipCode, names };
}

async function leadsOf(dealer: string) {
  const { rows } = await owner.query(
    `select leads.*, visit_day::text, wording from app.leads
       join app.consent_records on lead_id = leads.id
     where dealer_name = $1`,
    [dealer],
  );
  return rows;
}

async function openContactForm(page: Page, language: Language, zipCode: string, site = "") {
  const words = wordsFor(language);
  await page.goto(`${site}/${language}?utm_source=ad`);
  await button(page, words.carUse.family).click();
  await answerAll(page, words, ["$600", "$150", "$100", "$1,000", words.timing.thisWeek]);
  await button(page, words.plan.findDealer).click();
  await expect(heading(page)).toHaveText(words.zipCode.title);
  await page.getByLabel(words.zipCode.label).fill(zipCode);
  await page.keyboard.press("Enter");
}

test.use({ contextOptions: { reducedMotion: "reduce" } });

for (const language of LANGUAGES) {
  const words = wordsFor(language);
  const { contact, code, sent } = words;

  test(`a shopper asks a dealer for a call in ${language}`, async ({ page }) => {
    const { zipCode, names } = await twoDealers();
    const mobile = newMobile();
    await openContactForm(page, language, zipCode);
    await expect(heading(page)).toHaveText(fill(contact.title, { dealer: names[0] }));
    await expect(heading(page)).toBeFocused();
    await expect(page.getByText(contact.incomeRange)).toHaveCount(0);
    await expect(page.getByText(contact.incomeSource)).toHaveCount(0);
    await expectGoodScreen(page);

    // Nothing filled in: every problem is named, and the first one is next.
    await button(page, contact.send).click();
    const { request, contactMethod, name, consent } = contact.problems;
    for (const problem of [request, contactMethod, name, consent]) {
      await expect(page.getByText(problem)).toBeVisible();
    }
    await expect(button(page, contact.requests.call)).toBeFocused();
    await expectGoodScreen(page);

    await button(page, contact.requests.call).click();
    await button(page, contact.contactMethods.text).click();
    await page.getByLabel(contact.name).fill("Test Shopper");
    await page.getByLabel(contact.mobile).fill(mobile);

    // Optional, and a second tap takes an answer back.
    await button(page, contact.timesOfDay.evening).click();
    await button(page, contact.tradeIns.paidOff).click();
    await button(page, contact.payments.cash).click();
    await button(page, contact.payments.cash).click();
    await expect(button(page, contact.payments.cash)).toHaveAttribute("aria-pressed", "false");

    // Another dealer: the box is empty again and names the new one.
    const box = page.getByRole("checkbox");
    await expect(box).not.toBeChecked();
    await box.check();
    await button(page, names[1]).click();
    await expect(box).not.toBeChecked();
    await expect(box).toHaveAccessibleName(fill(contact.consent, { dealer: names[1] }));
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
    expect(await leadsOf(names[1])).toEqual([]);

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
    await expect(page.getByText(fill(sent.call, { dealer: names[1] }))).toBeVisible();
    await expectGoodScreen(page);
    expect(await leadsOf(names[0])).toEqual([]);
    expect(await leadsOf(names[1])).toMatchObject([
      {
        language, mobile, request: "call", contact_method: "text", total: 600, gas: 100,
        ad_source: "ad", wording: fill(contact.consent, { dealer: names[1] }),
      },
    ]);

    // Going back does not lead to sending it twice.
    await page.goBack();
    await expect(heading(page)).toHaveText(sent.title);
    await button(page, sent.seePlan).click();
    await expect(heading(page)).toHaveText(words.plan.title);
  });

  test(`a shopper asks for a visit by email in ${language}`, async ({ page }) => {
    const { zipCode, names } = await twoDealers();
    await openContactForm(page, language, zipCode);
    await button(page, contact.requests.visit).click();
    await button(page, contact.contactMethods.email).click();
    await expect(page.getByLabel(contact.mobile)).toHaveCount(0);
    await page.getByLabel(contact.name).fill("Test Shopper");
    await page.getByLabel(contact.email, { exact: true }).fill("shopper@example");
    await page.getByRole("checkbox").check();
    await button(page, contact.send).click();
    const { visitDay, visitTime, email } = contact.problems;
    for (const problem of [visitDay, visitTime, email]) {
      await expect(page.getByText(problem)).toBeVisible();
    }
    await expectGoodScreen(page);

    // A change of language keeps what was typed, but not the consent. Another language
    // can mean other dealers, so it checks the ZIP code again.
    const other = language === "en" ? "es" : "en";
    await page.getByRole("link", { name: other.toUpperCase() }).click();
    await button(page, wordsFor(other).zipCode.check).click();
    await expect(page.getByLabel(wordsFor(other).contact.name)).toHaveValue("Test Shopper");
    await expect(page.getByRole("checkbox")).not.toBeChecked();
    await page.getByRole("link", { name: language.toUpperCase() }).click();
    await button(page, words.zipCode.check).click();
    await expect(page.getByLabel(contact.name)).toHaveValue("Test Shopper");
    await expect(page.getByRole("checkbox")).not.toBeChecked();

    const days = page.getByRole("group", { name: contact.visitDay }).getByRole("button");
    await expect(days).toHaveCount(7);
    const lastDay = visitDays()[6];
    await days.last().click();
    await button(page, contact.timesOfDay.evening).click();
    const address = `${randomUUID()}@example.com`;
    await page.getByLabel(contact.email, { exact: true }).fill(address);
    await page.getByRole("checkbox").check();
    await button(page, contact.send).click();

    await expect(heading(page)).toHaveText(sent.title);
    await expect(page.getByText(fill(sent.visit, { dealer: names[0] }))).toBeVisible();
    expect(await leadsOf(names[0])).toMatchObject([
      { email: address, mobile: null, visit_day: lastDay, visit_time: "evening" },
    ]);
  });

  test(`outside the area there is no form in ${language}`, async ({ page }) => {
    await openContactForm(page, language, "9255");
    await expect(page.getByText(words.zipCode.problem)).toBeVisible();
    await expectGoodScreen(page);
    await page.getByLabel(words.zipCode.label).fill("99999");
    await button(page, words.zipCode.check).click();
    await expect(page.getByText(words.zipCode.outsideTitle)).toBeVisible();
    await expect(page.getByRole("checkbox")).toHaveCount(0);
    await expectGoodScreen(page);
    await page.goto(`/${language}?step=contact`);
    await expect(heading(page)).toHaveText(words.zipCode.title);
    await button(page, words.zipCode.backToPlan).click();
    await expect(heading(page)).toHaveText(words.plan.title);
  });

  test(`the income questions can be switched on and skipped in ${language}`, async ({ page }) => {
    const { zipCode, names } = await twoDealers();
    const mobile = newMobile();
    await openContactForm(page, language, zipCode, INCOME_SITE);
    const income = page.getByRole("group", { name: contact.incomeRange });
    await expect(income).toBeVisible();
    await expectGoodScreen(page);
    await income.getByRole("button", { name: contact.incomeRanges.from3000 }).click();
    await income.getByRole("button", { name: contact.noIncome }).click();
    const source = page.getByRole("group", { name: contact.incomeSource });
    await expect(page.getByText(contact.incomeTime)).toHaveCount(0);
    await source.getByRole("button", { name: contact.incomeSources.job }).click();
    await button(page, contact.incomeTimes.from2years).click();
    await expectGoodScreen(page);
    await source.getByRole("button", { name: contact.noIncome }).click();
    await expect(page.getByText(contact.incomeTime)).toHaveCount(0);
    await button(page, contact.requests.call).click();
    await button(page, contact.contactMethods.call).click();
    await page.getByLabel(contact.name).fill("Test Shopper");
    await page.getByLabel(contact.mobile).fill(mobile);
    await page.getByRole("checkbox").check();
    await button(page, contact.send).click();
    await expect(heading(page)).toHaveText(code.title);
    await page.getByLabel(code.label, { exact: true }).fill(await textedCode(mobile, INCOME_SERVER_LOG));
    await button(page, code.confirm).click();
    await expect(heading(page)).toHaveText(sent.title);
    expect(await leadsOf(names[0])).toMatchObject([
      { income_range: null, income_source: null, income_time: null },
    ]);
  });

  test(`about us is one tap away and leads back to the plan in ${language}`, async ({ page }) => {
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
    await expect(heading(page)).toHaveText(words.questions.total.title);
  });
}

test.describe(() => {
  test.use({ contextOptions: { reducedMotion: "no-preference" } });

  test("the car drives away once the request is sent", async ({ page }) => {
    const { contact, sent } = wordsFor("en");
    const { zipCode } = await twoDealers();
    await openContactForm(page, "en", zipCode);
    await button(page, contact.requests.visit).click();
    await page.getByRole("group", { name: contact.visitDay }).getByRole("button").first().click();
    await button(page, contact.timesOfDay.morning).click();
    await button(page, contact.contactMethods.email).click();
    await page.getByLabel(contact.name).fill("Test Shopper");
    await page.getByLabel(contact.email, { exact: true }).fill(`${randomUUID()}@example.com`);
    await page.getByRole("checkbox").check();
    await button(page, contact.send).click();
    await expect(heading(page)).toHaveText(sent.title);
    // The car's body, wherever it is drawn
    const car = page.locator('main svg path[fill="var(--color-car-family)"]').first();
    await expect
      .poll(async () => (await car.boundingBox())!.x)
      .toBeGreaterThan(page.viewportSize()!.width);
  });
});
