# PiRaiders Scheduler

Schedule a broadcast crew, manage event shifts and prepare production files. The local preview starts on September 17, 2026 with 24 fictional students from two schools, six events and 21 crew assignments. Edits in the preview stay in the browser.

## Try it locally

Use Node 22 and run `npm run check`. This builds the app and tests the sample scheduler model and privacy boundaries. Open `dist/test.html` locally to try the preview. No Google sign-in, API key or roster export is needed.

Try assigning a camera operator to the open studio shift, compare responses for the volleyball scrimmage or review attendance for the two previous rehearsals. All names, skill levels, responses and attendance records were invented for this preview.

For UI iteration, run `npm run build` once and open `dist/dev.html` locally. Refresh after changing an existing view, app-base.js, styles.css, year-sim.js, demo-data.js or demo-server.js. These files load directly from the checkout. Rebuild for other inputs including the scheduling core, shell, calendars, season and script list. Keep this page local. Use `dist/test.html` for the self-contained preview.

The optional browser check uses Playwright. Run `npm ci`, `npx playwright install chromium` and `node tools/preview-check.cjs` after building to check both pages. Add `--dev` to check just the editable preview during iteration. Set `CHROMIUM_PATH` to use an existing Chromium executable instead.

For a quick save test, `node --test tests/saves.test.cjs` needs only an event. For a build without student records, see [Packaging and deployment](DEPLOYMENT.md). The release ZIP contains a blank workbook.

## Short development loop

| From the repo root | What you get |
| --- | --- |
| `node tools/find.cjs --in src/view-sponsors.js replaceAd retRestore` | Line numbers for multiple literal searches in one file. Use a directory like `src/core` to search several files. |
| `node tools/find.cjs --defs applyChanges buildModel` | Likely code definitions for up to 12 case-sensitive names in one scan. Shows up to three locations per name with counts for extras. |
| `node tools/find.cjs dist/core.js:9613:25` | Nearby editable lines for a stack frame from the current sources. Also accepts `dist/gas/Core.gs`. Reproduce old failures first if the source has changed. |
| `node tools/find.cjs applyChanges` | Literal, case-insensitive matches grouped by likely definitions, usage and tests. Counts show truncation. |
| `node tools/find.cjs src/core/17-saving.js:93` | Up to 17 numbered lines. For long lines or omitted matches, open the original. |
| `node tools/find.cjs --files` | A source inventory. Use `git grep` for docs, vendor code and fixtures. |
| `node tools/dev.cjs --plan` | Checks selected from the merge base with local `origin/main`, including tracked, staged and untracked work. Fetch main first if stale. |
| `node tools/dev.cjs` | Run that plan with short output. Empty or uncertain diffs default to the full check. |
| `node tools/dev.cjs --quick src/view-schedule.js` | Compile one view. Omit paths to use the current diff. Add `--plan` to preview. |
| `node tools/dev.cjs src/core/17-saving.js` | Check only the named paths during an edit. Other changes are outside this run. |
| `node tools/dev.cjs --full` | Run `npm run check` with a compact result. Detected packaging work also runs packaging checks. |

Use `--quick` while editing. Registered views and `app-base.js` get the build's source and stripped JavaScript checks in memory. This step does not render the UI or update `dist/`. Mixed core edits also run the relevant source tests. Unknown paths fall back to the full check.

Save and model tests load current source directly. Changes to numbered core files also select matching module tests when present. For example, `src/core/28-sponsors.js` selects `tests/sponsors.test.cjs`. The built HTML test runs after a build. Test failures include a bounded excerpt and a local temporary log. Keep raw logs private. Run `--full` before handing off app changes, then the browser check for UI work. Packaging verification remains separate.

In pull requests, only isolated README or Claude guide edits, the two local tools and selected source-only tests can use shorter CI. The workflow checks the merged diff against its first parent. Product changes, unknown paths, missing bases, deletions, manual runs and main keep full validation.

With `--in`, quote each phrase separately. Search up to eight case-insensitive terms. The output groups consecutive lines and counts omitted matches after 96 lines per term in a single file, or 12 lines per file across four files for directories. Use `.` for all searchable sources and tracked project documentation. Open the relevant lines with Claude Code’s Read tool before editing. For a broad review, start with `git diff --stat` and use `git diff -U1 -- path` to inspect each relevant change.

## Scope

This public development copy contains the scheduling core, web UI, Apps Script source, schema, starter and offline packaging tools. It has no contacts or district addresses. Those are settings in the owner’s own Sheet. Each change with a release note is given a version on main, packaged and put on the `packages` branch, see [Packaging and deployment](DEPLOYMENT.md). Historical references in code comments may point to omitted files.

Use only synthetic data here. The Apps Script source includes real mail, Drive and trigger operations once installed and authorized. Pull request checks are read-only. On main, the release job can write only after both check jobs pass, and it only saves the version on main and updates the `packages` branch.

Third-party notices remain in the source. No new license is granted for the project.
