---
description: Reviews the current changes with code-reviewer and security-reviewer
---

Review the current changes.

1. Build the list of changed files: `git status --short` (it includes new files, which `git diff` does not show) and, if the branch has commits, `git diff --name-only main...HEAD`. If there are no changes, say so and do not start any agent.
2. Run the `code-reviewer` agent on those files, passing it the list.
3. Run the `security-reviewer` agent on the same files.

Report the two verdicts, "pass" or "fail", with the problems found ordered by severity.

Area to focus on, if given: $ARGUMENTS
