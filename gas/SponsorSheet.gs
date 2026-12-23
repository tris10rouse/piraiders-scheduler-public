/**
 * The shared sponsor sheet (Sponsors › Shared sheet): a separate Google Sheet, "PiRaiders Sponsors", for the person who organizes the
 * year's sponsors. ADR: docs/adr/sponsor-sheet.md. Nothing is made, read or written until Make the sheet is pressed, and only you share it.
 *
 * Core.sponsorSheetPlan compares the two tabs with the app and says what changes on each side. This file reads the sheet, saves the app's
 * part under the save lock, copies linked media into the sponsor's folder, and writes the sheet's part. A linked file is copied, never
 * moved, renamed, shared or trashed. A cell someone changed since it was read is never written over: the run goes round again.
 *
 * When it runs: on an edit (Google's edit trigger for that sheet), every hour, after a save in the app that touches sponsors or football
 * games, and on Update now. All three triggers are timedRun_ (job "sponsorsheet").
 *
 * Script properties: PR_SPS_REC_<sponsor key> = what both sides last agreed on, as fingerprints; PR_SPS_MED_<sponsor key> = which linked files were copied;
 * PR_SPS_BUSY = a run in progress; PR_SPS_AGAIN = something changed during it; PR_SPS_LAST = the status line.
 */
var SPS_REC_ = 'PR_SPS_REC_', SPS_MED_ = 'PR_SPS_MED_', SPS_BUDGET_MS = 3 * 60000, SPS_KEEP_ = 60, SPS_SETTLE_MS = 4000;

