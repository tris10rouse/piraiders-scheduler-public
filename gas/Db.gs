/* 2.99.0 (R-130 part 2): the layout upgrade writes Task Templates once, so Show From shows up. */
/* 2.81.0: the Rolls Over dropdown is refreshed for Same date / Date to be set / No (1996). */
/* 2.75.0 (R-95, 1983): the layout upgrade refreshes Events › Rolls Over (Same date). 2.71.0 (bug-check 1938): the layout upgrade refreshes Item Log's Kind dropdown (Photo) and writes Item Log and Repairs so their new columns show at once. */
/**
 * 2.61.1: bug-check round fixes (see CHANGELOG).
 * PiRaiders Db 2.67.0 (from a layout before 2.67.0 the upgrade adds the Boards and Board Buttons tabs, writes Events once so Board and Board Loaded show, and adds the Board only type) 2.51.0 (from a layout before 2.51.0 the upgrade adds the Inventory, Item Log and Repairs tabs and refreshes their dropdowns) 2.46.0 (from a layout before 2.46.0 the upgrade writes Contacts once, so its Sponsor column shows at once, and refreshes the Sponsors tab's dropdowns) 2.43.0 (from a layout before 2.43.0 the upgrade writes Events once, so Big Game and Trains Positions show at once) 2.42.0 (from a layout before 2.42.0 the upgrade writes Events once, so Big Game shows at once) 2.40.0 (from an older layout the upgrade writes Events once, so Rolls Over shows at once) 2.39.0 (the upgrade writes Event Files so its new columns show at once, and refreshes its dropdowns) 2.27.1 (a tab renamed in schema.json keeps its rows; 2.27.0: the upgrade refreshes Imports › Kind: Skyward; 2.25.1: dbLockAfterSend_) — the Sheet as a database. (2.12.0: the layout update tells Core.upgradeDb which layout it comes from.)
 * Every table is one tab: header row 1, one record per row, no formulas.
 * Values cross the wire as plain strings/numbers/booleans (see Core.gs), never Date objects,
 * because google.script.run rejects Dates. Dates and times are stored in the Sheet as serial
 * numbers with date formats, which are time-zone-free wall-clock values: no 7:59:59.712 drift.
 */

var DB_FORMATS = { date: 'yyyy-mm-dd', datetime: 'yyyy-mm-dd h:mm am/pm', time: 'h:mm am/pm', text: '@', json: '@', int: '0', number: 'General', bool: 'General', enum: '@' };
var DB_CELL_MAX = 50000;  // Google Sheets refuses cells over 50,000 characters (2.61.1: was 49,000, which refused a cell the Sheet already held)
var SERIAL_EPOCH = Date.UTC(1899, 11, 30);

function dbSchema_(name) {
  var t = SCHEMA.tables.filter(function (x) { return x.name === name; })[0];
  if (!t) throw new Error('Unknown table: ' + name);
  return t;
}
function dbSs_() { return SpreadsheetApp.getActiveSpreadsheet(); }
/** One lock for the web app, the menus and the hourly trigger. (A document lock is null inside a
 * web app, so the script lock is the one every entry point can share.) */
/** 2.25.1 bug-check: after mail or invites already went out, wait longer for the lock (null if it never frees), so the record isn't lost and nothing is sent twice. */
function dbLockAfterSend_(tries, waitMs) {
  for (var i = 0; i < (tries || 3); i++) { try { return dbLock_(waitMs || 60000); } catch (e) { /* try again */ } }
  return null;
}
function dbLock_(waitMs) {
  var lock = LockService.getScriptLock();
  if (!lock.tryLock(waitMs || 20000)) throw new Error('Another save or sync is running. Try again in a few seconds.');
  return lock;
}

