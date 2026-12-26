import type { Page } from "@playwright/test";
import { Timestamp } from "firebase-admin/firestore";
import { dealers, leadsOf } from "@/database/collections";
import { LANGUAGES } from "@/language/language";
import { visitDayText } from "@/leads/askedFor";
import { visitDays } from "@/leads/californiaDay";
import { fill, wordsFor } from "@/words/words";
import { makeAdmin, makeDealer, makePlainDealer } from "../madeUpPeople";
import { expect, test } from "./checks";
import { askForLink, expectGoodLayout, signIn } from "./dealerPages";
import { signInLinks } from "./serverLog";

const zipCodes = (first: number, count: number) =>
  Array.from({ length: count }, (_, index) => String(first + index));

/** The words in the list that go on to a next line in the middle, not after a dot or an @. */
const brokenWords = (page: Page) =>
  page.evaluate(() => {
    const broken: string[] = [];
    const texts = document.createTreeWalker(document.querySelector("table")!, NodeFilter.SHOW_TEXT);
    while (texts.nextNode()) {
      for (const { 0: word, index } of texts.currentNode.textContent!.matchAll(/[\p{L}\d]+/gu)) {
        const range = document.createRange();
        range.setStart(texts.currentNode, index);
        range.setEnd(texts.currentNode, index + word.length);
        if (new Set([...range.getClientRects()].map(({ top }) => Math.round(top))).size > 1) broken.push(word);
      }
    }
    return broken;
  });

