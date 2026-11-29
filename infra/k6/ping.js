// Smoke load test for the walking skeleton: browser path BFF → backend (T22).
// Run: podman compose -f infra/compose.yaml --profile tools run --rm k6 run /scripts/ping.js
// The BFF runs on the Windows host during development, so the default target is devhost:8080
// (Podman user-mode networking, SPEC-platform "Local container engine"). Override with -e BASE_URL=...
import http from "k6/http";
import { check } from "k6";

const BASE_URL = __ENV.BASE_URL || "http://devhost:8080";

export const options = {
  vus: 50,
  duration: "1m",
  thresholds: {
    // Any threshold failure makes k6 exit non-zero, so a regression fails the run.
    http_req_failed: ["rate<0.01"],
    http_req_duration: ["p(95)<200"],
  },
  // Same tag on every series in Prometheus: one run is easy to select in Grafana.
  tags: { testid: "ping-smoke" },
};

export default function () {
  const response = http.get(`${BASE_URL}/api/v1/ping`);
  check(response, {
    "status is 200": (r) => r.status === 200,
    // A failed request has no body; r.json() would throw and abort the iteration, so check the status first.
    'body is {"status":"ok"}': (r) => r.status === 200 && r.json("status") === "ok",
  });
}
