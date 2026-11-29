# Task

T21 — Images and SBOM. Task file: [tasks/platform/T21-images-sbom.md](../../../tasks/platform/T21-images-sbom.md). Spec: [SPEC-platform.md](../../../spec/SPEC-platform.md) (CI pipeline C6–C8, Security baseline: non-root, pinned images).

# What I changed

| File | What it does |
|---|---|
| `backend/pom.xml` | Jib 3.5.2 in plugin management: base `gcr.io/distroless/java25-debian13:nonroot` pinned by digest, user `65532:65532`, image `marketplace/<module>:${image.tag}` (default `dev`). CycloneDX 2.9.3 declared (no bound execution), JSON, runtime scope only. |
| `backend/marketplace-api/pom.xml`, `bff-gateway/pom.xml` | Jib plugin with exposed ports (8090/8091, 8080/8081). |
| `backend/media-worker/pom.xml` | `jib.skip=true`: a reactor-wide `jib:dockerBuild` must not build the worker on distroless (no FFmpeg). |
| `backend/media-worker/Dockerfile`, `.dockerignore` | Temurin 25 JRE (Ubuntu 24.04) pinned by digest + `ffmpeg` (no recommends), Spring Boot layers, user 10001. |
| `frontend/Dockerfile`, `nginx.conf`, `.dockerignore` | Node 24 build stage; `nginx-unprivileged:1.31.7-alpine3.24` pinned by digest, `apk upgrade` at build, user 101, port 8080; SPA fallback, year-long cache for hashed assets, `no-cache` for `index.html`, security headers on every response. |
| `.trivyignore` | 8 unfixed Debian CVEs of the distroless base, with reason and expiry 2026-12-29 (user decision). |
| `.github/workflows/ci.yml` | Job `images` after all test and scan jobs: Jib and Docker builds tagged with the commit SHA, CycloneDX SBOMs (Maven and npm) as artifacts, Trivy image gate, push to `ghcr.io/<owner>/<image>:<sha>` only for pushes to `main` (`packages: write` in this job only). |

Images (local Podman build):

| Image | Base | User | Size | HIGH/CRITICAL |
|---|---|---|---|---|
| `marketplace-api` | distroless Java 25 (Debian 13) | 65532 | 341 MB | 8 unfixed → ignored with expiry |
| `bff-gateway` | distroless Java 25 (Debian 13) | 65532 | 274 MB | 8 unfixed → ignored with expiry |
| `media-worker` | Temurin 25 JRE (Ubuntu 24.04) + FFmpeg 6.1.1 | 10001 | 813 MB | 0 |
| `marketplace-web` | nginx-unprivileged 1.31.7 (Alpine 3.24.2) | 101 | 56 MB | 0 (63 before the fixes) |

# The real problem

Code that passed every test still has to run somewhere, and the image is what runs. An image that runs as root, uses a floating tag, or ships an old OpenSSL turns a small bug into a server takeover. Operators also need to know exactly which libraries are inside a running image when the next big CVE is announced; that is the SBOM.

# Why this solution

- **Jib for the plain Java services:** no Dockerfile, no Docker daemon needed to build, layers split by dependencies/resources/classes, so a code change pushes only a small layer.
- **Distroless Java 25:** no shell and no package manager: an attacker who gets code execution has almost no tools. `id` does not exist (`podman run --entrypoint id` → exit 127), which the task accepts.
- **Dockerfile for the worker (user decision):** no trusted image has Java 25 and FFmpeg; Ubuntu's FFmpeg gets security updates with the base.
- **Scan locally before enforcing:** the web image had 63 HIGH findings from an old Alpine; the newest tag still had 20 fixable ones. `apk upgrade` at build time fixes them; the image still runs as user 101.
- **`.trivyignore` with expiry (user decision):** the 8 distroless findings have no fix in Debian and are not reachable (JVM XML parser, util-linux tools absent). The list is exact, each line expires, and any new finding still fails.
- **SBOM before the scan gate:** SBOMs upload even when a scan fails, so the report exists for the failed build too.
- **Push last, main only:** pull requests build and scan, but never publish; the push step is the only user of `packages: write`.

