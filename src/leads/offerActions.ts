"use server";

import { refresh } from "next/cache";
import { readSession } from "@/signIn/session";
import { saveOffer, takeBackOffer, type CheckedCar, type SaveOfferResult } from "./leads";

async function sessionOrFail() {
  const session = await readSession();
  if (!session) throw new Error("Signed out");
  return session;
}

/** Records the cars as sent. The salesperson's own phone or email does the sending. */
export async function sendCars(leadId: string, cars: CheckedCar[]): Promise<SaveOfferResult> {
  const result = await saveOffer(await sessionOrFail(), leadId, cars);
  refresh();
  return result;
}

export async function takeBackCars(leadId: string) {
  await takeBackOffer(await sessionOrFail(), leadId);
  refresh();
}
