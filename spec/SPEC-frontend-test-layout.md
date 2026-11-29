# Delta spec: frontend test layout

Status: implemented · Changes: [SPEC-platform.md](SPEC-platform.md) (Project Structure, Testing Strategy) · Decided: 2026-11-29 (user, during T16)

## Change

Frontend unit tests move out of `frontend/src/` into a separate folder `frontend/tests/` that mirrors `src/`.

| Item | Before (SPEC-platform) | After |
|---|---|---|
| Frontend unit test location | `frontend/src/**/*.test.tsx` | `frontend/tests/**/*.test.{ts,tsx}`, same sub-path as the code under test |
| Vitest setup file | `frontend/src/test/setup.ts` | `frontend/tests/setup.ts` |
| Example | `frontend/src/app/AppShell.test.tsx` | `frontend/tests/app/AppShell.test.tsx` tests `frontend/src/app/AppShell.tsx` |
| End to end | `frontend/e2e` | unchanged |

## Reason

`src/` holds only code that ships in the bundle. Test files and test helpers (MSW server, fakes) are in one place, so a reader of `src/` sees only production code, and build tools never pick up test code by mistake.

## Rules

- A test file has the path of its subject, with `src/` replaced by `tests/` and `.test` before the extension.
- Tests import the code under test with relative paths (`../../src/app/...`).
- Test-only helpers (fakes, render helpers) live under `frontend/tests/`, never under `src/`.
- `tsconfig.json` includes `tests`, so tests are type-checked and linted like production code.

## Affected tasks

- T15, T16: files moved (done).
- T17: `frontend/src/shared/api/apiFetch.test.ts` becomes `frontend/tests/shared/api/apiFetch.test.ts`.

## Acceptance

- `npm --prefix frontend test`, `run lint`, `run build` pass.
- No `*.test.*` file and no `src/test` folder under `frontend/src/`.
