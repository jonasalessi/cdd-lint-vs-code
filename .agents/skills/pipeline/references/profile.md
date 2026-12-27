# Project profile

## Repository

| Fact | Value |
| --- | --- |
| Project | CDD Lint (`cdd-lint-vscode`, Marketplace ID `jonasalessi.cdd-lint-vscode`) |
| Trusted instructions | `CONTRIBUTING.md`, `README.md` |
| Default branch | `main` |
| Branch protection | changes reach `main` only through a PR; a merge needs green `verify` on the three platforms, resolved conversations and the approval of the maintainer on the last push; only the maintainer creates a `v*` tag: give them the tag commands and wait |
| Branch naming | `<type>/<slug>`, `<type>` a Conventional Commits type (`ci/fix-windows-and-actions`); dependency bumps on `chore/bump-deps` |
| Commit convention | Conventional Commits `<type>(<scope>): <subject>`, imperative, lowercase; types `feat`, `fix`, `docs`, `test`, `ci`, `chore`; scope is the feature folder under `src/` (`binary`, `install`, `icp-details`); no `Co-Authored-By` or agent trailer |
| Merge strategy | rebase, `gh pr merge <N> --rebase --delete-branch` after the maintainer approves; `--squash` with a conforming subject when the commits break the convention; `main` has no merge commits |
| Labels | approval `approved`, decision `needs-decision` (create both on first use), question `question`, duplicate `duplicate`, decline `wontfix` or `invalid` |

## Build

| Fact | Value |
| --- | --- |
| Setup after clone | `npm ci`, and a `cdd` binary v0.1.0 or later on `PATH` (else `CDD_BIN="$(node scripts/fetch-cdd.mjs)"`); no git hooks |
| Gate | `CDD_BIN="$(command -v cdd)" npm run verify`; without `cdd` on `PATH`, `CDD_BIN="$(node scripts/fetch-cdd.mjs)" npm run verify`; for a change that does not touch the extension, the parts in `CLAUDE.md` (Which tests to run), with the rest in CI; a release always runs the full gate |
| Hosted CI | workflow `CI` (`.github/workflows/ci.yml`), job `verify` on `ubuntu-latest`, `macos-latest`, `windows-latest`; `actionlint` checks the workflows on `ubuntu-latest`; job `coverage` on `ubuntu-latest` (`npm run test:coverage`, Codecov upload) |
| Real entry point | `npm run build`, then `code --extensionDevelopmentPath="$PWD" <dir>`; in `<dir>` a config from `cdd init --yes --languages typescript` (or `contract/fixtures/no-violation/cdd.config.yaml`) and a small `.ts` file; read the CodeLens, the Problems panel, the CDD language status item and the `CDD` Output Channel; the binary alone: `cdd check <file> --all --explain --format json` |

## Dependencies

| Fact | Value |
| --- | --- |
| Manifests | `package.json`, `package-lock.json`; action pins in `.github/workflows/*.yml` |
| Bot | `dependabot[bot]` (`.github/dependabot.yml`): `npm` touches `package.json`, `package-lock.json`, prefix `chore(deps)` or `chore(deps-dev)`, never `@types/vscode`; `github-actions` touches `.github/workflows/*.yml`, prefix `ci`; security updates enabled |
| Update commands | `npm update <package> ...`, then `npm ci` |
| Registry check | npm: `npm view "<package>@<version>" dist.integrity`; Actions: `gh api "repos/<owner>/<action>/git/ref/tags/<tag>"` |
| Advisory tool | `npm audit --omit=dev` (bundled runtime: `tar`, `yaml`, `yauzl`; a finding blocks a release), `npm audit` (dev toolchain); lockfile check `npm ci` |

## Release

| Fact | Value |
| --- | --- |
| Changelog | `CHANGELOG.md`, Keep a Changelog; next version under `## X.Y.Z (not released)` with `### Added`, `### Changed`, `### Fixed`, `### Removed`; **Breaking** marks a changed setting, command ID or supported `cdd` range; release replaces `(not released)` with `(YYYY-MM-DD)`; no compare links |
| Release mechanism | workflow `Release` (`.github/workflows/release.yml`) on a pushed `vX.Y.Z` tag that must equal `v` + `package.json` `version`; bump with `npm version X.Y.Z --no-git-tag-version` and the VSIX name in `CONTRIBUTING.md`, commit `chore(release): X.Y.Z` through a PR; only the maintainer can create a `v*` tag: give them the tag commands and wait; the workflow runs the gate, publishes the GitHub Release with `cdd-lint-vscode-X.Y.Z.vsix`, jobs `publish-marketplace` and `publish-open-vsx` wait for the maintainer to approve the `release` environment, then publish it to the Marketplace and to Open VSX; verify with `gh release view vX.Y.Z`, `npx vsce show jonasalessi.cdd-lint-vscode --json` and `npx ovsx show jonasalessi.cdd-lint-vscode`; does not publish on a push to `main` |

