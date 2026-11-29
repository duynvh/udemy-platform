import { http, HttpResponse } from "msw";
import { describe, expect, it } from "vitest";
import { apiServer } from "./setup";

describe("test setup", () => {
  it("fetch_withMswHandler_returnsStubbedResponse", async () => {
    apiServer.use(http.get("/api/v1/ping", () => HttpResponse.json({ status: "ok" })));

    const response = await fetch("/api/v1/ping");

    await expect(response.json()).resolves.toEqual({ status: "ok" });
  });

  it("fetch_withoutHandler_rejectsUnhandledRequest", async () => {
    await expect(fetch("/api/v1/unknown")).rejects.toThrow();
  });
});
