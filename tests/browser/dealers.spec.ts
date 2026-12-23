import AxeBuilder from "@axe-core/playwright";
import type { Page } from "@playwright/test";
import { Pool } from "pg";
import { LANGUAGES, type Language } from "@/language/language";
import { wordsFor } from "@/words/words";
import { ownerAddress, PORTS } from "../../database/addresses.mts";
import { makeAdmin, makeDealer } from "../madeUpPeople";
import { expect, layoutProblems, test } from "./checks";
import { signInLinks } from "./serverLog";

const owner = new Pool({ connectionString: ownerAddress(PORTS.browserTests) });
test.afterAll(() => owner.end());

/** Nothing cut off, also with text at double size, and no accessibility problems. */
async function expectGoodLayout(page: Page) {
  // Moving between pages leaves no title for a moment.
  await expect(page).toHaveTitle(/./);
  expect(await layoutProblems(page)).toEqual([]);
  for (const daylight of ["day", "night"]) {
    await page.evaluate((now) => (document.documentElement.dataset.daylight = now), daylight);
    expect((await new AxeBuilder({ page }).analyze()).violations, daylight).toEqual([]);
  }
  // Between the phone and computer layouts, and on a large screen.
  const screen = page.viewportSize()!;
  for (const width of [768, 900, 1100, 1920]) {
    await page.setViewportSize({ width, height: screen.height });
    expect(await layoutProblems(page), `${width} px wide`).toEqual([]);
  }
  await page.setViewportSize(screen);
  const largeText = await page.addStyleTag({ content: "html { font-size: 200% }" });
  expect(await layoutProblems(page)).toEqual([]);
  await largeText.evaluate((style) => style.parentNode?.removeChild(style));
}

async function askForLink(page: Page, language: Language, email: string) {
  const { signIn } = wordsFor(language);
  await page.goto(`/${language}/dealer/sign-in`);
  await page.getByLabel(signIn.email).fill(email);
  await page.keyboard.press("Enter");
  await expect(page.getByRole("status")).toContainText(signIn.sentTitle);
}

async function signIn(page: Page, language: Language, email: string) {
  await askForLink(page, language, email);
  const [link] = await signInLinks(email);
  await page.goto(link);
  await page.getByRole("button", { name: wordsFor(language).signIn.confirm }).click();
  return link;
}

for (const language of LANGUAGES) {
  const words = wordsFor(language);

  test(`a dealer signs in and out in ${language}`, async ({ page, context }) => {
    const { email } = await makeDealer(owner, "Concesionario de Prueba");
    // As much as a real one could have, so the columns have to share the room.
    await owner.query(
      `insert into app.dealer_zip_codes
       select dealer_id, zip from app.users, generate_series(92501, 92512) zip where email = $1`,
      [email],
    );
    await owner.query(
      `update app.leads set status = 'reached', email = 'a.very.long.name.indeed@dealer.example.com'
       where dealer_id = (select dealer_id from app.users where email = $1)`,
      [email],
    );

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
    await expect(page.getByRole("link", { name: `${words.dealerHome.all} 1` })).toBeVisible();
    const lead = page.getByRole("row").filter({ hasText: "Test Shopper" });
    await expect(lead).toHaveCount(1);
    await expect(lead.getByRole("link").first()).toHaveAttribute("href", "tel:9515550100");
    await expectGoodLayout(page);

    await expect(page.getByText(words.dealerHome.perWeek)).toBeVisible({
      visible: page.viewportSize()!.width >= 900,
    });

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
      const { email } = await makeDealer(owner);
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
    const { email } = await makeAdmin(owner);
    const { rows } = await owner.query<{ id: string }>(
      "insert into app.dealers (name) select 'Long list ' || generate_series(1, 25) returning id",
    );
    const ids = rows.map(({ id }) => id);
    try {
      await owner.query(
        "insert into app.dealer_zip_codes select $1, generate_series(92501, 92508)::text",
        [ids[0]],
      );
      await signIn(page, language, email);
      await expect(page).toHaveURL(`/${language}/admin`);
      const signOut = page.getByRole("button", { name: words.signIn.signOut });
      await signOut.scrollIntoViewIfNeeded();
      await expect(signOut).toBeInViewport({ ratio: 1 });
    } finally {
      // Left behind, they would slow down every later test of this page
      await owner.query("delete from app.dealer_zip_codes where dealer_id = $1", [ids[0]]);
      await owner.query("delete from app.dealers where id = any($1)", [ids]);
    }
  });

  test(`the admin adds and pauses a dealer in ${language}`, async ({ page }) => {
    const { admin } = words;
    const { email: adminEmail } = await makeAdmin(owner);
    const { email: takenEmail } = await makeDealer(owner);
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
