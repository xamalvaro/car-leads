import { randomInt, randomUUID } from "node:crypto";
import type { Page, Route } from "@playwright/test";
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

const summary = (page: Page, { contact }: ReturnType<typeof wordsFor>) =>
  page.getByRole("list", { name: contact.summary.title }).getByRole("listitem");

const allAnswers = (page: Page, { contact }: ReturnType<typeof wordsFor>) =>
  page.getByRole("list", { name: contact.summary.seeAll }).getByRole("listitem");

/** Our own address, right after the words that say what it is for. It starts an email with lines to complete. */
async function expectContactEmail(page: Page, before: string, { sent: { changeEmail } }: ReturnType<typeof wordsFor>) {
  const link = page.getByText(before).getByRole("link", { name: CONTACT_EMAIL });
  const address = new URL((await link.getAttribute("href"))!);
  expect(address.protocol + address.pathname).toBe(`mailto:${CONTACT_EMAIL}`);
  // A mail app reads a "+" as a plus, not as a space
  expect(address.search).not.toContain("+");
  expect(address.searchParams.get("subject")).toBe(changeEmail.subject);
  // Nothing of what they typed is filled in
  const lines = address.searchParams.get("body")!.split("\r\n\r\n").map((line) => line.trim());
  expect(lines).toEqual(Object.values(changeEmail.lines));
}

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
    // Paying the whole price in cash, there is no loan to qualify for and nothing to put down
    await button(page, contact.payments.cash).click();
    await expect(heading(page)).toHaveText(contact.steps.tradeIn.title);
    await expect(page.getByText(fill(words.questions.progress, { number: "3", count: "3" }))).toBeVisible();
    await expect(page.getByRole("list", { name: list.myList })).not.toContainText(list.parts.downPayment);
    const paidOff = button(page, contact.tradeIns.paidOff);
    await expect(paidOff).toHaveAttribute("aria-pressed", "true");
    await paidOff.click();
    await expect(paidOff).toHaveAttribute("aria-pressed", "false");
    await button(page, contact.skip).click();
    await expect(page.getByText(list.cash.text)).toBeVisible();
    await expect(page.getByText(list.income.title)).toHaveCount(0);
    await expect(page.getByText(list.tradeIn.title)).toHaveCount(0);
    await askDealer(page, words, zipCode, list.askCars);
    await expect(page.getByText(words.zipCode.inside)).toBeVisible();
    await tapThrough(page, words, [
      ["priceRange", contact.priceRanges.from15000],
      ["timing", contact.timings.thisWeek],
      ["request", contact.requests.call],
      ["callTime", contact.timesOfDay.evening],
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
    await expect(page.getByText(contact.sentBefore)).toHaveCount(0);
    await expect(summary(page, words)).toHaveText([
      `${contact.summary.you}: Test Shopper, ${mobile}`,
      `${contact.summary.way}: ${contact.requests.call}`,
      `${contact.summary.callTime}: ${contact.timesOfDay.evening}`,
    ].map((line) => line + contact.summary.change));
    for (const name of names) await expect(page.getByText(name)).toHaveCount(0);
    await button(page, contact.send).click();
    await expect(page.getByText(consent)).toBeVisible();
    await expect(box).toBeFocused();
    await box.check();
    await button(page, contact.send).click();

    await expect(heading(page)).toHaveText(sent.title);
    await expect(page.getByText(fill(sent.call, { contact: mobile }), { exact: true })).toBeVisible();
    await expectContactEmail(page, sent.change, words);
    await expectGoodScreen(page);
    expect(await savedLeads(ids[1])).toEqual([]);
    expect(await savedLeads(ids[0])).toMatchObject([
      {
        language, mobile, request: "call", callTime: "evening", contactMethod: "call",
        tradeIn: null, payment: "cash", carUse: "family", timing: "thisWeek", priceRange: "from15000", downPayment: null,
        ad: { source: "ad" }, consent: { wording: contact.consent },
      },
    ]);

    // Going back does not lead to sending it twice.
    await page.goBack();
    await expect(heading(page)).toHaveText(sent.title);
    await button(page, sent.again).click();
    await expect(heading(page)).toHaveText(words.landing.headline);
    // It says so before they answer everything again
    await expect(page.getByText(contact.sentBefore)).toBeVisible();
    await expectContactEmail(page, contact.changeFirst, words);
    await expect(button(page, words.landing.start)).toBeInViewport({ ratio: 1 });
    await expectGoodScreen(page);
    // Another request starts from nothing.
    await button(page, words.landing.start).click();
    await button(page, words.carUse.work).click();
    await expect(heading(page)).toHaveText(contact.steps.payment.title);
    await expect(page.locator("[aria-pressed=true]")).toHaveCount(0);

    // Before a second request goes out, it says that this one is extra. It does not stop them.
    await button(page, contact.skip).click();
    await button(page, contact.skip).click();
    await button(page, contact.skip).click();
    await askDealer(page, words, zipCode);
    await button(page, contact.skip).click();
    await button(page, contact.skip).click();
    await button(page, contact.requests.email).click();
    const email = `${randomUUID()}@example.com`;
    await page.getByLabel(contact.name).fill("Test Shopper");
    await page.getByLabel(contact.email, { exact: true }).fill(email);
    await button(page, words.questions.next).click();
    await expect(page.getByText(contact.sentBefore)).toBeVisible();
    await expectContactEmail(page, contact.changeFirst, words);
    await expectGoodScreen(page);
    await page.getByRole("checkbox").check();
    await button(page, contact.send).click();
    // They asked for an email, so it does not say call
    await expect(page.getByText(fill(sent.email, { contact: email }))).toBeVisible();
    // The same dealer again, though it was the other one's turn and nobody knows this email
    expect(await savedLeads(ids[1])).toEqual([]);
    expect(await savedLeads(ids[0])).toMatchObject([{ mobile, email: null }, { mobile: null, email }]);
  });

  test(`a shopper corrects what they are about to send in ${language}`, async ({ page }) => {
    const { summary: labels } = contact;
    const { zipCode, ids } = await twoDealers();
    const mobile = newMobile();
    const email = `${randomUUID()}@example.com`;
    const correct = (what: string) => button(page, fill(labels.changeWhat, { what })).click();
    const line = (label: string, value: string) => `${label}: ${value}${labels.change}`;
    const atSend = () => expect(heading(page)).toHaveText(contact.qualify.title);
    await openRequest(page, language, zipCode);
    await tapThrough(page, words, [
      ["priceRange", contact.skip],
      ["timing", contact.skip],
      ["request", contact.requests.text],
    ]);
    await page.getByLabel(contact.name).fill("Tset");
    await page.getByLabel(contact.mobile).fill(mobile);
    await button(page, words.questions.next).click();
    await atSend();

    await correct(labels.you);
    await page.getByLabel(contact.name).fill("Test Shopper");
    await button(page, words.questions.next).click();
    await atSend();

    // Back without a change
    await correct(labels.way);
    await expect(button(page, contact.requests.text)).toHaveAttribute("aria-pressed", "true");
    await button(page, words.questions.back).click();
    await atSend();

    // An email needs an address, and no mobile number
    await correct(labels.way);
    await button(page, contact.requests.email).click();
    await expect(heading(page)).toHaveText(contact.steps.details.title);
    await expect(page.getByLabel(contact.name)).toHaveValue("Test Shopper");
    await expect(page.getByLabel(contact.mobile)).toHaveCount(0);
    await page.getByLabel(contact.email, { exact: true }).fill(email);
    await button(page, words.questions.next).click();
    await expect(summary(page, words)).toHaveText([
      line(labels.you, `Test Shopper, ${email}`),
      line(labels.way, contact.requests.email),
    ]);

    // A visit asks what it still needs to know, and nothing else
    await correct(labels.way);
    await button(page, contact.requests.visit).click();
    await expect(heading(page)).toHaveText(contact.steps.visitDay.title);
    await button(page, contact.noVisitDay).click();
    await expect(heading(page)).toHaveText(contact.steps.contactMethod.title);
    await button(page, contact.contactMethods.text).click();
    await atSend();
    await expect(summary(page, words)).toHaveText([
      line(labels.you, `Test Shopper, ${mobile}`),
      line(labels.way, labels.visits.text),
      line(labels.visitDay, contact.noVisitDay),
    ]);
    await expectGoodScreen(page);

    // The dealership gets the other answers too. They are one closed row until someone looks.
    const { others, skipped, seeAll } = labels;
    const answers = allAnswers(page, words);
    await expect(page.getByText(seeAll)).toBeVisible();
    await expect(answers).toHaveCount(0);
    const row = (await page.locator("details").boundingBox())!;
    expect(row.height).toBeLessThanOrEqual(48);
    const seeAnswers = () => page.getByText(seeAll).click();
    await seeAnswers();
    await expectGoodScreen(page);
    const expectAnswers = (changed: Partial<Record<keyof typeof others, string>>) => {
      const { payment, downPayment, tradeIn, priceRange, timing, wantedCar, ...known } = others;
      const values = { ...known, carUse: words.carUse.family, zipCode, ...changed } as Record<string, string>;
      const order = { carUse: "", payment, downPayment, tradeIn, priceRange, timing, wantedCar, zipCode: "" };
      const names = Object.keys(order).filter((name) => values[name] !== "") as (keyof typeof others)[];
      return expect(answers).toHaveText(names.map((name) => line(others[name], values[name] ?? skipped)));
    };
    await expectAnswers({});
    // Each one comes straight back, also when the ones after it were skipped
    for (const [step, title, answer] of [
      ["priceRange", contact.steps.priceRange.title, contact.priceRanges.from20000],
      ["carUse", words.carUseQuestion, words.carUse.work],
      ["payment", contact.steps.payment.title, contact.payments.dealerFinancing],
    ] as const) {
      await correct(others[step]);
      await expect(heading(page)).toHaveText(title);
      await button(page, answer).click();
      await atSend();
      await seeAnswers();
    }
    // Paying cash, the down payment is gone. Without cash, that question is new again
    await correct(others.payment);
    await button(page, contact.payments.cash).click();
    await expect(heading(page)).toHaveText(contact.title);
    await seeAnswers();
    const now = { priceRange: contact.priceRanges.from20000, carUse: words.carUse.work };
    await expectAnswers({ ...now, payment: contact.payments.cash, downPayment: "" });
    await correct(others.payment);
    await button(page, contact.payments.notSure).click();
    await expect(heading(page)).toHaveText(contact.steps.downPayment.title);
    await button(page, "$2,000").click();
    await atSend();
    // A ZIP code outside the area does not replace the one that works
    await seeAnswers();
    await correct(others.zipCode);
    await expect(heading(page)).toHaveText(words.zipCode.title);
    await page.getByLabel(words.zipCode.label).fill("99999");
    await button(page, words.zipCode.check).click();
    await expect(page.getByText(words.zipCode.outsideTitle)).toBeVisible();
    await button(page, words.questions.back).click();
    await atSend();
    await seeAnswers();
    await correct(others.wantedCar);
    await expect(heading(page)).toHaveText(contact.steps.details.title);
    await page.getByLabel(contact.wantedCar).fill("Honda Civic");
    await button(page, words.questions.next).click();
    await atSend();
    await seeAnswers();
    await expectAnswers({ ...now, payment: contact.payments.notSure, downPayment: "$2,000", wantedCar: "Honda Civic" });

    await page.getByRole("checkbox").check();
    await button(page, contact.send).click();
    const next = `${fill(sent.text, { contact: mobile })} ${sent.visit} ${sent.qualify.talk}`;
    await expect(page.getByText(next, { exact: true })).toBeVisible();
    expect(await savedLeads(ids[0])).toMatchObject([
      { name: "Test Shopper", mobile, email: null, request: "visit", visitDay: null, contactMethod: "text", callTime: null, carUse: "work", priceRange: "from20000", payment: "notSure", downPayment: 2000, wantedCar: "Honda Civic", zipCode },
    ]);
  });

  test(`a reload keeps the taps but nothing about who they are in ${language}`, async ({ page }) => {
    const { zipCode } = await twoDealers();
    const mobile = newMobile();
    const kept = () => page.evaluate(() => JSON.stringify({ ...sessionStorage }));
    await openRequest(page, language, zipCode);
    await button(page, contact.priceRanges.from15000).click();
    await expect(heading(page)).toHaveText(contact.steps.timing.title);
    await page.reload();
    await expect(heading(page)).toHaveText(contact.steps.timing.title);
    await button(page, words.questions.back).click();
    await expect(button(page, contact.priceRanges.from15000)).toHaveAttribute("aria-pressed", "true");
    await button(page, words.questions.next).click();
    await tapThrough(page, words, [
      ["timing", contact.timings.thisWeek],
      ["request", contact.requests.text],
    ]);
    const typed = { name: "Test Shopper", mobile, wantedCar: "Honda Civic" };
    const typeAll = async () => {
      for (const [field, value] of Object.entries(typed)) {
        await page.getByLabel(contact[field as keyof typeof typed]).fill(value);
      }
      await button(page, words.questions.next).click();
      await expect(heading(page)).toHaveText(contact.qualify.title);
    };
    await typeAll();
    expect(await kept()).toContain("from15000");
    for (const value of Object.values(typed)) expect(await kept()).not.toContain(value);

    // What they typed is gone, so it asks for that again, and nothing else
    await page.reload();
    await expect(heading(page)).toHaveText(contact.steps.details.title);
    await expect(page.getByLabel(contact.name)).toHaveValue("");
    await expect(page).toHaveURL(/step=details/);
    await typeAll();
    await page.getByRole("checkbox").check();
    await button(page, contact.send).click();
    await expect(heading(page)).toHaveText(sent.title);
    for (const value of ["from15000", zipCode, mobile]) expect(await kept()).not.toContain(value);
    await page.reload();
    await expect(heading(page)).toHaveText(words.landing.headline);

    // Damaged or half-right storage never breaks the page
    for (const damaged of ["{", "[]", '{"askIncome":true,"found":{"language":"en"}}']) {
      await page.evaluate((text) => sessionStorage.setItem("answers", text), damaged);
      await page.reload();
      await expect(heading(page)).toHaveText(words.landing.headline);
    }
    const odd = { askIncome: false, carUse: "work", zipCode: 5, details: { payment: "gold", tradeIn: "none" } };
    await page.evaluate((text) => sessionStorage.setItem("answers", text), JSON.stringify(odd));
    await page.goto(`/${language}?step=payment`);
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
    // They need not know the day yet, and it says so instead of "Skip"
    await expect(button(page, contact.skip)).toHaveCount(0);
    await expect(button(page, contact.noVisitDay)).toBeVisible();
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
    await button(page, contact.send).click();

    // Nobody has checked anything, and it says so.
    await expect(heading(page)).toHaveText(sent.title);
    const day = new Intl.DateTimeFormat(`${language}-US`, {
      timeZone: "UTC", weekday: "short", month: "short", day: "numeric",
    }).format(new Date(visitDays()[6]));
    const next = `${fill(sent.email, { contact: address })} ${fill(sent.visitDay, { day })} ${sent.qualify.talk}`;
    await expect(page.getByText(next, { exact: true })).toBeVisible();
    await expect(page.getByText(sent.qualify.notYet)).toBeVisible();
    await expectGoodScreen(page);
    expect(await savedLeads(ids[0])).toMatchObject([
      { email: address, mobile: null, timing: null, priceRange: null, downPayment: null, visitDay: visitDays()[6] },
    ]);
  });

  test(`outside the area there is no form in ${language}`, async ({ page }) => {
    const { zipCode } = await twoDealers();
    await openRequest(page, language, "9255");
    await expect(page.getByText(words.zipCode.problem)).toBeVisible();
    await expectGoodScreen(page);
    await page.getByLabel(words.zipCode.label).fill("99999");
    // The signal drops during the first try. The next one takes that message away.
    const lost = (route: Route) => route.fulfill({ contentType: "text/plain", body: "" });
    await page.route("**/*step=zipCode*", lost);
    await button(page, words.zipCode.check).click();
    await expect(page.getByText(contact.failed)).toBeVisible();
    await page.unroute("**/*step=zipCode*", lost);
    await button(page, words.zipCode.check).click();
    await expect(page.getByText(words.zipCode.outsideTitle)).toBeVisible();
    await expect(page.getByText(contact.failed)).toHaveCount(0);
    await expect(page.getByRole("checkbox")).toHaveCount(0);
    await expectGoodScreen(page);
    // Another ZIP code can be typed right there
    await expect(page.getByText(words.zipCode.another)).toBeVisible();
    await expect(button(page, words.zipCode.check)).toBeVisible();
    // The list is theirs all the same.
    await button(page, words.questions.back).click();
    await expect(heading(page)).toHaveText(list.title);
    // An address never opens the form by itself, here or in a new tab.
    await page.goto(`/${language}?step=details`);
    await expect(heading(page)).toHaveText(words.zipCode.title);
    const newTab = await page.context().newPage();
    await newTab.goto(`/${language}?step=details`);
    await expect(heading(newTab)).toHaveText(words.landing.headline);

    await page.getByLabel(words.zipCode.label).fill("99998");
    await button(page, words.zipCode.check).click();
    await expect(page.getByText(words.zipCode.outsideTitle)).toBeVisible();
    await page.getByLabel(words.zipCode.label).fill(zipCode);
    await expect(page.getByText(words.zipCode.outsideTitle)).toHaveCount(0);
    await button(page, words.zipCode.check).click();
    await expect(heading(page)).toHaveText(contact.steps.request.title);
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

test("without storage the questions still work, until a reload", async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(window, "sessionStorage", {
      get() {
        throw new DOMException("Blocked", "SecurityError");
      },
    });
  });
  const { landing } = wordsFor("en");
  await openList(page, "en");
  await expect(heading(page)).toHaveText(wordsFor("en").contact.steps.payment.title);
  await page.reload();
  await expect(heading(page)).toHaveText(landing.headline);
});

test.describe(() => {
  test.use({ contextOptions: { reducedMotion: "no-preference" } });

  test("the car drives away once the request is sent", async ({ page }) => {
    const { contact, sent } = wordsFor("en");
    const { zipCode } = await twoDealers();
    await openRequest(page, "en", zipCode);
    await tapThrough(page, wordsFor("en"), [
      ["priceRange", contact.skip],
      ["timing", contact.timings.thisWeek],
      ["request", contact.requests.text],
    ]);
    const mobile = newMobile();
    await page.getByLabel(contact.name).fill("Test Shopper");
    await page.getByLabel(contact.mobile).fill(mobile);
    await button(page, wordsFor("en").questions.next).click();
    await page.getByRole("checkbox").check();
    await button(page, contact.send).click();
    await expect(heading(page)).toHaveText(sent.title);
    // The body of the family car
    const car = page.locator('main svg path[d^="M10 84V50"]');
    await expect
      .poll(async () => (await car.boundingBox())!.x)
      .toBeGreaterThan(page.viewportSize()!.width);
  });
});
