import { randomInt, randomUUID } from "node:crypto";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { Timestamp } from "firebase-admin/firestore";
import { attempts, dealers, lastDealers } from "@/database/collections";
import type { Language } from "@/language/language";
import { asksIncome, findDealers, sendRequest } from "@/leads/actions";
import { visitDays } from "@/leads/californiaDay";
import { createLead } from "@/leads/leads";
import { checkNewLead } from "@/leads/newLead";
import { listDealerNames, matchDealers } from "@/matching/matching";
import { wordsFor } from "@/words/words";
import { makePlainDealer, savedLeads } from "../madeUpPeople";
import { typedRequest } from "../madeUpRequest";

let sender = "";
vi.mock("next/headers", () => ({
  headers: async () => new Headers({ "x-forwarded-for": sender, "x-host-says": "192.0.2.7" }),
}));

beforeEach(() => {
  sender = randomUUID();
  vi.unstubAllEnvs();
});

let lastZipCode = 10000;
/** One that no other test uses, so only this test's dealers match. */
const newZipCode = () => String(++lastZipCode);
const newMobile = () => `951-555-${String(randomInt(10_000)).padStart(4, "0")}`;

const addDealer = (zipCode: string, name = "Test dealer", languages: Language[] = ["en"]) =>
  makePlainDealer(name, [zipCode], languages);

const pause = (dealerId: string) => dealers().doc(dealerId).update({ paused: true });

const consent = (language: Language = "en") => wordsFor(language).contact.consent;

async function requestTo(zipCode: string, name = "Test dealer") {
  const dealerId = await addDealer(zipCode, name);
  const typed = typedRequest({ zipCode, dealerId, consentShown: consent() });
  typed.details.mobile = newMobile();
  return typed;
}

describe("matching", () => {
  it("lists every dealer by name for the public, except paused ones", async () => {
    const zipCode = newZipCode();
    await addDealer(zipCode, `Listed ${zipCode}`);
    const paused = await addDealer(zipCode, `Paused ${zipCode}`);
    await pause(paused);
    const names = await listDealerNames();
    expect(names).toContain(`Listed ${zipCode}`);
    expect(names).not.toContain(`Paused ${zipCode}`);
  });

  it("needs the ZIP code and the language, and leaves out paused dealers", async () => {
    const zipCode = newZipCode();
    const english = await addDealer(zipCode);
    const both = await addDealer(zipCode, "Speaks both", ["en", "es"]);
    const paused = await addDealer(zipCode, "On a break", ["en", "es"]);
    await pause(paused);

    const ids = async (language: Language) =>
      (await matchDealers(zipCode, language)).map(({ id }) => id);
    expect(await ids("en")).toEqual([english, both]);
    expect(await ids("es")).toEqual([both]);
    expect(await matchDealers(newZipCode(), "en")).toEqual([]);
  });

  it("suggests the dealer who has waited longest for a lead", async () => {
    const zipCode = newZipCode();
    const first = await requestTo(zipCode, "First");
    const second = await requestTo(zipCode, "Second");
    const suggested = async () => (await matchDealers(zipCode, "en"))[0].id;
    expect(await suggested()).toBe(first.dealerId);
    await sendRequest("en", first);
    expect(await suggested()).toBe(second.dealerId);
    await sendRequest("en", second);
    expect(await suggested()).toBe(first.dealerId);
  });
});

