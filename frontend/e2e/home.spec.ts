import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

// Smoke test through the real path: browser → Vite proxy → BFF → backend (needs the stack running).
test.describe("home page", () => {
  test("home_withStackRunning_showsShellAndApiOk", async ({ page }) => {
    await page.goto("/");

    const header = page.getByRole("banner");
    await expect(header.getByRole("link", { name: "Course Marketplace" })).toBeVisible();
    await expect(header.getByRole("searchbox", { name: "Search courses" })).toBeVisible();
    await expect(header.getByRole("button", { name: "Log in" })).toBeVisible();
    await expect(
      page.getByRole("heading", { level: 1, name: "Find your next course" }),
    ).toBeVisible();
    await expect(page.getByRole("status")).toHaveText("API: ok");
  });

  test("home_axeScan_hasNoSeriousOrCriticalViolations", async ({ page }) => {
    await page.goto("/");
    await expect(page.getByRole("status")).toHaveText("API: ok");

    const results = await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"])
      .analyze();
    const blocking = results.violations.filter(
      (violation) => violation.impact === "serious" || violation.impact === "critical",
    );

    expect(blocking.map((violation) => `${violation.id}: ${violation.help}`)).toEqual([]);
  });

  test("home_firstTab_focusesSkipLink", async ({ page }) => {
    await page.goto("/");

    await page.keyboard.press("Tab");

    await expect(page.getByRole("link", { name: "Skip to content" })).toBeFocused();
  });
});
