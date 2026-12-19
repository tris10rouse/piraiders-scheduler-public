# Scheduler packaging and deployment

The public repo builds the app and exercises the Apps Script installer locally. No credentials, live spreadsheets or deployment IDs belong here.

## Check the package

Use Node 22 and a Python 3.12 environment with `openpyxl==3.1.5` installed. Run `npm run package`. The GitHub package job uses a checkout that omits demo records and test fixtures. No browser or roster is needed.

The command creates `dist/scheduler-practice.zip` with the compiled Apps Script files, starter and blank workbook. It checks the archive, sheet headers and absence of data rows. It calls the starter’s ZIP reader and compatibility checks with simulated Google services and confirms that a missing core is refused. The preview is separate. Do not install the rehearsal ZIP on a live account.

For scheduling or UI changes, run `npm run check`. For browser changes, also run the offline preview check described in the README. The two GitHub jobs can run independently.

## Private release handoff

1. Record the reviewed commit, changed files, test results, schema changes, permissions, menu and trigger changes. Apply reviewed code changes to the private project and reconcile differences. Retain private configuration, release numbering, credentials and local data handling there.
2. In the private project run its full release checks. Its release tooling builds the production workbook, Apps Script, starter, documentation and desktop tools. Only the approved private release process updates the packages branch. Public test results do not authorize deployment.
3. Test the private bundle in an isolated test account first. Verify the app and layout versions, starter compatibility, saves, backup and recovery. Keep the last known working package and a spreadsheet backup. Require owner approval before changing live Sheets, Drive files, mail, triggers or account access.
4. If verification fails, stop rollout. Keep or restore the last approved release through the private updater. Check schema compatibility separately before restoring data. An app rollback does not undo a migration.
