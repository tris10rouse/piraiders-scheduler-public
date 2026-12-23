/* 2.81.2 (your Change on 2092): Add from photos puts a shortcut to the photo in each new item's folder (invShortcutIn_), not a copy. */
/**
 * 2.81.0: the check-in summary sends new or changed answers only (R-111, Core.checkinNew); the Production timeline kind for Make rundown with AI… (1971).
 * PiRaiders Scheduler: the app calls Claude (2.60.0, R-55, decisions 1680–1723). 2.80.0 (R-104, R-105, R-107, 2044–2048): apiAiGear (Add from photos…), apiAiReceipt (Add a receipt…), apiAiCheckin and checkinAuto_ (the monthly check-in summary). 2.79.0 (R-103, R-102, 2037–2050): apiAiSchedule (a schedule PDF or picture into Import events…) and apiAiAdCopy (the read out of a sponsor's email; a :15 cut), aiAsk_ for any structured call. 2.73.0 (R-92, 1955): Adjust with Claude… (base rows, ROS_AI_ADJUST_RULES). 2.74.0 (R-92 part 2, 1957): kind (football, contest, script) picks the rules and schema; a band contest or event script gets the event's media names and no pregame time check.
 *
 * Home › Settings › AI (Claude): paste the key, Test the key, the model and effort for each feature, this month's calls.
 * An event's Files › Make rundown with AI…: the school's AV sheet and script on the event go to Claude, which writes the
 * rundown rows; the app checks them (names out, script times against the sheet) and opens the same check screen as Rundown file….
 *
 * The key lives in Script Properties only (PR_AI_KEY): never in the Sheet, an email, the page or a report. The page sees ••last 4.
 * Every call is one row in the AI Log tab (when, what, which model, tokens, cost, result): never the files or what Claude wrote (1688).
 * The fixed rules (Core.ROS_AI_RULES) are cached (1682), so a second rundown within 5 minutes pays a twentieth for them.
 * Google Docs, Sheets and Word files go as text (they read more reliably than a PDF: the R-55 tests); a PDF or a photo goes as is.
 * Only permissions the app already has: a Doc is read through Drive's export, not DocumentApp (that would need a new permission and starter).
 */
var AI_API = 'https://api.anthropic.com/v1';
var AI_API_VERSION = '2026-10-21';
var PR_AI_KEY = 'PR_AI_KEY';
var TRAIN_YEAR_MS_ = 210000;      // no new step of next year's training after this: Google stops a run at six minutes
var AI_MAX_TOKENS = 20000;        // thinking counts toward it at high effort
var AI_TEXT_MAX = 60000;          // characters of one file's text
var AI_PDF_MAX = 20 * 1024 * 1024;
var AI_SEND_MAX = 24 * 1024 * 1024;  // all PDFs and photos together (Claude takes 32 MB a request; base64 adds a third)

function aiKey_() { return String(PropertiesService.getScriptProperties().getProperty(PR_AI_KEY) || ''); }
function aiLast4_(k) { return k ? '••' + k.slice(-4) : ''; }

/** Home › Settings › AI: is a key saved (its last 4), this month's calls, the last 20 calls. */
function apiAiState() {
  ownerOnly_();
  var k = aiKey_(), rows = aiLogRows_();
  return { hasKey: !!k, last4: aiLast4_(k), month: Core.aiMonth(rows, dbNow_()), recent: rows.slice(-20).reverse().map(aiLogPublic_) };
}
/** Save the key ({ key }) or remove it ({ clear: true }). A key only ever goes to Script Properties. */
function apiAiKey(p) {
  ownerOnly_();
  p = p || {};
  var props = PropertiesService.getScriptProperties();
  if (p.clear) { props.deleteProperty(PR_AI_KEY); return Object.assign(apiAiState(), { message: 'Key removed. The app won’t call Claude until you paste one again.' }); }
  var k = String(p.key || '').replace(/\s+/g, '');
  if (!/^sk-ant-[A-Za-z0-9_\-]{20,300}$/.test(k)) throw new Error('That doesn’t look like a Claude API key. It starts with sk-ant- (Claude Console › API keys).');
  props.setProperty(PR_AI_KEY, k);
  return Object.assign(apiAiState(), { message: 'Key saved (' + aiLast4_(k) + '). Press Test the key.' });
}
/** Test the key: asks Claude's API for its models (free). */
function apiAiTest() {
  ownerOnly_();
  var k = aiKey_(); if (!k) throw new Error('No key yet. Paste your Claude API key first.');
  var at = dbNow_(), r;
  try { r = aiFetch_('/models', null, k); }
  catch (e) { aiLog_({ id: aiCallId_(at), now: at, feature: 'test', model: '', seconds: 0, result: 'error', note: String(e.message || e) }); throw e; }  // 2.60.0 bug-check: a network failure is logged too
  aiLog_({ id: aiCallId_(at), now: at, feature: 'test', model: '', seconds: r.secs, result: r.code === 200 ? 'ok' : 'error', note: r.code === 200 ? 'Test the key' : aiFriendly_(r) });
  if (r.code !== 200) throw new Error(aiFriendly_(r));
  var ids = ((r.json && r.json.data) || []).map(function (m) { return String(m.id || ''); });
  var have = Core.AI_MODELS.filter(function (m) { return ids.indexOf(m[0]) >= 0; }).map(function (m) { return m[1]; });
  return Object.assign(apiAiState(), { ok: true, message: 'The key works.' + (have.length ? ' Models: ' + have.join(', ') + '.' : '') });
}

/** Make rundown with AI…: { year, event, files: [File Key] } → { csv, name, model, seconds, cost, notes, scrubbed, added }. */
function apiAiRundown(p) {
  ownerOnly_();
  p = p || {};
  var db = dbRead_(['Settings', 'Events', 'Event Files', 'Students', 'Sponsors']), S = Core.settingsMap(db), o = Core.aiOptions(S);
  if (!o.on) throw new Error('AI is turned off in Settings › General › AI (Claude).');
  var key = aiKey_(); if (!key) { var e0 = new Error('No Claude API key yet. Paste it in Settings › General › AI (Claude).'); e0.code = 'nokey'; throw e0; }
  var ev = (db.Events || []).filter(function (r) { return String(r['Event Key']) === String(p.event); })[0];
  if (!ev) throw new Error('That event isn’t in the Sheet any more. Refresh the page.');
  var want = {}; (p.files || []).forEach(function (k) { want[String(k)] = 1; });
  // 2.74.0 (R-92 part 2, 1957): the rules for the kind of event (football's AV sheet, a band contest's packet, an event script)
  var kind = Core.ROS_AI_KINDS.some(function (k) { return k[0] === String(p.kind || ''); }) ? String(p.kind) : 'football';
  var files = Core.eventFiles({ db: db }, { key: String(ev['Event Key']) }).filter(function (f) { return want[f.key]; });
  // 2.73.0 (R-92, 1955): Adjust with Claude… sends the game's run of show (its own, or its school's usual one) with the script, in place of an AV sheet.
  var base = Array.isArray(p.base) ? p.base.slice(0, 120).map(Core.rosEditRow).filter(function (r) { return r.seg; }) : null;
  if (base && !base.length) base = null;
  var students = (db.Students || []).map(function (s) { return { first: s['First Name'], last: s['Last Name'] }; });
  var keep = (db.Sponsors || []).map(function (x) { return x.Name; }).concat(Core.eventFiles({ db: db }, { key: String(ev['Event Key']) }).filter(function (x) { return x.kind === 'Media'; }).map(function (x) { return String(x.name).replace(/\.[A-Za-z0-9]{2,4}$/, ''); }));
  var baseHits = 0;
  if (base) { var bs = Core.aiScrubNames(base, students, keep); base = bs.rows; baseHits = bs.hits; }  // 2.73.0 (privacy): a name typed in a row never goes to Claude
  if (!files.length) throw new Error(base ? 'Pick the script (a file on the event).' : kind === 'contest' ? 'Pick the packet (a file on the event).' : kind === 'timeline' ? 'Pick the production timeline (a file on the event).' : kind === 'script' ? 'Pick the script (a file on the event).' : 'Pick the AV sheet and the script (the files on the event).');
  var parts = [], notes = [], scriptText = '', read = 0, sent = 0;
  var head = (kind === 'football' ? 'The game: ' : 'The event: ') + Core.fmtDate(String(ev['Event Date']).slice(0, 10)) + ' · ' + String(ev['Event Name'] || '') + (ev.Venue ? ' at ' + ev.Venue : '') +
    (ev['Event Start'] ? (kind === 'football' ? ' · kickoff ' : ' · starts ') + Core.fmtTime(String(ev['Event Start']).slice(-5)) : '') + '.';
  parts.push({ type: 'text', text: head });
  if (kind !== 'football' && !base) {
    var mediaNames = Core.eventFiles({ db: db }, { key: String(ev['Event Key']) }).filter(function (x) { return x.kind === 'Media'; }).map(function (x) { return { t: String(x.name).slice(0, 120) }; }).slice(0, 80);
    mediaNames = Core.aiScrubNames(mediaNames, students, (db.Sponsors || []).map(function (x) { return x.Name; })).rows.map(function (x) { return x.t; });
    if (mediaNames.length) parts.push({ type: 'text', text: 'THE EVENT\'S MEDIA FILES:\n' + mediaNames.join('\n') });
  }
  if (base) parts.push({ type: 'text', text: 'THE CURRENT RUN OF SHOW (start from it):\n' + Core.rosAiBaseText(base, String(p.baseInfo || 'The run of show template').slice(0, 120)) });
  files.forEach(function (f) {
    var k = Core.aiFileKind(f);
    if (!k.how) { notes.push(f.name + ': skipped (' + k.why + ').'); return; }
    try {
      var got = aiFileContent_(f);
      if (!got) { notes.push(f.name + ': skipped (not a file Claude reads).'); return; }
      parts.push({ type: 'text', text: 'FILE: ' + Core.aiScrubNames([{ t: f.name }], students, keep).rows[0].t + ' (' + f.kind + ')' + (got.text !== undefined ? ', as text:\n' + got.text : ', ' + got.label + ':') });
      if (got.block) {
        var size = String(got.block.source.data).length;
        if (sent + size > AI_SEND_MAX) { parts.pop(); notes.push(f.name + ': skipped (the files together are too big to send; pick fewer).'); return; }
        sent += size; parts.push(got.block);
      }
      if (got.note) notes.push(f.name + ': ' + got.note + '.');
      if (got.text !== undefined && (f.kind === 'Script' || /script/i.test(f.name))) scriptText += got.text + '\n';
      read++;
    } catch (e) { notes.push(f.name + ': could not be read (' + (e.message || e) + ').'); }
  });
  if (!read) throw new Error('None of the picked files could be read. ' + notes.join(' '));
  parts.push({ type: 'text', text: base ? 'Return the run of show adjusted to the script.' : kind === 'football' ? 'Write the rundown rows for this game.' : 'Write the rundown rows for this event.' });
  var model = o.models.rundown, effort = o.effort.rundown;
  var body = { model: model, max_tokens: AI_MAX_TOKENS, system: [{ type: 'text', text: base ? Core.ROS_AI_ADJUST_RULES : Core.rosAiRules(kind), cache_control: { type: 'ephemeral' } }],
    messages: [{ role: 'user', content: parts }], output_config: { effort: effort, format: { type: 'json_schema', schema: base ? Core.ROS_AI_SCHEMA : Core.rosAiSchema(kind) } } };
  var at = dbNow_(), id = aiCallId_(at), r;
  try { r = aiFetch_('/messages', body, key); }
  catch (e) { aiLog_({ id: id, now: at, feature: 'rundown', model: model, event: ev['Event Key'], seconds: 0, result: 'error', note: String(e.message || e) }); throw e; }
  var json = r.json || {}, usage = json.usage || {}, fail = '';
  if (r.code !== 200) fail = aiFriendly_(r);
  else if (json.stop_reason === 'max_tokens') fail = 'Claude ran out of room before it finished. Set Effort to Medium in Settings › General › AI (Claude) and try again.';
  else if (json.stop_reason === 'refusal') fail = 'Claude declined to read these files.';
  var data = null;
  if (!fail) {
    var text = ''; (json.content || []).forEach(function (c) { if (c.type === 'text') text += c.text; });
    try { data = JSON.parse(text); } catch (e) { fail = 'Claude’s answer wasn’t in the expected form. Try again.'; }
    if (!fail && (!data || typeof data !== 'object' || !Array.isArray(data.rows))) fail = 'Claude’s answer wasn’t in the expected form. Try again.';  // 2.60.0 bug-check: null, a number or a list
    else if (!fail && !data.rows.length) fail = 'Claude found no segments in those files. Check you picked ' + (base || kind === 'script' ? 'the script.' : kind === 'contest' ? 'the packet.' : kind === 'timeline' ? 'the production timeline.' : 'the AV sheet and the script.');
  }
  aiLog_({ id: id, now: at, feature: 'rundown', model: model, event: ev['Event Key'], seconds: r.secs, usage: usage, result: fail ? 'error' : 'ok', note: fail || (read + ' file' + (read === 1 ? '' : 's') + ', ' + effort + (base ? ', adjust' : kind !== 'football' ? ', ' + kind : '')) });
  if (fail) throw new Error(fail);
  keep = keep.concat((base || []).map(function (r) { return r.media; }).filter(Boolean));
  var sc = Core.aiScrubNames(data.rows, students, keep, { sections: kind !== 'football' && !base }), tc = kind === 'football' || base ? Core.aiScriptTimeChecks(sc.rows, scriptText, base ? 'the run of show' : '') : { rows: sc.rows, added: 0 };  // 2.74.0: a pregame time check is football's
  var csv = Core.aiRundownCsv(tc.rows), check = Core.rundownParse(csv);
  if (!check.rows.length) throw new Error('The rundown Claude wrote has no segments the app can read. Try again.');
  return { csv: csv, name: 'Claude rundown ' + String(ev['Event Date']).slice(0, 10) + '.csv', model: Core.aiModelLabel(model), effort: effort, seconds: Math.round(r.secs), cost: Core.aiCost(usage, model),
    cached: +usage.cache_read_input_tokens || 0, notes: notes, scrubbed: sc.hits + baseHits, added: tc.added, adjust: !!base, kind: kind };  // 2.60.0 bug-check: Claude's summary isn't passed on (it isn't scrubbed, and nothing shows it)
}

