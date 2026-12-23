import { readFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";

/** Where the site's log goes during browser tests. Sign-in links are written there. */
export const SERVER_LOG = join(tmpdir(), "car-leads-browser-tests.log");

/** A second copy of the site, with the income question switched on. */
export const INCOME_PORT = 3101;
export const INCOME_SITE = `http://localhost:${INCOME_PORT}`;
export const INCOME_SERVER_LOG = join(tmpdir(), "car-leads-browser-tests-income.log");

/** The last code texted to this mobile number, which here means written to the log. */
export async function textedCode(mobile: string, log = SERVER_LOG) {
  const lines = (await readFile(log, "utf8")).split("\n");
  const start = `Code for ${mobile}: `;
  return lines.findLast((line) => line.startsWith(start))!.slice(start.length);
}

/** The addresses of the sign-in links made for this email, oldest first. */
export async function signInLinks(email: string) {
  const lines = (await readFile(SERVER_LOG, "utf8")).split("\n");
  const start = `Sign-in link for ${email}: `;
  return lines.filter((line) => line.startsWith(start)).map((line) => line.slice(start.length));
}
