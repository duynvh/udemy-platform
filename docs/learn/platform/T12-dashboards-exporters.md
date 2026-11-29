# Task

T12 — Dashboards and exporters. Task file: [tasks/platform/T12-dashboards-exporters.md](../../../tasks/platform/T12-dashboards-exporters.md). Spec: [SPEC-platform.md](../../../spec/SPEC-platform.md) (Observability baseline), [architecture.md §11.4](../../architecture.md) (dashboards).

# What I changed

| File | What it does |
|---|---|
| `infra/compose.yaml` | Services `postgres-exporter` (v0.21.1), `kafka-exporter` (v1.11.0, SASL user `marketplace`), `redis-exporter` (v1.99.0, for Valkey); no host ports. Grafana mounts the dashboards folder. |
| `infra/observability/prometheus.yml` | Scrape jobs `postgres`, `kafka`, `valkey` by compose service name. |
| `.../grafana/provisioning/dashboards/dashboards.yaml` | File provider: folder "Marketplace", no deletion, no UI saves. |
| `.../grafana/dashboards/service-overview.json` | Request rate, error rate (5xx), p95 duration, JVM heap, live virtual threads, HikariCP active connections; variable `service`. |
| `.../grafana/dashboards/kafka.json` | Brokers, messages in per topic, consumer lag per group. |
| `.../shared/adapter/out/metrics/VirtualThreadSchedulerMetrics.java` | Gauges `jvm.threads.virtual.live{scheduling.status=mounted\|queued}` from the JDK 25 `VirtualThreadSchedulerMXBean`. |
| `.../shared/adapter/out/metrics/VirtualThreadMetricsConfiguration.java` | Registers the binder as a bean; Spring Boot binds it to the registry. |
| `.../test/.../VirtualThreadSchedulerMetricsTest.java`, `FakeVirtualThreadScheduler.java` | 3 unit tests with a named fake scheduler bean. |
| `.../test/.../PrometheusMetricsIT.java` | New test: `/actuator/prometheus` exposes both virtual thread series. |

# The real problem

Metrics in Prometheus help nobody until a person can read them in one place. The on-call engineer needs one screen per question: "Is the service healthy?" and "Is Kafka keeping up?". The data stores (PostgreSQL, Kafka, Valkey) do not speak Prometheus, so they need exporters.

One gap appeared: the spec asks for "live virtual threads", but Micrometer 1.16.9 (managed by Spring Boot 4.0.10) has no such metric. `jvm_threads_live_threads` counts platform threads only. (User decision: a small MeterBinder.)

# Why this solution

- **One exporter per data store, no host ports:** Prometheus scrapes them inside the compose network. Fewer open ports.
- **Dashboards as files:** the dashboard is code; it is reviewed in Git and exists after every reset. `allowUiUpdates: false` stops changes that would be lost at the next start.
- **RED method on "Service overview":** rate, errors, duration answer "is the service OK?" first; heap, virtual threads, and connections explain why not.
- **Error rate shows 0, not "no data":** `(errors or 0 * all) / all` keeps a line when there are requests but no errors. "No data" looks like a broken panel.
- **Variable `service` from the scrape label:** the BFF and worker join the same dashboard when they get a scrape job with a `service` label.
- **MeterBinder with Micrometer 1.17 names:** no new dependency and no version override. When Boot ships Micrometer 1.17, delete the class; the dashboard keeps working because the name and tags are the same.
- **Check script with real queries:** it runs every panel query against Prometheus and fails on an empty result. This found that Kafka panels are empty only because no topics exist yet.

# Production shape

- Exporters run as sidecars or use managed-service integrations (for example CloudWatch or Azure Monitor exporters for managed PostgreSQL and Kafka).
- The PostgreSQL exporter uses a dedicated role with `pg_monitor`, not the admin user. Kafka exporter credentials come from a secret file, not a command-line flag.
- Dashboards come from Git through the Grafana Operator or Terraform; alerts sit next to them (SLO burn rate, consumer lag growth).
- Kafka broker metrics (request latency, under-replicated partitions) come from the broker's JMX exporter as well.

# Other possible approaches

1. Override `micrometer.version` to 1.17 in the backend POM.
2. Show platform threads only on the virtual thread panel.
3. Kafka metrics from the broker's JMX (Prometheus JMX agent) instead of kafka-exporter.
4. Import community dashboards (Grafana.com IDs) instead of writing our own.
5. Keep the test topic in Kafka so the Kafka dashboard always shows data.

# Why I did not choose those alternatives

1. A version Boot 4.0.10 was not tested with; dependency changes need approval.
2. Does not meet the criterion; platform thread count says little with virtual threads on.
3. Needs a Java agent in the broker image; consumer lag is still easiest from kafka-exporter.
4. Large dashboards with panels for metrics we do not have; harder to review.
5. Fake data in a shared tool hides the real state; the topic and group were deleted after the check.

# Key concepts to learn

- **Exporter:** a small process that reads a system's own statistics and serves them in Prometheus format.
- **RED method:** Rate, Errors, Duration per service.
- **Consumer lag:** end offset minus committed offset; growth means consumers fall behind.
- **`$__rate_interval`:** Grafana picks a `rate()` window that fits the scrape interval and the zoom level.
- **MeterBinder:** a Micrometer extension point; Spring Boot binds every `MeterBinder` bean to the registry.
- **Virtual thread scheduler:** virtual threads are mounted on a few carrier (platform) threads; "queued" ones wait for a carrier.

# Common mistakes

- Putting the dashboard provider file next to `provisioning/` instead of in `provisioning/dashboards/`: Grafana ignores it.
- Health checks with `wget` in distroless images (all three exporters are distroless).
- Old Kafka protocol in the client: Kafka 4 removed old versions; set `--kafka.version`.
- A percent axis with no max: when every value is 0, Grafana scales it to 10000%.
- Writing a config file into a container with `podman exec ... bash -c "..."` from Windows PowerShell 5.1: quotes and `\n` break. Use `podman cp`.
- Reading "no data" as "broken": check whether the source has anything to report (here: no topics yet).

# Small example

```java
// Same name and tags as Micrometer 1.17; delete when Boot manages it.
Gauge.builder("jvm.threads.virtual.live", scheduler, VirtualThreadSchedulerMXBean::getMountedVirtualThreadCount)
        .tag("scheduling.status", "mounted")
        .register(registry);
```

```promql
# Error rate that shows 0 instead of "no data"
(sum by (service) (rate(http_server_requests_seconds_count{status=~"5.."}[5m]))
  or 0 * sum by (service) (rate(http_server_requests_seconds_count[5m])))
/ sum by (service) (rate(http_server_requests_seconds_count[5m]))
```

Verified end to end: all 5 Prometheus targets UP; both dashboards in folder "Marketplace"; all 6 "Service overview" panels have data after 10 pings; Kafka panels have data after a temporary topic `t12-check` (20 messages, group read 5, lag 15); topic and group deleted afterwards.

# How to think about this next time

- Before a panel, check that the metric exists on the real endpoint (`/actuator/prometheus`), not in the docs of a newer version.
- Test each panel query against Prometheus; an empty result is a question, not a pass.
- Make a dashboard answer one question per row; put the "is it OK?" panels first.
- When a library lacks a feature that a newer version has, copy the newer names so the later upgrade is a deletion.
