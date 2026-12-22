import { defineConfig } from "@playwright/test";
import { PORTS, siteAddress } from "./database/addresses.mts";
import { SERVER_LOG } from "./tests/browser/serverLog";

const PORT = 3100;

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
    {
      name: "phone",
      use: { viewport: { width: 320, height: 700 }, hasTouch: true, isMobile: true },
    },
    { name: "computer", use: { viewport: { width: 1280, height: 800 } } },
  ],
  webServer: [
    {
      command: `node database/start.mts ${PORTS.browserTests}`,
      wait: { stdout: /Local database ready/ },
      // Time to stop Postgres and delete its files.
      gracefulShutdown: { signal: "SIGTERM", timeout: 5000 },
    },
    {
      command: `npm run start -- --port ${PORT} > "${SERVER_LOG}"`,
      url: `http://localhost:${PORT}/en`,
      reuseExistingServer: false,
      env: {
        DATABASE_URL: siteAddress(PORTS.browserTests),
        SITE_ADDRESS: `http://localhost:${PORT}`,
        SIGN_IN_LINKS: "log",
      },
    },
  ],
});