/* ---------------------------------------------------------------- the sheet itself */
function sponsorSheetBook_(S) {
  var id = Core.sponsorSheetOptions(S).id, b = null; if (!id) return null;
  try { var f = DriveApp.getFileById(id); if (!importsTrashed_(f)) b = SpreadsheetApp.openById(id); } catch (e) { b = null; }
  return b;
}
var SPS_GONE_ = 'The shared sponsor sheet can’t be opened. It may be in the trash. Restore it in Drive, or make a new one.';
/** One tab as read: { sh, cols: { field: column }, rows: [{ row, v, links }], last } . */
function sponsorSheetRead_(book, tab) {
  var sh = book.getSheetByName(Core.SPS_TABS[tab]), want = Core.SPS_COLS[tab], again = ' Undo that change in the sheet, or press Repair the sheet in the app.';
  if (!sh) throw new Error('The sheet’s ' + Core.SPS_TABS[tab] + ' tab is missing or renamed.' + again);
  var n = sh.getLastRow(), w = sh.getLastColumn(), grid = n ? sh.getRange(1, 1, n, w).getDisplayValues() : [[]], cols = {};
  grid[0].forEach(function (h, i) { want.forEach(function (c) { if (!cols[c[0]] && Core.norm(h) === Core.norm(c[1])) cols[c[0]] = i + 1; }); });
  want.forEach(function (c) { if (!cols[c[0]]) throw new Error('The sheet’s “' + c[1] + '” column (' + Core.SPS_TABS[tab] + ' tab) is missing or renamed.' + again); });
  if (n - 1 > Core.SPS_MAX[tab] + 200) throw new Error('The ' + Core.SPS_TABS[tab] + ' tab has too many rows (' + (n - 1) + ').');
  var links = tab === 'sponsors' && n > 1 ? sponsorSheetLinksRead_(book, sh, cols.link, n) : {};
  return { sh: sh, cols: cols, last: n, rows: grid.slice(1).map(function (r, i) {
    var v = {}; want.forEach(function (c) { v[c[0]] = String(r[cols[c[0]] - 1] || ''); });
    return { row: i + 2, v: v, links: links[i + 2] || [] };
  }) };
}
/** The addresses behind the link column's text: a Drive smart chip, a linked word or a pasted link. { row: [url] }. Best effort: the text is read too. */
function sponsorSheetLinksRead_(book, sh, col, n) {
  var out = {};
  try {
    if (typeof Sheets === 'undefined' || !Sheets.Spreadsheets || typeof Sheets.Spreadsheets.get !== 'function') return out;
    var r = Sheets.Spreadsheets.get(book.getId(), { ranges: ["'" + sh.getName() + "'!" + sh.getRange(2, col, n - 1, 1).getA1Notation()], fields: 'sheets.data.rowData.values(hyperlink,chipRuns,textFormatRuns.format.link)' });
    var rows = (((r.sheets || [])[0] || {}).data || [{}])[0].rowData || [];
    rows.forEach(function (x, i) {
      var c = (x && x.values || [])[0]; if (!c) return; var u = [];
      if (c.hyperlink) u.push(c.hyperlink);
      (c.chipRuns || []).forEach(function (k) { var p = k.chip && k.chip.richLinkProperties; if (p && p.uri) u.push(p.uri); });
      (c.textFormatRuns || []).forEach(function (k) { var p = k.format && k.format.link; if (p && p.uri) u.push(p.uri); });
      if (u.length) out[i + 2] = u.map(String);
    });
  } catch (e) { console.warn('Sponsor sheet links: ' + e.message); }
  return out;
}
/** The tabs, headings, drop-downs and protection. Safe to run again (Repair the sheet): nothing typed is cleared. */
function sponsorSheetSetup_(book) {
  var me = importsMe_(), tabs = {};
  ['sponsors', 'games', 'lists'].forEach(function (t) {
    var name = Core.SPS_TABS[t], sh = book.getSheetByName(name);
    if (!sh) { var first = book.getSheets()[0]; sh = t === 'sponsors' && first && first.getLastRow() === 0 && book.getSheets().length === 1 ? first.setName(name) : book.insertSheet(name); }
    tabs[t] = sh;
    var rows = t === 'lists' ? 200 : Core.SPS_MAX[t] + 100; if (sh.getMaxRows() < rows) sh.insertRowsAfter(sh.getMaxRows(), rows - sh.getMaxRows());
  });
  var lock = function (sh, open, why) {  // you can still edit everything; the people you share it with, only the open ranges
    var p = (sh.getProtections(SpreadsheetApp.ProtectionType.SHEET) || [])[0] || sh.protect();
    p.setDescription(why); if (open.length) p.setUnprotectedRanges(open);
    p.removeEditors(p.getEditors().filter(function (u) { return String(u.getEmail()).toLowerCase() !== me; }));
    if (p.canDomainEdit()) p.setDomainEdit(false);
  };
  var list = function (range, strict) { return SpreadsheetApp.newDataValidation().requireValueInRange(range, true).setAllowInvalid(!strict).build(); };
  var pick = function (values) { return SpreadsheetApp.newDataValidation().requireValueInList(values, true).setAllowInvalid(false).build(); };
  var L = tabs.lists, names = null; L.getRange(1, 1, L.getMaxRows(), 1).setNumberFormat('@');
  ['sponsors', 'games'].forEach(function (t) {
    var sh = tabs[t], C = Core.SPS_COLS[t], w = sh.getLastColumn(), head = w ? sh.getRange(1, 1, 1, w).getDisplayValues()[0] : [], max = sh.getMaxRows(), at = {}, open = [];
    if (sh.getMaxColumns() < w + C.length) sh.insertColumnsAfter(sh.getMaxColumns(), w + C.length - sh.getMaxColumns());
    C.forEach(function (c) {
      var i = head.map(Core.norm).indexOf(Core.norm(c[1])) + 1; if (!i) { head.push(c[1]); i = head.length; sh.getRange(1, i, 1, 1).setValues([[c[1]]]); }
      at[c[0]] = i; var body = sh.getRange(2, i, max - 1, 1), app = c[2] === 'app';
      body.setNumberFormat('@').setWrap(true).setVerticalAlignment('top').setFontColor(app ? '#5F6368' : '#202124').setBackground(app ? '#F3F4F2' : '#FFFFFF');
      sh.getRange(1, i, 1, 1).setFontWeight('bold').setBackground('#23272E').setFontColor('#FFFFFF').setWrap(true).setVerticalAlignment('middle').setNote(SPS_HELP_()[t + ' ' + c[0]] || (app ? 'The app fills this in.' : ''));
      sh.setColumnWidth(i, c[3]); if (!app) open.push(body);
    });
    sh.setFrozenRows(1); sh.setFrozenColumns(at[C[0][0]] === 1 ? 1 : 0); sh.hideColumns(at.id);
    var body = function (f) { return sh.getRange(2, at[f], max - 1, 1); };
    if (t === 'sponsors') { names = body('name'); body('kind').setDataValidation(pick(Core.SPONSOR_KINDS.map(Core.sponsorKindText))); body('active').setDataValidation(pick(Core.SPS_ANSWERS)); }
    else { body('sponsor').setDataValidation(list(names, false)); body('game').setDataValidation(list(L.getRange(1, 1, L.getMaxRows(), 1), false)); body('plays').setDataValidation(pick(Core.SPS_ANSWERS)); }
    lock(sh, open, 'PiRaiders: the app fills in the gray columns');
  });
  lock(L, [], 'PiRaiders: the games for the drop-down'); L.hideSheet();
}
function SPS_HELP_() { return {
  'sponsors name': 'Add a new sponsor in the next empty row.',
  'sponsors kind': 'Sponsored: an outside business. In district: a school, program or group of ours.',
  'sponsors active': 'Choose No for a past sponsor who isn’t back this year. Please don’t delete rows.',
  'sponsors link': 'A Google Drive link to one file or one folder. Pictures, videos and PDFs are copied into the app. In Drive, set it to Anyone with the link. Your files are never moved or changed. For a new version, add it as a new file.',
  'sponsors note': 'What the app did with this row, and anything it needs.',
  'games sponsor': 'One row for each sponsor and game. Add new ones in the next empty row.',
  'games plays': 'Yes puts all of their media on the game. No takes it off.',
  'games note': 'What the app did with this row, and anything it needs.' }; }

