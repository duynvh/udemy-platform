import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { createMemoryRouter, RouterProvider } from "react-router";
import { describe, expect, it } from "vitest";
import { AppProviders } from "../../src/app/AppProviders";
import { appRoutes } from "../../src/app/router";

function renderAppAt(path: string) {
  const router = createMemoryRouter(appRoutes, { initialEntries: [path] });
  return render(
    <AppProviders>
      <RouterProvider router={router} />
    </AppProviders>,
  );
}

describe("AppShell", () => {
  it("AppShell_render_showsHeaderAndMain", () => {
    renderAppAt("/");

    const header = screen.getByRole("banner");
    expect(header).toContainElement(screen.getByRole("link", { name: "Course Marketplace" }));
    expect(header).toContainElement(screen.getByRole("searchbox", { name: "Search courses" }));
    expect(header).toContainElement(screen.getByRole("button", { name: "Log in" }));
    expect(screen.getByRole("main")).toBeInTheDocument();
  });

  it("AppShell_tabFirst_focusesSkipLink", async () => {
    const user = userEvent.setup();
    renderAppAt("/");

    await user.tab();

    const skipLink = screen.getByRole("link", { name: "Skip to content" });
    expect(skipLink).toHaveFocus();
    expect(skipLink).toHaveAttribute("href", "#main-content");
    expect(screen.getByRole("main")).toHaveAttribute("id", "main-content");
  });

  it("productNameLink_anyPage_pointsToHome", () => {
    renderAppAt("/somewhere");

    expect(screen.getByRole("link", { name: "Course Marketplace" })).toHaveAttribute("href", "/");
  });
});

describe("router", () => {
  it("router_rootPath_showsHomePage", () => {
    renderAppAt("/");

    expect(screen.getByRole("heading", { level: 1, name: "Find your next course" })).toBeVisible();
  });

  it("router_unknownPath_showsNotFoundPage", () => {
    renderAppAt("/no-such-page");

    expect(screen.getByRole("heading", { level: 1, name: "Page not found" })).toBeVisible();
    expect(screen.getByRole("link", { name: "Go to the home page" })).toHaveAttribute("href", "/");
  });
});
