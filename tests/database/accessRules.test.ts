import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { asSession } from "@/database/database";
import { addDealer, listDealers, ownDealer, setPaused } from "@/dealers/dealers";
import { allowRequest } from "@/leads/attempts";
import { listLeads } from "@/leads/leads";
import { createSignInLink, endSession } from "@/signIn/signIn";
import { makeAdmin, makeDealer } from "../madeUpPeople";
import { owner, signInAs } from "./people";

type TestDealer = Awaited<ReturnType<typeof makeDealer>> & { session: string };

let dealerA: TestDealer;
let dealerB: TestDealer;
let admin: string;

async function signedInDealer(): Promise<TestDealer> {
  const dealer = await makeDealer(owner);
  return { ...dealer, session: await signInAs(dealer.email) };
}

beforeAll(async () => {
  dealerA = await signedInDealer();
  dealerB = await signedInDealer();
  admin = await signInAs((await makeAdmin(owner)).email);
  // One link that nobody uses and one counted request, so that no table is empty.
  await createSignInLink(dealerB.email);
  await allowRequest("192.0.2.1", "951-555-0100");
});

afterAll(() => owner.end());

function run(session: string | null, sql: string, values: unknown[] = []) {
  return asSession(session, (database) => database.query(sql, values));
}

const REFUSED = /permission denied|row-level security/;

/** Every table there is, so that a table added later is covered too. */
async function tables() {
  const { rows } = await owner.query<{ name: string }>(
    "select format('app.%I', tablename) as name from pg_tables where schemaname = 'app'",
  );
  return rows.map(({ name }) => name);
}

/** The rows someone can read, counting a refusal as none. */
async function rowsRead(session: string | null, table: string) {
  try {
    return (await run(session, `select * from ${table}`)).rows.length;
  } catch (error) {
    expect(String(error)).toMatch(REFUSED);
    return 0;
  }
}

describe("a dealer", () => {
  it("reads its own lead and nobody else's", async () => {
    const { rows } = await run(dealerA.session, "select id, dealer_id from app.leads");
    expect(rows).toEqual([{ id: dealerA.leadId, dealer_id: dealerA.dealerId }]);
    expect((await listLeads(dealerA.session)).map(({ id }) => id)).toEqual([dealerA.leadId]);
  });

  it("cannot read another dealer's lead by asking for it", async () => {
    const { rows } = await run(dealerA.session, "select * from app.leads where id = $1", [
      dealerB.leadId,
    ]);
    expect(rows).toEqual([]);
  });

  it("changes the status of its own lead, but not of another dealer's", async () => {
    const change = "update app.leads set status = 'reached' where id = $1";
    expect((await run(dealerA.session, change, [dealerA.leadId])).rowCount).toBe(1);
    expect((await run(dealerA.session, change, [dealerB.leadId])).rowCount).toBe(0);
    // Without naming a lead, it still only reaches its own.
    const changeAll = "update app.leads set status = 'reached'";
    expect((await run(dealerA.session, changeAll)).rowCount).toBe(1);

    const { rows } = await owner.query("select id, status from app.leads where id = any($1)", [
      [dealerA.leadId, dealerB.leadId],
    ]);
    expect(rows).toContainEqual({ id: dealerA.leadId, status: "reached" });
    expect(rows).toContainEqual({ id: dealerB.leadId, status: "new" });
  });

  it.each([
    ["give a lead away", "update app.leads set dealer_id = $1"],
    ["rewrite a shopper's name", "update app.leads set name = $1::text"],
    ["delete a lead", "delete from app.leads where dealer_id = $1"],
    [
      "add a lead",
      `insert into app.leads (dealer_id, language, name, mobile, zip_code)
       values ($1, 'en', 'Test Shopper', '951-555-0100', '92553')`,
    ],
    ["add a dealer", "insert into app.dealers (name) values ($1::text)"],
    [
      "add a person",
      "insert into app.users (email, role, dealer_id) values ('new@example.com', 'dealer', $1)",
    ],
    ["become admin", "update app.users set role = 'admin' where dealer_id <> $1"],
    ["serve another ZIP code", "insert into app.dealer_zip_codes values ($1, '92555')"],
  ])("cannot %s", async (_, sql) => {
    await expect(run(dealerA.session, sql, [dealerB.dealerId])).rejects.toThrow(REFUSED);
  });

  it("sees its own dealer, ZIP codes and languages, and nothing else", async () => {
    // Each made-up dealer has exactly one of these.
    const own = ["app.dealers", "app.dealer_zip_codes", "app.dealer_languages", "app.leads"];
    for (const table of await tables()) {
      expect(await rowsRead(dealerA.session, table), table).toBe(own.includes(table) ? 1 : 0);
    }
    expect((await run(dealerA.session, "select id from app.dealers")).rows).toEqual([
      { id: dealerA.dealerId },
    ]);
    for (const table of ["app.dealer_zip_codes", "app.dealer_languages"]) {
      const { rows } = await run(dealerA.session, `select dealer_id from ${table}`);
      expect(rows, table).toEqual([{ dealer_id: dealerA.dealerId }]);
    }
    expect(await ownDealer(dealerA.session)).toEqual({
      name: "Test dealer",
      paused: false,
      zipCodes: ["92553"],
      languages: ["en"],
    });
  });

  it("cannot pause itself or another dealer", async () => {
    for (const { dealerId } of [dealerA, dealerB]) {
      await expect(setPaused(dealerA.session, dealerId, true)).rejects.toThrow();
    }
    const { rows } = await owner.query("select paused from app.dealers where id = any($1)", [
      [dealerA.dealerId, dealerB.dealerId],
    ]);
    expect(rows).toEqual([{ paused: false }, { paused: false }]);
  });
});

