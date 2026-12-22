# Scheduler packaging and deployment

This repository releases the live app. When a change with a release note reaches `main` and both check jobs pass, the Check workflow gives it the next version and puts `PiRaiders_v2_package_<version>.zip` on the `packages` branch. The owner's Zip Puller, a separate Apps Script project, copies the newest ZIP to the Drive folder PiRaiders Updates. The app's starter tests the ZIP and installs it. Merging a release note is therefore a deployment.

No credentials, live spreadsheets, contacts, district addresses or folder IDs belong here. The ZIP is public.

## Release a version

Passing checks are the only gate. The owner approved releases on that basis, so no test copy or sign-off is needed before merging.

1. Add one note to [docs/changes](docs/changes/README.md): `minor` or `patch`, then a `**For you:**` line in plain words. The app shows it in What's new. Don't edit version numbers or `docs/CHANGELOG.md`, so parallel pull requests never collide. The Sheet layout version in `schema.json` and `gas/Migrate.gs` changes only when tabs or columns do.
2. Run `node tools/dev.cjs --full`, and `node tools/preview-check.cjs` for browser changes.
3. Merge. The release job picks the next version from the waiting notes, saves it on `main` as a `Release <version>` commit and publishes the ZIP. When another merge lands meanwhile, its run releases both.

A merge without a note runs the checks and releases nothing. It goes out with the next version. If the job saved a version but could not publish it, run the Check workflow on `main` by hand.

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

The hiring domains, links, signature and names are rows a Sheet already has since its hiring upgrade. Engine and courier updates come from those repositories' public releases, so they need no key.

## When a release needs a person

- A new permission, Google service, menu item or trigger needs a new starter. The starter refuses the ZIP and says what to paste. Say so in the pull request.
- If a version misbehaves, use Roll back in Settings › General › Updates. The app then waits for a higher version. A rollback does not undo a change to the Sheet layout, so keep a spreadsheet backup.
