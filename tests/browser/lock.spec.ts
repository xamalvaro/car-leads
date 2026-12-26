import { wordsFor } from "@/words/words";
import { expect, test } from "./checks";
import { LOCKED_SITE, SITE_PASSWORD } from "./serverLog";

const PATHS = ["/", "/en", "/es/about", "/en/dealer/sign-in", "/en/admin"];

test("before it opens, the site shows nothing without the password", async ({ playwright }) => {
  const wrong = [undefined, { username: "x", password: "wrong" }, { username: SITE_PASSWORD, password: "" }];
  for (const httpCredentials of wrong) {
    const visitor = await playwright.request.newContext({ httpCredentials });
    for (const path of PATHS) {
      const answer = await visitor.get(LOCKED_SITE + path, { maxRedirects: 0 });
      expect(answer.status(), path).toBe(401);
      expect(await answer.text()).toBe("This site is not open yet.");
    }
    // Sending a form, or asking for something the page would.
    expect((await visitor.post(`${LOCKED_SITE}/en`, { data: "[]" })).status()).toBe(401);
    expect((await visitor.get(`${LOCKED_SITE}/_next/static/any.js`)).status()).toBe(401);
    await visitor.dispose();
  }
});

test.describe(() => {
  test.use({ httpCredentials: { username: "anyone", password: SITE_PASSWORD } });

  test("with the password, it works, and the host keeps no copy", async ({ page }) => {
    const words = wordsFor("en");
    const answer = await page.goto(`${LOCKED_SITE}/en`);
    expect(answer?.headers()).toMatchObject({
      "cache-control": "private, no-store",
      "x-robots-tag": "noindex",
    });
    await page.getByRole("button", { name: words.carUse.family }).click();
    await page.getByLabel(words.zipCode.label).fill("99999");
    // The answer comes from the server, so this also goes past the lock.
    await page.getByRole("button", { name: words.zipCode.check }).click();
    await expect(page.getByText(words.zipCode.outsideTitle)).toBeVisible();
  });
});

test("once it is open, nobody needs a password", async ({ request }) => {
  const answer = await request.get("/en");
  expect(answer.status()).toBe(200);
  expect(answer.headers()["x-robots-tag"]).toBeUndefined();
});
