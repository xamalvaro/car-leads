import { asSession } from "@/database/database";
import type { Language } from "@/language/language";

export type MatchedDealer = { id: string; name: string };

/**
 * The dealers who serve this ZIP code in this language, the one who has waited
 * longest for a lead first. Paused dealers never match.
 */
export async function matchDealers(
  zipCode: string,
  language: Language,
): Promise<MatchedDealer[]> {
  const { rows } = await asSession(null, (database) =>
    database.query<MatchedDealer>("select id, name from app.match_dealers($1, $2)", [
      zipCode,
      language,
    ]),
  );
  return rows;
}
