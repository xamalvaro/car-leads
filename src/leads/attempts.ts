import { createHmac } from "node:crypto";
import { asSession } from "@/database/database";
import { requiredSetting } from "@/database/settings";

/** Hides who it is. The database address holds a password, so it works as the secret. */
function hash(who: string) {
  return createHmac("sha256", requiredSetting("DATABASE_URL")).update(who).digest("hex");
}

/**
 * Counts a request, and says whether it may go on. Many shoppers can share one
 * phone company address, so that limit is the wider one.
 */
export async function allowRequest(sender: string, contact: string): Promise<boolean> {
  const { rows } = await asSession(null, (database) =>
    database.query<{ allowed: boolean }>(
      `select case when app.allow_attempt($1, 20, '1 hour')
         then app.allow_attempt($2, 5, '1 day') else false end as allowed`,
      [hash(`sender ${sender}`), hash(`contact ${contact}`)],
    ),
  );
  return rows[0].allowed;
}
