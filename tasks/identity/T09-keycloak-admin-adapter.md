# T09: Keycloak admin adapter

Phase 5 · Size M · Dependencies: T02, T04

**Description:** `IdentityProviderPort` with `addRealmRole`, `disableUser`, `deleteUser`. `KeycloakAdminAdapter` calls the Keycloak Admin REST API with `RestClient` and a client-credentials token of `backend-admin`.

**Acceptance criteria:**
- [ ] Token cached until 30 s before expiry; secret from config (`MARKETPLACE_BACKEND_ADMIN_CLIENT_SECRET`).
- [ ] `addRealmRole(userId, role)` is idempotent (role already present → no error).
- [ ] `deleteUser` on a missing user → no error (idempotent).
- [ ] Keycloak 4xx/5xx → `IdentityProviderException` with status and user id (no token in the message).
- [ ] `FakeIdentityProvider` for service tests.

**Verification** (Maven in `backend/`):
- [ ] IT (Keycloak container with the realm file): `KeycloakAdminAdapterIT` — `addRealmRole_student_userHasInstructor`, `addRealmRole_twice_noError`, `disableUser_userCannotGetToken`, `deleteUser_missingUser_noError`
- [ ] `./mvnw verify` passes

**Files:**
- `backend/marketplace-api/src/main/java/com/marketplace/identity/application/port/out/IdentityProviderPort.java`
- `backend/marketplace-api/src/main/java/com/marketplace/identity/adapter/out/keycloak/KeycloakAdminAdapter.java`
- `backend/marketplace-api/src/main/resources/application.yml`, `application-local.yml`
- `backend/marketplace-api/src/test/java/com/marketplace/identity/adapter/out/keycloak/KeycloakAdminAdapterIT.java`
- `backend/marketplace-api/src/test/java/com/marketplace/identity/application/FakeIdentityProvider.java`
