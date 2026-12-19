/**
 * PiRaiders Import 2.25.0 (Copy setup now follows Import settings…, R-24; first written for 2.4.0) — bring in the real 2026-27 data from the old Overview spreadsheet.
 * PiRaiders › Import from the old Overview sheet… asks for its link, reads it (nothing in it is
 * changed), shows what it will do, and only then writes:
 *  - crews from Schedule at a Glance (shared "A/B" slots go to the Work Log), and attendance;
 *  - form answers from Main / Extra Availability New ("both shifts" answers become doubles);
 *  - phone, personal email and district ID from Contact, and its x marks as starting skill levels;
 *  - bell schedules from Field Tripper, sponsor details from Field Trip Settings;
 *  - work times that differ from the old call times, and scrimmages ("Everyone Available").
 * Run it after Migrate from v1. Running it again changes only what differs. A shift whose crew you
 * changed in the app keeps that crew.
 */

var IMPORT_TABS = ['Contact', 'Schedule at a Glance', 'Attendance', 'Main Availability New', 'Extra Availability New', 'Games Schedule', 'Extra Dates Schedule', 'Field Trip Settings', 'Field Tripper'];

function menuImportOverview_() {
  ensureTabs_();
  var ui = SpreadsheetApp.getUi();
  var r = ui.prompt('Import from the old Overview sheet', 'Paste the link to your 2026-27 Overview spreadsheet. It is only read. Nothing changes here until you confirm.', ui.ButtonSet.OK_CANCEL);
  if (r.getSelectedButton() !== ui.Button.OK || !String(r.getResponseText()).trim()) return;
  var url = String(r.getResponseText()).trim();
  var plan = importOverviewRun_(url, false);
  var text = plan.summary + (plan.lines.length ? '\n\n' + plan.lines.slice(0, 12).join('\n') + (plan.lines.length > 12 ? '\n…and ' + (plan.lines.length - 12) + ' more' : '') : '') +
    (plan.warnings.length ? '\n\nCheck:\n' + plan.warnings.slice(0, 8).join('\n') + (plan.warnings.length > 8 ? '\n…and ' + (plan.warnings.length - 8) + ' more' : '') : '');
  if (ui.alert('Import this?', text, ui.ButtonSet.OK_CANCEL) !== ui.Button.OK) return;
  var done = importOverviewRun_(url, true);
  ui.alert('Import finished', done.summary + '\n\nOpen the scheduler to see People › Skills. File › Version history can undo this.', ui.ButtonSet.OK);
}

/** Read the old workbook and plan (apply = false) or write (apply = true) the import. */
function importOverviewRun_(url, apply) {
  var src;
  try { src = /^[\w-]{25,}$/.test(url) ? SpreadsheetApp.openById(url) : SpreadsheetApp.openByUrl(url); }
  catch (e) { throw new Error('Could not open that spreadsheet. Check the link, and that your account can open it. (' + e.message + ')'); }
  if (src.getId() === dbSs_().getId()) throw new Error('That link is this workbook. Paste the link to the old Overview spreadsheet.');
  var names = src.getSheets().map(function (s) { return s.getName(); });
  var tabs = IMPORT_TABS.filter(function (n) { return names.indexOf(n) >= 0; });
  if (tabs.indexOf('Schedule at a Glance') < 0 && tabs.indexOf('Contact') < 0) throw new Error('That spreadsheet has no "Schedule at a Glance" or "Contact" tab. Is it the Overview sheet?');
  var grids = {};
  var res = Sheets.Spreadsheets.Values.batchGet(src.getId(), { ranges: tabs.map(dbQuote_), valueRenderOption: 'UNFORMATTED_VALUE', dateTimeRenderOption: 'SERIAL_NUMBER' });
  (res.valueRanges || []).forEach(function (r, i) { grids[tabs[i]] = r.values || []; });
  var lock = apply ? dbLock_() : null;
  try {
    var db = dbReadAll_(), now = dbNow_();
    var out = Core.importOverview(db, grids, { now: now, year: Core.settingsMap(db)['Active School Year'] });
    var summary = Core.importSummary(out.report) || (out.tables.length ? 'Small updates to ' + out.tables.join(', ') + '.' : 'Nothing new to import.');
    if (apply && out.tables.length) {
      dbBumpRevision_(out.db);
      dbWrite_(out.db, out.tables.concat(out.tables.indexOf('Settings') < 0 ? ['Settings'] : []));
      try {
        dbAppendLog_([{ 'Change ID': 'CH' + now.replace(/\D/g, '').slice(2, 14) + '777', 'Batch ID': 'IMPORT-OVERVIEW', Timestamp: now, User: Session.getActiveUser().getEmail() || 'you',
          'School Year': Core.settingsMap(out.db)['Active School Year'], Action: 'Import', Table: out.tables.join(', ').slice(0, 200), 'Record Key': '', Summary: ('Imported from ' + src.getName() + ': ' + summary).slice(0, 480), Before: '', After: '' }]);
      } catch (e) { console.error('Change Log write failed: ' + e.message); }
      SpreadsheetApp.flush();
    }
    return { summary: summary, lines: out.report.lines, warnings: out.report.warnings, tables: out.tables };
  } finally { if (lock) lock.releaseLock(); }
}

/* ---------------------------------------------------------------- copy your setup between workbooks (2.4; 2.25.0: the same rules as Import settings…, R-24)
 * PiRaiders › Copy setup from another PiRaiders workbook… brings Settings, Roles, Event types, Crew
 * templates, Skill rules, Lists, Venues, Campuses, Bell schedule and Prep templates over from another
 * PiRaiders workbook (for example the one you tested with). Students, events, crews, attendance,
 * skills and forms stay as they are. It shows what it will change first. File › Version history undoes it. */
