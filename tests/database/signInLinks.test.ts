import { afterAll, expect, it } from "vitest";
import { createSignInLink, startSession, userOf } from "@/signIn/signIn";
import { makeDealer } from "../madeUpPeople";
import { owner } from "./people";

afterAll(() => owner.end());

async function linkFor(email: string) {
  const link = await createSignInLink(email);
  if (!link) throw new Error("No link");
  return link;
}

it("signs in the person the link was made for", async () => {
  const { email } = await makeDealer(owner);
  const session = await startSession(await linkFor(` ${email.toUpperCase()} `));
  expect(await userOf(session!)).toEqual({ email, role: "dealer" });
});

it("works once", async () => {
  const link = await linkFor((await makeDealer(owner)).email);
  expect(await startSession(link)).not.toBeNull();
  expect(await startSession(link)).toBeNull();
});

it("works once even when opened many times at the same moment", async () => {
  const link = await linkFor((await makeDealer(owner)).email);
  const sessions = await Promise.all(Array.from({ length: 8 }, () => startSession(link)));
  expect(sessions.filter(Boolean)).toHaveLength(1);
});

it("lasts 15 minutes, and stops working when they are over", async () => {
  const { email } = await makeDealer(owner);
  const link = await linkFor(email);
  const thisUser = "user_id = (select id from app.users where email = $1)";

  const { rows } = await owner.query<{ minutes: number }>(
    `select extract(epoch from expires_at - now())::float / 60 as minutes
     from app.sign_in_links where ${thisUser}`,
    [email],
  );
  expect(rows[0].minutes).toBeGreaterThan(14);
  expect(rows[0].minutes).toBeLessThanOrEqual(15);

  await owner.query(`update app.sign_in_links set expires_at = now() where ${thisUser}`, [email]);
  expect(await startSession(link)).toBeNull();
});

it("is not made for an unknown email", async () => {
  expect(await createSignInLink("nobody@example.com")).toBeNull();
  expect(await startSession("made-up")).toBeNull();
});

it("is not made for someone who already has five that work", async () => {
  const { email } = await makeDealer(owner);
  const links = await Promise.all(Array.from({ length: 8 }, () => createSignInLink(email)));
  expect(links.filter(Boolean)).toHaveLength(5);
});

it("is stored only as a hash", async () => {
  const link = await linkFor((await makeDealer(owner)).email);
  const { rows } = await owner.query("select token_hash from app.sign_in_links");
  expect(rows.length).toBeGreaterThan(0);
  expect(JSON.stringify(rows)).not.toContain(link);
});
