#!/bin/sh
# PreToolUse guard for Bash: no pull request before the review.
# /review writes the branch name in .git/review-passed when both verdicts pass.
# Exit code 2 blocks the tool call and sends the message to Claude.

# Only a real call counts, not a text that mentions the command.
grep -qE '("command": ?"|[;&|] *|\\n *)gh pr create' || exit 0

cd "${CLAUDE_PROJECT_DIR:-.}" || exit 2
branch=$(git branch --show-current)
passed=$(cat "$(git rev-parse --git-path review-passed)" 2>/dev/null)
[ -n "$branch" ] && [ "$passed" = "$branch" ] && exit 0

echo "Pull request bloccata: su questo branch /review non ha ancora dato due verdetti «passa». Lancia /review prima di aprirla." >&2
exit 2
