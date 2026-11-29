# Task

T13 — BFF skeleton. Task file: [tasks/platform/T13-bff-skeleton.md](../../../tasks/platform/T13-bff-skeleton.md). Spec: [SPEC-platform.md](../../../spec/SPEC-platform.md) (Gateway, Local ports, Security baseline, Success criteria 4 and 5), [architecture.md](../../architecture.md) (BFF pattern).

# What I changed

| File | What it does |
|---|---|
| `backend/pom.xml` | Module `bff-gateway`. |
| `backend/bff-gateway/pom.xml` | Gateway Server Web MVC, Actuator, Prometheus registry, OpenTelemetry starter; test: Boot test starter, WireMock 3.13.2 (standalone). |
| `.../bff/BffGatewayApplication.java` | Spring Boot entry point. |
| `.../bff/SecurityHeadersFilter.java` | `nosniff`, `strict-origin-when-cross-origin`, `DENY` on every response. |
| `.../resources/application.yml` | Route `/api/**` → `marketplace.backend-url` (`BACKEND_URL`, default `http://localhost:8090`); port 8080, Actuator 8081; same metrics, ECS logs, and sampling as the backend. |
| `.../resources/application-local.yml` | OTLP trace endpoint (Alloy). Tests use profile `test`: no export. |
| `.../test/.../GatewayRouteIT.java` | 3 tests with WireMock as backend: body relayed, `traceparent` sent to the backend, security headers on a relayed response and on a 404. |
| `infra/observability/prometheus.yml` | Scrape job `bff` at `devhost:8081`, label `service=bff-gateway`. |

# The real problem

The browser must have exactly one entry point. Later this point holds the login session and keeps tokens out of the browser. Before login exists, the path itself must work and be visible: a request must reach the backend, and one trace must show both hops. Without that, every later problem ("is it the BFF or the backend?") is guesswork.

# Why this solution

- **Gateway Server Web MVC (servlet, not WebFlux):** the same programming model as the backend; virtual threads give the scalability without reactive code.
- **Route in YAML, backend URL as a property:** tests point it at WireMock with `@DynamicPropertySource`; deployments set `BACKEND_URL`.
- **WireMock as the backend in tests:** the test checks what the backend receives (`traceparent`), not only what the browser gets back. No backend start, no containers: the test runs in about 10 s.
- **Trace propagation with no code:** the gateway's HTTP client is built from Spring Boot's instrumented builder, so it adds a client span and the `traceparent` header. The test proves it; Tempo shows `bff-gateway` server span → client span → `marketplace-api` server span.
- **Servlet filter for headers, highest precedence:** headers are set before the chain, so responses that the gateway makes itself (404, errors) carry them too. The test checks both kinds, with `containsExactly` to catch duplicates.
- **No Spring Security yet:** it would lock every endpoint behind a generated password. The login plan adds it and its header writers replace this filter.

# Production shape

- The BFF runs behind an ingress with TLS; HSTS and a Content-Security-Policy are added at that point.
- The backend URL is a Kubernetes service name; the BFF has several replicas and shares sessions through Valkey.
- Spring Security handles login (OIDC with Keycloak), the session cookie, CSRF, and the token relay to the backend.
- Rate limits and request size limits sit in the BFF or the ingress.

# Other possible approaches

1. Spring Cloud Gateway Server WebFlux.
2. Spring Security now, with `permitAll` and its default headers.
3. Gateway `AddResponseHeader` filters on the route.
4. Start the real backend (or Testcontainers) in the gateway test.
5. An nginx reverse proxy instead of a Java BFF.

# Why I did not choose those alternatives

1. The spec chose Web MVC; reactive code adds learning cost and no benefit with virtual threads.
2. Adds security configuration that the login plan will rewrite; easy to leave a wrong `permitAll` behind.
3. Applies only to routed requests; 404 and error responses would miss the headers.
4. Slow and couples two modules' tests; WireMock checks the contract at the HTTP edge.
5. nginx cannot hold OIDC sessions and relay tokens without extra modules; the BFF pattern needs application logic.

# Key concepts to learn

- **BFF (backend for frontend):** a server-side component per frontend that holds the session and tokens, so the browser never sees an access token.
- **Server span vs client span:** the BFF records one span for the incoming request and one for its outgoing call; the backend's server span is the child of the client span.
- **W3C `traceparent`:** carries trace id and parent span id across the HTTP hop.
- **Security headers:** `nosniff` stops MIME guessing, `DENY` stops framing (clickjacking), `strict-origin-when-cross-origin` limits the referrer sent to other sites.
- **Contract test with a stub server:** WireMock records requests; `verify(...)` checks what was sent.

# Common mistakes

- Adding security headers in a route filter only: 404 and error pages miss them.
- Setting the header after the chain: the response is often committed already, so the header is lost.
- Exposing Actuator on the browser port.
- Starting WireMock after Spring reads the property: start it in a static field, before `@DynamicPropertySource` runs.
- Letting tests export traces to a collector that is not running (profile `local` vs `test`).

# Small example

```yaml
spring:
  cloud:
    gateway:
      server:
        webmvc:
          routes:
            - id: marketplace-api
              uri: ${marketplace.backend-url}
              predicates:
                - Path=/api/**
```

```java
BACKEND.verify(getRequestedFor(urlEqualTo("/api/v1/ping"))
        .withHeader("traceparent", matching("00-[0-9a-f]{32}-[0-9a-f]{16}-0[01]")));
```

Verified end to end: `GET http://localhost:8080/api/v1/ping` → 200 `{"status":"ok"}` with the 3 headers; Tempo trace has 3 spans in 2 services (`bff-gateway`, `marketplace-api`); Prometheus target `bff` UP; `http_server_requests_seconds_count{service="bff-gateway"}` = 5.

# How to think about this next time

- For any proxy, test what the upstream receives, not only what the client gets.
- Put cross-cutting response headers at the outermost layer, and test a response that did not go through a route.
- Keep the same observability setup in every service from the start; a trace with a gap is worse than no trace, because it misleads.
