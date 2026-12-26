import { randomUUID } from "node:crypto";
import { Timestamp } from "firebase-admin/firestore";
import { beforeAll, describe, expect, it } from "vitest";
import { dealers, leadsOf, people, sessions } from "@/database/collections";
import { database, hashToken } from "@/database/database";
import {
  addDealer, changeDealer, isNameUsed, listDealers, onlyServedBy, ownDealer, setPaused,
} from "@/dealers/dealers";
import type { DealerDetails } from "@/dealers/newDealer";
import { allowRequest } from "@/leads/attempts";
import { leadCounts } from "@/leads/leadCounts";
import { confirmOffer, listLeads, openLead, saveOffer, takeBackOffer } from "@/leads/leads";
import { changeLead } from "@/leads/progress";
import { createSignInLink, endSession, startSession, userOf } from "@/signIn/signIn";
import { ownStock } from "@/stock/stock";
import { MADE_UP_STOCK } from "../../database/madeUpStock.mts";
import { makeAdmin, makeDealer, makePlainDealer, setStock } from "../madeUpPeople";
import { signInAs } from "./people";

type TestDealer = Awaited<ReturnType<typeof makeDealer>> & { session: string };

let dealerA: TestDealer;
let dealerB: TestDealer;
let admin: string;

async function signedInDealer(): Promise<TestDealer> {
  const dealer = await makeDealer();
  return { ...dealer, session: await signInAs(dealer.email) };
}

const newEmail = () => `${randomUUID()}@example.com`;

