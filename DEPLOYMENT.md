# Scheduler packaging and deployment

This repository releases the live app. When a new version reaches `main` and both check jobs pass, the Check workflow puts `PiRaiders_v2_package_<version>.zip` on the `packages` branch. The owner's Zip Puller, a separate Apps Script project, copies the newest ZIP to the Drive folder PiRaiders Updates. The app's starter tests the ZIP and installs it. Merging a version bump is therefore a deployment.

No credentials, live spreadsheets, contacts, district addresses or folder IDs belong here. The ZIP is public.

## Release a version

1. Set the same version in `APP_VERSION` (`gas/Code.gs`) and `VERSION` (`src/core/00-base.js`). Raise the minor number for a feature and the patch number for a fix. The Sheet layout version in `schema.json` and `gas/Migrate.gs` changes only when tabs or columns do.
2. Add the version at the top of `docs/CHANGELOG.md` with a `**For you:**` line in plain words. The app shows it in What's new. Leave out file names, code and ticket numbers.
3. Run `node tools/dev.cjs --full`, and `node tools/preview-check.cjs` for browser changes.
4. Merge. A merge without a new version runs the checks and releases nothing. Changes already merged go out with the next version.

A version is never replaced once published. To correct one, release a higher version. The branch keeps the newest three ZIPs in a single commit.

## Check the package

Use Node 22 and Python 3.12 with `openpyxl==3.1.5`. `npm run package` creates `dist/PiRaiders_v2_package_<version>.zip` with the Apps Script files, starter, changelog and a blank workbook. It checks the archive, the sheet headers and that no data rows are present. It then runs the starter's own ZIP reader and compatibility checks with simulated Google services, confirms that a missing core is refused, and confirms that the versions, changelog and Sheet layout agree. The GitHub package job uses a checkout without demo records or test fixtures.

## District values

The code holds no district. These live in the Sheet's Settings and must be filled in there:

| Setting | Where in the app | Used for |
| --- | --- | --- |
| Hiring Staff Email Domain | Settings › Hiring | Attendance office addresses, East's attendance page, the Payroll page and Reference 1 |
| Attendance Office: High and East | Settings › Crews › Field trip forms | Who gets field trip attendance |
| Rank One Site | People › Contacts › Import contacts | Reading coaches from the athletics site |

The hiring domains, links, signature and names are rows a Sheet already has since its hiring upgrade. The GitHub key for courier updates is in the app's Script Properties.

## When a release needs a person

- A new permission, Google service, menu item or trigger needs a new starter. The starter refuses the ZIP and says what to paste. Say so in the pull request.
- A change to Drive, mail or forms that only ran against simulated services should be tried in a test copy of the Sheet first. Give the copy's Apps Script project a Script Property `PR_UPD_FOLDER` with the ID of its own Drive folder before opening it, or it shares the live PiRaiders Updates folder.
- If a version misbehaves, use Roll back in Settings › General › Updates. The app then waits for a higher version. A rollback does not undo a change to the Sheet layout, so keep a spreadsheet backup.