/* ---------------------------------------------------------------- one run */
function sponsorSheetRecs_() {
  var all = PropertiesService.getScriptProperties().getProperties(), out = {}, read = function (k) { try { return JSON.parse(all[k]) || {}; } catch (e) { return {}; } };
  Object.keys(all).forEach(function (k) { if (k.indexOf(SPS_REC_) === 0) { var n = k.slice(SPS_REC_.length); out[n] = Object.assign(read(k), out[n] && out[n].m ? { m: out[n].m } : {}); } else if (k.indexOf(SPS_MED_) === 0) { var x = k.slice(SPS_MED_.length); (out[x] = out[x] || {}).m = read(k); } });
  return out;
}
/** Keep one record (without its media list, which sponsorSheetLook_ keeps). A property holds 9 KB: past that the notes go first. */
function sponsorSheetPut_(k, rec) {
  var r = Object.assign({}, rec), size = function () { return unescape(encodeURIComponent(JSON.stringify(r))).length; }; delete r.m;
  ['gn', 'mn', 'n', 'l'].forEach(function (f) { if (size() > 8800) delete r[f]; });
  PropertiesService.getScriptProperties().setProperty(SPS_REC_ + k, JSON.stringify(r));
}
function sponsorSheetModel_(db) { return Core.buildModel(db, { year: Core.settingsMap(db)['Active School Year'], now: dbNow_().slice(0, 16) }); }
/** Row changes saved as one save by "Sponsor sheet", in steps: each step is a function of the model as the last one left it, giving changes. */
function sponsorSheetSave_(db, steps) {
  var touched = [], log = [], changes = [], now = dbNow_(), batch = '';
  steps.forEach(function (step) {
    var ch = step(sponsorSheetModel_(db)) || []; if (!ch.length) return;
    var res = Core.applyChanges(db, ch, { now: now, user: 'Sponsor sheet', year: Core.settingsMap(db)['Active School Year'], ignore: SAVE_IGNORE, batch: batch || undefined });
    if (res.conflicts.length) throw new Error(res.conflicts[0].message || 'The Sheet changed during the update.');
    batch = res.batch; log = log.concat(res.log); changes = changes.concat(ch); res.touched.forEach(function (t) { if (touched.indexOf(t) < 0) touched.push(t); });
  });
  if (!changes.length) return 0;
  dbBumpRevision_(db); dbWrite_(db, touched.concat(touched.indexOf('Settings') < 0 ? ['Settings'] : []));
  try { dbAppendLog_(log); } catch (e) { console.error('Change Log write failed: ' + e.message); }
  try { feedMarkDirty_(Core.settingsMap(db), changes); } catch (e) { console.warn('Event feed: ' + e.message); }
  SpreadsheetApp.flush(); return log.length;
}
function sponsorSheetFileKey_(db) { var used = (Core.keysHeld(db)['Event Files'] || []).slice(); return function () { var k = Core.nextKey('Event Files', db['Event Files'], used); used.push(k); return k; }; }
function sponsorSheetFileChanges_(M, o) {  // adPlanOps's row changes for applyChanges
  var by = {}, out = []; (M.db['Event Files'] || []).forEach(function (r) { by[String(r['File Key'])] = r; });
  o.puts.forEach(function (r) { out.push({ table: 'Event Files', key: String(r['File Key']), before: null, after: r }); });
  var gone = {}; o.dels.forEach(function (k) { if (by[k] && !gone[k]) { gone[k] = 1; out.push({ table: 'Event Files', key: k, before: Object.assign({}, by[k]), after: null }); } });
  o.patches.forEach(function (p) { if (by[p.key] && !gone[p.key]) out.push({ table: 'Event Files', key: p.key, before: Object.assign({}, by[p.key]), after: Object.assign({}, by[p.key], p.fields) }); });
  return out;
}
/** Compare and save the app's part, until nothing is left for the app. → the last plan, with saved: rows changed. */
function sponsorSheetApply_(read, recs, say) {
  var P = null, saved = 0;
  for (var pass = 0; pass < 4; pass++) {
    var lock = dbLock_();
    try {
      var db = dbReadAll_(), M = sponsorSheetModel_(db), held = Core.keysHeld(db), keys = {};
      ['Sponsors', 'Contacts'].forEach(function (t) { var used = (held[t] || []).slice(); keys[t] = function () { var k = Core.nextKey(t, db[t], used); used.push(k); return k; }; });
      P = Core.sponsorSheetPlan(M, { sponsors: read.sponsors.rows, games: read.games.rows, recs: recs, say: say, known: Core.contactKnownPeople(db), now: M.now, keys: keys });
      P.M = M; if (!P.ops.length && !P.sets.length) break;
      var fk = sponsorSheetFileKey_(db), steps = [function () { return P.ops; }];
      var taken = {}, why = {};
      P.sets.forEach(function (x) {
        (Core.sponsorAdIndex(M)[x.sponsor] || []).forEach(function (a) {
          steps.push(function (m) { var ad = (Core.sponsorAdIndex(m)[x.sponsor] || []).filter(function (y) { return y.key === a.key; })[0]; if (!ad) return []; var ops = Core.sponsorSheetGameOps(m, ad, x, fk, m.now, taken); if (ops.why) why[x.sponsor] = ops.why; return sponsorSheetFileChanges_(m, ops); });
        });
      });
      saved += sponsorSheetSave_(db, steps);
      Object.keys(P.took).forEach(function (k) { recs[k] = Core.sponsorSheetTook(recs[k], P.took[k]); sponsorSheetPut_(k, recs[k]); });
      Object.keys(why).forEach(function (k) { say[k] = (say[k] || []).concat('One of their files couldn’t go everywhere on a game: ' + why[k]); });
    } finally { lock.releaseLock(); }
  }
  P.saved = saved; return P;
}
/** Write the sheet's part, and keep what was agreed for each sponsor whose rows are written. → true when something changed meanwhile (go round again). */
function sponsorSheetWrite_(book, read, P, recs) {
  var late = {}, again = false;
  ['sponsors', 'games'].forEach(function (t) {
    var list = P.write[t]; if (!list.length) return;
    var now = sponsorSheetRead_(book, t), was = {}, cur = {}, sig = function (r) { return r ? JSON.stringify(Core.SPS_COLS[t].map(function (c) { return r.v[c[0]]; })) : JSON.stringify(Core.SPS_COLS[t].map(function () { return ''; })); };
    read[t].rows.forEach(function (r) { was[r.row] = r; }); now.rows.forEach(function (r) { cur[r.row] = r; });
    var empty = sig(null), free = now.rows.filter(function (r) { return sig(r) === empty; }).map(function (r) { return r.row; }), next = now.last + 1, cells = [];
    if (next < 2) next = 2;
    list.forEach(function (w) {
      var row = w.row;
      if (row) { if (sig(was[row]) !== sig(cur[row])) { again = true; if (w.key) late[w.key] = 1; return; } } else row = free.length ? free.shift() : next++;
      Core.SPS_COLS[t].forEach(function (c) { if (w.clear || w.v[c[0]] !== undefined) cells.push({ r: row, c: now.cols[c[0]], v: w.clear ? '' : Core.noLeadSym(w.v[c[0]]), links: c[0] === 'media' && !w.clear ? w.links : null, t: w.v[c[0]] }); });
    });
    var sh = now.sh, top = Math.max.apply(null, cells.map(function (x) { return x.r; }).concat([1]));
    if (top > sh.getMaxRows()) sh.insertRowsAfter(sh.getMaxRows(), top - sh.getMaxRows() + 50);
    // runs of touching cells, then the same run on following rows, each in one write
    cells.sort(function (a, b) { return a.r - b.r || a.c - b.c; }); var runs = [];
    cells.forEach(function (x) { var l = runs[runs.length - 1]; if (l && l.r === x.r && l.c + l.v.length === x.c) l.v.push(x.v); else runs.push({ r: x.r, c: x.c, v: [x.v] }); });
    var blocks = []; runs.forEach(function (x) { var b = blocks.filter(function (y) { return y.c === x.c && y.w === x.v.length && y.r + y.rows.length === x.r; })[0]; if (b) b.rows.push(x.v); else blocks.push({ r: x.r, c: x.c, w: x.v.length, rows: [x.v] }); });
    blocks.forEach(function (b) { sh.getRange(b.r, b.c, b.rows.length, b.w).setValues(b.rows); });
    cells.forEach(function (x) {
      if (!x.links || !x.links.length || !SpreadsheetApp.newRichTextValue) return;
      try { var b = SpreadsheetApp.newRichTextValue().setText(String(x.t)); x.links.forEach(function (k) { b.setLinkUrl(k.at, k.end, k.url); }); sh.getRange(x.r, x.c, 1, 1).setRichTextValue(b.build()); } catch (e) { console.warn('Sponsor sheet media links: ' + e.message); }
    });
  });
  SpreadsheetApp.flush();
  var p = PropertiesService.getScriptProperties();
  Object.keys(P.recs).forEach(function (k) { if (!late[k] && JSON.stringify(P.recs[k]) !== JSON.stringify(recs[k] || null)) sponsorSheetPut_(k, P.recs[k]); });
  Object.keys(recs).forEach(function (k) { if (!P.recs[k]) { p.deleteProperty(SPS_REC_ + k); p.deleteProperty(SPS_MED_ + k); } });
  return again;
}
/** The football games for the drop-down, on the hidden tab. */
function sponsorSheetLists_(book, M) {
  var sh = book.getSheetByName(Core.SPS_TABS.lists), want = Core.sponsorSheetGames(M).filter(function (g) { return !g.off; }).map(function (g) { return g.label; }).slice(0, 190);
  if (!sh) throw new Error('The sheet’s hidden ' + Core.SPS_TABS.lists + ' tab is missing. Press Repair the sheet in the app.');
  var n = sh.getLastRow(), have = n ? sh.getRange(1, 1, n, 1).getDisplayValues().map(function (r) { return r[0]; }) : [];
  if (JSON.stringify(have) === JSON.stringify(want)) return;
  var out = want.slice(); while (out.length < have.length) out.push('');
  if (out.length) sh.getRange(1, 1, out.length, 1).setValues(out.map(function (x) { return [Core.noLeadSym(x)]; }));
}
function sponsorSheetRun_(o) {
  var S = Core.settingsMap(dbRead_(['Settings'])), book = sponsorSheetBook_(S); if (!book) throw new Error(SPS_GONE_);
  var read = { sponsors: sponsorSheetRead_(book, 'sponsors'), games: sponsorSheetRead_(book, 'games') }, recs = sponsorSheetRecs_(), say = {};
  var P = sponsorSheetApply_(read, recs, say), saved = P.saved, media = { copied: 0, added: 0, more: false };
  media = sponsorSheetMedia_(book, S, P, recs, say, o);
  if (media.looked) { P = sponsorSheetApply_(read, recs, say); saved += P.saved; }
  sponsorSheetLists_(book, P.M);
  var again = sponsorSheetWrite_(book, read, P, recs);
  return { saved: saved, wrote: P.write.sponsors.length + P.write.games.length, copied: media.copied, more: media.more, look: P.look, again: again };
}

