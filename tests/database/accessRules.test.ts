import { randomUUID } from "node:crypto";
import { Timestamp } from "firebase-admin/firestore";
import { beforeAll, describe, expect, it } from "vitest";
import { dealers, leadsOf, people, sessions } from "@/database/collections";
import { database, hashToken } from "@/database/database";
import { addDealer, listDealers, ownDealer, setPaused } from "@/dealers/dealers";
import { allowRequest } from "@/leads/attempts";
import { confirmOffer, listLeads, openLead, saveOffer, takeBackOffer } from "@/leads/leads";
import { changeLead } from "@/leads/progress";
import { createSignInLink, endSession, userOf } from "@/signIn/signIn";
import { ownStock } from "@/stock/stock";
import { MADE_UP_STOCK } from "../../database/madeUpStock.mts";
import { makeAdmin, makeDealer, setStock } from "../madeUpPeople";
import { signInAs } from "./people";

type TestDealer = Awaited<ReturnType<typeof makeDealer>> & { session: string };

let dealerA: TestDealer;
let dealerB: TestDealer;
let admin: string;

async function signedInDealer(): Promise<TestDealer> {
  const dealer = await makeDealer();
  return { ...dealer, session: await signInAs(dealer.email) };
}

const newDealer = (email = `${randomUUID()}@example.com`) => ({
  name: `New dealer ${randomUUID()}`,
  email,
  zipCodes: ["92555", "92553"],
  languages: ["es" as const, "en" as const],
});

const pausedNow = async (id: string) => (await dealers().doc(id).get()).get("paused");

const REFUSED = "Only for";

/** Only the lead's own dealer may do any of this, so anyone else changes nothing. */
async function expectNoLeads(session: string) {
  const { dealerId, leadId } = dealerA;
  const lead = async () => (await leadsOf(dealers().doc(dealerId)).doc(leadId).get()).data();
  const before = await lead();
  for (const attempt of [
    () => listLeads(session),
    () => openLead(session, leadId),
    () => ownStock(session),
    () => saveOffer(session, leadId, [MADE_UP_STOCK[0]], null),
    () => confirmOffer(session, leadId, "first"),
    () => takeBackOffer(session, leadId, "first", true),
    () => changeLead(session, leadId, 0, { kind: "status", status: "sold", badReason: null }),
    () => changeLead(session, leadId, 0, { kind: "call", result: "noAnswer" }),
  ]) {
    await expect(attempt()).rejects.toThrow(REFUSED);
  }
  expect(await lead()).toEqual(before);
}

beforeAll(async () => {
  dealerA = await signedInDealer();
  dealerB = await signedInDealer();
  admin = await signInAs((await makeAdmin()).email);
  // Cars, one link that nobody uses and one counted request, so that no collection is empty.
  await setStock(dealerA.dealerId);
  await createSignInLink(dealerB.email);
  await allowRequest("192.0.2.1", "951-555-0100");
});

describe("a dealer", () => {
  it("reads its own lead and nobody else's", async () => {
    expect((await listLeads(dealerA.session)).map(({ id }) => id)).toEqual([dealerA.leadId]);
    expect((await listLeads(dealerB.session)).map(({ id }) => id)).toEqual([dealerB.leadId]);
  });

  it("sees its own dealer", async () => {
    await dealers().doc(dealerA.dealerId).update({ name: "Dealer A" });
    expect(await ownDealer(dealerA.session)).toEqual({
      name: "Dealer A",
      paused: false,
      zipCodes: ["92553"],
      languages: ["en"],
    });
    expect((await ownDealer(dealerB.session)).name).toBe("Test dealer");
  });

  it("cannot list or add dealers", async () => {
    await expect(listDealers(dealerA.session)).rejects.toThrow(REFUSED);
    const dealer = newDealer();
    await expect(addDealer(dealerA.session, dealer)).rejects.toThrow(REFUSED);
    expect((await people().doc(dealer.email).get()).exists).toBe(false);
  });

  it("cannot pause itself or another dealer", async () => {
    for (const { dealerId } of [dealerA, dealerB]) {
      await expect(setPaused(dealerA.session, dealerId, true)).rejects.toThrow(REFUSED);
      expect(await pausedNow(dealerId)).toBe(false);
    }
  });
});

