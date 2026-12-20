---
description: Takes a feature from proposal to pull request, with human checkpoints at the key points
argument-hint: task ID in docs/jira/ or a free-text description
---

Deliver this feature: $ARGUMENTS

Follow the steps in order. After each step, state its status: `DONE`, `BLOCKED` (with the reason) or `WAITING FOR YOU`. Do not start a step while the previous one is blocked.

0. **Branch.** The working tree must be clean; if it is not, stop and ask. Then run `git checkout main`, `git pull --ff-only origin main`, and create the branch `feature/<TASK-ID>-<short-name>` (only `feature/<short-name>` when there is no task ID).

1. **Context.** If the argument is a task ID, read that task in `docs/jira/`; otherwise use the text. Read `docs/prd/requisiti.md`, `docs/prd/flussi.md` and `docs/prd/modello.md`. Summarise what changes and which rules are involved.

2. **Proposal.** Use `/opsx:propose` to create the change with proposal, design, specs and tasks. Never invent a requirement: write every open question and assumption in `design.md`. List them, ask me to approve the proposal, and do not continue without approval.

3. **Implementation.** Use `/opsx:apply`, in this order:
   - run `npm run test:unit` first: the existing tests must pass before you change anything;
   - backend domain and use cases: TDD. Write the failing test, check that it fails for the expected reason, write the minimum code, then refactor with green tests;
   - adapters and frontend: follow the rules in `.claude/rules/` and add their tests in the same step (integration tests for adapters);
   - never modify an existing test to make it pass. If an intended behaviour change requires it, stop and ask;
   - run the unit tests and the lint again.

4. **Verification.** Run `/verify`. If a test or the build fails, go back to step 3. If a script or tool is missing, mark the step `BLOCKED` and tell me: do not loop. If the change touches the UI or a user flow, the end-to-end test of that flow must exist and pass.

5. **Manual check.** Stop and ask me to try the feature. If it does not work, go back to step 3.

6. **Review.** Run `/review`: it runs both `code-reviewer` and `security-reviewer`. Fix the problems found in the code of this feature, and run `/verify` again after any fix.

7. **Acceptance.** Make a table with every acceptance criterion of the task or requirements, and every item of the Definition of done in `CLAUDE.md`: status (met, partial, missing) and evidence. Never mark anything as met without evidence. If there are gaps, ask me how to proceed.

8. **Documentation.** Run `/update-docs` if the change alters a behaviour or the project setup. Run `/opsx:archive` only if all tasks are complete.

9. **Commit and pull request.** Run `/commit`, then `/create-pr`. Never push without my confirmation.