/* ---------- 2.79.0 (R-103, R-102; decisions 2037–2050): "Claude reads it" */
/** The feature's settings and key, or a plain stop. { db, S, key, model, effort } */
function aiReady_(feature, tables) {
  var db = dbRead_(['Settings', 'Students', 'Sponsors'].concat(tables || [])), S = Core.settingsMap(db), o = Core.aiOptions(S);
  if (!o.on) throw new Error('AI is turned off in Settings › General › AI (Claude).');
  var key = aiKey_(); if (!key) { var e0 = new Error('No Claude API key yet. Paste it in Settings › General › AI (Claude).'); e0.code = 'nokey'; throw e0; }
  return { db: db, S: S, key: key, model: o.models[feature], effort: o.effort[feature] };
}
/** One structured call: system rules (cached), the parts, the schema. Logs one AI Log row (never the content). Returns { data, usage, secs }. */
function aiAsk_(feature, rd, system, parts, schema, note, maxTokens) {
  var body = { model: rd.model, max_tokens: maxTokens || 16000, system: [{ type: 'text', text: system, cache_control: { type: 'ephemeral' } }],
    messages: [{ role: 'user', content: parts }], output_config: { effort: rd.effort, format: { type: 'json_schema', schema: schema } } };
  var at = dbNow_(), id = aiCallId_(at), r;
  try { r = aiFetch_('/messages', body, rd.key); }
  catch (e) { aiLog_({ id: id, now: at, feature: feature, model: rd.model, seconds: 0, result: 'error', note: String(e.message || e) }); throw e; }
  var json = r.json || {}, usage = json.usage || {}, fail = '', data = null;
  if (r.code !== 200) fail = aiFriendly_(r);
  else if (json.stop_reason === 'max_tokens') fail = 'Claude ran out of room before it finished. Try a shorter file, or set Effort to Low in Settings › General › AI (Claude).';
  else if (json.stop_reason === 'refusal') fail = 'Claude declined to read this.';
  if (!fail) {
    var text = ''; (json.content || []).forEach(function (c) { if (c.type === 'text') text += c.text; });
    try { data = JSON.parse(text); } catch (e) { data = null; }
    if (!data || typeof data !== 'object' || Array.isArray(data)) fail = 'Claude’s answer wasn’t in the expected form. Try again.';
  }
  aiLog_({ id: id, now: at, feature: feature, model: rd.model, seconds: r.secs, usage: usage, result: fail ? 'error' : 'ok', note: fail || (note || '') + (note ? ', ' : '') + rd.effort });
  if (fail) throw new Error(fail);
  return { data: data, usage: usage, secs: r.secs };
}
/** A PDF or a photo as Claude's content block (no text extraction: the page is read as it looks). */
function aiBlock_(file) {
  var mime = String(file.getMimeType() || ''), name = String(file.getName() || '');
  if (mime === 'application/pdf' || /\.pdf$/i.test(name)) {
    if (file.getSize() > AI_PDF_MAX) throw new Error(name + ' is over 20 MB.');
    return { block: { type: 'document', source: { type: 'base64', media_type: 'application/pdf', data: Utilities.base64Encode(file.getBlob().getBytes()) } }, note: '' };
  }
  if (/^image\//.test(mime) || /\.(heic|heif)$/i.test(name)) { var im = aiImage_(file, mime); return { block: { type: 'image', source: { type: 'base64', media_type: im.mime, data: Utilities.base64Encode(im.blob.getBytes()) } }, note: im.note }; }
  return null;
}
/** The schedule file: { id } in PiRaiders Imports, or { url } a Drive link (2038). Never the app's own files outside PiRaiders Imports. */
function aiSchedFile_(p) {
  var id = String(p.id || ''), url = String(p.url || '').trim(), f;
  var folder = importsFolder_(false), inImports = function (x) { return !!folder && importsHolds_(x, folder); };  // R-141: Done too
  if (id) {
    if (!/^[A-Za-z0-9_-]{10,}$/.test(id)) throw new Error('Pick a file from the list.');
    f = DriveApp.getFileById(id);
    if (!inImports(f) || importsTrashed_(f)) throw new Error('That file isn’t in your PiRaiders Imports folder any more.');
    return { f: f, link: false };
  }
  var fid = Core.driveFileId(url);
  if (!fid || !/^https:\/\/(docs|drive)\.google\.com\//.test(url)) throw new Error('That isn’t a Google Drive link. In Drive, use Share › Copy link, then paste it here.');
  try { f = DriveApp.getFileById(fid); } catch (e) { throw new Error('Could not open that link. Check it, and that your account can open the file.'); }
  if (importsTrashed_(f)) throw new Error('That file is in the trash.');
  if (!inImports(f)) { var no = eventFileRefuse_(f, {}); if (no) throw new Error(no.replace(/Link the run of show or script itself\./, 'Link the schedule itself.')); }
  return { f: f, link: true };
}
/** Import events… › a PDF, photo or screenshot (R-103, 2037–2041): Claude copies every game; the page's usual check screen decides what comes in.
 * p = { id } or { url }. Returns { id, name, link, title, rows (IMPORT_HEADERS first), dropped, notes, model, seconds, cost }. */
function apiAiSchedule(p) {
  ownerOnly_(); p = p || {};
  var rd = aiReady_('schedule', ['School Years']), got = aiSchedFile_(p), f = got.f, name = String(f.getName() || '');
  var kind = Core.aiFileKind({ name: name, mime: String(f.getMimeType() || ''), driveId: String(f.getId()) });
  if (kind.how !== 'pdf' && kind.how !== 'image') throw new Error(name + ' isn’t a PDF or a picture. A spreadsheet opens with Open, as before.');
  var no = Core.aiSchedRefuse(name); if (no) throw new Error(no);  // bug-check (2056): never a roster, contacts, an export or a backup, even as a PDF or photo
  var b = aiBlock_(f); if (!b) throw new Error(name + ' isn’t a PDF or a picture.');
  var year = String(rd.S['Active School Year'] || '');
  var students0 = (rd.db.Students || []).map(function (s) { return { first: s['First Name'], last: s['Last Name'] }; });
  var sentName = Core.aiScrubNames([{ t: name.slice(0, 120) }], students0, []).rows[0].t;  // bug-check (2056): a student's name in the file's name never goes
  var parts = [{ type: 'text', text: 'School year ' + Core.aiYearText(year) + '. The file: ' + sentName + '.' }, b.block, { type: 'text', text: 'Copy every game on this schedule.' }];
  var r = aiAsk_('schedule', rd, Core.AI_SCHED_RULES, parts, Core.AI_SCHED_SCHEMA, (b.block.type === 'image' ? 'a picture' : 'a PDF'));
  var data = r.data, games = Array.isArray(data.games) ? data.games : [];
  if (!games.length) throw new Error('Claude found no games in ' + name + '. Is it the schedule?');
  // 2049: no student's name comes back (a "Senior Night: …" note), no phone or email cell reaches the page
  var students = (rd.db.Students || []).map(function (s) { return { first: s['First Name'], last: s['Last Name'] }; });
  var clean = Core.aiScrubNames(games.filter(function (g) { return g && typeof g === 'object'; }).map(function (g) { return { date: g.date, time: g.time, opponent: g.opponent, home_away: g.home_away, venue: g.venue, level: g.level, note: g.note, unsure: g.unsure }; }),
    students, (rd.db.Sponsors || []).map(function (x) { return x.Name; }));
  var cs = Core.scrubImportRows(Core.aiScheduleRows({ games: clean.rows }, {}));
  var title = Core.aiScrubNames([{ t: String(data.title || '').slice(0, 120) }], students, []).rows[0].t;
  return { id: String(f.getId()), name: name, link: got.link, title: title, rows: cs.rows, dropped: cs.dropped, notes: b.note ? [b.note] : [], scrubbed: clean.hits,
    model: Core.aiModelLabel(rd.model), seconds: Math.round(r.secs), cost: Core.aiCost(r.usage, rd.model) };
}
/** Ad copy… › From an email… (R-102, 2042, 2043): p = { text } (the pasted email) or { data, mime, name } (its Word file, PDF or text file),
 * or { text, cut: 15 } for Make a :15 cut. Students' names leave the text before it goes and after it comes back (2049). Returns { text, length, sponsor, note, model, seconds, cost, scrubbed }. */
function apiAiAdCopy(p) {
  ownerOnly_(); p = p || {};
  var rd = aiReady_('adcopy'), students = (rd.db.Students || []).map(function (s) { return { first: s['First Name'], last: s['Last Name'] }; }), keep = (rd.db.Sponsors || []).map(function (x) { return x.Name; });
  var scrub = function (t) { return Core.aiScrubNames([{ t: String(t || '') }], students, keep); };
  var parts = [], hits = 0, cut = +p.cut || 0, label = '';
  if (p.data) {
    var bytes = Utilities.base64Decode(String(p.data)); if (bytes.length > Core.EVENT_FILE_MAX) throw new Error('That file is over 10 MB.');
    var mime = String(p.mime || ''), fname = String(p.name || 'attachment').slice(0, 120), blob = Utilities.newBlob(bytes, mime, fname);
    if (mime === 'application/pdf' || /\.pdf$/i.test(fname)) { parts.push({ type: 'text', text: 'The email\'s attachment, a PDF:' }, { type: 'document', source: { type: 'base64', media_type: 'application/pdf', data: Utilities.base64Encode(bytes) } }); label = 'a PDF'; }
    else {
      var t0 = ''; try { t0 = /wordprocessingml/.test(mime) || /\.docx$/i.test(fname) ? aiDocxText_(blob) : /^text\//.test(mime) || /\.(txt|eml)$/i.test(fname) ? blob.getDataAsString() : ''; } catch (e) { t0 = ''; }
      if (!t0) throw new Error('Use a Word .docx, a PDF or a text file, or paste the email.');
      var s0 = scrub(aiCap_(t0)); hits += s0.hits; parts.push({ type: 'text', text: 'THE ATTACHMENT (' + scrub(fname).rows[0].t + '):\n' + s0.rows[0].t }); label = 'a file';
    }
  } else {
    var t = String(p.text || '').replace(/\r\n?/g, '\n').trim();
    if (!t) throw new Error(cut ? 'There is no read to cut yet.' : 'Paste the email first.');
    var s1 = scrub(aiCap_(t)); hits += s1.hits;
    parts.push({ type: 'text', text: (cut ? 'THE READ:\n' : 'THE EMAIL:\n') + s1.rows[0].t }); label = cut ? 'a :' + cut + ' cut' : 'an email';
  }
  if (cut) parts.push({ type: 'text', text: 'Make a cut that runs about :' + cut + ' read aloud: at most ' + Core.adCutWords(cut) + ' words.' });
  else parts.push({ type: 'text', text: 'Take out the read.' });
  var r = aiAsk_('adcopy', rd, cut ? Core.AI_ADCUT_RULES : Core.AI_ADCOPY_RULES, parts, Core.AI_ADCOPY_SCHEMA, label, 4000);
  var back = scrub(Core.aiAdCopyText(r.data)), text = back.rows[0].t; hits += back.hits;
  var note = scrub(String(r.data.note || '').slice(0, 300)).rows[0].t;
  if (!text) throw new Error(note ? 'No read found: ' + note : 'Claude found no read in it. Paste the part with the words the PA reads.');
  return { text: text, length: Core.adReadLength(text), sponsor: scrub(String(r.data.sponsor || '').slice(0, 120)).rows[0].t, note: note, cut: cut,
    model: Core.aiModelLabel(rd.model), seconds: Math.round(r.secs), cost: Core.aiCost(r.usage, rd.model), scrubbed: hits };
}

/** 2.107.0 (R-123 part 3, 2621): Shorten… in Edit rows: one shorter name for one printed row. Names of students are scrubbed both ways (aiScrubNames). */
function apiAiShortName(p) {
  ownerOnly_(); p = p || {};
  var full = String(p.name || '').replace(/\s+/g, ' ').trim().slice(0, 120);
  if (!full) throw new Error('There is no name to shorten.');
  var rd = aiReady_('rundown'), students = (rd.db.Students || []).map(function (s) { return { first: s['First Name'], last: s['Last Name'] }; }), keep = (rd.db.Sponsors || []).map(function (x) { return x.Name; });
  var scrub = function (t) { return Core.aiScrubNames([{ t: String(t || '') }], students, keep); };
  var s0 = scrub(full), sent = s0.rows[0].t;
  var r = aiAsk_('rundown', rd, Core.AI_SHORT_RULES, [{ type: 'text', text: 'THE LINE:\n' + sent }], Core.AI_SHORT_SCHEMA, 'shorten a name', 300);
  var back = scrub(Core.aiShortNameText(r.data, full)), name = back.rows[0].t;
  if (!name) throw new Error('Claude didn’t find a shorter name. Type one in Segment.');
  return { name: name, model: Core.aiModelLabel(rd.model), seconds: Math.round(r.secs), cost: Core.aiCost(r.usage, rd.model), scrubbed: s0.hits + back.hits };
}

/** R-22 part 3b (3479): Polish the words with Claude (Extras › Season in review › Edit the words…). p.lines = [{ id, line }]: the show's lines
 * as the page shows them (numbers and words, never a student field). Every student's name is taken out before sending and again from
 * Claude's answer (aiScrubNames); nothing is saved here: the page shows each suggestion and you press Use, then Save the words. */
function apiAiSeasonLines(p) {
  ownerOnly_(); p = p || {};
  var asked = Core.seasonPolishAsk(p.lines);
  if (!asked.length) throw new Error('There are no lines to polish.');
  var rd = aiReady_('season'), keep = (rd.db.Sponsors || []).map(function (x) { return x.Name; });
  // bug-check: strict (his own words can hold any name): first names, short and lowercase last names, the Scheduling Name's first word
  var students = (rd.db.Students || []).map(function (s) { return { first: s['First Name'], last: s['Last Name'], nick: String(s['Scheduling Name'] || '').trim().split(/\s+/)[0] || '' }; });
  var firsts = (rd.db.Students || []).map(function (s) { return s['First Name']; }).concat((rd.db.Students || []).map(function (s) { return s['Scheduling Name']; }));
  // only the words are scrubbed (an id stays as it is: bug-check), then the first names alone again (a short name "Abu G.")
  var scrub = function (rows) {
    var a = Core.aiScrubNames(rows.map(function (x) { return { t: x.t }; }), students, keep, { strict: true }), b = Core.seasonScrubFirst(a.rows, firsts);
    return { rows: b.rows.map(function (x, i) { return { id: rows[i].id, t: x.t }; }), hits: a.hits + b.hits };
  };
  var s0 = scrub(asked.map(function (x) { return { id: x.id, t: x.line }; })), sent = s0.rows.map(function (x) { return { id: x.id, line: x.t }; });
  var r = aiAsk_('season', rd, Core.AI_SR_RULES, [{ type: 'text', text: 'THE LINES (JSON):\n' + JSON.stringify(sent) }], Core.AI_SR_SCHEMA, 'season lines', 4000);
  var got = Core.seasonPolishBack(r.data, sent), ids = Object.keys(got);
  var back = scrub(ids.map(function (id) { return { id: id, t: got[id] }; })), lines = {};
  back.rows.forEach(function (x) { if (x.t) lines[x.id] = x.t; });
  if (!Object.keys(lines).length) throw new Error('Claude had nothing better to offer. Your lines stay as they are.');
  return { lines: lines, model: Core.aiModelLabel(rd.model), seconds: Math.round(r.secs), cost: Core.aiCost(r.usage, rd.model), scrubbed: s0.hits + back.hits };
}

/** R-158 part 2 (decisions 3076, 3077): Clean up names with Claude… (Library › Schools). p = { estimate: true } → { schools, cost, model } (nothing sent);
 * otherwise one call with the Schools rows only (Core.schoolNamesAsk: names, Also called, mascots, codes, sports; never a student, a game's date
 * or a crew), students' names scrubbed both ways, and Claude's fixes back through Core.schoolNameFixes (his rules). Nothing is saved here: the
 * page applies what he ticks as one change. */
function apiAiSchoolNames(p) {
  ownerOnly_(); p = p || {};
  var rd = aiReady_('schoolNames', ['Schools', 'Lists', 'Campuses', 'Events', 'Event Types']), year = String(rd.S['Active School Year'] || '');
  var M = Core.buildModel(rd.db, { year: year, now: dbNow_().slice(0, 16) }), n = (M.schools || []).length;
  if (!n) throw new Error('There are no schools on the list yet.');
  if (p.estimate) return { schools: n, cost: Core.schoolNamesCost(M, rd.model), model: Core.aiModelLabel(rd.model) };
  var students = (rd.db.Students || []).map(function (s) { return { first: s['First Name'], last: s['Last Name'] }; });
  var keep = []; (M.schools || []).forEach(function (s) { keep.push(s.name, s.mascot, Core.tidyOpponent(s.name)); keep = keep.concat(s.also); });  // bug-check: a clean name (Wilson from "Wilson HS Wilson") stays too  // a school called like a student stays a school
  var sent = Core.aiScrubNames([{ t: JSON.stringify(Core.schoolNamesAsk(M)) }], students, keep);
  var r = aiAsk_('schoolNames', rd, Core.SCHOOL_NAMES_RULES, [{ type: 'text', text: 'THE SCHOOLS (JSON):\n' + sent.rows[0].t }], Core.SCHOOL_NAMES_SCHEMA, 'school names', 8000);
  var fixes = (r.data && Array.isArray(r.data.fixes) ? r.data.fixes : []).filter(function (f) { return f && typeof f === 'object'; }).slice(0, 400);
  // Back: every word scrubbed with no school kept (a student's full name inside a school's name or a reason never survives, verifier);
  // a value that is, whole, one of the list's school words (Wilson from "Wilson HS Wilson") stays a school.
  var whole = {}; keep.forEach(function (k) { k = String(k || '').trim().toLowerCase(); if (k) whole[k] = 1; });
  var back = Core.aiScrubNames(fixes.map(function (f) { return { v: String(f.value || '').slice(0, 120), why: String(f.reason || '').slice(0, 200) }; }), students, []);
  var clean = fixes.map(function (f, i) { var v = String(f.value || '').slice(0, 120).trim(); return { kind: String(f.kind || ''), school: String(f.school || ''), value: whole[v.toLowerCase()] ? v : back.rows[i].v, reason: back.rows[i].why, sure: f.sure === true }; });
  return { plan: Core.schoolNameFixes(M, { fixes: clean }), schools: n, model: Core.aiModelLabel(rd.model), seconds: Math.round(r.secs), cost: Core.aiCost(r.usage, rd.model), scrubbed: sent.hits + back.hits };
}

/** R-147 part 1 (decisions 2892–2907): Ask Claude in Edit rows. p = { event, messages, state }. One /v1/messages call with the assistant's tools;
 * the server never runs a tool and never saves (the page shows each tool use as a card he applies or skips). Past the monthly cap: { capped }, no call.
 * Names go out of his words, the screen's state and Claude's answer (aiScrubNames); one AI Log row per message, never the words. */
function apiAiAssist(p) {
  ownerOnly_(); p = p || {};
  var rd = aiReady_('assist'), now = dbNow_(), cap = Core.assistCapLeft(aiLogRows_(), rd.S, now);
  if (cap.left <= 0) return { capped: true, cap: cap.cap, used: cap.used };
  var students = (rd.db.Students || []).map(function (s) { return { first: s['First Name'], last: s['Last Name'] }; }), keep = (rd.db.Sponsors || []).map(function (x) { return x.Name; });
  var scrub = function (t) { return Core.aiScrubNames([{ t: String(t || '') }], students, keep).rows[0].t; };
  var files = p.where === 'files';  // R-147 part 2: the Files tab has four more of the app's own actions and its own rules
  var msgs = Core.assistHistory(p.messages, Core.ASSIST_TURNS, files ? Core.ASSIST_FILE_TOOLS : Core.ASSIST_TOOLS);
  if (!msgs.length || !msgs[msgs.length - 1].content.some(function (b) { return b.type === 'text'; })) throw new Error('Type what you want to change first.');
  msgs.forEach(function (m) {
    m.content.forEach(function (b) {
      if (b.type === 'text') b.text = m.role === 'user' ? scrub(Core.checkinClean(b.text)) : scrub(b.text);  // emails, phones and links out of his words too
      if (b.type === 'tool_result') b.content = scrub(b.content);
      if (b.type === 'tool_use') b.input = aiAssistScrub_(b.input, scrub);
    });
  });
  var last = msgs[msgs.length - 1];
  last.content = last.content.filter(function (b) { return b.type === 'tool_result'; }).concat([{ type: 'text', text: scrub(Core.assistStateText(p.state)) }], last.content.filter(function (b) { return b.type !== 'tool_result'; }));
  var body = { model: rd.model, max_tokens: 2000, system: [{ type: 'text', text: files ? Core.ASSIST_RULES_FILES : Core.ASSIST_RULES, cache_control: { type: 'ephemeral' } }],
    tools: files ? Core.ASSIST_FILE_TOOLS : Core.ASSIST_TOOLS, tool_choice: { type: 'auto' }, messages: msgs, output_config: { effort: rd.effort } };
  var id = aiCallId_(now), ev0 = String(p.event || '').slice(0, 40), ev = /^[A-Za-z0-9_-]{1,40}$/.test(ev0) ? ev0 : /^usual:/.test(ev0) ? 'template' : '', r;  // bug-check: only a key goes in the AI Log
  try { r = aiFetch_('/messages', body, rd.key); }
  catch (e) { aiLog_({ id: id, now: now, feature: 'assist', model: rd.model, event: ev, seconds: 0, result: 'error', note: String(e.message || e) }); throw e; }
  var json = r.json || {}, usage = json.usage || {}, fail = '';
  if (r.code !== 200) fail = aiFriendly_(r);
  else if (json.stop_reason === 'refusal') fail = 'Claude declined to answer that.';
  aiLog_({ id: id, now: now, feature: 'assist', model: rd.model, event: ev, seconds: r.secs, usage: usage, result: fail ? 'error' : 'ok', note: fail || 'a message, ' + rd.effort });
  if (fail) throw new Error(fail);
  var text = '', uses = [];
  (json.content || []).forEach(function (c) {
    if (c.type === 'text') text += c.text;
    if (c.type === 'tool_use' && Core.ASSIST_KINDS[c.name] && (files ? Core.ASSIST_FILE_TOOLS : Core.ASSIST_TOOLS).some(function (x) { return x.name === c.name; })) uses.push({ id: String(c.id), name: String(c.name), input: aiAssistScrub_(c.input, scrub) });
  });
  if (json.stop_reason === 'max_tokens' && !uses.length) text += (text ? ' ' : '') + '(Claude ran out of room. Ask for fewer changes at a time.)';
  var cost = Core.aiCost(usage, rd.model);
  return { text: scrub(text).slice(0, 4000), toolUses: uses.slice(0, 40), model: Core.aiModelLabel(rd.model), seconds: Math.round(r.secs), cost: cost, cap: cap.cap, used: Math.round((cap.used + cost) * 10000) / 10000 };
}
/** Names out of every string in a tool use's input (one level of objects: change_row's changes). */
function aiAssistScrub_(input, scrub) {
  var out = {}; input = input && typeof input === 'object' && !Array.isArray(input) ? input : {};
  var ok = { row: 1, after: 1, file: 1, name: 1, changes: 1, window: 1, when: 1, kind: 1 }; Object.keys(Core.ASSIST_TOOLS[1].input_schema.properties.changes.properties).forEach(function (k) { ok[k] = 1; });  // R-108 part 2: remember_video's kind
  Object.keys(input).slice(0, 20).forEach(function (k) {
    var v = input[k]; if (!ok[k]) return;  // bug-check: only the tools' own keys (a key is never a name)
    if (typeof v === 'string') out[k] = scrub(v).slice(0, 300);
    else if (typeof v === 'number') out[k] = v;
    else if (v && typeof v === 'object' && !Array.isArray(v)) out[k] = aiAssistScrub_(v, scrub);
  });
  return out;
}

/* ---------- R-166 part 3 (decisions 2944–2948): Claude and training */
/** The training part of the model the server needs (the plan and the notes; no events, no students). */
function aiTrainModel_(db, S) {
  return { year: String(S['Active School Year'] || ''), training: Core.trainingRows(db), notes: Core.noteList(db), eventByKey: {} };
}
/** Names out of every string in a tool use's input (lists of strings too), only the training tools' own keys. */
function aiTrainScrub_(input, scrub) {
  var out = {}, props = {}; input = input && typeof input === 'object' && !Array.isArray(input) ? input : {};
  Core.TRAIN_YEAR_TOOLS.forEach(function (t) { Object.keys(t.input_schema.properties).forEach(function (k) { props[k] = 1; }); });
  Object.keys(input).slice(0, 20).forEach(function (k) {
    var v = input[k]; if (!props[k]) return;
    if (typeof v === 'string') out[k] = scrub(v).slice(0, 2000);
    else if (typeof v === 'number') out[k] = v;
    else if (Array.isArray(v)) out[k] = v.slice(0, 12).filter(function (x) { return typeof x === 'string'; }).map(function (x) { return scrub(x).slice(0, 300); });
  });
  return out;
}
/** A PowerPoint .pptx file's text, slide by slide (its words only). */
function aiPptxText_(blob) {
  var parts = Utilities.unzip(blob.setContentType('application/zip')), slides = [];
  parts.forEach(function (x) { var m = /^ppt\/slides\/slide(\d+)\.xml$/.exec(x.getName()); if (m) slides.push({ n: +m[1], x: x }); });
  if (!slides.length) throw new Error('not a PowerPoint .pptx file');
  return slides.sort(function (a, b) { return a.n - b.n; }).map(function (s) {
    var words = []; String(s.x.getDataAsString('UTF-8')).replace(/<a:t>([^<]*)<\/a:t>/g, function (m, t) { words.push(t.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&apos;/g, '\'').replace(/&amp;/g, '&')); return m; });
    return 'SLIDE ' + s.n + ': ' + words.join(' ');
  }).join('\n');
}
/** One training material as Claude reads it (2945): a Google Doc, Slides or Sheet, a PowerPoint, a Word file, a PDF or text. Pictures never (2944). */
function aiTrainMaterial_(id, title) {
  var file = DriveApp.getFileById(id), mime = String(file.getMimeType() || ''), name = String(file.getName() || title || '');
  if (/^image\//.test(mime) || /\.(heic|heif)$/i.test(name)) return null;
  var no = eventFileRefuse_(file, {}); if (no) throw new Error(no);
  if (mime === 'application/vnd.google-apps.presentation') return { text: aiCap_(aiDocText_(id)) };  // Drive's text export reads Slides too
  if (/presentationml/.test(mime) || /\.pptx$/i.test(name)) return { text: aiCap_(aiPptxText_(file.getBlob())) };
  return aiFileContent_({ driveId: id, name: name });
}
/** Draft with Claude (2945): a session's deck from its agenda (never Leads), materials and notes (never a note on a student). Nothing is saved:
 * the page opens Edit slides with the draft. p = { session }. → { slides, note, counts, read, unread, model, seconds, cost, scrubbed }. */
function apiAiTrainDeck(p) {
  ownerOnly_(); p = p || {};
  var rd = aiReady_('trainDeck', ['Training Sessions', 'Training Items', 'Scratch Pad']), M = aiTrainModel_(rd.db, rd.S);
  var s = Core.trainingPlan(M, M.year).filter(function (x) { return x.key === String(p.session || ''); })[0];
  if (!s) throw new Error('That session isn’t in this school year’s plan any more. Reload the app.');
  var students = (rd.db.Students || []).map(function (x) { return { first: x['First Name'], last: x['Last Name'] }; }), keep = (rd.db.Sponsors || []).map(function (x) { return x.Name; });
  var hits = 0, scrub = function (t) { var r = Core.aiScrubNames([{ t: Core.trainClean(t) }], students, keep); hits += r.hits; return r.rows[0].t; };  // bug-check: emails, phones and links out too
  var notes = Core.trainingNotes(M, s), parts = [{ type: 'text', text: scrub(Core.trainSendText(s, notes, false)) }], read = 0, unread = [];
  s.materials.slice(0, 6).forEach(function (x) {
    var L = Core.trainingLink(x.link), id = Core.driveFileId(x.link), c = null;
    if (!L.ok || !id || L.kind === 'Folder' || L.kind === 'Form') { unread.push(x.title || L.kind || 'a material'); return; }
    try { c = aiTrainMaterial_(id, x.title); } catch (e) { c = null; }
    if (!c) { unread.push(x.title || 'a material'); return; }
    var head = 'MATERIAL: ' + scrub(x.title || 'untitled');
    if (c.text) parts.push({ type: 'text', text: head + '\n' + scrub(c.text) }); else { parts.push({ type: 'text', text: head + ' (' + (c.label || 'a file') + '):' }, c.block); }
    read++;
  });
  if (s.materials.length > 6) unread.push(plural_(s.materials.length - 6, 'more material'));
  parts.push({ type: 'text', text: 'Write the deck for this session.' });
  var r = aiAsk_('trainDeck', rd, Core.TRAIN_DECK_RULES, parts, Core.TRAIN_DECK_SCHEMA, 'a deck, ' + read + ' material' + (read === 1 ? '' : 's'), 12000);
  var raw = Array.isArray(r.data.slides) ? r.data.slides.filter(function (x) { return x && typeof x === 'object'; }) : [];
  var back = Core.aiScrubNames(raw.map(function (x) { return { title: String(x.title || ''), points: (Array.isArray(x.points) ? x.points : []).map(String).join('\n'), notes: String(x.notes || '') }; }), students, keep);
  hits += back.hits;
  var clean = { slides: raw.map(function (x, i) { var b = back.rows[i]; return { layout: x.layout, title: Core.trainClean(b.title), points: Core.trainClean(b.points).split('\n'), notes: Core.trainClean(b.notes) }; }) };
  var slides = Core.trainDeckDraft(clean, s.slides);
  if (!slides.length) throw new Error('Claude wrote no slides. Add an agenda or a material to the session, then try again.');
  return { slides: slides, note: scrub(String(r.data.note || '').slice(0, 300)), counts: Core.trainSendCounts(s, notes), read: read, unread: unread,
    model: Core.aiModelLabel(rd.model), seconds: Math.round(r.secs), cost: Core.aiCost(r.usage, rd.model), scrubbed: hits };
}
/** Draft next year's training (2946–2948): Claude reads next year's copy of the plan (keys, never Leads) and this year's notes, and proposes
 * changes with TRAIN_YEAR_TOOLS; the server answers each tool use from a copy (Core.trainYearStep), at most TRAIN_YEAR_STEPS calls, and never
 * saves. Changes already proposed are kept when a later call fails or time runs short (Google stops a run at six minutes). Estimated over $3: { ask, dollars } until p.ok. → { cards, summary, steps, counts, model, seconds, cost, estimate }. One AI Log row per call. */
function apiAiTrainYear(p) {
  ownerOnly_(); p = p || {};
  var rd = aiReady_('trainYear', ['Training Sessions', 'Training Items', 'Scratch Pad']), M = aiTrainModel_(rd.db, rd.S), year = M.year;
  if (!Core.trainDraftState(rd.S, year)) throw new Error('Draft next year’s training starts after the roll-over copies the plan into the new school year.');
  var plan = Core.trainingPlan(M, year); if (!plan.length) throw new Error('The ' + year + ' plan has no sessions to look at.');
  var m = /^(\d{4})-(\d{4})$/.exec(year), prev = m ? (+m[1] - 1) + '-' + (+m[2] - 1) : '', before = prev ? Core.trainingPlan(M, prev) : [];
  var lc = function (t) { return String(t || '').replace(/\s+/g, ' ').trim().toLowerCase(); };
  var notesOf = function (s) {
    var was = before.filter(function (x) { return lc(x.name) === lc(s.name); })[0], seen = {}, out = [];
    (was ? Core.trainingNotes(M, was) : []).concat(Core.trainingNotes(M, s)).forEach(function (n) { if (!seen[n.key]) { seen[n.key] = 1; out.push(n); } });
    return out;
  };
  var students = (rd.db.Students || []).map(function (x) { return { first: x['First Name'], last: x['Last Name'] }; }), keep = (rd.db.Sponsors || []).map(function (x) { return x.Name; });
  var scrub = function (t) { return Core.aiScrubNames([{ t: Core.trainClean(t) }], students, keep).rows[0].t; };  // bug-check: emails, phones and links out too
  var nNotes = 0, text = plan.map(function (s) { var ns = notesOf(s); nNotes += Core.trainSendCounts(s, ns).notes; return Core.trainSendText(s, ns, true); }).join('\n\n');
  text = scrub('Next school year: ' + year + '. The plan, copied from ' + (prev || 'this year') + ', with his notes:\n\n' + text);
  var est = Core.trainYearEstimate(text.length, rd.model);
  if (est.ask && !p.ok) return { ask: true, dollars: est.dollars };
  var V = Core.trainYearCopy(plan), msgs = [{ role: 'user', content: [{ type: 'text', text: text }] }], cards = [], made = 0, cost = 0, secs = 0, steps = 0, summary = '', t0 = Date.now();
  while (steps < Core.TRAIN_YEAR_STEPS) {
    if (steps && Date.now() - t0 > TRAIN_YEAR_MS_) { summary = 'Claude stopped after ' + steps + ' steps, out of time.'; break; }
    steps++;
    var body = { model: rd.model, max_tokens: 6000, system: [{ type: 'text', text: Core.TRAIN_YEAR_RULES, cache_control: { type: 'ephemeral' } }],
      tools: Core.TRAIN_YEAR_TOOLS, tool_choice: { type: 'auto' }, messages: msgs, output_config: { effort: rd.effort } };
    var now = dbNow_(), id = aiCallId_(now), r;
    try { r = aiFetch_('/messages', body, rd.key); }
    catch (e) { aiLog_({ id: id, now: now, feature: 'trainYear', model: rd.model, seconds: 0, result: 'error', note: String(e.message || e) }); if (!cards.length) throw e; summary = 'Claude stopped early: ' + (e.message || e); break; }
    var json = r.json || {}, usage = json.usage || {}, fail = '';
    if (r.code !== 200) fail = aiFriendly_(r);
    else if (json.stop_reason === 'refusal') fail = 'Claude declined to answer that.';
    else if (json.stop_reason === 'max_tokens') fail = 'Claude ran out of room before it finished. Set Effort to Medium in Settings › General › AI (Claude) and try again.';
    aiLog_({ id: id, now: now, feature: 'trainYear', model: rd.model, seconds: r.secs, usage: usage, result: fail ? 'error' : 'ok', note: fail || 'step ' + steps + ', ' + rd.effort });
    cost += Core.aiCost(usage, rd.model); secs += +r.secs || 0;
    if (fail) { if (!cards.length) throw new Error(fail); summary = 'Claude stopped early: ' + fail; break; }
    var said = '', uses = [];
    (json.content || []).forEach(function (c) { if (c.type === 'text') said += c.text; if (c.type === 'tool_use') uses.push(c); });
    if (!uses.length || json.stop_reason !== 'tool_use') { summary = said; break; }
    msgs.push({ role: 'assistant', content: json.content });
    msgs.push({ role: 'user', content: uses.map(function (u) {
      var res = Core.TRAIN_YEAR_KINDS[u.name] ? Core.trainYearStep(V, { id: String(u.id), name: String(u.name), input: aiTrainScrub_(u.input, scrub) }, made) : { result: 'Not done: unknown tool.', card: null };
      if (res.made) made++;
      if (res.card && cards.length < 60) cards.push(res.card);
      return { type: 'tool_result', tool_use_id: String(u.id), content: res.result };
    }) });
    if (steps === Core.TRAIN_YEAR_STEPS) summary = 'Claude stopped after ' + steps + ' steps. Press Draft again later for more.';
  }
  var rows = plan.reduce(function (t, s) { return t + s.agenda.length + s.slides.length + s.materials.length; }, 0);
  return { cards: cards, summary: scrub(summary).slice(0, 1500), steps: steps, counts: { sessions: plan.length, rows: rows, notes: nNotes },
    model: Core.aiModelLabel(rd.model), seconds: Math.round(secs), cost: Math.round(cost * 10000) / 10000, estimate: est.dollars };
}

/* ---------- files */
/** One event file as Claude reads it: { text } or { block, label }, with a note when it was changed on the way (a shrunk photo). */
function aiFileContent_(f) {
  var file = DriveApp.getFileById(f.driveId), mime = String(file.getMimeType() || ''), name = String(file.getName() || f.name);
  var no = eventFileRefuse_(file, {}); if (no) throw new Error(no);  // 2.77.0 bug-check (2014): never the app's own files (a roster in PiRaiders Imports, a backup)
  var office = Core.officeKind(mime, name);  // 2.77.0 (R-90, 2005): an Excel or old Word file is read through a temporary Google copy
  if (office === 'sheet') return { text: aiCap_(withGoogleCopy_(file, function (id) { return aiSheetText_(id); })), note: 'read through a Google copy' };
  if (office === 'doc') return { text: aiCap_(withGoogleCopy_(file, function (id) { return aiDocText_(id); })), note: 'read through a Google copy' };
  if (mime === 'application/vnd.google-apps.document') return { text: aiCap_(aiDocText_(f.driveId)) };
  if (mime === 'application/vnd.google-apps.spreadsheet') return { text: aiCap_(aiSheetText_(f.driveId)) };
  if (mime === 'application/pdf') {
    if (file.getSize() > AI_PDF_MAX) throw new Error('over 20 MB');
    return { label: 'a PDF', block: { type: 'document', source: { type: 'base64', media_type: 'application/pdf', data: Utilities.base64Encode(file.getBlob().getBytes()) } } };
  }
  if (/^image\//.test(mime) || /\.(heic|heif)$/i.test(name)) { var im = aiImage_(file, mime); return { label: 'a photo', block: { type: 'image', source: { type: 'base64', media_type: im.mime, data: Utilities.base64Encode(im.blob.getBytes()) } }, note: im.note }; }
  if (mime === 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' || /\.docx$/i.test(name)) return { text: aiCap_(aiDocxText_(file.getBlob())) };
  if (/^text\//.test(mime)) return { text: aiCap_(file.getBlob().getDataAsString()) };
  return null;
}
/** A Google Doc's text through Drive's export (the app's Drive permission: no new permission or starter, 1714). */
function aiDocText_(id) {
  var r = UrlFetchApp.fetch('https://www.googleapis.com/drive/v3/files/' + encodeURIComponent(id) + '/export?mimeType=text%2Fplain', { headers: { Authorization: 'Bearer ' + ScriptApp.getOAuthToken() }, muteHttpExceptions: true });
  if (r.getResponseCode() !== 200) throw new Error('Drive would not export it as text (' + r.getResponseCode() + ')');
  return r.getContentText();
}
function aiCap_(s) { s = String(s || ''); return s.length > AI_TEXT_MAX ? s.slice(0, AI_TEXT_MAX) + '\n…(cut off)' : s; }
/** A Google Sheet as text, one line per row, with [YELLOW] on rows the school marked yellow (what the crew plays). Every visible tab. */
function aiSheetText_(id) {
  var out = [];
  SpreadsheetApp.openById(id).getSheets().forEach(function (sh) {
    if (sh.isSheetHidden && sh.isSheetHidden()) return;
    var rg = sh.getDataRange(), vals = rg.getDisplayValues(), bgs = rg.getBackgrounds();
    out.push('TAB: ' + sh.getName());
    vals.slice(0, 500).forEach(function (r, i) {
      if (!r.some(function (v) { return String(v).trim(); })) return;
      out.push(((bgs[i] || []).some(aiYellow_) ? '[YELLOW] ' : '') + r.join(' | ').replace(/( \| )+$/, ''));
    });
  });
  return out.join('\n');
}
function aiYellow_(hex) {
  var m = /^#?([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i.exec(String(hex || '')); if (!m) return false;
  var r = parseInt(m[1], 16), g = parseInt(m[2], 16), b = parseInt(m[3], 16);
  return r > 200 && g > 190 && b < 170;
}
/** A photo Claude reads: JPG, PNG, WebP or GIF up to 5 MB as is; anything else (HEIC, a big phone photo) as Drive's 1600 px preview. */
function aiImage_(file, mime) {
  if (['image/jpeg', 'image/png', 'image/webp', 'image/gif'].indexOf(mime) >= 0 && file.getSize() <= 5 * 1024 * 1024) return { blob: file.getBlob(), mime: mime, note: '' };
  var token = ScriptApp.getOAuthToken();
  var meta = UrlFetchApp.fetch('https://www.googleapis.com/drive/v3/files/' + file.getId() + '?fields=thumbnailLink', { headers: { Authorization: 'Bearer ' + token }, muteHttpExceptions: true });
  var link = ''; try { link = String(JSON.parse(meta.getContentText() || '{}').thumbnailLink || '').replace(/=s\d+$/, '=s1600'); } catch (e) { link = ''; }
  if (!link) throw new Error('Drive has no preview of this photo yet; try again in a minute, or save it as a JPG');
  return { blob: UrlFetchApp.fetch(link, { headers: { Authorization: 'Bearer ' + token } }).getBlob(), mime: 'image/jpeg', note: 'sent as Drive’s smaller preview' };
}
/** A Word .docx file's text (its paragraphs), without converting it in Drive. */
function aiDocxText_(blob) {
  var parts = Utilities.unzip(blob.setContentType('application/zip'));
  var doc = parts.filter(function (x) { return x.getName() === 'word/document.xml'; })[0];
  if (!doc) throw new Error('not a Word .docx file');
  return doc.getDataAsString('UTF-8').split(/<\/w:p>/).map(function (x) {
    return x.replace(/<w:tab\/>/g, '\t').replace(/<w:br\/>/g, '\n').replace(/<[^>]+>/g, '')
      .replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&apos;/g, '\'').replace(/&#(\d+);/g, function (m, n) { return String.fromCharCode(+n); }).replace(/&amp;/g, '&');
  }).join('\n').replace(/\n{3,}/g, '\n\n');
}

/* ---------- the call */
/** One call to Claude's API, retried on a busy or overloaded answer (429, 529, 5xx). { code, json, secs, err }. Never logs the key. */
function aiFetch_(path, body, key) {
  var params = { method: body ? 'post' : 'get', muteHttpExceptions: true, contentType: 'application/json', headers: { 'x-api-key': key, 'anthropic-version': AI_API_VERSION } };
  if (body) params.payload = JSON.stringify(body);
  var t0 = Date.now(), res = null, code = 0, json = {}, tries = 0;
  while (true) {
    try { res = UrlFetchApp.fetch(AI_API + path, params); }
    catch (e) {
      var m = String(e && e.message || e);
      if (/timeout|timed out/i.test(m)) throw new Error('Claude took too long to answer. Set Effort to Medium in Settings › General › AI (Claude) and try again.');
      throw new Error('Could not reach Claude (' + m.replace(/sk-ant-[A-Za-z0-9_\-]+/g, '…') + ').');
    }
    code = res.getResponseCode();
    try { json = JSON.parse(res.getContentText() || '{}'); } catch (e2) { json = {}; }
    if ((code === 429 || code === 529 || code >= 500) && tries < 2) { tries++; Utilities.sleep(2000 * tries); continue; }
    break;
  }
  return { code: code, json: json, secs: (Date.now() - t0) / 1000, err: json && json.error ? String(json.error.message || '') : '' };
}
function aiFriendly_(r) {
  var e = String(r.err || '').slice(0, 200);
  if (/credit balance/i.test(e)) return 'Your Claude account is out of credit. Add some in the Claude Console › Billing.';
  if (r.code === 401) return 'Claude rejected the key (it was removed, or mistyped). Paste a new one in Settings › General › AI (Claude).';
  if (r.code === 403) return 'The key isn’t allowed to do this: ' + e;
  if (r.code === 404) return 'Claude doesn’t know that model. Pick another in Settings › General › AI (Claude).';
  if (r.code === 413) return 'The files are too big to send together. Pick fewer, or a smaller PDF.';
  if (r.code === 429) return 'Too many calls just now (or your spend limit). Wait a minute and try again.';
  if (r.code === 529 || r.code >= 500) return 'Claude is busy right now. Try again in a few minutes.';
  return 'Claude said no (' + r.code + '): ' + e;
}

/* ---------- the AI Log tab */
function aiCallId_(at) { return 'AI' + String(at).replace(/\D/g, '').slice(2, 14) + Math.floor(Math.random() * 900 + 100); }
function aiLog_(o) { try { dbAppendLog_([Core.aiLogRow(o)], Core.AI_LOG_TABLE); } catch (e) { console.error('AI Log write failed: ' + e.message); } }
function aiLogRows_() { try { return dbRead_([Core.AI_LOG_TABLE])[Core.AI_LOG_TABLE] || []; } catch (e) { return []; } }
function aiLogPublic_(r) { return { when: String(r.When || ''), feature: String(r.Feature || ''), model: Core.aiModelLabel(r.Model), seconds: +r.Seconds || 0, cost: +r.Cost || 0, result: String(r.Result || ''), note: String(r.Note || '') }; }
/** This month's totals for the weekly email (nothing when the tab is empty). */
function aiMonthTotals_() { try { return Core.aiMonth(aiLogRows_(), dbNow_()); } catch (e) { return null; } }

/* ---------- 2.80.0 (R-104, R-105, R-107; decisions 2044–2048): gear photos, receipts, the monthly check-in summary */
/** p: { photos: [{ data (base64 JPEG the page shrank), mime }], keep } → { items: Claude's list, files: [{ id, name }] by photo, where, model, seconds, cost }.
 * keep (Keep the photos on the items): once Claude has answered, each photo is saved in PiRaiders › Inventory › Added from photos, and the
 * page puts it on the items you add from it; Add files it in each new item's folder (apiInvGearFile, 2.81.1). Without keep, nothing is saved. */
function apiAiGear(p) {
  ownerOnly_(); p = p || {};
  var photos = Array.isArray(p.photos) ? p.photos.slice(0, 10) : [], total = 0;
  if (!photos.length) throw new Error('Pick one photo or more.');
  var rd = aiReady_('gear'), parts = [];
  photos.forEach(function (ph, i) {
    var mime = String(ph && ph.mime || ''), data = String(ph && ph.data || '');
    if (['image/jpeg', 'image/png', 'image/webp'].indexOf(mime) < 0 || !data) throw new Error('Photo ' + (i + 1) + ' isn’t a JPG or PNG.');
    total += data.length; if (total > AI_SEND_MAX) throw new Error('The photos are too big to send together. Pick fewer.');
    parts.push({ type: 'text', text: 'Photo ' + (i + 1) + ':' }, { type: 'image', source: { type: 'base64', media_type: mime, data: data } });
  });
  parts.push({ type: 'text', text: 'List the gear in these ' + photos.length + ' photo' + (photos.length === 1 ? '' : 's') + '.' });
  var r = aiAsk_('gear', rd, Core.AI_GEAR_RULES, parts, Core.AI_GEAR_SCHEMA, photos.length + ' photo' + (photos.length === 1 ? '' : 's'), 8000);
  var files = [], where = '', stamp = dbNow_().slice(0, 16).replace('T', ' ').replace(':', '');
  if (p.keep) {
    try {
      var place = invReceiptFolder_(rd.S, 'Added from photos'); where = place.where;
      photos.forEach(function (ph, i) { var f = place.folder.createFile(Utilities.newBlob(Utilities.base64Decode(String(ph.data)), String(ph.mime), stamp + ' photo ' + (i + 1) + '.jpg')); files.push({ id: f.getId(), name: f.getName() }); });
    } catch (e) { where = ''; files = []; console.warn('Add from photos: not saved: ' + e.message); }
  }
  return { items: Array.isArray(r.data.items) ? r.data.items.slice(0, 200) : [], files: files, where: where, kept: !!p.keep && files.length === photos.length,
    model: Core.aiModelLabel(rd.model), seconds: Math.round(r.secs), cost: Core.aiCost(r.usage, rd.model) };
}
/** 2.81.1 (your Change on 2087, decision 2092): when you press Add, each kept photo is filed in the folder of every new item seen in it
 * (PiRaiders › Inventory › <tag>), named like Add photos… names them. 2.81.2 (your Change on 2092): a shortcut to the photo there, not a copy;
 * the photo stays in Added from photos. p.moves: [{ file, items: [{ key, tag, name }] }] → { files: [{ file, item, id (the photo), shortcutId, name }], failed }.
 * Only a file in Added from photos is touched (a crafted id moves nothing of yours); a photo on no new item stays where it is. */
function apiInvGearFile(p) {
  ownerOnly_(); p = p || {};
  var moves = Array.isArray(p.moves) ? p.moves.slice(0, 10) : [], out = [], failed = 0;
  if (!moves.length) return { files: out, failed: 0 };
  var S = Core.settingsMap(dbRead_(['Settings'])), stamp = dbNow_().slice(0, 16), count = {};
  var place; try { place = invReceiptFolder_(S, 'Added from photos'); } catch (e) { return { files: out, failed: moves.length, message: e.message }; }
  var home = place.folder.getId();
  moves.forEach(function (m) {
    var items = (Array.isArray(m && m.items) ? m.items : []).slice(0, 200).filter(function (x) { return x && String(x.key || ''); });
    if (!items.length) return;
    try {
      var file = DriveApp.getFileById(String(m.file || '')), par = file.getParents(), inHome = false;
      while (par.hasNext()) if (par.next().getId() === home) inHome = true;
      if (!inHome) { failed++; return; }
      var made = 0;
      items.forEach(function (x) {
        var it = { tag: String(x.tag || '').slice(0, 40), name: String(x.name || '').slice(0, 80) };
        try {
          var dest = invPhotoFolder_(S, it), k = Core.invPhotoFolderName(it); count[k] = (count[k] || 0) + 1;
          // 2.81.2 (your Change on 2092): a shortcut to the one photo, named like Add photos… names them; the photo stays in Added from photos (nothing trashed).
          var name = Core.invPhotoFileName(it, stamp, 'jpg', count[k]), sc = invShortcutIn_(dest.folder, String(file.getId()));
          try { sc.setName(name); } catch (e) { /* the shortcut keeps the photo's name */ }
          out.push({ file: String(m.file), item: String(x.key), id: String(file.getId()), shortcutId: String(sc.getId()), name: name }); made++;
        } catch (e) { failed++; }
      });
    } catch (e) { failed++; }
  });
  return { files: out, failed: failed };
}
/** 2.81.2 (2092): the shortcut to a photo in an item's folder, made once (a second Add finds it). */
function invShortcutIn_(folder, id) {
  var it = folder.getFiles();
  while (it.hasNext()) { var g = it.next(); try { if (!importsTrashed_(g) && typeof g.getTargetId === 'function' && String(g.getTargetId() || '') === id) return g; } catch (e) { /* not a shortcut */ } }
  return folder.createShortcut(id);
}
/** A folder in PiRaiders › Inventory (private, like the items' photos): Receipts, or Added from photos. */
function invReceiptFolder_(S, name) {
  name = name || 'Receipts';
  var main = driveMainFolder_(S), base, mine = main && !backupsShared_(main), dl = dlNamed_(S, 'inventory', Core.INV_FOLDER);  // Q-052: Persistent Library › Equipment › Inventory
  if (dl) { var rf = driveChild_(dl.folder, name); return { folder: rf, where: dl.where + ' › ' + rf.getName() }; }
  base = mine ? drivePrivateChild_(main, Core.INV_FOLDER) : drivePrivateChild_(DriveApp.getRootFolder(), 'PiRaiders ' + Core.INV_FOLDER);
  var f = drivePrivateChild_(base, name);
  return { folder: f, where: (mine ? main.getName() + ' › ' + Core.INV_FOLDER : 'My Drive › PiRaiders ' + Core.INV_FOLDER) + ' › ' + f.getName() };
}
/** p: { data (base64), mime, name } → Claude's receipt ({ store, date, lines, unsure }, students' names out) and the saved file { file, fileName, where }. */
function apiAiReceipt(p) {
  ownerOnly_(); p = p || {};
  var mime = String(p.mime || ''), name = String(p.name || 'Receipt').replace(/[\\/:*?"<>|#%]+/g, ' ').slice(0, 100), bytes = Utilities.base64Decode(String(p.data || ''));
  var pdf = mime === 'application/pdf' || /\.pdf$/i.test(name), img = ['image/jpeg', 'image/png', 'image/webp'].indexOf(mime) >= 0;
  if (!pdf && !img) throw new Error('Use a PDF or a photo (JPG or PNG) of the receipt.');
  if (!bytes.length) throw new Error('That file is empty.');
  if (bytes.length > Core.EVENT_FILE_MAX) throw new Error('That file is over 10 MB.');
  var rd = aiReady_('receipt', ['Inventory']), students = (rd.db.Students || []).map(function (s) { return { first: s['First Name'], last: s['Last Name'] }; });
  var block = pdf ? { type: 'document', source: { type: 'base64', media_type: 'application/pdf', data: Utilities.base64Encode(bytes) } } : { type: 'image', source: { type: 'base64', media_type: mime, data: Utilities.base64Encode(bytes) } };
  var r = aiAsk_('receipt', rd, Core.AI_RECEIPT_RULES, [{ type: 'text', text: 'The receipt:' }, block, { type: 'text', text: 'Copy what was bought.' }], Core.AI_RECEIPT_SCHEMA, pdf ? 'a PDF' : 'a photo', 6000);
  var d = r.data || {}, lines = (Array.isArray(d.lines) ? d.lines : []).slice(0, 60).filter(function (l) { return l && typeof l === 'object'; });
  var sc = Core.aiScrubNames(lines.map(function (l) { return { t: String(l.what || '') }; }).concat([{ t: String(d.store || '') }, { t: String(d.unsure || '') }]), students, []);
  lines = lines.map(function (l, i) { return { what: sc.rows[i].t, qty: l.qty, each: l.each }; });
  var out = { store: sc.rows[lines.length].t, date: String(d.date || ''), unsure: sc.rows[lines.length + 1].t, lines: lines };
  var place; try { place = invReceiptFolder_(rd.S); } catch (e) { throw new Error('Read, but the receipt couldn’t be saved in Drive: ' + e.message); }
  var file = place.folder.createFile(Utilities.newBlob(bytes, pdf ? 'application/pdf' : mime, dbNow_().slice(0, 10) + ' ' + name));
  return { receipt: out, file: file.getId(), fileName: file.getName(), where: place.where, model: Core.aiModelLabel(rd.model), seconds: Math.round(r.secs), cost: Core.aiCost(r.usage, rd.model), scrubbed: sc.hits };
}
/** The month's check-in summary: made, saved in Settings › Check-in Summaries, returned. Fewer than 3 answers = no call ({ few }). */
function aiCheckinMake_(month) {
  var rd = aiReady_('checkin', ['Self Reports']), S = rd.S, year = String(S['Active School Year'] || '');
  if (!/^\d{4}-\d{2}$/.test(String(month || ''))) throw new Error('Pick a month.');
  // 2.81.0 (R-111, your Change on 2065–2067): only answers new or changed since the summaries already made (this one, when made again, doesn't count).
  var m = Core.checkinNew(rd.db, year, S, month, month), entry;
  if (m.answers.length < Core.CHECKIN_SUM_MIN) entry = { at: dbNow_().slice(0, 16), n: m.answers.length, few: true, wants: m.wants };  // too few: they wait for the next one (not marked sent)
  else {
    var students = (rd.db.Students || []).map(function (s) { return { first: s['First Name'], last: s['Last Name'] }; });
    var sc = Core.aiScrubNames(m.answers.map(function (a) { return { t: a }; }), students, []);  // 2.81.0 (your Skip on 2068): the earlier name rule (full names and longer last names)
    var text = sc.rows.map(function (x, i) { return (i + 1) + '. ' + x.t; }).join('\n');
    var r = aiAsk_('checkin', rd, Core.AI_CHECKIN_RULES, [{ type: 'text', text: 'THE ANSWERS (new or changed since the last summary, through ' + Core.fmtMonth(month) + ', ' + m.answers.length + '):\n' + text }], Core.AI_CHECKIN_SCHEMA, m.answers.length + ' answers', 3000);
    var back = Core.aiScrubNames(Core.aiCheckinPoints(r.data).map(function (x) { return { t: x }; }), students, []);
    entry = { at: dbNow_().slice(0, 16), n: m.answers.length, points: back.rows.map(function (x) { return Core.checkinClean(x.t); }).filter(Boolean), wants: m.wants, sent: m.hashes };
  }
  var lock = dbLock_(30000);
  try { var db = dbRead_(['Settings']), v = Core.checkinSummaryValue(Core.settingsMap(db), month, entry); dbSetting_(db, Core.CHECKIN_SUM_KEY, v); dbWrite_(db, ['Settings']); SpreadsheetApp.flush(); }  // no revision bump: the page never edits this row
  finally { lock.releaseLock(); }
  return { month: month, entry: entry, value: v };
}
/** People › Check-in › Make it now. p: { month } (blank = last month). */
function apiAiCheckin(p) {
  ownerOnly_(); p = p || {};
  var S = Core.settingsMap(dbRead_(['Settings']));
  if (!Core.aiOptions(S).checkin) throw new Error('The check-in summary is off. Switch it on in Settings › General › AI (Claude), then Save to Sheet.');
  var now = dbNow_(), y = +now.slice(0, 4), mo = +now.slice(5, 7) - 1; if (!mo) { y--; mo = 12; }
  return aiCheckinMake_(String(p.month || '') || (y + '-' + Core.pad(mo)));
}
/** The hourly job: last month's summary, once, when it's on (2047). */
function checkinAuto_() {
  var S = Core.settingsMap(dbRead_(['Settings'])), month = Core.checkinSummaryDue(S, dbNow_());
  if (!month || !aiKey_()) return;
  try { aiCheckinMake_(month); }
  catch (e) {  // tried once: the panel says why and offers Make it now (an hourly retry would log an error every hour)
    var lock = dbLock_(30000);
    try { var db = dbRead_(['Settings']); dbSetting_(db, Core.CHECKIN_SUM_KEY, Core.checkinSummaryValue(Core.settingsMap(db), month, { at: dbNow_().slice(0, 16), error: String(e.message || e).slice(0, 300) })); dbWrite_(db, ['Settings']); }
    finally { lock.releaseLock(); }
    throw e;
  }
}

/** R-109 part 2 (decisions 3050, 3051, 3059): Ask Claude about the N left in Find dates for last year's copies. p = { events: [keys] } (the
 * window's rows with no offer). One call, only on his press: Core.copyDatesAsk (names, types, dates and notes of the events around each copy;
 * never a crew or a student), students' names scrubbed both ways. Nothing is saved here: the page shows the answers unticked (Core.copyDatesMerge
 * drops a date outside the year, past or on a holiday) and saves only what he ticks. */
function apiAiCopyDates(p) {
  ownerOnly_(); p = p || {};
  var keys = (Array.isArray(p.events) ? p.events : []).map(function (k) { return String(k || ''); }).filter(function (k) { return /^[A-Za-z0-9_-]{1,40}$/.test(k); }).slice(0, Core.COPY_ASK_MAX);
  if (!keys.length) throw new Error('Every copy has a suggestion or a date already.');
  var rd = aiReady_('copyDates'), db = dbReadAll_(), M = Core.buildModel(db, { now: dbNow_().slice(0, 16) });
  var ask = Core.copyDatesAsk(M, db, keys);
  if (!ask.copies.length) throw new Error('Every copy has a suggestion or a date already.');
  var students = (db.Students || []).map(function (s) { return { first: s['First Name'], last: s['Last Name'] }; });
  var keep = (db.Sponsors || []).map(function (x) { return x.Name; }); (M.schools || []).forEach(function (s) { keep.push(s.name); keep = keep.concat(s.also || []); });  // a school or sponsor called like a student stays
  var sent = Core.aiScrubNames([{ t: JSON.stringify(ask) }], students, keep);
  var r = aiAsk_('copyDates', rd, Core.COPY_DATES_RULES, [{ type: 'text', text: 'THE COPIES (JSON):\n' + sent.rows[0].t }], Core.COPY_DATES_SCHEMA, 'roll-over dates, ' + ask.copies.length, 4000);
  var want = {}; ask.copies.forEach(function (c) { want[c.event] = 1; });
  var raw = (r.data && Array.isArray(r.data.answers) ? r.data.answers : []).filter(function (a) { return a && typeof a === 'object' && want[String(a.event || '')]; }).slice(0, Core.COPY_ASK_MAX);
  var back = Core.aiScrubNames(raw.map(function (a) { return { why: String(a.reason || '').slice(0, 200), tie: String(a.tied_to || '').slice(0, 120) }; }), students, []);
  var answers = raw.map(function (a, i) { return { event: String(a.event), date: String(a.date || '').slice(0, 10), tied_to: back.rows[i].tie, reason: back.rows[i].why }; });
  return { answers: answers, asked: ask.copies.length, model: Core.aiModelLabel(rd.model), seconds: Math.round(r.secs), cost: Core.aiCost(r.usage, rd.model), scrubbed: sent.hits + back.hits };
}

/* ---------- R-94 part 3 (decisions 3497, 3498): Check with Claude on a board picture. Only a recurring button's picture or a sponsor's ad
 * (every row of the button carries the Sponsor Key of a sponsor on file); never an event's own pictures, never a video. The rule
 * (Core.boardLookRefuse) is checked on the Sheet's rows, never the page's word, before anything is fetched from Drive or sent to Claude. */
var BOARD_LOOK_SEND_MAX = 5000000;  // Claude takes one picture of up to 5 MB
/** p: { from: 'season', key (Button Key) } or { from: 'event', event, key (a File Key of the button) } → { refuse, row, label, size }. */
function boardLookRow_(db, p) {
  var from = String(p.from || ''), key = String(p.key || ''), rows = [], label = '', boardKey = '';
  if (from === 'season') {
    var b = (db['Board Buttons'] || []).filter(function (r) { return String(r['Button Key']) === key; })[0];
    if (!b) throw new Error('That recurring media isn’t in the Sheet any more. Save, then try again.');
    rows = [b]; label = String(b.Label || b.Name || ''); boardKey = String(b['Board Key'] || '');
  } else if (from === 'event') {
    var evKey = String(p.event || ''), one = (db['Event Files'] || []).filter(function (r) { return String(r['File Key']) === key && String(r['Event Key']) === evKey; })[0];
    if (!one || Core.fileKind(one.Kind) !== 'Board') throw new Error('That media isn’t on the event any more. Save, then try again.');
    var lab = function (r) { return Core.norm(String(r.Button || '') || String(r.Name || '')); }, want = lab(one);
    rows = (db['Event Files'] || []).filter(function (r) { return String(r['Event Key']) === evKey && Core.fileKind(r.Kind) === 'Board' && (want ? lab(r) === want : String(r['File Key']) === key); });  // the whole button, as boardWork groups it
    label = String(one.Button || one.Name || '');
    var ev = (db.Events || []).filter(function (r) { return String(r['Event Key']) === evKey; })[0]; boardKey = String(ev && ev.Board || '');
  }
  var refuse = Core.boardLookRefuse(from, rows, (db.Sponsors || []).map(function (s) { return s['Sponsor Key']; }));
  var bd = (db.Boards || []).filter(function (r) { return String(r['Board Key']) === boardKey; })[0];
  return { refuse: refuse, row: rows[0] || null, label: label, size: bd && String(bd.Kind || 'Board') === 'Board' ? Core.boardSize(bd) : null };
}
function boardLookDb_() { return dbRead_(['Settings', 'Events', 'Event Files', 'Board Buttons', 'Boards', 'Sponsors', 'Students']); }
/** Step 1: p as boardLookRow_ → { data (base64), mime, name, size }: the picture's bytes, for the page to draw at the board's size. */
function apiBoardLookGet(p) {
  ownerOnly_(); p = p || {};
  var db = boardLookDb_(), O = Core.aiOptions(Core.settingsMap(db));
  if (!O.on || !O.boardLook) throw new Error('Check with Claude is turned off in Settings › General › AI (Claude).');
  var x = boardLookRow_(db, p); if (x.refuse) throw new Error(x.refuse);
  var name = String(x.row.Name || x.label || 'That picture'), f;
  try { f = DriveApp.getFileById(String(x.row['Drive ID'])); } catch (e) { throw new Error(name + ' can’t be opened (deleted, or no longer shared with you).'); }
  if (importsTrashed_(f)) throw new Error(name + ' is in Drive’s trash.');
  var mime = String(f.getMimeType() || '').toLowerCase();
  if (Core.BOARD_FIT_DRAWS.indexOf(mime) < 0) throw new Error(name + ' isn’t a picture Claude can read (JPG, PNG, GIF, WebP or BMP).');
  var n = Number(f.getSize()) || 0;
  if (n > Core.BOARD_FIT_MAX) throw new Error(name + ' is too big to check here (' + Math.round(n / 1048576) + ' MB; up to ' + Math.round(Core.BOARD_FIT_MAX / 1048576) + ' MB).');
  return { data: Utilities.base64Encode(f.getBlob().getBytes()), mime: mime, name: name, size: x.size };
}
/** Step 2: p as boardLookRow_ plus data (the JPG the page drew at the board's size, base64) → { findings: [{ kind, words, where }], model,
 * seconds, cost, scrubbed }. Nothing is saved but one AI Log row (no content). Students' names are taken out of what goes and what comes back. */
function apiAiBoardLook(p) {
  ownerOnly_(); p = p || {};
  var db = boardLookDb_(), x = boardLookRow_(db, p);
  if (x.refuse) throw new Error(x.refuse);  // before any fetch (3498)
  if (String(p.data || '').length > BOARD_LOOK_SEND_MAX) throw new Error('The picture is too big to send to Claude (over 5 MB).');
  boardFitJpg_(p.data);  // a JPG, or a plain stop
  var rd = aiReady_('boardLook', ['Boards']);
  if (!Core.aiOptions(rd.S).boardLook) throw new Error('Check with Claude is turned off in Settings › General › AI (Claude).');
  var students = (db.Students || []).map(function (s) { return { first: s['First Name'], last: s['Last Name'] }; }), keep = (db.Sponsors || []).map(function (s) { return s.Name; });
  var sent = Core.aiScrubNames([{ t: x.label.slice(0, 80) }], students, keep);
  var parts = [{ type: 'text', text: Core.boardLookAsk(sent.rows[0].t, x.size) }, { type: 'image', source: { type: 'base64', media_type: 'image/jpeg', data: String(p.data) } }];
  var r = aiAsk_('boardLook', rd, Core.BOARD_LOOK_RULES, parts, Core.BOARD_LOOK_SCHEMA, 'a picture', 2000);
  var raw = (Array.isArray(r.data.findings) ? r.data.findings : []).filter(function (f) { return f && typeof f === 'object'; }).slice(0, 12);
  var back = Core.aiScrubNames(raw.map(function (f) { return { kind: String(f.kind || ''), words: String(f.words || '').slice(0, 400), where: String(f.where || '').slice(0, 120) }; }), students, keep);
  return { findings: back.rows, model: Core.aiModelLabel(rd.model), seconds: Math.round(r.secs), cost: Core.aiCost(r.usage, rd.model), scrubbed: sent.hits + back.hits };
}

/* ---------- R-114 part 1 (3239–3243): Import with Claude. Only when the app's own rules can't tell what a sent file is, and never a file
 * Core.sendNeverClaude flags. Claude is given (3241): a PDF's first page as Drive's picture of it (3661: the app can't cut a PDF to 3 pages,
 * so it sends less, never more), a photo as it is (shrunk like the other photo features), a Doc's or Word file's first 2,000 characters, a
 * sheet's header and 10 rows, or only the name, type and size; names (aiScrubNames), emails, phones and links come out first. It answers
 * from the fixed list of places and this year's events (Core.sendClaudeOk, 3243). One AI Log row. p = { id } (a file in PiRaiders Imports). */
function apiSendClaude(p) {
  ownerOnly_(); p = p || {};
  var f = sendFile_(p.id), name = String(f.getName() || ''), mime = String(f.getMimeType() || ''), kind = Core.sendFileOf(name, mime);
  var sheet = kind === 'sheet' || kind === 'excel' || kind === 'csv', grid = sheet ? sendGrid_(f) : [];
  var never = Core.sendNeverClaude(name, grid[0] || []); if (never) throw new Error(never + ', so it never goes to Claude. Pick where it goes yourself.');
  var rd = aiReady_('send'), db = dbReadAll_(), M = Core.buildModel(db, { now: dbNow_().slice(0, 16) });
  var students = (db.Students || []).map(function (s) { return { first: s['First Name'], last: s['Last Name'] }; });
  var keep = (db.Sponsors || []).map(function (x) { return x.Name; }); (M.schools || []).forEach(function (s) { keep.push(s.name); keep = keep.concat(s.also || []); });
  var scrub = function (t) { return Core.aiScrubNames([{ t: String(t || '') }], students, keep); }, hits = 0;
  var clean = function (t) { var r = scrub(String(t || '').split(/\n/).map(function (l) { return Core.checkinClean(l); }).join('\n')); hits += r.hits; return r.rows[0].t; };
  // bug-check: each event's words are cleaned on their own (one cleaned JSON line was cut at 1,000 characters)
  var evs = Core.sendClaudeEvents(M, dbNow_().slice(0, 10)), evClean = Core.aiScrubNames(evs.map(function (e) { return { name: Core.checkinClean(e.name), opponent: Core.checkinClean(e.opponent) }; }), students, keep);
  hits += evClean.hits; evs.forEach(function (e, i) { e.name = evClean.rows[i].name; e.opponent = evClean.rows[i].opponent; });
  var parts = [{ type: 'text', text: 'THE EVENTS (JSON): ' + JSON.stringify(evs) },
    { type: 'text', text: 'THE FILE: ' + clean(name) + ' (' + Core.sendKindWords(kind) + ', ' + Math.round((Number(f.getSize()) || 0) / 1024) + ' KB).' }], how = 'name only';
  try {
    if (kind === 'pdf' || kind === 'picture') { var im = aiImage_(f, kind === 'pdf' ? 'application/pdf' : mime); parts.push({ type: 'text', text: kind === 'pdf' ? 'Its first page:' : 'The photo:' }, { type: 'image', source: { type: 'base64', media_type: im.mime, data: Utilities.base64Encode(im.blob.getBytes()) } }); how = kind === 'pdf' ? 'first page' : 'photo'; }
    else if (sheet) { parts.push({ type: 'text', text: 'Its first rows:\n' + clean(Core.sendSheetSlice(grid)) }); how = 'first rows'; }
    else if (kind === 'doc' || kind === 'word') {
      var text = mime === 'application/vnd.google-apps.document' ? aiDocText_(f.getId()) : /^text\//.test(mime) || /\.txt$/i.test(name) ? f.getBlob().getDataAsString() : aiDocxText_(f.getBlob());
      parts.push({ type: 'text', text: 'Its first 2,000 characters:\n' + clean(String(text || '').slice(0, 2000)) }); how = 'first words';
    }
  } catch (e) { console.warn('Send: only the name went to Claude (' + e.message + ')'); }
  var r = aiAsk_('send', rd, Core.SEND_CLAUDE_RULES, parts, Core.SEND_CLAUDE_SCHEMA, 'send, ' + how, 800);
  var ok = Core.sendClaudeOk(r.data, kind, M), back = ok ? scrub(ok.why) : null;
  return { ok: !!ok, where: ok ? ok.where : '', eventKey: ok ? ok.eventKey : '', why: back ? back.rows[0].t : '', sure: !!(ok && ok.sure), how: how,
    model: Core.aiModelLabel(rd.model), seconds: Math.round(r.secs), cost: Core.aiCost(r.usage, rd.model), scrubbed: hits + (back ? back.hits : 0) };
}
