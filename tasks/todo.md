# Todo: identity

Plan: [plan.md](plan.md) · Spec: [SPEC-identity.md](../spec/SPEC-identity.md) · Previous: [platform todo](platform/todo.md) (checkpoints open)

A task is done only when its learning note `docs/learn/identity/<task file name>` exists (template: [docs/learn/_template.md](../docs/learn/_template.md)).

## Phase 1: Realm
- [x] [T01 Sign-up with email verification](identity/T01-signup-email-verification.md) · note: [docs/learn/identity/T01-signup-email-verification.md](../docs/learn/identity/T01-signup-email-verification.md)
- [ ] [T02 Account protection and admin client](identity/T02-account-protection.md)
- [ ] **Checkpoint 1:** verification email in Mailpit · "Email already registered" · lockout after 6 failures · human review

## Phase 2: Backend auth
- [ ] [T03 Backend resource server](identity/T03-resource-server.md)
- [ ] [T04 Get my profile](identity/T04-get-my-profile.md)
- [ ] **Checkpoint 2:** `./mvnw verify` passes with a real Keycloak token · human review

## Phase 3: Browser login
- [ ] [T05 BFF login and token relay](identity/T05-bff-login.md)
- [ ] [T06 Web session and account menu](identity/T06-web-session.md)
- [ ] **Checkpoint 3:** web login works · `emailVerified: true` · no token in browser storage · human review

## Phase 4: Profile
- [ ] [T07 Edit profile](identity/T07-edit-profile.md)
- [ ] [T08 Avatar upload](identity/T08-avatar-upload.md)
- [ ] **Checkpoint 4:** profile form saves · avatar shows · human review

## Phase 5: Account lifecycle
- [ ] [T09 Keycloak admin adapter](identity/T09-keycloak-admin-adapter.md)
- [ ] [T10 Identity events to Kafka](identity/T10-identity-events.md)
- [ ] [T11 Become instructor](identity/T11-become-instructor.md)
- [ ] [T12 Delete account and suspend user](identity/T12-delete-suspend.md)
- [ ] [T13 Identity E2E](identity/T13-identity-e2e.md)
- [ ] **Checkpoint 5:** all 6 success criteria of SPEC-identity.md pass · human review
