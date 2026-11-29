// Vitest setup, loaded before every test file (vite.config.ts → test.setupFiles).
// - jest-dom matchers such as toBeInTheDocument()
// - MSW: tests answer HTTP calls with handlers; an unexpected request fails the test.
// - Testing Library: unmount rendered components after each test.
import "@testing-library/jest-dom/vitest";
import { cleanup } from "@testing-library/react";
import { setupServer } from "msw/node";
import { afterAll, afterEach, beforeAll } from "vitest";
import { defaultHandlers } from "./mswHandlers";

/** Shared MSW server. Example: `apiServer.use(http.get("/api/v1/ping", () => HttpResponse.json({ status: "ok" })))`. */
export const apiServer = setupServer(...defaultHandlers);

beforeAll(() => {
  apiServer.listen({ onUnhandledRequest: "error" });
});

afterEach(() => {
  cleanup();
  apiServer.resetHandlers();
});

afterAll(() => {
  apiServer.close();
});
