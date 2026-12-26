import { Timestamp } from "firebase-admin/firestore";
import { expect, it } from "vitest";
import { signInLinks } from "@/database/collections";
import { hashToken } from "@/database/database";
import { createSignInLink, linkWorks, startSession, userOf } from "@/signIn/signIn";
import { makeDealer } from "../madeUpPeople";

async function linkFor(email: string) {
  const link = await createSignInLink(email);
  if (!link) throw new Error("No link");
  return link.token;
}

it("signs in the person the link was made for", async () => {
  const { email } = await makeDealer();
  const session = await startSession(await linkFor(` ${email.toUpperCase()} `));
  expect(await userOf(session!)).toEqual({ email, role: "dealer" });
});

it("goes to the saved email, not to a look-alike that was typed", async () => {
  const { email } = await makeDealer("Test dealer", "kim");
  // The Kelvin sign. In small letters it is a k, but it makes a different address.
  const lookAlike = email.replace("k", "\u212A");
  expect(lookAlike).not.toBe(email);
  expect((await createSignInLink(lookAlike))?.email).toBe(email);
});

it("works once", async () => {
  const link = await linkFor((await makeDealer()).email);
  // Looking does not use it up, because mail filters open links before people do.
  expect(await linkWorks(link)).toBe(true);
  expect(await linkWorks(link)).toBe(true);
  expect(await startSession(link)).not.toBeNull();
  expect(await linkWorks(link)).toBe(false);
  expect(await startSession(link)).toBeNull();
});

it("works once even when opened many times at the same moment", async () => {
  const link = await linkFor((await makeDealer()).email);
  const sessions = await Promise.all(Array.from({ length: 8 }, () => startSession(link)));
  expect(sessions.filter(Boolean)).toHaveLength(1);
});

it("lasts 15 minutes, and stops working when they are over", async () => {
  const { email } = await makeDealer();
  const link = await linkFor(email);
  const saved = signInLinks().doc(hashToken(link));

  const minutes = ((await saved.get()).data()!.expiresAt.toMillis() - Date.now()) / 60_000;
  expect(minutes).toBeGreaterThan(14);
  expect(minutes).toBeLessThanOrEqual(15);

  await saved.update({ expiresAt: Timestamp.now() });
  expect(await linkWorks(link)).toBe(false);
  expect(await startSession(link)).toBeNull();
});

it.each(["nobody@example.com", "", "no-at-sign", "a/b@example.com", "people/x@example.com/y", ".."])(
  "is not made for the unknown email %j",
  async (email) => expect(await createSignInLink(email)).toBeNull(),
);

it("cannot be made up", async () => {
  expect(await linkWorks("made-up")).toBe(false);
  expect(await startSession("made-up")).toBeNull();
});

it("is not made for someone who already has five that work", async () => {
  const { email } = await makeDealer();
  const links = await Promise.all(Array.from({ length: 8 }, () => createSignInLink(email)));
  expect(links.filter(Boolean)).toHaveLength(5);
});

it("is stored only as a hash", async () => {
  const link = await linkFor((await makeDealer()).email);
  const { docs } = await signInLinks().get();
  expect(docs.length).toBeGreaterThan(0);
  expect(JSON.stringify(docs.map((saved) => [saved.id, saved.data()]))).not.toContain(link);
});