## Docs and contracts

| Fact | Value |
| --- | --- |
| Behaviour docs | `README.md`: Features, How it works, Configuration (settings and commands tables), The `cdd` binary; limitations: Requirements and limitations, Troubleshooting; architecture: `CONTRIBUTING.md` |
| Specs | none: the approved proposal comment on the issue, with numbered requirements and one acceptance case each, is the spec |
| Contracts | `cdd check <file> --all --explain --format json` and `cdd version`, read by `src/analysis/parseReport.ts`, `src/analysis/classifyRun.ts`, `src/binary/parseCddVersion.ts`, tested in `contract/` with `contract/fixtures/`; the `contributes` block of `package.json` (settings `cdd.*`, command IDs, capabilities), tested by `src/manifest.test.ts`; VSIX content list `allowedFiles` in `scripts/check-vsix.mjs` |

## Security

| Surface | Where |
| --- | --- |
| Workspace trust | `package.json` `capabilities`: `untrustedWorkspaces.supported: false`, `virtualWorkspaces: false` |
| Path resolution | `src/config/findConfig.ts` (stops at the workspace folder root), `src/analysis/relativePosixPath.ts` |
| Config parsing | `src/config/readOutputFile.ts` (`yaml`, `reporter.outputFile`; such a config is skipped) |
| Parsers of binary output | `src/analysis/parseReport.ts`, `src/binary/parseCddVersion.ts`, `src/analysis/classifyRun.ts` |
| Binary choice | `src/binary/BinaryResolver.ts` (`cdd.binaryPath` with `scope: machine`, then `cdd` and `cdd-lint` on `PATH`, then the managed binary), `src/binary/findOnPath.ts` |
| Process execution | `src/analysis/runCddCheck.ts`, `src/binary/validateBinary.ts` (`execFile`, argv, `shell: false`), the terminal of `src/config/createConfigCommand.ts` (`shellPath`) |
| Network and install | `src/install/downloadAsset.ts` (`https:` to `github.com`, `*.githubusercontent.com`, 5 redirects, 60 s), `verifyChecksum.ts` against `pinnedAssets` in `src/binary/pinnedRelease.ts`, `extractBinary.ts`, `installManagedBinary.ts` (`staging-*` in global storage), consent in `installFlow.ts`; `scripts/fetch-cdd.mjs` in CI |
| Resource bounds | `checkTimeLimitMs` 10 s `SIGKILL` in `runCddCheck.ts`, `versionTimeLimitMs` 5 s in `validateBinary.ts`, `execFile` output buffer, download time limit, 50 ms delay and one pipeline per document in `requestQueue.ts` |
| Logs | `CDD` Output Channel, `src/logging/logger.ts` |
| CI permissions | `release.yml` `contents: read`, only job `release` has `contents: write`, only jobs `publish-marketplace` and `publish-open-vsx` have `id-token: write` (Trusted Publishing with OIDC, no stored secret) and run in the `release` environment (`v*` tags, approval of the maintainer); `ci.yml` `contents: read`, only job `coverage` has `id-token: write` (Codecov upload with OIDC); actions pinned to a commit SHA (`src/workflows.test.ts`) |
| Dependency directives | `package.json`: no `overrides`, no `git+`, `file:` or `github:` source |

| Actor | Controls |
| --- | --- |
| Hostile workspace author | source files, file names (commas, `..`, long paths), symlinks, `cdd.config.yaml` with `reporter.outputFile`, huge or nested files, workspace settings |
| Local `PATH` | a `cdd` or `cdd-lint` executable earlier on `PATH`, a crafted `version` line or report |
| Release publisher and network | cdd-lint release assets on `github.com`, redirects to `*.githubusercontent.com`, archive content |
| Contributor | PR code, tests, fixtures, `package.json` scripts, workflows, `scripts/` |
| Dependency maintainer | npm packages (`tar`, `yaml`, `yauzl` in the bundle; the dev toolchain), GitHub Actions |
| CI | `GITHUB_TOKEN`, the OIDC identity token of the jobs `coverage`, `publish-marketplace` and `publish-open-vsx`, the `v*` tag that starts a release |
