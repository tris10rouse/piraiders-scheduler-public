/* A stand-in Google for the server checks: the real gas/*.gs files run against a Sheet, a Drive and a mailbox held in memory.
 * world() starts from the made-up school year. Nothing here reaches Google, and every person, file and address is invented.
 * The Sheet is as strict as Google's where a mistake would lose data: a range past the last row or column throws, and typed text
 * that starts with = + - @ becomes a formula unless it is written RAW or with a leading apostrophe. */
'use strict';
const fs = require('node:fs'), path = require('node:path'), vm = require('node:vm'), crypto = require('node:crypto'), zlib = require('node:zlib');
const { C, clone, live } = require('./_shared.js');
const ROOT = path.resolve(__dirname, '../..'), schema = require('../../schema.json');
const scripts = fs.readdirSync(path.join(ROOT, 'gas')).filter(f => /\.gs$/.test(f)).sort()
  .map(f => new vm.Script(fs.readFileSync(path.join(ROOT, 'gas', f), 'utf8'), { filename:'gas/' + f }));
const ME = 'owner@staff.example.invalid', NOW = '2026-10-09T10:00:00';
const iter = list => { let i = 0; return { hasNext:() => i < list.length, next:() => list[i++] }; };
const raw = x => x.bytes || Buffer.from(x.text || '');
const blobOf = (bytes, name) => { const b = { bytes, getName:() => name, getDataAsString:() => bytes.toString('utf8'), getBytes:() => [...new Int8Array(bytes)], setContentType:() => b, copyBlob:() => blobOf(bytes, name), setName:n => blobOf(bytes, n) }; return b; };
const hash = (alg, b) => crypto.createHash(alg).update(b).digest('hex');
/** Utilities.unzip: every entry by the zip's own list, folders too. */
function unzip(blob) {
  const b = blob.bytes, out = []; let at = b.readUInt32LE(b.length - 6);
  for (let n = b.readUInt16LE(b.length - 12); n--;) {
    const len = b.readUInt16LE(at + 28), lo = b.readUInt32LE(at + 42), from = lo + 30 + b.readUInt16LE(lo + 26) + b.readUInt16LE(lo + 28), body = b.subarray(from, from + b.readUInt32LE(at + 20));
    out.push(blobOf(b.readUInt16LE(at + 10) ? zlib.inflateRawSync(body) : body, b.toString('utf8', at + 46, at + 46 + len)));
    at += 46 + len + b.readUInt16LE(at + 30) + b.readUInt16LE(at + 32);
  }
  return out;
}
const blank = v => v === '' || v === null || v === undefined;

