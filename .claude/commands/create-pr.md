---
description: Prepares a pull request with the repository template, after confirmation
---

Prepare a pull request for the changes of the current branch.

1. If the current branch is `main`, stop and ask.
2. If there are uncommitted changes that belong to the PR, ask whether to include them.
3. Fill in the template in `.github/PULL_REQUEST_TEMPLATE.md`: every relevant section, with no box or field left empty without a reason. Copy the acceptance criteria from the task.
4. Show the draft title and body and wait for explicit confirmation. The confirmation covers both the push and the PR.
5. Only after confirmation: `git push -u origin <branch>`, then `gh pr create --base main` with the approved body. If the pre-push hook blocks the push, report it. Never use `--no-verify`.

End the PR body with Claude's attribution line.
