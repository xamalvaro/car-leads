import { mkdtemp, readdir, readFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import EmbeddedPostgres from "embedded-postgres";
import { PASSWORD } from "./addresses.mts";

const MIGRATIONS = join(import.meta.dirname, "../supabase/migrations");
const SEED = join(import.meta.dirname, "seed.sql");

/** Starts an empty Postgres, then adds the tables, access rules and made-up data. */
export async function startLocalDatabase(port: number) {
  const messages: string[] = [];
  const postgres = new EmbeddedPostgres({
    databaseDir: await mkdtemp(join(tmpdir(), "car-leads-database-")),
    port,
    password: PASSWORD,
    persistent: false,
    // Postgres refuses to run as root, which is who runs things in a cloud session.
    createPostgresUser: process.getuid?.() === 0,
    // The same on every computer, and it knows letters beyond a to z, as a hosted one does.
    initdbFlags: ["--encoding=UTF8", "--locale-provider=builtin", "--builtin-locale=C.UTF-8", "--locale=C"],
    onLog: (message) => messages.push(message),
    onError: (error) => messages.push(String(error)),
  });

  try {
    await postgres.initialise();
    await postgres.start();
    const owner = postgres.getPgClient();
    await owner.connect();
    for (const file of (await readdir(MIGRATIONS)).sort()) {
      await owner.query(await readFile(join(MIGRATIONS, file), "utf8"));
    }
    await owner.query(`alter role car_leads_app login password '${PASSWORD}'`);
    await owner.query(await readFile(SEED, "utf8"));
    await owner.end();
  } catch (error) {
    await postgres.stop();
    throw new Error(`The local database did not start.\n${messages.join("")}`, { cause: error });
  }
  return postgres;
}
