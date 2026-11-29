# T13: Identity E2E

Phase 5 · Size M · Dependencies: T11, T12

**Description:** Playwright tests for the full identity path against the running stack (Compose, backend, BFF, Vite). They prove the success criteria of SPEC-identity end to end.

**Acceptance criteria:**
- [ ] Mailpit API helper reads the verification link (`http://localhost:8025/api/v1/messages`).
- [ ] Each test uses a new random email; no shared state between tests.
- [ ] Network capture: no response body or header contains `access_token`, `refresh_token`, or `id_token`; local and session storage hold no token.
- [ ] Axe check on `/account/profile`, `/account/teach`, `/account/delete`: no serious or critical violation.
- [ ] Tests tagged `@stack`; CI does not run them (CI has no Compose stack).

**Verification:**
- [ ] `npm --prefix frontend run e2e -- --grep @stack` passes:
  - `signUp_verifyEmail_meShowsEmailVerified` (criterion 1)
  - `signUp_existingEmail_showsEmailAlreadyRegistered` (criterion 2)
  - `login_sixWrongPasswords_accountLocked` (criterion 3)
  - `becomeInstructor_menuShowsInstructorDashboard` (criterion 4; OTP prompt at next login)
  - `deleteAccount_oldCredentialsFail` (criterion 5)
- [ ] Backend IT `meEndpoints_noPathTakesUserId` lists `/api/v1/me/**` mappings and finds no user-id path variable (criterion 6)
- [ ] Existing e2e tests still pass

**Files:**
- `frontend/e2e/identity.spec.ts`
- `frontend/e2e/support/mailpit.ts`
- `frontend/playwright.config.ts` (project or grep for `@stack`)
- `backend/marketplace-api/src/test/java/com/marketplace/identity/adapter/in/web/MeEndpointsIT.java`
