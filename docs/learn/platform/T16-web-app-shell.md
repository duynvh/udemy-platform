# Task

T16 — Web app shell. Task file: [tasks/platform/T16-web-app-shell.md](../../../tasks/platform/T16-web-app-shell.md). Spec: [SPEC-platform.md](../../../spec/SPEC-platform.md) (Tech stack, Project Structure `frontend/src/app`, Success criterion 7).

# What I changed

| File | What it does |
|---|---|
| `frontend/package.json` | MUI 7.3 (+ Emotion), React Router 8.5, TanStack Query 5. |
| `frontend/src/app/theme.ts` | Light and dark color schemes; CSS variables with the `media` selector follow the system setting; buttons in sentence case. |
| `frontend/src/app/queryClient.ts` | `createQueryClient()`: queries retry once, mutations never. |
| `frontend/src/app/AppProviders.tsx` | `ThemeProvider`, `CssBaseline`, `QueryClientProvider`; one client per mounted app. |
| `frontend/src/app/AppShell.tsx` | Skip link, header (name link to `/`, search field placeholder, "Log in" button), `<main id="main-content">` with the routed page. |
| `frontend/src/app/router.tsx` | `appRoutes`: shell with home (index) and not-found (`*`) pages inline. |
| `frontend/src/main.tsx` | Browser router + providers. |
| `frontend/tests/app/AppShell.test.tsx` | 5 tests: header and main, first Tab focuses skip link, name link to `/`, home page, 404 page. |
| `frontend/tests/app/queryClient.test.ts` | 2 tests: query retry 1, mutation retry 0. |
| `frontend/tests/setup.ts`, `tests/setup.test.ts` | Vitest setup and MSW setup tests, moved out of `src/` (user decision, [delta spec](../../../spec/SPEC-frontend-test-layout.md)). |
| `frontend/vite.config.ts`, `tsconfig.json` | Vitest reads `tests/**/*.test.{ts,tsx}`; TypeScript and ESLint cover `tests`. |
| `spec/SPEC-frontend-test-layout.md` | Delta spec: unit tests in `frontend/tests/`, mirroring `src/`. |
| `frontend/index.html`, `public/favicon.svg` | Favicon; without it the browser logs a 404 error in the console. |

# The real problem

Every later page needs the same frame: theme, navigation, data cache, and an accessible layout. If each feature builds its own, the app gets inconsistent colors, several caches, and keyboard users who must Tab through the whole header on every page. The frame must exist before the first feature, and it must be tested so later changes do not break it.

# Why this solution

- **Routes as data (`appRoutes`):** `main.tsx` uses a browser router; tests use a memory router with the same routes, so tests render the real tree at any URL.
- **`AppProviders` shared by app and tests:** tests run with the real theme and cache, not a simplified copy.
- **CSS variables + `media` selector:** the browser applies the right scheme before React runs, so there is no flash of the light theme on a dark system.
- **Retry 1 for queries, 0 for mutations:** one retry hides a short network blip; retrying a mutation could pay or enroll twice.
- **Skip link as the first element, `<main tabIndex={-1}>`:** the link moves focus into the content; WCAG 2.4.1 (bypass blocks).
- **Landmark tests (`banner`, `main`, `searchbox`):** the tests query by role, the same way screen readers find things; a visual refactor that breaks semantics fails the test.
- **Manual check in a real browser:** no console messages, dark scheme follows the emulated system setting, first Tab shows the skip link. The browser found the favicon 404 that jsdom cannot see.

# Production shape

- Pages load lazily per route (`lazy` in the route object); the 500 kB chunk warning from `vite build` goes away when features split.
- The theme gets brand colors and typography from a design system; a user setting can override the system scheme.
- Query defaults add `staleTime` per data type; errors go to a global error boundary and Grafana Faro.
- The "Log in" button starts the BFF login flow; the header shows the user menu after login.

# Other possible approaches

1. React Router framework mode (file routes, Vite plugin).
2. `useMediaQuery('(prefers-color-scheme: dark)')` and two themes.
3. MUI 9 (newest).
4. Visually hidden skip link with a CSS class instead of MUI `sx`.

# Why I did not choose those alternatives

1. Adds server rendering and build conventions the SPA behind a BFF does not need.
2. Renders light first, then switches: a visible flash, and more code.
3. Spec fixes MUI 7; a delta spec can upgrade later.
4. Works too, but one styling system (MUI `sx`) is easier to keep consistent.

# Key concepts to learn

- **Data router:** routes defined as objects outside React; enables loaders and actions later.
- **Landmarks:** `banner` (header), `search`, `main`; assistive technology jumps between them.
- **Skip link:** a link to `#main-content` that appears on focus; it saves keyboard users many Tab presses.
- **Server state vs client state:** TanStack Query caches data owned by the server; React state holds UI-only data.
- **`prefers-color-scheme`:** the system setting that the browser exposes to CSS and JavaScript.

# Common mistakes

- Creating a `QueryClient` at module level and sharing it between tests: cached data leaks into the next test.
- Creating the browser router inside a component: it resets on every render.
- A skip link that is not the first focusable element (for example after a logo link).
- Testing by CSS class or text position instead of role and accessible name.
- Trusting jsdom for "no console errors": a missing favicon only shows in a real browser.
- Checking the layout at one width only. The first version looked fine at 1920 px but broke at 375 px (name and "LOG IN" wrapped, search placeholder cut) and was misaligned at 1440 px (full-width header, centered content). Fix: one `Container` width for header and main; search on its own row on phones (`flexWrap`, `order`, `flexBasis: 100%`); `noWrap` and `flexShrink: 0` on name and button.
- MUI's default uppercase buttons: Chrome computes the accessible name from the shown text, so screen readers announced "LOG IN". jsdom applies no CSS, so the unit test passed anyway. Fix: `textTransform: "none"` in the theme.

# Small example

```tsx
function renderAppAt(path: string) {
  const router = createMemoryRouter(appRoutes, { initialEntries: [path] });
  return render(
    <AppProviders>
      <RouterProvider router={router} />
    </AppProviders>,
  );
}
```

Verified end to end: `npm test` (9 passed), `npm run lint`, `npm run build`; `npm run dev` in Chrome at 375, 768, and 1440 px: header and content edges aligned, no wrapping, no console messages, accessible name "Log in", dark scheme with emulated dark system setting, first Tab shows "Skip to content".

# How to think about this next time

- Share the real providers and routes with tests; a test-only setup drifts from production.
- Check accessibility with roles in unit tests and with the keyboard in a real browser.
- Look at the browser console after every UI task; it shows problems no unit test sees.
- Check every UI change at a phone, a tablet, and a desktop width before calling it done. Layout bugs are invisible to jsdom; Playwright screenshots (T18) can guard them later.
