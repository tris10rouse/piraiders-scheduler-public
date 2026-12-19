/**
 * PiRaiders Hours 2.78.0 (R-98, 2020: Undo import, apiHoursUndo; the record in Settings › Hours Last Import and, for employee numbers, Script Properties) 2.27.0 (R-21) — reading Skyward's Timesheet Weeks report (R-21) on the server.
 * The page sends the PDF (base64) or the text you pasted; the server reads it, matches students (it alone sees employee numbers,
 * decision 780), and returns a plan without them (apiHoursPreview). apiHoursImport does the same again with your picks and writes:
 * Skyward Hours (one row per student per week, 778), Students › Employee Number and Skyward Name (and a blank First Name, 781),
 * Settings › Hours Not Ours, an Imports row (Kind Skyward) and one Change Log line. Nothing is deleted.
 */

/** The report's rows from what the page sent: { pdf: base64 } or { text }. */
function hoursRows_(p) {
  p = p || {};
  var lines;
  if (p.pdf) {
    var raw = Utilities.base64Decode(String(p.pdf)), bytes = new Array(raw.length);
    for (var i = 0; i < raw.length; i++) bytes[i] = raw[i] & 255;
    lines = Core.pdfLines(bytes);
  } else lines = String(p.text || '').split(/\r?\n/);
  var got = Core.skywardRows(lines);
  if (!got.rows.length) throw new Error(p.pdf ? 'No timesheet weeks found in that PDF. Is it Skyward’s Timesheet Weeks report?' : 'No timesheet weeks found in that text. Copy the whole report from the PDF and paste it again.');
  return got;
}
/** The secret that keys employee-number codes (Core.empTag), made once and kept in Script Properties: never sent to the page. */
function hoursSalt_() {
  var props = PropertiesService.getScriptProperties(), s = props.getProperty('PR_HOURS_SALT');
  if (!s) { s = (typeof Utilities.getUuid === 'function' ? Utilities.getUuid() : '') + String(Math.random()).slice(2) + String(Math.random()).slice(2); props.setProperty('PR_HOURS_SALT', s); }
  return s;
}
function hoursPicks_(p) {
  var out = {};
  Object.keys((p && p.picks) || {}).forEach(function (k) { if (/^E[0-9a-z]{4,12}$/.test(k)) out[k] = String(p.picks[k]).slice(0, 12); });
  return out;
}
/** What an import would do, for the check screen. Never returns an employee number. */
function apiHoursPreview(p) {
  ownerOnly_();
  var got = hoursRows_(p), db = dbReadAll_();
  var plan = Core.hoursImportPlan(db, got.rows, { picks: hoursPicks_(p), fillFirst: !p || p.fillFirst !== false, now: dbNow_().slice(0, 16), salt: hoursSalt_() });
  return Object.assign(plan.page(), { odd: got.odd });
}
/** Import the report: the same plan, with your picks, written under the lock. Returns the new view and a message. */
function apiHoursImport(p) {
  ownerOnly_();
  p = p || {};
  var got = hoursRows_(p);  // slow work (reading the PDF) before the lock
  var lock = dbLock_();
  try {
    var db = dbReadAll_(), now = dbNow_().slice(0, 16), picks = hoursPicks_(p), salt = hoursSalt_();
    var plan = Core.hoursImportPlan(db, got.rows, { picks: picks, fillFirst: p.fillFirst !== false, now: now, salt: salt });
    var srcId = 'SKY-' + dbNow_().replace(/\D/g, '');  // with seconds: two imports in one minute stay apart (bug-check)
    // 2.78.0 (R-98, 2020): Undo import's record, made before anything changes. Employee numbers stay on the server (Script Properties).
    var undo = Core.hoursUndoRecord(db, plan, { src: srcId, at: now, year: p.year || '', notOurs: Core.settingsMap(db)[Core.HOURS_NOT_OURS_KEY] || '' });
    db['Skyward Hours'] = db['Skyward Hours'] || [];
    plan.add.forEach(function (r) { db['Skyward Hours'].push(r); });
    plan.change.forEach(function (c) { Object.assign(c.before, c.after); });
    plan.writes.students.forEach(function (w) {
      var st = (db.Students || []).filter(function (s) { return s['Student Key'] === w.key; })[0]; if (!st) return;
      st['Employee Number'] = w.emp; st['Skyward Name'] = w.skyName;
      if (w.first && !String(st['First Name'] || '').trim()) st['First Name'] = w.first;
    });
    // "Not a PiRaiders student" (779) is remembered by a code made from the number, never the number.
    var not = Core.hoursNotOurs(Core.settingsMap(db));
    Object.keys(picks).forEach(function (t) { if (picks[t] === 'not' && not.indexOf(t) < 0) not.push(t); });
    dbSetting_(db, Core.HOURS_NOT_OURS_KEY, not.join(','));
    var year = Core.settingsMap(db)['Active School Year'];
    db.Imports = db.Imports || [];
    db.Imports.push({ 'Source ID': srcId, Kind: 'Skyward', Name: p.name ? String(p.name).slice(0, 120) : 'Timesheet Weeks', 'School Year': year, 'Imported At': now,
      Added: plan.add.length, Updated: plan.change.length, 'Left Out': plan.emps.filter(function (x) { return x.not || !x.student; }).length, Notes: Core.fmtDate(plan.from) + ' to ' + Core.fmtDate(plan.to) + ' · ' + plan.rows + ' weeks in the report' });
    dbSetting_(db, Core.HOURS_UNDO_KEY, undo.value);
    try { PropertiesService.getScriptProperties().setProperty('PR_HOURS_UNDO', JSON.stringify(undo.secret)); } catch (e) { console.warn('Undo import will leave the students as they are: ' + e.message); }
    dbBumpRevision_(db); dbWrite_(db, ['Skyward Hours', 'Students', 'Settings', 'Imports']);
    var msg = 'Skyward hours imported: ' + Core.plural(plan.add.length, 'new week') + ', ' + Core.plural(plan.change.length, 'changed week') + ', ' + plan.same + ' already in. Undo import is on Hours › Import.' + (plan.gone.length ? ' ' + Core.plural(plan.gone.length, 'week') + ' on file are gone from Skyward: see Checks.' : '');
    try { dbAppendLog_([{ 'Change ID': 'CH' + now.replace(/\D/g, '').slice(2, 14) + '905', 'Batch ID': srcId, Timestamp: dbNow_(), User: Session.getActiveUser().getEmail() || 'you',
      'School Year': year, Action: 'Import', Table: 'Skyward Hours', 'Record Key': '', Summary: msg, Before: '', After: '' }]); } catch (e) { console.error('Change Log write failed: ' + e.message); }
    return Object.assign(viewFor_(db, p.year || ''), { message: msg, gone: plan.gone });
  } finally { lock.releaseLock(); }
}
/** 2.78.0 (R-98, your Keep on 2020): Undo import, the last Skyward import only (Core.hoursUndoable). The weeks it added go, the weeks it
 * changed get their old totals back, and each student's employee number and Skyward name are put back from the server's own record. */
