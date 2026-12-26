import { defineConfig } from "@playwright/test";
import { localDatabaseSettings, PORTS } from "./database/addresses.mts";
import { INCOME_PORT, INCOME_SITE, LOCKED_PORT, SERVER_LOG, SITE_PASSWORD } from "./tests/browser/serverLog";

const PORT = 3100;
const databaseSettings = localDatabaseSettings(PORTS.browserTests);
// The tests add their own dealers, and look at what was saved.
Object.assign(process.env, databaseSettings);

const phone = { hasTouch: true, isMobile: true };

// Runs against the real build: run `npm run build` first.
export default defineConfig({
  testDir: "tests/browser",
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  reporter: process.env.CI ? [["list"], ["html", { open: "never" }]] : "list",
  use: {
    baseURL: `http://localhost:${PORT}`,
    screenshot: "only-on-failure",
  },
  projects: [
    { name: "small phone", use: { ...phone, viewport: { width: 320, height: 640 } } },
    { name: "phone", use: { ...phone, viewport: { width: 390, height: 664 } } },
    { name: "tablet", use: { ...phone, viewport: { width: 768, height: 1024 } } },
    { name: "small laptop", use: { viewport: { width: 1024, height: 700 } } },
    { name: "computer", use: { viewport: { width: 1440, height: 900 } } },
  ],
  webServer: [
    {
      command: `node database/start.mts ${PORTS.browserTests}`,
      wait: { stdout: /Local database ready/ },
      // Time to stop the database and delete its files.
      gracefulShutdown: { signal: "SIGTERM", timeout: 10_000 },
    },
    {
      command: `npm run start -- --port ${PORT} > "${SERVER_LOG}"`,
      url: `http://localhost:${PORT}/en`,
      reuseExistingServer: false,
      env: {
        ...databaseSettings,
        SITE_OPEN: "on",
        SITE_ADDRESS: `http://localhost:${PORT}`,
        SIGN_IN_LINKS: "log",
      },
    },
    {
      // The same site with the income question switched on.
      command: `npm run start -- --port ${INCOME_PORT}`,
      url: `${INCOME_SITE}/en`,
      reuseExistingServer: false,
      env: {
        ...databaseSettings,
        SITE_OPEN: "on",
        INCOME_QUESTION: "on",
      },
    },
    {
      // The same site before it opens, behind its password.
      command: `npm run start -- --port ${LOCKED_PORT}`,
      port: LOCKED_PORT,
      reuseExistingServer: false,
      env: { ...databaseSettings, SITE_PASSWORD },
    },
  ],
});
