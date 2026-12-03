---
name: dependency-bump
description: Land Dependabot or Renovate pull requests for CDD Lint (cdd-lint-vscode) as one consolidated update. Verifies each bump comes from the public npm registry with the integrity the lockfile records (or that the action tag exists on GitHub), updates the packages together with npm update, runs CDD_BIN="$(command -v cdd)" npm run verify once, and opens one PR that closes every bot PR. Use only for bot-authored PRs that touch package.json, package-lock.json or action pins in .github/workflows/*.yml; anything else goes to pr-audit.
metadata:
  author: Jonas Alessi
  reference: Skills pr-audit and pipeline from the same set
  version: 848546d
---

# Dependency bump

Several bot PRs are one unit of work. Consolidate them, verify the whole set
with one gate, and land one change.

## Step 1: inventory

```sh
gh pr list --state open --json number,title,author,headRefName,files,url \
  --jq '.[] | select(.author.is_bot or (.author.login | test("dependabot|renovate")))'
```

A PR qualifies when its files are only `package.json`, `package-lock.json`
or `.github/workflows/*.yml`, and the title is a plain bump. Anything else
is handed to `pr-audit`. Two bumps need a closer look before they qualify:

- `@types/vscode` is pinned to `1.90.0`, equal to `engines.vscode`
  (`^1.90.0`); `vsce` refuses a VSIX whose `@types/vscode` is newer than
  the engine. A bump only lands together with a deliberate move of
  `engines.vscode`, which is a `pr-audit` change, and `npm run package`
  must pass on it.
- A major version, or a package whose name changed: hand it to
  `pr-audit`.

## Step 2: supply-chain floor

For each bumped package confirm the version exists on the public npm
registry under the expected name, with the `integrity` that
`package-lock.json` records; for each action confirm the tag exists on its
repository:

```sh
npm view "<package>@<version>" dist.integrity
gh api "repos/<owner>/<action>/git/ref/tags/<tag>"
```

A version the registry does not know, a package that resolves only from a
git, file or tarball source, a renamed package, a name one character away
from a known one, or a new `preinstall`, `install` or `postinstall` script
stops the batch and goes to `pr-audit`.

## Step 3: consolidate

```sh
git switch -c chore/bump-deps main
```

```sh
npm update <package> <package> ...
npm ci
git diff -- package.json package-lock.json
```

The target is the newest version the existing ranges allow, which may be
newer than the bot proposed; note that in the report. Do not widen a
range, jump a major, move an exact pin, or add an `overrides` entry to
chase a version.

For a workflow action bump, edit the pin to the version the bot proposed
and nothing else.

## Step 4: gate once

```sh
CDD_BIN="$(command -v cdd)" npm run verify
```

If it fails, find whether the cause is the bump, the environment or a
pre-existing fragility, make the smallest fix as its own commit on the same
branch, and rerun. Never un-bundle the batch back into per-PR merges to
bisect; bisect in a scratch worktree and express the result as a pin.

## Step 5: land

```sh
git add package.json package-lock.json   # or .github/workflows/<file>.yml for action pins
git commit -m "chore(deps): bump <a> to <x> and <b> to <y>"   # ci: bump <action> to <tag> when only workflow pins change
git push -u origin chore/bump-deps
gh pr create --base main --title "chore(deps): bump dependencies" --body "Closes #A
Closes #B"
gh pr checks --watch
gh pr merge --rebase --delete-branch
```

Every bot PR the merge did not close gets a comment with the reason and is
closed by hand. A deferred bump is never left silently open with a red
build: comment, then close it or open a tracking issue.

```sh
gh pr list --state open --json number,author --jq '.[] | select(.author.is_bot)'
```

## Output

```markdown
## Dependency bump

- Closed: #A, #B
- Versions: <package> a -> b (newer than the bot's c), ...
- CDD_BIN="$(command -v cdd)" npm run verify: <result>; CI: <conclusion> on <SHA>
- Handed to pr-audit: #C (<reason>)
- Deferred and closed with a comment: #D (<reason>)
```
