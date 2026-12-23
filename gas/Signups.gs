/**
 * PiRaiders Scheduler 2.41.0 (R-59 Fill from the old data…; a game new to the sheet starts with the name the app has, so a first read never takes a sign-up off) 2.31.0 (the sheet lands in its year's folder; its top line links the equipment form) (2.25.1: text never a formula) — the independent filming sign-up sheet (R-20 part 2, decisions 356–363, 394; one table per sport; 2.16.0: Leaving class?).
 *
 * Independent › Setup › Sign-up sheet › Make the sign-up sheet makes a separate Google Sheet, "PiRaiders Independent Filming
 * <year>", next to PiRaiders Updates. One tab, Games: one row per game you offer (Independent › Games › Pick games).
 * Students edit only Sign up (a dropdown of the students cleared to film) and, on a school-day game, Leaving class? (column N,
 * 2.16.0); the app writes the other columns and never those two. Every hour (with the answer sync) and on Update, the app reads Sign up into the Signups tab, so a
 * substitute or a name taken off shows up in Independent › Overview and on Home's To-do list.
 * The sheet is shared with the cleared students' school emails only. Never the app's own Sheet (it holds phones and IDs).
 */

var SIGNUP_TAB = 'Games', SIGNUP_COL = 10, LEAVE_COL = 14, APP_W = 13;  // Sign up is column J, Leaving class? is N (Core.SIGNUP_HEADERS); the app writes A–I and K–M

function signupBook_(S, create, year) {
  var id = String(S[Core.signupKey(year)] || '');  // one sheet per school year
  if (id) {
    var open = null;
    try { var fl = DriveApp.getFileById(id); if (!(fl.isTrashed && fl.isTrashed())) open = SpreadsheetApp.openById(id); } catch (e) { open = null; }  // a sheet in the trash is gone
    if (open) return open;
    if (!create) throw new Error('The sign-up sheet can’t be opened (was it deleted?). Make it again in Settings › Independent.');
  }
  if (!create) return null;
  var book = SpreadsheetApp.create('PiRaiders Independent Filming ' + year);
  if (!drivePlace_(book.getId(), year, S, { kind: 'signups' })) try {  // Q-052: Current year › Independent  // next to PiRaiders Updates, like PiRaiders Imports
    var up = DriveApp.getFoldersByName('PiRaiders Updates'), parent = null;
    while (!parent && up.hasNext()) { var u = up.next(); var ps = u.getParents(); if (ps && ps.hasNext()) parent = ps.next(); }
    if (parent) DriveApp.getFileById(book.getId()).moveTo(parent);
  } catch (e) { console.warn('Sign-up sheet left in My Drive: ' + e.message); }
  return book;
}
function signupTab_(book) {
  var sh = book.getSheetByName(SIGNUP_TAB);
  if (!sh) { var first = book.getSheets()[0]; sh = first && first.getLastRow() === 0 ? first.setName(SIGNUP_TAB) : book.insertSheet(SIGNUP_TAB); }
  if (sh.getMaxColumns() < Core.SIGNUP_HEADERS.length) sh.insertColumnsAfter(sh.getMaxColumns(), Core.SIGNUP_HEADERS.length - sh.getMaxColumns());
  return sh;  // 2.15.0: the layout (a title, then one table per sport) is written by signupSyncNow_
}
/** The footage folder for a game (decision 361, your change): inside your footage folder, in the school's folder; renamed when the sign-up changes. */
function signupFolder_(root, M, ev, cache) {
  var name = Core.footageFolderName(M, ev), f = null;
  if (ev.footage) { try { f = DriveApp.getFolderById(ev.footage); if (f.isTrashed && f.isTrashed()) f = null; } catch (e) { f = null; } }
  if (f) { var to = Core.footageRename(M, ev, f.getName()); if (to) f.setName(to); return f; }  // 2.22.0 (decision 643): a folder keeps its name when you change the parts; it still follows its game and sign-up
  // R-156 part 1 (3213, 3214): school › sport › game; a game two schools play goes in the one app-made Both schools folder at the top
  var L = Core.dropLayout(M, ev), school = L.top, sub = cache[school], live = function (f) { return !(f.isTrashed && f.isTrashed()); };
  if (!sub && L.both) { var bi = root.getFolders(); while (!sub && bi.hasNext()) { var b1 = bi.next(); if (live(b1) && Core.norm(b1.getName().replace(/\s+/g, ' ').trim()) === Core.norm(Core.DROP_BOTH)) sub = cache[school] = b1; } }
  // R-155 part 1 (3161): the school's own drop-off folder (WHS File Drop Off), found by its short name; the app makes one only when there is none
  if (!sub && L.school) { var fid = Core.dropSchoolFolders(M.settings)[L.school]; if (fid) try { var sf = DriveApp.getFolderById(fid); if (live(sf)) sub = cache[school] = sf; } catch (e) { sub = null; } }
  // bug-check: a "WEHS Volleyball" at the top is a sport folder, not East's. Q-001 (3604): of two ("WEHS Archive", "WEHS File Drop Off"), the "Drop Off" one
  if (!sub && L.school) { var all = root.getFolders(), best = null; while (all.hasNext()) { var c1 = all.next(); if (live(c1) && Core.dropSchoolOf(M, c1.getName()) === L.school && !Core.dropSportOf(M, c1.getName()) && Core.dropSchoolBetter(best ? best.getName() : '', c1.getName())) best = c1; } if (best) sub = cache[school] = best; }
  if (!sub) { var it = root.getFoldersByName(school); sub = cache[school] = it.hasNext() ? it.next() : root.createFolder(school); }
  // The sport folder ("WEHS Tennis"): its exact name first, then one the look reads as that sport ("Tennis"); made when there is none.
  // Never renamed or moved.
  var sk = '\u0001' + sub.getId() + '\u0001' + L.sport, sp = cache[sk];
  if (!sp) {
    var kids = [], ki = sub.getFolders(); while (ki.hasNext()) { var k1 = ki.next(); if (live(k1)) kids.push(k1); }
    sp = kids.filter(function (k) { return Core.norm(k.getName().replace(/\s+/g, ' ').trim()) === Core.norm(L.sport); })[0] ||
      kids.filter(function (k) { return Core.dropSportFolderIs(M, L, k.getName()); })[0] || sub.createFolder(L.sport);
    cache[sk] = sp;
  }
  return sp.createFolder(name);
}
/** Read the sheet's sign-ups, then write the games (never Sign up), share it, and make the footage folders. */
function signupSync_(opts) {
  opts = opts || {};
  // One sync at a time: the hourly run and Update the sign-up sheet both write rows by number (2.14.0 re-check; Q-098: for the run's whole life).
  var token = signupLeaseTake_();
  if (!token) { if (opts.quiet) return null; throw new Error(SIGNUP_BUSY); }
  try { return signupSyncNow_(Object.assign({}, opts, { token: token })); } finally { signupLeaseEnd_(token); }
}
/* Q-098 (his "fix this now", Dec 10): the guard was a 5-minute cache key, but a run can last 6 minutes, so the hourly sync and his
 * Update the sign-up sheet could both write rows by number, and a run the time limit stopped never cleared it. Now a lease in the
 * script properties, taken under the save lock: 10 minutes, longer than any run, so it is exclusive for a run's whole life; a run
 * the time limit stopped frees it 10 minutes later. Each run checks it still holds it before it writes the sheet. */
