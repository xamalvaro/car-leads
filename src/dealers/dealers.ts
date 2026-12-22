import { DatabaseError } from "pg";
import { asSession } from "@/database/database";
import type { Language } from "@/language/language";
import type { NewDealer } from "./newDealer";

export type Dealer = {
  id: string;
  name: string;
  paused: boolean;
  zipCodes: string[];
  languages: Language[];
  emails: string[];
};

/** Every dealer, for the admin. */
export async function listDealers(session: string): Promise<Dealer[]> {
  const { rows } = await asSession(session, (database) =>
    database.query<Dealer>(
      `select id, name, paused,
         array(select zip_code from app.dealer_zip_codes
               where dealer_id = dealers.id order by zip_code) as "zipCodes",
         array(select language from app.dealer_languages
               where dealer_id = dealers.id order by language) as languages,
         array(select email from app.users
               where dealer_id = dealers.id order by email) as emails
       from app.dealers order by lower(name), created_at`,
    ),
  );
  return rows;
}

/** The signed-in dealer user's own dealer. */
export async function ownDealer(session: string): Promise<Pick<Dealer, "name" | "paused">> {
  const { rows } = await asSession(session, (database) =>
    database.query<Pick<Dealer, "name" | "paused">>(
      "select name, paused from app.dealers where id = app.signed_in_dealer_id()",
    ),
  );
  return rows[0];
}

/** Saves a dealer and the first person who signs in for it. */
export async function addDealer(
  session: string,
  dealer: NewDealer,
): Promise<"added" | "emailTaken"> {
  try {
    await asSession(session, async (database) => {
      const { rows } = await database.query<{ id: string }>(
        "insert into app.dealers (name) values ($1) returning id",
        [dealer.name],
      );
      const { id } = rows[0];
      await database.query(
        "insert into app.dealer_zip_codes (dealer_id, zip_code) select $1, unnest($2::text[])",
        [id, dealer.zipCodes],
      );
      await database.query(
        "insert into app.dealer_languages (dealer_id, language) select $1, unnest($2::text[])",
        [id, dealer.languages],
      );
      await database.query(
        "insert into app.users (email, role, dealer_id) values ($1, 'dealer', $2)",
        [dealer.email, id],
      );
    });
    return "added";
  } catch (error) {
    if (error instanceof DatabaseError && error.constraint === "users_email_key") {
      return "emailTaken";
    }
    throw error;
  }
}

/** Pauses a dealer, so it gets no new leads, or lets it get leads again. */
export async function setPaused(session: string, dealerId: string, paused: boolean) {
  const { rowCount } = await asSession(session, (database) =>
    database.query("update app.dealers set paused = $2 where id = $1", [dealerId, paused]),
  );
  if (rowCount !== 1) throw new Error("No such dealer, or not allowed to change it");
}
