# PiRaiders Scheduler

Schedule a broadcast crew, manage event shifts and prepare production files. The local preview starts on September 17, 2026 with 24 fictional students from two schools, six events and 21 crew assignments. Edits in the preview stay in the browser.

## Try it locally

Use Node 22 and run `npm run check`. This builds the app and tests the sample scheduler model and privacy boundaries. Open `dist/test.html` locally to try the preview. No Google sign-in, API key or roster export is needed.

Try assigning a camera operator to the open studio shift, compare responses for the volleyball scrimmage or review attendance for the two previous rehearsals. All names, skill levels, responses and attendance records were invented for this preview.

The optional browser check uses Playwright. Run `npm ci`, `npx playwright install chromium` and `node tools/preview-check.cjs`. Set `CHROMIUM_PATH` to use an existing Chromium executable instead.

For a quick save test, `node --test tests/saves.test.cjs` needs only an event. For a build without student records, see [Packaging and deployment](DEPLOYMENT.md). The rehearsal ZIP contains a blank workbook.

## Scope

This public development copy contains the scheduling core, web UI, Apps Script source, schema, starter and offline packaging tools. Contact and update destinations are blank or placeholders. The private project retains the historical test corpus, work queue, district setup, desktop tools and live release process. Historical references in code comments may point to omitted files.

Use only synthetic data. Do not deploy this copy to a live Google account or connect it to production. The Apps Script source includes real mail, Drive and trigger operations if installed and authorized. The read-only GitHub workflow builds and tests locally on its runner. It has no deployment step.

Third-party notices remain in the source. No new license is granted for the project.