var SIGNUP_LEASE = 'PR_SIGNUP_SYNC', SIGNUP_LEASE_MS = 10 * 60000, SIGNUP_FOLDER_MS = 150000;
var SIGNUP_BUSY = 'The sign-up sheet is being updated right now (Independent › Sign-ups › Update the sign-up sheet, or the hourly update). Try again in a few minutes.';
function signupMs_() { return Date.now(); }
function signupLeaseTake_() {
  var lock = dbLock_();
  try {
    var p = PropertiesService.getScriptProperties(), at = Number(String(p.getProperty(SIGNUP_LEASE) || '').split('|')[0]) || 0, now = signupMs_();
    if (at && now - at >= 0 && now - at < SIGNUP_LEASE_MS) return '';
    var token = now + '|' + Math.random().toString(36).slice(2, 10);
    p.setProperty(SIGNUP_LEASE, token);
    return token;
  } finally { lock.releaseLock(); }
}
function signupLeaseHeld_(token) { return !!token && String(PropertiesService.getScriptProperties().getProperty(SIGNUP_LEASE) || '') === token; }
function signupLeaseEnd_(token) {
  try { var lock = dbLock_(); try { if (signupLeaseHeld_(token)) PropertiesService.getScriptProperties().deleteProperty(SIGNUP_LEASE); } finally { lock.releaseLock(); } } catch (e) { console.warn('Sign-up sheet: ' + e.message); }  // left: it ends by itself
}
function signupSyncNow_(opts) {
  var t0 = signupMs_();
  var db = dbReadAll_(), S = Core.settingsMap(db), year = S['Active School Year'];
  var book = signupBook_(S, !!opts.create, year); if (!book) return null;
  var sh = signupTab_(book), now = dbNow_().slice(0, 16);
  var lines = [];
  var iso = function (v) { return Object.prototype.toString.call(v) === '[object Date]' ? Core.nowIn(dbSs_().getSpreadsheetTimeZone(), v).slice(0, 10) : v; };
  // Q-098: a row whose columns aren't its Game Key's game (left by an update stopped part-way) is never read: no sign-up recorded or taken off.
  var fits = function (M, r) { var a = r.slice(); a[0] = iso(a[0]); return Core.signupRowFits(M, a); };
  // 1. Who signed up (the app never writes this column).
  var n = Math.max(0, sh.getLastRow() - 1), rows = n ? sh.getRange(2, 1, n, Core.SIGNUP_HEADERS.length).getValues() : [], byKey = {}, sheet = {};
  var leave = {}, M0 = Core.buildModel(db, { year: year, now: now }), bad = 0;
  rows.forEach(function (r, i) { var k = String(r[12] || '').trim(); if (k && k !== 'Game Key') { if (!fits(M0, r)) { bad++; return; } byKey[k] = i + 2; sheet[k] = String(r[SIGNUP_COL - 1] || '').trim(); leave[k] = String(r[LEAVE_COL - 1] || '').trim(); } });
  if (bad) lines.push(Core.plural(bad, 'row') + ' on the sheet didn’t match ' + (bad === 1 ? 'its game' : 'their games') + ' (left by an update that was cut short), so ' + (bad === 1 ? 'its' : 'their') + ' Sign up wasn’t read. The sheet is put right now, with the sign-ups the app has.');
  // 2. The sign-ups, under the lock: two syncs at once never write one twice (2.14.0 bug-check).
  // 2.32.0 bug-check: a sheet made just now goes to the trash if its id can't be saved (busy or failed), so the next sync doesn't leave a second one.
  var fresh = String(S[Core.signupKey(year)] || '') !== book.getId(), binIt = function () { if (fresh) try { DriveApp.getFileById(book.getId()).setTrashed(true); } catch (e) { console.warn('New sign-up sheet not trashed: ' + e.message); } };
  var lock, ch;
  try { lock = dbLock_(); } catch (e) { binIt(); throw e; }
  try {
    var d = dbReadAll_();
    ch = Core.readSignups(Core.buildModel(d, { year: year, now: now }), sheet, now, '', leave);
    dbSetting_(d, Core.signupReadKey(year), now);  // when the sign-ups were last read (Independent › Overview); no new revision for this alone
    var newId = String(S[Core.signupKey(year)] || '') !== book.getId();
    if (newId) dbSetting_(d, Core.signupKey(year), book.getId());
    var changed = ch.puts.length || ch.ends.length || ch.leaves.length;
    if (changed) {
      d.Signups = d.Signups || [];
      ch.ends.forEach(function (e) { d.Signups.forEach(function (r) { if (String(r['Signup Key']) === e.key) r.To = e.to; }); });
      ch.leaves.forEach(function (e) { d.Signups.forEach(function (r) { if (String(r['Signup Key']) === e.key) r['Leaving Class'] = e.value; }); });  // 2.16.0
      ch.puts.forEach(function (r) { d.Signups.push(r); });
    }
    lines = lines.concat(ch.lines);  // "not recorded" too
    if (changed || newId) dbBumpRevision_(d);
    dbWrite_(d, changed ? ['Signups', 'Settings'] : ['Settings']);
  } catch (e) { binIt(); throw e; } finally { lock.releaseLock(); }
  // 2b. Leaving class? (2.16.0 bug-check): a new student doesn't inherit the last answer, and a game that isn't a school day has none.
  //     Cleared only when the cell still holds what was read a moment ago (a student typing right now wins).
  (ch.clear || []).forEach(function (ek) {
    var rw = byKey[ek]; if (!rw) return;
    try { var cell = sh.getRange(rw, LEAVE_COL, 1, 1); if (String(cell.getValues()[0][0] || '').trim() === leave[ek]) cell.setValues([['']]); } catch (e) { console.warn('Leaving class?: ' + e.message); }
  });
  // 2c. 2.32.0 bug-check: a student who takes a game back gets their own answer back on the sheet (only into a blank cell).
  (ch.restore || []).forEach(function (x) {
    var rw = byKey[x.event]; if (!rw) return;
    try { var cell = sh.getRange(rw, LEAVE_COL, 1, 1); if (!String(cell.getValues()[0][0] || '').trim()) cell.setValues([[x.value]]); } catch (e) { console.warn('Leaving class?: ' + e.message); }
  });
  // 3. Footage folders, outside the lock (Drive is slow); their ids are saved after, under a short lock.
  var M2 = Core.buildModel(dbReadAll_(), { year: year, now: now }), cache = {}, evPatch = {};
  var root = null; if (S['Footage Folder ID']) { try { root = DriveApp.getFolderById(String(S['Footage Folder ID'])); if (root.isTrashed && root.isTrashed()) root = null; } catch (e) { root = null; } if (!root) lines.push('The footage folder can’t be opened: check Settings › Independent.'); }
  // 2.95.3 (R-119 #9, 2456): Independent says why the Footage folder column is empty (Core.footageFolderNote): the time it couldn't be opened,
  // kept in Settings until it opens again (or the folder is changed or cleared)
  var footProblem = S['Footage Folder ID'] && !root ? now : '', footWas = String(S[Core.FOOTAGE_PROBLEM_KEY] || '');
  if (!!footProblem !== !!footWas) { var lockF = dbLock_(); try { var dF = dbRead_(['Settings']); dbSetting_(dF, Core.FOOTAGE_PROBLEM_KEY, footProblem); dbBumpRevision_(dF); dbWrite_(dF, ['Settings']); } finally { lockF.releaseLock(); } }
  // Q-098: Drive work has a time budget, so a run with many new games finishes the sheet; the next run makes the rest.
  var waiting = 0, late = false;
  var folderUrl = function (ev) {
    if (!root || ev.cancelled || (!ev.footage && !Core.dropMakeOn(S))) return ev.footage ? 'https://drive.google.com/drive/folders/' + ev.footage : '';  // R-156: Make game folders off = no new folder
    if (late || signupMs_() - t0 > SIGNUP_FOLDER_MS) { late = true; if (!ev.footage) waiting++; return ev.footage ? 'https://drive.google.com/drive/folders/' + ev.footage : ''; }  // renamed next run
    try { var f = signupFolder_(root, M2, ev, cache); if (f.getId() !== ev.footage) evPatch[ev.key] = f.getId(); return f.getUrl(); } catch (e) { lines.push('Footage folder for ' + ev.name + ': ' + (e.message || e)); return ''; }
  };
  var want = Core.signupSheetRows(M2, folderUrl);
  if (waiting) lines.push('Footage folders: ' + Core.plural(waiting, 'game') + ' still need' + (waiting === 1 ? 's' : '') + ' one; the next update makes ' + (waiting === 1 ? 'it' : 'them') + '.');
  if (Object.keys(evPatch).length) {
    // The folders are made, so wait longer for the lock; if it never frees, the new (empty) ones go to the trash and the next run makes them once.
    var lock2 = dbLockAfterSend_(2, 60000);
    if (!lock2) {
      Object.keys(evPatch).forEach(function (k) { try { DriveApp.getFolderById(evPatch[k]).setTrashed(true); } catch (e) { console.warn('Footage folder: ' + e.message); } });
      throw new Error('Another save or sync is running. The sign-ups were read; update the sign-up sheet again in a few minutes to write it.');
    }
    try {
      var d2 = dbReadAll_();
      (d2.Events || []).forEach(function (r) { if (evPatch[r['Event Key']]) r['Footage Folder ID'] = evPatch[r['Event Key']]; });
      dbBumpRevision_(d2); dbWrite_(d2, ['Events', 'Settings']);
    } finally { lock2.releaseLock(); }
  }
  // 4. One table per sport (2.15.0, your change). When the rows are the same as last time, only columns A–I and K–M are
  //    written, so a student typing right now never loses a name. When a game comes or goes the tables are rewritten,
  //    with each Sign up as the sheet has it a moment before (read again just then).
  if (opts.token && !signupLeaseHeld_(opts.token)) throw new Error('The sign-up sheet update took too long and another update took over, so this one stopped before writing the sheet. Try again in a few minutes.');
  var kept = Object.keys(byKey).filter(function (k) { return sheet[k] && !want.some(function (w) { return w.key === k; }); })
    .map(function (k) { var v = rows[byKey[k] - 2].slice(); v[0] = iso(v[0]); if (Object.prototype.toString.call(v[2]) === '[object Date]') v[2] = Core.fmtTime(Core.nowIn(dbSs_().getSpreadsheetTimeZone(), v[2]).slice(11, 16)); return { key: k, values: v }; });  // stopped offering, a name on it: struck through until the name is cleared (decision 359)
  var L = Core.signupSheetLayout(M2, want, kept), W = Core.SIGNUP_HEADERS.length;
  var lastNow = sh.getLastRow(), cur = lastNow ? sh.getRange(1, 1, lastNow, W).getValues() : [];
  while (cur.length && cur[cur.length - 1].every(function (v) { return v === '' || v === null; })) cur.pop();  // a note outside the tables (column N, or far below) isn't a change
  var Ln = L.length; while (Ln && L[Ln - 1].kind === 'blank') Ln--;  // the sheet's last row is the last game
  var same = !bad && cur.length === Ln && L.slice(0, Ln).every(function (r, i) { return Core.signupRowSig(r.values, i) === Core.signupRowSig(cur[i], i); });
  var added = want.filter(function (w) { return !byKey[w.key]; }).length, gone = Object.keys(byKey).filter(function (k) { return !L.some(function (r) { return r.key === k; }); }).length;
  var rewrote = false;  // Q-100: the dropdowns came off for the rewrite, so step 5 sets them again whatever the stored signature says
  var cols = function (a, b) { return L.slice(0, Ln).map(function (r) { return r.values.slice(a, b).map(Core.sheetCell); }); };  // 2.25.1: text never a formula
  if (same) {
    // Columns A–I and K–M in two writes; Sign up (J) and Leaving class? (N) are never touched.
    if (Ln) { sh.getRange(1, 1, Ln, SIGNUP_COL - 1).setValues(cols(0, SIGNUP_COL - 1)); sh.getRange(1, SIGNUP_COL + 1, Ln, APP_W - SIGNUP_COL).setValues(cols(SIGNUP_COL, APP_W)); }
    // a 2.15.0 sheet gets the new heading (Q-100: a dropdown left on that cell would refuse the words; a heading never has one)
    if (Ln) { var heads = []; L.slice(0, Ln).forEach(function (r, i) { if (r.kind === 'head') heads.push(i + 1); }); heads.forEach(function (rw) { var hc = sh.getRange(rw, LEAVE_COL, 1, 1); if (String(hc.getValues()[0][0]) !== 'Leaving class?') { hc.setDataValidation(null); hc.setValues([['Leaving class?']]); } }); }
  } else {
    var height = Math.max(L.length, cur.length);
    if (height > sh.getMaxRows()) sh.insertRowsAfter(sh.getMaxRows(), height - sh.getMaxRows() + 10);
    // Q-100 (his "fix this now", Dec 10): the old layout's dropdowns come off Sign up and Leaving class? before anything is written.
    // When the tables move, a title or column-names row (or another game's name) lands in a cell whose old dropdown refuses it, and
    // Google refuses the whole write ("violates the data validation rules"), leaving the sheet half done. Step 5 always sets them again.
    // Order: dropdowns off, values written over (never cleared first), look, dropdowns on, protection.
    sh.getRange(1, SIGNUP_COL, sh.getMaxRows(), 1).setDataValidation(null);
    sh.getRange(1, LEAVE_COL, sh.getMaxRows(), 1).setDataValidation(null);
    rewrote = true;
    // Q-035: your own conditional format rules (his red fill on Open rows) outlive the rewrite: kept before the formats are cleared, set back after.
    var rules = []; try { rules = sh.getConditionalFormatRules ? sh.getConditionalFormatRules() || [] : []; } catch (e) { console.warn('Sign-up sheet rules: ' + e.message); }
    if (cur.length) { var old = sh.getRange(1, 1, cur.length, W); if (old.clearFormat) old.clearFormat(); }
    try { if (rules.length && sh.setConditionalFormatRules) sh.setConditionalFormatRules(rules); } catch (e) { console.warn('Sign-up sheet rules: ' + e.message); }  // always: a rule clearFormat only trimmed comes back whole
    // Sign up as the sheet has it right now, so a name typed during this sync moves with its game.
    var fresh = {}, freshLeave = {}, last2 = sh.getLastRow(), cells = last2 ? sh.getRange(1, 1, last2, W).getValues() : [];
    cells.forEach(function (r) { var k = String(r[12] || '').trim(); if (k && k !== 'Game Key' && fits(M2, r)) { fresh[k] = r[SIGNUP_COL - 1]; freshLeave[k] = r[LEAVE_COL - 1]; } });  // Q-098: a scrambled row's name never moves to the game its key names
    // 2.41.0 (R-59): a game new to the sheet starts with the name and answer the app already has (an imported sign-up, a game offered again),
    // so the next read doesn't find a blank cell and take the sign-up off. A row already on the sheet keeps what the students typed.
    var out = L.map(function (r) { var v = r.values.slice(); if (r.kind === 'game') { var neu = fresh[r.key] === undefined; v[SIGNUP_COL - 1] = !neu ? fresh[r.key] : r.gone ? '' : Core.sheetCell(r.values[SIGNUP_COL - 1] || ''); v[LEAVE_COL - 1] = !r.schoolDay ? '' : !neu ? (freshLeave[r.key] !== undefined ? freshLeave[r.key] : '') : r.gone ? '' : Core.sheetCell(r.values[LEAVE_COL - 1] || ''); } return v; });  // both move with their game
    out = out.map(function (v) { return v.map(function (c, j) { return j === SIGNUP_COL - 1 || j === LEAVE_COL - 1 ? c : Core.sheetCell(c); }); });  // 2.25.1: the app's text never a formula (J and N as the students typed them)
    sh.getRange(1, 1, out.length, W).setValues(out);  // written over, never cleared first: no moment with the names gone
    if (last2 > out.length) sh.getRange(out.length + 1, 1, last2 - out.length, W).clearContent();
    // Q-098: the title, sport and column-name rows' look in three calls for the whole sheet (one call per row made a run with many games too slow).
    var fw = [], bg = [], fc = [];
    L.forEach(function (r) {
      var w = r.kind === 'title' || r.kind === 'sport' || r.kind === 'head' ? 'bold' : 'normal', b = r.kind === 'sport' ? '#23272E' : r.kind === 'head' ? '#E9EBE6' : '#FFFFFF', f = r.kind === 'sport' ? '#FFFFFF' : '#000000';
      var a1 = [], a2 = [], a3 = []; for (var j = 0; j < W; j++) { a1.push(w); a2.push(b); a3.push(f); }
      fw.push(a1); bg.push(a2); fc.push(a3);
    });
    if (L.length) { var look = sh.getRange(1, 1, L.length, W); look.setFontWeights(fw); look.setBackgrounds(bg); look.setFontColors(fc); }
    if (sh.setFrozenRows) sh.setFrozenRows(1);
  }
  if (Ln) { var all = sh.getRange(1, 1, Ln, W); if (all.setFontLines) all.setFontLines(L.slice(0, Ln).map(function (r) { var f = r.kind === 'game' && r.cancelled ? 'line-through' : 'none'; return r.values.map(function () { return f; }); })); }
  // 5. The dropdowns, the lock on every column but Sign up (and Leaving class? on school-day games) on game rows, and who may
  //    open it (decisions 357, 358). 2.16.0 (decision 488): every cleared student on every game; a school-day game is a warning.
  //    A row with a name on it always stays open, with that name in its list, so the student can take it off.
  var cleared = Core.clearedStudents(M2), names = cleared.map(function (st) { return Core.signupNameOf(M2, st); }).filter(Boolean);  // 2.111.1: never one name twice
  var named = {}; sh.getRange(1, SIGNUP_COL, Math.max(1, Ln), 1).getValues().forEach(function (r, i) { if (String(r[0] || '').trim()) named[i] = String(r[0]).trim(); });
  var maxR = Math.max(1, sh.getMaxRows() - 1), runs = [];
  L.forEach(function (r, i) {
    if (r.kind !== 'game') return;
    var list = names.slice();
    if (named[i] && list.indexOf(named[i]) < 0) list.push(named[i]);
    if (!list.length) return;
    var prev = runs[runs.length - 1], sig = list.join('\n');
    if (prev && prev.end === i && prev.sig === sig) prev.end = i + 1; else runs.push({ start: i + 1, end: i + 1, list: list, sig: sig });
  });
  // Leaving class? (2.16.0, decision 489): school-day games only, two answers; blank = no field trip.
  var lruns = [];
  L.forEach(function (r, i) { if (r.kind !== 'game' || !r.schoolDay || r.gone || r.cancelled) return; var prev = lruns[lruns.length - 1]; if (prev && prev.end === i) prev.end = i + 1; else lruns.push({ start: i + 1, end: i + 1 }); });
  // 2.32.0 bug-check: the dropdowns are cleared and set again only when they change, so the hourly sync never leaves a moment without them.
  var vsig = Core.hashText(JSON.stringify([maxR, runs.map(function (u) { return [u.start, u.end, u.sig]; }), lruns])), vkey = 'PR_SIGNUP_VAL_' + book.getId(), props = PropertiesService.getScriptProperties();
  if (bad || rewrote || props.getProperty(vkey) !== vsig) {  // Q-098: a scrambled sheet's dropdowns may come from another run's layout; Q-100: after a rewrite, always
    sh.getRange(2, SIGNUP_COL, maxR, 1).setDataValidation(null);
    runs.forEach(function (u) { sh.getRange(u.start, SIGNUP_COL, u.end - u.start + 1, 1).setDataValidation(SpreadsheetApp.newDataValidation().requireValueInList(u.list, true).setAllowInvalid(false).build()); });
    sh.getRange(2, LEAVE_COL, maxR, 1).setDataValidation(null);
    lruns.forEach(function (u) { sh.getRange(u.start, LEAVE_COL, u.end - u.start + 1, 1).setDataValidation(SpreadsheetApp.newDataValidation().requireValueInList(Core.LEAVING, true).setAllowInvalid(false).build()); });
    props.setProperty(vkey, vsig);
  }
  try {
    var prot = (sh.getProtections && sh.getProtections(SpreadsheetApp.ProtectionType.SHEET)[0]) || sh.protect();
    prot.setDescription('PiRaiders: only Sign up (and Leaving class? on a school-day game) is yours to edit');
    if (prot.setUnprotectedRanges) prot.setUnprotectedRanges(runs.map(function (u) { return sh.getRange(u.start, SIGNUP_COL, u.end - u.start + 1, 1); }).concat(lruns.map(function (u) { return sh.getRange(u.start, LEAVE_COL, u.end - u.start + 1, 1); })));  // nobody cleared: nothing to pick
    if (prot.getEditors && prot.removeEditors) { var me = importsMe_(); prot.removeEditors(prot.getEditors().filter(function (u) { return String(u.getEmail()).toLowerCase() !== me; })); }
    if (prot.canDomainEdit && prot.canDomainEdit() && prot.setDomainEdit) prot.setDomainEdit(false);
  } catch (e) { console.warn('Sign-up sheet protection: ' + e.message); }
  var shared = signupShare_(book, cleared, M2.students, Core.contactDomain(S));
  var msg = 'Sign-up sheet: ' + Core.plural(want.length, 'game') + (added ? ', ' + added + ' new' : '') + (gone ? ', ' + gone + ' taken off' : '') + '; ' + Core.plural(names.length, 'student') + ' can sign up' + (shared ? ' (' + shared + ')' : '') + '.';
  return { url: book.getUrl(), games: want.length, added: added, removed: gone, lines: lines, message: msg + (lines.length ? ' ' + lines.join(' ') : '') };
}
/** Share the sheet with the cleared students' school emails; take off any student who isn't cleared any more (decision 358).
 * Someone who isn't one of your students (a co-teacher you added) stays. Editors can't share it further, and it's never open to anyone with the link. */
