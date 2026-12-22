import { asSession, hashToken, newToken } from "@/database/database";

export type User = { email: string; role: "admin" | "dealer" };

/** The token for a new sign-in link, or null if this email should not get one. */
export async function createSignInLink(email: string): Promise<string | null> {
  const token = newToken();
  const { rows } = await asSession(null, (database) =>
    database.query<{ created: boolean }>(
      "select app.create_sign_in_link($1, $2) as created",
      [email, hashToken(token)],
    ),
  );
  return rows[0].created ? token : null;
}

/** Swaps a link's token for a new session. Null if the link was used or is too old. */
export async function startSession(linkToken: string): Promise<string | null> {
  const session = newToken();
  const { rows } = await asSession(null, (database) =>
    database.query<{ worked: boolean }>(
      "select app.use_sign_in_link($1, $2) as worked",
      [hashToken(linkToken), hashToken(session)],
    ),
  );
  return rows[0].worked ? session : null;
}

export async function endSession(session: string): Promise<void> {
  await asSession(session, (database) => database.query("select app.sign_out()"));
}

export async function userOf(session: string): Promise<User | null> {
  const { rows } = await asSession(session, (database) =>
    database.query<User>("select email, role from app.signed_in_user()"),
  );
  return rows[0] ?? null;
}
