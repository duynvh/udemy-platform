# Task

T01 — Sign-up with email verification. Task file: [tasks/identity/T01-signup-email-verification.md](../../../tasks/identity/T01-signup-email-verification.md). Spec: [SPEC-identity.md](../../../spec/SPEC-identity.md) (Keycloak realm table, US-1.1, US-1.4, success criterion 2).

# What I changed

| File | What it does |
|---|---|
| `infra/keycloak/marketplace-realm.json` | `registrationAllowed`, `verifyEmail`, `resetPasswordAllowed` on; `loginTheme: marketplace`; `smtpServer` → `mailpit:1025`, from `no-reply@marketplace.local`. |
| `infra/keycloak/themes/marketplace/login/theme.properties` | Theme `marketplace`, parent `keycloak.v2`: same layout, only messages change. |
| `infra/keycloak/themes/marketplace/login/messages/messages_en.properties` | `emailExistsMessage=Email already registered`. |
| `infra/compose.yaml` | Theme folder mounted read-only; Keycloak waits for Mailpit to be healthy. |

# The real problem

A visitor must create an account alone, and the platform must know that the email belongs to that person before it sends receipts or password resets there. Without verification, anyone can register someone else's address. Keycloak does all of this; the task is to configure it, not to write sign-up code.

# Why this solution

- **Configuration in the realm file:** the realm in Git is the source; a new machine gets the same settings from `--import-realm`.
- **Mailpit as SMTP:** every email is caught locally and readable through its API (`/api/v1/search`), so the E2E test (T13) can click the link.
- **Theme with only a message file:** the smallest override; Keycloak upgrades keep their layout and styles.
- **One message key, proven:** I switched the realm to the default theme, submitted a duplicate email, and read Keycloak's base message file: the text "This email is already associated with an existing account." is `emailExistsMessage`. So the theme overrides only that key.

# Production shape

- A real SMTP relay with SPF, DKIM, and DMARC for the sender domain; TLS and authentication on.
- A branded email theme (HTML) next to the login theme, built and versioned like other front-end code.
- The realm is managed by a config tool (keycloak-config-cli or Terraform) on each deploy, not by a one-time import.
- CAPTCHA or rate limit on registration against bot sign-ups.

# Other possible approaches

1. Our own registration page in React that calls the Keycloak Admin API.
2. Password fields on the registration form (`always_set_password_on_register_form`).
3. Delete and re-import the local realm to apply the file changes.

# Why I did not choose those alternatives

1. We would own password handling and verification logic; the spec gives these to Keycloak.
2. Keycloak 26 asks for the password only after the email link is clicked when "Verify Email" is on. It calls this the safer default and the option is deprecated.
3. The delete call was blocked as destructive. I updated the running realm in place with the Admin API (`PUT /admin/realms/marketplace` with only the changed fields) and proved the file separately with a fresh throwaway container.

# Key concepts to learn

- **Realm import strategy `IGNORE_EXISTING`:** `--import-realm` creates a realm only if it does not exist. A changed file does nothing to an existing realm.
- **Required action:** a step a user must finish before login completes (`VERIFY_EMAIL`, `UPDATE_PASSWORD`).
- **Action token:** the signed link in the email; it carries the user id and the action, and it expires.
- **Theme inheritance:** `parent=keycloak.v2` reuses every template; a child theme overrides single files or message keys.

# Common mistakes

- Editing the realm file and expecting a container restart to apply it (see `IGNORE_EXISTING`).
- Thinking the registration form is broken because it has no password field: with `verifyEmail` on, the password comes after the email link.
- Overriding message keys by guess. Read `theme/base/login/messages/messages_en.properties` in `org.keycloak.keycloak-themes-<version>.jar`.
- Mounting the theme at `/opt/keycloak/themes` (hides nothing today, but blocks other themes later); mount one theme folder.
- The browser console shows `Cannot read properties of null (reading 'addEventListener')` on the registration page. It comes from Keycloak's own `keycloak.v2` script, which looks for a password field that is not there. It has no effect.

# Small example

Apply realm file changes to a running local Keycloak without deleting data (PowerShell, admin token from `admin-cli` in realm `master`):

```powershell
Invoke-RestMethod -Method Put http://localhost:8180/admin/realms/marketplace `
  -Headers @{ Authorization = "Bearer $token" } -ContentType 'application/json' `
  -Body '{"verifyEmail":true,"loginTheme":"marketplace"}'
```

Verified (Chrome, Compose stack): register `t01-signup@local.test` → "Email verification" page → Mailpit has "Verify email" from `no-reply@marketplace.local` → link → "Update password" → account console. Same email again → "Email already registered" (criterion 2). "Forgot Password?" → Mailpit has "Reset password". Fresh container with the realm file → `Realm 'marketplace' imported`, no error. The test user `t01-signup@local.test` stays in the local realm.

# How to think about this next time

- For a configured product (Keycloak), prove each setting in the running product; a valid JSON file is not proof.
- When a feature looks broken, first read the product's option description: here the "missing" password field was a deliberate security default.
- Keep a way to apply config to a running system and a way to prove the file from scratch; you need both.
