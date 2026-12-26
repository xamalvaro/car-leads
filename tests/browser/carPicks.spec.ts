import { dealers, leadsOf } from "@/database/collections";
import { LANGUAGES } from "@/language/language";
import { carName } from "@/stock/car";
import { pickCars } from "@/stock/pickCars";
import { fill, wordsFor } from "@/words/words";
import { MADE_UP_STOCK } from "../../database/madeUpStock.mts";
import { makeDealer, savedLeads, setStock } from "../madeUpPeople";
import { expect, test } from "./checks";
import { expectGoodLayout, signIn } from "./dealerPages";

const wish = { carUse: "family", priceRange: "from20000", wantedCar: "CR-V" } as const;
const { picks, others } = pickCars(MADE_UP_STOCK, wish);

for (const language of LANGUAGES) {
  const words = wordsFor(language);
  const { carPicks } = words;
  const other = language === "en" ? "es" : "en";

  test(`a salesperson checks, swaps and sends the bot's cars in ${language}`, async ({ page }) => {
    const { email, dealerId, leadId } = await makeDealer();
    const listing = "https://dealer.example/cars/first";
    await setStock(dealerId, MADE_UP_STOCK.map((car) => (car.id === picks[0].car.id ? { ...car, listing } : car)));
    // The shopper reads the other language than the salesperson.
    await leadsOf(dealers().doc(dealerId)).doc(leadId).update({ ...wish, language: other });
    await signIn(page, language, email);
    await page.getByRole("link", { name: "Test Shopper" }).click();

    const names = page.getByRole("main").getByRole("listitem").getByRole("heading");
    await expect(names).toHaveText(picks.map(({ car }) => carName(car)));
    await expect(page.getByText(carPicks.asked.model, { exact: true })).toHaveCount(1);
    await expect(
      page.getByRole("link", { name: fill(carPicks.listingOf, { car: carName(picks[0].car) }) }),
    ).toHaveAttribute("href", listing);
    await expect(page.getByRole("main").getByText(carPicks.listing)).toHaveCount(1);
    await expectGoodLayout(page);

    // Nothing goes out before a person has checked every car.
    const send = page.getByRole("button", { name: carPicks.send.text });
    await send.click();
    await expect(page.getByText(carPicks.problems.unchecked)).toBeVisible();
    expect((await savedLeads(dealerId))[0].offer).toBeNull();

    // Swap the second car for one found by its stock number, and take out the third.
    const swapped = others.at(-1)!.car;
    await page.getByRole("button", { name: fill(carPicks.swapCar, { car: carName(picks[1].car) }) }).click();
    await expectGoodLayout(page);
    await page.getByLabel(carPicks.chooser.search).fill("no such car");
    await expect(page.getByText(carPicks.chooser.none)).toBeVisible();
    await page.getByLabel(carPicks.chooser.search).fill(swapped.id);
    await page.getByRole("button", { name: carName(swapped) }).click();
    await page.getByRole("button", { name: fill(carPicks.removeCar, { car: carName(picks[2].car) }) }).click();
    await expect(names).toHaveText([carName(picks[0].car), carName(swapped)]);
    await expect(page.getByRole("button", { name: carPicks.add })).toBeFocused();

    // A new price has to be checked again.
    const boxes = page.getByRole("checkbox");
    await boxes.first().check();
    const price = page.getByLabel(carPicks.totalPrice).first();
    await price.fill("a lot");
    await expect(boxes.first()).not.toBeChecked();
    await send.click();
    await expect(page.getByText(carPicks.problems.price)).toBeVisible();
    await expectGoodLayout(page);
    await price.fill("26,999");
    for (const box of await boxes.all()) await box.check();
    await send.click();

    await expect(page.getByText(carPicks.sentTitle)).toBeVisible();
    const link = await page.getByRole("link", { name: carPicks.openAgain }).getAttribute("href");
    expect(link).toMatch(/^sms:\+19515550100\?&body=/);
    const message = decodeURIComponent(link!);
    expect(message).toContain(wordsFor(other).offerMessage.price);
    expect(message).toContain(`$26,999\n${listing}`);
    expect(message).toContain(carName(swapped));
    expect((await savedLeads(dealerId))[0].offer).toMatchObject({
      cars: [{ id: picks[0].car.id, price: 26999 }, { id: swapped.id }], by: "text", sentBy: email,
    });
    await expectGoodLayout(page);

    await page.getByRole("link", { name: words.leadPage.back }).click();
    await expect(page.getByText(fill(words.dealerHome.carsSent, { count: "2" }))).toBeVisible();
    await expectGoodLayout(page);
    await page.getByRole("link", { name: "Test Shopper" }).click();
    await page.getByRole("button", { name: carPicks.takeBack }).click();
    await expect(names).toHaveCount(3);
    expect((await savedLeads(dealerId))[0].offer).toBeNull();
  });

  test(`puts the car they typed first, and says it costs more in ${language}`, async ({ page }) => {
    const { email, dealerId, leadId } = await makeDealer();
    await setStock(dealerId, MADE_UP_STOCK);
    // Our made-up Camry costs $24,900: a little above the range.
    await leadsOf(dealers().doc(dealerId)).doc(leadId)
      .update({ carUse: "family", priceRange: "from15000", wantedCar: "toyota camery" });
    await signIn(page, language, email);
    await page.getByRole("link", { name: "Test Shopper" }).click();
    const cards = page.getByRole("main").getByRole("listitem").filter({ has: page.getByRole("heading") });
    await expect(cards.first()).toContainText(carPicks.asked.model);
    await expect(cards.first()).toContainText(carPicks.price.above);
    await expect(cards.nth(1)).toContainText(carPicks.asked.similar);
    await expect(
      page.getByText(fill(carPicks.askedNotes.outsideRange, { car: "2022 Toyota Camry SE", price: "$24,900" })),
    ).toBeVisible();
    await expect(page.getByText(wordsFor("en").offerMessage.outsideRange)
      .or(page.getByText(wordsFor("es").offerMessage.outsideRange))).toHaveCount(1);
    await expectGoodLayout(page);
  });

  test(`says so when fewer cars fit, none do, or one was just sold in ${language}`, async ({ page }) => {
    const { email, dealerId, leadId } = await makeDealer();
    const lead = leadsOf(dealers().doc(dealerId)).doc(leadId);
    await lead.update({ carUse: "family", priceRange: "from15000" });
    await signIn(page, language, email);
    await expect(page).toHaveURL(`/${language}/dealer`);
    await page.goto(`/${language}/dealer/leads/${leadId}`);
    await expect(page.getByText(carPicks.noStock)).toBeVisible();
    await expectGoodLayout(page);

    const fits = picks[0].car;
    await setStock(dealerId, [{ ...fits, price: 17000 }, others.at(-1)!.car]);
    await page.reload();
    await expect(page.getByText(carPicks.fewFit)).toBeVisible();
    await expect(page.getByRole("checkbox")).toHaveCount(1);
    await expectGoodLayout(page);

    // Sold while the page was open.
    await setStock(dealerId, [others.at(-1)!.car]);
    await page.getByRole("checkbox").check();
    await page.getByRole("button", { name: carPicks.send.text }).click();
    await expect(page.getByText(carPicks.problems.carGone)).toBeVisible();
    await expect(page.getByText(carPicks.noneFit)).toBeVisible();
    await expect(page.getByRole("checkbox")).toHaveCount(0);
    expect((await savedLeads(dealerId))[0].offer).toBeNull();
    await expectGoodLayout(page);
  });
}

test("a dealer cannot open another dealer's lead", async ({ page }) => {
  const [mine, theirs] = await Promise.all([makeDealer(), makeDealer()]);
  await page.goto(`/en/dealer/leads/${theirs.leadId}`);
  await expect(page).toHaveURL("/en/dealer/sign-in");
  await signIn(page, "en", mine.email);
  await expect(page).toHaveURL("/en/dealer");
  const answer = await page.request.get(`/en/dealer/leads/${theirs.leadId}`);
  expect(answer.status()).toBe(404);
  expect(await answer.text()).not.toContain("Test Shopper");
});
