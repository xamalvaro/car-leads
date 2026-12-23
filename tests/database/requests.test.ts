import { randomInt, randomUUID } from "node:crypto";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { attempts, dealers } from "@/database/collections";
import type { Language } from "@/language/language";
import { findDealers, sendRequest } from "@/leads/actions";
import { visitDays } from "@/leads/californiaDay";
import { createLead } from "@/leads/leads";
import { checkNewLead, type TypedRequest } from "@/leads/newLead";
import { listDealerNames, matchDealers } from "@/matching/matching";
import { wordsFor } from "@/words/words";
import { makePlainDealer, savedLeads } from "../madeUpPeople";
import { typedRequest } from "../madeUpRequest";

let sender = "";
vi.mock("next/headers", () => ({
  headers: async () => new Headers({ "x-forwarded-for": sender, "x-host-says": "192.0.2.7" }),
}));

const log = vi.spyOn(console, "log").mockImplementation(() => {});

beforeEach(() => {
  sender = randomUUID();
  log.mockClear();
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

const lastCode = () => /: (\d{6})$/.exec(String(log.mock.lastCall?.[0]))![1];

/** Sends a request the way the form does, with the code that was texted. */
async function sendWithCode(typed: TypedRequest, language: Language = "en") {
  const asked = await sendRequest(language, typed, null);
  if (asked.status !== "codeSent") return asked;
  return sendRequest(language, typed, lastCode());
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
    await sendWithCode(first);
    expect(await suggested()).toBe(second.dealerId);
    await sendWithCode(second);
    expect(await suggested()).toBe(first.dealerId);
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
      details: { mobile, wantedCar: " Honda Civic ", callTime: "evening", tradeIn: "paidOff", timing: "thisWeek", priceRange: "from10000", downPayment: 1000, payment: "dealerFinancing" },
    });
    expect(await sendWithCode(typed, "es")).toEqual({ status: "saved" });

    const [lead, ...others] = await savedLeads(dealerId);
    expect(others).toEqual([]);
    expect(lead).toMatchObject({
      status: "new", language: "es", name: "Test Shopper", mobile, email: null, zipCode,
      carUse: "family", downPayment: 1000, timing: "thisWeek", priceRange: "from10000",
      contactMethod: "call", request: "call", wantedCar: "Honda Civic",
      callTime: "evening", tradeIn: "paidOff", payment: "dealerFinancing", incomeRange: null, incomeSource: null, incomeTime: null,
      ad: { source: "facebook", campaign: "x".repeat(100), content: null }, mobileConfirmed: true, duplicateMobile: false,
      consent: { wording: consent("es"), language: "es", dealerId, dealerName: "Autos García" },
    });
    expect(lead.consent!.formVersion).not.toBe("");
    expect(Date.now() - lead.consent!.agreedAt.toMillis()).toBeLessThan(60_000);
  });

  it("needs no code when only an email is given", async () => {
    const typed = await requestTo(newZipCode());
    const visitDay = visitDays()[6];
    Object.assign(typed.details, {
      request: "visit", visitDay, visitTime: "evening", contactMethod: "email", mobile: "",
      email: `${randomUUID()}@example.com`,
    });
    expect(await sendRequest("en", typed, null)).toEqual({ status: "saved" });
    expect(await savedLeads(typed.dealerId)).toMatchObject([
      { request: "visit", visitDay, visitTime: "evening", mobile: null },
    ]);
  });

  it("is not saved without the right code, which works once", async () => {
    const typed = await requestTo(newZipCode());
    expect(await sendRequest("en", typed, "123456")).toEqual({ status: "wrongCode" });
    expect((await sendRequest("en", typed, null)).status).toBe("codeSent");
    const code = lastCode();
    const wrong = code === "000000" ? "000001" : "000000";
    expect(await sendRequest("en", typed, wrong)).toEqual({ status: "wrongCode" });
    // The code belongs to one number.
    const other = structuredClone(typed);
    other.details.mobile = "951-556-0100";
    expect(await sendRequest("en", other, code)).toEqual({ status: "wrongCode" });
    expect(await savedLeads(typed.dealerId)).toEqual([]);

    expect(await sendRequest("en", typed, code)).toEqual({ status: "saved" });
    expect(await sendRequest("en", typed, code)).toEqual({ status: "wrongCode" });
    expect(await savedLeads(typed.dealerId)).toHaveLength(1);
  });

  it("is saved unconfirmed while texted codes are off, and still counted", async () => {
    const typed = await requestTo(newZipCode());
    vi.stubEnv("PHONE_CODES", "off");
    expect((await findDealers("en", typed.zipCode)).textsCode).toBe(false);
    for (let times = 0; times < 5; times += 1) {
      expect(await sendRequest("en", typed, null)).toEqual({ status: "saved" });
    }
    expect((await sendRequest("en", typed, "123456")).status).toBe("problems");
    expect((await savedLeads(typed.dealerId))[0].mobileConfirmed).toBe(false);
    expect(log).not.toHaveBeenCalled();
  });

  it("stops accepting a code after five wrong tries", async () => {
    const typed = await requestTo(newZipCode());
    await sendRequest("en", typed, null);
    const code = lastCode();
    const wrong = code === "000000" ? "000001" : "000000";
    for (let tries = 0; tries < 5; tries += 1) await sendRequest("en", typed, wrong);
    expect(await sendRequest("en", typed, code)).toEqual({ status: "wrongCode" });
  });

  it("from outside the area is refused, also when the form is skipped", async () => {
    const typed = await requestTo(newZipCode());
    expect((await findDealers("en", newZipCode())).dealers).toEqual([]);
    const outside = { ...typed, zipCode: newZipCode() };
    const refused = { status: "problems", problems: ["dealerGone"] };
    expect(await sendRequest("en", outside, null)).toEqual(refused);
    // Past the site's own check too: the database looks again.
    const { lead } = checkNewLead(outside, { askIncome: false });
    const agreed = { wording: typed.consentShown, formVersion: "test" };
    expect(await createLead(lead!, "en", agreed, false)).toBe(false);
    expect(await savedLeads(typed.dealerId)).toEqual([]);
  });

  it("is refused once the dealer is paused, or for another language", async () => {
    const typed = await requestTo(newZipCode());
    const refused = { status: "problems", problems: ["dealerGone"] };
    expect(await sendRequest("es", typed, null)).toEqual(refused);
    await sendRequest("en", typed, null);
    await pause(typed.dealerId);
    expect(await sendRequest("en", typed, lastCode())).toEqual(refused);
  });

  it("is refused when the consent on the screen is not the current wording", async () => {
    const typed = await requestTo(newZipCode());
    const refused = { status: "problems", problems: ["formChanged"] };
    expect(await sendRequest("en", { ...typed, consentShown: "I agree." }, null)).toEqual(refused);
  });

  it("saves the income answers only while the questions are on", async () => {
    const typed = await requestTo(newZipCode());
    Object.assign(typed.details, { incomeRange: "from3000", incomeSource: "job", incomeTime: "from2years" });
    expect((await findDealers("en", typed.zipCode)).askIncome).toBe(false);
    await sendWithCode(typed);
    vi.stubEnv("INCOME_QUESTION", "on");
    expect((await findDealers("en", typed.zipCode)).askIncome).toBe(true);
    await sendWithCode(typed);
    Object.assign(typed.details, { incomeRange: null, incomeSource: null, incomeTime: null });
    await sendWithCode(typed);
    const saved = (await savedLeads(typed.dealerId)).map(
      ({ incomeRange, incomeSource, incomeTime }) => [incomeRange, incomeSource, incomeTime],
    );
    const nothing = [null, null, null];
    expect(saved).toEqual([nothing, ["from3000", "job", "from2years"], nothing]);
  });

  it("is flagged when the same dealer already has the number", async () => {
    const zipCode = newZipCode();
    const typed = await requestTo(zipCode);
    await sendWithCode(typed);
    await sendWithCode(typed);
    const other = { ...(await requestTo(zipCode, "Other")), details: typed.details };
    await sendWithCode(other);
    const flags = async (id: string) => (await savedLeads(id)).map((lead) => lead.duplicateMobile);
    expect(await flags(typed.dealerId)).toEqual([false, true]);
    // A dealer must not learn that the shopper also asked someone else.
    expect(await flags(other.dealerId)).toEqual([false]);
  });

  it("is flagged also when two with the same number arrive at the same moment", async () => {
    const typed = await requestTo(newZipCode());
    vi.stubEnv("PHONE_CODES", "off");
    await Promise.all([sendRequest("en", typed, null), sendRequest("en", typed, null)]);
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
      results.push((await sendRequest("en", typed, null)).status);
    }
    expect(results[19]).toBe("codeSent");
    expect(results[20]).toBe("problems");
  });

  it.each(["", "a/b", "no-such-dealer"])("for the made-up dealer %j is refused", async (dealerId) => {
    const typed = { ...(await requestTo(newZipCode())), dealerId };
    const { lead } = checkNewLead(typed, { askIncome: false });
    expect(await createLead(lead!, "en", { wording: "X", formVersion: "X" }, false)).toBe(false);
  });

  it("from a program that fills in every field is dropped, without saying so", async () => {
    const typed = await requestTo(newZipCode());
    const sent = await sendRequest("en", { ...typed, website: "https://spam.example" }, null);
    expect(sent).toEqual({ status: "saved" });
    expect(await savedLeads(typed.dealerId)).toEqual([]);
  });

  it("texts one number at most five codes a day", async () => {
    const typed = await requestTo(newZipCode());
    const results = [];
    for (let tries = 0; tries < 6; tries += 1) {
      sender = randomUUID();
      results.push((await sendRequest("en", typed, null)).status);
    }
    expect(results).toEqual([...Array(5).fill("codeSent"), "problems"]);
  });

  it("goes through at most twenty times an hour from one address", async () => {
    const typed = await requestTo(newZipCode());
    const results = [];
    for (let tries = 0; tries < 21; tries += 1) {
      typed.details.mobile = `951-557-${1000 + tries}`;
      results.push(await sendRequest("en", typed, null));
    }
    expect(results[19].status).toBe("codeSent");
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
    await sendWithCode(typed);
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
    await expect(createLead(lead!, "en", incomplete, false)).rejects.toThrow("consent record");
    expect(await savedLeads(typed.dealerId)).toEqual([]);
  });
});
