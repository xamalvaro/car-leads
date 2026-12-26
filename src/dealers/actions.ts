"use server";

import { refresh } from "next/cache";
import { readSession } from "@/signIn/session";
import { addDealer, changeDealer, isNameUsed, onlyServedBy, setPaused } from "./dealers";
import { changesTo, checkDealer, type DealerDetails, type Problem, type Typed } from "./newDealer";

/** What the admin should know before something is saved. Seeing it once is enough. */
export type Warnings = {
  /** Another dealer has this name. */
  usedName: string | null;
  /** ZIP codes that would have no active dealer left. After saving, the ones that have none. */
  emptyZipCodes: string[];
};

export type SaveDealerResult = {
  saved: boolean;
  /** The emails as they were saved. */
  emails: string[];
  problems: Problem[];
  warnings: Warnings;
};

const NO_WARNINGS: Warnings = { usedName: null, emptyZipCodes: [] };

const refused = (...problems: Problem[]): SaveDealerResult => ({
  saved: false, emails: [], problems, warnings: NO_WARNINGS,
});

const savedWith = ({ emails }: DealerDetails, emptyZipCodes: string[] = []): SaveDealerResult => ({
  saved: true, emails, problems: [], warnings: { ...NO_WARNINGS, emptyZipCodes },
});

/** The session goes along to the database, which refuses anyone but the admin. */
async function sessionOrFail() {
  const session = await readSession();
  if (!session) throw new Error("Signed out");
  return session;
}

/** Adds a dealer. `seen` is what the admin was warned about when pressing again. */
export async function submitNewDealer(typed: Typed, seen: Warnings): Promise<SaveDealerResult> {
  const session = await sessionOrFail();
  const { dealer, problems } = checkDealer(typed);
  if (!dealer) return refused(...problems);

  if (dealer.name !== seen.usedName && (await isNameUsed(session, dealer.name))) {
    return { ...refused(), warnings: { ...NO_WARNINGS, usedName: dealer.name } };
  }
  const result = await addDealer(session, dealer);
  if (result !== "added") return refused({ name: "emailsTaken", wrong: result.emailsTaken });
  refresh();
  return savedWith(dealer);
}

/** Saves what changed since the form opened, when the dealer was as in `before`. */
export async function submitChanges(
  dealerId: string,
  before: DealerDetails,
  typed: Typed,
  seen: Warnings,
): Promise<SaveDealerResult> {
  const session = await sessionOrFail();
  const { dealer, problems } = checkDealer(typed);
  if (!dealer) return refused(...problems);

  const { name, zipCodes } = changesTo(before, dealer);
  const usedName = name !== null && (await isNameUsed(session, name, dealerId)) ? name : null;
  const emptyZipCodes = zipCodes.removed.length
    ? await onlyServedBy(session, dealerId, zipCodes.removed)
    : [];
  if (
    (usedName && usedName !== seen.usedName) ||
    emptyZipCodes.some((zip) => !seen.emptyZipCodes.includes(zip))
  ) {
    return { ...refused(), warnings: { usedName, emptyZipCodes } };
  }

  const result = await changeDealer(session, dealerId, before, dealer);
  if (result === "changedMeanwhile") {
    refresh();
    return refused({ name: result });
  }
  if (result !== "saved") return refused({ name: "emailsTaken", wrong: result.emailsTaken });
  refresh();
  return savedWith(dealer, emptyZipCodes);
}

/**
 * Pauses or resumes a dealer. Before a pause that leaves ZIP codes without an active
 * dealer, it only answers with those, until the admin has `seen` them. After it, it says
 * which ones have none.
 */
export async function changePaused(
  dealerId: string,
  paused: boolean,
  seen: string[],
): Promise<{ saved: boolean; emptyZipCodes: string[] }> {
  const session = await sessionOrFail();
  const emptyZipCodes = paused ? await onlyServedBy(session, dealerId) : [];
  if (emptyZipCodes.some((zip) => !seen.includes(zip))) return { saved: false, emptyZipCodes };
  await setPaused(session, dealerId, paused);
  refresh();
  return { saved: true, emptyZipCodes };
}