function signupShare_(book, cleared, students, domain) {
  try {
    var file = DriveApp.getFileById(book.getId()), me = importsMe_();
    try { if (file.setShareableByEditors) file.setShareableByEditors(false); } catch (x) { console.warn('Sign-up sheet: ' + x.message); }
    try { if (file.getSharingAccess && DriveApp.Access && file.getSharingAccess() !== DriveApp.Access.PRIVATE) file.setSharing(DriveApp.Access.PRIVATE, DriveApp.Permission.NONE); } catch (x) { console.warn('Sign-up sheet link sharing: ' + x.message); }
    var isStudent = {}; (students || []).forEach(function (st) { if (st.email) isStudent[st.email.toLowerCase()] = 1; });
    var list = Core.signupShareList(cleared, domain);  // 2.111.1 (B-23, 2508): school addresses only; the rest are named, never shared
    var want = {}; list.emails.forEach(function (e) { want[e] = 1; });
    var have = {}; (file.getEditors() || []).forEach(function (u) { var e = String(u.getEmail()).toLowerCase(); if (e) have[e] = 1; });
    var viewers = file.getViewers ? (file.getViewers() || []).map(function (u) { return String(u.getEmail()).toLowerCase(); }).filter(function (e) { return e && isStudent[e] && !want[e]; }) : [];
    var add = Object.keys(want).filter(function (e) { return !have[e]; }), drop = Object.keys(have).filter(function (e) { return !want[e] && e !== me && isStudent[e]; });
    add.forEach(function (e) { try { file.addEditor(e); } catch (x) { console.warn('Could not share with ' + e + ': ' + x.message); } });
    drop.forEach(function (e) { try { file.removeEditor(e); } catch (x) { console.warn('Could not unshare ' + e + ': ' + x.message); } });
    viewers.forEach(function (e) { try { file.removeViewer(e); } catch (x) { console.warn('Could not unshare ' + e + ': ' + x.message); } });
    var off = drop.length + viewers.length;
    return [add.length ? add.length + ' added' : '', off ? off + ' removed' : '',
      list.off.length ? 'not shared with ' + list.off.join(', ') + ': their email on file isn’t a school address (@' + String(domain).replace(/^@+/, '') + '); fix it in People › Roster' : ''].filter(Boolean).join(', ');
  } catch (e) { console.warn('Sign-up sheet sharing: ' + e.message); return 'sharing failed: ' + (e.message || e); }
}
/** Last year's sheets: once a new school year is active, students come off them (they hold other students' names). Once each. */
function signupCloseOld_(S, year) {
  if (!year) return;
  Object.keys(S).forEach(function (k) {
    var m = /^Signup Sheet ID: (.+)$/.exec(k); if (!m || m[1] === year || !S[k] || S['Signup Sheet Closed: ' + m[1]]) return;
    try {
      var file = null, me = importsMe_();
      try { file = DriveApp.getFileById(String(S[k])); } catch (x) { file = null; }  // gone: nothing to close
      if (file) {
        (file.getEditors() || []).forEach(function (u) { var e = String(u.getEmail()).toLowerCase(); if (e && e !== me) { try { file.removeEditor(e); } catch (x) { console.warn(x.message); } } });
        if (file.getViewers) (file.getViewers() || []).forEach(function (u) { var e = String(u.getEmail()).toLowerCase(); if (e && e !== me) { try { file.removeViewer(e); } catch (x) { console.warn(x.message); } } });
      }
      var lock = dbLock_();
      try { var d = dbReadAll_(); dbSetting_(d, 'Signup Sheet Closed: ' + m[1], dbNow_().slice(0, 16)); dbWrite_(d, ['Settings']); } finally { lock.releaseLock(); }
    } catch (e) { console.warn('Last year’s sign-up sheet: ' + e.message); }
  });
}
/** Independent › Setup › Sign-up sheet › Make the sign-up sheet, and Independent › Sign-ups › Update the sign-up sheet. */
function apiSignupSheet(p) {
  ensureTabs_();
  p = p || {};
  var r = signupSync_({ create: p.action === 'make' });
  if (!r) throw new Error('There’s no sign-up sheet yet. Make it in Settings › Independent.');
  var S = Core.settingsMap(dbRead_(['Settings']));
  return Object.assign(viewFor_(dbReadAll_(), S['Active School Year']), { message: r.message, url: r.url, lines: r.lines });
}
/** The hourly answer sync's part: only when the sheet exists. Never makes one. */
function signupAutoSync_() {
  var S = Core.settingsMap(dbRead_(['Settings']));
  signupCloseOld_(S, S['Active School Year']);
  if (!S[Core.signupKey(S['Active School Year'])]) return null;
  return signupSync_({ quiet: true });
}

