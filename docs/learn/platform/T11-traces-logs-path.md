# Task

T11 — Traces and logs path. Task file: [tasks/platform/T11-traces-logs-path.md](../../../tasks/platform/T11-traces-logs-path.md). Spec: [SPEC-platform.md](../../../spec/SPEC-platform.md) (Observability baseline, Success criterion 4), [architecture.md §11](../../architecture.md) (signal flow, correlation).

# What I changed

| File | What it does |
|---|---|
| `backend/marketplace-api/pom.xml` | Adds `spring-boot-starter-opentelemetry` (Boot 4 bundles `micrometer-tracing-bridge-otel` and `opentelemetry-exporter-otlp` in it). |
| `.../resources/application.yml` | Console logs as ECS JSON; MDC `traceId`/`spanId` renamed to `trace.id`/`span.id`; sampling `1.0` (env `TRACING_SAMPLING_PROBABILITY` overrides); OTLP metrics push off. |
| `.../resources/application-local.yml` | OTLP trace endpoint `http://localhost:4318/v1/traces`; ECS JSON log file `logs/marketplace-api.log`; `DispatcherServlet` at DEBUG (one log line per request). |
| `.../test/.../RecordingSpanExporter.java` | Named fake span exporter: keeps exported spans in memory. |
| `.../test/.../TracingIT.java` | 2 tests: a ping with a `traceparent` header exports a server span in the caller's trace; a log line inside a span is JSON with `trace.id` and `span.id`. |
| `infra/compose.yaml` | Services `tempo` (3.1.1), `loki` (3.7.11), `alloy` (v1.22.0); volume `podman-socket`; Grafana waits for Tempo and Loki. Only OTLP ports 4317/4318 bind to `127.0.0.1`. |
| `infra/observability/tempo.yaml`, `loki.yaml` | Single process, local disk, 7 days retention, no usage reporting. |
| `infra/observability/alloy/config.alloy` | OTLP in → batch → Tempo; container logs (Podman API) and the backend log file → Loki, label `service`. |
| `.../grafana/provisioning/datasources/datasources.yaml` | Tempo (trace to logs on `service.name` → `service` and trace id) and Loki (derived field `trace.id` → Tempo). |
| `.gitignore`, `backend/marketplace-api/logs/.gitkeep` | The log folder exists for the bind mount; log files are not committed. |

# The real problem

One user request crosses many components. Without a shared id, an engineer cannot find the log lines that belong to one slow or failed request. Traces show where time goes; logs show what happened. The link between them is the trace id.

Four technical problems appeared on the way:

1. Spring Boot 4 split auto-configuration into modules. The two libraries named in the task do not export anything alone; the starter `spring-boot-starter-opentelemetry` brings the auto-configuration.
2. Boot's ECS format writes the MDC keys as they are (`traceId`), not as ECS names (`trace.id`).
3. The backend runs on Windows during development. Its logs never reach the Podman socket. (User decision: log file + Alloy tail.)
4. Podman on Windows rewrites a bind path such as `/run/user/1000/podman/podman.sock` to `/mnt/c/run/...` and creates an empty folder there. Alloy saw a directory, not a socket.

# Why this solution

- **Micrometer Tracing + OpenTelemetry bridge:** application code uses the Micrometer API; the exporter is a configuration detail. Spring MVC, Kafka, and JDBC observations create spans with no code.
- **W3C `traceparent`:** the BFF, the browser (Faro), and Kafka headers use the same standard, so one trace crosses all of them. The test proves the backend joins the caller's trace.
- **Fake exporter in tests:** the test checks the real Spring wiring without Alloy or Tempo. No OTLP endpoint in the `test` profile, so tests send nothing over the network (verified: no export errors in the test log).
- **ECS JSON + rename:** one JSON line per event; Loki and Grafana parse it with no regex per service. `logging.structured.json.rename` fixes the field names in configuration, no custom formatter.
- **Alloy as the single agent:** Promtail is deprecated; one process handles OTLP and logs. Applications know only Alloy, so the backend storage can change without app changes.
- **Log file for the host-run backend:** no new dependency; the same JSON as the console. Alloy polls the file every second because the Windows folder sends no change events into the WSL machine.
- **Named volume with `driver_opts: bind`:** Podman creates the volume inside the machine, so the path is not translated. Rootful machines use `/run/podman` (the task text assumed rootful; this machine is rootless).
- **Low-cardinality Loki labels:** only `service` and `level`. The trace id stays in the line; a label per trace id would create one stream per request.
- **No host ports for Tempo and Loki:** Grafana reaches them inside the compose network; fewer open ports.
- **Health checks:** Tempo and Loki images are distroless (no shell, no `wget`). Tempo has `/tempo -health`; Loki has no health flag, so it has no health check and dependents wait for `service_started`.

