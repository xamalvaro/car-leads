import { asSession, hashToken, newToken } from "@/database/database";

export type User = { email: string; role: "admin" | "dealer" };

/**
 * Makes a sign-in link, or null if this email should not get one. Send it only to
 * the email returned here: what was typed can be a look-alike of someone else's.
 */
export async function createSignInLink(
  typedEmail: string,
): Promise<{ email: string; token: string } | null> {
  const token = newToken();
  const { rows } = await asSession(null, (database) =>
    database.query<{ email: string | null }>(
      "select app.create_sign_in_link($1, $2) as email",
      [typedEmail, hashToken(token)],
    ),
  );
  const { email } = rows[0];
  return email === null ? null : { email, token };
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
