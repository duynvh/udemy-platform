import react from "@vitejs/plugin-react";
import { defineConfig } from "vitest/config";

// The BFF is the only backend the browser talks to (SPEC-platform, Local ports).
const BFF_URL = "http://localhost:8080";
const BFF_PATHS = ["/api", "/bff", "/oauth2", "/login", "/logout"];

export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    strictPort: true,
    // Same origin for the browser: the session cookie and XSRF token work without CORS.
    proxy: Object.fromEntries(BFF_PATHS.map((path) => [path, { target: BFF_URL }])),
  },
  test: {
    environment: "jsdom",
    setupFiles: ["./src/test/setup.ts"],
    include: ["src/**/*.test.{ts,tsx}"],
    restoreMocks: true,
  },
});
