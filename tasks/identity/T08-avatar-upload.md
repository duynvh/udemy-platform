# T08: Avatar upload

Phase 4 · Size M · Dependencies: T07 · **Ask first:** AWS SDK v2 `s3` (presigner)

**Description:** `POST /api/v1/me/avatar-upload` returns a presigned PUT URL for bucket `public-assets`. The browser uploads directly to RustFS, then saves the key with `PUT /api/v1/me`.

**Acceptance criteria:**
- [ ] `AvatarStoragePort` + `S3AvatarStorageAdapter` (path-style, RustFS endpoint from config).
- [ ] Request `{ contentType, sizeBytes }`: only `image/jpeg`, `image/png`, `image/webp`; ≤ 2 MB; else 400 Problem Details.
- [ ] URL valid 5 min; signed with content type and length; key `avatars/<userId>/<random>.<ext>`.
- [ ] `PUT /api/v1/me` accepts `avatarKey` only with prefix `avatars/<caller id>/`.
- [ ] Profile page: file picker, upload, preview; `GET /api/v1/me` returns the public `avatarUrl`.

**Verification:**
- [ ] Service (`FakeAvatarStorage`): `requestAvatarUpload_gif_throwsRuleViolation`, `requestAvatarUpload_over2Mb_throwsRuleViolation`, `updateProfile_avatarKeyOfOtherUser_throwsRuleViolation`
- [ ] IT (RustFS Testcontainer or Compose RustFS): `presignedPut_uploadsObject_objectIsReadable`
- [ ] Vitest: `AvatarUpload_tooLarge_showsError`, `AvatarUpload_success_showsPreview`
- [ ] Manual: upload a PNG → avatar shows in the header menu

**Files:**
- `backend/marketplace-api/pom.xml`
- `backend/marketplace-api/src/main/java/com/marketplace/identity/application/port/out/AvatarStoragePort.java`
- `backend/marketplace-api/src/main/java/com/marketplace/identity/adapter/out/storage/S3AvatarStorageAdapter.java`
- `backend/marketplace-api/src/main/resources/application.yml`, `application-local.yml`
- `frontend/src/features/identity/AvatarUpload.tsx`
- Tests for each
