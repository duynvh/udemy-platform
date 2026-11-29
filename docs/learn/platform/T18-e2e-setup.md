# Task

T18 — E2E setup. Task file: [tasks/platform/T18-e2e-setup.md](../../../tasks/platform/T18-e2e-setup.md). Spec: [SPEC-platform.md](../../../spec/SPEC-platform.md) (Testing Strategy: Playwright + axe-core in `frontend/e2e`).

# What I changed

| File | What it does |
|---|---|
| `frontend/package.json` | `@playwright/test` 1.65, `@axe-core/playwright` 4.14. Browsers installed with `npx playwright install chromium firefox` (user cache, not in Git). |
| `frontend/playwright.config.ts` | `testDir: "e2e"`; Chromium and Firefox; base URL `http://localhost:5173`; `webServer` runs `npm run dev` (reused locally); trace on first retry; HTML report. |
| `frontend/e2e/home.spec.ts` | 3 tests: shell and "API: ok" through the real stack; axe scan (WCAG 2.0–2.2 A/AA) has no serious or critical violations; first Tab focuses the skip link. |
| `frontend/e2e/layout.spec.ts` | 2 tests × 3 widths (375, 768, 1440 px): name and button on one line, no sideways scroll; header name and page heading start at the same x. |
| `frontend/tsconfig.json`, `eslint.config.js`, `.prettierignore` | `e2e` and the config are type-checked and linted; Playwright output folders are ignored. |

# The real problem

Unit tests in jsdom cannot see CSS, real network paths, or what a screen reader gets from the rendered page. T16 showed it: the header broke at phone width and was misaligned on desktop, and every unit test still passed. The project needs a few tests that drive a real browser through the real stack (Vite proxy → BFF → backend).

# Why this solution

- **`testDir: "e2e"`:** without it, Playwright collected `tests/setup.ts` (Vitest) and crashed. Vitest owns `tests/`, Playwright owns `e2e/`.
- **Two engines:** Chromium and Firefox render and compute accessible names differently; the same 9 tests run in both (18 runs).
- **axe with a filter on serious and critical:** blocks real barriers (contrast, missing names) without failing on advisory rules; the WCAG tags match the spec's AA target.
- **Layout guard by measurement, not screenshots:** line count, sideways scroll, and left-edge alignment are stable across machines and fonts; pixel baselines differ between Windows and the Linux CI.
- **Proved the guard works:** I narrowed `<main>` to `md` for one run; the desktop alignment test failed; I reverted it.
- **`reuseExistingServer` locally:** developers keep `npm run dev` running; CI starts a fresh server.
- **Trace on first retry:** a failing run keeps DOM snapshots, network, and console for debugging, without the cost on green runs.

# Production shape

- CI starts Compose, backend, and BFF, then runs `npm run e2e` with `CI=true` (2 retries, GitHub reporter) and uploads the HTML report and traces (T19).
- Login flows use a stored authenticated state (Playwright `storageState`) per role.
- Visual regression (screenshots) runs in one pinned Linux container so baselines are stable.
- The axe scan runs on each new page as part of its e2e test.

# Other possible approaches

1. Screenshot comparisons (`toHaveScreenshot`) for layout.
2. Mock the API in e2e (Playwright `route`) instead of the real stack.
3. Only Chromium.
4. Cypress instead of Playwright.

# Why I did not choose those alternatives

1. Baselines differ by OS and font rendering; Windows dev machines and Linux CI would fight.
2. The smoke test exists to prove the real path (proxy, BFF, backend); mocks belong in unit tests (MSW).
3. The spec and task ask for two engines; Firefox catches engine-specific bugs.
4. Not in the spec; Playwright supports several engines and parallel runs out of the box.

# Key concepts to learn

- **E2E vs unit:** e2e drives the built app in a real browser; few tests, high confidence, slower.
- **axe impact levels:** minor, moderate, serious, critical; this project blocks the last two.
- **`webServer`:** Playwright starts (or reuses) the app before tests and waits for the URL.
- **Trace viewer:** `npx playwright show-trace` replays a failed test step by step.
- **Mutation check:** break the code on purpose to see the test fail; a test that cannot fail proves nothing.

# Common mistakes

- No `testDir`: Playwright collects unit test files and fails with an unrelated error.
- Checking Prettier on generated reports (`playwright-report`, `test-results`).
- Waiting with fixed sleeps instead of web-first assertions (`await expect(locator).toHaveText(...)` retries).
- Running e2e without the stack and reading the failure as a UI bug ("API: unavailable" means the BFF or backend is down).
- Pixel screenshots as the only layout check across operating systems.

# Small example

```ts
const results = await new AxeBuilder({ page })
  .withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"])
  .analyze();
const blocking = results.violations.filter((v) => v.impact === "serious" || v.impact === "critical");
expect(blocking.map((v) => `${v.id}: ${v.help}`)).toEqual([]);
```

Verified end to end: with Compose, backend, and BFF running, `npm --prefix frontend run e2e` → 18 passed (Chromium and Firefox); mutation run (main width `md`) → 1 failed as expected, then reverted; `npm run lint`, `npm test`, `npm run build` pass.

# How to think about this next time

- Every bug that only a real browser shows deserves one e2e assertion that would have caught it.
- Prefer measurements (positions, line counts, accessible names) over pixels for layout checks.
- Prove a new test can fail before trusting a green run.
