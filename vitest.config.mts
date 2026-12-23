import { defineConfig } from "vitest/config";
import { PORTS, siteAddress } from "./database/addresses.mts";

export default defineConfig({
  resolve: { tsconfigPaths: true },
  test: {
    include: ["tests/unit/**/*.test.ts", "tests/database/**/*.test.ts"],
    globalSetup: "tests/database/startDatabase.ts",
    env: { DATABASE_URL: siteAddress(PORTS.databaseTests), PHONE_CODES: "log" },
  },
});
