# Task

T17 — API client generation. Task file: [tasks/platform/T17-api-client.md](../../../tasks/platform/T17-api-client.md). Spec: [SPEC-platform.md](../../../spec/SPEC-platform.md) (Tech stack: Orval; Security baseline: BFF, CSRF), [architecture.md](../../architecture.md) (Orval, TanStack Query).

# What I changed

| File | What it does |
|---|---|
| `backend/pom.xml`, `backend/marketplace-api/pom.xml` | springdoc-openapi 3.2.1 (`webmvc-api`, no Swagger UI), version managed in the parent. |
| `.../resources/application.yml` | Docs on the management port only (`/actuator/openapi`), stable key order, JSON as default response type. |
| `.../shared/adapter/in/web/PingController.java` | Method `ping()` renamed to `getPing()`: it becomes the operationId, so Orval generates `useGetPing`. |
| `.../test/.../OpenApiDocumentIT.java` | 2 tests: document on the management port contains `getPing`, and is written to `target/openapi.json`; API port gives 404 for both doc paths. |
| `frontend/orval.config.ts` | React Query hooks, fetch client, `apiFetch` as mutator, body type returned directly, "do not edit" header. |
| `frontend/src/shared/api/apiFetch.ts` | `credentials: "include"`, `X-XSRF-TOKEN` from the `XSRF-TOKEN` cookie on write methods, `ApiError` with Problem Details. |
| `frontend/src/shared/api/generated/` | Generated client and model (committed; see below). |
| `frontend/src/app/router.tsx` | Home page shows "API: checking…", "API: ok", or "API: unavailable" in a `status` live region. |
| `frontend/tests/shared/api/apiFetch.test.ts` | 7 tests: CSRF header on POST only and only with a cookie, credentials, JSON body, 204, Problem Details error. |
| `frontend/tests/app/HomePage.test.tsx` | 2 tests (MSW): ping ok → "API: ok"; ping 503 twice → "API: unavailable". |
| `frontend/tests/mswHandlers.ts`, `tests/setup.ts` | Default MSW handler for the ping, so every page test starts with the calls the shell makes. |
| `frontend/tsconfig.json` | Includes `orval.config.ts` (type-aware lint needs it in a project). |

# The real problem

Hand-written API calls drift from the backend: a renamed field breaks the page at runtime, not at build time. The frontend also must send the session cookie and the CSRF token on every write, the same way, everywhere. One forgotten header is a security hole or a broken form.

# Why this solution

- **Contract from the running code:** springdoc reads the real controllers, so the document cannot drift from the code.
- **Export in an integration test, not the springdoc Maven plugin (user decision):** the plugin downloads from a running app, so `verify` would need the Compose stack and free ports 8090/8091. The test runs in the existing Testcontainers context, works in CI, and also proves the docs are not on the API port.
- **Management port only:** the contract shows every endpoint, including future admin ones; it is not public information.
- **One mutator (`apiFetch`):** cookie, CSRF, and error handling live in one tested function; generated code cannot skip them.
- **`includeHttpResponseReturnType: false`:** hooks return `PingResponse`, not `{ data, status, headers }`; non-2xx responses become `ApiError`, which TanStack Query treats as an error (with one retry for queries).
- **Generated code committed:** `npm ci && npm test && npm run build` works without Java. A change to the API shows as a reviewable diff in the generated files.
- **Default MSW handlers:** the home page now calls the API, so without a default handler every shell test would fail with "unhandled request".

# Production shape

- CI regenerates the client from the backend build and fails if the committed generated code differs (contract drift check, T19).
- The OpenAPI document gets title, version, and error responses (Problem Details schemas) from annotations or a customizer.
- The BFF sets the `XSRF-TOKEN` cookie (Spring Security `CookieCsrfTokenRepository`) and checks the header; `apiFetch` already sends it.
- Breaking API changes are detected with an OpenAPI diff tool in CI.

# Other possible approaches

1. springdoc Maven plugin (as the task text said).
2. Public `/v3/api-docs` on the API port.
3. Generated `{ data, status }` responses with error unions.
4. Do not commit generated code; generate in CI and before `npm test`.
5. Hand-written `fetch` calls with Zod validation.

# Why I did not choose those alternatives

1. Needs a running backend with real infrastructure during `verify`; collides with a dev backend on the same ports.
2. Exposes the full API surface publicly through the BFF.
3. Every call site would check `status`; TanStack Query's error state is the natural place for failures.
4. The frontend build would depend on a JDK and the backend build; reviewers would not see API changes.
5. Drifts from the backend and repeats work that the generator does.

# Key concepts to learn

- **OpenAPI operationId:** the stable name of an operation; generators turn it into function and hook names.
- **Mutator:** Orval's hook for a custom HTTP function used by all generated calls.
- **Double-submit CSRF token:** the server sets a cookie readable by JavaScript; the client copies it into a header; a cross-site attacker can send the cookie but cannot read it to set the header.
- **Problem Details (RFC 9457):** a JSON error format with `type`, `title`, `status`, `detail`.
- **Live region (`role="status"`):** screen readers announce changes, such as "API: ok" after loading.

# Common mistakes

- Expecting `springdoc.use-management-port` to keep the path `/v3/api-docs`: it serves `/actuator/openapi`, and the actuator exposure must include `openapi`.
- Leaving the default media type `*/*`: generators cannot tell the body is JSON.
- Adding the CSRF header to GET requests (needless) or sending it when no cookie exists (an empty token).
- Editing generated files: the next generation overwrites them; change the backend instead.
- A config file outside `tsconfig.json` with type-aware ESLint: "not found by the project service".
- Assuming generator options carry over between major versions: Orval 8 removed `prettier`.

# Small example

```ts
// orval.config.ts (excerpt)
override: {
  mutator: { path: "src/shared/api/apiFetch.ts", name: "apiFetch" },
  fetch: { includeHttpResponseReturnType: false },
},
```

```tsx
const ping = useGetPing();
const text = ping.isPending ? "API: checking…" : ping.isError ? "API: unavailable" : `API: ${ping.data.status ?? "unknown"}`;
```

Verified end to end: `./mvnw verify` (12 integration tests) writes `target/openapi.json`; `npm run api:generate`, `npm test` (18 passed), `npm run lint`, `npm run build`; with backend, BFF, and Vite running: `:8091/actuator/openapi` 200, `:8090/v3/api-docs` 404, `:8080/v3/api-docs` 404, `:8080/actuator/openapi` 404; Chrome at 1440 px and 375 px shows "API: ok" with no console messages.

# How to think about this next time

- Generate the contract from code, and the client from the contract; never hand-write both sides.
- Put cross-cutting HTTP rules (auth, CSRF, errors) in one function and test it directly.
- When a page starts calling the API, add a default test handler at the same time, or every page test breaks.
