#!/bin/sh
# PreToolUse guard for Bash: no pull request before the review, nor with code changed and no spec.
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
  block "il comando deve avere un solo gh pr create e un solo --head <branch>, così si sa quale branch controllare. Se il testo della pull request contiene \"gh pr create\" o \"--head\", passalo con --body-file."
branch=$(printf '%s\n' "$call" | sed -E "s/.* (--head|-H)[ =]+(\\\\\"|')?([^ ;&|)\\\\\"']*).*/\3/; s/^[^:]*://")
[ -n "$branch" ] || block "manca il nome del branch dopo --head."

hooks=$(cd "$(dirname "$0")" && pwd) || exit 2
cd "${CLAUDE_PROJECT_DIR:-.}" || exit 2
[ "$(git config "branch.$branch.reviewed")" = true ] ||
  block "su «${branch}» /review non ha ancora dato due verdetti «passa». Lancia /review prima di aprirla."

# The specs describe what is built: code that changes without them is how they fall behind.
# When the code of the application changed and no spec did, only a branch marked may go on.
# Names as they are, also with accents, and a file moved counts in the place it leaves too.
changed=$(git -c core.quotePath=false diff --no-renames --name-only "origin/main...$branch" 2>/dev/null) ||
  block "non riesco a confrontare «${branch}» con origin/main. Controlla che il branch esista in locale e lancia git fetch origin main."
printf '%s\n' "$changed" | sh "$hooks/needs-specs.sh"
case $? in
  0)
    [ "$(git config "branch.$branch.specs")" = unchanged ] ||
      block "su «${branch}» sono cambiati il codice o le migrazioni ma non openspec/specs/. Aggiorna le specifiche con la skill update-docs. Se il comportamento non cambia, dichiaralo: git config branch.${branch}.specs unchanged"
    ;;
  1) ;;
  # A script missing or broken must not let the pull request through.
  *) block "non riesco a controllare le specifiche: .claude/hooks/needs-specs.sh manca o non funziona." ;;
esac

exit 0