describe("a signed-out visitor", () => {
  it.each([
    ["with a made-up session", async () => "made-up"],
    ["with an empty session", async () => ""],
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
        const session = await signInAs(dealerA.email);
        await sessions().doc(hashToken(session)).update({ expiresAt: Timestamp.now() });
        return session;
      },
    ],
    [
      "whose access was taken away",
      async () => {
        const { email } = await makeDealer();
        const session = await signInAs(email);
        await people().doc(email).delete();
        return session;
      },
    ],
  ])("%s, reads and changes nothing", async (_, getSession) => {
    const session = await getSession();
    expect(await userOf(session)).toBeNull();
    await expectNoLeads(session);
    await expect(ownDealer(session)).rejects.toThrow(REFUSED);
    await expect(listDealers(session)).rejects.toThrow(REFUSED);
    await expect(addDealer(session, newDealer())).rejects.toThrow(REFUSED);
    await expect(setPaused(session, dealerA.dealerId, true)).rejects.toThrow(REFUSED);
    expect(await pausedNow(dealerA.dealerId)).toBe(false);
  });
});

describe("the admin", () => {
  it("adds a dealer whose person can then sign in", async () => {
    const dealer = newDealer();
    expect(await addDealer(admin, dealer)).toBe("added");
    expect(await listDealers(admin)).toContainEqual({
      id: expect.any(String),
      name: dealer.name,
      paused: false,
      zipCodes: ["92553", "92555"],
      languages: ["en", "es"],
      emails: [dealer.email],
    });
    expect(await listLeads(await signInAs(dealer.email))).toEqual([]);
  });

  it("saves nothing of a dealer whose email is taken", async () => {
    const dealer = newDealer(dealerA.email);
    expect(await addDealer(admin, dealer)).toBe("emailTaken");
    const names = (await listDealers(admin)).map(({ name }) => name);
    expect(names).not.toContain(dealer.name);
    expect((await listLeads(dealerA.session)).map(({ id }) => id)).toEqual([dealerA.leadId]);
  });

  it("gives an email to only one of two dealers added at the same moment", async () => {
    const email = `${randomUUID()}@example.com`;
    const results = await Promise.all([
      addDealer(admin, newDealer(email)),
      addDealer(admin, newDealer(email)),
    ]);
    expect(results.sort()).toEqual(["added", "emailTaken"]);
  });

  it("pauses and resumes a dealer", async () => {
    await setPaused(admin, dealerB.dealerId, true);
    expect(await pausedNow(dealerB.dealerId)).toBe(true);
    await setPaused(admin, dealerB.dealerId, false);
    expect(await pausedNow(dealerB.dealerId)).toBe(false);
  });

  it("cannot pause a dealer that does not exist", async () => {
    await expect(setPaused(admin, "nobody", true)).rejects.toThrow();
    expect((await dealers().doc("nobody").get()).exists).toBe(false);
  });

  it("does not see shoppers' details, or change a lead", async () => {
    await expectNoLeads(admin);
    await expect(ownDealer(admin)).rejects.toThrow(REFUSED);
  });
});

describe("someone who goes around the site, straight to the database,", () => {
  const address = (path: string) =>
    `http://${process.env.FIRESTORE_EMULATOR_HOST}/v1/projects/${process.env.GCLOUD_PROJECT}` +
    `/databases/(default)/documents/${path}`;
  /** Signed out, and signed in with an account that Firebase itself confirmed. */
  const visitors = (): Record<string, string>[] => {
    const part = (value: object) => Buffer.from(JSON.stringify(value)).toString("base64url");
    const account = { sub: "x", user_id: "x", email: dealerA.email, email_verified: true };
    return [{}, { Authorization: `Bearer ${part({ alg: "none", typ: "JWT" })}.${part(account)}.` }];
  };

  it("reads nothing, from any collection", async () => {
    // Every collection there is, so that one added later is covered too.
    const all = [
      ...(await database().listCollections()),
      ...(await dealers().doc(dealerA.dealerId).listCollections()),
    ].map(({ path }) => path);
    expect(all).toContain("consentRecords");
    expect(all).toContain(`dealers/${dealerA.dealerId}/leads`);
    expect(all).toContain(`dealers/${dealerA.dealerId}/stock`);
    for (const path of all) {
      const [document] = (await database().collection(path).limit(1).get()).docs;
      for (const headers of visitors()) {
        expect((await fetch(address(path), { headers })).status, path).toBe(403);
        expect((await fetch(address(document.ref.path), { headers })).status, path).toBe(403);
      }
    }
  });

  it("writes nothing", async () => {
    for (const headers of visitors()) {
      const answer = await fetch(address("people/intruder@example.com"), {
        method: "PATCH",
        headers,
        body: JSON.stringify({ fields: { role: { stringValue: "admin" } } }),
      });
      expect(answer.status).toBe(403);
    }
    expect((await people().doc("intruder@example.com").get()).exists).toBe(false);
  });
});