describe("another request from the same shopper", () => {
  /** Two dealers who both had a request, so that the first is next in turn again. */
  async function askedSecond() {
    const zipCode = newZipCode();
    const first = await requestTo(zipCode, "First");
    const mine = await requestTo(zipCode, "Second");
    await sendRequest("en", mine);
    // The form always asks for the dealer who has waited longest
    const again = async (details = {}) => {
      const [{ id }] = await matchDealers(zipCode, "en");
      const typed = { ...mine, dealerId: id, details: { ...mine.details, ...details } };
      return sendRequest("en", typed);
    };
    const counts = async () =>
      Promise.all([first, mine].map(async ({ dealerId }) => (await savedLeads(dealerId)).length));
    expect((await matchDealers(zipCode, "en"))[0].id).toBe(first.dealerId);
    return { first, mine, again, counts };
  }

  it("goes to the dealer who got the last one, not to the next in turn", async () => {
    const { mine, again, counts } = await askedSecond();
    expect(await again()).toEqual({ status: "saved", dealerId: mine.dealerId });
    expect(await counts()).toEqual([0, 2]);
    const [, repeat] = await savedLeads(mine.dealerId);
    expect(repeat.consent?.dealerName).toBe("Second");
  });

  it("is recognized by email too", async () => {
    const { again, counts } = await askedSecond();
    const byEmail = { contactMethod: "email", email: `${randomUUID()}@example.com` };
    // Nobody has seen this email yet, so it is the first dealer's turn, and stays theirs
    await again(byEmail);
    await again({ ...byEmail, email: byEmail.email.toUpperCase() });
    expect(await counts()).toEqual([2, 1]);
  });

  it("with another contact goes to the dealer that the open page got back", async () => {
    const zipCode = newZipCode();
    const first = await requestTo(zipCode, "First");
    const second = await requestTo(zipCode, "Second");
    const byEmail = { ...first.details, contactMethod: "email" as const, email: `${randomUUID()}@example.com` };
    const saved = { status: "saved", dealerId: first.dealerId };
    expect(await sendRequest("en", first)).toEqual(saved);
    // It is the second dealer's turn now, and nobody has seen this email
    const again = { ...second, details: byEmail, sentTo: first.dealerId };
    expect(await sendRequest("en", again)).toEqual(saved);
    expect(await savedLeads(first.dealerId)).toMatchObject([
      { mobile: first.details.mobile, email: null },
      { mobile: null, email: byEmail.email },
    ]);
    expect(await savedLeads(second.dealerId)).toEqual([]);
  });

  it("goes only to a dealer that matches, whatever the page says", async () => {
    const zipCode = newZipCode();
    const typed = await requestTo(zipCode, "Right");
    const elsewhere = await requestTo(newZipCode(), "Elsewhere");
    const paused = await requestTo(zipCode, "Paused");
    await pause(paused.dealerId);
    for (const sentTo of [elsewhere.dealerId, paused.dealerId, "", { id: 1 } as unknown as string]) {
      const details = { ...typed.details, mobile: newMobile() };
      const result = await sendRequest("en", { ...typed, details, sentTo });
      expect(result).toEqual({ status: "saved", dealerId: typed.dealerId });
    }
    for (const { dealerId } of [elsewhere, paused]) expect(await savedLeads(dealerId)).toEqual([]);
  });

  it("goes to the dealer who has waited longest when the last one is paused", async () => {
    const { first, mine, again, counts } = await askedSecond();
    await pause(mine.dealerId);
    expect(await again()).toEqual({ status: "saved", dealerId: first.dealerId });
    expect(await counts()).toEqual([1, 1]);
  });

  it("does the same when the last one no longer serves the ZIP code or language", async () => {
    for (const change of [{ zipCodes: ["99998"] }, { languages: ["es" as const] }]) {
      const { mine, again, counts } = await askedSecond();
      await dealers().doc(mine.dealerId).update(change);
      await again();
      expect(await counts()).toEqual([1, 1]);
    }
  });

  it("does not change whose turn it is for a different shopper", async () => {
    const { first, again, counts } = await askedSecond();
    expect(await again({ mobile: newMobile() })).toEqual({ status: "saved", dealerId: first.dealerId });
    expect(await counts()).toEqual([1, 1]);
  });

  it("is remembered for 90 days, without saying who it was", async () => {
    const { mine, again, counts } = await askedSecond();
    const { docs } = await lastDealers().where("dealerId", "==", mine.dealerId).get();
    expect(docs).toHaveLength(1);
    expect(JSON.stringify([docs[0].id, docs[0].data()])).not.toContain(mine.details.mobile);
    const days = (docs[0].data().expiresAt.toMillis() - Date.now()) / (24 * 60 * 60 * 1000);
    expect(days).toBeCloseTo(90, 1);
    // Still there, but too old
    await docs[0].ref.update({ expiresAt: Timestamp.fromMillis(Date.now() - 1000) });
    await again();
    expect(await counts()).toEqual([1, 1]);
  });
});