/* ---------- serial <-> wire conversions (pure arithmetic, no time zones) */
function dbToSerial_(type, v) {
  v = String(v || '').trim();
  if (!v) return '';
  var m;
  if (type === 'time') {
    m = /^(\d{1,2}):(\d{2})(?::(\d{2}))?$/.exec(v);
    if (!m) return v;
    return (Number(m[1]) * 3600 + Number(m[2]) * 60 + Number(m[3] || 0)) / 86400;
  }
  m = /^(\d{4})-(\d{2})-(\d{2})(?:[T ](\d{2}):(\d{2})(?::(\d{2}))?)?$/.exec(v);
  if (!m) return v;
  var days = (Date.UTC(+m[1], +m[2] - 1, +m[3]) - SERIAL_EPOCH) / 86400000;
  return days + ((Number(m[4] || 0) * 3600 + Number(m[5] || 0) * 60 + Number(m[6] || 0)) / 86400);
}
function dbFromSerial_(type, n) {
  var totalSec = Math.round(n * 86400);
  if (type === 'time') {
    var t = ((totalSec % 86400) + 86400) % 86400, mins = Math.round(t / 60);
    return Core.pad(Math.floor(mins / 60) % 24) + ':' + Core.pad(mins % 60);
  }
  var d = new Date(SERIAL_EPOCH + totalSec * 1000);
  var date = d.getUTCFullYear() + '-' + Core.pad(d.getUTCMonth() + 1) + '-' + Core.pad(d.getUTCDate());
  if (type === 'date') return date;
  var secs = d.getUTCSeconds();
  return date + 'T' + Core.pad(d.getUTCHours()) + ':' + Core.pad(d.getUTCMinutes()) + (secs ? ':' + Core.pad(secs) : ':00');
}
/** One cell from the Sheet to the wire format. */
function dbIn_(type, v, tz) {
  if (v === null || v === undefined || v === '') return type === 'bool' ? false : '';
  if (v instanceof Date) {
    // Only reached on the SpreadsheetApp fallback path.
    if (type === 'time') return Utilities.formatDate(v, tz, 'HH:mm');
    if (type === 'date') return Utilities.formatDate(v, tz, 'yyyy-MM-dd');
    return Utilities.formatDate(v, tz, "yyyy-MM-dd'T'HH:mm:ss");
  }
  switch (type) {
    case 'bool': return v === true || /^(true|yes|y|x|1|✓|✔)$/i.test(String(v).trim());  // 2.61.1: a typed "yes" stays ticked
    case 'int': case 'number': { var n = Number(v); return isFinite(n) ? (type === 'int' ? Math.round(n) : n) : String(v); }
    case 'date': case 'datetime': case 'time':
      if (typeof v === 'number') return dbFromSerial_(type, v);
      return dbParseText_(type, String(v));
    case 'json': try { return JSON.parse(v); } catch (e) { return String(v); }
    default: return String(v);
  }
}
/** Accept hand-typed text such as "7:00 PM" or "10/9/2026" in date/time columns. */
function dbParseText_(type, s) {
  s = s.trim();
  var m = /^(\d{1,2}):(\d{2})(?::\d{2})?\s*([AaPp][Mm])?$/.exec(s);
  if (type === 'time' && m) { var h = +m[1] % 12; if (m[3] && /p/i.test(m[3])) h += 12; else if (!m[3]) h = +m[1]; return Core.pad(h) + ':' + m[2]; }
  m = /^(\d{1,2})\/(\d{1,2})\/(\d{4})(?:\s+(\d{1,2}):(\d{2})\s*([AaPp][Mm])?)?$/.exec(s);
  if (m) {
    var date = m[3] + '-' + Core.pad(m[1]) + '-' + Core.pad(m[2]);
    if (type === 'date' || !m[4]) return type === 'date' ? date : date + 'T00:00:00';
    var hh = +m[4] % 12; if (m[6] && /p/i.test(m[6])) hh += 12; else if (!m[6]) hh = +m[4];
    return date + 'T' + Core.pad(hh) + ':' + m[5] + ':00';
  }
  return s;
}
/** One wire value to what we write into the cell. */
function dbOut_(type, v) {
  if (v === null || v === undefined || v === '') return type === 'bool' ? false : '';
  switch (type) {
    case 'bool': return v === true || String(v).toUpperCase() === 'TRUE';
    case 'int': case 'number': { var n = Number(v); return isFinite(n) ? n : String(v); }
    case 'date': case 'datetime': case 'time': return dbToSerial_(type, v);
    case 'json': { var j = typeof v === 'string' ? v : JSON.stringify(v); if (j.length > DB_CELL_MAX) throw new Error('A value is too large for one Sheet cell (' + j.length + ' characters; the limit is 50,000). Nothing was saved.'); return j; }
    default: { var s = String(v); if (s.length + (/^[=+\-@']/.test(s) ? 1 : 0) > DB_CELL_MAX) throw new Error('A text value is too large for one Sheet cell (' + s.length + ' characters; the limit is 50,000). Nothing was saved.'); return s; }
  }
}

/* ---------- reading */
/** Read tables into {name: [rows]} in the wire format. Uses one Sheets API call when available.
 * The Change Log is append-only and large, so it is never part of a normal read (see dbReadLogTail_). */
function dbRead_(names) {
  if (typeof ownerOnly_ === 'function') ownerOnly_();  // 2.19.1 (QA): every read checks who is asking, so no door into the Sheet skips it (the starter's api() calls app functions directly)
  var ss = dbSs_(), tz = ss.getSpreadsheetTimeZone(), out = {};
  var tables = names.map(dbSchema_);
  var grids = null;
  try {
    if (typeof Sheets !== 'undefined') {
      var res = Sheets.Spreadsheets.Values.batchGet(ss.getId(), { ranges: tables.map(function (t) { return dbQuote_(t.name); }),
        valueRenderOption: 'UNFORMATTED_VALUE', dateTimeRenderOption: 'SERIAL_NUMBER' });
      grids = (res.valueRanges || []).map(function (r) { return r.values || []; });
    }
  } catch (e) { grids = null; }  // Advanced service off or a tab missing: fall back below.
  tables.forEach(function (t, i) {
    var values;
    if (grids) values = grids[i];
    else {
      var sh = ss.getSheetByName(t.name);
      if (!sh) {
        var have = {}; ss.getSheets().forEach(function (x) { have[x.getName()] = x; });
        var gone = dbMissingCore_(have);
        throw new Error(gone.length ? dbMissingCoreText_(gone) : 'Missing tab "' + t.name + '". Open the scheduler once (it adds missing tabs), or for an old v1 workbook run PiRaiders › Migrate from v1.');
      }
      values = sh.getDataRange().getValues();
    }
    out[t.name] = dbRows_(t, values, tz);
  });
  return out;
}
function dbQuote_(name) { return "'" + String(name).replace(/'/g, "''") + "'"; }
/** Header problems stop the read instead of silently reading an empty table (which the next save would write back). */
/* 2.61.1 (bug-check: the hand-edited Sheet): a column every layout has had, missing from row 1, stops the read with a plain message,
 * instead of reading blanks (a renamed Settings › Value read as "every setting off" and the weekly email's schedule was deleted). */
var DB_HEAD_NEEDED = { Settings: ['Value'], Events: ['School Year', 'Event Date', 'Event Type'], Shifts: ['Event Key'], Assignments: ['Shift Key', 'Student Key'],
  Students: ['First Name', 'Last Name', 'Status'], 'Event Types': ['Staffing Mode'], 'School Years': ['Status'], Availability: ['Answer'] };
function dbHeadFold_(h) { return String(h).toLowerCase().replace(/[^a-z0-9]/g, ''); }
function dbCheckHead_(t, head) {
  var missing = t.columns.filter(function (c) { return dbHeadIndex_(head, c) < 0; }).map(function (c) { return c.name; });
  if (missing.length === t.columns.length) throw new Error('Tab "' + t.name + '" has no recognised headers. Row 1 must hold the column names.');
  var keys = t.key.filter(function (k) { return head.indexOf(k) < 0; });
  if (keys.length) throw new Error('Tab "' + t.name + '" is missing its key column ' + keys.join(', ') + ' in row 1. Put the header back (check for a renamed or deleted column) and reload.');
  var known = {}; t.columns.forEach(function (c) { known[c.name] = 1; (c.was || []).forEach(function (w) { known[w] = 1; }); });
  var odd = head.filter(function (h) { return h && !known[h]; });
  // a header the app knows written another way ("event start", "Event  Start ") is a renamed column too
  var renamed = missing.filter(function (m) { return odd.some(function (h) { return dbHeadFold_(h) === dbHeadFold_(m); }); });
  var needed = (DB_HEAD_NEEDED[t.name] || []).filter(function (m) { return missing.indexOf(m) >= 0; }).concat(renamed.filter(function (m) { return (DB_HEAD_NEEDED[t.name] || []).indexOf(m) < 0; }));
  if (needed.length) throw new Error('Tab "' + t.name + '" has no column ' + needed.map(function (m) { return '"' + m + '"'; }).join(', ') + ' in row 1' +
    (odd.length ? ' (row 1 has ' + odd.slice(0, 3).map(function (h) { return '"' + h + '"'; }).join(', ') + ', which the app doesn\'t know)' : '') + '. If you renamed or deleted it, put it back exactly as written (File › Version history can restore it), then reload. Nothing was changed.');
}
/** Where a column sits in row 1: its name, or a name it had before (schema "was"), e.g. Ready Hours → Intermediate Hours. */
function dbHeadIndex_(head, c) {
  var i = head.indexOf(c.name);
  for (var j = 0; i < 0 && c.was && j < c.was.length; j++) i = head.indexOf(c.was[j]);
  return i;
}
function dbRows_(t, values, tz) {
  // Bug-check: an empty tab read without the Sheets API comes back as one blank cell; it's empty, not a broken header.
  if (!values.length || values.every(function (row) { return (row || []).every(function (v) { return v === '' || v === null; }); })) return [];
  var head = values[0].map(function (h) { return String(h).trim(); });
  dbCheckHead_(t, head);
  var idx = t.columns.map(function (c) { return dbHeadIndex_(head, c); });
  var rows = [];
  for (var r = 1; r < values.length; r++) {
    var raw = values[r];
    if (!raw || raw.every(function (v) { return v === '' || v === null || v === false; })) continue;
    var row = {};
    t.columns.forEach(function (c, i) {
      var j = idx[i];
      // Both the new and the old header present (a column added before the rename): a blank new cell reads the old one.
      if (j >= 0 && c.was && (raw[j] === '' || raw[j] === null || raw[j] === undefined)) c.was.forEach(function (w) { var o = head.indexOf(w); if (o >= 0 && o !== j && raw[o] !== '' && raw[o] !== null && raw[o] !== undefined) j = o; });
      row[c.name] = j < 0 ? (c.type === 'bool' ? false : '') : dbIn_(c.type, raw[j], tz);
    });
    if (t.key.length && !Core.rowKey(t.name, row).replace(/\|/g, '')) continue;  // ignore keyless scraps
    rows.push(row);
  }
  return rows;
}
function dbAllNames_() { return SCHEMA.tables.map(function (t) { return t.name; }).filter(function (n) { return n !== 'Change Log' && n !== 'AI Log' && n !== 'Engine Reports'; }); }  // 2.60.0: the AI Log is read only by Settings › General › AI; R-176 part 2: the Engine Reports only by the event feed (gas/Feed.gs)
function dbReadAll_() { return dbRead_(dbAllNames_()); }
/** The newest rows of the Change Log (it only grows, so the page gets a recent window). */
function dbReadLogTail_(n) {
  var t = dbSchema_('Change Log'), ss = dbSs_(), sh = ss.getSheetByName(t.name);
  if (!sh) return [];
  SpreadsheetApp.flush();
  var last = sh.getLastRow();
  if (last < 2) return [];
  var from = Math.max(2, last - (n || 1500) + 1), head = null, body = null;
  try {
    if (typeof Sheets !== 'undefined') {  // the header and the rows in one call
      var res = Sheets.Spreadsheets.Values.batchGet(ss.getId(), { ranges: [dbQuote_(t.name) + '!1:1', dbQuote_(t.name) + '!' + from + ':' + last],
        valueRenderOption: 'UNFORMATTED_VALUE', dateTimeRenderOption: 'SERIAL_NUMBER' }).valueRanges;
      head = (res[0].values || [])[0] || []; body = res[1].values || [];
    }
  } catch (e) { body = null; }
  if (!body) {
    var width = Math.max(1, sh.getLastColumn());
    head = sh.getRange(1, 1, 1, width).getValues()[0]; body = sh.getRange(from, 1, last - from + 1, width).getValues();
  }
  var rows = dbRows_(t, [head].concat(body), ss.getSpreadsheetTimeZone());
  rows.whole = from === 2;  // nothing older is on the Sheet
  return rows;
}
/** The rows of the Change Log a page shows: the newest `keep` of this year (and of no year), looked for in the newest 1,500.
 * They are nearly always in the newest 500, so the longer read happens only when they aren't. */
function dbReadLogYear_(year, keep) {
  var mine = function (rows) { return rows.filter(function (r) { return !r['School Year'] || r['School Year'] === year; }); };
  var rows = dbReadLogTail_(500);
  return !rows.whole && mine(rows).length < keep ? dbReadLogTail_(1500) : rows;
}
function dbCol_(n) { var s = ''; while (n > 0) { n--; s = String.fromCharCode(65 + n % 26) + s; n = Math.floor(n / 26); } return s; }

/* ---------- writing */
/** Write tables back to their tabs, one record per row, without disturbing anything else:
 *  - existing records are updated where they sit (your sort order, your extra columns and their
 *    formulas and formats are never touched); removed records have their row deleted; new records
 *    go after the last record;
 *  - only the app's own columns are written, and with the Sheets API they go in RAW, so text such
 *    as "=x", "+1" or "10/9" is stored exactly as typed instead of turning into a formula or date;
 *  - a row the Sheet already holds exactly as it would be written is left alone, so a save sends only what changed;
 *  - every value is converted before anything is written, so a bad value (for example a cell over
 *    the 50,000-character limit) stops the save before any tab changes. */
function dbWrite_(db, names) {
  var ss = dbSs_(), api = typeof Sheets !== 'undefined';
  var now = api ? dbCells_(ss, names) : {};
  var plans = names.map(function (name) { return dbPlan_(ss, name, db[name] || [], now[name]); });
  var data = [];
  plans.forEach(function (p) { dbApplyLayout_(p); });
  plans.forEach(function (p) { data = data.concat(dbRanges_(p)); });
  if (!data.length) return;
  if (api) {
    try {
      SpreadsheetApp.flush();  // row deletions/insertions and formats must land before the API write
      Sheets.Spreadsheets.Values.batchUpdate({ valueInputOption: 'RAW', data: data.map(function (d) { return { range: d.a1, values: d.values }; }) }, ss.getId());
      return;
    } catch (e) { console.warn('Sheets API write failed, using SpreadsheetApp: ' + (e && e.message)); }  // rows are already laid out; finish the write below
  }
  // Without the Sheets API: SpreadsheetApp, with a leading apostrophe so formula-like text stays text.
  data.forEach(function (d) {
    d.sheet.getRange(d.row, d.col, d.values.length, d.values[0].length).setValues(d.values.map(function (r) {
      return r.map(function (v, j) { return typeof v === 'string' && /^[=+\-@']/.test(v) && /^(text|enum|json)$/.test(d.types[j]) ? "'" + v : v; });
    }));
  });
}
/** What these tabs hold now, header first, in one call. {} when the Sheets service can't say (a tab missing, say): dbPlan_ then reads each. */
function dbCells_(ss, names) {
  var out = {};
  try {
    SpreadsheetApp.flush();
    var res = Sheets.Spreadsheets.Values.batchGet(ss.getId(), { ranges: names.map(dbQuote_), valueRenderOption: 'UNFORMATTED_VALUE', dateTimeRenderOption: 'SERIAL_NUMBER' }).valueRanges;
    names.forEach(function (n, i) {
      var v = res[i].values || [], w = v.reduce(function (m, r) { return Math.max(m, r.length); }, 1);
      if (!v.length) v = [[]];
      out[n] = v.map(function (r) { r = r.slice(); while (r.length < w) r.push(''); return r; });  // the service leaves out blank cells at the end of a row
    });
  } catch (e) { return {}; }
  return out;
}
function dbPlan_(ss, name, rows, cells) {
  var t = dbSchema_(name), sh = ss.getSheetByName(name) || dbCreateTab_(t);
  if (!cells) cells = sh.getRange(1, 1, Math.max(1, sh.getLastRow()), Math.max(1, sh.getLastColumn())).getValues();
  var head = cells[0].map(function (h) { return String(h).trim(); });
  while (head.length > 1 && !head[head.length - 1]) head.pop();
  if (head.length === 1 && !head[0]) head = [];  // an empty tab (say, created but never given its header): start at column A
  if (cells.length > 1) dbCheckHead_(t, head);
  var added = [];
  t.columns.forEach(function (c) {
    if (head.indexOf(c.name) >= 0) return;
    var old = dbHeadIndex_(head, c);
    if (old >= 0) { head[old] = c.name; added.push(old + 1); }  // a renamed column: rewrite its header in place, data stays
    else { head.push(c.name); added.push(head.length); }
  });
  var colOf = {}; t.columns.forEach(function (c) { colOf[c.name] = head.indexOf(c.name) + 1; });
  var old = cells.slice(1);
  var keyCols = t.key.map(function (k) { return colOf[k] - 1; });
  // 2.11.0: a date in a key (To-do Log › Due Date, Room Holds › Date) is a serial number or a Date in the cells; read it the way the page
  // writes it, or every save would delete and re-append those rows.
  var keyTypes = t.key.map(function (k) { var c = t.columns.filter(function (x) { return x.name === k; })[0]; return c && /^(date|datetime|time)$/.test(c.type) ? c.type : ''; }), keyTz = ss.getSpreadsheetTimeZone();
  var schemaCols = t.columns.map(function (c) { return colOf[c.name] - 1; });
  // Which sheet rows hold which record (duplicated keys are matched in order, never merged).
  var queue = {};
  rows.forEach(function (r) { var k = Core.rowKey(name, r); (queue[k] = queue[k] || []).push(r); });
  var place = [], del = [], lastData = 1;
  old.forEach(function (r, i) {
    var k = keyCols.map(function (j, n) { var v = r[j]; if (keyTypes[n] && v !== '' && v !== null && v !== undefined) v = dbIn_(keyTypes[n], v, keyTz); return String(v === undefined || v === null ? '' : v).trim(); }).join('|');
    var hasData = schemaCols.some(function (j) { var v = r[j]; return v !== '' && v !== null && v !== false && v !== undefined; });
    if (!k.replace(/\|/g, '')) { if (hasData) lastData = i + 2; return; }  // keyless scrap rows are left alone
    var q = queue[k];
    if (q && q.length) { place.push({ row: i + 2, rec: q.shift(), cells: r }); lastData = i + 2; }
    else del.push(i + 2);
  });
  var append = rows.filter(function (r) { var q = queue[Core.rowKey(name, r)]; if (q && q.length && q[0] === r) { q.shift(); return true; } return false; });
  var conv = function (rec) {
    return t.columns.map(function (c) {
      var v = rec[c.name];
      if (c.client === false && v === undefined) v = '';
      if (name === 'Change Log' && c.type === 'json' && v && typeof v === 'object') { var j = JSON.stringify(v); if (j.length > 45000) v = j.slice(0, 45000) + '…(truncated)'; }
      try { return dbOut_(c.type, v); }
      catch (e) { throw new Error(e.message.replace(/ Nothing was saved\.$/, '') + ' It is ' + name + ' › ' + c.name + (t.key.length ? ' of ' + Core.rowKey(name, rec) : '') + '. Shorten it, then save again. Nothing was saved.'); }  // 2.61.1: say where
    });
  };
  place.forEach(function (p) {
    p.values = conv(p.rec);
    p.same = p.values.every(function (v, k) { return v === p.cells[schemaCols[k]]; });  // strict: a cell held any other way (a number typed as text, a Date) is still rewritten
  });
  var appendVals = append.map(conv);
  return { t: t, sh: sh, head: head, added: added, colOf: colOf, place: place, del: del, lastData: lastData, appendVals: appendVals };
}
/** Structural changes: header cells, column growth, deleted rows, room for new rows, formats for new rows. */
function dbApplyLayout_(p) {
  var sh = p.sh;
  if (p.head.length > sh.getMaxColumns()) sh.insertColumnsAfter(sh.getMaxColumns(), p.head.length - sh.getMaxColumns());
  p.added.forEach(function (col) {
    sh.getRange(1, col).setValue(p.head[col - 1]).setFontWeight('bold');
    // 2.9.3: a column a new version adds gets its format, checkboxes or dropdown on every row, as on a new tab
    // (rows already on the Sheet used to show dates as plain numbers).
    var c = p.t.columns.filter(function (x) { return x.name === p.head[col - 1]; })[0]; if (!c) return;
    var rng = sh.getRange(2, col, Math.max(1, sh.getMaxRows() - 1), 1);
    if (c.type === 'bool') rng.insertCheckboxes();
    else if (c.options) rng.setDataValidation(SpreadsheetApp.newDataValidation().requireValueInList(c.options.filter(String), true).setAllowInvalid(true).build());
    rng.setNumberFormat(DB_FORMATS[c.type] || '@');
  });
  var d = p.del.slice().sort(function (a, b) { return b - a; });
  if (d.length && sh.getMaxRows() - d.length < 2) sh.insertRowsAfter(sh.getMaxRows(), 2);
  for (var i = 0; i < d.length;) {
    var end = d[i], start = end; i++;
    while (i < d.length && d[i] === start - 1) { start = d[i]; i++; }
    sh.deleteRows(start, end - start + 1);
  }
  var shift = function (row) { var n = 0; p.del.forEach(function (x) { if (x < row) n++; }); return row - n; };
  p.place.forEach(function (x) { x.row = shift(x.row); });
  p.appendAt = shift(p.lastData) + 1;
  var need = p.appendAt + p.appendVals.length - 1;
  if (need > sh.getMaxRows()) sh.insertRowsAfter(sh.getMaxRows(), need - sh.getMaxRows());
  if (p.appendVals.length) {
    // New rows get the column formats; existing rows keep whatever formats they already have.
    dbRuns_(p).forEach(function (run) {
      sh.getRange(p.appendAt, run.col, p.appendVals.length, run.idx.length).setNumberFormats(p.appendVals.map(function () {
        return run.idx.map(function (k) { return DB_FORMATS[p.t.columns[k].type] || '@'; });
      }));
    });
  }
}
/** Contiguous runs of the app's columns in sheet order: [{col, idx:[schema column indexes]}]. */
function dbRuns_(p) {
  var cols = p.t.columns.map(function (c, k) { return { col: p.colOf[c.name], k: k }; }).sort(function (a, b) { return a.col - b.col; });
  var runs = [];
  cols.forEach(function (x) {
    var r = runs[runs.length - 1];
    if (r && r.col + r.idx.length === x.col) r.idx.push(x.k); else runs.push({ col: x.col, idx: [x.k] });
  });
  return runs;
}
/** Value ranges to write: contiguous blocks of rows × contiguous runs of the app's columns. */
function dbRanges_(p) {
  var byRow = {};
  p.place.forEach(function (x) { if (!x.same) byRow[x.row] = x.values; });
  p.appendVals.forEach(function (v, i) { byRow[p.appendAt + i] = v; });
  var rowsSorted = Object.keys(byRow).map(Number).sort(function (a, b) { return a - b; });
  var blocks = [];
  rowsSorted.forEach(function (r) { var b = blocks[blocks.length - 1]; if (b && b.start + b.rows.length === r) b.rows.push(byRow[r]); else blocks.push({ start: r, rows: [byRow[r]] }); });
  var out = [], runs = dbRuns_(p), types = p.t.columns.map(function (c) { return c.type; });
  blocks.forEach(function (b) {
    runs.forEach(function (run) {
      out.push({ sheet: p.sh, row: b.start, col: run.col, types: run.idx.map(function (k) { return types[k]; }),
        a1: dbQuote_(p.t.name) + '!' + dbCol_(run.col) + b.start + ':' + dbCol_(run.col + run.idx.length - 1) + (b.start + b.rows.length - 1),
        values: b.rows.map(function (vals) { return run.idx.map(function (k) { return vals[k]; }); }) });
    });
  });
  return out;
}
/** Append Change Log rows (hidden student contact fields are never copied into the log). */
/** Add rows at the end of the Change Log (or another log tab: the AI Log, 2.60.0). */
function dbAppendLog_(rows, name) {
  if (!rows || !rows.length) return;
  var hidden = typeof CLIENT_HIDDEN === 'undefined' ? [] : CLIENT_HIDDEN;
  var clean = rows.map(function (r) {
    var o = Object.assign({}, r);
    ['Before', 'After'].forEach(function (f) { if (o[f] && typeof o[f] === 'object') { var c = {}; Object.keys(o[f]).forEach(function (k) { if (hidden.indexOf(k) < 0) c[k] = o[f][k]; }); o[f] = c; } });
    if (String(o.Table || '').split(', ').indexOf('Scratch Pad') >= 0) { o.Before = ''; o.After = ''; if (!/^Note (added|changed|removed)$/.test(String(o.Summary || ''))) o.Summary = 'Note changed'; }  // R-165 (2919): never a note's words
    return o;
  });
  var t = dbSchema_(name || 'Change Log'), sh = dbSs_().getSheetByName(t.name) || dbCreateTab_(t);
  var p = { t: t, sh: sh, head: t.columns.map(function (c) { return c.name; }), added: [], colOf: {}, place: [], del: [], lastData: Math.max(1, sh.getLastRow()) };
  var head = sh.getRange(1, 1, 1, Math.max(1, sh.getLastColumn())).getValues()[0].map(function (h) { return String(h).trim(); });
  if (head.length === 1 && !head[0]) head = [];  // 2.19.1 (QA): an empty tab has no header yet: the columns start in A, not B
  t.columns.forEach(function (c) { var i = head.indexOf(c.name); if (i < 0) { head.push(c.name); p.added.push(head.length); i = head.length - 1; } p.colOf[c.name] = i + 1; });
  p.head = head;
  p.appendVals = clean.map(function (rec) {
    return t.columns.map(function (c) {
      var v = rec[c.name];
      if (c.type === 'json' && v && typeof v === 'object') { var j = JSON.stringify(v); v = j.length > 45000 ? j.slice(0, 45000) + '…(truncated)' : j; }
      if (typeof v === 'string' && v.length > 45000) v = v.slice(0, 45000);
      return dbOut_(c.type, v);
    });
  });
  dbApplyLayout_(p);
  var data = dbRanges_(p);
  if (typeof Sheets !== 'undefined') {
    try { SpreadsheetApp.flush(); Sheets.Spreadsheets.Values.batchUpdate({ valueInputOption: 'RAW', data: data.map(function (d) { return { range: d.a1, values: d.values }; }) }, dbSs_().getId()); return; }
    catch (e) { console.warn('Sheets API log write failed, using SpreadsheetApp: ' + (e && e.message)); }
  }
  data.forEach(function (d) { d.sheet.getRange(d.row, d.col, d.values.length, d.values[0].length).setValues(d.values.map(function (r) { return r.map(function (v) { return typeof v === 'string' && /^[=+\-@']/.test(v) ? "'" + v : v; }); })); });
}
function dbCreateTab_(t) { return dbFormatTab_(dbSs_().insertSheet(t.name), t); }
/** A new tab's header, frozen row, tick boxes, dropdowns and formats. 2.101.2 (B-02): also a tab an interrupted first open left empty
 * (its header may already be there, written by a save: then its columns stay where they are). */
function dbFormatTab_(sh, t) {
  var head = sh.getLastRow() > 0 ? sh.getRange(1, 1, 1, Math.max(1, sh.getLastColumn())).getValues()[0].map(function (h) { return String(h).trim(); }) : [];
  if (!head.some(Boolean)) {
    if (t.columns.length > sh.getMaxColumns()) sh.insertColumnsAfter(sh.getMaxColumns(), t.columns.length - sh.getMaxColumns());  // a new tab has 26 columns; Applicants needs more
    head = t.columns.map(function (c) { return c.name; });
    sh.getRange(1, 1, 1, head.length).setValues([head]).setFontWeight('bold').setBackground('#23272E').setFontColor('#FFFFFF');
  }
  sh.setFrozenRows(1);
  t.columns.forEach(function (c) {
    var i = head.indexOf(c.name); if (i < 0) return;
    var col = sh.getRange(2, i + 1, Math.max(1, sh.getMaxRows() - 1), 1);
    if (c.type === 'bool') col.insertCheckboxes();
    else if (c.options) col.setDataValidation(SpreadsheetApp.newDataValidation().requireValueInList(c.options.filter(String), true).setAllowInvalid(true).build());
    col.setNumberFormat(DB_FORMATS[c.type] || '@');
  });
  if (t.doc) sh.getRange(1, 1).setNote(t.doc);
  return sh;
}
/** 2.101.2 (B-02): a tab with no rows below its header and no frozen row was left by an interrupted first open. */
function dbHalfMade_(sh) { return typeof sh.getFrozenRows === 'function' && sh.getFrozenRows() === 0 && sh.getLastRow() <= 1; }  // the frozen row first: it costs no read of the cells
/** Dropdowns for a tab's choice columns (a new version can change the choices, e.g. skill levels in 2.4). */
function dbRefreshDropdowns_(name) {
  var t = dbSchema_(name), sh = dbSs_().getSheetByName(name); if (!sh) return;
  var width = Math.max(1, sh.getLastColumn()), head = sh.getRange(1, 1, 1, width).getValues()[0].map(function (h) { return String(h).trim(); });
  t.columns.forEach(function (c) {
    var i = head.indexOf(c.name); if (i < 0 || !c.options || c.type === 'bool') return;
    sh.getRange(2, i + 1, Math.max(1, sh.getMaxRows() - 1), 1).setDataValidation(SpreadsheetApp.newDataValidation().requireValueInList(c.options.filter(String), true).setAllowInvalid(true).build());
  });
}
/** Bring an older workbook up to this version's layout. Safe to run any number of times: it only acts
 * when Settings › Schema Version is older than the app's. Your setup (Settings, Roles, Event types, Skill
 * rules, Venues, …) is kept; only renamed words and headers change. Returns a short summary or ''. */
function dbUpgrade_() {
  var have = Core.settingsMap(dbRead_(['Settings']))['Schema Version'] || '';
  if (!have || Core.versionCmp(have, SCHEMA.schemaVersion) >= 0) return '';
  dbEnsureTabs_();
  var engineRows = dbEngineRows_();  // Q-073 part 3: read before the lock (Script Properties and the Engine Reports tab)
  var lock = dbLock_();
  try {
    var db = dbReadAll_();
    var cur = Core.settingsMap(db)['Schema Version'] || '';
    if (Core.versionCmp(cur, SCHEMA.schemaVersion) >= 0) return '';  // someone else finished it while we waited
    var said = [], touched = Core.upgradeDb(db, cur, { engineRows: engineRows, now: dbNow_(), said: said });  // Q-086: said, the venue line he sees
    Core.hiringSeed(db).forEach(function (t) { if (touched.indexOf(t) < 0) touched.push(t); });  // 2.5: hiring settings and criteria
    Core.todoSeed(db, dbNow_().slice(0, 10)).forEach(function (t) { if (touched.indexOf(t) < 0) touched.push(t); });  // 2.11.0: your To-do starting list, the football prep templates
    dbSetting_(db, 'Schema Version', SCHEMA.schemaVersion);
    dbBumpRevision_(db);
    // Skill Rules is always written once, so its renamed headers (Ready Hours → Intermediate Hours) are rewritten too.
    // 2.9.3: Event Types is written too, so a column a new version adds to it (Backups Wanted, 2.9.1) shows up now, not on your next edit.
    // R-158 part 3b: Schools too (Girls Logo shows in the Sheet at once; the tab is a few dozen rows).
    dbWrite_(db, touched.concat(['Settings', 'Skill Rules', 'Event Types'].concat(db['Event Files'] ? ['Event Files'] : []).concat(db.Schools ? ['Schools'] : []).concat(db.Sponsors ? ['Sponsors'] : []).concat(Core.versionCmp(cur, '2.67.0') < 0 && db.Events ? ['Events'] : []).concat(Core.versionCmp(cur, '2.46.0') < 0 && db.Contacts ? ['Contacts'] : []).concat(Core.versionCmp(cur, '2.71.0') < 0 && db['Item Log'] ? ['Item Log'] : []).concat(Core.versionCmp(cur, '2.72.0') < 0 && db.Repairs ? ['Repairs'] : []).concat(Core.versionCmp(cur, '2.72.0') < 0 && db.Inventory ? ['Inventory'] : []).concat(Core.versionCmp(cur, '2.99.0') < 0 && db['Task Templates'] ? ['Task Templates'] : []).concat(Core.versionCmp(cur, '2.212.0') < 0 && db['Hype Videos'] ? ['Hype Videos'] : []).concat(Core.versionCmp(cur, '2.228.0') < 0 && db.Boards ? ['Boards'] : []).concat(Core.versionCmp(cur, '2.215.0') < 0 && db.Boards ? ['Boards'] : [])).filter(function (n, i, a) { return a.indexOf(n) === i; }));
    ['Skills', 'Skill Rules', 'Forms', 'Messages', 'Students', 'Applicants', 'Publications', 'To-do Tasks', 'To-do Log', 'Event Types', 'Imports', 'Event Files'].concat(Core.versionCmp(cur, '2.40.0') < 0 ? ['Contacts'] : []).concat(Core.versionCmp(cur, '2.67.0') < 0 ? ['Events'] : []).concat(Core.versionCmp(cur, '2.46.0') < 0 ? ['Sponsors'] : []).concat(Core.versionCmp(cur, '2.51.0') < 0 ? ['Inventory', 'Item Log', 'Repairs'] : []).concat(Core.versionCmp(cur, '2.67.0') < 0 ? ['Boards', 'Board Buttons'] : []).concat(Core.versionCmp(cur, '2.71.0') < 0 && Core.versionCmp(cur, '2.51.0') >= 0 ? ['Item Log'] : []).concat(Core.versionCmp(cur, '2.81.0') < 0 && Core.versionCmp(cur, '2.67.0') >= 0 ? ['Events'] : []).concat(Core.versionCmp(cur, '2.228.0') < 0 && Core.versionCmp(cur, '2.67.0') >= 0 ? ['Boards'] : []).forEach(dbRefreshDropdowns_);  // 2.228.0 (Q-073 part 3): Boards › Kind gets the four playback system kinds  // 2.81.0 (1996): Events › Rolls Over: Same date, Date to be set, No  // 2.75.0 (R-95, 1983): Events › Rolls Over gets Same date (Event Types is refreshed every time)  // 2.71.0 (R-74, bug-check 1938): Item Log › Kind gets Photo  // 2.67.0 (R-88): Events › Board Loaded (a tick box), Event Files › Kind gets Board and On Board; the new Boards and Board Buttons tabs come from dbEnsureTabs_  // 2.46.0 (R-56): the Sponsors tab's Kind and Plays On, Event Files › Plays As gets Read  // 2.43.0: Events › Trains Positions  // 2.42.0: Events › Big Game (a tick box)  // 2.40.0: Events and Event Types › Rolls Over  // 2.39.0: Event Files › Kind gets Media and Rundown, Plays As its list  // Event Types: Staffing Mode gets Independent (2.13.0). Messages: Purpose gets Reminder (2.9.0); Students: Status gets Incoming, Applicants: Stage and Reply (2.7.0)
    var summary = 'Updated the Sheet layout from ' + cur + ' to ' + SCHEMA.schemaVersion + (touched.length ? ' (' + touched.join(', ') + ')' : '') + '.' + (said.length ? ' ' + said.join(' ') : '');
    try { dbAppendLog_([{ 'Change ID': 'CH' + dbNow_().replace(/\D/g, '').slice(2, 14) + '902', 'Batch ID': 'UPGRADE-' + SCHEMA.schemaVersion, Timestamp: dbNow_(), User: 'PiRaiders', 'School Year': '',
      Action: 'Edit', Table: 'Settings', 'Record Key': 'Schema Version', Summary: summary, Before: '', After: '' }]); } catch (e) { console.error('Change Log write failed: ' + e.message); }
    return summary;
  } finally { lock.releaseLock(); }
}
/** Q-073 part 3: the Boards rows whose paired machine runs the Engine (Feed.gs), for the layout update's Kind conversion. [] when there is
 * no feed, no pairing or the read fails: the rows then become Daktronics Playback, and he can change the Kind in Settings. */
function dbEngineRows_() {
  try { return typeof feedPairedMachines_ === 'function' ? feedPairedMachines_().filter(function (m) { return m.engine && m.board; }).map(function (m) { return m.board; }) : []; }
  catch (e) { console.warn('Couldn’t read which machines run the Engine: ' + e.message); return []; }
}
/** Create any table tab that is missing (a new version adds tables; one call lists every tab). */
/* 2.61.1 (bug-check): a tab every layout has had, gone from a workbook that already has the others, is renamed or deleted:
 * never made again empty (0 students while Assignments still point at them, and new students would reuse PI0001). */
var DB_CORE_TABS = ['Settings', 'Students', 'Events', 'Shifts', 'Assignments', 'Event Types', 'School Years'];
function dbMissingCore_(have) {
  var gone = DB_CORE_TABS.filter(function (n) { return !have[n]; });
  // verification: only a workbook with data in it stops; a first setup that was cut off (its tabs still empty) just finishes
  var data = DB_CORE_TABS.some(function (n) { var sh = have[n]; return sh && typeof sh.getLastRow === 'function' && sh.getLastRow() > 1; });
  return gone.length && gone.length < DB_CORE_TABS.length && data ? gone : [];
}
function dbMissingCoreText_(gone) {
  return 'The ' + gone.join(', ') + ' tab' + (gone.length === 1 ? ' is' : 's are') + ' missing from this workbook. If you renamed ' + (gone.length === 1 ? 'it' : 'them') + ', rename ' + (gone.length === 1 ? 'it' : 'them') +
    ' back exactly as written; if deleted, restore ' + (gone.length === 1 ? 'it' : 'them') + ' with File › Version history. Then reload. Nothing was changed.';
}
function dbEnsureTabs_() {
  var ss = dbSs_(), have = {}; ss.getSheets().forEach(function (sh) { have[sh.getName()] = sh; });
  var gone = dbMissingCore_(have); if (gone.length) throw new Error(dbMissingCoreText_(gone));
  SCHEMA.tables.forEach(function (t) {
    if (have[t.name]) { if (dbHalfMade_(have[t.name])) dbFormatTab_(have[t.name], t); return; }  // 2.101.2 (B-02): an empty one (an interrupted first open) is finished now
    // 2.27.1: a tab renamed in schema.json ("was") keeps its rows: the old tab is renamed, not replaced (Clocked Hours → Skyward Hours).
    var old = (t.was || []).filter(function (w) { return have[w]; })[0];
    if (old) { have[old].setName(t.name); have[t.name] = have[old]; delete have[old]; return; }
    // Someone else (another open page, the hourly run) may have just made it: then theirs stands.
    try { dbCreateTab_(t); } catch (e) { if (!ss.getSheetByName(t.name)) throw e; }
  });
}
/* 2.101.1 (R-120 part 2b, decisions 2562–2565): opening the app checks the Sheet layout (every tab's name, a read of Settings) only
 * when it can have changed: a new Sheet layout, another workbook, or 24 hours since the last full check (a new app version too until R-120 part 2d-1). The
 * last full check is a script property (nothing in the Sheet). A read that fails on an open that skipped the check runs it then. */
var PR_LAYOUT_OK = 'PR_LAYOUT_OK', LAYOUT_OK_MS = 24 * 3600e3;
function dbLayoutStamp_() { return { app: APP_VERSION, layout: SCHEMA.schemaVersion, ss: String(dbSs_().getId()) }; }
function dbLayoutFresh_(now) {
  try {
    var o = JSON.parse(PropertiesService.getScriptProperties().getProperty(PR_LAYOUT_OK) || 'null'), s = dbLayoutStamp_(), age = now - Number(o && o.at);
    // R-120 part 2d-1 (decision 3901): a new app version alone no longer reruns it (the Sheet layout version says when tabs or columns change, hard rule 4)
    return !!o && o.layout === s.layout && o.ss === s.ss && age >= 0 && age < LAYOUT_OK_MS;
  } catch (e) { return false; }
}
/** The layout check (missing tabs, then the upgrade). force: always run it. Returns true when it ran. */
function dbLayoutCheck_(force) {
  var now = Date.now();
  if (!force && dbLayoutFresh_(now)) return false;
  try { PropertiesService.getScriptProperties().deleteProperty(PR_LAYOUT_OK); } catch (e) { /* best effort */ }
  if (!isV2_()) return true;
  dbEnsureTabs_(); dbUpgrade_();
  try { var s = dbLayoutStamp_(); s.at = now; PropertiesService.getScriptProperties().setProperty(PR_LAYOUT_OK, JSON.stringify(s)); } catch (e) { /* the next open checks again */ }
  return true;
}

/* ---------- settings + revision */
function dbSetting_(db, name, value) {
  var row = (db.Settings || []).filter(function (r) { return r.Setting === name; })[0];
  if (row) row.Value = String(value); else (db.Settings = db.Settings || []).push({ Setting: name, Value: String(value), Notes: '' });
}
/** Raise Data Revision so an open page knows the Sheet changed (its saved draft then says so). Write Settings too. */
function dbBumpRevision_(db) { var rev = (Number(Core.settingsMap(db)['Data Revision']) || 1) + 1; dbSetting_(db, 'Data Revision', rev); return rev; }
function dbNow_() { return Core.nowIn(dbSs_().getSpreadsheetTimeZone()) + ':' + Core.pad(new Date().getSeconds()); }
