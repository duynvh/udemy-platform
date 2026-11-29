# T11: Become instructor

Phase 5 · Size M · Dependencies: T09, T10, T06

**Description:** US-1.5. `POST /api/v1/me/instructor-role` adds the realm role `instructor`, stores the accepted terms version, and publishes `InstructorRoleGranted`. The BFF refreshes the token after a 2xx, so the new role shows without a new login. Page `/account/teach`.

**Acceptance criteria:**
- [ ] Role `student` required; body `{ "acceptedTermsVersion": "2026-11" }`; other version → 400 Problem Details.
- [ ] Flyway: column `instructor_terms_version` and `instructor_since` on `identity.user_profile`.
- [ ] Already instructor → 204, no second event (idempotent).
- [ ] BFF: after 2xx on `POST /api/v1/me/instructor-role`, refresh the authorized client (refresh-token grant) before the response.
- [ ] `/account/teach`: placeholder terms text, checkbox, "Become instructor" button; after success the session query is refetched and the menu shows "Instructor dashboard".

**Verification:**
- [ ] Service (`FakeIdentityProvider`, fake publisher): `becomeInstructor_student_addsRoleAndPublishesEvent`, `becomeInstructor_alreadyInstructor_isIdempotent`, `becomeInstructor_wrongTermsVersion_throwsRuleViolation`
- [ ] BFF web slice: `instructorRole_2xx_refreshesAuthorizedClient`, `instructorRole_4xx_doesNotRefresh`
- [ ] Vitest: `TeachPage_termsNotAccepted_buttonDisabled`, `TeachPage_success_refetchesSession`
- [ ] Manual: student becomes instructor → next `/api/v1/me` lists `instructor`; next login asks for OTP setup (criterion 4)

**Files:**
- `backend/marketplace-api/src/main/java/com/marketplace/identity/**`
- `backend/marketplace-api/src/main/resources/db/migration/identity/V3__instructor_terms.sql`
- `backend/bff-gateway/src/main/java/com/marketplace/bff/security/RoleRefreshFilter.java`
- `frontend/src/features/identity/TeachPage.tsx`
- Tests for each
