# Implementation Plan: identity

Source spec: [spec/SPEC-identity.md](../spec/SPEC-identity.md) · Capability map: [spec/capability-map.md](../spec/capability-map.md) · Previous plan: [platform](platform/plan.md)

## Overview

Let a visitor sign up, log in, edit the profile, become an instructor, and delete the account. Keycloak owns credentials and login. The `identity` module (`com.marketplace.identity`, schema `identity`) owns the profile and the actions that change roles or delete accounts.

Each task is in its own file in [`tasks/identity/`](identity/). The checklist is in [todo.md](todo.md).

## Architecture Decisions

- **Minimal BFF login in this plan (user decision).** The spec's success criteria need a browser login, and `bff-gateway` comes after `identity` in the build order. T05 adds OAuth2 login, token relay, `/bff/session`, logout, and the CSRF cookie with an in-memory session. The `bff-gateway` plan adds the Valkey session, rate limits, CSP, and the 30-minute idle rule.
- **Roles come from the token.** `/api/v1/me` reads roles and `emailVerified` from the JWT. After a role change the BFF must refresh the token (T11), so the next `/api/v1/me` shows the new role.
- **Keycloak Admin API through `RestClient`.** No Keycloak admin client library. The adapter uses client credentials of the `backend-admin` client (role `manage-users` only).
- **Keycloak in tests: plain `GenericContainer`.** Same image as Compose, realm file mounted. No extra Testcontainers library.
- **Profile creation is idempotent.** Two first requests of one new subject can arrive at the same time. The insert uses the subject as primary key and ignores a duplicate.
- **No endpoint takes a user id.** Every `/api/v1/me` path reads the subject from the token. This is the guard for success criterion 6.

## Dependency graph

### Level 1 — Phases

```mermaid
flowchart LR
    P1["P1 Realm<br/>T01-T02<br/>Sign-up, email, account protection"] --> P2["P2 Backend auth<br/>T03-T04<br/>JWT validation, GET /me"]
    P2 --> P3["P3 Browser login<br/>T05-T06<br/>BFF login, web session"]
    P3 --> P4["P4 Profile<br/>T07-T08<br/>Edit profile, avatar"]
    P3 --> P5["P5 Account lifecycle<br/>T09-T13<br/>Instructor, delete, suspend, E2E"]
```

### Level 2 — Phase 1: Realm

```mermaid
flowchart LR
    T01["T01 Sign-up and email<br/>Registration, Mailpit, theme message"] --> T02["T02 Account protection<br/>Password policy, lockout, OTP, admin client"]
```

### Level 2 — Phase 2: Backend auth

```mermaid
flowchart LR
    T02["T02 Account protection<br/>From Phase 1"] --> T03["T03 Resource server<br/>JWT, audience, role mapping"]
    T03 --> T04["T04 GET /api/v1/me<br/>Profile created on first request"]
```

### Level 2 — Phase 3: Browser login

```mermaid
flowchart LR
    T04["T04 GET /api/v1/me<br/>From Phase 2"] --> T05["T05 BFF login<br/>OAuth2 client, token relay, CSRF"]
    T05 --> T06["T06 Web session<br/>useSession, login and logout menu"]
```

### Level 2 — Phase 4: Profile

```mermaid
flowchart LR
    T06["T06 Web session<br/>From Phase 3"] --> T07["T07 Edit profile<br/>PUT /me, profile form"]
    T07 --> T08["T08 Avatar upload<br/>Presigned PUT to public-assets"]
```

### Level 2 — Phase 5: Account lifecycle

```mermaid
flowchart LR
    T06["T06 Web session<br/>From Phase 3"] --> T09["T09 Keycloak admin adapter<br/>Add role, disable, delete"]
    T06 --> T10["T10 Identity events<br/>Outbox to identity.user.v1"]
    T09 --> T11["T11 Become instructor<br/>Role, token refresh, teach page"]
    T10 --> T11
    T09 --> T12["T12 Delete and suspend<br/>GDPR delete, admin suspend"]
    T10 --> T12
    T11 --> T13["T13 Identity E2E<br/>Sign-up to instructor menu"]
    T12 --> T13
```

## Task List

### Phase 1: Realm
- [ ] [T01 Sign-up with email verification](identity/T01-signup-email-verification.md) — M
- [ ] [T02 Account protection and admin client](identity/T02-account-protection.md) — M

