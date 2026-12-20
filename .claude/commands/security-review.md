---
description: Reviews the current changes with security-reviewer (OWASP Top 10:2025)
---

1. Build the list of changed files: `git status --short` (it includes new files, which `git diff` does not show) and, if the branch has commits, `git diff --name-only main...HEAD`. If there are no changes, say so and do not start the agent.
2. Run the `security-reviewer` agent on those files, passing it the list.

Report the verdict, "pass" or "fail", with the problems ordered by severity: file, line, how it can be exploited and how to fix it.

Area to focus on, if given: $ARGUMENTS
