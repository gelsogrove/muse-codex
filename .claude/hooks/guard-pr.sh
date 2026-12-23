#!/bin/sh
# PreToolUse guard for Bash: no pull request before the review.
# /review marks the branch in the Git config, which all the worktrees share.
# Exit code 2 blocks the tool call and sends the message to Claude.

block() {
  echo "Pull request bloccata: $1" >&2
  exit 2
}

# Matches the raw JSON, so that jq is not needed. When in doubt it blocks:
# a text that contains the command, such as a commit message, may match too.
open='gh +((-R|--repo) +[^ ]+ +)?pr +(create|new)'
call=$(grep -oE "(\"command\": ?\"|\\\\n|[;&|(]|then|do|else) *([A-Za-z_]+=[^ ]* +)*$open.*") || exit 0
# Only the command, without the JSON fields that follow it.
call=$(printf '%s\n' "$call" | sed -E 's/^"command": ?"//; s/([^\\])".*/\1/')

# The command may run in a folder on another branch: only --head tells which one.
once() { [ "$(printf '%s\n' "$call" | grep -oE "$1" | grep -c .)" = 1 ]; }
{ once "$open" && once ' (--head|-H)[ =]'; } ||
  block "il comando deve avere un solo gh pr create e un solo --head <branch>, così si sa quale branch controllare. Se il testo li cita, passalo con --body-file."
branch=$(printf '%s\n' "$call" | sed -E "s/.* (--head|-H)[ =]+(\\\\\"|')?([^ ;&|)\\\\\"']*).*/\3/; s/^[^:]*://")
[ -n "$branch" ] || block "manca il nome del branch dopo --head."

cd "${CLAUDE_PROJECT_DIR:-.}" || exit 2
[ "$(git config "branch.$branch.reviewed")" = true ] && exit 0
block "su «${branch}» /review non ha ancora dato due verdetti «passa». Lancia /review prima di aprirla."
