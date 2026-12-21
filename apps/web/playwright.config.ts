import { defineConfig, devices } from "@playwright/test";

/**
 * Runs against a running stack: Resana Core, vitrin-api and this app (docs/web.md). People sign up on
 * Core itself, so CORE_URL and MAILPIT_URL are needed. CHROME_PATH pins a browser in a sandbox.
 */
const launchOptions = process.env.CHROME_PATH
  ? { executablePath: process.env.CHROME_PATH, args: ["--no-sandbox", "--no-proxy-server"] }
  : {};

export default defineConfig({
  testDir: "./e2e",
  workers: 1,
  timeout: 90_000,
  reporter: [["list"]],
  use: {
    baseURL: process.env.BASE_URL ?? "http://localhost:3320",
    locale: "fa-IR",
    timezoneId: "Asia/Tehran",
    trace: "retain-on-failure",
    launchOptions,
  },
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"], viewport: { width: 1440, height: 900 } } }],
});
