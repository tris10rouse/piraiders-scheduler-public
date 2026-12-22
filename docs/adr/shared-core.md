# Share pure scheduling logic between browser and Apps Script

Accepted for the Scheduler core.

Both hosts must apply the same rules. Join numbered source parts in order into one module for Node, the browser and Apps Script V8. Keep the first-line part markers required by `src/core/glue.js`. Use ES2019 without browser or spreadsheet services.

Exchange plain rows. Dates are YYYY-MM-DD, times HH:MM, and combined values use T with optional seconds in the program’s local time zone. Keep booleans and JSON as values. Host-specific conversions belong at the boundaries.

Use the VERSION constant and the release changelog for version history. Repeating the changelog in the module had made every release touch the same growing header.
