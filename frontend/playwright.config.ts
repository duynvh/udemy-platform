import { defineConfig, devices } from "@playwright/test";

// End-to-end tests (SPEC-platform, Testing Strategy). They run against the real stack:
// Podman Compose, backend (8090), and BFF (8080) must be running; Vite (5173) starts here if needed.
const BASE_URL = "http://localhost:5173";
const IS_CI = process.env.CI !== undefined;

export default defineConfig({
  // Only e2e/: Vitest owns tests/ (spec/SPEC-frontend-test-layout.md).
  testDir: "e2e",
  fullyParallel: true,
  forbidOnly: IS_CI,
  retries: IS_CI ? 2 : 1,
  reporter: IS_CI
    ? [["github"], ["html", { open: "never" }]]
    : [["list"], ["html", { open: "never" }]],
  use: {
    baseURL: BASE_URL,
    // A trace (DOM snapshots, network, console) only when a test fails once and is retried.
    trace: "on-first-retry",
  },
  projects: [
    { name: "chromium", use: { ...devices["Desktop Chrome"] } },
    { name: "firefox", use: { ...devices["Desktop Firefox"] } },
  ],
  webServer: {
    command: "npm run dev",
    url: BASE_URL,
    // Locally, a running `npm run dev` is reused; CI always starts a fresh server.
    reuseExistingServer: !IS_CI,
    timeout: 60_000,
  },
});
