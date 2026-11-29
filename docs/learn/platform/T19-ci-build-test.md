# Task

T19 — CI build and test stages. Task file: [tasks/platform/T19-ci-build-test.md](../../../tasks/platform/T19-ci-build-test.md). Spec: [SPEC-platform.md](../../../spec/SPEC-platform.md) (CI pipeline C1–C4, Security baseline).

# What I changed

| File | What it does |
|---|---|
| `.github/workflows/ci.yml` | Push to `main` and every pull request. Jobs: `java-lint` → `java-unit` → `java-integration`; `web-lint` → `web-unit`. Temurin 25, Node 24, Maven and npm caches. `permissions: contents: read`. Actions pinned to commit SHAs. Older runs on the same ref are cancelled. Test reports uploaded on failure. |
| `backend/mvnw` (Git file mode) | 100644 → 100755: Linux runners can execute `./mvnw`. |

Job contents:

| Job | Stage | Commands |
|---|---|---|
| `java-lint` | C2 | `./mvnw spotless:check` |
| `web-lint` | C2 | `npm ci`, `npm run lint` (ESLint + Prettier), `tsc --noEmit` |
| `java-unit` | C3 | `./mvnw test` |
| `web-unit` | C3 | `npm ci`, `npm test`, `npm run build` |
| `java-integration` | C4 | `./mvnw verify` (Testcontainers on the runner's Docker, JaCoCo gate) |

# The real problem

Local checks depend on each developer's discipline and machine. Without CI, a formatting slip, a failing test, or a Windows-only assumption reaches `main` and the next person pays for it. CI must run the same commands as the developers, on a clean Linux machine, for every change.

# Why this solution

- **Same commands as locally:** every step is a command from `CLAUDE.md`; a red CI run can be reproduced on a laptop.
- **Stage order with `needs`:** lint fails in about a minute and stops the slower test jobs; Java and web chains run in parallel.
- **`contents: read` and `persist-credentials: false`:** a compromised step cannot push code or use the checkout token later.
- **Actions pinned to commit SHAs (tag in a comment):** a tag can be moved to malicious code; a SHA cannot. Dependabot or Renovate can update the pins.
- **Type check in `web-lint`:** type-aware ESLint does not report compiler errors; `tsc --noEmit` does.
- **`npm run build` in `web-unit`:** catches bundling errors that tests do not touch.
- **Executable bit:** `git ls-files -s backend/mvnw` showed `100644`; on Linux `./mvnw` would fail with "permission denied". Windows does not show this.
- **actionlint before push:** found no issues; it checks expressions, `needs` names, and shell snippets.

# Production shape

- Branch protection on `main` requires all five jobs (and later the security gate) to pass, plus a review.
- The e2e job runs against Compose services in CI (or a preview environment) on pull requests.
- Renovate updates pinned SHAs, Maven, and npm dependencies in small pull requests.
- Long Testcontainers runs move to a larger runner or are split by module.

# Other possible approaches

1. One job that runs everything in sequence.
2. Actions by tag (`@v7`).
3. Podman in CI to match local work.
4. A separate workflow per folder with path filters.

# Why I did not choose those alternatives

1. Slower feedback, and one red step hides the state of the others.
2. Tags are mutable; the supply chain risk is the reason for the pin rule.
3. GitHub runners ship Docker; the images are OCI, so results are the same (spec decision).
4. More files to maintain; with five small jobs the gain is small. Path filters can come when the build gets slow.

# Key concepts to learn

- **Job graph (`needs`):** jobs run in parallel unless a job depends on another.
- **`GITHUB_TOKEN` permissions:** default scope per workflow; grant more per job only when needed.
- **SHA pinning:** reference an action by commit, so its code cannot change under you.
- **Dependency caches:** keyed by lockfiles (`pom.xml`, `package-lock.json`); a change creates a new cache.
- **Git file mode:** the executable bit is stored in Git, independent of Windows file attributes (`git update-index --chmod=+x`).

# Common mistakes

- Committing shell scripts from Windows without the executable bit.
- `npm install` in CI instead of `npm ci` (lockfile ignored).
- Forgetting `working-directory` in a monorepo: Maven or npm runs at the repository root and finds nothing.
- Broad default permissions (`write-all`) "to make it work".
- Uploading reports always: large artifacts on green runs cost storage; upload on failure.
- A PowerShell 5.1 commit message with double quotes passed as an argument: Git splits it (seen in T18); use `git commit -F <file>`.

# Small example

```yaml
java-integration:
  needs: java-unit
  runs-on: ubuntu-24.04
  defaults:
    run:
      working-directory: backend
  steps:
    - uses: actions/checkout@3d3c42e5aac5ba805825da76410c181273ba90b1 # v7.0.1
      with:
        persist-credentials: false
    - uses: actions/setup-java@d1374f8ac74474200d16ef8ecee22c7ae7a51880 # v6.3.0
      with: { distribution: temurin, java-version: "25", cache: maven }
    - run: ./mvnw --batch-mode --no-transfer-progress verify
```

Verified locally: actionlint (Podman) reports no issues; `./mvnw spotless:check` and `tsc --noEmit` pass. The green run on GitHub is checked after the push.

# How to think about this next time

- Run the CI commands locally on the same tools before the first push; check file modes and line endings for scripts.
- Give each job the smallest permissions and the fastest failure point.
- Pin everything that can change under you: actions, images, tool versions.
