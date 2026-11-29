# Task

T14 — Media worker skeleton. Task file: [tasks/platform/T14-media-worker-skeleton.md](../../../tasks/platform/T14-media-worker-skeleton.md). Spec: [SPEC-platform.md](../../../spec/SPEC-platform.md) (Project Structure, Observability baseline), [capability-map.md](../../../spec/capability-map.md) (`media`: local FFmpeg worker).

# What I changed

| File | What it does |
|---|---|
| `backend/pom.xml` | Module `media-worker`. |
| `backend/media-worker/pom.xml` | Web MVC (Actuator port only), Actuator, Prometheus registry, OpenTelemetry starter. |
| `.../mediaworker/MediaWorkerApplication.java` | Spring Boot entry point. |
| `.../mediaworker/ProcessRunner.java`, `ProcessResult.java` | Port for running external programs; result with exit code and output. |
| `.../mediaworker/SystemProcessRunner.java` | `ProcessBuilder` implementation with a timeout; reads output in a virtual thread. |
| `.../mediaworker/FfmpegHealthIndicator.java` | Health `ffmpeg`: UP with both version lines, DOWN with the error. |
| `.../resources/application.yml`, `application-local.yml` | Port 8092 (Actuator only), ECS JSON logs, sampling 1.0, OTLP endpoint in profile `local`. |
| `.../test/.../FfmpegHealthIndicatorTest.java`, `FakeProcessRunner.java` | 4 tests: UP, ffmpeg missing, ffprobe missing, non-zero exit. |
| `.../test/.../SystemProcessRunnerTest.java` | 3 tests with real processes: success, missing binary, timeout. |
| `infra/observability/prometheus.yml` | Scrape job `media-worker` at `devhost:8092`. |
| FFmpeg on Windows (not in Git) | `winget install --id Gyan.FFmpeg` (user decision). |

# The real problem

The worker depends on two programs that Maven does not install: `ffmpeg` and `ffprobe`. If one is missing, the first video upload fails, long after deployment, and the error appears in a log nobody watches. The worker must say "I cannot work" at start, in a place that orchestrators and dashboards already read: the health endpoint.

# Why this solution

- **Health indicator, not a startup failure:** Kubernetes and Compose read health; the process stays up and reports the reason, so an operator sees "ffprobe: not found" instead of a crash loop.
- **`ProcessRunner` port with a fake:** tests do not need FFmpeg on the build machine (CI included). The fake returns a result per program or fails like a missing binary.
- **Real-process test for the runner:** the JVM that runs the test is a binary that always exists, so the test is portable. The timeout test starts a small Java program that sleeps.
- **Output read in parallel:** a child process blocks when its output pipe is full; reading after `waitFor` would hang until the timeout.
- **Both programs in one indicator:** transcoding needs both; one name (`ffmpeg`) keeps the health response simple.
- **Servlet server on 8092 for Actuator only:** `web-application-type=none` would also remove the Actuator HTTP endpoint that the task asks for. The worker has no controllers, so no business traffic reaches it over HTTP.

# Production shape

- The worker image contains FFmpeg (a pinned static build); the health check is the image's readiness probe.
- The worker scales on Kafka consumer lag (KEDA), not on CPU only.
- `show-details: always` becomes `when-authorized`; health details can leak versions.
- Transcode jobs run with resource limits and a timeout per job; the same `ProcessRunner` timeout protects against hung FFmpeg processes.

# Other possible approaches

1. Fail the application start when FFmpeg is missing.
2. Run FFmpeg in a container (for example `jrottenberg/ffmpeg`) and call it per job.
3. A Java FFmpeg wrapper library (for example JavaCV with bundled native binaries).
4. Check FFmpeg once at start and cache the result in the health indicator.

# Why I did not choose those alternatives

1. A crash loop hides the reason behind restarts; health shows it.
2. Starting a container per job is slow and needs container engine access from the worker.
3. Large native dependency (hundreds of MB) and an extra abstraction; the CLI is the stable interface.
4. Health would stay UP after someone removes or breaks the binary; one `-version` call is cheap.

# Key concepts to learn

- **Health indicator:** a bean that reports UP/DOWN with details; Actuator combines all indicators into `/actuator/health`.
- **Ports and adapters at small scale:** `ProcessRunner` is the port; `SystemProcessRunner` is the adapter; the fake is a test adapter.
- **Process pipes:** stdout and stderr have limited buffers; a parent must drain them or the child blocks.
- **Timeout and `destroyForcibly`:** a hung external process must be killed, or it uses a slot forever.

# Common mistakes

- Calling `readAllBytes()` before `waitFor(timeout)`: the read blocks until the process ends, so the timeout never fires.
- Testing with Mockito stubs of `Process` instead of a fake at the port: brittle and tests the JDK, not our logic.
- Assuming `web-application-type=none` keeps Actuator over HTTP.
- Health details in production without authorization.
- Forgetting ffprobe: transcoding fails later when it reads the input's duration and streams.

# Small example

```java
@Component("ffmpeg")
class FfmpegHealthIndicator implements HealthIndicator {
    public Health health() {
        Health.Builder builder = Health.up();
        for (String program : List.of("ffmpeg", "ffprobe")) {
            try {
                builder.withDetail(program, versionOf(program));
            } catch (IOException e) {
                return Health.down().withDetail("error", e.getMessage()).build();
            }
        }
        return builder.build();
    }
}
```

Verified end to end: with FFmpeg 9.1 (winget) on PATH, `GET http://localhost:8092/actuator/health` shows `ffmpeg: UP` with both version lines; Prometheus target `media-worker` UP; startup log is ECS JSON with `service.name=media-worker`.

# How to think about this next time

- For every external binary or service, ask: "Where does a missing dependency show first?" Move it to health, not to the first user request.
- Put a port in front of the operating system so tests stay fast and portable.
- Give every external call a timeout, and test the timeout path with a real slow process.
