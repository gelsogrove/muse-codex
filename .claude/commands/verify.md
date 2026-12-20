---
description: Runs build, lint and all tests in order and reports the real result
---

Run these commands from the project root, in order, without skipping any:

1. `npm run build`
2. `npm run lint`
3. `npm run test:unit`
4. `npm run test:integration`
5. `npm run test:e2e`

For each one report the real result: passed or failed, with the errors. Never report as passed a command that was not run or that failed. A missing script is an error, not a success.

"No tests found" counts as a failure. Say explicitly that it means no test of that kind has been written yet, so it is not confused with a broken test.

End with one line: the work is finished only if all five pass.
