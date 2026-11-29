import { expect, test, type Locator } from "@playwright/test";

// Layout guard for the bugs found in T16 (jsdom applies no CSS, so unit tests cannot see them):
// header items wrapping, the page scrolling sideways, header and content edges not lining up.
const WIDTHS = [
  { name: "phone", width: 375 },
  { name: "tablet", width: 768 },
  { name: "desktop", width: 1440 },
] as const;

async function lineCount(element: Locator): Promise<number> {
  return element.evaluate((node) => {
    const lineHeight = Number.parseFloat(getComputedStyle(node).lineHeight);
    return Math.round(node.getBoundingClientRect().height / lineHeight);
  });
}

async function leftEdge(element: Locator): Promise<number> {
  const box = await element.boundingBox();
  expect(box, "element must be visible").not.toBeNull();
  return box?.x ?? Number.NaN;
}

for (const { name, width } of WIDTHS) {
  test.describe(`layout at ${name} width (${String(width)} px)`, () => {
    test.use({ viewport: { width, height: 800 } });

    test(`layout_${name}_headerFitsWithoutWrapping`, async ({ page }) => {
      await page.goto("/");
      const header = page.getByRole("banner");

      expect(await lineCount(header.getByRole("link", { name: "Course Marketplace" }))).toBe(1);
      expect(await lineCount(header.getByRole("button", { name: "Log in" }))).toBe(1);
      const scrollsSideways = await page.evaluate(
        () => document.documentElement.scrollWidth > document.documentElement.clientWidth,
      );
      expect(scrollsSideways).toBe(false);
    });

    test(`layout_${name}_headerAlignsWithContent`, async ({ page }) => {
      await page.goto("/");

      const nameLeft = await leftEdge(page.getByRole("link", { name: "Course Marketplace" }));
      const headingLeft = await leftEdge(page.getByRole("heading", { level: 1 }));

      expect(Math.abs(nameLeft - headingLeft)).toBeLessThanOrEqual(1);
    });
  });
}
