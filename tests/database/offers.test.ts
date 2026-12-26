import { FieldValue, Timestamp } from "firebase-admin/firestore";
import { beforeAll, beforeEach, describe, expect, it } from "vitest";
import { dealers, leadsOf, stockOf } from "@/database/collections";
import { confirmOffer, listLeads, openLead, saveOffer, takeBackOffer } from "@/leads/leads";
import { changeLead } from "@/leads/progress";
import { standing } from "@/leads/status";
import { ownStock } from "@/stock/stock";
import { MADE_UP_STOCK } from "../../database/madeUpStock.mts";
import { makeDealer, savedLeads, setStock } from "../madeUpPeople";
import { signInAs } from "./people";

const [first, second, third, fourth] = MADE_UP_STOCK;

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
    await leadsOf(dealers().doc(dealerId)).doc(leadId).update({
      status: "new", offer: null, badReason: FieldValue.delete(), offers: FieldValue.delete(),
      history: FieldValue.delete(), contactMethod: "call", email: null,
    });
  }
});

const savedLead = async (dealerId: string) => (await savedLeads(dealerId))[0];
const offersOf = async (dealerId: string) => (await savedLead(dealerId)).offers ?? [];

type Checked = Parameters<typeof saveOffer>[2];

/** Sends cars and says so. Gives the ID of the sending. */
async function send(checked: Checked, { session, leadId, dealerId } = dealer) {
  const after = (await openLead(session, leadId))!.offers.at(-1)?.id ?? null;
  expect(await saveOffer(session, leadId, checked, after)).toBe("saved");
  const { id } = (await offersOf(dealerId)).at(-1)!;
  expect(await confirmOffer(session, leadId, id)).toBe("saved");
  return id;
}

describe("an offer", () => {
  it("keeps the cars as they are in stock, with the price the salesperson confirmed", async () => {
    const checked = [{ id: second.id, price: 11500 }, { id: first.id, price: first.price }];
    expect(await saveOffer(dealer.session, dealer.leadId, checked, null)).toBe("saved");
    // Selling a car later does not change what was sent.
    await setStock(dealer.dealerId, [third]);

    const lead = await openLead(dealer.session, dealer.leadId);
    expect(lead?.offers).toMatchObject([
      { cars: [{ ...second, price: 11500 }, first], by: "text", sentBy: dealer.email },
    ]);
    expect(Date.now() - lead!.offers[0].sentAt.getTime()).toBeLessThan(60_000);
  });

  it("only counts as sent once someone says so, and that is saved with who and when", async () => {
    await saveOffer(dealer.session, dealer.leadId, [first], null);
    expect((await listLeads(dealer.session))[0]).toMatchObject({
      carsSent: 0, lastSentAt: null, unconfirmed: true, waiting: true,
    });
    const [{ id }] = (await openLead(dealer.session, dealer.leadId))!.offers;
    // Nothing else goes out before the question is answered.
    expect(await saveOffer(dealer.session, dealer.leadId, [second], id)).toBe("alreadySent");

    expect(await confirmOffer(dealer.session, dealer.leadId, id)).toBe("saved");
    expect((await offersOf(dealer.dealerId))[0].confirmed).toMatchObject({ by: dealer.email });
    expect((await listLeads(dealer.session))[0]).toMatchObject({
      status: "new", carsSent: 1, lastSentAt: expect.any(Date), unconfirmed: false, waiting: false,
    });
    expect(await openLead(dealer.session, dealer.leadId)).toMatchObject({ status: "new", waiting: false });
    // A colleague's old page still asks. Their "No" does not erase the answer.
    expect(await takeBackOffer(dealer.session, dealer.leadId, id, false)).toBe("changedMeanwhile");
    expect(await offersOf(dealer.dealerId)).toHaveLength(1);
  });

  it("joins the ones before it, and taking one back leaves the rest", async () => {
    // Saved before there could be more than one, and before anyone was asked.
    const old = { cars: [third], by: "text", sentAt: Timestamp.fromMillis(0), sentBy: "old@example.com" };
    await leadsOf(dealers().doc(dealer.dealerId)).doc(dealer.leadId).update({ offer: old });
    const oldId = (await openLead(dealer.session, dealer.leadId))!.offers[0].id;
    const id = await send([first, second]);
    await send([fourth]);

    const { offers } = (await openLead(dealer.session, dealer.leadId))!;
    expect(offers.map(({ cars, confirmed }) => [cars.map((car) => car.id), confirmed])).toEqual([
      [[third.id], true], [[first.id, second.id], true], [[fourth.id], true],
    ]);
    const [row] = await listLeads(dealer.session);
    expect(row.carsSent).toBe(4);
    expect(row.lastSentAt).toEqual(offers[2].sentAt);

    const left = async () =>
      (await openLead(dealer.session, dealer.leadId))!.offers.flatMap(({ cars }) => cars.map((car) => car.id));
    await takeBackOffer(dealer.session, dealer.leadId, id, true);
    expect(await left()).toEqual([third.id, fourth.id]);
    await takeBackOffer(dealer.session, dealer.leadId, oldId, true);
    expect(await left()).toEqual([fourth.id]);
  });

  it("is refused when a car has left the stock, and saves nothing", async () => {
    await setStock(dealer.dealerId, [first]);
    const checked = [first, second].map(({ id, price }) => ({ id, price }));
    expect(await saveOffer(dealer.session, dealer.leadId, checked, null)).toBe("carGone");
    expect(await offersOf(dealer.dealerId)).toEqual([]);
  });

  it("goes out once when two salespeople send at the same moment, also the second time", async () => {
    for (const count of [1, 2]) {
      const after = (await offersOf(dealer.dealerId)).at(-1)?.id ?? null;
      const results = await Promise.all(
        [first, second].map(({ id, price }) =>
          saveOffer(dealer.session, dealer.leadId, [{ id, price }], after),
        ),
      );
      expect(results.sort()).toEqual(["alreadySent", "saved"]);
      const offers = await offersOf(dealer.dealerId);
      expect(offers).toHaveLength(count);
      await confirmOffer(dealer.session, dealer.leadId, offers.at(-1)!.id);
    }
  });

  it("can be taken back, and then sent again", async () => {
    const id = await send([first]);
    await takeBackOffer(dealer.session, dealer.leadId, id, true);
    expect(await offersOf(dealer.dealerId)).toEqual([]);
    // Nobody has answered this shopper after all.
    expect((await listLeads(dealer.session))[0].waiting).toBe(true);
    expect(await saveOffer(dealer.session, dealer.leadId, [second], null)).toBe("saved");
  });

  it.each([
    ["no cars", []],
    ["four cars", [first, second, third, fourth]],
    ["the same car twice", [first, first]],
    ["a price that is not whole dollars", [{ id: first.id, price: 0.5 }]],
  ])("is refused with %s", async (_, checked) => {
    await expect(saveOffer(dealer.session, dealer.leadId, checked, null)).rejects.toThrow("Not from the page");
    expect(await offersOf(dealer.dealerId)).toEqual([]);
  });
});

