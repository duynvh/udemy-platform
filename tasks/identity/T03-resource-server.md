# T03: Backend resource server

Phase 2 · Size M · Dependencies: T02 · **Ask first:** `spring-boot-starter-oauth2-resource-server`, `spring-security-test`

**Description:** The backend validates the Keycloak JWT on every `/api/**` request (SPEC-bff-gateway, "Backend side"). It checks issuer and audience and maps `realm_access.roles` to `ROLE_*` authorities. Errors are Problem Details.

**Acceptance criteria:**
- [ ] Issuer `http://localhost:8180/realms/marketplace`; keys from the configured JWK set URI; audience `marketplace-api` required.
- [ ] `realm_access.roles` → `ROLE_student`, `ROLE_instructor`, … (converter in `shared/adapter/in/web`).
- [ ] `GET /api/v1/ping` stays public; every other `/api/**` needs a token. Actuator port unchanged.
- [ ] No token → 401 Problem Details; missing role → 403 Problem Details. Stateless; no session, no CSRF (the BFF does CSRF).
- [ ] Shared Keycloak `GenericContainer` in `TestcontainersConfiguration` with the realm file mounted.

**Verification** (Maven in `backend/`):
- [ ] Unit: `convert_realmRoles_prefixesRoleAuthorities`, `convert_noRealmAccess_returnsNoAuthorities`
- [ ] Web slice: `protectedPath_noToken_returns401ProblemDetail`, `protectedPath_wrongAudience_returns401`, `ping_noToken_returns200`
- [ ] IT: `protectedPath_keycloakToken_isAccepted` (token from the Keycloak container)
- [ ] `./mvnw verify` passes

**Files:**
- `backend/marketplace-api/pom.xml`
- `backend/marketplace-api/src/main/java/com/marketplace/shared/adapter/in/web/SecurityConfiguration.java`
- `backend/marketplace-api/src/main/java/com/marketplace/shared/adapter/in/web/KeycloakRoleConverter.java`
- `backend/marketplace-api/src/main/resources/application.yml`, `application-local.yml`
- `backend/marketplace-api/src/test/java/com/marketplace/TestcontainersConfiguration.java`
- Tests next to the classes above