# Production shape

- Images are signed (cosign, keyless with GitHub OIDC) and the cluster admits only signed images.
- A nightly job rebuilds and rescans images from `main`, because new CVEs appear for unchanged images.
- Deployments use the image digest, not the tag.
- Renovate updates base image digests in small pull requests; the `.trivyignore` expiry forces a review.

# Other possible approaches

1. One Dockerfile per service, also for api and BFF.
2. Spring Boot buildpacks (`spring-boot:build-image`).
3. `--ignore-unfixed` for all image scans.
4. Ubuntu-based images for api and BFF (no findings).
5. A static FFmpeg build copied onto distroless for the worker.

# Why I did not choose those alternatives

1. More files to maintain; Jib gives better layering for plain JVM apps with no daemon.
2. Paketo builder images are large and slower in CI; distroless was the spec's choice.
3. Hides every future unfixed finding, not only these 8.
4. Adds a shell and a package manager, against the spec's distroless rule.
5. We would own the binary download, checksum, and updates (option offered; user chose the Dockerfile).

# Key concepts to learn

- **Distroless image:** only the runtime and its libraries; no shell, no package manager.
- **Image layers:** each layer is cached by content; put rarely changing parts (dependencies) first.
- **SBOM (CycloneDX):** a machine-readable list of every component and version in a build.
- **Fixed vs unfixed vulnerability:** "unfixed" means the distribution has no patched package yet; you can only wait, remove the package, or change the base.
- **Image digest:** `name:tag@sha256:…` names exact bytes; a tag can move.

# Common mistakes

- `-Djib.dockerClient.executable=podman` on Windows: Jib checks that the file exists; use the full path (`(Get-Command podman).Source`).
- Plugin configuration in the parent's plugin management: a reactor-wide goal runs it in every module that inherits it; skip modules that must not use it.
- Pinning a base tag and assuming it is current: `nginx-unprivileged:1.29-alpine` was on Alpine 3.23.4 with 63 HIGH findings.
- `add_header` inside an nginx `location` drops the server-level headers; repeat them.
- `Add-Content` in PowerShell 5.1 on a YAML file: check for a byte order mark and CRLF afterwards.
- Pushing before scanning: a vulnerable image is already published when the scan fails.

# Small example

```xml
<!-- backend/pom.xml, pluginManagement -->
<plugin>
  <groupId>com.google.cloud.tools</groupId>
  <artifactId>jib-maven-plugin</artifactId>
  <configuration>
    <from><image>${jib.base.image}</image></from>
    <to><image>marketplace/${project.artifactId}:${image.tag}</image></to>
    <container><user>65532:65532</user></container>
  </configuration>
</plugin>
```

Verified locally (Podman): `./mvnw -pl marketplace-api,bff-gateway jib:dockerBuild -Djib.dockerClient.executable=<full path>` builds both images; `--entrypoint id` → exit 127 (no `id`), config user `65532:65532`; BFF image starts in 2.9 s, health 200; worker image: uid 10001, health shows `ffmpeg: UP` (6.1.1); web image: uid 101, `/` and deep routes 200 with headers, hashed asset cached for a year; `./mvnw cyclonedx:makeAggregateBom` → `backend/target/bom.json` (CycloneDX 1.6, 196 components, test libraries excluded); Trivy gate on all 4 images → exit 0; actionlint, `npm run lint`, `./mvnw spotless:check test` pass.

# How to think about this next time

- Scan an image before you write the gate, and decide each finding: upgrade, remove, or a documented exception with expiry.
- Choose the smallest base that has what the process needs, and nothing it could be abused with.
- Publish last: build, describe (SBOM), check (scan), then push.
