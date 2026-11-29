import { render, screen } from "@testing-library/react";
import { http, HttpResponse } from "msw";
import { createMemoryRouter, RouterProvider } from "react-router";
import { describe, expect, it } from "vitest";
import { AppProviders } from "../../src/app/AppProviders";
import { appRoutes } from "../../src/app/router";
import { apiServer } from "../setup";

function renderHomePage() {
  const router = createMemoryRouter(appRoutes, { initialEntries: ["/"] });
  render(
    <AppProviders>
      <RouterProvider router={router} />
    </AppProviders>,
  );
}

describe("HomePage", () => {
  it("HomePage_pingOk_showsApiOk", async () => {
    apiServer.use(http.get("/api/v1/ping", () => HttpResponse.json({ status: "ok" })));

    renderHomePage();

    expect(await screen.findByText("API: ok")).toBeVisible();
  });

  it("HomePage_pingFails_showsApiUnavailable", async () => {
    // Two failures: the query client retries once before it reports the error.
    apiServer.use(http.get("/api/v1/ping", () => new HttpResponse(null, { status: 503 })));

    renderHomePage();

    expect(await screen.findByText("API: unavailable", {}, { timeout: 5000 })).toBeVisible();
  });
});
