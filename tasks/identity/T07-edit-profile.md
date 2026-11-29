# T07: Edit profile

Phase 4 · Size M · Dependencies: T06 · **Ask first:** `react-hook-form`, `zod`, `@hookform/resolvers`

**Description:** `PUT /api/v1/me` updates the profile (US-1.6). Page `/account/profile` shows a form with client and server validation.

**Acceptance criteria:**
- [ ] Domain rules: displayName 1–60, headline ≤ 80, bio ≤ 2000 (after trim); violation → `ProfileRuleViolationException` with the field and limit.
- [ ] `UpdateMyProfileUseCase` updates only the caller's profile (subject from the token).
- [ ] `PUT /api/v1/me` → 200 profile; invalid → 400 Problem Details with field errors.
- [ ] Orval client regenerated from `target/openapi.json` (no manual edit in `generated/`).
- [ ] `/account/profile`: React Hook Form + Zod with the same limits; server field errors shown on the fields; success message.

**Verification:**
- [ ] Domain: `updateProfile_displayNameTooLong_throwsRuleViolation`, `updateProfile_blankDisplayName_throwsRuleViolation`, `updateProfile_validFields_trimsAndStores`
- [ ] Web slice: `putMe_invalidBody_returns400WithFieldErrors`, `putMe_valid_returns200`
- [ ] Vitest: `ProfilePage_tooLongDisplayName_showsError`, `ProfilePage_save_showsSuccess`, `ProfilePage_serverFieldError_showsOnField`
- [ ] `./mvnw verify`, `npm --prefix frontend test`, `lint` pass

**Files:**
- `backend/marketplace-api/src/main/java/com/marketplace/identity/**` (domain rule, use case, controller)
- `frontend/src/features/identity/ProfilePage.tsx`, `profileSchema.ts`
- `frontend/src/shared/api/generated/**` (regenerated only)
- `frontend/tests/features/identity/**`
