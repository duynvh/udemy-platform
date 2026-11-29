# Task

T15 — Web tooling. Task file: [tasks/platform/T15-web-tooling.md](../../../tasks/platform/T15-web-tooling.md). Spec: [SPEC-platform.md](../../../spec/SPEC-platform.md) (Tech stack, Commands, Local ports, Code Style, Testing Strategy).

# What I changed

| File | What it does |
|---|---|
| `frontend/package.json`, `package-lock.json` | React 19.3, Vite 7.3, TypeScript 5.9, ESLint 9, typescript-eslint 8, Prettier 3, Vitest 5, jsdom, Testing Library, MSW 2. Scripts `dev`, `build`, `test`, `lint`, `format`, `api:generate`, `e2e`. |
| `frontend/tsconfig.json` | `strict`, `noUncheckedIndexedAccess`, `exactOptionalPropertyTypes`, no emit (Vite builds). |
| `frontend/vite.config.ts` | Dev port 5173; proxy `/api`, `/bff`, `/oauth2`, `/login`, `/logout` → `http://localhost:8080`; Vitest with jsdom and one setup file. |
| `frontend/eslint.config.js` | Flat config: `strictTypeChecked`, `react-hooks`, `jsx-a11y` strict, `no-explicit-any` error; `eslint-config-prettier` last. |
| `frontend/.prettierrc.json`, `.prettierignore` | Print width 100; generated Orval code ignored. |
| `frontend/src/test/setup.ts` | jest-dom matchers, Testing Library cleanup, shared MSW server (`onUnhandledRequest: "error"`). |
| `frontend/index.html`, `src/main.tsx`, `src/App.tsx` | Minimal entry point; T16 replaces `App` with the MUI shell. |
| `frontend/src/App.test.tsx` | 3 tests: heading renders; MSW handler answers `fetch`; a request without handler fails. |
| `.gitignore` | Paths `web/...` corrected to `frontend/...`. |

# The real problem

Without strict tooling from the first file, a frontend collects `any`, unchecked array access, and missing `alt` texts, and nobody can remove them later without a big cleanup. Tests that call the real network are slow and flaky. The browser must also talk to one origin only (the BFF), or the session cookie and CSRF protection fail with CORS errors.

# Why this solution

- **Spec majors, newest minors:** the spec fixes Vite 7 and TypeScript 5.x; npm shows Vite 8 and TypeScript 7 as newest. I kept the spec majors and took the newest version inside each.
- **ESLint 9, not 10:** `eslint-plugin-jsx-a11y` 6.10 supports ESLint up to 9.
- **Vitest 5 + jest-dom 8:** Vitest 5 still accepts Vite 7; jest-dom 8 needs Vitest 5.
- **Type-aware lint (`projectService`):** rules such as `no-floating-promises` need type information; the project service finds the right tsconfig without a list of files.
- **Proxy in Vite:** the browser sees one origin (5173 in dev, the BFF in production), so cookies are first-party and no CORS setup exists to get wrong.
- **MSW with `onUnhandledRequest: "error"`:** a component that calls an endpoint the test did not plan for fails loudly, instead of hanging on a real network call.
- **Lint rules verified, not assumed:** a probe file with `any` and an `<img>` without `alt` failed lint with `no-explicit-any` and `jsx-a11y/alt-text`; the probes were deleted.

# Production shape

- `npm run build` output (`dist`) is served by the BFF or a CDN behind the same domain; there is no Vite dev server in production.
- CI runs `npm ci`, lint, test, build (T19); Renovate or Dependabot proposes version updates in small steps.
- Source maps go to the error tracker (Grafana Faro), not to the public bundle.

# Other possible approaches

1. Newest majors (Vite 8, TypeScript 7, ESLint 10).
2. `create-vite` template as the base.
3. Biome instead of ESLint + Prettier.
4. Jest instead of Vitest.
5. CORS on the BFF instead of a dev proxy.

# Why I did not choose those alternatives

1. Contradicts the approved spec; ESLint 10 also breaks `jsx-a11y`. A delta spec can raise the majors later.
2. Template has loose defaults (no type-aware lint, no a11y, no MSW); writing the few files directly is clearer.
3. No `jsx-a11y` equivalent with the same coverage, and not in the spec.
4. Needs a second transform setup; Vitest reuses the Vite config.
5. CORS with credentials is easy to misconfigure and weakens the cookie model.

# Key concepts to learn

- **`noUncheckedIndexedAccess`:** `array[i]` has type `T | undefined`, so missing elements must be handled.
- **Type-aware linting:** lint rules that use the TypeScript type checker (slower, much stronger).
- **Flat config:** ESLint's array-based config; later entries override earlier ones (Prettier config last).
- **MSW:** intercepts `fetch` at the network layer; tests use the same code path as production.
- **Dev proxy:** Vite forwards matching paths to another server, so the browser stays on one origin.

# Common mistakes

- Linting a probe through `--stdin`: the type-aware parser cannot find a file that is not on disk.
- Two probe files with the same base name (`x.ts`, `x.tsx`): TypeScript resolves only one module.
- Putting `eslint-config-prettier` before other configs: later style rules come back.
- Forgetting `cleanup()` and `resetHandlers()`: one test's DOM or handler leaks into the next.
- `npm install` in CI: use `npm ci` so the lockfile is the source of truth.

# Small example

```ts
// vite.config.ts
const BFF_PATHS = ["/api", "/bff", "/oauth2", "/login", "/logout"];
server: {
  proxy: Object.fromEntries(BFF_PATHS.map((path) => [path, { target: "http://localhost:8080" }])),
},
```

Verified end to end: `npm ci`, `npm run lint`, `npm test` (3 passed), `npm run build` (creates `frontend/dist`); with the BFF and backend running, `GET http://localhost:5173/api/v1/ping` → 200 `{"status":"ok"}` through the proxy.

# How to think about this next time

- Check peer dependencies before choosing versions: one plugin can cap a whole tool chain.
- Prove a lint rule is active with a failing probe; config typos fail silently.
- Make the test network strict from day one; loosening is easy, tightening later is not.