### Checkpoint 1: Realm
- [ ] Sign-up in the Keycloak login page sends a verification email to Mailpit (criterion 1, Keycloak part)
- [ ] Existing email shows "Email already registered" (criterion 2)
- [ ] Six wrong passwords lock the account for 15 minutes (criterion 3)
- [ ] Human review

### Phase 2: Backend auth
- [ ] [T03 Backend resource server](identity/T03-resource-server.md) — M
- [ ] [T04 Get my profile](identity/T04-get-my-profile.md) — M

### Checkpoint 2: Backend auth
- [ ] `./mvnw verify` passes with a real Keycloak token in an integration test
- [ ] Human review

### Phase 3: Browser login
- [ ] [T05 BFF login and token relay](identity/T05-bff-login.md) — M
- [ ] [T06 Web session and account menu](identity/T06-web-session.md) — M

### Checkpoint 3: Browser login
- [ ] Log in through the web app; the header shows the display name; `/api/v1/me` returns `emailVerified: true` (criterion 1)
- [ ] Browser storage holds no token
- [ ] Human review

### Phase 4: Profile
- [ ] [T07 Edit profile](identity/T07-edit-profile.md) — M
- [ ] [T08 Avatar upload](identity/T08-avatar-upload.md) — M

### Checkpoint 4: Profile
- [ ] Profile form saves; validation errors show per field; avatar shows after upload
- [ ] Human review

### Phase 5: Account lifecycle
- [ ] [T09 Keycloak admin adapter](identity/T09-keycloak-admin-adapter.md) — M
- [ ] [T10 Identity events to Kafka](identity/T10-identity-events.md) — S
- [ ] [T11 Become instructor](identity/T11-become-instructor.md) — M
- [ ] [T12 Delete account and suspend user](identity/T12-delete-suspend.md) — M
- [ ] [T13 Identity E2E](identity/T13-identity-e2e.md) — M

### Checkpoint 5: Complete
- [ ] All 6 success criteria in SPEC-identity.md pass
- [ ] Human review, then mark the spec `implemented`

## Parallel work

| Can run in parallel | Reason |
|---|---|
| T07–T08, T09, T10 | Profile, Keycloak adapter, and events do not share files |
| T11 and T12 | Different use cases; both use T09 and T10 |

Must be sequential: changes to `infra/keycloak/marketplace-realm.json` (T01 → T02) and to the BFF security setup (T05 → T11 → T12).

## Ask first (project rule: new dependencies, CI, event contracts)

| Task | Item | Why |
|---|---|---|
| T03 | `spring-boot-starter-oauth2-resource-server`, `spring-security-test` | JWT validation in the backend |
| T05 | `spring-boot-starter-oauth2-client` in `bff-gateway` | Authorization Code + PKCE, token relay |
| T07 | `react-hook-form`, `zod`, `@hookform/resolvers` | Spec names React Hook Form + Zod |
| T08 | AWS SDK v2 `s3` (presigner only) | Presigned PUT URL to RustFS |
| T10 | `spring-modulith-events-kafka`; new public event records in `identity.api` | Outbox to Kafka (`@Externalized`) |

## Risks and Mitigations

| Risk | Impact | Mitigation |
|---|---|---|
| Keycloak has no built-in "OTP for role X" required action | Medium | T02 uses a copy of the browser flow with "Condition - user role" and a conditional OTP step per privileged role. |
| Issuer differs between browser (`localhost:8180`) and containers | Medium | Compose already fixes `KC_HOSTNAME`; the backend validates issuer `http://localhost:8180/realms/marketplace` and fetches keys from the back channel URL. |
| Stale roles after "Become instructor" | Medium | T11 forces a token refresh in the BFF after a 2xx; IT checks the next `/api/v1/me`. |
| In-memory BFF session is lost on restart | Low | Accepted for this plan; the `bff-gateway` plan moves it to Valkey. |
| Keycloak container start time in IT (~15 s) | Low | One shared container per test JVM (`TestcontainersConfiguration`). |

## Open Questions

1. US-1.2 (Google login): no Google OAuth client for local tests (spec open question 1). Not in this plan until answered.
2. Instructor terms text: T11 uses a placeholder text with version `2026-11` (spec open question 2).
