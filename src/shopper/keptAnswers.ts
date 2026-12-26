import { CAR_USES } from "@/cars/carUse";
import { isLanguage } from "@/language/language";
import { isZipCode, readTapped, type TappedAnswers } from "@/leads/newLead";
import type { DealerRequest } from "./dealerRequest";

const STORAGE_KEY = "answers";

type Kept = Pick<DealerRequest, "askIncome" | "carUse" | "zipCode" | "found"> & {
  details: TappedAnswers;
};

/**
 * Keeps the tapped answers and the ZIP code until this tab is closed. Never the name, the
 * mobile number, the email or the car they typed: `readTapped` leaves those out.
 */
export function keepAnswers({ askIncome, carUse, zipCode, found, details }: DealerRequest) {
  const kept: Kept = { askIncome, carUse, zipCode, found, details: readTapped(details) };
  try {
    sessionStorage.setItem(STORAGE_KEY, JSON.stringify(kept));
  } catch {
    // The browser blocks storage. The answers then last until a reload.
  }
}

export function forgetAnswers() {
  try {
    sessionStorage.removeItem(STORAGE_KEY);
  } catch {
    // The browser blocks storage, so nothing was kept.
  }
}

/** The answers from before a reload. Null if there are none, or they are damaged. */
export function keptAnswers(): Kept | null {
  try {
    const kept: Partial<Kept> | null = JSON.parse(sessionStorage.getItem(STORAGE_KEY) ?? "null");
    if (typeof kept?.askIncome !== "boolean") return null;
    return {
      askIncome: kept.askIncome,
      carUse: CAR_USES.find((use) => use === kept.carUse) ?? null,
      zipCode: isZipCode(kept.zipCode) ? kept.zipCode : "",
      found: isFound(kept.found) ? kept.found : null,
      details: readTapped(kept.details ?? {}),
    };
  } catch {
    return null;
  }
}

function isFound(found: Kept["found"] | undefined): found is NonNullable<Kept["found"]> {
  return (
    !!found && isLanguage(found.language) && found.dealers.every(({ id }) => typeof id === "string")
  );
}
