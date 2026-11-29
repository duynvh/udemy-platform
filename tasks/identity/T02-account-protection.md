# T02: Account protection and admin client

Phase 1 · Size M · Dependencies: T01

**Description:** Add the realm security settings of SPEC-identity: password policy, brute-force lockout, token lifetimes, OTP for privileged roles, event storage, and failed-login metrics. Add the `backend-admin` service-account client for the Keycloak Admin API.

**Acceptance criteria:**
- [ ] Password policy: `length(8) and notUsername and notEmail and passwordHistory(3)`.
- [ ] Brute force: on, `failureFactor` 5, wait 15 min (`maxFailureWaitSeconds` 900, permanent lockout off).
- [ ] Tokens: access 5 min, SSO idle 30 min, SSO max 12 h.
- [ ] Browser flow copy `marketplace-browser`: conditional OTP when the user has role `instructor`, `admin`, or `finance` ("Condition - user role"); set as the realm browser flow.
- [ ] Events: login and admin events stored. Keycloak metrics on (`KC_METRICS_ENABLED`, `KC_EVENT_METRICS_USER_ENABLED`); Prometheus scrapes Keycloak on the management port (no new host port).
- [ ] Client `backend-admin`: confidential, service account only, no standard flow; service-account roles: `realm-management` → `manage-users` only. Secret from `infra/.env` (`MARKETPLACE_BACKEND_ADMIN_CLIENT_SECRET`).

**Verification:**
- [ ] Keycloak recreated → healthy; realm import has no error in the log
- [ ] Manual: 6 wrong passwords for `student@local.test` → account locked; correct password refused for 15 min (criterion 3)
- [ ] Manual: password `short` refused on the "Update password" step after the email link (T01: with `verifyEmail` on, the password is set after verification) with the policy message
- [ ] `curl` client-credentials token for `backend-admin` → 200; `GET /admin/realms/marketplace/users` with it → 200; `GET /admin/realms/marketplace/clients` → 403
- [ ] Prometheus shows `keycloak_user_events_total{event="login_error"}` after a failed login

**Files:**
- `infra/keycloak/marketplace-realm.json`
- `infra/compose.yaml` (Keycloak metrics env, new secret placeholder)
- `infra/.env.example`
- `infra/observability/prometheus.yml`
