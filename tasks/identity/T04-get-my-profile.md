# T04: Get my profile

Phase 2 · Size M · Dependencies: T03

**Description:** First slice of the `identity` module: `UserProfile` domain, schema `identity`, JPA adapter, and `GET /api/v1/me`. The first authenticated request of a new subject creates the profile from the JWT claims.

**Acceptance criteria:**
- [ ] Package `com.marketplace.identity` with `domain`, `application/port/in|out`, `application/service`, `adapter/in/web`, `adapter/out/persistence` (Hexagonal rules pass).
- [ ] `UserProfile`: `userId` (JWT `sub`), `displayName`, `headline`, `bio`, `avatarKey`, `status` (`ACTIVE | SUSPENDED | DELETED`). No email column.
- [ ] Flyway `db/migration/identity/V2__user_profile.sql` creates schema `identity` and table `identity.user_profile`.
- [ ] `GetMyProfileUseCase`: profile missing → create from `sub` and `name`; duplicate insert from a parallel request is ignored.
- [ ] `GET /api/v1/me` → 200 `{ userId, displayName, headline, bio, avatarUrl, roles, emailVerified }`; roles and `emailVerified` from the token.
- [ ] Profile status `DELETED` or `SUSPENDED` → 403 Problem Details.

**Verification** (Maven in `backend/`):
- [ ] Domain: `create_fromClaims_isActiveWithDisplayName`, `create_blankName_usesFallbackDisplayName`
- [ ] Service (`FakeUserProfileRepository`): `getMyProfile_newSubject_createsProfile`, `getMyProfile_existingSubject_returnsStoredProfile`
- [ ] Persistence IT: `insertIfAbsent_sameSubjectTwice_keepsOneRow`
- [ ] Web slice: `getMe_withJwt_returnsProfileAndRoles`
- [ ] `ModularityTest` passes with the new module; `./mvnw verify` passes; JaCoCo ≥ 80 % on `domain` and `application`

**Files:**
- `backend/marketplace-api/src/main/java/com/marketplace/identity/**`
- `backend/marketplace-api/src/main/resources/db/migration/identity/V2__user_profile.sql`
- `backend/marketplace-api/src/test/java/com/marketplace/identity/**`
