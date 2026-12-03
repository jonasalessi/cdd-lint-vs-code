---
name: post-audit
description: Audit the combined state of main after a batch of merges and before a release of CDD Lint (cdd-lint-vscode). Checks provenance of every commit in the range, cross-change interactions, the README and CHANGELOG.md ledger, npm audit advisories, and that CDD_BIN="$(command -v cdd)" npm run verify and the CI workflow are green on the exact SHA. Use after resolving more than three tickets, or as the gate before release.
metadata:
  author: Jonas Alessi
  reference: Skills release, security-audit and pipeline from the same set
  version: 848546d
---

# Post-audit

Audit the final tree, not the sum of optimistic PR summaries. This is the
last gate before a release. It does not release.

## Phase 0: freeze the range

```sh
git switch main && git pull --ff-only
git status --short --branch
BASE_SHA=${LAST_CLEAN_AUDIT_SHA:-$(git describe --tags --abbrev=0 2>/dev/null || git rev-list --max-parents=0 HEAD)}
HEAD_SHA=$(git rev-parse HEAD)
RANGE="$BASE_SHA..$HEAD_SHA"
```

For an incremental audit after a batch, `BASE_SHA` is the last SHA a clean
post-audit recorded; otherwise it is the last tag. If `HEAD` moves during
the audit, inspect the new commits and rerun the affected phases.

## Phase 1: provenance

```sh
git log --first-parent --format='%h %an %s' "$RANGE"
git log --no-merges --format='%h %an %s' "$RANGE"
git diff --stat "$RANGE"
git diff --name-status "$RANGE"
git diff --check "$RANGE"
```

Every PR lands with `gh pr merge --rebase`, so `main` has no merge commits
and a PR may span several commits; a direct push to `main` is also
accepted. Map each commit to its PR and issue
(`gh api repos/{owner}/{repo}/commits/<sha>/pulls`), and check that no
direct commit escaped an audit, every referenced issue is closed, and every
commit message reads `<type>(<scope>): <subject>` in Conventional Commits.

## Phase 2: composition sweep

Read the merged code around the hunks, not the hunks alone:

1. Two changes that each keep a contract may break it together: run
   `CDD_BIN="$(command -v cdd)" npm run test:contract`, which runs the real
   `cdd check <file> --all --explain --format json` and `cdd version` on
   `contract/fixtures/`, and compare the `contributes` block of
   `package.json` with the settings and commands tables of `README.md`.
2. A rule that lives in two places now disagrees: compare `pinnedAssets`
   in `src/binary/pinnedRelease.ts` with `assets` in
   `scripts/fetch-cdd.mjs`, `.vscodeignore` with `allowedFiles` in
   `scripts/check-vsix.mjs`, and the CodeLens (`src/code-lens/`), the
   diagnostics (`src/diagnostics/`) and the status item (`src/status/`)
   when the range changed how a record is read.
3. Config composition: the repository has no `cdd.config.yaml` of its
   own; the fixtures in `contract/fixtures/` and `e2e/workspace/` must still
   validate and pass, and a changed default of a `cdd.*` setting may change
   what an existing user setup means.
4. Helper drift: duplicated path handling, platform checks (`win32`
   executable names, `PATH` delimiters), timeouts or error mapping across
   `src/analysis/`, `src/binary/`, `src/install/` and `src/config/`.
5. Test masking: a helper or fixture from one change lets another change's
   test pass without exercising production code.

## Phase 3: security sweep

Inspect the range for executable bits, symlinks, binaries, encoded blobs,
new dependencies, dependencies from `git+`, `file:` or `github:` sources or
an `overrides` block, workflow permission changes and process execution
outside `src/analysis/runCddCheck.ts`, `src/binary/validateBinary.ts` and
the terminal of `src/config/createConfigCommand.ts`. Run:

```sh
npm audit --omit=dev
npm audit
```

The first command covers what ships in the VSIX bundle (`tar`, `yaml`,
`yauzl`); a finding there blocks the release. The second covers the dev
toolchain that runs in CI next to `VSCE_PAT`; report its findings and
their path (for example `@vscode/vsce`, `vitest`, `@vscode/test-cli`).

Run `security-audit` over the range when it touched `src/install/`,
`src/binary/`, `src/analysis/runCddCheck.ts`, `src/config/`, the
capabilities or the `cdd.binaryPath` scope in `package.json`,
`scripts/fetch-cdd.mjs` or a workflow. Any credible malicious behaviour
blocks the release.

## Phase 4: docs and release ledger

Build the list of user-visible surfaces from the diff, not from PR prose:
commands, settings, supported file extensions, the binary discovery order,
the install prompt and its consent, status texts and notifications, the
pinned cdd-lint version, the minimum VS Code version. For each one confirm
that `README.md` (Features, How it works, Configuration, The `cdd` binary,
Requirements and limitations, Troubleshooting) and the architecture of
`CONTRIBUTING.md` still describe the current behaviour, and that
`CHANGELOG.md` has its line under the `## X.Y.Z (not released)` heading in
the right category; an entry that landed under an already released heading
is a finding.

Recommend the version from the ledger: entries under Fixed (or Security)
only give a patch; any entry under Added, Changed or Removed gives a
minor; any entry marked **Breaking** gives a major, or a minor while the
major is still 0. Name the single entry that forces the recommendation.

## Phase 5: gates on the exact SHA

```sh
CDD_BIN="$(command -v cdd)" npm run verify
gh run list --branch main --commit "$HEAD_SHA" --json name,conclusion,url
```

Both must be green on `HEAD_SHA` itself. A green run on a PR head does not
count for the merged tree. Never call a pending, skipped or cancelled job
green.

## Phase 6: fix loop

Order findings by security and data loss, then correctness, then docs and
tests. Fix each through `resolve` as its own ticket and PR, then rerun this
audit over the extended range. Nothing is tagged while a blocking finding
is open.

## Output

```markdown
## Post-audit: <BASE_SHA>..<HEAD_SHA>

Commits audited: <n> (<#PR -> #issue> ...)
Gates: CDD_BIN="$(command -v cdd)" npm run verify <result>; CI <conclusion> <url>

### Findings
- [SEVERITY] path:line - impact and required fix (severities as in `pr-audit`)

### Security
- <sweep result, npm audit result>

### Docs and changelog ledger
- <complete | stale: file and surface>
- Version recommendation: patch | minor | major, forced by <entry> | maintainer names the version

Release readiness: ready | blocked by <findings>
```

When readiness is `ready`, record `LAST_CLEAN_AUDIT_SHA=<HEAD_SHA>` for
later audits in the same conversation and for the release.
