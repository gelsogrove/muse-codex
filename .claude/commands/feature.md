---
description: Plans a feature from a task in docs/jira/ or from free text, together with the PRD, before writing code
argument-hint: task ID in docs/jira/ or a free-text description
---

Before writing any code for: $ARGUMENTS

1. If the argument is a task ID, find the task under `docs/jira/` and read its description, subtasks and acceptance criteria. If it is not there, read it with the Atlassian tool if it is connected; otherwise say so and ask the user to paste it.
2. If the argument is free text, use it as it is.
3. Read `docs/prd/utenti.md`, `docs/prd/flussi.md`, `docs/prd/modello.md` and `docs/prd/requisiti.md`.
4. Identify the rules, terms and flows the feature touches.
5. Point out anything unclear, in the task or in the PRD, without inventing it: ask the user.
6. Propose a plan: files to create or change, tests to write, agents to run at the end.

Do not write code until the user approves the plan.