function menuCopySetup_() {
  ensureTabs_();
  var ui = SpreadsheetApp.getUi();
  var r = ui.prompt('Copy setup from another PiRaiders workbook', 'Paste the link to the workbook whose setup you want here (Settings › General, messages, layouts, Crews, Hiring and Independent setup, school calendar). It is only read. Things only in this workbook stay. To pick parts and see each change, use Settings › General › Backup and move › Import settings… in the app instead.', ui.ButtonSet.OK_CANCEL);
  if (r.getSelectedButton() !== ui.Button.OK || !String(r.getResponseText()).trim()) return;
  var url = String(r.getResponseText()).trim(), plan = copySetupRun_(url, false);
  if (!plan.tables.length) { ui.alert('Nothing to copy', 'That workbook has the same setup as this one.', ui.ButtonSet.OK); return; }
  if (ui.alert('Copy this setup?', 'From ' + plan.name + ':\n\n' + plan.lines.join('\n') + '\n\nStudents, events, crews, attendance and skills are not touched.', ui.ButtonSet.OK_CANCEL) !== ui.Button.OK) return;
  var done = copySetupRun_(url, true);
  ui.alert('Setup copied', done.lines.join('\n') + '\n\nReload the scheduler to see it. File › Version history can undo this.', ui.ButtonSet.OK);
}
/** Another PiRaiders v2 workbook's Settings, School Years and setup tabs (2.25.0: Import settings… reads a workbook link with it too). */
function copySetupRead_(url) {
  var src;
  try { src = /^[\w-]{25,}$/.test(url) ? SpreadsheetApp.openById(url) : SpreadsheetApp.openByUrl(url); }
  catch (e) { throw new Error('Could not open that spreadsheet. Check the link, and that your account can open it. (' + e.message + ')'); }
  if (src.getId() === dbSs_().getId()) throw new Error('That link is this workbook. Paste the link to the other PiRaiders workbook.');
  var names = src.getSheets().map(function (s) { return s.getName(); });
  var tabs = ['Settings', 'School Years'].concat(Core.SETUP_TABLES).filter(function (n) { return names.indexOf(n) >= 0; });
  if (tabs.indexOf('Settings') < 0 || tabs.indexOf('Roles') < 0) throw new Error('That spreadsheet has no Settings and Roles tabs. Is it a PiRaiders v2 workbook?');
  var res = Sheets.Spreadsheets.Values.batchGet(src.getId(), { ranges: tabs.map(dbQuote_), valueRenderOption: 'UNFORMATTED_VALUE', dateTimeRenderOption: 'SERIAL_NUMBER' });
  var other = {}, tz = src.getSpreadsheetTimeZone();
  var raw = {}; (res.valueRanges || []).forEach(function (r, i) { raw[tabs[i]] = r.values || []; });
  // Only a v2 workbook: an old v1 workbook has a Roles tab too, but without Active or Short Name it would turn every role off.
  var ver = Core.settingsMap({ Settings: dbRows_(dbSchema_('Settings'), raw.Settings || [], tz) })['Schema Version'] || '', rh = (raw.Roles[0] || []).map(function (h) { return String(h).trim(); });
  if (!/^2\./.test(ver) || rh.indexOf('Active') < 0 || rh.indexOf('Short Name') < 0) throw new Error('That is not a PiRaiders v2 workbook (Settings › Schema Version 2.x). Run Migrate from v1 in it first, or pick the right link.');
  tabs.forEach(function (t) {
    var sch = dbSchema_(t), head = ((raw[t] || [])[0] || []).map(function (h) { return String(h).trim(); });
    // Bug-check: a column that workbook doesn't have yet (an older layout) isn't read as blank, so it never blanks yours.
    var missing = sch.columns.filter(function (c) { return dbHeadIndex_(head, c) < 0; }).map(function (c) { return c.name; });
    other[t] = dbRows_(sch, raw[t], tz).map(function (r) { missing.forEach(function (c) { delete r[c]; }); return r; });
  });
  return { src: src, name: src.getName(), other: other };
}
/** Read another workbook's setup tabs and plan (apply = false) or write (apply = true) the copy (2.25.0: the same rules as Import settings…). */
function copySetupRun_(url, apply) {
  var got = copySetupRead_(url), src = got.src, other = got.other;
  var lock = apply ? dbLock_() : null;
  try {
    var db = dbReadAll_(), out = Core.copySetup(db, other), now = dbNow_();
    if (apply && out.tables.length) {
      dbBumpRevision_(out.db);
      dbWrite_(out.db, out.tables.concat(out.tables.indexOf('Settings') < 0 ? ['Settings'] : []));
      try { dbAppendLog_([{ 'Change ID': 'CH' + now.replace(/\D/g, '').slice(2, 14) + '778', 'Batch ID': 'COPY-SETUP-' + now.replace(/\D/g, '').slice(0, 14), Timestamp: now, User: Session.getActiveUser().getEmail() || 'you', 'School Year': '',
        Action: 'Import', Table: out.tables.join(', ').slice(0, 200), 'Record Key': '', Summary: ('Setup copied from ' + src.getName() + ': ' + out.lines.join('; ')).slice(0, 480), Before: '', After: '' }]); }
      catch (e) { console.error('Change Log write failed: ' + e.message); }
      SpreadsheetApp.flush();
    }
    return { name: src.getName(), tables: out.tables, lines: out.lines };
  } finally { if (lock) lock.releaseLock(); }
}
