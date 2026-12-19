# PiRaiders Scheduler

This is the public development repo. Read the local README first. For packaging and deployment work read DEPLOYMENT.md and run `npm run package`. It uses a blank workbook. Use a focused test during edits.

Use only the inputs a test needs. For example, `node --test tests/saves.test.cjs` uses one event. Use the fictional season for crew and UI tests. Run `npm run check` on Node 22 for app changes. Use `node tools/preview-check.cjs` after installing Playwright for browser work. Test Google service behavior with stubs. Never deploy, send email, or connect live accounts from this copy.

Keep student records, credentials, private logs and exports out of the repository and test output. Do not import history or copy files from a private checkout. Report test failures and skips.
