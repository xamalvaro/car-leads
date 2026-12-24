import { beforeAll, beforeEach, describe, expect, it } from "vitest";
import { dealers, leadsOf, stockOf } from "@/database/collections";
import { listLeads, openLead, saveOffer, takeBackOffer } from "@/leads/leads";
import { ownStock } from "@/stock/stock";
import { MADE_UP_STOCK } from "../../database/madeUpStock.mts";
import { makeAdmin, makeDealer, savedLeads, setStock } from "../madeUpPeople";
import { signInAs } from "./people";

const [first, second, third, fourth] = MADE_UP_STOCK;
const REFUSED = "Only for";

async function dealerWithStock() {
  const dealer = await makeDealer();
  await setStock(dealer.dealerId);
  return { ...dealer, session: await signInAs(dealer.email) };
}

let dealer: Awaited<ReturnType<typeof dealerWithStock>>;
let other: typeof dealer;
// Signing in is slow while other tests do it too, so these two do it once.
beforeAll(async () => {
  dealer = await dealerWithStock();
  other = await dealerWithStock();
});

beforeEach(async () => {
  for (const { dealerId, leadId } of [dealer, other]) {
    await setStock(dealerId);
    await leadsOf(dealers().doc(dealerId)).doc(leadId).update({ offer: null });
  }
});

const offerOf = async (dealerId: string) => (await savedLeads(dealerId))[0].offer;

describe("an offer", () => {
  it("keeps the cars as they are in stock, with the price the salesperson confirmed", async () => {
    const checked = [{ id: second.id, price: 11500 }, { id: first.id, price: first.price }];
    expect(await saveOffer(dealer.session, dealer.leadId, checked)).toBe("saved");
    // Selling a car later does not change what was sent.
    await setStock(dealer.dealerId, [third]);

    const lead = await openLead(dealer.session, dealer.leadId);
    expect(lead?.offer).toMatchObject({
      cars: [{ ...second, price: 11500 }, first], by: "text", sentBy: dealer.email,
    });
    expect(Date.now() - lead!.offer!.sentAt.getTime()).toBeLessThan(60_000);
    expect((await listLeads(dealer.session))[0].carsSent).toBe(2);
  });

  it("is refused when a car has left the stock, and saves nothing", async () => {
    await setStock(dealer.dealerId, [first]);
    const checked = [first, second].map(({ id, price }) => ({ id, price }));
    expect(await saveOffer(dealer.session, dealer.leadId, checked)).toBe("carGone");
    expect(await offerOf(dealer.dealerId)).toBeNull();
  });

  it("goes out once when two salespeople send at the same moment", async () => {
    const results = await Promise.all(
      [first, second].map(({ id, price }) => saveOffer(dealer.session, dealer.leadId, [{ id, price }])),
    );
    expect(results.sort()).toEqual(["alreadySent", "saved"]);
    expect((await offerOf(dealer.dealerId))?.cars).toHaveLength(1);
  });

  it("can be taken back, and then sent again", async () => {
    await saveOffer(dealer.session, dealer.leadId, [first]);
    await takeBackOffer(dealer.session, dealer.leadId);
    expect(await offerOf(dealer.dealerId)).toBeNull();
    expect(await saveOffer(dealer.session, dealer.leadId, [second])).toBe("saved");
  });

  it.each([
    ["no cars", []],
    ["four cars", [first, second, third, fourth]],
    ["the same car twice", [first, first]],
    ["a price that is not whole dollars", [{ id: first.id, price: 0.5 }]],
  ])("is refused with %s", async (_, checked) => {
    await expect(saveOffer(dealer.session, dealer.leadId, checked)).rejects.toThrow("Not from the page");
    expect(await offerOf(dealer.dealerId)).toBeNull();
  });
});

describe("another dealer's lead and stock", () => {
  it("cannot be opened, sent to or changed", async () => {
    await saveOffer(other.session, other.leadId, [first]);
    expect(await openLead(dealer.session, other.leadId)).toBeNull();
    await expect(saveOffer(dealer.session, other.leadId, [first])).rejects.toThrow("no such lead");
    await expect(takeBackOffer(dealer.session, other.leadId)).rejects.toThrow();
    expect(await offerOf(other.dealerId)).not.toBeNull();
  });

  it("cannot be reached with a made-up address", async () => {
    const path = `../../${other.dealerId}/leads/${other.leadId}`;
    for (const typed of [path, "", "..", "a/b", "__x__"]) {
      expect(await openLead(dealer.session, typed)).toBeNull();
      await expect(saveOffer(dealer.session, typed, [first])).rejects.toThrow();
      await expect(takeBackOffer(dealer.session, typed)).rejects.toThrow();
    }
  });

  it("is not where a dealer's own cars come from", async () => {
    await setStock(other.dealerId, [first]);
    await setStock(dealer.dealerId, [second]);
    expect((await ownStock(dealer.session))?.cars).toEqual([second]);
    // A car of the other dealer is not one of ours.
    expect(await saveOffer(dealer.session, dealer.leadId, [first])).toBe("carGone");
  });
});

it("nobody without a dealer's session opens a lead, sees stock or sends cars", async () => {
  const admin = await signInAs((await makeAdmin()).email);
  for (const session of ["", "made-up", admin]) {
    await expect(openLead(session, dealer.leadId)).rejects.toThrow(REFUSED);
    await expect(ownStock(session)).rejects.toThrow(REFUSED);
    await expect(saveOffer(session, dealer.leadId, [first])).rejects.toThrow(REFUSED);
    await expect(takeBackOffer(session, dealer.leadId)).rejects.toThrow(REFUSED);
  }
  expect(await offerOf(dealer.dealerId)).toBeNull();
});

it("a dealer without a list of cars has no stock", async () => {
  await stockOf(dealers().doc(dealer.dealerId)).delete();
  expect(await ownStock(dealer.session)).toBeNull();
});
