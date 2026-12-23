import { PORTS } from "../../database/addresses.mts";
import { startLocalDatabase } from "../../database/local.mts";

/** Gives the tests a fresh database, and removes it when they are done. */
export default async function startDatabase() {
  const database = await startLocalDatabase(PORTS.databaseTests);
  return () => database.stop();
}
