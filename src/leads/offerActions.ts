"use server";

import { refresh } from "next/cache";
import { readSession } from "@/signIn/session";
import {
  confirmOffer, saveOffer, takeBackOffer, type AnswerOfferResult, type CheckedCar, type SaveOfferResult,
} from "./leads";
import { changeLead, type ChangeResult } from "./progress";
import type { LeadChange } from "./status";

async function sessionOrFail() {
  const session = await readSession();
  if (!session) throw new Error("Signed out");
  return session;
}

/** Records the cars before the salesperson's own phone or email sends them. */
export async function sendCars(
  leadId: string,
  cars: CheckedCar[],
  after: string | null,
): Promise<SaveOfferResult> {
  const result = await saveOffer(await sessionOrFail(), leadId, cars, after);
  refresh();
  return result;
}

export async function confirmCars(leadId: string, offerId: string): Promise<AnswerOfferResult> {
  const result = await confirmOffer(await sessionOrFail(), leadId, offerId);
  refresh();
  return result;
}

export async function takeBackCars(
  leadId: string,
  offerId: string,
  seenConfirmed: boolean,
): Promise<AnswerOfferResult> {
  const result = await takeBackOffer(await sessionOrFail(), leadId, offerId, seenConfirmed);
  refresh();
  return result;
}

/** Records a new lead status or a call, or takes the last one back. */
export async function recordChange(
  leadId: string,
  seen: number,
  change: LeadChange,
): Promise<ChangeResult> {
  const result = await changeLead(await sessionOrFail(), leadId, seen, change);
  refresh();
  return result;
}
