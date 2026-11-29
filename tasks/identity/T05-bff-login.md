# T05: BFF login and token relay

Phase 3 · Size M · Dependencies: T04 · **Ask first:** `spring-boot-starter-oauth2-client` in `bff-gateway`

**Description:** Minimal login in the BFF (user decision: the `bff-gateway` plan adds the Valkey session, rate limits, CSP, and idle timeout later). Authorization Code + PKCE with client `bff-gateway`. The BFF relays `/api/**` with the access token. The browser gets only the session cookie and the CSRF cookie.

**Acceptance criteria:**
- [ ] `GET /oauth2/authorization/keycloak` starts the login; callback `/login/oauth2/code/keycloak`; then redirect to the web app.
- [ ] Session cookie `MKT_SESSION`: `HttpOnly`, `SameSite=Lax`, path `/` (in-memory session).
- [ ] `/api/**` relay adds `Authorization: Bearer <access token>` when a session exists and removes the `Cookie` header; anonymous requests relay without a token.
- [ ] `GET /bff/session` → `{ authenticated, userId, displayName, roles, emailVerified }` or `{ authenticated: false }`. No token in the body.
- [ ] CSRF: cookie `XSRF-TOKEN` (readable by JS); POST, PUT, PATCH, DELETE without matching `X-XSRF-TOKEN` → 403.
- [ ] `POST /logout` ends the session and does RP-initiated logout at Keycloak; redirect to `http://localhost:5173/`.
- [ ] Client secret from `infra/.env` (`MARKETPLACE_BFF_CLIENT_SECRET`).

**Verification** (Maven in `backend/`):
- [ ] Web slice: `relay_withSession_addsBearerHeader`, `relay_withSession_removesCookieHeader`, `session_anonymous_returnsAuthenticatedFalse`, `session_authenticated_hasNoTokenFields`, `put_withoutCsrfHeader_returns403`
- [ ] `GatewayRouteIT` still passes
- [ ] Manual: `http://localhost:8080/oauth2/authorization/keycloak` → log in as `student@local.test` → `http://localhost:8080/api/v1/me` returns 200

**Files:**
- `backend/bff-gateway/pom.xml`
- `backend/bff-gateway/src/main/java/com/marketplace/bff/security/BffSecurityConfiguration.java`
- `backend/bff-gateway/src/main/java/com/marketplace/bff/session/SessionController.java`
- `backend/bff-gateway/src/main/resources/application.yml`, `application-local.yml`
- Tests in `backend/bff-gateway/src/test/java/com/marketplace/bff/**`
