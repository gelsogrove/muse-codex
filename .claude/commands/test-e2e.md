---
description: Runs the Playwright end-to-end tests and reports the real result
---

Run `npm run test:e2e` from the project root.

Report the real result: how many tests pass and how many fail. For each failure give the spec and the step where it stopped, and use the Playwright trace, if available, to find the cause. If the script does not exist, report it as an error. Do not rerun a test until it passes: an intermittent test must be analysed.
