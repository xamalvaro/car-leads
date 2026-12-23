import { randomInt, randomUUID } from "node:crypto";
import { afterAll, beforeEach, describe, expect, it, vi } from "vitest";
import { asSession } from "@/database/database";
import type { Language } from "@/language/language";
import { findDealers, sendRequest } from "@/leads/actions";
import { visitDays } from "@/leads/californiaDay";
import { createLead } from "@/leads/leads";
import { checkNewLead, type TypedRequest } from "@/leads/newLead";
import { listDealerNames, matchDealers } from "@/matching/matching";
import { fill, wordsFor } from "@/words/words";
import { typedRequest } from "../madeUpRequest";
import { owner } from "./people";

let sender = "";
vi.mock("next/headers", () => ({
  headers: async () => new Headers({ "x-forwarded-for": sender }),
}));

const log = vi.spyOn(console, "log").mockImplementation(() => {});

beforeEach(() => {
  sender = randomUUID();
  log.mockClear();
  vi.unstubAllEnvs();
});
afterAll(() => owner.end());

let lastZipCode = 10000;
/** One that no other test uses, so only this test's dealers match. */
const newZipCode = () => String(++lastZipCode);
const newMobile = () => `951-555-${String(randomInt(10_000)).padStart(4, "0")}`;

async function addDealer(zipCode: string, name = "Test dealer", languages: Language[] = ["en"]) {
  const { rows } = await owner.query<{ id: string }>(
    `with dealer as (insert into app.dealers (name) values ($1) returning id),
       zip as (insert into app.dealer_zip_codes select id, $2 from dealer),
       spoken as (insert into app.dealer_languages select id, unnest($3::text[]) from dealer)
     select id from dealer`,
    [name, zipCode, languages],
  );
  return rows[0].id;
}

const consent = (dealer: string, language: Language = "en") =>
  fill(wordsFor(language).contact.consent, { dealer });

