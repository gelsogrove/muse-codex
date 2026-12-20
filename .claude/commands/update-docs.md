---
description: Updates docs/ and README.md according to the current changes
---

Read the current changes (`git status --short`, `git diff`, `git diff --staged`), then check the documents that describe what changed: `docs/prd/`, `docs/setup.md` and `README.md`. The rules are in `.claude/rules/docs.md`.

Update only the documents that the change makes wrong. Do not duplicate information that is already in another file, and do not document features that are not implemented yet.

At the end, list the files you changed and state explicitly which ones needed no change.
