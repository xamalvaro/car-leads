"use server";

import { refresh } from "next/cache";
import { readSession } from "@/signIn/session";
import { addDealer, setPaused } from "./dealers";
import { checkNewDealer, readForm, type Problem, type Typed } from "./newDealer";

export type AddDealerResult = { added: boolean; problems: Problem[]; typed: Typed };

/** The session goes along to the database, which refuses anyone but the admin. */
async function sessionOrFail() {
  const session = await readSession();
  if (!session) throw new Error("Signed out");
  return session;
}

export async function submitNewDealer(
  _: AddDealerResult,
  form: FormData,
): Promise<AddDealerResult> {
  const session = await sessionOrFail();
  const typed = readForm(form);
  const { dealer, problems } = checkNewDealer(typed);
  if (!dealer) return { added: false, problems, typed };

  if ((await addDealer(session, dealer)) === "emailTaken") {
    return { added: false, problems: ["emailTaken"], typed };
  }
  refresh();
  return { added: true, problems: [], typed: readForm(new FormData()) };
}

export async function changePaused(dealerId: string, paused: boolean) {
  await setPaused(await sessionOrFail(), dealerId, paused);
  refresh();
}
