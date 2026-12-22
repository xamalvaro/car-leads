import { createHash, randomBytes } from "node:crypto";
import { Pool, type PoolClient } from "pg";
import { checkedDatabaseAddress, requiredSetting } from "./settings";

/** The secret half of a sign-in link or session. The database only gets its hash. */
export function newToken() {
  return randomBytes(32).toString("base64url");
}

export function hashToken(token: string) {
  return createHash("sha256").update(token).digest("hex");
}

let pool: Pool | undefined;

function connections() {
  if (!pool) {
    pool = new Pool({ connectionString: checkedDatabaseAddress(requiredSetting("DATABASE_URL")) });
    // Without this, losing an unused connection would stop the whole site.
    pool.on("error", (error) => console.error("Lost a database connection:", error.message));
  }
  return pool;
}

/**
 * Runs `work` as the person whose session this is, or as a signed-out visitor.
 * The database's access rules decide what they can see and change. Everything in
 * `work` is saved together, or not at all if it throws.
 */
export async function asSession<T>(
  session: string | null,
  work: (database: PoolClient) => Promise<T>,
): Promise<T> {
  const database = await connections().connect();
  let failed = true;
  try {
    await database.query("begin");
    // Taking the role here means the access rules cannot be skipped. If DATABASE_URL
    // is the owner's by mistake, they still apply, or the query is refused.
    await database.query(
      "select set_config('role', 'car_leads_app', true), set_config('app.session_hash', $1, true)",
      [session === null ? "" : hashToken(session)],
    );
    const result = await work(database);
    await database.query("commit");
    failed = false;
    return result;
  } finally {
    // After a failure, closing the connection undoes the work.
    database.release(failed);
  }
}
