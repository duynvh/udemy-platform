import { http, HttpResponse } from "msw";

/**
 * Handlers every test starts with: the calls that the app shell makes on every page.
 * A test overrides one with `apiServer.use(...)`; other requests still fail the test.
 */
export const defaultHandlers = [
  http.get("/api/v1/ping", () => HttpResponse.json({ status: "ok" })),
];
