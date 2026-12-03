#!/usr/bin/env bash
# PreToolUse hook of the pipeline-reader subagent. Allows only read-only gh
# commands and local git commands; every other gh or git call is blocked.
# It reads words, so it stops mistakes and plain injected commands; it is not
# a sandbox: indirection such as eval or a variable that holds the command
# passes. Input it cannot read, and any error of the guard itself, block.
#
# A gh or git word is checked anywhere in a segment, after a prefix such as
# sudo, env, a path or a quote, so a mention such as `grep gh` also blocks.
set -euo pipefail
trap '[[ $? -eq 0 ]] || exit 2' EXIT

GH_READ_GROUPS=' search status version help --version --help '
GH_READ_COMMANDS=' pr:view pr:diff pr:list pr:checks pr:status issue:view issue:list issue:status run:view run:list run:watch workflow:view workflow:list release:view release:list repo:view label:list cache:list ruleset:view ruleset:list auth:status '
GIT_LOCAL_COMMANDS=' status diff log show rev-parse rev-list fetch pull worktree switch checkout branch merge-base ls-files ls-tree ls-remote grep blame cat-file describe tag for-each-ref shortlog stash add commit merge rebase reset restore clean apply cherry-pick revert remote config init clone show-ref symbolic-ref name-rev diff-tree diff-index format-patch range-diff check-ignore check-attr var help version count-objects reflog notes mv rm '

block() {
  echo "Blocked: $1. pipeline-reader is read-only: report the action instead of running it" >&2
  exit 2
}

read_command() {
  jq -er '.tool_input.command // ""' | perl -0pe 's/\\\n//g'
}

remove_quotes() {
  tr -d "'\"\\\\" <<<"$1"
}

split_segments() {
  perl -pe 's/\|\||&&|[;|&()`]/\n/g' <<<"$1"
}

remove_comment() {
  sed -E 's/(^|[[:space:]])#.*$//' <<<"$1"
}

require_get() {
  local method
  method=$(tr '[:lower:]' '[:upper:]' <<<"$1")
  [[ "$method" == GET ]] || block "gh api with method '$1'"
}

check_api_short_flags() {
  local letters="$1" next="$2" letter
  while [[ -n "$letters" ]]; do
    letter="${letters:0:1}"
    letters="${letters:1}"
    case "$letter" in
      f | F) block "gh api with a request field" ;;
      X) require_get "${letters:-$next}" && return 0 ;;
      H | q | t | p) return 0 ;;
    esac
  done
}

check_gh_api() {
  while (($#)); do
    case "$1" in
      *graphql*) block "gh api graphql" ;;
      --input* | --field* | --raw-field*) block "gh api with a request body" ;;
      --method=*) require_get "${1#--method=}" ;;
      --method | -X) require_get "${2:-}" && shift ;;
      --*) ;;
      -*) check_api_short_flags "${1#-}" "${2:-}" ;;
    esac
    shift
  done
}

check_gh() {
  local group="${1:-}" action="${2:-}"
  if [[ "$group" == api ]]; then
    shift
    check_gh_api "$@"
  elif [[ -n "$group" && "$GH_READ_GROUPS" != *" $group "* && "$GH_READ_COMMANDS" != *" $group:$action "* ]]; then
    block "gh $group $action is not a read-only gh command"
  fi
}

reject_alias() {
  [[ "$1" != *alias.* ]] || block "a git alias definition"
}

count_git_options() {
  local count=0
  while [[ "${1:-}" == -* ]]; do
    case "$1" in
      -c | -C | --git-dir | --work-tree | --namespace | --config-env) count=$((count + 1)) && shift ;;
    esac
    count=$((count + 1))
    shift
  done
  echo "$count"
}

check_git() {
  local argument options command
  for argument in "$@"; do
    reject_alias "$argument"
  done
  options=$(count_git_options "$@")
  command="${*:options+1:1}"
  [[ -z "$command" || "$GIT_LOCAL_COMMANDS" == *" $command "* ]] || block "git $command is not a local git command"
}

check_word() {
  local name="${1##*/}"
  shift
  case "$name" in
    gh) check_gh "$@" ;;
    git) check_git "$@" ;;
  esac
}

check_segment() {
  local words index
  read -ra words <<<"$(remove_comment "$1")"
  for ((index = 0; index < ${#words[@]}; index++)); do
    check_word "${words[@]:index}"
  done
}

main() {
  command -v jq >/dev/null || block "jq is required by the pipeline-reader guard"
  local command segment
  command=$(read_command) || block "the hook input is not readable JSON"
  while IFS= read -r segment; do
    check_segment "$segment"
  done < <(split_segments "$(remove_quotes "$command")")
}

main