/* ---------------------------------------------------------------- the linked media */
/** Look at the links that are new (o.full: every folder of this year's sponsors too), copy what is new, and give it to the sponsor. recs' m, mn and lx are updated.
 * rec.m: { <linked file>: [<our copy>, <its last change then>, 1 once it is on the profile, <school year>] }. */
function sponsorSheetMedia_(book, S, P, recs, say, o) {
  var out = { copied: 0, more: false, looked: 0 }, cx = null, p = PropertiesService.getScriptProperties();
  Object.keys(P.links).forEach(function (k) {
    var L = P.links[k], sp = P.M.sponsorByKey[k], rec = recs[k] || {}, mark = Core.hashText(JSON.stringify([L.list, P.M.year])); if (!sp || !sp.active) return;
    if (!L.list.length) { if (rec.mn || rec.lx) { delete rec.mn; delete rec.ls; delete rec.lx; recs[k] = rec; out.looked++; } return; }
    if (rec.lx === mark && !(o.full && (rec.ls || L.list.some(function (x) { return x.folder; })))) return;
    if (Date.now() - o.t0 > SPS_BUDGET_MS) { out.more = true; return; }
    recs[k] = rec; out.looked++; cx = cx || sponsorSheetCx_(book, S);
    var r = sponsorSheetLook_(cx, P.M, sp, L.list, rec, o, function () { p.setProperty(SPS_MED_ + k, JSON.stringify(rec.m)); });
    out.copied += r.copied; rec.mn = r.notes.join(' ').slice(0, 400); if (!rec.mn) delete rec.mn;
    if (r.more) { out.more = true; delete rec.lx; } else rec.lx = mark;
    if (r.shut) rec.ls = 1; else delete rec.ls;  // its sharing can change with no edit here: looked at again every hour
    if (r.added && r.playing) say[k] = (say[k] || []).concat((r.added === 1 ? 'A new file is' : r.added + ' new files are') + ' in the app, but not on the games already picked. Whoever runs the app puts it on those.');
  });
  return out;
}
function sponsorSheetCx_(book, S) {
  var f = DriveApp.getFileById(book.getId()), who = {}, me = importsMe_();
  f.getEditors().concat(f.getViewers()).forEach(function (u) { var e = String(u.getEmail()).toLowerCase(); if (e && e !== me) who[e] = 1; });
  var dom = function (e) { return String(e).split('@')[1] || ''; };
  return { S: S, inside: Object.keys(who).some(function (e) { return dom(e) === dom(me); }), alone: !Object.keys(who).length && eventFileAccess_(f) === 'private', year: String(S['Active School Year'] || ''), main: driveMainFolder_(S), who: who, me: me, cache: {}, md5: {} };
}
/** May this file or folder be used? This runs with your access, so a link counts only when it is open to anyone with the link, or to someone the sheet is
 * shared with. Whose file it is doesn't matter, and what can't be told is a no. Before the sheet is shared, only you can have pasted it. */
