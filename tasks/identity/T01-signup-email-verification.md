# T01: Sign-up with email verification

Phase 1 · Size M · Dependencies: platform T07

**Description:** Turn on self-registration in the `marketplace` realm. Keycloak sends the verification email and the reset-password email through Mailpit. A custom login theme shows "Email already registered" for a duplicate email (US-1.1, US-1.4).

**Acceptance criteria:**
- [ ] Realm: `registrationAllowed`, `verifyEmail`, `resetPasswordAllowed`, `loginWithEmailAllowed` on; `registrationEmailAsUsername` on; `duplicateEmailsAllowed` off.
- [ ] SMTP: host `mailpit`, port `1025`, from `no-reply@marketplace.local`.
- [ ] Login theme `marketplace` (parent `keycloak.v2`) with `emailExistsMessage=Email already registered`; realm `loginTheme: marketplace`.
- [ ] Theme folder mounted read-only into the Keycloak container.

**Verification:**
- [ ] `podman compose -f infra/compose.yaml up -d --force-recreate keycloak` → healthy
- [ ] Manual: register a new email on `http://localhost:8180/realms/marketplace/account` → Mailpit (`http://localhost:8025`) shows the verification email; the link marks the email verified
- [ ] Manual: register the same email again → "Email already registered" (criterion 2)
- [ ] Manual: "Forgot password" sends a reset email to Mailpit

**Files:**
- `infra/keycloak/marketplace-realm.json`
- `infra/keycloak/themes/marketplace/login/theme.properties`
- `infra/keycloak/themes/marketplace/login/messages/messages_en.properties`
- `infra/compose.yaml` (theme volume)