# Production shape

- The OpenTelemetry Collector or Alloy runs as a DaemonSet or sidecar; apps send to the node-local agent.
- Sampling is not 100%: head sampling at about 10%, or tail sampling in the collector (keep all errors and slow requests).
- Tempo and Loki use object storage (S3), run in microservices mode, and keep data per architecture §11.5.
- Logs come from container stdout through the Kubernetes log files; the log file trick is not needed.
- Grafana links are the same; dashboards and data sources come from Git.

# Other possible approaches

1. OTLP logs: OpenTelemetry Logback appender, backend pushes logs to Alloy.
2. Container logs only, as the task text says.
3. Plain `micrometer-tracing-bridge-otel` + `opentelemetry-exporter-otlp`, as in the task text.
4. A custom ECS formatter class for the field names.
5. Log one line in `PingController` for the "Logs for this span" check.
6. Alloy reads the Podman API over TCP.

# Why I did not choose those alternatives

1. New dependency and install code; the user chose the log file.
2. The backend log link cannot be verified until T21 (backend in a container).
3. In Boot 4 these jars have no auto-configuration without the starter module.
4. More code for what one property does.
5. A liveness probe that logs every call is noise; the DEBUG line is local only.
6. An unauthenticated TCP API to the container engine is a security hole.

# Key concepts to learn

- **Trace, span, trace id:** a trace is one request; spans are its steps; all spans share the trace id.
- **W3C trace context:** the `traceparent` header `00-<trace id>-<parent span id>-<flags>` carries the trace between processes.
- **MDC:** per-thread log context; Micrometer Tracing puts `traceId` and `spanId` in it while a span is in scope.
- **Batch span processor:** spans are exported in batches every few seconds, so tests must wait (`await().atMost(...)`).
- **Loki labels vs line content:** labels index streams (keep them few); filters such as `|= "<trace id>"` search line content.
- **Grafana correlations:** a derived field turns text in a log line into a link; "trace to logs" builds a Loki query from span attributes.

# Common mistakes

- Expecting `traceId` in ECS output to match an ECS-based query for `trace.id`.
- Using the trace id as a Loki label (one stream per request).
- Exporting to OTLP in tests: slow, and errors when no collector runs.
- Assuming a Unix path in compose means the Podman machine path on Windows.
- Health checks with `wget` in distroless images: the check fails and dependents never start.
- Changing a compose health check without `--force-recreate`: podman-compose keeps the old container.
- A request path that writes no log line: "Logs for this span" opens an empty result and looks broken.

# Small example

```yaml
# application.yml
logging:
  structured:
    format:
      console: ecs
    json:
      rename:
        traceId: trace.id
        spanId: span.id
management:
  tracing:
    sampling:
      probability: ${TRACING_SAMPLING_PROBABILITY:1.0}
```

```logql
{service="marketplace-api"} |= "a95354408b8df8f3d2e2a08e16bd181c"
```

Verified end to end: a ping with a known `traceparent` → Tempo (through Grafana) returns span `http get /api/v1/ping` of service `marketplace-api`; Loki (through Grafana) returns the two `DispatcherServlet` lines with the same `trace.id`. Loki has label `service` for all 13 compose services.

# How to think about this next time

- Before you wire an exporter, check where the framework's auto-configuration lives (Boot 4: one module per technology).
- Write the correlation test first with a known trace id; it proves propagation, export, and log fields at once.
- For every path in a compose file on Windows, ask: "Is this resolved on Windows or inside the machine?" Inspect with `podman inspect ... .Mounts`.
- Check that the image has the tool a health check calls before you write the check.
- Verify through the user path (Grafana), not only the component APIs.