/* ---- 2.41.0 (R-59): Independent › Setup › Sign-up sheet › Fill from the old data….
 * p.apply false: the check screen (each game with an old sign-up and what would happen; short names only, never the full name).
 * p.apply true, p.keys = the ticked Signup Keys: those sign-ups are put back (the first read took them off), then each name goes into
 * its Sign up cell only if the cell is still blank (a student typing right now wins). Settings › Signup Sheet Filled: <year> records it. */
function apiSignupBackfill(p) {
  ownerOnly_();
  ensureTabs_();
  p = p || {};
  var token = signupLeaseTake_(); if (!token) throw new Error(SIGNUP_BUSY);  // Q-098: the sync's own lease
  try { return signupBackfillNow_(p, token); } finally { signupLeaseEnd_(token); }
}
function signupBackfillRead_(sh) {
  var n = sh.getLastRow(), rows = n ? sh.getRange(1, 1, n, Core.SIGNUP_HEADERS.length).getValues() : [], out = { sheet: {}, row: {} };
  rows.forEach(function (r, i) { var k = String(r[12] || '').trim(); if (k && k !== 'Game Key') { out.sheet[k] = String(r[SIGNUP_COL - 1] || '').trim(); out.row[k] = i + 1; } });
  return out;
}
function signupBackfillNow_(p, token) {
  var db = dbReadAll_(), S = Core.settingsMap(db), year = S['Active School Year'];
  var book = signupBook_(S, false, year); if (!book) throw new Error('There’s no sign-up sheet yet. Make it in Settings › Independent.');
  var sh = signupTab_(book), now = dbNow_().slice(0, 16), got = signupBackfillRead_(sh);
  var page = function (pl) { return pl.items.map(function (it) { return { event: it.event, signup: it.signup, state: it.state, why: it.why, show: it.show, game: it.game, date: it.date, played: it.played, restore: it.restore, tick: it.tick }; }); };  // never it.name
  if (!p.apply) { var plan = Core.signupBackfillPlan(Core.buildModel(db, { year: year, now: now }), got.sheet); return { items: page(plan), counts: plan.counts, last: Core.signupFilled(S, year) }; }
  var want = {}; (p.keys || []).forEach(function (k) { want[String(k)] = 1; });
  // QA: the names go on the sheet first, then only the sign-ups whose name was written are put back. Putting one back first would make a
  // name typed in between a substitute to confirm, and a cell that couldn't be written would leave a put-back the next read takes off again.
  var picks = Core.signupBackfillPlan(Core.buildModel(db, { year: year, now: now }), got.sheet).items.filter(function (it) { return it.state === 'fill' && want[it.signup]; });
  if (!picks.length) return Object.assign(viewFor_(dbReadAll_(), year), { message: 'Nothing to fill: every game with an old sign-up is already on the sign-up sheet or left alone.', wrote: 0, skipped: [] });
  var again = signupBackfillRead_(sh), done = [], skipped = [];
  picks.forEach(function (it) {
    var rw = again.row[it.event]; if (!rw) { skipped.push(it.show + ' (' + it.game + ': not on the sheet)'); return; }
    try {
      var cell = sh.getRange(rw, SIGNUP_COL, 1, 1);
      if (String(cell.getValues()[0][0] || '').trim()) { skipped.push(it.show + ' (' + it.game + ': someone typed a name just now)'); return; }
      cell.setValues([[Core.sheetCell(it.name)]]); done.push({ it: it, row: rw });
    } catch (e) { skipped.push(it.show + ' (' + it.game + ': ' + (e.message || e) + ')'); }
  });
  var undoCells = function (list) { list.forEach(function (x) { try { var c = sh.getRange(x.row, SIGNUP_COL, 1, 1); if (String(c.getValues()[0][0] || '').trim() === String(x.it.name).trim()) c.setValues([['']]); } catch (e) { console.warn('Fill from the old data: ' + e.message); } }); };
  var lock;
  try { lock = dbLock_(); } catch (e) { undoCells(done); throw e; }
  try {
    var d = dbReadAll_(), M2 = Core.buildModel(d, { year: year, now: now });
    // Under the lock, again: a game someone else took meanwhile keeps theirs (the name written a moment ago comes off the sheet).
    var ok = done.filter(function (x) { var ev = M2.eventByKey[x.it.event], cur = ev && ev.signup; return ev && (!cur || cur.key === x.it.signup || (x.it.student && cur.student === x.it.student)); });
    undoCells(done.filter(function (x) { return ok.indexOf(x) < 0; }));
    done.filter(function (x) { return ok.indexOf(x) < 0; }).forEach(function (x) { skipped.push(x.it.show + ' (' + x.it.game + ': someone signed up just now)'); });
    done = ok;
    var back = done.filter(function (x) { var cur = M2.eventByKey[x.it.event].signup; return !cur || cur.key === x.it.signup; });  // verification: the same student signed up in the app meanwhile: the name stays, no second sign-up
    var by = {}; Core.signupBackfillPatches(d, back.map(function (x) { return x.it; }), now).forEach(function (x) { by[x.key] = x; });
    (d.Signups || []).forEach(function (r) { var x = by[String(r['Signup Key'])]; if (x) { r.To = x.To; r.Notes = x.Notes; } });
    if (done.length) { dbSetting_(d, Core.signupFilledKey(year), now + '|' + done.length); dbBumpRevision_(d); dbWrite_(d, ['Signups', 'Settings']); }
  } catch (e) { undoCells(done); throw e; } finally { lock.releaseLock(); }
  var wrote = done.length;
  try { dbAppendLog_([{ 'Change ID': 'CH' + now.replace(/\D/g, '').slice(2, 14) + '001R', 'Batch ID': 'B' + now.replace(/\D/g, '') + 'R', Timestamp: now, User: Session.getActiveUser().getEmail() || 'you', 'School Year': year, Action: 'Fill from the old data', Table: 'Signups', 'Record Key': '',
    Summary: 'Filled the sign-up sheet from the old data: ' + Core.plural(wrote, 'name') + ' written' + (skipped.length ? ', ' + skipped.length + ' left as they were' : '') + '.', Before: '', After: '' }]); } catch (e) { console.error('Change Log write failed: ' + e.message); }
  var tidy = ''; try { signupSyncNow_({ token: token }); } catch (e) { tidy = ' The sheet’s other columns update with the next hourly sync (' + (e.message || e) + ').'; }  // Status says Taken, folders take the name
  return Object.assign(viewFor_(dbReadAll_(), year), { wrote: wrote, skipped: skipped,
    message: 'Filled ' + Core.plural(wrote, 'name') + ' on the sign-up sheet from the old data.' + (skipped.length ? ' Left as they were: ' + skipped.join('; ') + '.' : '') + tidy });
}