describe("what happened with a lead", () => {
  const change = (seen: number, what: Parameters<typeof changeLead>[3]) =>
    changeLead(dealer.session, dealer.leadId, seen, what);
  const status = (name: "new" | "reached" | "came_in" | "sold") =>
    ({ kind: "status", status: name, badReason: null }) as const;
  const now = async () => {
    const { status: name, badReason, history } = (await openLead(dealer.session, dealer.leadId))!;
    return [name, badReason, history.length];
  };

  it("is saved with who and when, and undone one step at a time", async () => {
    await change(0, status("reached"));
    await change(1, { kind: "status", status: "bad", badReason: "duplicate" });
    expect(await now()).toEqual(["bad", "duplicate", 2]);
    expect((await listLeads(dealer.session))[0].status).toBe("bad");

    await change(2, { kind: "undo" });
    expect(await now()).toEqual(["reached", null, 3]);
    await change(3, { kind: "undo" });
    expect(await now()).toEqual(["new", null, 4]);
    await expect(change(4, { kind: "undo" })).rejects.toThrow("Nothing to undo");

    // The undone ones stay in the record.
    const { history } = await savedLead(dealer.dealerId);
    expect(history!.map(({ by, after }) => [by, after.status])).toEqual(
      ["reached", "bad", "reached", "new"].map((name) => [dealer.email, name]),
    );
    expect(Date.now() - history![0].at.toMillis()).toBeLessThan(60_000);
  });

  it("counts calls without an answer, and reaching them changes the status", async () => {
    await change(0, { kind: "call", result: "noAnswer" });
    await change(1, { kind: "call", result: "noAnswer" });
    expect(await now()).toEqual(["new", null, 2]);
    await change(2, { kind: "undo" });
    expect((await listLeads(dealer.session))[0]).toMatchObject({ tries: 1, waiting: false });
    // Without any call left, the lead waits for its first answer again.
    await change(3, { kind: "undo" });
    expect((await listLeads(dealer.session))[0]).toMatchObject({ tries: 0, waiting: true });
    await change(4, { kind: "call", result: "noAnswer" });
    await change(5, { kind: "call", result: "reached" });
    expect(await now()).toEqual(["reached", null, 6]);
    // Calling a buyer again does not send them back.
    await change(6, status("sold"));
    await change(7, { kind: "call", result: "reached" });
    expect(await now()).toEqual(["sold", null, 8]);
    expect(standing((await openLead(dealer.session, dealer.leadId))!.history)).toHaveLength(4);
  });

  it("is never overwritten by someone who had not seen it", async () => {
    const results = await Promise.all([change(0, status("sold")), change(0, status("came_in"))]);
    expect(results.sort()).toEqual(["changedMeanwhile", "saved"]);
    const before = await now();
    expect(await change(0, { kind: "undo" })).toBe("changedMeanwhile");
    expect(await now()).toEqual(before);
  });

  it.each([
    ["a bad lead without a reason", { kind: "status", status: "bad", badReason: null }],
    ["a made-up reason", { kind: "status", status: "bad", badReason: "rude" }],
    ["a reason on a good lead", { kind: "status", status: "sold", badReason: "duplicate" }],
    ["a made-up status", { kind: "status", status: "lost", badReason: null }],
    ["a made-up call", { kind: "call", result: "maybe" }],
    ["nothing", null],
  ])("is refused with %s", async (_, typed) => {
    await expect(change(0, typed as never)).rejects.toThrow("Not from the page");
    expect(await now()).toEqual(["new", null, 0]);
  });
});

