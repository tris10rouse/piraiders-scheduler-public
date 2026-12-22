# PiRaiders Scheduler · Node 22

Find definitions with `node tools/find.cjs --defs applyChanges buildModel` or line numbers with `node tools/find.cjs --in src/view-sponsors.js replaceAd retRestore`. Use native Read with offset and limit before Edit. Re-read after external changes.

Iterate with `node tools/dev.cjs --quick` on the diff or pass paths. For UI work build once, then refresh dist/dev.html after view or CSS edits. Rebuild for core, shell or season. Add a regression. Run `node tools/dev.cjs --full` before app handoff, then `node tools/preview-check.cjs` for browser changes. Report failures and skips.

Merging a new version to main releases it to the live app. Give each user-visible change a version bump and a “For you:” line as DEPLOYMENT.md describes, and run `npm run package`. Save tests need one event. Use fictional data and stub services. No live mail or accounts. Keep private history, exports, student data, credentials and logs out.

For new Scheduler work, honor explicit model and effort choices in the task or Project instructions. Otherwise default to Sonnet 5.6 Medium for scoped features, fixes, UI and tests. Other defaults are Sonnet Low for mechanical edits, Opus Low for cross-module diagnosis with a clear test, and Opus Medium for privacy, data loss, concurrency or release decisions. Within these defaults, risk takes priority. After one failed fix, hand a reproducible Sonnet blocker to Opus Medium once with the test and attempted fix. Exclude flaky checks and infrastructure failures. Keep one owner and all required checks.