function makeSheet(name, rows = [], maxRows = 40, maxCols = 26) {
  const sh = { name, rows:rows.map(r => r.slice()), maxRows:Math.max(maxRows, rows.length), maxCols:Math.max(maxCols, ...rows.map(r => r.length)), frozen:1, rules:[], rich:{}, hidden:[], guard:null };
  const get = (r, c) => { const v = (sh.rows[r - 1] || [])[c - 1]; return v === undefined ? '' : v; };
  sh.put = (r, c, v, raw) => {
    if (r > sh.maxRows || c > sh.maxCols) throw new Error('Range exceeds grid limits');
    while (sh.rows.length < r) sh.rows.push([]);
    if (!raw && typeof v === 'string') v = v[0] === "'" ? v.slice(1) : /^[=+\-@]/.test(v) ? { formula:v } : v;
    sh.rows[r - 1][c - 1] = v;
  };
  const range = (r, c, nr = 1, nc = 1) => {
    if (r < 1 || c < 1 || nr < 1 || nc < 1 || r + nr - 1 > sh.maxRows || c + nc - 1 > sh.maxCols) throw new Error('The coordinates of the range are outside the dimensions of the sheet.');
    const grid = f => Array.from({ length:nr }, (_, i) => Array.from({ length:nc }, (_, j) => f(get(r + i, c + j))));
    const x = { getValues:() => grid(v => v), getDisplayValues:() => grid(v => v === true ? 'TRUE' : v === false ? 'FALSE' : String(v)),
      setValues(vals) { if (vals.length !== nr || vals.some(v => v.length !== nc)) throw new Error('The data does not match the range.'); vals.forEach((row, i) => row.forEach((v, j) => sh.put(r + i, c + j, v))); return x; },
      setValue(v) { sh.put(r, c, v); return x; } };
    for (const f of ['setFontWeights', 'setBackgrounds', 'setFontColors', 'setFontLines', 'setFontWeight', 'setBackground', 'setFontColor', 'setNumberFormat', 'setNumberFormats', 'insertCheckboxes', 'setNote', 'setWrap', 'setVerticalAlignment']) x[f] = () => x;
    x.clearContent = () => { for (let i = 0; i < nr; i++) for (let j = 0; j < nc; j++) sh.put(r + i, c + j, ''); return x; };
    x.at = { r, c, nr, nc }; x.getA1Notation = () => 'R' + r + 'C' + c + ':R' + (r + nr - 1);
    x.setDataValidation = v => { sh.rules.push(Object.assign({ r, c, nr, nc }, v)); return x; };
    x.setRichTextValue = v => { sh.put(r, c, v.text, true); sh.rich[r + ',' + c] = v.links; return x; };
    return x;
  };
  return Object.assign(sh, { getName:() => sh.name, setName(n) { sh.name = n; return sh; }, getRange:range, getFormUrl:() => null,
    getLastRow() { for (let i = sh.rows.length; i > 0; i--) if ((sh.rows[i - 1] || []).some(v => !blank(v))) return i; return 0; },
    getLastColumn:() => Math.max(0, ...sh.rows.map(r => { let n = r.length; while (n && blank(r[n - 1])) n--; return n; })),
    getMaxRows:() => sh.maxRows, getMaxColumns:() => sh.maxCols, getFrozenRows:() => sh.frozen, setFrozenRows(n) { sh.frozen = n; },
    setColumnWidth() {}, setFrozenColumns() {}, hideColumns(c) { sh.hidden.push(c); }, hideSheet() { sh.hidden = true; }, getProtections:() => sh.guard ? [sh.guard] : [],
    /** Who may edit a protected tab, and the ranges anyone may: sh.guard. */
    protect() { const g = sh.guard = { open:[], people:[ME, 'organizer@school.example.invalid'], domain:true, setDescription() {}, setUnprotectedRanges(list) { g.open = list.map(x => x.at); }, getEditors:() => g.people.map(e => ({ getEmail:() => e })), removeEditors(list) { const off = list.map(u => u.getEmail()); g.people = g.people.filter(e => !off.includes(e)); }, canDomainEdit:() => g.domain, setDomainEdit(v) { g.domain = v; } }; return g; },
    getDataRange:() => range(1, 1, Math.max(1, sh.getLastRow()), Math.max(1, sh.getLastColumn())),
    insertRowsAfter(at, n) { if (at < sh.rows.length) sh.rows.splice(at, 0, ...Array.from({ length:n }, () => [])); sh.maxRows += n; },
    insertColumnsAfter(at, n) { if (at !== sh.maxCols) throw new Error('only at the end'); sh.maxCols += n; },
    deleteRows(at, n) { if (at + n - 1 > sh.maxRows || n >= sh.maxRows) throw new Error('Those rows are out of bounds.'); sh.rows.splice(at - 1, n); sh.maxRows -= n; } });
}
function makeBook(id, name) {
  const b = { id, name, sheets:[], getId:() => id, getName:() => b.name, getUrl:() => 'https://docs.google.com/spreadsheets/d/' + id + '/edit', getSpreadsheetTimeZone:() => 'America/Chicago',
    getSheets:() => b.sheets.slice(), getSheetByName:n => b.sheets.find(s => s.name === n) || null, insertSheet(n) { const s = makeSheet(n); b.sheets.push(s); return s; }, toast() {} };
  return b;
}

/* drive:true adds Google’s Drive service, files that hold bytes, unzip and digests (w.bytes(file) and w.mod(file, time) change one).
 * api:false is a workbook without the Sheets service (the app then writes through SpreadsheetApp). seed(db) edits the made-up year first. */