for (const language of LANGUAGES) {
  const words = wordsFor(language);
  const alsoAsked = new RegExp(`^${words.leadPage.alsoAsked.replace("{day}", "")}`);

  test(`a dealer signs in and out in ${language}`, async ({ page, context }) => {
    const { email, dealerId, leadId } = await makeDealer("Concesionario de Prueba");
    // As much as a real one could have, so the columns have to share the room.
    const dealer = dealers().doc(dealerId);
    await dealer.update({ zipCodes: ["92553", ...zipCodes(92501, 12)] });
    const longEmail = "a.very.long.name.indeed@dealer.example.com";
    const first = leadsOf(dealer).doc(leadId);
    await first.update({ status: "reached", email: longEmail });
    // An older lead from the same person, that nobody has answered, with a visit coming up.
    await leadsOf(dealer).add({
      ...(await first.get()).data()!, status: "new", name: "Visiting Shopper", email: null,
      request: "visit", visitDay: visitDays()[1],
      createdAt: Timestamp.fromMillis(Date.now() - 50 * 60 * 60 * 1000),
    });

    // Signed out, both private pages lead to the sign-in page.
    for (const path of ["admin", "dealer"]) {
      await page.goto(`/${language}/${path}`);
      await expect(page).toHaveURL(`/${language}/dealer/sign-in`);
    }
    await expect(page).toHaveTitle(words.signIn.title);
    await expectGoodLayout(page);

    await askForLink(page, language, email);
    await expectGoodLayout(page);

    // A mail filter opening the link first does not use it up.
    const [link] = await signInLinks(email);
    await page.goto(link);
    await page.goto(link);
    await expect(page.locator("html")).toHaveAttribute("lang", language);
    await expectGoodLayout(page);
    await page.getByRole("button", { name: words.signIn.confirm }).click();

    await expect(page).toHaveURL(`/${language}/dealer`);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Concesionario de Prueba");
    await expect(page.getByRole("link", { name: `${words.dealerHome.all} 2` })).toBeVisible();
    // The leads come before what the dealer already knows about itself.
    const firstLead = (await page.getByRole("link", { name: "Test Shopper" }).boundingBox())!;
    expect(firstLead.y).toBeLessThan((await page.getByText(words.admin.zipCodes).boundingBox())!.y);
    if (page.viewportSize()!.width >= 390) expect(firstLead.y).toBeLessThan(page.viewportSize()!.height);
    const lead = page.getByRole("row").filter({ hasText: "Test Shopper" });
    await expect(lead).toHaveCount(1);
    await expect(lead.getByRole("link", { name: "951-555-0100" })).toHaveAttribute("href", "tel:9515550100");
    await expectGoodLayout(page);

    await expect(page.getByText(words.dealerHome.perWeek)).toBeVisible({
      visible: page.viewportSize()!.width >= 900,
    });

    // On a laptop, no word is broken in two.
    const screen = page.viewportSize()!;
    if (screen.width >= 1024) {
      for (const width of [1024, 1280, 1366]) {
        await page.setViewportSize({ width, height: 768 });
        expect(await brokenWords(page), `${width} px wide`).toEqual([]);
      }
      await page.setViewportSize(screen);
    }

    // The most urgent first, also within one status.
    const names = page.getByRole("rowheader").getByRole("link");
    await expect(names).toHaveText(["Test Shopper", "Visiting Shopper"]);
    const visiting = page.getByRole("row").filter({ hasText: "Visiting Shopper" });
    await expect(visiting).toContainText(
      fill(words.leadPage.asked.visit, { day: visitDayText(visitDays()[1], language) }),
    );
    await expect(visiting).toContainText(
      fill(words.dealerHome.waiting, { time: language === "en" ? "2 days" : "2 días" }),
    );
    await page.getByRole("link", { name: words.dealerHome.urgent }).click();
    await expect(page).toHaveURL(`/${language}/dealer?sort=urgent`);
    await expect(names).toHaveText(["Visiting Shopper", "Test Shopper"]);
    await page.getByRole("link", { name: `${words.leadStatus.bad} 0` }).click();
    await expect(page).toHaveURL(`/${language}/dealer?status=bad&sort=urgent`);
    await expect(page.getByText(words.dealerHome.none)).toBeVisible();
    await page.goto(`/${language}/dealer`);

    // Each of the two leads from one number leads to the other.
    await names.first().click();
    await page.getByRole("link", { name: alsoAsked }).click();
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Visiting Shopper");
    await page.getByRole("link", { name: alsoAsked }).click();
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Test Shopper");
    await expectGoodLayout(page);
    await page.getByRole("link", { name: words.leadPage.back }).click();

    // A bar shows only its own leads, and says so when there are none.
    await page.getByRole("link", { name: `${words.leadStatus.sold} 0` }).click();
    await expect(page).toHaveURL(`/${language}/dealer?status=sold`);
    await expect(page.getByText(words.dealerHome.none)).toBeVisible();
    await expectGoodLayout(page);
    await page.getByRole("link", { name: `${words.leadStatus.reached} 1` }).click();
    await expect(lead).toHaveCount(1);
    const cookie = (await context.cookies()).find(({ name }) => name === "session");
    expect(cookie).toMatchObject({ httpOnly: true, secure: true, sameSite: "Lax" });

    // The admin page is not for dealers.
    await page.goto(`/${language}/admin`);
    await expect(page).toHaveURL(`/${language}/dealer`);

    await page.getByRole("button", { name: words.signIn.signOut }).click();
    await expect(page).toHaveURL(`/${language}/dealer/sign-in`);
    await page.goto(`/${language}/dealer`);
    await expect(page).toHaveURL(`/${language}/dealer/sign-in`);

    // The used link does not work again.
    await page.goto(link);
    await page.getByRole("button", { name: words.signIn.confirm }).click();
    await expect(page.getByText(words.signIn.expired)).toBeVisible();
    await expectGoodLayout(page);
  });

  test.describe(() => {
    test.use({ javaScriptEnabled: false });

    test(`signing in works before scripts load in ${language}`, async ({ page }) => {
      const { email } = await makeDealer();
      await signIn(page, language, email);
      await expect(page).toHaveURL(`/${language}/dealer`);
    });
  });

  test(`an unknown email gets the same answer and no link in ${language}`, async ({ page }) => {
    const project = test.info().project.name.replace(" ", "-");
    const email = `unknown-${language}-${project}@example.com`;
    await askForLink(page, language, email);
    expect(await signInLinks(email)).toEqual([]);
  });

  test(`a full graph beside a long list leaves "Sign out" within reach in ${language}`, async ({ page }) => {
    const { email } = await makeAdmin();
    const ids = await Promise.all(
      Array.from({ length: 25 }, (_, index) =>
        makePlainDealer(`Long list ${index}`, index ? [] : zipCodes(92501, 8), []),
      ),
    );
    try {
      await signIn(page, language, email);
      await expect(page).toHaveURL(`/${language}/admin`);
      const signOut = page.getByRole("button", { name: words.signIn.signOut });
      await signOut.scrollIntoViewIfNeeded();
      await expect(signOut).toBeInViewport({ ratio: 1 });
    } finally {
      // Left behind, they would slow down every later test of this page
      await Promise.all(ids.map((id) => dealers().doc(id).delete()));
    }
  });

  test(`the admin adds and pauses a dealer in ${language}`, async ({ page }) => {
    const { admin } = words;
    const { email: adminEmail } = await makeAdmin();
    const { email: takenEmail } = await makeDealer();
    await signIn(page, language, adminEmail);
    await expect(page).toHaveURL(`/${language}/admin`);

    const add = page.getByRole("button", { name: admin.add, exact: true });
    await add.click();
    const { emailTaken, ...emptyProblems } = admin.problems;
    for (const problem of Object.values(emptyProblems)) {
      await expect(page.getByText(problem)).toBeVisible();
    }
    await expectGoodLayout(page);

    // With one mistake left, what was typed stays.
    const name = `Dealer ${language} ${test.info().project.name}`;
    const email = `${name.replaceAll(" ", "-").toLowerCase()}@example.com`;
    await page.getByLabel(admin.name).fill(name);
    await page.getByLabel(admin.email).fill(takenEmail);
    await page.getByLabel(admin.zipCodes).fill("92553 92557");
    await page.getByRole("checkbox", { name: words.languageNames.es }).check();
    await add.click();
    await expect(page.getByText(emailTaken)).toBeVisible();
    await expect(page.getByLabel(admin.name)).toHaveValue(name);
    await expect(page.getByLabel(admin.zipCodes)).toHaveValue("92553 92557");
    await expect(page.getByRole("checkbox", { name: words.languageNames.es })).toBeChecked();

    await page.getByLabel(admin.email).fill(email);
    await add.click();
    await expect(page.getByRole("status")).toHaveText(admin.added);
    await expect(page.getByLabel(admin.name)).toHaveValue("");
    await expect(page.getByRole("checkbox", { name: words.languageNames.es })).not.toBeChecked();

    const card = page.getByRole("row").filter({ hasText: name });
    await expect(card).toContainText("92553, 92557");
    await expect(card).toContainText(admin.active);
    await page.getByRole("button", { name: `${admin.pause} ${name}` }).click();
    await expect(card).toContainText(admin.paused);
    await expectGoodLayout(page);

    await page.getByRole("link", { name: new RegExp(`^${admin.paused} \\d`) }).click();
    await expect(card).toHaveCount(1);
    await page.getByRole("link", { name: new RegExp(`^${admin.active} \\d`) }).click();
    await expect(card).toHaveCount(0);

    // The paused dealer can still sign in, and is told.
    await page.getByRole("button", { name: words.signIn.signOut }).click();
    await expect(page).toHaveURL(`/${language}/dealer/sign-in`);
    await signIn(page, language, email);
    await expect(page.getByText(words.dealerHome.paused)).toBeVisible();
    await expectGoodLayout(page);
  });
}
