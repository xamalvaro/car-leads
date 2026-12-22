import { readFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";

/** Where the site's log goes during browser tests. Sign-in links are written there. */
export const SERVER_LOG = join(tmpdir(), "car-leads-browser-tests.log");

/** The addresses of the sign-in links made for this email, oldest first. */
export async function signInLinks(email: string) {
  const lines = (await readFile(SERVER_LOG, "utf8")).split("\n");
  const start = `Sign-in link for ${email}: `;
  return lines.filter((line) => line.startsWith(start)).map((line) => line.slice(start.length));
}
