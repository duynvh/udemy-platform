# Task

T22 — Load test setup. Task file: [tasks/platform/T22-load-test-setup.md](../../../tasks/platform/T22-load-test-setup.md). Spec: [SPEC-platform.md](../../../spec/SPEC-platform.md) (Testing Strategy: k6 in `infra/k6`, Commands), [architecture.md §11](../../architecture.md) (SLOs).

# What I changed

| File | What it does |
|---|---|
| `infra/compose.yaml` | Service `k6` (`grafana/k6:2.4.0`, pinned by digest, profile `tools`, `infra/k6` mounted read-only at `/scripts`, `devhost` mapping). Every run pushes metrics to Prometheus remote write (`K6_OUT=experimental-prometheus-rw`, p95/p99/avg/max as series). Prometheus gets `--web.enable-remote-write-receiver`. |
| `infra/k6/ping.js` | 50 virtual users for 1 minute against `${BASE_URL}/api/v1/ping` (default `http://devhost:8080`); thresholds `http_req_failed < 1%`, `p(95) < 200 ms`; checks status and body; tag `testid=ping-smoke`. |

# The real problem

A service that works for one user can fall over at fifty: thread pools, connection pools, and timeouts only show under load. Without a repeatable load test, performance problems are found by users. The project needs the tool and the reporting path in place before the real load tests of the catalog and learning modules.

# Why this solution

- **Profile `tools`:** k6 never starts with `up -d`; it runs only on demand and exits.
- **Thresholds in the script:** k6 exits non-zero when a threshold fails, so the run is a pass/fail test, not only a report. Proved: an unreachable target gives exit code 99 through `podman compose`.
- **Results in Prometheus:** load (k6 metrics) and service behaviour (backend and BFF metrics, traces) are in the same Grafana, on the same time axis. The `testid` tag selects one run.
- **`devhost:8080` instead of `bff-gateway:8080`:** the BFF runs on the Windows host during development, not in Compose (same mapping as Prometheus). `BASE_URL` changes the target without editing the script.
- **Check the status before parsing JSON:** the first version threw a script error on every failed request (`r.json()` on a null body), which aborts the iteration and hides the real failure count.

# Production shape

- Load tests run against a production-like environment with the same instance sizes, not against laptops.
- Scenarios model real traffic: ramping arrival rates (`ramping-arrival-rate`), think time, a mix of endpoints, logged-in users.
- CI runs a short smoke load test on every release candidate; long soak and stress tests run on a schedule.
- k6 metrics go to the same long-term metrics store, with SLO-based thresholds (search p95 < 500 ms).

# Other possible approaches

1. OpenTelemetry output to Alloy instead of Prometheus remote write.
2. k6 installed on Windows instead of a container.
3. Run the BFF in Compose for load tests.
4. Gatling or JMeter.

# Why I did not choose those alternatives

1. Alloy has no metrics pipeline yet (T11 routes traces and logs only); the task asks for remote write. k6 says `experimental-prometheus-rw` is planned for removal in k6 v3, so the switch to OTLP comes with that upgrade.
2. The container is pinned and identical for everyone; no local install.
3. Needs the BFF image in Compose (T21 built it, but the dev flow runs apps on the host); a module plan can add it when needed.
4. k6 is the spec's choice; scripts in JavaScript fit the frontend team too.

# Key concepts to learn

- **Virtual user (VU):** a loop that runs the default function again and again; 50 VUs ≈ 50 concurrent clients.
- **Threshold:** a pass/fail rule on a metric; the run fails if it is crossed.
- **Check:** an assertion per response; it counts, but does not fail the run by itself (use a threshold on `checks` for that).
- **Remote write:** Prometheus accepts pushed samples at `/api/v1/write`, the reverse of its usual scraping.
- **p95:** 95 % of requests were faster than this value; averages hide the slow tail.

# Common mistakes

- Parsing the body of a failed request in a check (`r.json()` throws).
- Reading a green k6 summary without the thresholds: only thresholds change the exit code.
- Load testing through a laptop's virtual network and blaming the service: here 0.01–0.07 % of requests timed out on connect through Podman's user-mode networking (gvproxy), while the BFF answered in 31 ms on average.
- Forgetting `--web.enable-remote-write-receiver`: k6 runs, but metrics are rejected.
- Hard-coding a container host name for an app that runs on the host.

# Small example

```js
export const options = {
  vus: 50,
  duration: "1m",
  thresholds: {
    http_req_failed: ["rate<0.01"],
    http_req_duration: ["p(95)<200"],
  },
};
```

Verified end to end (backend and BFF on the host, Compose stack up): `podman compose -f infra/compose.yaml --profile tools run --rm k6 run /scripts/ping.js` → exit 0, p95 68 ms, failed 0.01 %, about 915 requests per second; unreachable target → threshold crossed, exit 99; Grafana (Prometheus data source) returns `k6_http_reqs_total{testid="ping-smoke"}` and `k6_http_req_duration_p95`.

# How to think about this next time

- Write thresholds from the SLO before writing the scenario; a load test without a pass/fail rule is a demo.
- Prove the failure path (wrong target, strict threshold) once, so you know a green run means something.
- Separate the tool's limits from the system's limits: check where errors happen (connect vs response) before tuning the service.
