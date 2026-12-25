import { defineConfig, devices } from "@playwright/test";

const testUrl = process.env.STARTER_TEST_DATABASE_URL;
if (!testUrl || !process.env.STARTER_TEST_RUN?.startsWith("starter-pg-test-")) {
  throw new Error(
    "Use npm run test:e2e so Playwright runs against its own disposable PostgreSQL server.",
  );
}
// Give a second run at the same time its own TEST_PORT and --output folder.
const port = process.env.TEST_PORT || "3101";
const origin = `http://localhost:${port}`;

export default defineConfig({
  testDir: "./e2e",
  fullyParallel: false,
  forbidOnly: Boolean(process.env.CI),
  retries: process.env.CI ? 1 : 0,
  workers: 1,
  // Room for the longest tests, and for waiting out the sign-in limit.
  timeout: 60_000,
  // On GitHub, failures also show up on the page of the run.
  reporter: process.env.CI ? [["list"], ["github"]] : "list",
  // The app follows the language of the browser; the tests read Indonesian.
  use: { baseURL: origin, locale: "id-ID", trace: "retain-on-failure" },
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }],
  webServer: {
    command: `npm run start -- --port ${port}`,
    url: origin,
    reuseExistingServer: false,
    timeout: 60_000,
    env: {
      NODE_ENV: "production",
      BETTER_AUTH_URL: origin,
      DATABASE_URL: testUrl,
      MIGRATION_DATABASE_URL: testUrl,
    },
    gracefulShutdown: { signal: "SIGTERM", timeout: 5000 },
  },
});
