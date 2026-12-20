---
description: Creates a commit with a message in the project format, after confirmation
---

Create a commit for the requested changes, following the format of the `commit-message` skill.

1. Show `git status` and `git diff --staged` (or `git diff` if nothing is staged).
2. If nothing is staged, propose which files to add. Never add sensitive files such as `.env`.
3. Propose the commit message and wait for confirmation.
4. Only after confirmation, create the commit. End the message with Claude's Co-Authored-By attribution line.

Do not push: push only if the user asks.

Changes to include, if given: $ARGUMENTS
