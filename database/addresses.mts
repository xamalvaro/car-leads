/** Each use has its own port, so tests can run while you work. */
export const PORTS = { development: 54329, databaseTests: 54330, browserTests: 54331 };

/**
 * The settings that point the site at a local database. Firebase never connects a
 * project whose name starts with "demo-" to anything real.
 */
export function localDatabaseSettings(port: number) {
  return {
    FIRESTORE_EMULATOR_HOST: `127.0.0.1:${port}`,
    GCLOUD_PROJECT: "demo-car-leads",
    LIMITS_SECRET: "local",
  };
}
