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

/** The names of every dealer who can be matched right now, for the public list. */
export async function listDealerNames(): Promise<string[]> {
  const { rows } = await asSession(null, (database) =>
    database.query<{ name: string }>("select name from app.dealer_names()"),
  );
  return rows.map(({ name }) => name);
}
