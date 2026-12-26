import { randomInt } from "node:crypto";
import type { Page } from "@playwright/test";
import { Timestamp } from "firebase-admin/firestore";
import { dealers, leadsOf, people } from "@/database/collections";
import { LANGUAGES } from "@/language/language";
import { visitDayText } from "@/leads/askedFor";
import { dayFormat, visitDays } from "@/leads/californiaDay";
import { fill, wordsFor } from "@/words/words";
import { makeAdmin, makeDealer, makePlainDealer } from "../madeUpPeople";
import { expect, test } from "./checks";
import { askForLink, expectGoodLayout, signIn } from "./dealerPages";
import { expectGoodScreen } from "./shopperPages";
import { signInLinks } from "./serverLog";

/** Outside the range that other tests pick theirs from. */
const newZipCodes = () => randomInt(90_100, 99_000);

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
    await first.update({ status: "reached", email: longEmail, wantedCar: "Honda CR-V", priceRange: "from15000" });
    // An older lead from the same person, that nobody has answered, with a visit coming up.
    const visitingAt = new Date(Date.now() - 50 * 60 * 60 * 1000);
    const visitingLead = await leadsOf(dealer).add({
      ...(await first.get()).data()!, status: "new", name: "Visiting Shopper", email: null,
      request: "visit", visitDay: visitDays()[1], createdAt: Timestamp.fromDate(visitingAt),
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
    // The list says that they are the same person.
    const asked = fill(words.leadPage.alsoAsked, { day: dayFormat(language).format(visitingAt) });
    await expect(lead).toContainText(asked);
    await expect(visiting).not.toContainText(words.dealerHome.dayPassed);
    await page.getByRole("link", { name: words.dealerHome.urgent }).click();
    await expect(page).toHaveURL(`/${language}/dealer?sort=urgent`);
    await expect(names).toHaveText(["Visiting Shopper", "Test Shopper"]);
    await page.getByRole("link", { name: `${words.leadStatus.bad} 0` }).click();
    await expect(page).toHaveURL(`/${language}/dealer?status=bad&sort=urgent`);
    await expect(page.getByText(words.dealerHome.none)).toBeVisible();

    // The way back from a lead leads to the same list, also after a look at the other lead.
    await visitingLead.update({ visitDay: "2026-01-05" });
    await page.getByRole("link", { name: `${words.leadStatus.new} 1` }).click();
    await expect(page).toHaveURL(`/${language}/dealer?status=new&sort=urgent`);
    await expect(visiting).toContainText(words.dealerHome.dayPassed);
    await expectGoodLayout(page);
    await names.first().click();
    await page.getByRole("link", { name: alsoAsked }).click();
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Test Shopper");
    await page.getByRole("link", { name: words.leadPage.back }).click();
    await expect(page).toHaveURL(`/${language}/dealer?status=new&sort=urgent`);
    await page.goto(`/${language}/dealer`);

    // Each of the two leads from one number leads to the other.
    await names.first().click();
    await page.getByRole("link", { name: alsoAsked }).click();
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Visiting Shopper");
    // With what the other one asked for, and where it stands.
    const other = page.getByRole("link", { name: alsoAsked }).locator("xpath=../..");
    for (const text of [words.leadStatus.reached, "Honda CR-V", words.contact.priceRanges.from15000]) {
      await expect(other).toContainText(text);
    }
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

    // The admin page is not for dealers. Someone signed in needs no sign-in page, or link.
    for (const path of ["admin", "dealer/sign-in", "dealer/sign-in/link?token=used"]) {
      await page.goto(`/${language}/${path}`);
      await expect(page).toHaveURL(`/${language}/dealer`);
    }

    await page.getByRole("button", { name: words.signIn.signOut }).click();
    await expect(page).toHaveURL(`/${language}/dealer/sign-in`);
    await page.goto(`/${language}/dealer`);
    await expect(page).toHaveURL(`/${language}/dealer/sign-in`);

    // The used link does not work again, and says so when it opens.
    await page.goto(link);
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

  test(`staff find the sign-in from any page, also from a wrong address, in ${language}`, async ({ page, browser }) => {
    const signInLink = page.getByRole("contentinfo").getByRole("link", { name: words.footer.signIn });
    for (const path of ["", "/about", "/dealerships"]) {
      await page.goto(`/${language}${path}`);
      await expect(signInLink).toHaveAttribute("href", `/${language}/dealer/sign-in`);
    }
    await signInLink.click();
    await expect(page).toHaveURL(`/${language}/dealer/sign-in`);

    // A page of its own, because the browser counts a missing page as an error.
    const visitor = await browser.newContext({ ...test.info().project.use, locale: `${language}-US` });
    const lost = await visitor.newPage();
    for (const path of ["/login", `/${language}/login`, `/${language}/no/such/page`]) {
      expect((await lost.goto(path))?.status()).toBe(404);
      await expect(lost.getByRole("heading", { level: 1 })).toHaveText(words.notFound.title);
      await expect(lost.locator("html")).toHaveAttribute("lang", language);
    }
    await expect(lost).toHaveTitle(words.notFound.title);
    await expectGoodScreen(lost);
    await expect(lost.getByRole("link", { name: words.notFound.start })).toHaveAttribute("href", `/${language}`);
    await lost.getByRole("link", { name: words.footer.signIn }).click();
    await expect(lost).toHaveURL(`/${language}/dealer/sign-in`);
    // An address that only misses its language finds its page.
    await lost.goto("/dealer/sign-in");
    await expect(lost).toHaveURL(`/${language}/dealer/sign-in`);
    await visitor.close();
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
        makePlainDealer(`Long list ${index}`, index ? [] : zipCodes(92501, 30), []),
      ),
    );
    try {
      await signIn(page, language, email);
      await expect(page).toHaveURL(`/${language}/admin`);
      const signOut = page.getByRole("button", { name: words.signIn.signOut });
      const last = page.getByRole("listitem").filter({ hasText: "92530" });
      // On a phone the bars are below the dealers, on a computer beside them.
      const showAll = page.getByText(new RegExp(`^${fill(words.admin.showAll, { count: "\\d+" })}$`))
        .filter({ visible: true });
      const bars = (await showAll.boundingBox())!;
      const lastDealer = (await page.getByRole("rowheader").last().boundingBox())!;
      const isPhone = page.viewportSize()!.width < 900;
      expect(isPhone ? bars.y > lastDealer.y : bars.x < lastDealer.x).toBe(true);
      await expect(last).toBeHidden();
      await signOut.scrollIntoViewIfNeeded();
      await expect(signOut).toBeInViewport({ ratio: 1 });
      // It says that there are more, and shows them.
      await showAll.click();
      await expect(last).toBeVisible();
      await expectGoodLayout(page);
      await signOut.evaluate((button) => button.scrollIntoView({ block: "center" }));
      await expect(signOut).toBeInViewport({ ratio: 1 });
    } finally {
      // Left behind, they would slow down every later test of this page
      await Promise.all(ids.map((id) => dealers().doc(id).delete()));
    }
  });

  test(`the admin adds and pauses a dealer in ${language}`, async ({ page, browser }) => {
    // Many screens, each checked at every width.
    test.slow();
    const { admin } = words;
    const { email: adminEmail } = await makeAdmin();
    const { email: takenEmail } = await makeDealer();
    // Nobody else in this run serves these.
    const [first, second] = zipCodes(newZipCodes(), 2);
    await signIn(page, language, adminEmail);
    await expect(page).toHaveURL(`/${language}/admin`);

    const addForm = page.getByRole("region", { name: admin.addTitle });
    const add = addForm.getByRole("button", { name: admin.add, exact: true });
    await add.click();
    for (const problem of ["name", "emails", "zipCodes", "languages"] as const) {
      await expect(addForm.getByText(admin.problems[problem])).toBeVisible();
    }
    await expectGoodLayout(page);

    // With mistakes left, what was typed stays, and it says which part is wrong.
    const name = `Dealer ${language} ${test.info().project.name} ${first}`;
    const email = `${name.replaceAll(" ", "-").toLowerCase()}@example.com`;
    await addForm.getByLabel(admin.name).fill(name);
    await addForm.getByLabel(admin.emails).fill(`${email} ${takenEmail}`);
    await addForm.getByLabel(admin.zipCodes).fill(`${first}, ${second} 9255`);
    await addForm.getByRole("checkbox", { name: words.languageNames.es }).check();
    await add.click();
    await expect(addForm.getByText(fill(admin.problems.zipCodesWrong, { wrong: "9255" }))).toBeVisible();
    await addForm.getByLabel(admin.zipCodes).fill(`${first}, ${second}`);
    await add.click();
    await expect(addForm.getByText(fill(admin.problems.emailsTaken, { wrong: takenEmail }))).toBeVisible();
    await expect(addForm.getByLabel(admin.name)).toHaveValue(name);
    await expect(addForm.getByLabel(admin.zipCodes)).toHaveValue(`${first}, ${second}`);
    await expect(addForm.getByRole("checkbox", { name: words.languageNames.es })).toBeChecked();

    await addForm.getByLabel(admin.emails).fill(email);
    await add.click();
    const news = addForm.getByText(admin.added);
    await expect(news).toBeFocused();
    await expect(news).toBeInViewport({ ratio: 1 });
    // Nothing is sent, so it says what to tell them.
    const address = `${new URL(page.url()).origin}/${language}/dealer/sign-in`;
    await expect(news).toContainText(fill(admin.tellThem, { address, emails: email }));
    await expect(addForm.getByLabel(admin.name)).toHaveValue("");
    await expect(addForm.getByRole("checkbox", { name: words.languageNames.es })).not.toBeChecked();
    await expectGoodLayout(page);

    // Pausing asks once more, because nobody else serves these ZIP codes.
    const card = page.getByRole("row").filter({ has: page.getByRole("rowheader", { name }) });
    const pause = page.getByRole("button", { name: `${admin.pause} ${name}` });
    const list = new Intl.ListFormat(`${language}-US`);
    const wouldEmpty = page.getByText(fill(admin.emptyZipCodes, { zipCodes: list.format([first, second]) }));
    await expect(card).toContainText(`${first}, ${second}`);
    await expect(card).toContainText(admin.active);
    await pause.click();
    await expect(wouldEmpty).toBeFocused();
    await expect(news).toHaveCount(0);
    await expectGoodLayout(page);
    await page.getByRole("button", { name: admin.dontPause }).click();
    await expect(wouldEmpty).toHaveCount(0);
    await expect(pause).toBeFocused();
    await expect(card).toContainText(admin.active);
    await pause.click();
    await page.getByRole("button", { name: admin.pauseAnyway }).click();
    await expect(card).toContainText(admin.paused);
    await expect(wouldEmpty).toHaveCount(0);
    // It says what that did, too.
    const leftEmpty = (...codes: string[]) => fill(admin.leftEmpty, { zipCodes: list.format(codes) });
    const pausedNews = page.getByText(`${fill(admin.nowPaused, { name })} ${leftEmpty(first, second)}`);
    await expect(pausedNews).toBeFocused();
    await expect(pausedNews).toBeInViewport({ ratio: 1 });
    const onlyPaused = page.locator("section").filter({ hasText: admin.onlyPaused }).filter({ visible: true });
    await expect(onlyPaused).toContainText(first);
    await expectGoodLayout(page);

    // The filter leads to the dealers it shows, without scrolling.
    await page.getByRole("link", { name: new RegExp(`^${admin.paused} \\d`) }).click();
    await expect(card).toHaveCount(1);
    await expect(page.getByText(fill(admin.showingOnly, { status: admin.paused }))).toBeInViewport();
    await expect(page.getByRole("rowheader").first()).toBeInViewport();
    await page.getByRole("link", { name: new RegExp(`^${admin.active} \\d`) }).click();
    await expect(card).toHaveCount(0);

    // The paused dealer can still sign in, and is told.
    const visitor = await browser.newContext(test.info().project.use);
    const dealerPage = await visitor.newPage();
    await signIn(dealerPage, language, email);
    await expect(dealerPage.getByText(words.dealerHome.paused)).toBeVisible();
    await expectGoodLayout(dealerPage);
    await visitor.close();

    // With another dealer there, resuming and pausing take one tap.
    const other = await makePlainDealer(`Other ${name}`, [first, second]);
    await page.goto(`/${language}/admin`);
    const own = card.filter({ hasNotText: `Other ${name}` });
    await page.getByRole("button", { name: `${admin.resume} ${name}`, exact: true }).click();
    await expect(own).toContainText(admin.active);
    await page.getByRole("button", { name: `${admin.pause} ${name}`, exact: true }).click();
    await expect(own).toContainText(admin.paused);
    await page.getByRole("button", { name: `${admin.resume} ${name}`, exact: true }).click();
    await expect(own).toContainText(admin.active);
    await dealers().doc(other).delete();

    // In a list of only the active ones the dealer goes away, but the message stays.
    await page.getByRole("link", { name: new RegExp(`^${admin.active} \\d`) }).click();
    await expect(page.getByText(fill(admin.showingOnly, { status: admin.active }))).toBeVisible();
    await page.getByRole("button", { name: `${admin.pause} ${name}`, exact: true }).click();
    await page.getByRole("button", { name: admin.pauseAnyway }).click();
    await expect(own).toHaveCount(0);
    await expect(pausedNews).toBeInViewport({ ratio: 1 });
    await page.goto(`/${language}/admin`);

    // A name that exists already is only a warning.
    await addForm.getByLabel(admin.name).fill(name);
    await addForm.getByLabel(admin.emails).fill(`twin-${email}`);
    await addForm.getByLabel(admin.zipCodes).fill(second);
    await addForm.getByRole("checkbox", { name: words.languageNames.en }).check();
    await add.click();
    await expect(addForm.getByRole("alert")).toHaveText(fill(admin.sameName, { name }));
    await addForm.getByRole("button", { name: admin.addAnyway }).click();
    await expect(news).toContainText(admin.added);
    await expect(card).toHaveCount(2);
  });

  test(`the admin edits a dealer in ${language}`, async ({ page, browser }) => {
    // Many screens, each checked at every width.
    test.slow();
    const { admin } = words;
    const { email: adminEmail } = await makeAdmin();
    const name = `Edited ${language} ${test.info().project.name}`;
    const { email, dealerId } = await makeDealer(name);
    const colleague = `colleague-${email}`;
    const [first, second, third] = zipCodes(newZipCodes(), 3);
    await dealers().doc(dealerId).update({ zipCodes: [first, second] });
    const visitor = await browser.newContext(test.info().project.use);
    const dealerPage = await visitor.newPage();
    await signIn(dealerPage, language, email);
    await expect(dealerPage).toHaveURL(`/${language}/dealer`);
    await signIn(page, language, adminEmail);

    // Someone else signs in now, in another ZIP code, and under a new name.
    const edit = page.getByRole("button", { name: `${admin.edit} ${name}`, exact: true });
    await edit.click();
    const editForm = page.getByRole("region", { name: fill(admin.editTitle, { name }) });
    await expect(editForm.getByRole("heading")).toBeFocused();
    await expect(editForm.getByLabel(admin.emails)).toHaveValue(email);
    await expectGoodLayout(page);
    await editForm.getByRole("button", { name: admin.cancel }).click();
    await expect(editForm).toHaveCount(0);
    await expect(edit).toBeFocused();
    await edit.click();
    const newName = `${name} renamed`;
    await editForm.getByLabel(admin.name).fill(newName);
    await editForm.getByLabel(admin.emails).fill(colleague);
    await editForm.getByLabel(admin.zipCodes).fill(`${second}, ${third}`);
    await editForm.getByRole("button", { name: admin.save }).click();
    // The dropped ZIP code would have nobody, so it asks once more.
    await expect(editForm.getByRole("alert")).toHaveText(fill(admin.emptyZipCodes, { zipCodes: first }));
    await expectGoodLayout(page);
    await editForm.getByRole("button", { name: admin.saveAnyway }).click();
    await expect(editForm).toHaveCount(0);
    const message = page.getByText(admin.saved);
    await expect(message).toBeFocused();
    const address = `${new URL(page.url()).origin}/${language}/dealer/sign-in`;
    await expect(message).toContainText(fill(admin.tellThem, { address, emails: colleague }));
    await expect(message).toContainText(fill(admin.leftEmpty, { zipCodes: first }));
    const renamed = page.getByRole("row").filter({ hasText: newName });
    await expect(renamed).toContainText(colleague);
    await expect(renamed).toContainText(`${second}, ${third}`);
    await expectGoodLayout(page);
    expect((await people().doc(email).get()).exists).toBe(false);

    // Whoever was signed in with the old email is out.
    await dealerPage.reload();
    await expect(dealerPage).toHaveURL(`/${language}/dealer/sign-in`);
    await visitor.close();

    // The message does not stay after something else was done.
    await expect(message).toBeVisible();
    await page.getByRole("button", { name: `${admin.edit} ${newName}` }).click();
    await expect(message).toHaveCount(0);
  });

  test(`the admin sees each dealer's leads as numbers only in ${language}`, async ({ page }) => {
    const { admin } = words;
    const { email: adminEmail } = await makeAdmin();
    const name = `Counted ${language} ${test.info().project.name}`;
    const { dealerId, leadId } = await makeDealer(name, "a.rather.long.name.of.a.salesperson");
    const leads = leadsOf(dealers().doc(dealerId));
    const lead = (await leads.doc(leadId).get()).data()!;
    const hoursAgo = (hours: number) => Timestamp.fromMillis(Date.now() - hours * 60 * 60 * 1000);
    const old = await leads.add({ ...lead, createdAt: hoursAgo(20 * 24 + 1) });
    await leads.add({ ...lead, status: "sold", createdAt: hoursAgo(40 * 24) });

    await signIn(page, language, adminEmail);
    const row = page.getByRole("row").filter({ hasText: name });
    await expect(row).toContainText(fill(admin.thisWeek, { count: "1" }));
    await expect(row).toContainText(fill(admin.waiting, { count: "2" }));
    const time = language === "es" ? "20 días" : "20 days";
    const longest = row.getByText(admin.longestWait.replace("{time}", ""));
    await expect(longest).toHaveText(fill(admin.longestWait, { time }));
    // More than a day stands out, and not only by its color.
    const weight = () => longest.evaluate((text) => Number(getComputedStyle(text).fontWeight));
    expect(await weight()).toBeGreaterThanOrEqual(700);
    // Of all dealers together, so other tests add to it.
    await expect(page.getByText(admin.leadsThisWeek).locator("xpath=following-sibling::dd")).toHaveText(/^[1-9]\d*$/);

    // The long email breaks between its parts, never inside one.
    const lines = await row.getByRole("rowheader").evaluate((cell) => {
      const texts = document.createTreeWalker(cell, NodeFilter.SHOW_TEXT);
      const found: number[] = [];
      while (texts.nextNode()) {
        const range = document.createRange();
        range.selectNodeContents(texts.currentNode);
        if (texts.currentNode.parentElement !== cell) found.push(range.getClientRects().length);
      }
      return found;
    });
    expect(lines.length).toBeGreaterThan(5);
    expect(new Set(lines)).toEqual(new Set([1]));

    // Nothing of the shoppers, not even in what the page holds for its scripts.
    const html = await page.content();
    expect(html).toContain(name);
    for (const detail of [lead.name, lead.mobile!, leadId]) expect(html).not.toContain(detail);
    await expectGoodLayout(page);

    // Once someone tried to call the oldest one, only the newer one waits, not long yet.
    const state = { status: "new" as const, badReason: null };
    await old.update({
      history: [{
        before: state, after: state, call: "noAnswer", undoes: null, by: adminEmail, at: Timestamp.now(),
      }],
    });
    await page.reload();
    await expect(row).toContainText(fill(admin.waiting, { count: "1" }));
    expect(await weight()).toBeLessThan(700);
  });
}