function world({ api = true, seed, drive = false } = {}) {
  const w = { mail:[], props:{}, errors:[], quota:1500, me:ME, asking:ME, busy:false, locks:0, held:0, failMail:null, failWrite:null, books:{}, items:{}, n:0, ms:Date.parse('2026-10-09T15:00:00Z'), perMove:0 };
  const nextId = kind => kind + String(++w.n).padStart(12, '0');
  /* ---- Drive */
  const item = (kind, name, parent, o = {}) => {
    const x = Object.assign({ kind, id:nextId(kind), name, parent, owner:ME, trashed:false, access:'PRIVATE', viewers:[], stuck:false }, o);
    Object.assign(x, { getId:() => x.id, getName:() => x.name, setName(n) { x.name = n; return x; }, getUrl:() => 'https://drive.google.com/' + kind + '/' + x.id, isTrashed:() => x.trashed || !!(x.parent && x.parent.isTrashed()),
      setTrashed(v) { x.trashed = v; return x; }, getOwner:() => ({ getEmail:() => x.owner }), getParents:() => iter(x.parent ? [x.parent] : []), getSharingAccess:() => x.access, getEditors:() => [], getViewers:() => x.viewers.map(e => ({ getEmail:() => e })),
      getLastUpdated:() => new Date(x.mod || '2026-10-01T12:00:00Z'), getDateCreated:() => new Date('2026-10-01T12:00:00Z'),
      getDescription:() => x.about || '', setDescription(t) { x.about = t; return x; }, moveTo(to) { if (x.stuck) throw new Error('Service error: Drive'); x.parent = to; w.ms += w.perMove; return x; } });
    if (kind === 'folder') {
      const kids = (k, n) => iter(Object.values(w.items).filter(y => y.kind === k && y.parent === x && !y.trashed && (n === undefined || y.name === n)));
      Object.assign(x, { getFolders:() => kids('folder'), getFiles:() => kids('file'), getFoldersByName:n => kids('folder', n), getFilesByName:n => kids('file', n), getFilesByType:m => iter(Object.values(w.items).filter(y => y.kind === 'file' && y.parent === x && y.mime === m)),  // Google lists what's in the trash too
        createShortcut:id => item('file', find('file', id).name, x, { mime:'application/vnd.google-apps.shortcut', target:id }), createFolder:n => item('folder', n, x),
        createFile(a, text, mime) { return typeof a === 'string' ? item('file', a, x, { text, mime:mime || 'text/plain' }) : item('file', a.name, x, { text:String(a.data), mime:a.mime, bytes:a.bytes }); } });
    } else {
      Object.assign(x, { getMimeType:() => x.mime || 'text/plain', getTargetId:() => x.target || null, getSize:() => raw(x).length, setContent(t) { x.text = t; return x; }, getBlob:() => blobOf(raw(x), x.name),
        makeCopy:(n, to) => {
          if (w.failCopy) w.failCopy(x);
          const y = item('file', n, to, { text:x.text, mime:x.mime, bytes:x.bytes }), from = w.books[x.id];
          if (from) (w.books[y.id] = makeBook(y.id, n)).sheets = from.sheets.map(s => makeSheet(s.name, s.rows, s.maxRows, s.maxCols));
          return y;
        } });
    }
    w.items[x.id] = x; return x;
  };
  w.root = item('folder', 'My Drive', null);
  w.folder = (name, parent = w.root, o) => item('folder', name, parent, o);
  w.file = (name, parent = w.root, o) => item('file', name, parent, o);
  w.where = x => { const out = []; for (let p = x.parent; p && p !== w.root; p = p.parent) out.unshift(p.name); return out.join(' › '); };
  /** Every live file and folder as "path › name", with its id: two equal trees mean nothing moved, was renamed or was lost. */
  w.tree = () => Object.values(w.items).filter(x => x !== w.root && !x.isTrashed()).map(x => [w.where(x), x.name, x.id].join(' | ')).sort();
  const find = (kind, id) => { const x = w.items[id]; if (!x || x.kind !== kind) throw new Error('No item with the given ID could be found.'); return x; };
  /* ---- the workbook, one tab per table */
  const SHEET = 'application/vnd.google-apps.spreadsheet';
  w.addBook = (name, tabs, parent) => { const f = w.file(name, parent, { mime:SHEET }), b = w.books[f.id] = makeBook(f.id, name); Object.entries(tabs).forEach(([n, rows]) => b.sheets.push(makeSheet(n, rows))); return b; };
  const book = w.book = w.addBook('Scheduler workbook', {});
  const byName = n => Object.values(w.items).filter(x => x.kind === 'folder' && !x.trashed && x.name === n);
  const range = a1 => { const m = /^'(.+)'!([A-Z]+)(\d+):([A-Z]+)(\d+)$/.exec(a1), col = s => [...s].reduce((n, ch) => n * 26 + ch.charCodeAt(0) - 64, 0); return { sh:book.getSheetByName(m[1]), r:+m[3], c:col(m[2]) }; };
  const Sheets = { Spreadsheets:{ Values:{
    batchGet:(id, o) => ({ valueRanges:o.ranges.map(r => { const part = /^'(.+)'!(\d+):(\d+)$/.exec(r); if (part) return { values:book.getSheetByName(part[1]).rows.slice(part[2] - 1, +part[3]) }; const s = book.getSheetByName(r.slice(1, -1)); if (!s) throw new Error('Unable to parse range: ' + r); return { values:s.getLastRow() ? s.getDataRange().getValues() : [] }; }) }),
    get:(id, a1) => { const x = range(a1); return { values:x.sh.rows.slice(x.r - 1) }; },
    batchUpdate(o) {
      if (w.failWrite) w.failWrite(o.data.map(d => d.range));
      o.data.forEach(d => { const x = range(d.range); d.values.forEach((row, i) => row.forEach((v, j) => x.sh.put(x.r + i, x.c + j, v, o.valueInputOption === 'RAW'))); });
    } } } };
  const cache = {}, store = { get:k => k in cache ? cache[k] : null, put:(k, v) => { cache[k] = v; }, remove:k => { delete cache[k]; }, putAll:o => Object.assign(cache, o), removeAll:ks => ks.forEach(k => delete cache[k]) };
  const say = (...a) => { w.errors.push(a.join(' ')); };
  const validation = () => { const x = {}; const o = {}; x.requireValueInList = l => { o.list = l; return x; }; x.requireValueInRange = r => { o.range = r.at; return x; }; x.setAllowInvalid = v => { o.loose = v; return x; }; x.build = () => o; return x; };
  const richText = () => { const o = { text:'', links:[] }, x = { setText(t) { o.text = t; return x; }, setLinkUrl(a, b, url) { if (a < 0 || b > o.text.length) throw new Error('Invalid argument'); o.links.push([o.text.slice(a, b), url]); return x; }, build:() => o }; return x; };
  // the app's own clock is the made-up day too, so no check goes stale
  w.now = NOW;
  const Core = Object.assign({}, C, { nowIn:(tz, d) => C.nowIn(tz, d || new Date(w.ms)), buildModel:(d, o) => C.buildModel(d, Object.assign({ now:w.now.slice(0, 16) }, o)) });
  const ctx = w.gas = vm.createContext({ Core, SCHEMA:schema, console:{ log() {}, warn:say, error:say }, MimeType:{ CSV:'text/csv' },
    SpreadsheetApp:{ getActiveSpreadsheet:() => book, flush() {}, newDataValidation:validation, newRichTextValue:richText, ProtectionType:{ SHEET:'SHEET' }, openById:id => { if (!w.books[id]) throw new Error('No such workbook'); return w.books[id]; },
      openByUrl:u => { const b = w.books[(/\/d\/([\w-]+)/.exec(u) || [])[1]]; if (!b) throw new Error('No such workbook'); return b; }, create:n => w.addBook(n, { Sheet1:[] }) },
    LockService:{ getScriptLock:() => ({ tryLock() { if (w.busy || w.held) return false; w.held++; w.locks++; return true; }, releaseLock() { w.held = 0; }, hasLock:() => !!w.held }) },
    PropertiesService:{ getScriptProperties:() => ({ getProperty:k => k in w.props ? w.props[k] : null, setProperty(k, v) { w.props[k] = String(v); }, deleteProperty(k) { delete w.props[k]; }, setProperties(o) { for (const k in o) w.props[k] = String(o[k]); }, getProperties:() => Object.assign({}, w.props), getKeys:() => Object.keys(w.props) }) },
    CacheService:{ getScriptCache:() => store, getUserCache:() => store }, Session:{ getActiveUser:() => ({ getEmail:() => w.asking }), getEffectiveUser:() => ({ getEmail:() => w.me }) },
    ScriptApp:{ getProjectTriggers:() => [] }, UrlFetchApp:{ fetch(u, o) { if (w.web) return w.web(u, o); throw new Error('No network in tests: ' + u); } },
    MailApp:{ getRemainingDailyQuota:() => w.quota, sendEmail(m) { if (w.failMail) w.failMail(m, w.mail.length); w.mail.push(m); } },
    DriveApp:{ Access:{ PRIVATE:'PRIVATE' }, getRootFolder:() => w.root, getFolderById:id => find('folder', id), getFileById:id => find('file', id), getFoldersByName:n => iter(byName(n)), createFolder:n => w.folder(n) },
    Utilities:{ newBlob:(data, mime, name) => ({ data, mime, name }), formatDate:(d, tz, f) => C.nowIn(tz, d).slice(0, f === 'yyyy-MM-dd' ? 10 : 16), getUuid:() => nextId('uuid'), sleep() {} } });
  vm.runInContext('Date', ctx).now = () => w.ms;  // the server's clock: each Drive move takes w.perMove
  /* ---- Google Forms: w.form(id) is a form; form.answer({ id, at, email, answers:{ title: value } }) adds a response or edits the one with that id.
   * w.lockedAsks lists what was asked of a response while the save lock was held (each is a slow call to Google). */
  w.forms = {}; w.lockedAsks = [];
  w.form = id => {
    const f = w.forms[id] = { id, list:[], broken:false, answer(o) {
      const ask = (what, v) => { if (w.held) w.lockedAsks.push(what); return v; };
      const r = { getId:() => o.id, getTimestamp:() => new Date(o.at), getRespondentEmail:() => ask('email', o.email), getEditResponseUrl:() => ask('edit link', 'https://forms.example.invalid/edit/' + o.id),
        getItemResponses:() => ask('answers', Object.entries(o.answers).map(([title, v]) => ({ getItem:() => ({ getTitle:() => title, getId:() => title, getType:() => 'TEXT' }), getResponse:() => v }))) };
      f.list = f.list.filter(x => x.getId() !== o.id).concat(r); return r;
    }, getResponses:since => f.list.filter(r => !since || r.getTimestamp() >= since), getItems:() => [] };
    return f;
  };
  ctx.FormApp = { ItemType:{}, openById(id) { const f = w.forms[id]; if (!f || f.broken) throw new Error('No item with the given ID could be found.'); return f; } };
  if (api) ctx.Sheets = Sheets;
  if (drive) {
    const meta = x => { w.asked++; if (w.failDrive) w.failDrive(x); return { id:x.id, name:x.name, mimeType:x.mime || 'text/plain', md5Checksum:x.mime === SHORTCUT ? undefined : hash('md5', raw(x)), sha256Checksum:x.mime === SHORTCUT || x.noSha ? undefined : hash('sha256', raw(x)), shortcutDetails:x.target ? { targetId:x.target } : undefined, size:String(raw(x).length), modifiedTime:x.mod || '2026-10-01T12:00:00.000Z', headRevisionId:x.id + '-r', trashed:x.isTrashed() }; };
    const SHORTCUT = 'application/vnd.google-apps.shortcut'; w.asked = 0;
    ctx.Drive = { Files:{ get(id) { const x = w.items[id]; if (!x) throw new Error('File not found: ' + id); return meta(x); },
      list(o) { const m = /^'(\w+)' in parents/.exec(o.q), kids = Object.values(w.items).filter(x => x.kind === 'file' && x.parent === w.items[m[1]] && !x.trashed); const L = kids.map(meta).slice(); L.sort((a, b) => b.modifiedTime.localeCompare(a.modifiedTime)); return { files:L }; } } };
    Object.assign(ctx.Utilities, { unzip, DigestAlgorithm:{ MD5:'md5', SHA_256:'sha256' }, getUuid:() => crypto.randomUUID(), computeDigest:(alg, b) => [...new Int8Array(Buffer.from(hash(alg, Buffer.from(b)), 'hex'))],
      formatDate:(d, tz, f) => C.nowIn(tz, d).slice(0, 16) + (/ss$/.test(f) ? ':' + String(d.getUTCSeconds()).padStart(2, '0') : '') });
  }
  scripts.forEach(s => s.runInContext(ctx));
  ctx.dbNow_ = () => w.now;
  /* ---- what is in the Sheet, as the app reads it */
  const db = clone(live); if (seed) seed(db);
  w.setting = (d, k, v) => { const row = d.Settings.find(r => r.Setting === k); if (row) row.Value = v; else d.Settings.push({ Setting:k, Value:v, Notes:'' }); };
  w.setting(db, 'Schema Version', schema.schemaVersion);
  schema.tables.forEach(t => book.sheets.push(makeSheet(t.name, [t.columns.map(c => c.name)].concat((db[t.name] || []).map(r => t.columns.map(c => ctx.dbOut_(c.type, r[c.name])))))));
  w.tab = n => book.getSheetByName(n);
  w.read = t => clone(ctx.dbRead_([t])[t]);
  w.row = (t, key) => w.read(t).find(r => C.rowKey(t, r) === key);
  w.settings = () => C.settingsMap({ Settings:w.read('Settings') });
  /** Every cell of every tab: equal before and after means nothing was written. */
  w.cells = () => clone(book.sheets.map(s => [s.name, s.rows]));
  w.edit = (table, key, patch, before) => { const b = before || w.row(table, key); return { table, key, before:b, after:Object.assign({}, b, patch) }; };
  w.save = (...changes) => ctx.apiSave({ year:'2026-2027', changes });
  return w;
}
module.exports = { world, ME, NOW };