async function requestTo(zipCode: string, name = "Test dealer") {
  const dealerId = await addDealer(zipCode, name);
  const typed = typedRequest({ zipCode, dealerId, consentShown: consent(name) });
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

async function leadsOf(dealerId: string) {
  const { rows } = await owner.query(
    `select *, visit_day::text from app.leads join app.consent_records on lead_id = id
     where dealer_id = $1 order by created_at`,
    [dealerId],
  );
  return rows;
}

describe("matching", () => {
  it("lists every dealer by name for the public, except paused ones", async () => {
    const zipCode = newZipCode();
    await addDealer(zipCode, `Listed ${zipCode}`);
    const paused = await addDealer(zipCode, `Paused ${zipCode}`);
    await owner.query("update app.dealers set paused = true where id = $1", [paused]);
    const names = await listDealerNames();
    expect(names).toContain(`Listed ${zipCode}`);
    expect(names).not.toContain(`Paused ${zipCode}`);
  });

  it("needs the ZIP code and the language, and leaves out paused dealers", async () => {
    const zipCode = newZipCode();
    const english = await addDealer(zipCode);
    const both = await addDealer(zipCode, "Speaks both", ["en", "es"]);
    const paused = await addDealer(zipCode, "On a break", ["en", "es"]);
    await owner.query("update app.dealers set paused = true where id = $1", [paused]);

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
      consentShown: consent("Autos García", "es"),
      ad: { source: "facebook", campaign: "x".repeat(300) },
      details: { mobile, wantedCar: " Honda Civic ", callTime: "evening", tradeIn: "paidOff", payment: "dealerFinancing" },
    });
    expect(await sendWithCode(typed, "es")).toEqual({ status: "saved" });

    const [lead, ...others] = await leadsOf(dealerId);
    expect(others).toEqual([]);
    expect(lead).toMatchObject({
      status: "new", language: "es", name: "Test Shopper", mobile, email: null, zip_code: zipCode,
      car_use: "family", total: 600, insurance: 150, gas: null, down_payment: 0, timing: "thisWeek",
      contact_method: "call", request: "call", wanted_car: "Honda Civic",
      call_time: "evening", trade_in: "paidOff", payment: "dealerFinancing", income_range: null, income_source: null, income_time: null,
      ad_source: "facebook", ad_campaign: "x".repeat(100), ad_content: null, mobile_confirmed: true, duplicate_mobile: false,
      wording: consent("Autos García", "es"), dealer_name: "Autos García",
    });
    expect(lead.form_version).not.toBe("");
    expect(Date.now() - lead.agreed_at.getTime()).toBeLessThan(60_000);
  });

  it("needs no code when only an email is given", async () => {
    const typed = await requestTo(newZipCode());
    const visitDay = visitDays()[6];
    Object.assign(typed.details, {
      request: "visit", visitDay, visitTime: "evening", contactMethod: "email", mobile: "",
      email: `${randomUUID()}@example.com`,
    });
    expect(await sendRequest("en", typed, null)).toEqual({ status: "saved" });
    expect(await leadsOf(typed.dealerId)).toMatchObject([
      { request: "visit", visit_day: visitDay, visit_time: "evening", mobile: null },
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
    expect(await leadsOf(typed.dealerId)).toEqual([]);

    expect(await sendRequest("en", typed, code)).toEqual({ status: "saved" });
    expect(await sendRequest("en", typed, code)).toEqual({ status: "wrongCode" });
    expect(await leadsOf(typed.dealerId)).toHaveLength(1);
  });

  it("is saved unconfirmed while texted codes are off, and still counted", async () => {
    const typed = await requestTo(newZipCode());
    vi.stubEnv("PHONE_CODES", "off");
    expect((await findDealers("en", typed.zipCode)).textsCode).toBe(false);
    for (let times = 0; times < 5; times += 1) {
      expect(await sendRequest("en", typed, null)).toEqual({ status: "saved" });
    }
    expect((await sendRequest("en", typed, "123456")).status).toBe("problems");
    expect((await leadsOf(typed.dealerId))[0].mobile_confirmed).toBe(false);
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
    expect(await leadsOf(typed.dealerId)).toEqual([]);
  });

  it("is refused once the dealer is paused, or for another language", async () => {
    const typed = await requestTo(newZipCode());
    const refused = { status: "problems", problems: ["dealerGone"] };
    expect(await sendRequest("es", typed, null)).toEqual(refused);
    await sendRequest("en", typed, null);
    await owner.query("update app.dealers set paused = true where id = $1", [typed.dealerId]);
    expect(await sendRequest("en", typed, lastCode())).toEqual(refused);
  });

  it("is refused when the consent on the screen names another dealer", async () => {
    const typed = await requestTo(newZipCode());
    const refused = { status: "problems", problems: ["formChanged"] };
    expect(await sendRequest("en", { ...typed, consentShown: consent("Other") }, null)).toEqual(refused);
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
    const saved = (await leadsOf(typed.dealerId)).map(
      ({ income_range, income_source, income_time }) => [income_range, income_source, income_time],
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
    const flags = async (id: string) => (await leadsOf(id)).map((lead) => lead.duplicate_mobile);
    expect(await flags(typed.dealerId)).toEqual([false, true]);
    // A dealer must not learn that the shopper also asked someone else.
    expect(await flags(other.dealerId)).toEqual([false]);
  });

  it("from a program that fills in every field is dropped, without saying so", async () => {
    const typed = await requestTo(newZipCode());
    const sent = await sendRequest("en", { ...typed, website: "https://spam.example" }, null);
    expect(sent).toEqual({ status: "saved" });
    expect(await leadsOf(typed.dealerId)).toEqual([]);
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
    const { rows } = await owner.query("select who_hash from app.attempts");
    expect(JSON.stringify(rows)).not.toContain(sender);
  });
});

describe("the database", () => {
  it("takes no lead without a consent record, not even from its owner", async () => {
    const typed = await requestTo(newZipCode());
    await sendWithCode(typed);
    const [{ id }] = await leadsOf(typed.dealerId);
    const copy = `insert into app.leads
      (dealer_id, language, name, mobile, zip_code, car_use, total, timing, contact_method, request)
      select dealer_id, language, name, mobile, zip_code, car_use, total, timing, contact_method, request
      from app.leads where id = $1`;
    await expect(owner.query(copy, [id])).rejects.toThrow("leads_have_consent");
    await expect(
      owner.query("delete from app.consent_records where lead_id = $1", [id]),
    ).rejects.toThrow("leads_have_consent");
    expect(await leadsOf(typed.dealerId)).toHaveLength(1);
  });

  it("saves neither when the consent does not name the dealer", async () => {
    const typed = await requestTo(newZipCode());
    const { lead } = checkNewLead(typed, { askIncome: false });
    const wrong = { wording: "I agree to something else", formVersion: "test" };
    await expect(createLead(lead!, "en", wrong, false)).rejects.toThrow("consent_records");
    const { rowCount } = await owner.query("select from app.leads where dealer_id = $1", [
      typed.dealerId,
    ]);
    expect(rowCount).toBe(0);
  });

  it("lets the site write consent only together with a lead", async () => {
    for (const sql of [
      "insert into app.consent_records values (gen_random_uuid(), 'X', 'en', 'X', 'X')",
      "update app.consent_records set wording = 'X'",
      "delete from app.consent_records",
    ]) {
      await expect(asSession(null, (database) => database.query(sql))).rejects.toThrow(
        "permission denied",
      );
    }
  });
});
