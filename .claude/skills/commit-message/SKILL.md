---
name: commit-message
description: Writes the commit message in the project format. Use it when the user asks to commit or to prepare a commit message.
---

# Commit message

1. Read `git diff --staged`. If it is empty, read `git diff` and `git status --short` (new files do not appear in the diff).
2. First line: `type: summary`, in English, imperative mood, max 70 characters.
   Allowed types: feat, fix, test, docs, refactor, chore.
3. A blank line, then 1-3 lines on why the change was made (not what changed: the diff already shows it).
4. Never create the commit before the user has confirmed the message.