function apiHoursUndo(p) {
  ownerOnly_();
  p = p || {};
  var lock = dbLock_();
  try {
    var db = dbReadAll_(), rec = Core.hoursUndoable(db);
    if (!rec) throw new Error('There is no Skyward import to undo (only the last one can be, and only until another import comes after it).');
    var props = PropertiesService.getScriptProperties(), secret = null;
    try { secret = JSON.parse(props.getProperty('PR_HOURS_UNDO') || 'null'); } catch (e) { secret = null; }
    var n = Core.hoursUndoApply(db, rec, secret);
    dbBumpRevision_(db); dbWrite_(db, ['Skyward Hours', 'Students', 'Settings', 'Imports']);
    try { props.deleteProperty('PR_HOURS_UNDO'); } catch (e) { console.warn(e.message); }
    var msg = 'Skyward import undone: ' + Core.plural(n.removed, 'week') + ' taken out, ' + Core.plural(n.restored, 'week') + ' back as they were' + (secret && secret.src === rec.src ? '' : ' (the students’ employee numbers were left as they are)') + '.';
    var now = dbNow_();
    try { dbAppendLog_([{ 'Change ID': 'CH' + now.replace(/\D/g, '').slice(2, 14) + '906', 'Batch ID': rec.src + '-UNDO', Timestamp: now, User: Session.getActiveUser().getEmail() || 'you',
      'School Year': Core.settingsMap(db)['Active School Year'], Action: 'Delete', Table: 'Skyward Hours', 'Record Key': '', Summary: msg, Before: '', After: '' }]); } catch (e) { console.error('Change Log write failed: ' + e.message); }
    return Object.assign(viewFor_(db, p.year || ''), { message: msg });
  } finally { lock.releaseLock(); }
}
