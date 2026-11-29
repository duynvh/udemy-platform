# T10: Identity events to Kafka

Phase 5 · Size S · Dependencies: T04 · **Ask first:** `spring-modulith-events-kafka`; new event contract in `identity.api`

**Description:** Public event records `InstructorRoleGranted`, `UserSuspended`, `UserDeleted` in `identity.api`. `IdentityEventPublisher` port; the adapter publishes through the Spring Modulith outbox, externalized to topic `identity.user.v1`, key = userId.

**Acceptance criteria:**
- [ ] Records: `InstructorRoleGranted(userId, termsVersion, at)`, `UserSuspended(userId, reason, at)`, `UserDeleted(userId, at)`. No email or name.
- [ ] `@Externalized("identity.user.v1::#{userId()}")`; JSON with a type header.
- [ ] Event is stored in the outbox in the same transaction as the profile change.
- [ ] Topic `identity.user.v1` created on startup (local profile).

**Verification** (Maven in `backend/`):
- [ ] IT (Kafka Testcontainer): `publish_userDeleted_arrivesOnTopicWithUserIdKey`
- [ ] Modulith: `ModularityTest` passes; event types only in `identity.api`
- [ ] `./mvnw verify` passes

**Files:**
- `backend/marketplace-api/pom.xml`
- `backend/marketplace-api/src/main/java/com/marketplace/identity/api/*.java`
- `backend/marketplace-api/src/main/java/com/marketplace/identity/application/port/out/IdentityEventPublisher.java`
- `backend/marketplace-api/src/main/java/com/marketplace/identity/adapter/out/events/ModulithIdentityEventPublisher.java`
- `backend/marketplace-api/src/test/java/com/marketplace/identity/adapter/out/events/IdentityEventsIT.java`
