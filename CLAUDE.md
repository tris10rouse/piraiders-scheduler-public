# PiRaiders Scheduler · Node 22

Find locations with `node tools/find.cjs --defs applyChanges buildModel` (substitute names). Pass one symbol without --defs for usage and tests, or path:line for context, including dist/core.js stack frames.

Iterate with `node tools/dev.cjs --quick` on the diff or pass paths. Views get compile checks only. Add a regression. Run `node tools/dev.cjs --full` before app handoff and `node tools/preview-check.cjs` after building for browser work. Report failures and skips.

For packaging or deployment, read DEPLOYMENT.md and run `npm run package`. Save tests need one event. Use fictional data and stub services. No live mail, accounts or deployment. Keep private history, exports, student data, credentials and logs out.
