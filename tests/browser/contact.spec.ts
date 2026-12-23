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

type Words = ReturnType<typeof wordsFor>;
type TapStep = Exclude<keyof Words["contact"]["steps"], "details">;

/** Answers each question of the request with a tap, checking that it is the one on the screen. */
async function tapThrough(page: Page, { contact }: Words, answers: [TapStep, string][]) {
  for (const [step, answer] of answers) {
    await expect(heading(page)).toHaveText(contact.steps[step].title);
    await expect(heading(page)).toBeFocused();
    await expectGoodScreen(page);
    await button(page, answer).click();
  }
  await expect(heading(page)).toHaveText(contact.steps.details.title);
}

test.use({ contextOptions: { reducedMotion: "reduce" } });

for (const language of LANGUAGES) {
  const words = wordsFor(language);
  const { contact, code, sent } = words;

  test(`a shopper asks a dealer for a call in ${language}`, async ({ page }) => {
    const { zipCode, names } = await twoDealers();
    const mobile = newMobile();
    await openContactForm(page, language, zipCode);
    await tapThrough(page, words, [
      ["request", contact.requests.call],
      ["callTime", contact.timesOfDay.evening],
      ["contactMethod", contact.contactMethods.text],
      ["tradeIn", contact.tradeIns.paidOff],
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
    await button(page, words.questions.back).click();
    await button(page, words.questions.back).click();
    await expect(heading(page)).toHaveText(contact.steps.tradeIn.title);
    const paidOff = button(page, contact.tradeIns.paidOff);
    await expect(paidOff).toHaveAttribute("aria-pressed", "true");
    await paidOff.click();
    await expect(paidOff).toHaveAttribute("aria-pressed", "false");
    await button(page, contact.skip).click();
    await button(page, contact.payments.cash).click();
    await expect(page.getByLabel(contact.name)).toHaveValue("Test Shopper");
    await button(page, words.questions.next).click();
    await expect(heading(page)).toHaveText(contact.title);
    await expectGoodScreen(page);

    // Only what the shopper agrees to names the dealer, the one who has waited longest.
    const box = page.getByRole("checkbox");
    await expect(box).not.toBeChecked();
    await expect(box).toHaveAccessibleName(fill(contact.consent, { dealer: names[0] }));
    await expect(page.getByText(names[0])).toHaveCount(1);
    await expect(page.getByText(names[1])).toHaveCount(0);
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
    expect(await leadsOf(names[0])).toEqual([]);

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
    expect(await leadsOf(names[1])).toEqual([]);
    expect(await leadsOf(names[0])).toMatchObject([
      {
        language, mobile, request: "call", call_time: "evening", contact_method: "text",
        trade_in: null, payment: "cash", total: 600, gas: 100,
        ad_source: "ad", wording: fill(contact.consent, { dealer: names[0] }),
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
    expect(await leadsOf(names[0])).toMatchObject([
      { email: address, mobile: null, visit_day: visitDays()[6], visit_time: "evening" },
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
    await page.goto(`/${language}?step=details`);
    await expect(heading(page)).toHaveText(words.zipCode.title);
    await button(page, words.zipCode.backToPlan).click();
    await expect(heading(page)).toHaveText(words.plan.title);
  });

  test(`the income questions can be switched on and skipped in ${language}`, async ({ page }) => {
    const { zipCode, names } = await twoDealers();
    const mobile = newMobile();
    await openContactForm(page, language, zipCode, INCOME_SITE);
    await tapThrough(page, words, [
      ["request", contact.requests.call],
      ["callTime", contact.skip],
      ["contactMethod", contact.contactMethods.call],
      ["tradeIn", contact.tradeIns.none],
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
    await openContactForm(page, "en", zipCode);
    await tapThrough(page, wordsFor("en"), [
      ["request", contact.requests.call],
      ["callTime", contact.skip],
      ["contactMethod", contact.contactMethods.text],
      ["tradeIn", contact.tradeIns.paidOff],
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
    // The car's body, wherever it is drawn
    const car = page.locator('main svg path[fill="var(--color-car-family)"]').first();
    await expect
      .poll(async () => (await car.boundingBox())!.x)
      .toBeGreaterThan(page.viewportSize()!.width);
  });
});