function sponsorSheetShut_(cx, f) {
  if (cx.alone) return false; var a = '', in_ = function (u) { return !!u && !!cx.who[String(u.getEmail()).toLowerCase()]; };
  try { a = String(f.getSharingAccess()); } catch (e) { a = ''; }
  if (/ANYONE/.test(a) || (/DOMAIN/.test(a) && cx.inside)) return false;
  try { if (in_(f.getOwner())) return false; } catch (e) { /* a shared drive's has none */ }
  try { return !f.getEditors().concat(f.getViewers()).some(in_); } catch (e) { return true; }
}
function sponsorSheetMd5_(cx, id) {
  if (cx.md5[id] !== undefined) return cx.md5[id];
  try { return cx.md5[id] = String(Drive.Files.get(id, { fields: 'md5Checksum', supportsAllDrives: true }).md5Checksum || ''); } catch (e) { return cx.md5[id] = ''; }
}
function sponsorSheetLook_(cx, M, sp, list, rec, o, keep) {
  var N = { shut: 0, app: 0, kind: 0, many: 0, changed: 0, failed: 0 }, files = [], seen = {}, out = { copied: 0, added: 0, more: false, playing: false, notes: [] }, m = rec.m = rec.m || {};
  var take = function (f, open) {  // open: in a folder that may be used
    try {
      if (/google-apps\.shortcut$/.test(String(f.getMimeType())) && f.getTargetId) { f = DriveApp.getFileById(f.getTargetId()); open = false; }
      var id = String(f.getId()); if (seen[id]) return; seen[id] = 1; if (importsTrashed_(f)) return;
      if (sponsorSheetAdOf_(M, sp, id)) return;  // the app's own copy, linked back
      var mime = String(f.getMimeType() || '');
      if (/google-apps\.folder$/.test(mime)) return;
      if (!m[id]) {
        if (eventFileRefuse_(f, cx.cache) || (cx.main && sponsorSheetInside_(f, cx.main))) { N.app++; return; }
        if (!open && sponsorSheetShut_(cx, f)) { N.shut++; return; }
        if (!Core.sponsorAdPlaysAs(mime)) { N.kind++; return; }
      }
      files.push({ id: id, f: f, mime: mime });
    } catch (e) { N.shut++; }
  };
  list.forEach(function (x) {
    try {
      if (!x.folder) { take(DriveApp.getFileById(x.id)); return; }
      var d = DriveApp.getFolderById(x.id); if (importsTrashed_(d)) { N.shut++; return; }
      if (cx.main && (eventFilesUnder_(d, cx.main) || eventFilesUnder_(cx.main, d))) { N.app++; return; }
      if (sponsorSheetShut_(cx, d)) { N.shut++; return; }
      var it = d.getFiles(), n = 0; while (it.hasNext()) { if (++n > Core.SPS_MAX.files) { N.many++; break; } take(it.next(), true); }
    } catch (e) { N.shut++; }
  });
  var place = null, news = [], used = {}, name = function (was) {  // no two of a sponsor's ads with one name: a playback system tells them apart by it
    var base = Core.sponsorAdName(sp, was), n = base, i = 2; while (used[Core.norm(n)]) n = base.slice(0, 95) + ' ' + i++; used[Core.norm(n)] = 1; return n;
  };
  Core.sponsorScreenAds(M, sp).forEach(function (a) { used[Core.norm(a.name)] = 1; });
  files.sort(function (a, b) { return String(a.f.getName()).localeCompare(String(b.f.getName())); }).forEach(function (x) {
    var was = String(x.f.getName() || ''), at = String(x.f.getLastUpdated().getTime()), had = m[x.id], nm = '', row;
    try {
      if (had) {
        if (had[1] !== at) N.changed++;
        if (had[2] && had[3] === cx.year) return;
        if (had[2] && !(M.db['Event Files'] || []).some(function (r) { return String(r['Drive ID']) === had[0] && String(r['Sponsor Key']) === sp.key; })) return;  // you took it off the sponsor: it stays off
        if (importsTrashed_(DriveApp.getFileById(had[0]))) return;
      } else {
        if (Object.keys(m).length >= SPS_KEEP_) { N.many++; return; }
        if (Date.now() - o.t0 > SPS_BUDGET_MS) { out.more = true; return; }
        var sum = sponsorSheetMd5_(cx, x.id), twin = sum && Core.sponsorScreenAds(M, sp).filter(function (a) { return a.driveId && sponsorSheetMd5_(cx, a.driveId) === sum; })[0];
        if (twin) { m[x.id] = [twin.driveId, at, 1, cx.year]; return; }  // the same file is there already
        if (!place) { place = sponsorPlace_(cx.S, M.sponsors, sp, cx.year); place = place.base && place.to ? mediaPath_(place.base, place.to) : eventFilesFolder_(cx.year, cx.S).folder; }
        var ext = (/\.[A-Za-z0-9]{2,5}$/.exec(was) || [''])[0], cp = x.f.makeCopy((nm = name(was)) + ext, place);
        had = m[x.id] = [String(cp.getId()), at, 0, cx.year];
        try { keep(); } catch (e) { delete m[x.id]; cp.setTrashed(true); throw e; }  // our copy, never the original
        out.copied++;  // kept at once, so a run cut short never copies it twice
      }
      var len = ''; if (/^video\//.test(x.mime)) { try { len = Core.lengthFromMs(driveVideoLengths_([x.id]).lengths[x.id]); } catch (e) { len = ''; } }
      row = { name: nm || name(was), driveId: had[0], link: String(DriveApp.getFileById(had[0]).getUrl() || ''), mime: x.mime, len: len };
      news.push({ had: had, row: row });
    } catch (e) { N.failed++; console.warn('Sponsor sheet media: ' + e.message); }
  });
  if (news.length) {
    var lock = dbLock_();
    try {
      var db = dbReadAll_(), key = sponsorSheetFileKey_(db);
      sponsorSheetSave_(db, [function (now) {
        var s = now.sponsorByKey[sp.key]; if (!s) return []; var add = [], ads = Core.sponsorAdIndex(now)[sp.key] || [];
        out.playing = Core.sponsorScreenAds(now, s).some(function (a) { return a.events.some(function (e) { return e.date >= now.now.slice(0, 10); }); });
        news.forEach(function (x) { if (!ads.some(function (a) { return a.driveId === x.had[0]; })) { add = add.concat(Core.sponsorAdNewRows(now, s, x.row, key, now.now)); out.added++; } });
        return add.map(function (r) { return { table: 'Event Files', key: String(r['File Key']), before: null, after: r }; });
      }]);
    } finally { lock.releaseLock(); }
    news.forEach(function (x) { x.had[2] = 1; x.had[3] = cx.year; }); keep();
  }
  var say = function (n, one, many) { if (n) out.notes.push(n === 1 ? one : n + ' ' + many); };
  if (N.shut) out.notes.push('The app can’t use that link, or part of it. In Drive, set it to Anyone with the link. The app looks again within an hour.'); out.shut = N.shut > 0;
  say(N.app, 'That link is to the app’s own files. Link their file or folder instead.', 'linked files are the app’s own, so they were left alone.');
  say(N.kind, 'One linked file isn’t a picture, video or PDF, so it wasn’t copied.', 'linked files aren’t pictures, videos or PDFs, so they weren’t copied.');
  if (N.many) out.notes.push('Too many files. The app copies up to ' + Core.SPS_MAX.files + ' from a folder.');
  say(N.changed, 'One linked file changed after it was copied. To use the new version, add it as a new file.', 'linked files changed after they were copied. To use the new versions, add them as new files.');
  if (N.failed) { out.more = true; out.notes.push('Google couldn’t copy ' + Core.plural(N.failed, 'file') + '. The app tries again within an hour.'); }
  else if (out.more) out.notes.push('Still copying. The rest comes within an hour.');
  return out;
}
function sponsorSheetAdOf_(M, sp, id) { return (M.db['Event Files'] || []).some(function (r) { return String(r['Drive ID']) === id && String(r['Sponsor Key']) === sp.key; }); }
function sponsorSheetInside_(f, main) { var ps = f.getParents(); while (ps.hasNext()) if (eventFilesUnder_(ps.next(), main)) return true; return false; }

/* ---------------------------------------------------------------- when it runs */
/** One run at a time; whoever comes meanwhile leaves word, and the run goes round again. o: { full, wait } → the status, { busy } or null (off). */
function sponsorSheetSync_(o) {
  o = o || {}; if (!Core.sponsorSheetOptions(Core.settingsMap(dbRead_(['Settings']))).on) return null;
  var p = PropertiesService.getScriptProperties(), t0 = Date.now(), sum = { saved: 0, wrote: 0, copied: 0 }, r = null, last = null;
  p.setProperty('PR_SPS_AGAIN', String(t0));
  for (var turn = 0; turn < 6 && p.getProperty('PR_SPS_AGAIN') && Date.now() - t0 < SPS_BUDGET_MS; turn++) {
    if (!shiftCalBegin_('PR_SPS_BUSY')) return last || { busy: true, ok: true, message: 'An update is already running. It picks up this change too.' };
    try {
      if (o.wait) Utilities.sleep(SPS_SETTLE_MS);  // someone is typing: the next cells come along
      p.deleteProperty('PR_SPS_AGAIN');
      r = sponsorSheetRun_({ full: !!o.full && !turn, t0: t0 });
      if (r.again) p.setProperty('PR_SPS_AGAIN', String(Date.now()));
      sum.saved += r.saved; sum.wrote += r.wrote; sum.copied += r.copied;
      last = { at: dbNow_(), ok: true, look: r.look.slice(0, 12).map(function (x) { return x.slice(0, 300); }), lookN: r.look.length, saved: sum.saved, copied: sum.copied,
        message: 'The sheet and the app match.' + (sum.copied ? ' Copied ' + Core.plural(sum.copied, 'file') + '.' : '') + (r.more ? ' More files are still to copy.' : '') };
      sponsorSheetLast_(last);
    } catch (e) {
      last = { at: dbNow_(), ok: false, message: Core.noAddresses(String(e && e.message || e)) }; sponsorSheetLast_(last);
      shiftCalEnd_('PR_SPS_BUSY'); if (o.quiet) return last; throw new Error(last.message);
    }
    shiftCalEnd_('PR_SPS_BUSY');
  }
  return last;
}
function sponsorSheetLast_(v) { while (JSON.stringify(v).length > 8000 && v.look && v.look.length) v.look.pop(); weeklySetProp_('PR_SPS_LAST', v); }
/** TIMED_JOBS.sponsorsheet: the edit trigger (an event with a range) or the hourly one. */
function sponsorSheetTimed_(e) {
  var edit = !!(e && e.range); ensureTabs_();
  if (!Core.sponsorSheetOptions(Core.settingsMap(dbRead_(['Settings']))).on) { sponsorSheetTriggers_(''); return; }
  sponsorSheetSync_({ full: !edit, wait: edit, quiet: true });
}
/** Its two triggers, for this sheet ('' = none). → true when they are there. */
function sponsorSheetTriggers_(id) {
  var have = jobTriggers_('sponsorsheet'); if (id ? have.length === 2 && weeklyProp_('PR_SPS_SCHED') === id : !have.length) return !!id;
  var jobs = weeklyProp_('PR_TIMED_JOBS') || {};
  have.forEach(function (t) { delete jobs[String(t.getUniqueId())]; ScriptApp.deleteTrigger(t); });
  weeklySetProp_('PR_SPS_SCHED', null); weeklySetProp_('PR_TIMED_JOBS', jobs); if (!id) return false;
  [ScriptApp.newTrigger('timedRun_').forSpreadsheet(id).onEdit(), ScriptApp.newTrigger('timedRun_').timeBased().everyHours(1)].forEach(function (b) { jobs[String(b.create().getUniqueId())] = 'sponsorsheet'; weeklySetProp_('PR_TIMED_JOBS', jobs); });
  weeklySetProp_('PR_SPS_SCHED', id); return true;
}
/** Before Repair adds a column back: it starts blank, and a blank must not read as cleared by the organizer. */
function sponsorSheetForget_(book) {
  var sh = book.getSheetByName(Core.SPS_TABS.sponsors), w = sh ? sh.getLastColumn() : 0, head = w ? sh.getRange(1, 1, 1, w).getDisplayValues()[0].map(Core.norm) : [];
  var lost = Core.SPS_COLS.sponsors.filter(function (c) { return head.indexOf(Core.norm(c[1])) < 0; }), recs = sponsorSheetRecs_(); if (!lost.length) return;
  Object.keys(recs).forEach(function (k) { if (!recs[k].f) return; lost.forEach(function (c) { delete recs[k].f[c[0]]; }); if (!Object.keys(recs[k].f).length) delete recs[k].f; sponsorSheetPut_(k, recs[k]); });
}
function sponsorSheetSet_(set) {
  var lock = dbLock_(); try { var db = dbRead_(['Settings']); Object.keys(set).forEach(function (k) { dbSetting_(db, k, set[k]); }); dbBumpRevision_(db); dbWrite_(db, ['Settings']); } finally { lock.releaseLock(); }
}
function sponsorSheetState_() {
  var S = Core.settingsMap(dbRead_(['Settings'])), o = Core.sponsorSheetOptions(S), book = o.id ? sponsorSheetBook_(S) : null, out = { made: !!book, gone: !!o.id && !book, on: o.on && !!book, url: book ? book.getUrl() : '', last: weeklyProp_('PR_SPS_LAST'), settings: {}, error: '' };
  if (out.on) { try { sponsorSheetTriggers_(o.id); } catch (e) { out.error = 'Google couldn’t set up the automatic updates: ' + Core.noAddresses(String(e.message || e)); } }
  Object.keys(Core.SPS_KEYS).forEach(function (k) { out.settings[Core.SPS_KEYS[k]] = String(S[Core.SPS_KEYS[k]] || ''); });
  return out;
}
/** p.do: 'state', 'make' (or repair), 'on', 'off', 'sync' (Update now), 'saved' (after a save in the app: never fails the page). p.rev: the page's
 * Data Revision; when the Sheet has moved on, the answer carries the page's data again, as Sync answers now does. */
function apiSponsorSheet(p) {
  ownerOnly_(); var out = sponsorSheetDo_(p || {}), rev = Number(Core.settingsMap(dbRead_(['Settings']))['Data Revision']) || 1;
  return p && p.rev && Number(p.rev) !== rev ? Object.assign(viewFor_(dbReadAll_(), p.year), out) : out;
}
function sponsorSheetDo_(p) {
  var kind = p['do'], S = Core.settingsMap(dbRead_(['Settings'])), o = Core.sponsorSheetOptions(S), set = {}, r = null;
  if (kind === 'saved') { r = sponsorSheetSync_({ quiet: true }); return { sheet: null, last: r && !r.busy ? r : null }; }
  if (kind === 'make') {
    if (!shiftCalBegin_('PR_SPS_BUSY')) throw new Error('An update is running. Try again in a few minutes.');
    try {
      var book = sponsorSheetBook_(S), fresh = !book;
      if (fresh) {
        book = SpreadsheetApp.create('PiRaiders Sponsors');
        try {
          drivePlace_(book.getId(), '', S, { kind: 'sponsors' });
          var f = DriveApp.getFileById(book.getId()); if (f.setShareableByEditors) f.setShareableByEditors(false);
          sponsorSheetSetup_(book); sponsorSheetLists_(book, sponsorSheetModel_(dbReadAll_()));
          var props = PropertiesService.getScriptProperties(), recs = sponsorSheetRecs_();  // a new sheet agrees on nothing yet, but what was copied stays copied
          Object.keys(recs).forEach(function (k) { props.deleteProperty(SPS_REC_ + k); });
          set[Core.SPS_KEYS.id] = book.getId(); set[Core.SPS_KEYS.on] = 'TRUE'; sponsorSheetSet_(set);
        } catch (e) { try { DriveApp.getFileById(book.getId()).setTrashed(true); } catch (e2) { console.warn('New sponsor sheet not trashed: ' + e2.message); } throw e; }
      } else { sponsorSheetForget_(book); sponsorSheetSetup_(book); if (!o.on) { set[Core.SPS_KEYS.on] = 'TRUE'; sponsorSheetSet_(set); } }
    } finally { shiftCalEnd_('PR_SPS_BUSY'); }
    r = sponsorSheetSync_({ full: true });
  } else if (kind === 'on' || kind === 'off') {
    if (kind === 'on' && !sponsorSheetBook_(S)) throw new Error(SPS_GONE_);
    set[Core.SPS_KEYS.on] = kind === 'on' ? 'TRUE' : 'FALSE'; sponsorSheetSet_(set);
    if (kind === 'off') sponsorSheetTriggers_(''); else r = sponsorSheetSync_({ full: true });
  } else if (kind === 'sync') { if (!o.on) throw new Error('Turn the shared sheet on first.'); r = sponsorSheetSync_({ full: true }); }
  else if (kind !== 'state') throw new Error('Unknown request for the sponsor sheet.');
  return { sheet: sponsorSheetState_(), message: r ? r.message : '' };
}