describe("a signed-out visitor", () => {
  it.each([
    ["without a session", async () => null],
    ["with a made-up session", async () => "made-up"],
    [
      "with a session that ended",
      async () => {
        const session = await signInAs(dealerA.email);
        await endSession(session);
        return session;
      },
    ],
    [
      "with a session that is too old",
      async () => {
        const { email } = await makeDealer(owner);
        const session = await signInAs(email);
        await owner.query(
          `update app.sessions set expires_at = now()
           where user_id = (select id from app.users where email = $1)`,
          [email],
        );
        return session;
      },
    ],
  ])("%s, reads nothing from any table", async (_, getSession) => {
    const session = await getSession();
    const all = await tables();
    expect(all).toContain("app.leads");
    for (const table of all) {
      expect((await owner.query(`select from ${table}`)).rowCount, table).toBeGreaterThan(0);
      expect(await rowsRead(session, table), table).toBe(0);
    }
  });

  it("changes nothing", async () => {
    const { rowCount } = await run(null, "update app.leads set status = 'sold'");
    expect(rowCount).toBe(0);
    const dealer = { name: "X", email: "x@example.com", zipCodes: ["92553"], languages: [] };
    await expect(addDealer(null as unknown as string, dealer)).rejects.toThrow(REFUSED);
  });
});

describe("the admin", () => {
  it("adds a dealer whose person can then sign in", async () => {
    const dealer = {
      name: "Brand New Dealer",
      email: "brand-new@example.com",
      zipCodes: ["92553", "92555"],
      languages: ["en" as const, "es" as const],
    };
    expect(await addDealer(admin, dealer)).toBe("added");
    expect(await listDealers(admin)).toContainEqual({
      id: expect.any(String),
      name: dealer.name,
      paused: false,
      zipCodes: dealer.zipCodes,
      languages: dealer.languages,
      emails: [dealer.email],
    });
    expect(await listLeads(await signInAs(dealer.email))).toEqual([]);
  });

  it("saves nothing of a dealer whose email is taken", async () => {
    const dealer = {
      name: "Half Saved Dealer",
      email: dealerA.email,
      zipCodes: ["92553"],
      languages: ["en" as const],
    };
    expect(await addDealer(admin, dealer)).toBe("emailTaken");
    const names = (await listDealers(admin)).map(({ name }) => name);
    expect(names).not.toContain(dealer.name);
  });

  it("pauses and resumes a dealer", async () => {
    const pausedNow = async () =>
      (await listDealers(admin)).find(({ id }) => id === dealerB.dealerId)?.paused;
    await setPaused(admin, dealerB.dealerId, true);
    expect(await pausedNow()).toBe(true);
    await setPaused(admin, dealerB.dealerId, false);
    expect(await pausedNow()).toBe(false);
  });

  it("cannot make another admin", async () => {
    const sql = "insert into app.users (email, role) values ('second@example.com', 'admin')";
    await expect(run(admin, sql)).rejects.toThrow(REFUSED);
  });

  it("does not see shoppers' details", async () => {
    expect(await rowsRead(admin, "app.leads")).toBe(0);
  });
});
