import { Timestamp } from "firebase-admin/firestore";
import { dealers, leadsOf } from "@/database/collections";
import { LANGUAGES } from "@/language/language";
import { visitDayText } from "@/leads/askedFor";
import { visitDays } from "@/leads/californiaDay";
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
    // What the shopper reads in the other language, folded, in the salesperson's own.
    const meaning = page.getByText(words.offerMessage.price);
    await expect(meaning).toBeHidden();
    await page.getByText(fill(carPicks.messageMeaning, { language: words.languageNames[language] })).click();
    await expect(meaning).toBeVisible();
    await expectGoodLayout(page);

    // Nothing goes out before a person has checked every car.
    const send = page.getByRole("button", { name: carPicks.send.text });
    await send.click();
    await expect(page.getByText(carPicks.problems.unchecked)).toBeVisible();
    expect((await savedLeads(dealerId))[0].offers).toBeUndefined();

    // Swap the second car for one found by its stock number, and take out the third.
    const swapped = others.at(-1)!.car;
    await page.getByRole("button", { name: fill(carPicks.swapCar, { car: carName(picks[1].car) }) }).click();
    await expectGoodLayout(page);
    await page.getByLabel(carPicks.chooser.search).fill("no such car");
    await expect(page.getByText(carPicks.chooser.none)).toBeVisible();
    await page.getByLabel(carPicks.chooser.search).fill(words.bodyTypes.truck);
    await expect(page.getByRole("dialog").getByRole("listitem").first()).toContainText(words.bodyTypes.truck);
    await page.getByLabel(carPicks.chooser.search).fill(swapped.id);
    await page.getByRole("button", { name: carName(swapped) }).click();
    const count = page.getByRole("listitem").filter({ hasText: new RegExp(`^\\d+ ${carPicks.counts.picked}$`) });
    await expect(count).toHaveText(`3 ${carPicks.counts.picked}`);
    await page.getByRole("button", { name: fill(carPicks.removeCar, { car: carName(picks[2].car) }) }).click();
    await expect(count).toHaveText(`2 ${carPicks.counts.picked}`);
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

    // Opening the app is not sending, so the page asks, where they can see it.
    const question = page.getByRole("heading", { name: carPicks.question });
    await expect(question).toBeInViewport({ ratio: 1 });
    await expect(question).toBeFocused();
    await expect(page.getByRole("checkbox")).toHaveCount(0);
    const link = await page.getByRole("link", { name: carPicks.openAgain }).getAttribute("href");
    expect(link).toMatch(/^sms:\+19515550100\?&body=/);
    const message = decodeURIComponent(link!);
    expect(message).toContain(wordsFor(other).offerMessage.price);
    expect(message).toContain(`$26,999\n${listing}`);
    expect(message).toContain(carName(swapped));
    expect((await savedLeads(dealerId))[0].offers).toMatchObject([{
      cars: [{ id: picks[0].car.id, price: 26999 }, { id: swapped.id }], by: "text", sentBy: email,
      confirmed: null,
    }]);
    await expectGoodLayout(page);
    await page.getByRole("link", { name: words.leadPage.back }).click();
    const row = page.getByRole("row").filter({ hasText: "Test Shopper" });
    await expect(row).toContainText(words.dealerHome.unconfirmed);
    const waiting = words.dealerHome.waiting.replace("{time}", "");
    await expect(row).toContainText(waiting);
    await expectGoodLayout(page);

    // "No" brings the same cars back, with their prices and ticks.
    await page.getByRole("link", { name: "Test Shopper" }).click();
    await page.getByRole("button", { name: carPicks.no, exact: true }).click();
    await expect(names).toHaveText([carName(picks[0].car), carName(swapped)]);
    await expect(price).toHaveValue("$26,999");
    for (const box of await boxes.all()) await expect(box).toBeChecked();
    expect((await savedLeads(dealerId))[0].offers).toEqual([]);

    await send.click();
    await page.getByRole("button", { name: carPicks.yes }).click();
    const sent = page.getByRole("region", { name: carPicks.sentTitle, exact: true });
    await expect(sent).toContainText(email);
    await expect(sent).toContainText("$26,999");
    await expect(sent.getByRole("heading", { name: carPicks.sentTitle, exact: true })).toBeInViewport();
    await expectGoodLayout(page);

    // Still new, because nobody reached them, but not waiting for a first answer any more.
    const shopper = page.getByRole("region", { name: words.dealerHome.shopper, exact: true });
    await expect(shopper).toContainText(words.leadStatus.new);
    await expect(shopper).toContainText(words.dealerHome.awaitsReply);

    // More cars later: others first, and the first sending stays.
    await page.getByRole("button", { name: carPicks.sendMore }).click();
    await expect(page.getByText(wordsFor(other).offerMessage.again.several.split("{count} ")[1])).toHaveCount(1);
    await expect(names).toHaveCount(3);
    await expect(names.filter({ hasText: carName(picks[0].car) })).toHaveCount(0);
    await page.getByRole("button", { name: fill(carPicks.swapCar, { car: await names.first().innerText() }) }).click();
    await page.getByLabel(carPicks.chooser.search).fill(swapped.id);
    await expect(page.getByRole("button", { name: carName(swapped) })).toContainText(carPicks.alreadySent);
    await page.getByRole("button", { name: carPicks.chooser.close }).click();
    for (const box of await boxes.all()) await box.check();
    await expectGoodLayout(page);
    await send.click();
    await page.getByRole("button", { name: carPicks.yes }).click();
    await expect(sent).toHaveCount(2);
    await page.getByRole("link", { name: words.leadPage.back }).click();
    const total = fill(words.dealerHome.carsSent, { count: "5", day: "" });
    await expect(row).toContainText(total);
    await expect(row).not.toContainText(words.dealerHome.unconfirmed);
    await expect(row).toContainText(words.dealerHome.awaitsReply);
    await expect(row).not.toContainText(waiting);
    await expectGoodLayout(page);

    // Taking one back leaves the other.
    await page.getByRole("link", { name: "Test Shopper" }).click();
    await sent.last().getByRole("button", { name: carPicks.takeBack }).click();
    await expect(sent).toHaveCount(1);
    await expect(sent).toContainText("$26,999");
    expect((await savedLeads(dealerId))[0].offers).toHaveLength(1);
  });

  test(`the cars being checked are still there after a look at the list in ${language}`, async ({ page }) => {
    const { email, dealerId, leadId } = await makeDealer();
    await setStock(dealerId);
    await signIn(page, language, email);
    const open = page.getByRole("link", { name: "Test Shopper" });
    await open.click();
    // They gave no price range, and the page says so.
    await expect(page.getByText(carPicks.noPriceRange)).toBeVisible();
    const boxes = page.getByRole("checkbox");
    await expect(boxes).toHaveCount(3);
    const names = await page.getByRole("main").getByRole("listitem").getByRole("heading").allInnerTexts();
    await page.getByLabel(carPicks.totalPrice).first().fill("$12,345");
    await boxes.first().check();
    await boxes.last().check();
    await page.getByRole("link", { name: words.leadPage.back }).click();
    await open.click();
    await expect(page.getByLabel(carPicks.totalPrice).first()).toHaveValue("$12,345");
    await expect(boxes.first()).toBeChecked();
    await expect(boxes.nth(1)).not.toBeChecked();
    await expect(boxes.last()).toBeChecked();

    // A new price in the car list has to be checked again.
    await setStock(dealerId, MADE_UP_STOCK.map((car) =>
      carName(car) === names[0] ? { ...car, price: car.price - 100 } : car));
    await page.reload();
    await expect(boxes.first()).not.toBeChecked();
    await expect(boxes.last()).toBeChecked();

    // A colleague sends cars meanwhile: nothing is overwritten, and the page says why.
    const colleague = {
      id: "colleague", cars: [MADE_UP_STOCK[0]], by: "text" as const, sentAt: Timestamp.now(),
      sentBy: "colleague@example.com", confirmed: { by: "colleague@example.com", at: Timestamp.now() },
    };
    await leadsOf(dealers().doc(dealerId)).doc(leadId).update({ offers: [colleague] });
    for (const box of await boxes.all()) await box.check();
    await page.getByRole("button", { name: carPicks.send.text }).click();
    await expect(page.getByText(carPicks.problems.alreadySent)).toBeVisible();
    await expect(page.getByText("colleague@example.com")).toBeVisible();
    expect((await savedLeads(dealerId))[0].offers).toMatchObject([{ id: "colleague" }]);
    await expectGoodLayout(page);
  });

  test(`without signal, the problem shows right where they pressed in ${language}`, async ({ browser }) => {
    const { leadPage, leadStatus } = words;
    const { email, dealerId, leadId } = await makeDealer();
    await setStock(dealerId);
    const sending = {
      id: "one", cars: MADE_UP_STOCK.slice(0, 3), by: "text" as const, sentAt: Timestamp.now(),
      sentBy: email, confirmed: null,
    };
    await leadsOf(dealers().doc(dealerId)).doc(leadId).update({ offers: [sending] });
    // A page of its own, because the browser counts a missing connection as an error.
    const context = await browser.newContext(test.info().project.use);
    const page = await context.newPage();
    await signIn(page, language, email);
    await page.getByRole("link", { name: "Test Shopper" }).click();
    await expect(page.getByRole("heading", { name: carPicks.question })).toBeVisible();
    await context.setOffline(true);
    const alert = page.getByRole("main").getByRole("alert");
    for (const name of [
      leadPage.calledNoAnswer, leadStatus.reached, leadStatus.bad, leadPage.badReasons.duplicate, carPicks.yes,
    ]) {
      const button = page.getByRole("main").getByRole("button", { name, exact: true });
      await button.click();
      if (name === leadStatus.bad) continue;
      const problem = alert.filter({ hasText: name === carPicks.yes ? carPicks.problems.failed : leadPage.failed });
      await expect(problem.last()).toBeInViewport({ ratio: 1 });
      const [pressed, shown] = [(await button.boundingBox())!, (await problem.last().boundingBox())!];
      // Only its own group of buttons is between them.
      expect(shown.y - pressed.y, name).toBeLessThan(260);
      expect(shown.y, name).toBeGreaterThan(pressed.y);
    }
    // With the signal back, the same button works and the problem goes.
    await context.setOffline(false);
    await page.getByRole("button", { name: carPicks.yes }).click();
    await expect(page.getByRole("region", { name: carPicks.sentTitle, exact: true })).toBeVisible();
    await expect(alert.filter({ hasText: carPicks.problems.failed })).toHaveCount(1);
    await expectGoodLayout(page);
    await context.close();
  });

  test(`a salesperson sees every answer, calls, and records what happened in ${language}`, async ({ page }) => {
    const { leadPage, leadStatus, contact } = words;
    const { email, dealerId, leadId } = await makeDealer();
    await setStock(dealerId);
    const lead = leadsOf(dealers().doc(dealerId)).doc(leadId);
    const [visitDay] = visitDays();
    await lead.update({
      request: "visit", visitDay, tradeIn: "stillPaying", downPayment: 5000, payment: "ownBank",
      incomeRange: "from3000", incomeSource: "ownBusiness", incomeTime: "from2years",
    });
    await signIn(page, language, email);
    await page.getByRole("link", { name: "Test Shopper" }).click();
    const shopper = page.getByRole("region", { name: words.dealerHome.shopper, exact: true });
    for (const answer of [
      fill(leadPage.asked.visit, { day: visitDayText(visitDay, language) }), leadPage.asked.confirmTime,
      leadPage.tradeIns.stillPaying, fill(contact.orMore, { amount: "$5,000" }), leadPage.payments.ownBank,
      contact.incomeRanges.from3000, leadPage.incomeSources.ownBusiness, contact.incomeTimes.from2years,
      "92553", contact.timings.thisWeek,
    ]) {
      await expect(shopper).toContainText(answer);
    }
    // What they skipped leaves nothing behind.
    await expect(shopper).not.toContainText(leadPage.wantedCar);
    await expect(shopper).not.toContainText(leadPage.priceRange);
    // The message asks about the visit, in the shopper's language.
    const visit = fill(wordsFor("en").offerMessage.visit.coming, { day: visitDayText(visitDay, "en") });
    await expect(page.getByText(visit).first()).toBeVisible();

    await expect(page.getByRole("link", { name: fill(leadPage.callNumber, { mobile: "951-555-0100" }) }))
      .toHaveAttribute("href", "tel:9515550100");
    const tap = (name: string) => page.getByRole("main").getByRole("button", { name, exact: true }).click();
    const status = (name: string) => page.getByRole("button", { name, exact: true });
    const tries = (count: string) => page.getByText(leadPage.tries.split("{count}")[0] + count);
    await tap(leadPage.calledNoAnswer);
    await expect(tries("1")).toBeVisible();
    await tap(leadPage.calledNoAnswer);
    await expect(tries("2")).toBeVisible();
    await expect(status(leadStatus.new)).toHaveAttribute("aria-pressed", "true");
    await tap(leadPage.calledReached);
    await expect(status(leadStatus.reached)).toHaveAttribute("aria-pressed", "true");
    await expect(page.getByRole("status").filter({ hasText: email })).toContainText(leadPage.calledReached);
    await expectGoodLayout(page);

    // After a sale, nothing asks to call or offers cars, until someone wants to send more.
    const call = page.getByRole("link", { name: fill(leadPage.callNumber, { mobile: "951-555-0100" }) });
    await expect(call).toBeVisible();
    await expect(page.getByRole("checkbox")).toHaveCount(3);
    await tap(leadStatus.sold);
    await expect(status(leadStatus.sold)).toHaveAttribute("aria-pressed", "true");
    await expect(call).toHaveCount(0);
    await expect(page.getByRole("checkbox")).toHaveCount(0);
    await expectGoodLayout(page);
    await tap(carPicks.sendMore);
    await expect(page.getByRole("checkbox")).toHaveCount(3);
    await tap(leadPage.undo);
    await expect(status(leadStatus.reached)).toHaveAttribute("aria-pressed", "true");
    await expect(call).toBeVisible();

    await tap(leadStatus.bad);
    await expectGoodLayout(page);
    await tap(leadPage.badReasons.wrongNumber);
    await expect(page.getByText(fill(leadPage.badBecause, { reason: leadPage.badReasons.wrongNumber }))).toBeVisible();
    expect((await savedLeads(dealerId))[0]).toMatchObject({ status: "bad", badReason: "wrongNumber" });
    await expectGoodLayout(page);

    // Someone else changed it meanwhile.
    await lead.update({ status: "sold", badReason: null, history: [] });
    await tap(leadStatus.came_in);
    await expect(page.getByText(leadPage.changedMeanwhile)).toBeVisible();
    await expect(status(leadStatus.sold)).toHaveAttribute("aria-pressed", "true");
    expect((await savedLeads(dealerId))[0].status).toBe("sold");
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
    // It must not look like the good news beside it.
    const color = (text: string) =>
      cards.first().getByText(text, { exact: true }).evaluate((tag) => getComputedStyle(tag).backgroundColor);
    expect(await color(carPicks.price.above)).not.toBe(await color(carPicks.asked.model));
    await expect(cards.nth(1)).toContainText(carPicks.asked.similar);
    await expect(
      page.getByText(fill(carPicks.askedNotes.outsideRange, { car: "2022 Toyota Camry SE", price: "$24,900" })),
    ).toBeVisible();
    await expect(page.getByText(wordsFor("en").offerMessage.aboveRange)
      .or(page.getByText(wordsFor("es").offerMessage.aboveRange)).filter({ visible: true })).toHaveCount(1);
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
    expect((await savedLeads(dealerId))[0].offers).toBeUndefined();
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
