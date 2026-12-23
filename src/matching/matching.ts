import { dealers, type DealerDocument } from "@/database/collections";
import type { Language } from "@/language/language";

export type MatchedDealer = { id: string };

/** Whether this dealer takes shoppers from this ZIP code in this language now. */
export function serves(dealer: DealerDocument, zipCode: string, language: Language): boolean {
  return (
    !dealer.paused && dealer.zipCodes.includes(zipCode) && dealer.languages.includes(language)
  );
}

/**
 * The dealers who serve this ZIP code in this language, the one who has waited
 * longest for a lead first. Paused dealers never match.
 */
export async function matchDealers(
  zipCode: string,
  language: Language,
): Promise<MatchedDealer[]> {
  const { docs } = await dealers().where("zipCodes", "array-contains", zipCode).get();
  return docs
    .map((document) => ({ id: document.id, dealer: document.data() }))
    .filter(({ dealer }) => serves(dealer, zipCode, language))
    .sort(
      (a, b) =>
        a.dealer.waitingSince.toMillis() - b.dealer.waitingSince.toMillis() ||
        (a.id < b.id ? -1 : 1),
    )
    .map(({ id }) => ({ id }));
}

/** The names of every dealer who can be matched right now, for the public list. */
export async function listDealerNames(): Promise<string[]> {
  const { docs } = await dealers().where("paused", "==", false).select("name").get();
  // Two dealers can share a name. It is listed once.
  const names = new Map(docs.map((document) => {
    const name: string = document.get("name");
    return [name.toLowerCase(), name];
  }));
  return [...names.values()].sort((a, b) => a.localeCompare(b, "en"));
}
