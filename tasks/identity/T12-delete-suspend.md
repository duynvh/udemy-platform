# T12: Delete account and suspend user

Phase 5 · Size M · Dependencies: T09, T10, T06

**Description:** US-1.7 GDPR delete and the admin suspend action. `DELETE /api/v1/me` erases personal fields, deletes the Keycloak user, and publishes `UserDeleted`; the BFF ends the session. `SuspendUserUseCase` is exposed to `admin` through `identity.api.UserSuspensionApi` (no REST endpoint in this plan).

**Acceptance criteria:**
- [ ] Body `{ "confirmation": "DELETE" }`; other text → 400 Problem Details.
- [ ] Order: set `DELETED` and erase displayName, headline, bio, avatarKey → delete Keycloak user → publish `UserDeleted` → 202.
- [ ] Avatar object deleted from `public-assets`.
- [ ] BFF: after 2xx on `DELETE /api/v1/me`, invalidate the session and clear `MKT_SESSION`.
- [ ] `UserSuspensionApi.suspend(userId, reason)`: status `SUSPENDED`, Keycloak user disabled, `UserSuspended` published; only role `admin` may call the use case.
- [ ] `/account/delete`: typed confirmation "DELETE", then redirect to `/` as a visitor.

**Verification:**
- [ ] Domain: `delete_activeProfile_erasesPersonalFields`, `suspend_deletedProfile_throwsRuleViolation`
- [ ] Service: `deleteMyAccount_wrongConfirmation_throwsRuleViolation`, `deleteMyAccount_deletesProviderUserAndPublishesEvent`, `suspendUser_disablesProviderUserAndPublishesEvent`
- [ ] BFF web slice: `deleteMe_2xx_invalidatesSession`
- [ ] Vitest: `DeleteAccountPage_wrongText_buttonDisabled`, `DeleteAccountPage_success_redirectsHome`
- [ ] Manual: delete → login with the old credentials fails (criterion 5)

**Files:**
- `backend/marketplace-api/src/main/java/com/marketplace/identity/**` (use cases, `api/UserSuspensionApi.java`)
- `backend/bff-gateway/src/main/java/com/marketplace/bff/security/AccountDeletionLogoutFilter.java`
- `frontend/src/features/identity/DeleteAccountPage.tsx`
- Tests for each