it("a lead names the dealer's other leads with the same number or email, on both", async () => {
  const [mine, theirs] = await Promise.all([dealerWithStock(), makeDealer()]);
  const leads = leadsOf(dealers().doc(mine.dealerId));
  const lead = (await leads.doc(mine.leadId).get()).data()!;
  const copy = async (changes: object) => {
    const document = leads.doc();
    await document.set({ ...lead, ...changes });
    return document.id;
  };
  await leads.doc(mine.leadId).update({ email: "same@example.com" });
  const createdAt = Timestamp.fromMillis(Date.now() + 1000);
  const sameEmail = await copy({ mobile: null, email: "same@example.com", createdAt });
  const sameMobile = await copy({
    email: null, status: "sold", wantedCar: "Civic", priceRange: "from15000", createdAt: Timestamp.fromMillis(Date.now() + 5000),
  });
  const stranger = await copy({ mobile: "951-555-0199", email: null });

  const others = async (id: string) =>
    (await openLead(mine.session, id))!.alsoAsked.map((other) => other.id);
  // The other dealer's lead has the same number too, and stays a secret.
  expect((await savedLead(theirs.dealerId)).mobile).toBe(lead.mobile);
  expect(await others(mine.leadId)).toEqual([sameMobile, sameEmail]);
  expect(await others(sameEmail)).toEqual([mine.leadId]);
  expect(await others(sameMobile)).toEqual([mine.leadId]);
  // With what the other one asked for, and how it ended.
  expect((await openLead(mine.session, mine.leadId))!.alsoAsked[0]).toMatchObject({
    status: "sold", wantedCar: "Civic", priceRange: "from15000",
  });
  // The list says it too, without the leads of other people.
  const rows = await listLeads(mine.session);
  const cameIn = (id: string) => rows.find((row) => row.id === id)!.receivedAt;
  const alsoAsked = (id: string) => rows.find((row) => row.id === id)!.alsoAsked;
  expect(alsoAsked(mine.leadId)).toEqual([cameIn(sameMobile), cameIn(sameEmail)]);
  expect(alsoAsked(sameEmail)).toEqual([cameIn(mine.leadId)]);
  expect(alsoAsked(stranger)).toEqual([]);
});

describe("another dealer's lead and stock", () => {
  it("cannot be opened, sent to or changed", async () => {
    const id = await send([first], other);
    expect(await openLead(dealer.session, other.leadId)).toBeNull();
    const before = await savedLead(other.dealerId);
    for (const attempt of [
      () => saveOffer(dealer.session, other.leadId, [first], id),
      () => confirmOffer(dealer.session, other.leadId, id),
      () => takeBackOffer(dealer.session, other.leadId, id, true),
      () => changeLead(dealer.session, other.leadId, 0, { kind: "call", result: "reached" }),
    ]) {
      await expect(attempt()).rejects.toThrow("no such lead");
    }
    expect(await savedLead(other.dealerId)).toEqual(before);
  });

  it("cannot be reached with a made-up address", async () => {
    const path = `../../${other.dealerId}/leads/${other.leadId}`;
    for (const typed of [path, "", "..", "a/b", "__x__"]) {
      expect(await openLead(dealer.session, typed)).toBeNull();
      await expect(saveOffer(dealer.session, typed, [first], null)).rejects.toThrow();
      await expect(confirmOffer(dealer.session, typed, "x")).rejects.toThrow();
      await expect(takeBackOffer(dealer.session, typed, "x", true)).rejects.toThrow();
      await expect(changeLead(dealer.session, typed, 0, { kind: "undo" })).rejects.toThrow();
    }
  });

  it("is not where a dealer's own cars come from", async () => {
    await setStock(other.dealerId, [first]);
    await setStock(dealer.dealerId, [second]);
    expect((await ownStock(dealer.session))?.cars).toEqual([second]);
    // A car of the other dealer is not one of ours.
    expect(await saveOffer(dealer.session, dealer.leadId, [first], null)).toBe("carGone");
  });
});

it("a dealer without a list of cars has no stock", async () => {
  await stockOf(dealers().doc(dealer.dealerId)).delete();
  expect(await ownStock(dealer.session)).toBeNull();
});
