#!/usr/bin/env bash
# PreToolUse hook of the pipeline-reader subagent. Blocks Bash commands that
# write to GitHub or push. It matches patterns, so it stops mistakes and plain
# injected commands; it is not a sandbox. Input it cannot read is blocked.
#
# A command word matches anywhere in a segment, after a prefix such as sudo,
# env, VAR=value, a path or a quote, so a quoted mention also blocks.
set -euo pipefail

WORD_START='(^|[^[:alnum:]_.-])([^[:space:]]*/)?'
ARGS='([[:space:]]+[^[:space:]|;&]+)*[[:space:]]+'
VERB_END='([^[:alnum:]_-]|$)'
GH="${WORD_START}gh${ARGS}"
GIT="${WORD_START}git${ARGS}"

WRITE_PATTERNS=(
  "${GH}(pr|issue)${ARGS}(merge|comment|review|edit|close|reopen|create|ready|lock|unlock|delete|transfer|pin|unpin|develop|update-branch)${VERB_END}"
  "${GH}label${ARGS}(create|edit|delete|clone)${VERB_END}"
  "${GH}release${ARGS}(create|edit|delete|upload|delete-asset)${VERB_END}"
  "${GH}workflow${ARGS}(run|enable|disable)${VERB_END}"
  "${GH}run${ARGS}(cancel|rerun|delete)${VERB_END}"
  "${GH}repo${ARGS}(create|edit|delete|archive|rename|fork|sync|set-default)${VERB_END}"
  "${GH}(secret|variable)${ARGS}(set|delete)${VERB_END}"
)

block() {
  echo "Blocked: $1" >&2
  exit 2
}

read_command() {
  jq -er '.tool_input.command // ""' | perl -0pe 's/\\\n//g'
}

split_segments() {
  perl -pe 's/\|\||&&|[;|&]/\n/g' <<<"$1"
}

matches_write_pattern() {
  local pattern
  for pattern in "${WRITE_PATTERNS[@]}"; do
    grep -qE "$pattern" <<<"$1" && return 0
  done
  return 1
}

is_git_push() {
  grep -qE "${GIT}push${VERB_END}" <<<"$1" &&
    ! grep -qE "${GIT}stash${ARGS}push${VERB_END}" <<<"$1"
}

is_api_write() {
  local segment="$1"
  grep -qE "${GH}api${VERB_END}" <<<"$segment" || return 1
  grep -qiE '(-X|--method)[[:space:]=]*(POST|PUT|PATCH|DELETE)' <<<"$segment" && return 0
  grep -qE '[[:space:]]graphql([^[:alnum:]_-]|$)' <<<"$segment" && {
    grep -qi 'mutation' <<<"$segment"
    return
  }
  grep -qiE '(-X|--method)[[:space:]=]*GET([^[:alnum:]]|$)' <<<"$segment" && return 1
  grep -qE '[[:space:]](-f|-F|--field|--raw-field|--input)([[:space:]=]|$)' <<<"$segment"
}

is_write() {
  matches_write_pattern "$1" || is_git_push "$1" || is_api_write "$1"
}

main() {
  command -v jq >/dev/null || block "jq is required by the pipeline-reader guard"
  local command segment
  command=$(read_command) || block "the hook input is not readable JSON"
  while IFS= read -r segment; do
    is_write "$segment" && block "pipeline-reader is read-only: report the action instead of running it"
  done < <(split_segments "$command")
  exit 0
}

main
