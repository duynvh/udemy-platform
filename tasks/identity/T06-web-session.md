# T06: Web session and account menu

Phase 3 · Size M · Dependencies: T05

**Description:** The web app reads `/bff/session` on load. The header shows "Log in" for visitors and an account menu (display name, "Profile", "Teach", "Log out") for users. A 401 from the API sends the browser to the login.

**Acceptance criteria:**
- [ ] `shared/auth/useSession()` reads `/bff/session` with TanStack Query; no token is read or stored.
- [ ] Header: "Log in" link → `/oauth2/authorization/keycloak`; account menu for an authenticated user; "Log out" posts `/logout` with the CSRF header.
- [ ] `RequireSession` route guard for `/account/*`: anonymous → login redirect.
- [ ] `apiFetch`: 401 → redirect to `/oauth2/authorization/keycloak`.
- [ ] Menu shows "Instructor dashboard" when roles contain `instructor` (link target is a placeholder page until `authoring`).
- [ ] Layout passes the existing 375/768/1440 px e2e checks.

**Verification:**
- [ ] Vitest (MSW): `AccountMenu_anonymous_showsLogIn`, `AccountMenu_student_showsDisplayName`, `AccountMenu_instructor_showsInstructorDashboard`, `RequireSession_anonymous_redirectsToLogin`, `apiFetch_401_redirectsToLogin`
- [ ] `npm --prefix frontend test`, `lint`, `build` pass
- [ ] Manual (Chrome): log in → header shows "Local Student"; DevTools Application tab shows no token in local or session storage

**Files:**
- `frontend/src/shared/auth/useSession.ts`, `RequireSession.tsx`
- `frontend/src/app/AccountMenu.tsx`, `AppShell.tsx`, `router.tsx`
- `frontend/src/shared/api/apiFetch.ts`
- `frontend/tests/shared/auth/**`, `frontend/tests/app/AccountMenu.test.tsx`, `frontend/tests/mswHandlers.ts`