const newDealer = (...emails: string[]) => ({
  name: `New dealer ${randomUUID()}`,
  emails: emails.length ? emails : [newEmail()],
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
    expect((await people().doc(dealer.emails[0]).get()).exists).toBe(false);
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
    const dealer = newDealer(...[newEmail(), newEmail()].sort());
    expect(await addDealer(admin, dealer)).toBe("added");
    expect(await listDealers(admin)).toContainEqual({
      id: expect.any(String),
      name: dealer.name,
      paused: false,
      zipCodes: ["92553", "92555"],
      languages: ["en", "es"],
      emails: dealer.emails,
    });
    for (const email of dealer.emails) {
      expect(await listLeads(await signInAs(email))).toEqual([]);
    }
  });

  it("saves nothing of a dealer whose email is taken", async () => {
    const free = newEmail();
    const dealer = newDealer(free, dealerA.email);
    expect(await addDealer(admin, dealer)).toEqual({ emailsTaken: [dealerA.email] });
    expect((await people().doc(free).get()).exists).toBe(false);
    const names = (await listDealers(admin)).map(({ name }) => name);
    expect(names).not.toContain(dealer.name);
    expect((await listLeads(dealerA.session)).map(({ id }) => id)).toEqual([dealerA.leadId]);
  });

  it("gives an email to only one of two dealers added at the same moment", async () => {
    const email = newEmail();
    const results = await Promise.all([
      addDealer(admin, newDealer(email)),
      addDealer(admin, newDealer(email)),
    ]);
    expect(results).toContain("added");
    expect(results).toContainEqual({ emailsTaken: [email] });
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

/** A dealer with two people, as the edit form shows it, and the admin's way to change it. */
async function dealerToEdit() {
  const { dealerId, leadId, email } = await makeDealer(`Edited ${randomUUID()}`);
  const second = newEmail();
  await people().doc(second).set({ role: "dealer", dealerId, createdAt: Timestamp.now() });
  const now = async (): Promise<DealerDetails> => {
    const { name, emails, zipCodes, languages } = (await listDealers(admin)).find(({ id }) => id === dealerId)!;
    return { name, emails, zipCodes, languages };
  };
  const before = await now();
  const change = (changes: Partial<DealerDetails>, session = admin) =>
    changeDealer(session, dealerId, before, { ...before, ...changes });
  return { dealerId, leadId, email, second, before, now, change };
}

describe("editing a dealer", () => {
  it("changes only that, and keeps its leads", async () => {
    const { leadId, second, now, change } = await dealerToEdit();
    const email = newEmail();
    const after: DealerDetails = {
      name: `New name ${randomUUID()}`, emails: [email, second].sort(),
      zipCodes: ["92501", "92553"], languages: ["es"],
    };
    expect(await change(after)).toBe("saved");
    expect(await now()).toEqual(after);
    expect((await listLeads(await signInAs(email))).map(({ id }) => id)).toEqual([leadId]);
  });

  it("shuts out an email that is taken off, at once and for good", async () => {
    const { dealerId, email, second, change } = await dealerToEdit();
    const session = await signInAs(email);
    const other = await signInAs(second);
    const link = (await createSignInLink(email))!;
    expect(await listLeads(session)).toHaveLength(1);

    expect(await change({ emails: [second] })).toBe("saved");
    await expect(listLeads(session)).rejects.toThrow(REFUSED);
    expect(await startSession(link.token)).toBeNull();
    expect(await createSignInLink(email)).toBeNull();
    expect(await listLeads(other)).toHaveLength(1);

    // Another dealer may have it now. The old session and link must not open that one.
    expect(await addDealer(admin, newDealer(email))).toBe("added");
    expect(await userOf(session)).toBeNull();
    expect(await startSession(link.token)).toBeNull();
    expect((await dealers().doc(dealerId).get()).exists).toBe(true);
  });

  it("refuses an email that signs in elsewhere, the admin's too, and saves nothing", async () => {
    const { before, now, change } = await dealerToEdit();
    const adminEmail = (await userOf(admin))!.email;
    for (const taken of [dealerA.email, adminEmail]) {
      expect(await change({ name: "Not saved", emails: [...before.emails, taken] })).toEqual({
        emailsTaken: [taken],
      });
    }
    expect(await now()).toEqual(before);
    expect(await userOf(dealerA.session)).toEqual({ email: dealerA.email, role: "dealer" });
    expect((await userOf(admin))?.role).toBe("admin");
  });

  it("cannot take off the email of the admin or of another dealer", async () => {
    const { dealerId, before } = await dealerToEdit();
    const adminEmail = (await userOf(admin))!.email;
    const madeUp = { ...before, emails: [...before.emails, adminEmail, dealerA.email] };
    expect(await changeDealer(admin, dealerId, madeUp, before)).toBe("saved");
    expect((await userOf(admin))?.role).toBe("admin");
    expect(await userOf(dealerA.session)).not.toBeNull();
  });

  it("does not undo what someone else changed since the form opened", async () => {
    const { before, now, change } = await dealerToEdit();
    expect(await change({ name: "Newer name", zipCodes: ["92501", "92553"] })).toBe("saved");
    // This form still shows the old name and ZIP codes.
    expect(await change({ zipCodes: ["92553", "92555"], languages: ["en", "es"] })).toBe("saved");
    expect(await now()).toEqual({
      ...before, name: "Newer name", zipCodes: ["92501", "92553", "92555"], languages: ["en", "es"],
    });
    expect(await change({ name: "Older name" })).toBe("changedMeanwhile");
    expect((await now()).name).toBe("Newer name");
  });

  it("always leaves one email, also when two people each take one off", async () => {
    const { email, second, now, change } = await dealerToEdit();
    const results = await Promise.all([change({ emails: [email] }), change({ emails: [second] })]);
    expect(results.sort()).toEqual(["changedMeanwhile", "saved"]);
    expect((await now()).emails).toHaveLength(1);
  });

  it("notices a name that another dealer has", async () => {
    const { dealerId, before } = await dealerToEdit();
    expect(await isNameUsed(admin, before.name.toUpperCase())).toBe(true);
    expect(await isNameUsed(admin, before.name, dealerId)).toBe(false);
  });
});

describe("the ZIP codes that only one dealer serves", () => {
  it("are those with no other active dealer", async () => {
    const [alone, shared, resting] = ["00001", "00002", "00003"];
    const dealer = await makePlainDealer("Serves three", [resting, shared, alone]);
    await makePlainDealer("Shares one", [shared]);
    const paused = await makePlainDealer("Rests", [resting]);
    await setPaused(admin, paused, true);

    expect(await onlyServedBy(admin, dealer)).toEqual([alone, resting]);
    expect(await onlyServedBy(admin, dealer, [alone, shared])).toEqual([alone]);
    expect(await onlyServedBy(admin, paused)).toEqual([]);
  });
});

describe("the admin's lead counts", () => {
  /** A dealer with leads that came in at these times. */
  async function dealerWithLeads(leads: { at: Date; status: "new" | "reached" }[]) {
    const id = await makePlainDealer("Counted", []);
    const sample = leadsOf(dealers().doc(dealerA.dealerId)).doc(dealerA.leadId);
    const data = (await sample.get()).data()!;
    const batch = database().batch();
    for (const { at, status } of leads) {
      batch.create(leadsOf(dealers().doc(id)).doc(), {
        ...data, status, createdAt: Timestamp.fromDate(at),
      });
    }
    await batch.commit();
    return id;
  }

  it.each([
    // Monday midnight in Southern California is an hour earlier in UTC in summer.
    ["winter", "2026-12-23T01:00:00Z", "2026-12-21T08:00:00Z"],
    ["summer", "2026-07-08T01:00:00Z", "2026-07-06T07:00:00Z"],
    ["the week the clocks change", "2026-11-04T01:00:00Z", "2026-11-02T08:00:00Z"],
  ])("start the week on Monday in Southern California, in %s", async (_, now, monday) => {
    const start = new Date(monday);
    const justBefore = new Date(start.getTime() - 1000);
    const id = await dealerWithLeads([
      { at: justBefore, status: "new" },
      { at: start, status: "new" },
      { at: new Date(now), status: "reached" },
    ]);
    // Exactly these, so nothing about the shoppers comes along.
    expect(await leadCounts(admin, [id], new Date(now))).toEqual([
      { thisWeek: 2, waiting: 2, waitingSince: justBefore, maybeMore: false },
    ]);
  });

  it("answer for each dealer, also one without leads", async () => {
    const at = new Date();
    const busy = await dealerWithLeads([{ at, status: "reached" }]);
    const idle = await dealerWithLeads([]);
    expect(await leadCounts(admin, [idle, busy])).toEqual([
      { thisWeek: 0, waiting: 0, waitingSince: null, maybeMore: false },
      { thisWeek: 1, waiting: 0, waitingSince: null, maybeMore: false },
    ]);
  });

  it("leave out the leads that someone answered, however old they are", async () => {
    const hour = (count: number) => new Date(Date.now() - count * 60 * 60 * 1000);
    const id = await dealerWithLeads([5, 4, 3, 2, 1].map((hours) => ({ at: hour(hours), status: "new" })));
    const { docs } = await leadsOf(dealers().doc(id)).orderBy("createdAt").get();
    const sentAt = Timestamp.now();
    const old = { cars: [MADE_UP_STOCK[0]], by: "text" as const, sentAt, sentBy: "a@example.com" };
    const offer = { ...old, id: "one", confirmed: { by: "a@example.com", at: sentAt } };
    const state = { status: "new" as const, badReason: null };
    const call = {
      before: state, after: state, call: "noAnswer" as const, undoes: null, by: "a@example.com", at: sentAt,
    };
    await docs[0].ref.update({ offers: [offer] });
    // The one sending that an old lead could have, which counts as sent.
    await docs[1].ref.update({ offer: old });
    await docs[2].ref.update({ history: [call] });
    // Not sent yet, as far as anyone said.
    await docs[3].ref.update({ offers: [{ ...offer, confirmed: null }] });
    const [counts] = await leadCounts(admin, [id]);
    expect(counts).toMatchObject({
      waiting: 2, waitingSince: docs[3].data().createdAt.toDate(), maybeMore: false,
    });
  });

  it("read only so many, and say when more may be waiting, and longer", async () => {
    const at = new Date();
    const id = await dealerWithLeads(Array.from({ length: 201 }, () => ({ at, status: "new" })));
    expect(await leadCounts(admin, [id])).toEqual([
      { thisWeek: 201, waiting: 200, waitingSince: at, maybeMore: true },
    ]);
  });
});

describe("what only the admin may do with dealers and counts", () => {
  it.each([
    ["a dealer", async () => dealerA.session],
    ["a signed-out visitor", async () => "made-up"],
    ["someone with an empty session", async () => ""],
  ])("is refused to %s", async (_, getSession) => {
    const session = await getSession();
    const { dealerId, before, now, change } = await dealerToEdit();
    await expect(change({ name: "Intruder" }, session)).rejects.toThrow(REFUSED);
    await expect(isNameUsed(session, "Test dealer")).rejects.toThrow(REFUSED);
    await expect(onlyServedBy(session, dealerId)).rejects.toThrow(REFUSED);
    await expect(leadCounts(session, [dealerId])).rejects.toThrow(REFUSED);
    expect(await now()).toEqual(before);
  });
});
