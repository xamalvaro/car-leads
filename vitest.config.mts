import { defineConfig } from "vitest/config";
import { localDatabaseSettings, PORTS } from "./database/addresses.mts";

export default defineConfig({
  resolve: { tsconfigPaths: true },
  test: {
    include: ["tests/unit/**/*.test.ts", "tests/database/**/*.test.ts"],
    globalSetup: "tests/database/startDatabase.ts",
    // When many change one thing at the same moment, Firestore waits between its tries.
    testTimeout: 30_000,
    env: { ...localDatabaseSettings(PORTS.databaseTests), PHONE_CODES: "log" },
  },
});
