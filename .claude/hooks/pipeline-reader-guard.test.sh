#!/usr/bin/env bash
# Runs the pipeline-reader guard on commands it must block and commands it
# must allow. Prints ok when every case passes.
set -euo pipefail

GUARD="$(cd "$(dirname "$0")" && pwd)/pipeline-reader-guard.sh"
FAILURES=0

MUST_BLOCK=(
  "gh pr merge 3 --rebase"
  "sudo gh issue comment 3 --body x"
  "gh pr review 3 --approve"
  "gh label create approved"
  "gh alias set m 'pr merge'"
  "gh m 3"
  "gh gist create notes.md"
  "gh ssh-key add key.pub"
  "gh repo deploy-key add key.pub"
  "gh extension install owner/gh-ext"
  "gh cache delete --all"
  "gh project item-add 1 --owner o --url u"
  "gh auth token"
  "gh -R owner/repo pr merge 3"
  '"g"h pr merge 3'
  "gh 'pr' 'merge' 3"
  "/usr/local/bin/gh pr merge 3"
  "echo \$(gh pr merge 3)"
  "bash -c 'gh pr merge 3'"
  "gh api repos/o/r/issues/3/comments -f body=x"
  "gh api repos/o/r/issues/3/comments -fbody=x"
  "gh api repos/o/r/issues/3/comments -Fbody=x"
  "gh api repos/o/r/issues/3/comments --field=body=x"
  "gh api repos/o/r/issues/3/comments --raw-field body=x"
  "gh api repos/o/r/issues/3/comments --input body.json"
  "gh api -X 'DELETE' repos/o/r/git/refs/heads/main"
  'gh api -X "POST" repos/o/r/issues'
  "gh api -XPUT repos/o/r/pulls/3/merge"
  "gh api -iX PUT repos/o/r/pulls/3/merge"
  "gh api --method=patch repos/o/r/issues/3"
  "gh api --method PUT repos/o/r/pulls/3/merge"
  "gh api -X GET repos/o/r/issues -f q=x"
  "gh api graphql -F query=@m.graphql"
  "gh api graphql -f query=\"\${q}ion{x}\""
  "git push origin main"
  "git push origin main # git stash push"
  "git -c x=y push"
  "git -C /tmp/repo push"
  "git config alias.p push"
  "git -c alias.p=push p origin main"
  "git p origin main"
  "git send-pack origin main"
  "git submodule foreach git push"
  "cd /tmp && git push"
  "ls; git push"
  "not json"
)

MUST_ALLOW=(
  "gh pr view 3 --json author,headRefOid"
  "gh pr diff 3"
  "gh pr list --state open"
  "gh pr checks 3 --watch"
  "gh issue view 12 --comments"
  "gh issue list --label bug"
  "gh run list --branch main"
  "gh run view 123 --log-failed"
  "gh release view v1.0.0"
  "gh repo view --json defaultBranchRef --jq .defaultBranchRef.name"
  "gh label list"
  "gh search issues tar"
  "gh auth status"
  "gh --version"
  "gh api repos/o/r/rules/branches/main"
  "gh api -X GET repos/o/r/pulls/3 --jq .head.sha"
  "gh api --method=get repos/o/r/pulls"
  "gh api -H 'Accept: application/vnd.github+json' repos/o/r/pulls --paginate"
  "gh api repos/o/r/issues --jq '.[] | \"#\\(.number)\"'"
  "git status --short --branch"
  "git -C /tmp/repo log --oneline -5"
  "git -c core.pager=cat diff main...HEAD"
  "git stash push -m scratch"
  "git fetch origin && git rev-parse HEAD"
  "git pull --ff-only"
  "git merge-base --is-ancestor abc main"
  "git worktree add /tmp/wt 92f8948"
  "git --version"
  "git show 92f8948:README.md # a comment with git push"
  "npm ci && npm run verify"
  "grep -rn TODO src"
  "echo \$(git rev-parse HEAD)"
  ""
)

run_guard() {
  local input
  input=$(jq -n --arg command "$1" '{tool_input: {command: $command}}')
  [[ "$1" == "not json" ]] && input="not json"
  "$GUARD" <<<"$input" 2>/dev/null
}

guard_status() {
  local status=0
  run_guard "$1" || status=$?
  echo "$status"
}

expect() {
  local expected="$1" command="$2" status
  status=$(guard_status "$command")
  [[ "$status" == "$expected" ]] && return 0
  echo "FAIL (expected exit $expected, got $status): $command" >&2
  FAILURES=$((FAILURES + 1))
}

main() {
  local command
  for command in "${MUST_BLOCK[@]}"; do expect 2 "$command"; done
  for command in "${MUST_ALLOW[@]}"; do expect 0 "$command"; done
  [[ "$FAILURES" -eq 0 ]] || exit 1
  echo ok
}

main
