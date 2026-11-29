import { render, screen } from "@testing-library/react";
import { http, HttpResponse } from "msw";
import { describe, expect, it } from "vitest";
import { apiServer } from "./test/setup";
import { App } from "./App";

describe("App", () => {
  it("render_initialLoad_showsAppHeading", () => {
    render(<App />);

    expect(
      screen.getByRole("heading", { level: 1, name: "Course Marketplace" }),
    ).toBeInTheDocument();
  });
});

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
