import { defineConfig } from "@playwright/test";

const PORT = 3100;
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
  webServer: {
    command: `npm run start -- --port ${PORT}`,
    url: `http://localhost:${PORT}/en`,
    reuseExistingServer: false,
  },
});