describe("a request", () => {
  it("is saved with everything the shopper told us, and their consent", async () => {
    const zipCode = newZipCode();
    const dealerId = await addDealer(zipCode, "Autos García", ["es"]);
    const mobile = newMobile();
    const typed = typedRequest({
      zipCode,
      dealerId,
      consentShown: consent("es"),
      ad: { source: "facebook", campaign: "x".repeat(300) },
      details: { mobile, wantedCar: " Honda Civic ", callTime: "evening", tradeIn: "paidOff", timing: "thisWeek", priceRange: "under15000", downPayment: 1000, payment: "dealerFinancing" },
    });
    expect(await sendRequest("es", typed)).toEqual({ status: "saved", dealerId });

    const [lead, ...others] = await savedLeads(dealerId);
    expect(others).toEqual([]);
    expect(lead).toMatchObject({
      status: "new", language: "es", name: "Test Shopper", mobile, email: null, zipCode,
      carUse: "family", downPayment: 1000, timing: "thisWeek", priceRange: "under15000",
      contactMethod: "call", request: "call", wantedCar: "Honda Civic",
      callTime: "evening", tradeIn: "paidOff", payment: "dealerFinancing", incomeRange: null, incomeSource: null, incomeTime: null,
      ad: { source: "facebook", campaign: "x".repeat(100), content: null }, duplicateMobile: false,
      consent: { wording: consent("es"), language: "es", dealerId, dealerName: "Autos García" },
    });
    expect(lead.consent!.formVersion).not.toBe("");
    expect(Date.now() - lead.consent!.agreedAt.toMillis()).toBeLessThan(60_000);
  });

  it("needs no code when only an email is given", async () => {
    const typed = await requestTo(newZipCode());
    const visitDay = visitDays()[6];
    Object.assign(typed.details, {
      request: "visit", visitDay, contactMethod: "email", mobile: "",
      email: `${randomUUID()}@example.com`,
    });
    expect(await sendRequest("en", typed)).toEqual({ status: "saved", dealerId: typed.dealerId });
    expect(await savedLeads(typed.dealerId)).toMatchObject([
      { request: "visit", visitDay, mobile: null },
    ]);
  });

  it("for a visit is saved without a day for someone who is not sure yet", async () => {
    const typed = await requestTo(newZipCode());
    Object.assign(typed.details, { request: "visit", contactMethod: "text", visitDay: null });
    expect(await sendRequest("en", typed)).toEqual({ status: "saved", dealerId: typed.dealerId });
    expect(await savedLeads(typed.dealerId)).toMatchObject([{ request: "visit", visitDay: null }]);
  });

  it("from outside the area is refused, also when the form is skipped", async () => {
    const typed = await requestTo(newZipCode());
    expect((await findDealers("en", newZipCode())).dealers).toEqual([]);
    const outside = { ...typed, zipCode: newZipCode() };
    const refused = { status: "problems", problems: ["dealerGone"] };
    expect(await sendRequest("en", outside)).toEqual(refused);
    // Past the site's own check too: the database looks again.
    const { lead } = checkNewLead(outside, { askIncome: false });
    const agreed = { wording: typed.consentShown, formVersion: "test" };
    expect(await createLead(lead!, "en", agreed)).toBe(false);
    expect(await savedLeads(typed.dealerId)).toEqual([]);
  });

  it("is refused once the dealer is paused, or for another language", async () => {
    const typed = await requestTo(newZipCode());
    const refused = { status: "problems", problems: ["dealerGone"] };
    expect(await sendRequest("es", typed)).toEqual(refused);
    await sendRequest("en", typed);
    await pause(typed.dealerId);
    expect(await sendRequest("en", typed)).toEqual(refused);
  });

  it("is refused when the consent on the screen is not the current wording", async () => {
    const typed = await requestTo(newZipCode());
    const refused = { status: "problems", problems: ["formChanged"] };
    expect(await sendRequest("en", { ...typed, consentShown: "I agree." })).toEqual(refused);
  });

  it("saves the income answers only while the questions are on", async () => {
    const typed = await requestTo(newZipCode());
    Object.assign(typed.details, { incomeRange: "from3000", incomeSource: "job", incomeTime: "from2years" });
    expect(await asksIncome()).toBe(false);
    await sendRequest("en", typed);
    vi.stubEnv("INCOME_QUESTION", "on");
    expect(await asksIncome()).toBe(true);
    await sendRequest("en", typed);
    Object.assign(typed.details, { incomeRange: null, incomeSource: null, incomeTime: null });
    await sendRequest("en", typed);
    const saved = (await savedLeads(typed.dealerId)).map(
      ({ incomeRange, incomeSource, incomeTime }) => [incomeRange, incomeSource, incomeTime],
    );
    const nothing = [null, null, null];
    expect(saved).toEqual([nothing, ["from3000", "job", "from2years"], nothing]);
  });

  it("is flagged when the same dealer already has the number", async () => {
    const zipCode = newZipCode();
    const typed = await requestTo(zipCode);
    await sendRequest("en", typed);
    await sendRequest("en", typed);
    const other = { ...(await requestTo(zipCode, "Other")), details: typed.details };
    await pause(typed.dealerId);
    await sendRequest("en", other);
    const flags = async (id: string) => (await savedLeads(id)).map((lead) => lead.duplicateMobile);
    expect(await flags(typed.dealerId)).toEqual([false, true]);
    // A dealer must not learn that the shopper also asked someone else.
    expect(await flags(other.dealerId)).toEqual([false]);
  });

  it("is flagged also when two with the same number arrive at the same moment", async () => {
    const typed = await requestTo(newZipCode());
    await Promise.all([sendRequest("en", typed), sendRequest("en", typed)]);
    const flags = (await savedLeads(typed.dealerId)).map((lead) => lead.duplicateMobile);
    expect(flags.sort()).toEqual([false, true]);
  });

  it("counts by the header that the host writes, not by one the sender made up", async () => {
    vi.stubEnv("SENDER_HEADER", "x-host-says");
    const typed = await requestTo(newZipCode());
    const results = [];
    for (let tries = 0; tries < 21; tries += 1) {
      sender = randomUUID();
      typed.details.mobile = `951-558-${1000 + tries}`;
      results.push((await sendRequest("en", typed)).status);
    }
    expect(results[19]).toBe("saved");
    expect(results[20]).toBe("problems");
  });

  it.each(["", "a/b", "no-such-dealer"])("for the made-up dealer %j is refused", async (dealerId) => {
    const typed = { ...(await requestTo(newZipCode())), dealerId };
    const { lead } = checkNewLead(typed, { askIncome: false });
    expect(await createLead(lead!, "en", { wording: "X", formVersion: "X" })).toBe(false);
  });

  it("from a program that fills in every field is dropped, without saying so", async () => {
    const typed = await requestTo(newZipCode());
    const sent = await sendRequest("en", { ...typed, website: "https://spam.example" });
    expect(sent).toEqual({ status: "saved", dealerId: typed.dealerId });
    expect(await savedLeads(typed.dealerId)).toEqual([]);
  });

  it("goes through at most five times a day with one number", async () => {
    const typed = await requestTo(newZipCode());
    const results = [];
    for (let tries = 0; tries < 6; tries += 1) {
      sender = randomUUID();
      results.push((await sendRequest("en", typed)).status);
    }
    expect(results).toEqual([...Array(5).fill("saved"), "problems"]);
  });

  it("goes through at most twenty times an hour from one address", async () => {
    const typed = await requestTo(newZipCode());
    const results = [];
    for (let tries = 0; tries < 21; tries += 1) {
      typed.details.mobile = `951-557-${1000 + tries}`;
      results.push(await sendRequest("en", typed));
    }
    expect(results[19].status).toBe("saved");
    expect(results[20]).toEqual({ status: "problems", problems: ["tooMany"] });
    // Who it was is stored only as a hash.
    const { docs } = await attempts().get();
    expect(docs.length).toBeGreaterThan(0);
    expect(JSON.stringify(docs.map((saved) => [saved.id, saved.data()]))).not.toContain(sender);
  });
});

describe("a lead and its consent record", () => {
  it("are saved together, under the same ID", async () => {
    const typed = await requestTo(newZipCode());
    await sendRequest("en", typed);
    expect((await savedLeads(typed.dealerId)).map(({ consent }) => consent?.dealerId)).toEqual([
      typed.dealerId,
    ]);
  });

  it.each([
    ["wording", { wording: "", formVersion: "test" }],
    ["form version", { wording: "I agree.", formVersion: "" }],
  ])("are both refused without the %s", async (_, incomplete) => {
    const typed = await requestTo(newZipCode());
    const { lead } = checkNewLead(typed, { askIncome: false });
    await expect(createLead(lead!, "en", incomplete)).rejects.toThrow("consent record");
    expect(await savedLeads(typed.dealerId)).toEqual([]);
  });
});
