# Task

T20 — Security scans. Task file: [tasks/platform/T20-security-scans.md](../../../tasks/platform/T20-security-scans.md). Spec: [SPEC-platform.md](../../../spec/SPEC-platform.md) (CI pipeline C5, Security baseline, Success criterion 6).

# What I changed

| File | What it does |
|---|---|
| `.github/workflows/ci.yml` | Jobs `semgrep`, `gitleaks`, `dependency-scan` (stage C5). Scanner images pinned by tag and digest; `codeql-action/upload-sarif` pinned by SHA. Maven cache: restore in every Java job, save only in `java-integration` (user decision after a 429 in CI). |
| `.gitleaks.toml` | Default rules plus one allowlist: only dummy values (`local-…`, two named values) and only in `infra/.env.example` (AND condition). |
| `.semgrepignore` | Generated Orval code, dependencies, build output, and one reviewed file (`infra/rustfs/public-assets-policy.json`). |
| `backend/pom.xml` | Security pins (user decision): `lz4-java` 1.10.1 → 1.11.4 (CVE-2026-106451), `snappy-java` 1.1.10.7 → 1.1.10.9 (CVE-2026-108106, CVE-2026-93451). Both come from `kafka-clients` 4.1.2; remove when Spring Boot manages fixed versions. |

Jobs:

| Job | Tool | Fails when | Notes |
|---|---|---|---|
| `semgrep` | Semgrep 1.187 | any SARIF result with level `error` | `p/java`, `p/typescript`, `p/owasp-top-ten`, `p/secrets`; SARIF to code scanning (`security-events: write` for this job only). |
| `gitleaks` | Gitleaks 8.30.1 | any leak | Full history (`fetch-depth: 0`), redacted output. |
| `dependency-scan` | Trivy 0.76.2 | HIGH or CRITICAL CVE | Maven resolves to `~/.m2` first; Trivy reads it with `--offline-scan`. |

# The real problem

Tests prove that the code does what we want; they do not prove that it does nothing dangerous. A pasted API key, an SQL string built from user input, or a library with a known remote-code-execution bug passes every test. These problems must be found before merge, automatically, with a clear threshold, or they are found by an attacker.

# Why this solution

- **Three different scanners:** code patterns (Semgrep), secrets in files and history (Gitleaks), known CVEs in dependencies (Trivy). Each catches what the others miss.
- **Ran every scanner locally first:** the baseline was one Semgrep finding; history and dependencies were clean. CI starts green on purpose, not by accident.
- **The one finding was a design decision, not a bug:** `public-assets` is public by architecture (course images, avatars) and T08 verified that list and write are refused. I excluded that one file, not the rule, so any other public bucket policy still fails.
- **Allowlist with AND:** a value is allowed only if it is in `infra/.env.example` and looks like a dummy. Proved: a GitHub-style token added to that file still failed.
- **Planted key test (spec criterion 6):** a random fake AWS key in a temporary file → 2 leaks, exit 1; after removal → clean.
- **Trivy offline with a filled Maven cache:** the first local run hit Maven Central's rate limit (429, IP blocked for 30 minutes) because Trivy downloads each parent POM and BOM. CI resolves with Maven first (cached by `setup-java`) and mounts `~/.m2`.
- **Images by digest, `docker run` instead of container jobs:** a tag can be moved; a digest cannot. JavaScript actions (checkout, SARIF upload) need glibc and Node, which the Alpine scanner images do not have.
- **Scans in parallel with the tests:** the spec diagram orders the stages logically; running C5 at the same time gives faster feedback, and a red scan still blocks the merge.

# Production shape

- Branch protection requires the three scan jobs; code scanning alerts are triaged weekly.
- A scheduled nightly run re-scans `main`: new CVEs appear for unchanged dependencies.
- Exceptions live in one reviewed file (`.trivyignore`, Semgrep `nosemgrep` with a reason) with an expiry date.
- Secrets that leak are rotated first, then removed from history.

# Other possible approaches

1. `aquasecurity/trivy-action` and `gitleaks/gitleaks-action`.
2. OWASP Dependency-Check instead of Trivy.
3. `semgrep ci` with a Semgrep account.
4. Exclude the public S3 rule globally.
5. Run security jobs after the integration tests (strict diagram order).

# Why I did not choose those alternatives

1. Wrapper actions add a second supply chain (trivy-action had hijacked tags in 2025); `gitleaks-action` needs a license for organizations. Pinned images do the same work.
2. Slower (NVD download), more false positives, and the spec names Trivy.
3. Needs an external account and token; the open rule packs are enough for now.
4. Would hide a future accidental public bucket.
5. Slower feedback with no benefit; merge protection enforces the gate either way.

# Key concepts to learn

- **SAST (static application security testing):** finds dangerous code patterns without running the code.
- **SARIF:** a standard JSON format for scanner results; GitHub shows it as code scanning alerts on the pull request.
- **Secret scanning in history:** deleting a secret in a new commit does not remove it from older commits.
- **SCA (software composition analysis):** matches dependency versions against CVE databases.
- **Digest pinning:** `image:tag@sha256:…` fixes the exact image bytes.

# Common mistakes

- Allowlisting a whole file or a whole rule because of one false positive.
- Scanning only the latest commit for secrets.
- Letting Trivy resolve POMs online: Maven Central rate limits the IP.
- Old Gitleaks syntax: the task's `detect -s … --no-git` is now `gitleaks dir <path>` (v8.30); `gitleaks git <path>` scans history.
- A `.semgrepignore` without the default entries: it replaces Semgrep's built-in ignore list, so `node_modules` gets scanned.
- Testing a scanner only on clean code: plant a known bad sample to prove it fails.
- Caching or mounting a Maven folder without reading `.mvn/settings.xml`. This project sets `localRepository` to `~/.m2/repository-marketplace`. Both `setup-java` (`cache: maven`) and my first single-saver cache stored `~/.m2/repository`, which stayed empty: only the wrapper (8.7 MiB) was cached, every CI run downloaded all dependencies, and the first T20 run failed with Maven Central 429 in `java-unit` (passed on re-run). Worse, Trivy got the same wrong folder: with `--offline-scan` it saw 18 Maven packages instead of 196 and reported 0 findings; the right folder showed 36 (3 unique HIGH). A green scanner that scans almost nothing is the most dangerous result. Fix: cache `~/.m2/repository-marketplace` (restore in all Java jobs, save only in `java-integration`), mount it as `/root/.m2/repository` for Trivy.
- Trusting "0 vulnerabilities" without checking coverage: compare the package count (`--list-all-pkgs --format json`) with what the build really uses.

# Small example

```toml
# .gitleaks.toml
[[allowlists]]
condition = "AND"
paths = ['''^infra/\.env\.example$''']
regexTarget = "secret"
regexes = ['''^local-[a-z0-9-]+$''']
```

Verified locally: Gitleaks history (17 commits) and working directory → no leaks; planted fake AWS key → 2 leaks, exit 1, then removed; token in `.env.example` → 1 leak, file restored; Semgrep with the 4 rule packs → 0 findings after the reviewed exclusion; actionlint → no issues. Trivy: first "0 HIGH/CRITICAL" was wrong (wrong Maven folder, 18 packages); with the project repository 196 packages and 3 unique HIGH CVEs, fixed by the two pins.

# How to think about this next time

- Run a new scanner on the current code before you enforce it, and decide each finding: fix, or document a narrow exception.
- Prove each gate with a planted bad sample.
- Pin scanner versions; a scanner update can change results, and that change should be a reviewed commit.
