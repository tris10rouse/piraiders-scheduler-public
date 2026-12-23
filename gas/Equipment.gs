/* 2.71.0 (R-74 rungs 4 and 7): apiInvPhotoSave, apiInvReportForm, invReportSync_. */
/* 2.52.1 (1550): the locker question's choices (N/A added) follow the app on a form made before. */
/**
 * PiRaiders Scheduler 2.51.0 (R-71, 1471–1472: a page per kit, each item by tag, Does everything work?; the kit pages are laid out again when
 *   Inventory changes a kit's items) 2.31.0 (the new form lands in its school year's folder) — the equipment form (R-20, decisions 364–372).
 *
 * Independent › Setup › Equipment form › Make the equipment form builds one Google Form with today's three routes:
 * Equipment checkout · SD card offload only (kit still out) · Equipment return (then the offload). The offload and the return
 * end with the Completion Report. Students sign in with their school account; the form keeps the verified email, never a
 * name, a second email or a District Student ID. Games, kits, cards and staff are pick lists (Core.equipFormSpec).
 * Every hour (with the answer sync) the app refreshes the game list, reads new answers into the Equipment tab, and counts
 * the files in each offloaded game's footage folder (it never opens footage).
 * The form's id lives in Settings › "Equipment Form ID: <year>", not in the Forms tab (that one is for availability).
 */

var EQUIP_STAFF_SEED = 'Equipment staff';
function equipIdKey_(year) { return 'Equipment Form ID: ' + year; }
function equipUrlKey_(year) { return 'Equipment Form URL: ' + year; }
function equipLabelsKey_(year) { return 'Equipment Game Labels: ' + year; }
function equipReadKey_(year) { return 'Equipment Form Read: ' + year; }
/** The school email domain: the one most of your students' emails use. */
function equipDomain_(M) {
  var n = {}, best = '';
  M.students.forEach(function (st) { var d = String(st.email || '').split('@')[1]; if (d) { n[d] = (n[d] || 0) + 1; if (!best || n[d] > n[best]) best = d; } });
  return best;
}

/** Build the form (once a year). Later calls refresh its pick lists. */
function equipBuild_(form, M) {
  form.setCollectEmail(true).setLimitOneResponsePerUser(false).setAllowResponseEdits(false).setShowLinkToRespondAgain(true)
    .setDescription('Check out a camera kit, record an SD card offload, or return a kit. Sign in with your school Google account. Offloads and returns end with your Completion Report: send it right before you clock out.')
    .setConfirmationMessage('Got it. Thank you!');
  try { if (FormApp.EmailCollectionType && form.setEmailCollectionType) form.setEmailCollectionType(FormApp.EmailCollectionType.VERIFIED); } catch (e) { /* older forms: collect email already uses the sign-in */ }
  try { form.setRequireLogin(true); } catch (e) { /* not a Workspace domain form */ }
  var pages = {}, order = [], branches = [];
  Core.equipFormSpec(M).forEach(function (q) {
    if (q.page) { var pb = form.addPageBreakItem().setTitle(q.page).setHelpText(q.help || ''); pages[q.page] = { item: pb, goTo: q.goTo }; order.push(q.page); return; }
    var it = equipAddQ_(form, q);
    if (q.branch) branches.push({ item: it, q: q });
  });
  // A page break's "go to" is where the form goes after the page BEFORE it (reached by moving forward). So "the checkout ends"
  // goes on the break after the checkout page; a return goes on to the offload, and the offload to the Completion report.
  // 2.51.0 (R-71): a kit's checkout page ends the form; a kit's return page goes on to the offload.
  order.forEach(function (p, i) {
    var g = pages[p].goTo, nx = order[i + 1]; if (!g || !nx) return;
    if (g === 'SUBMIT') pages[nx].item.setGoToPage(FormApp.PageNavigationType.SUBMIT);
    else if (pages[g] && g !== nx) pages[nx].item.setGoToPage(pages[g].item);
  });
  branches.forEach(function (b) { equipBranch_(b.item, b.q, function (name) { return pages[name] ? pages[name].item : null; }); });
}
/** One question from the spec (no choices yet on a question that opens pages: equipBranch_ sets them). */
function equipAddQ_(form, q) {
  var it;
  if (q.type === 'choice') it = form.addMultipleChoiceItem();
  else if (q.type === 'list') it = form.addListItem();
  else if (q.type === 'checkbox') it = form.addCheckboxItem();
  else if (q.type === 'para') it = form.addParagraphTextItem();
  else if (q.type === 'time') it = form.addTimeItem();
  else it = form.addTextItem();
  it.setTitle(q.title).setRequired(!!q.required);
  if (q.help && it.setHelpText) it.setHelpText(q.help);
  if (!q.branch && q.choices) it.setChoiceValues(q.choices);
  return it;
}
/** A question whose answer opens a page (What are you doing?, the kit questions): each choice goes to its page, or on. */
function equipBranch_(item, q, pageOf) {
  item.setChoices(q.choices.map(function (c, i) { var to = pageOf(q.branch[i]); return to ? item.createChoice(c, to) : item.createChoice(c, FormApp.PageNavigationType.CONTINUE); }));
}
/** 2.51.0 (R-71, 1471): lay the kit pages out again (a form made before Inventory, or a kit's items changed). Answers are read first, so none is
 * lost. The old kit pages and the one checklist for every kit come off; each kit's checkout page goes before "Equipment return" and its
 * return page before "SD card offload"; the kit questions open them. Returns the number of kit pages. */
function equipKitLayout_(form, M) {
  var titleOf = function (it) { try { return it.getTitle(); } catch (e) { return null; } };
  var find = function (t) { return form.getItems().filter(function (it) { return titleOf(it) === t; })[0] || null; };
  var retBreak = find('Equipment return'), offBreak = find('SD card offload'), kitQ = find('Camera kit'), retKitQ = find('Camera kit you are returning');
  // 2.51.0 bug-check: checked before anything comes off, so a page renamed by hand leaves the form as it was.
  if (!retBreak || !offBreak || !kitQ || !retKitQ) throw new Error('The equipment form’s kit pages can’t be laid out: its “Equipment return” or “SD card offload” page, or a kit question, was renamed or removed in Google Forms. Put the title back, then Read the answers now.');
  form.getItems().forEach(function (it) { var t = titleOf(it); if (t !== null && (Core.invKitTitle(t) || Core.EQUIP_GENERIC_TITLES.indexOf(t) >= 0)) { try { form.deleteItem(it); } catch (e) { console.warn('Equipment form: ' + t + ': ' + e.message); } } });
  var spec = Core.equipFormSpec(M), groups = [], cur = null;
  spec.forEach(function (q) { if (q.page) { cur = q.kit ? { page: q, qs: [] } : null; if (cur) groups.push(cur); } else if (cur && q.kit) cur.qs.push(q); });
  var made = {}, outs = [], backs = [];
  groups.forEach(function (g) {
    var back = / \(return\)$/.test(g.page.page), anchor = back ? offBreak : retBreak;
    var pb = form.addPageBreakItem().setTitle(g.page.page).setHelpText(g.page.help || ''), list = [pb];
    g.qs.forEach(function (q) { list.push(equipAddQ_(form, q)); });
    list.forEach(function (it) { formMoveTo_(form, it, anchor.getIndex()); });
    made[g.page.page] = pb; (back ? backs : outs).push(pb);
  });
  outs.forEach(function (pb, i) { if (i) pb.setGoToPage(FormApp.PageNavigationType.SUBMIT); });
  if (outs.length) retBreak.asPageBreakItem().setGoToPage(FormApp.PageNavigationType.SUBMIT);
  backs.forEach(function (pb, i) { if (i) pb.setGoToPage(offBreak.asPageBreakItem()); });
  var byKey = {}; spec.forEach(function (q) { if (q.branch && (q.key === 'Kit' || q.key === 'Return Kit')) byKey[q.key] = q; });
  if (byKey.Kit) equipBranch_(kitQ.asListItem(), byKey.Kit, function (n) { return made[n] || null; });
  if (byKey['Return Kit']) equipBranch_(retKitQ.asListItem(), byKey['Return Kit'], function (n) { return made[n] || null; });
  return groups.length;
}
/** The game pick lists: the next three weeks' offered games (and the two weeks before, for offloads). Remembers each label. */
function equipRefresh_(form, M, db) {
  var spec = {}, pages = {}, before = {}, shown = {}; Core.equipFormSpec(M).forEach(function (q) { if (q.title) spec[q.title] = q; else if (q.page) pages[q.page] = q; });
  // 2.17.1 (decision 534): the clock-in and clock-out questions come off a form made before (Skyward has the hours). Answers already read stay in the Equipment tab.
  // Bug-check: one item that can't be read is skipped; the answers are still read.
  var titleOf = function (it) { try { return it.getTitle(); } catch (e) { console.warn('Equipment form: an item could not be read: ' + e.message); return null; } };
  form.getItems().forEach(function (it) { var t = titleOf(it); if (t !== null && Core.EQUIP_RETIRED_TITLES.indexOf(t) >= 0) { try { form.deleteItem(it); } catch (e) { console.warn('Equipment form: ' + t + ': ' + e.message); } } });
  // 2.51.0 bug-check: every checklist on the form as students see it now (a kit page, or the one for every kit), before any list changes.
  form.getItems().forEach(function (it) { var t = titleOf(it), k = t === null ? '' : Core.equipTitleKey(t); if (k !== 'Inventory' && k !== 'Return Inventory') return; try { shown[t] = it.asCheckboxItem().getChoices().map(function (c) { return c.getValue(); }); } catch (e) { /* not a checklist */ } });
  form.getItems().forEach(function (it) {
    var t = titleOf(it), q = t === null ? null : spec[t]; if (!q || !q.choices || q.branch || !/^(Game|Game 2|Game 3|Offload Games|Kit|Card|Staff|Return Kit|Return Card|Return Staff|Offload Card|Inventory|Return Inventory|Damaged|Return Damaged|Locker Locked)$/.test(q.key)) return;  // 2.22.0 (641): the kit's items too  // 2.51.0: a kit page's lists
    try {
      var t = it.getType(), item = t === FormApp.ItemType.LIST ? it.asListItem() : t === FormApp.ItemType.CHECKBOX ? it.asCheckboxItem() : it.asMultipleChoiceItem();
      var have = item.getChoices().map(function (c) { return c.getValue(); });
      if (q.key === 'Inventory' || q.key === 'Return Inventory') { before[q.key] = have; if (!shown[q.title]) shown[q.title] = have; }  // 2.22.0 bug-check: answers read now were made with these (2.51.0: per kit page)
      if (have.join('\n') !== q.choices.join('\n')) item.setChoiceValues(q.choices);  // only when the list changed
    } catch (e) { console.warn('Equipment form: ' + q.title + ': ' + e.message); }
  });
  // 2.22.0 (decision 642): the checkout and return pages' instructions follow Independent › Setup (page text, never a question title).
  form.getItems().forEach(function (it) {
    try { if (it.getType() !== FormApp.ItemType.PAGE_BREAK) return; var p = pages[it.getTitle()]; if (p && p.help && it.getHelpText() !== p.help) it.asPageBreakItem().setHelpText(p.help); }
    catch (e) { console.warn('Equipment form: a page could not be updated: ' + e.message); }
  });
  var S = Core.settingsMap(db), labels = {};
  try { labels = JSON.parse(S[equipLabelsKey_(M.year)] || '{}') || {}; } catch (e) { labels = {}; }
  var changed = false;
  // A label keeps the game it first meant, unless that game is gone, cancelled or no longer offered.
  var live = function (k) { var e = M.eventByKey[k]; return !!(e && !e.cancelled && e.offered); };
  Core.equipGames(M).forEach(function (g) { if (!labels[g.label] || (labels[g.label] !== g.key && !live(labels[g.label]))) { labels[g.label] = g.key; changed = true; } });
  var keys = Object.keys(labels); if (keys.length > 400) keys.slice(0, keys.length - 400).forEach(function (k) { delete labels[k]; changed = true; });
  return { labels: labels, changed: changed, items: before.Inventory || null, returnItems: before['Return Inventory'] || null, shown: shown };
}
/** Make the form, or read it now. p.action: make | sync. */
function apiEquipmentForm(p) {
  ensureTabs_(); p = p || {};
  var db = dbReadAll_(), S = Core.settingsMap(db), year = S['Active School Year'], id = String(S[equipIdKey_(year)] || ''), msg;
  if (p.action === 'make' && !id) {
    formsBuildBegin_();
    var form;
    try {
      var M = Core.buildModel(db, { year: year, now: dbNow_().slice(0, 16) });
      try { form = FormApp.create((S['Program Name'] || 'PiRaiders') + ' Equipment Checkout, Offload and Return ' + year, true); } catch (e) { form = FormApp.create((S['Program Name'] || 'PiRaiders') + ' Equipment Checkout, Offload and Return ' + year); }
      try {
        equipBuild_(form, M);
        try { if (typeof form.isPublished === 'function' && !form.isPublished()) form.setPublished(true); } catch (e) { /* older forms are always published */ }
      } catch (e) { trashForm_(form); throw new Error(e.message + ' The half-built form was moved to the trash, so running this again is safe.'); }
    } finally { formsBuildEnd_(); }
  drivePlace_(form.getId(), year, S, { kind: 'equipment-form' });  // 2.31.0: into the school year's folder once the PiRaiders folder exists (Q-052: Current year › Independent)
    // Bug-check: a busy lock or a failed write trashes the new form, so a retry never leaves two (never orphaned).
    var lock, trashed = false;
    try { lock = dbLock_(); } catch (e) { trashForm_(form); throw e; }
    try {
      var d = dbReadAll_();
      if (Core.settingsMap(d)[equipIdKey_(year)]) { trashForm_(form); trashed = true; throw new Error('This year’s equipment form was just made. Reload the app.'); }
      if (!Core.settingsMap(d)['Equipment Staff']) dbSetting_(d, 'Equipment Staff', EQUIP_STAFF_SEED);  // your own name: server only, never in the preview
      dbSetting_(d, equipIdKey_(year), form.getId()); dbSetting_(d, equipUrlKey_(year), form.getPublishedUrl());
      dbSetting_(d, Core.equipSinceKey(year), dbNow_().slice(0, 10));
      if (Core.invItemMode(M)) dbSetting_(d, Core.invPagesKey(year), Core.invPagesSig(M));  // 2.51.0 (R-71): built with its kit pages
      dbBumpRevision_(d); dbWrite_(d, ['Settings']);
    } catch (e) { if (!trashed) trashForm_(form); throw e; } finally { lock.releaseLock(); }
    msg = 'Equipment form made: ' + form.getPublishedUrl() + '. Put its link in your Quick Links; the five steps count from today.';
  }
  var r = equipSync_({});
  if (!msg) msg = r ? r.message : 'There’s no equipment form yet. Make it in Settings › Independent.';
  return Object.assign(viewFor_(dbReadAll_(), year), { message: msg });
}
/** Every hour: refresh the pick lists, read new answers, count footage. Returns null when there's no form this year. */
function equipSync_(opts) {
  opts = opts || {};
  var db = dbReadAll_(), S = Core.settingsMap(db), year = S['Active School Year'], id = String(S[equipIdKey_(year)] || '');
  if (!id) return null;
  var now = dbNow_().slice(0, 16), tz = dbSs_().getSpreadsheetTimeZone(), form;
  try { form = FormApp.openById(id); } catch (e) { throw new Error('The equipment form can’t be opened (was it deleted?). Make it again in Settings › Independent.'); }
  var M = Core.buildModel(db, { year: year, now: now });
  var ref = equipRefresh_(form, M, db);
  // Answers by title, so a question you reword in Google Forms by hand is simply left out.
  var byTitle = {}; Core.equipFormSpec(M).forEach(function (q) { if (q.title) byTitle[q.title] = q.key; });
  var byEmail = {}; M.students.forEach(function (st) { if (st.email) byEmail[st.email.toLowerCase()] = st; });
  // Only answers not read yet: from the newest one read (less 15 minutes), each skipped by its id before its answers are opened.
  var seen0 = {}; (db.Equipment || []).forEach(function (r) { seen0[String(r['Response ID'])] = 1; });
  var sinceMs = Number(S[equipReadKey_(year)] || 0), newest = sinceMs;
  var responses = sinceMs ? form.getResponses(new Date(sinceMs - 15 * 60000)) : form.getResponses(), read = [];
  var domain = equipDomain_(M);
  responses.forEach(function (resp) {
    var ts = resp.getTimestamp().getTime(); if (ts > newest) newest = ts;
    if (seen0[resp.getId()]) return;
    var a = {}, shownBy = null; resp.getItemResponses().forEach(function (ir) { var t = ir.getItem().getTitle(), k = byTitle[t] || Core.equipTitleKey(t); if (!k) return; /* 2.51.0 bug-check: an answer on the layout before a change keeps its checklist and notes */ var v = ir.getResponse(); a[k] = Array.isArray(v) ? v.join(', ') : String(v === null || v === undefined ? '' : v).trim(); if ((k === 'Inventory' || k === 'Return Inventory') && ref.shown[t]) shownBy = ref.shown[t]; });  // 2.51.0: the kit page's checklist as the student saw it
    var em = String(resp.getRespondentEmail() || '').toLowerCase().trim();
    read.push({ kitShown: shownBy, id: resp.getId(), at: Core.nowIn(tz, resp.getTimestamp()), email: em, shown: domain && em.split('@')[1] === domain ? em : 'an account outside ' + (domain || 'your school'), a: a });  // never a personal email
  });
  // 2.51.0 (R-71, 1471): after the answers are read (above), the kit pages follow Inventory: laid out again when a kit or its items changed.
  var layout = '', pagesMsg = '';
  if (Core.invItemMode(M)) {
    var sig = Core.invPagesSig(M);
    if (String(S[Core.invPagesKey(year)] || '') !== sig) {
      var building = false;
      try {
        formsBuildBegin_(); building = true;  // 2.51.0 bug-check: one layout at a time (the hourly run and Read the answers now)
        if (String(Core.settingsMap(dbRead_(['Settings']))[Core.invPagesKey(year)] || '') !== sig) { var n = equipKitLayout_(form, M); layout = sig; pagesMsg = ' The kit pages were laid out again (' + Core.plural(n, 'page') + ').'; }
      } catch (e) { pagesMsg = ' ' + e.message; console.warn('Equipment form: ' + e.message); }
      finally { if (building) formsBuildEnd_(); }
    }
  }
  var lock = dbLock_(), added = 0, unknown = 0;
  try {
    var d = dbReadAll_(), seen = {};
    d.Equipment = d.Equipment || [];
    d.Equipment.forEach(function (r) { seen[String(r['Response ID'])] = 1; });
    var M2 = Core.buildModel(d, { year: year, now: now });
    read.forEach(function (x) {
      if (seen[x.id]) return;
      var st = byEmail[x.email] || null, key = Core.nextKey('Equipment', d.Equipment);
      d.Equipment.push(Core.equipRecord(M2, x.a, { key: key, id: x.id, at: x.at, email: st ? x.email : x.shown, student: st, labels: ref.labels, items: ref.items, returnItems: ref.returnItems, shown: x.kitShown || null }));  // 2.16.0 (decision 491): a student's school email on file is kept
      seen[x.id] = 1; added++; if (!st) unknown++;
    });
    if (ref.changed) dbSetting_(d, equipLabelsKey_(year), JSON.stringify(ref.labels));
    if (layout) { dbSetting_(d, Core.invPagesKey(year), layout); moved = true; }  // 2.51.0 (R-71): the kit pages as laid out
    var moved = newest > sinceMs || !!layout; if (newest > sinceMs) dbSetting_(d, equipReadKey_(year), String(newest));
    if (added || ref.changed || moved) { if (added) dbBumpRevision_(d); dbWrite_(d, added ? ['Equipment', 'Settings'] : ['Settings']); }
  } finally { lock.releaseLock(); }
  var counted = equipCountFootage_(year, now);
  var msg = (added ? Core.plural(added, 'new equipment answer') : 'No new equipment answers') + (unknown ? ' (' + unknown + ' from someone who isn’t one of your students)' : '') + '.' + (counted ? ' ' + Core.plural(counted, 'footage folder') + ' counted.' : '') + pagesMsg;
  return { added: added, unknown: unknown, counted: counted, message: msg };
}
/** Decision 372: a day after a game's offload, count the files in its footage folder (subfolders too), never opening them. */
function equipCountFootage_(year, now) {
  var db = dbReadAll_(), M = Core.buildModel(db, { year: year, now: now }), want = {};
  M.equipment.forEach(function (r) {
    if (r.action === 'Checkout' || r.outcome !== 'Fully offloaded' || Core.addMin(r.at, 1440) > now) return;
    // Counted once a day after the offload; an empty folder again the next day, then left to you (its flag stays).
    r.games.forEach(function (k) { var ev = M.eventByKey[k]; if (!ev || !ev.footage) return;
      var due = !ev.footageAt || ev.footageAt < Core.addMin(r.at, 1440) || (ev.footageCount === 0 && ev.footageAt < Core.addMin(now, -1440) && ev.footageAt < Core.addMin(r.at, 3 * 1440));
      if (due) want[k] = { id: ev.footage, at: r.at }; });
  });
  var counts = {}, n = 0, stopAt = Date.now() + 2 * 60 * 1000;  // 2.32.0 bug-check: never near the 6-minute limit (the hourly sync runs other jobs first); what isn't counted waits for the next hour
  Object.keys(want).sort(function (a, b) { return want[b].at.localeCompare(want[a].at); }).slice(0, 20).forEach(function (k) {  // newest first, a few each hour
    if (Date.now() > stopAt) return;
    try {
      var count = 0, stack = [DriveApp.getFolderById(want[k].id)];
      while (stack.length && count < 5000) { if (Date.now() > stopAt) return; var f = stack.pop(), files = f.getFiles(); while (files.hasNext()) { files.next(); count++; } var subs = f.getFolders(); while (subs.hasNext()) stack.push(subs.next()); }
      counts[k] = count; n++;
    } catch (e) { console.warn('Footage folder for ' + k + ': ' + e.message); }
  });
  if (!n) return 0;
  var lock = dbLock_();
  try {
    var d = dbReadAll_(), changed = false;
    (d.Events || []).forEach(function (r) { var k = r['Event Key']; if (k in counts) { if (Number(r['Footage Count']) !== counts[k] || !r['Footage Checked At']) changed = true; r['Footage Count'] = counts[k]; r['Footage Checked At'] = now; } });
    if (changed) dbBumpRevision_(d);
    dbWrite_(d, changed ? ['Events', 'Settings'] : ['Events']);  // the check time always, so an empty folder isn't counted again every hour
  } finally { lock.releaseLock(); }
  return n;
}
/** The hourly answer sync's part: only when this year's form exists. */
function equipAutoSync_() { return equipSync_({ quiet: true }); }

/* ------------------------------------------------------------------ R-155 part 1 (decisions 3313–3320): drop-offs found on their own
 * The Drop Off folder is Settings › Footage Folder ID (3160). Every hour (3172) and on Look now, the app lists what is in it: the folders
 * whose name holds a school's short name (WHS, WEHS) are that school's (3161, kept in Drop-off School Folders); anything inside one of
 * them, inside any other folder there (Unidentified Footage Folder, Both, a folder students made) or loose at the top is a drop-off. Only
 * names, sizes, dates and the owner are read; nothing is opened, moved or renamed. The owner's address is matched to a student on file
 * here and dropped (3168): the Sheet and the page get a student key. Slow Drive work outside the lock; the merge-and-write inside. */
var DROP_MAX_ITEMS_ = 60, DROP_MAX_FILES_ = 5000, DROP_MS_ = 2 * 60 * 1000, DROP_PLACE_ = 'PR_DROP_PLACE', DROP_PLACE_MS_ = 6 * 86400000;
/* B-25: a look that runs out of its two minutes (or takes its 60) keeps its place, and the next look carries on from there instead of
 * from the top; a look that reaches the end forgets it, so the one after starts at the top again. The place is a script property (never
 * the Sheet: no lock, and it never travels in a settings file): { root, at (ms), pos, redo }.
 *   pos: null (from the top) | { top: Drive's token in the Drop Off folder's own folders ('' = none left), cur: [folder id, 'd' | 'f', token] or null }
 *        | { files: token in the files loose at the top }.  redo: [id, 1 folder | 0 file, parent id] = the one item the time ran out on.
 * Only Drive ids and Drive's own tokens are kept, never a name. A token Drive no longer takes (they last about a week) = from the top. */
function dropPlace_(rootId, key) {
  try {
    var o = JSON.parse(PropertiesService.getScriptProperties().getProperty(key || DROP_PLACE_) || 'null'), age = Date.now() - Number(o && o.at);
    return o && o.root === rootId && age >= 0 && age < DROP_PLACE_MS_ ? o : null;
  } catch (e) { return null; }
}
function dropPlaceSet_(o, key) {
  var p = PropertiesService.getScriptProperties(), s = o ? JSON.stringify(o) : '';
  try { if (s && s.length < 8000) { p.setProperty(key || DROP_PLACE_, s); return; } if (s) console.warn('Drop-offs: the place is too long to keep (' + s.length + ').'); } catch (e) { /* below */ }
  try { p.deleteProperty(key || DROP_PLACE_); } catch (e2) { /* the next look reads the old place: it only looks at some items twice */ }
}
/* B-28: a folder whose count runs out of the look's two minutes keeps the count so far, and the next look that counts it goes on from there
 * (before, it started from zero each time, so a folder that needs more than two minutes was never recorded). A script property like the
 * place: { root, at (ms), id, files, bytes, left: [ids of the folders inside still to open] }. Drive ids and numbers only, never a name;
 * one folder at a time; valid two days. A carry too long to keep (about 200 ids) is dropped: that folder is counted as before. */
var DROP_COUNT_ = 'PR_DROP_COUNT', DROP_COUNT_MS_ = 2 * 86400000;
function dropNote_(key, rootId) {
  try { var o = JSON.parse(PropertiesService.getScriptProperties().getProperty(key) || 'null'); return o && o.root === rootId ? o : null; } catch (e) { return null; }
}
function dropNoteSet_(key, o) {
  var p = PropertiesService.getScriptProperties(), s = o ? JSON.stringify(o) : '';
  try { if (s && s.length < 8000) { p.setProperty(key, s); return; } if (s) console.warn('Drop-offs: a count is too long to keep (' + s.length + ').'); } catch (e) { /* below */ }
  try { p.deleteProperty(key); } catch (e2) { /* the next look counts that folder from the start */ }
}
function dropAutoLook_() {
  var S = Core.settingsMap(dbRead_(['Settings'])), year = String(S['Active School Year'] || '');
  // R-182 (3921): last year's Drop Off, until Sep 30 of the new year, after this year's (its own place, rows matched to its own year's games)
  var old = Core.dropOldRoot(S, year, dbNow_()), r = String(S['Footage Folder ID'] || '') ? dropLook_({ quiet: true }) : null;
  if (old && old.on) {
    try {
      var oid = old.id; if (!oid && old.path) { var af = dlFind_(S, old.path); oid = af ? String(af.getId()) : ''; }
      if (oid) dropLook_({ quiet: true, rootId: oid, old: true, year: old.from || year, byPlace: !old.id });
    } catch (e) { console.warn('Last year’s Drop Off: ' + e.message); }
  }
  return r;
}
/** Look now (Settings › Independent › Drop-offs). */
function apiDropLook() {
  ownerOnly_(); ensureTabs_();
  var r = dropLook_({}), year = Core.settingsMap(dbRead_(['Settings']))['Active School Year'];
  return Object.assign(viewFor_(dbReadAll_(), year), { message: r.message, placed: r.placed || 0, toPlace: r.toPlace || 0, seen: r.seen || 0 });
}
function dropLook_(opts) {
  opts = opts || {};
  var db = dbReadAll_(), S = Core.settingsMap(db), year = opts.year || S['Active School Year'], now = dbNow_().slice(0, 16), rootId = String(opts.rootId || S['Footage Folder ID'] || '');
  if (!rootId) return { message: 'Paste the Drop Off folder’s link first (Settings › Independent › Drop-offs).' };
  var placeKey = opts.old ? DROP_PLACE_ + '_OLD' : DROP_PLACE_, countKey = opts.old ? DROP_COUNT_ + '_OLD' : DROP_COUNT_;  // R-182 (3921): last year's folder keeps its own place
  var root = null; try { root = DriveApp.getFolderById(rootId); if (root.isTrashed && root.isTrashed()) root = null; } catch (e) { root = null; }
  var M = Core.buildModel(db, { year: year, now: now }), last = Core.dropLastLook(S);
  if (!root && opts.old) return { message: 'Last year’s Drop Off can’t be opened.' };  // R-182: nothing to say on this year's Last look
  if (!root) { dropSaveLook_({ at: now, seen: 0, placed: 0, toPlace: 0, why: 'The Drop Off folder can’t be opened (was it moved, deleted or unshared?).' }, null, [], year); return { message: 'The Drop Off folder can’t be opened: check Settings › Independent › Drop-offs.' }; }
  var since = Core.dropFirstSince(year), stopAt = Date.now() + DROP_MS_;
  var known = {}, knownFiles = {}; (db[Core.DROP_TAB] || []).forEach(function (r) { if (r['Drive ID']) { known[String(r['Drive ID'])] = String(r['Seen At'] || ''); knownFiles[String(r['Drive ID'])] = Number(r.Files) || 0; } });
  var day = function (d) { return String(importsWall_(d) || '').slice(0, 16); };  // the Sheet's time zone (America/Chicago)
  // Who is who: school email, then personal email → student key. Never leaves this function.
  var who = {}; (db.Students || []).forEach(function (st) { ['Personal Email', 'Student Email'].forEach(function (k) { var e = String(st[k] || '').trim().toLowerCase(); if (e) who[e] = String(st['Student Key']); }); });
  var ownerKey = function (it) { try { var o = it.getOwner(); var e = o && o.getEmail ? String(o.getEmail() || '').trim().toLowerCase() : ''; return who[e] || ''; } catch (e) { return ''; } };
  var carry = dropNote_(countKey, rootId), carryAge = Date.now() - Number(carry && carry.at), carryDirty = false;
  if (carry && !(carryAge >= 0 && carryAge < DROP_COUNT_MS_ && carry.id && carry.left && carry.left.length)) { carry = null; carryDirty = true; }
  var count = function (it, folder, from) {  // B-28: from = a carry for this folder (its numbers so far and the folders still to open)
    if (!folder) { var sz = 0; try { sz = Number(it.getSize()) || 0; } catch (e) { sz = 0; } return { files: 1, bytes: sz }; }
    var files = from ? Number(from.files) || 0 : 0, bytes = from ? Number(from.bytes) || 0 : 0, stack = from ? from.left.slice() : [it];
    while (stack.length && files < DROP_MAX_FILES_ && Date.now() < stopAt) {
      var f = stack.pop(); if (typeof f === 'string') { f = folderOf(f); if (!f) continue; }  // a carried id: opened when its turn comes; one gone since is passed over
      var fs = f.getFiles(); while (fs.hasNext()) { var x = fs.next(); if (x.isTrashed && x.isTrashed()) continue; files++; try { bytes += Number(x.getSize()) || 0; } catch (e) { /* a shortcut has no size */ } }
      var subs = f.getFolders(); while (subs.hasNext()) stack.push(subs.next());
    }
    var cut = stack.length > 0 && files < DROP_MAX_FILES_;  // bug-check: cut short by the time limit = not recorded this look
    return { files: files, bytes: bytes, cut: cut, left: cut ? stack.map(function (y) { return typeof y === 'string' ? y : y.getId(); }) : null };
  };
  var schools = Core.dropSchoolFolders(S), names = Core.dropSchoolNames(S), found = [], redo = null, levels = [];
  var take = function (it, folder, parent, path, area, school, sport) {  // B-27: one item Drive throws on is passed over, never the end of the look
    try { takeOne(it, folder, parent, path, area, school, sport); } catch (e) { console.warn('Drop-offs: passed over one item (' + String(e && e.message || e).slice(0, 80) + ')'); }
  };
  var takeOne = function (it, folder, parent, path, area, school, sport) {
    var id = it.getId(), seenAt = known[id];
    if (it.isTrashed && it.isTrashed()) return;
    if (seenAt !== undefined) { var upd = ''; try { upd = day(it.getLastUpdated()); } catch (e) { upd = ''; } if (!folder || !upd || upd <= seenAt || upd < Core.addMin(now, -2 * 1440)) return; }  // a known one: recounted only when it changed since, for two days (a slow upload)
    var at = ''; try { at = day(it.getDateCreated()); } catch (e) { at = ''; }
    if (seenAt === undefined && at && at < since) return;  // 3165: the look reaches back to Aug 1 of the school year, never before
    var c0 = carry && carry.id === id ? carry : null, n = count(it, folder, c0);
    if (n.cut) {  // B-25: the next look starts with this one, with its whole two minutes; B-28: and goes on with the count from here
      redo = [id, folder ? 1 : 0, parent];
      if (!carry || c0) { carry = { root: rootId, at: Date.now(), id: id, files: n.files, bytes: n.bytes, left: n.left }; carryDirty = true; }
      return;
    }
    if (c0) { carry = null; carryDirty = true; }  // counted to the end: the carry is done
    if (!n.files && seenAt === undefined) return;  // bug-check: an empty folder never takes one of the 60 places (3314)
    found.push({ id: id, parent: parent, kind: folder ? 'Folder' : 'File', name: it.getName(), path: path, student: ownerKey(it), at: at || now, files: n.files, bytes: n.bytes, school: school, area: area, sport: sport || '' });
  };
  /* R-183 (3932): a sport folder's loose files, one drop-off per day they were added ("<sport folder id>:<YYYY-MM-DD>", Kind Folder, named
   * "Files added Oct 8"): listed whole in one go (never by token, so a day is never counted in halves); out of time → false (the look
   * keeps it as its redo). A day already in the tab is only written again when its count changed. */
  var groups = function (sf, path, area, school, sport) {
    var id = sf.getId(), by = {}, list = sf.getFiles();
    while (list.hasNext()) {
      if (Date.now() > stopAt) return false;
      var x = list.next(); if (x.isTrashed && x.isTrashed()) continue;
      var at = ''; try { at = day(x.getDateCreated()); } catch (e) { at = ''; } at = at || now;
      var g = by[at.slice(0, 10)] = by[at.slice(0, 10)] || { files: 0, bytes: 0, at: at, who: null };
      g.files++; try { g.bytes += Number(x.getSize()) || 0; } catch (e) { /* a shortcut has no size */ } if (at < g.at) g.at = at;
      var w = ownerKey(x); g.who = g.who === null ? w : g.who === w ? w : '';  // one student's files only: theirs; mixed: nobody's
    }
    Object.keys(by).sort().forEach(function (d) {
      var g = by[d], gid = id + ':' + d;
      if (known[gid] === undefined ? d < since.slice(0, 10) : knownFiles[gid] === g.files) return;
      found.push({ id: gid, parent: id, kind: 'Folder', name: 'Files added ' + Core.fmtDate(d), path: path, student: g.who || '', at: g.at, files: g.files, bytes: g.bytes, school: school, area: area, sport: sport });
    });
    return true;
  };
  // B-25: the walk stops before it takes an item (never after), so the place it keeps is exact. bug-check: at the time limit too (a
  // folder of thousands of old items never starves the hourly sync's later jobs).
  var stop = function () { return Date.now() > stopAt || found.length >= DROP_MAX_ITEMS_; };
  var open = function (folder, kind, tok) { return tok ? (kind === 'd' ? DriveApp.continueFolderIterator(tok) : DriveApp.continueFileIterator(tok)) : (kind === 'd' ? folder.getFolders() : folder.getFiles()); };
  var run = function (list, fn) { while (list.hasNext()) { if (stop()) return String(list.getContinuationToken()); fn(list.next()); } return ''; };  // '' = the end of this list
  var gameFolders = {}; M.events.forEach(function (e) { if (e.footage) gameFolders[e.footage] = 1; });
  // R-183: a sport folder (Core.dropSportOf) is a level: what is inside it → [kind, token] where it stopped, or null at its end.
  var sportOf = function (f) { try { return gameFolders[f.getId()] ? '' : Core.dropSportOf(M, f.getName()); } catch (e) { return ''; } };  // B-27: one Drive throws on goes to take(), which passes it over
  var sportIn = function (sf, from, path, area, school, sport, up) {  // up: the folder it is in (for the redo)
    var sid = sf.getId(), p2 = (path ? path + ' › ' : '') + sf.getName();
    if (levels.indexOf(sid) < 0) levels.push(sid);
    if (!from || from[0] === 'd') { var t1 = run(open(sf, 'd', from ? from[1] : ''), function (x) { take(x, true, sid, p2, area, school, sport); }); if (t1) return ['d', t1]; }
    if (stop()) return ['f', ''];
    if (!groups(sf, p2, area, school, sport)) redo = [sid, 2, String(up)];
    return null;
  };
  var inside = function (top, from) {  // one folder at the top (a school's, Unidentified, Both, a folder students made) → [kind, token, sport place] where it stopped, or null
    var id = top.getId(), name = top.getName(), sc = gameFolders[id] ? '' : Core.dropSchoolOf(M, name);  // bug-check: a game's own folder (its name has WHS in it) is never a school's folder
    if (sc && schools[sc] === id) names[sc] = name;  // Q-001: the recorded folder's name as Drive has it now
    else if (sc && Core.dropSchoolBetter(schools[sc] ? names[sc] || '' : '', name)) { schools[sc] = id; names[sc] = name; }  // Q-001 (3604): "WEHS File Drop Off" over "WEHS Archive"
    var area = sc ? 'school' : 'loose', inner = null;
    var each = function (x, isFolder) {
      var sp = isFolder ? sportOf(x) : '';
      if (!sp) { take(x, isFolder, id, name, area, sc); return; }
      var r = sportIn(x, null, name, area, sc, sp, id); if (r) inner = [x.getId()].concat(r);
    };
    if (from && from[2]) {  // carry on inside the sport folder the last look stopped in
      var sf = folderOf(from[2][0]), r0 = null;
      if (sf) r0 = sportIn(sf, from[2].slice(1), name, area, sc, Core.dropSportOf(M, sf.getName()), id);
      if (r0) return [from[0], from[1], [from[2][0]].concat(r0)];
    }
    if (!from || from[0] === 'd') {
      var dl = open(top, 'd', from ? from[1] : ''), t1 = '';
      while (dl.hasNext()) {
        if (stop()) { t1 = String(dl.getContinuationToken()); break; }
        each(dl.next(), true);
        if (inner) return dl.hasNext() ? ['d', String(dl.getContinuationToken()), inner] : ['f', '', inner];  // stopped inside a sport folder
      }
      if (t1) return ['d', t1];
    }
    var t2 = run(open(top, 'f', from && from[0] === 'f' ? from[1] : ''), function (x) { each(x, false); });
    return t2 ? ['f', t2] : null;
  };
  var folderOf = function (id) { try { var f = DriveApp.getFolderById(id); return f.isTrashed && f.isTrashed() ? null : f; } catch (e) { return null; } };
  var walk = function (pos) {  // → the place to carry on from, or null at the end
    var r, cur = pos && pos.cur;
    if (cur) { var t = folderOf(cur[0]); r = t ? inside(t, cur.slice(1)) : null; if (r) return { top: pos.top, cur: [cur[0]].concat(r) }; }
    if (!pos || pos.files === undefined) {
      var tops = pos ? (pos.top ? DriveApp.continueFolderIterator(pos.top) : null) : root.getFolders();
      while (tops && tops.hasNext()) {
        if (stop()) return { top: String(tops.getContinuationToken()), cur: null };
        var f = tops.next(); r = inside(f, null);
        if (r) return { top: tops.hasNext() ? String(tops.getContinuationToken()) : '', cur: [f.getId()].concat(r) };
      }
    }
    var ft = run(open(root, 'f', pos && pos.files ? pos.files : ''), function (x) { take(x, false, rootId, '', 'top', ''); });
    return ft ? { files: ft } : null;
  };
  var place = dropPlace_(rootId, placeKey), next = null, lost = false;
  try {
    if (place && place.redo) {  // the item the last look ran out of time on, if it is still where it was
      try {
        var rd = place.redo, x = rd[1] ? DriveApp.getFolderById(rd[0]) : DriveApp.getFileById(rd[0]), ps = x.getParents(), there = false;
        while (ps.hasNext()) if (String(ps.next().getId()) === String(rd[2])) there = true;
        // R-183: [sport folder, 2, its top folder] = that sport folder's loose files; an item whose parent is a sport folder keeps its path
        var where = function (fid) {  // → { path, area, school, sport } of the folder fid (a top folder, or a sport folder inside one)
          var f = folderOf(fid); if (!f) return null;
          var fn = f.getName(), sp = sportOf(f), up = null;
          if (sp) { var pp = f.getParents(); while (pp.hasNext() && !up) { var q = pp.next(); if (String(q.getId()) !== rootId) up = q; } }
          var tn = up ? up.getName() : fn, tsc = (up ? !gameFolders[up.getId()] : !gameFolders[fid]) ? Core.dropSchoolOf(M, tn) : '';
          return { path: up ? tn + ' › ' + fn : fn, top: tn, area: tsc ? 'school' : 'loose', school: tsc, sport: sp };
        };
        if (rd[1] === 2) { var wt = there ? where(rd[2]) : null; if (wt) { if (levels.indexOf(rd[0]) < 0) levels.push(rd[0]); groups(x, (wt.path ? wt.path + ' › ' : '') + x.getName(), wt.area, wt.school, Core.dropSportOf(M, x.getName())); } }
        else if (there && rd[2] === rootId) take(x, !!rd[1], rootId, '', 'top', '');
        else if (there) { var w0 = where(rd[2]); if (w0) take(x, !!rd[1], rd[2], w0.path, w0.area, w0.school, w0.sport); }
      } catch (e) { /* gone since */ }
      if (redo && redo[0] === place.redo[0]) redo = null;  // it had its whole two minutes: let it go until the walk comes round to it again
      known[place.redo[0]] = now;  // and never a second time in this look
    }
    next = walk(place ? place.pos : null);
  } catch (e) { console.warn('Drop-offs: ' + e.message); next = null; redo = null; lost = !!place; }  // a place Drive no longer takes: the next look starts from the top
  var more = !!(next || redo || lost);
  var res = dropSaveLook_({ at: now, seen: 0, placed: 0, toPlace: 0, why: more ? 'More to look at next hour' : '', old: !!opts.old }, opts.old ? null : dropSchoolsValue_(schools, names), found, year, levels, !!opts.byPlace);
  dropPlaceSet_(next || redo ? { root: rootId, at: Date.now(), pos: next, redo: redo } : null, placeKey);  // after the rows are in the Sheet: a save that failed leaves the old place
  if (carryDirty) dropNoteSet_(countKey, carry);  // B-28: the same, for a count cut short
  var msg = res.seen ? Core.plural(res.seen, 'new drop-off') + ': ' + (res.placed ? res.placed + ' placed on ' + (res.placed === 1 ? 'its game' : 'their games') : 'none placed') + (res.toPlace ? ', ' + res.toPlace + ' to place' : '') + '.' : 'No new drop-offs.';
  if (res.rematched) msg += ' ' + Core.plural(res.rematched, 'drop-off') + ' waiting in To place ' + (res.rematched === 1 ? 'was' : 'were') + ' placed on ' + (res.rematched === 1 ? 'its game' : 'their games') + '.';  // R-183 reopened
  return { seen: res.seen, placed: res.placed, toPlace: res.toPlace, rematched: res.rematched || 0, message: msg + (more ? ' More next hour.' : '') };
}
function dropSchoolsValue_(ids, names) { var o = {}; Object.keys(ids).forEach(function (k) { o[k] = { id: ids[k], name: names[k] || '' }; }); return o; }
/** Under the lock: the new rows, the recounts, Drop-off Last Look and Drop-off School Folders. */
function dropSaveLook_(look, schools, found, year, levels, byPlace) {
  var lock = dbLock_(), plan = { adds: [], updates: [], removes: [], placed: 0, toPlace: 0, seen: 0 };
  try {
    var d = dbReadAll_(), now = look.at, M = Core.buildModel(d, { year: year, now: now }), keyMax = Core.nextKey(Core.DROP_TAB, d[Core.DROP_TAB] || []);
    plan = Core.dropPlan(M, found, { now: now, keyMax: keyMax, levels: levels || [], byPlace: !!byPlace });
    d[Core.DROP_TAB] = d[Core.DROP_TAB] || [];
    if (plan.removes.length) d[Core.DROP_TAB] = d[Core.DROP_TAB].filter(function (r) { return plan.removes.indexOf(String(r['Drop Key'])) < 0; });  // R-183 (3933)
    plan.adds.forEach(function (r) { d[Core.DROP_TAB].push(r); });
    plan.updates.forEach(function (u) { d[Core.DROP_TAB].forEach(function (r) { if (String(r['Drop Key']) === u.key) { r.Files = u.Files; r.Bytes = u.Bytes; if (u.set) Object.keys(u.set).forEach(function (c) { r[c] = u.set[c]; }); } }); });  // R-183 reopened: matched again
    look.seen = plan.seen; look.placed = plan.placed; look.toPlace = plan.toPlace;
    if (!look.old) dbSetting_(d, Core.DROP_LAST_KEY, JSON.stringify(look));  // R-182: last year's folder never writes this year's Last look
    if (schools) dbSetting_(d, Core.DROP_SCHOOLS_KEY, JSON.stringify(schools));
    var changed = plan.adds.length || plan.updates.length || plan.removes.length;
    if (changed) dbBumpRevision_(d);
    dbWrite_(d, changed ? [Core.DROP_TAB, 'Settings'] : ['Settings']);
  } finally { lock.releaseLock(); }
  return plan;
}

/* ------------------------------------------------------------------ R-156 part 2 (row 9m; decisions 3212–3225, his Nov 19 build rule):
 * Tidy up the Drop Off…. The page drives it one row per call while he watches (never a timed or background job); each call is far
 * inside Apps Script's six minutes. Every row is written to the journal (Settings › Last Drop Tidy) BEFORE it moves (state moving, with
 * where it goes and, for loose clips, which files) and marked done AFTER, so whatever stops it (a closed tab, a lost connection, a
 * Google time-out) leaves a list of exactly what is moving. Each step checks Drive itself: a folder already in its new place counts as
 * moved, one that is neither where the journal says nor in its new place was moved by hand (skipped, said so), and Undo moves back only
 * what is in the place the tidy put it. Moves only: nothing is copied, opened, deleted, or renamed inside the Drop Off. Owner only.
 * p: { act: scan (with at: where the last call stopped) | start (with keys: the rows he ticked, and scan: what the scan read) | next (also Finish) | undo }. */
var DROP_TIDY_MS_ = 4 * 60 * 1000, DROP_BUSY_MS_ = 60 * 60 * 1000, DROP_TIDY_FILES_ = 300, DROP_TIDY_CELL_ = 45000;
function apiDropTidy(p) {
  ownerOnly_(); p = p || {};
  var act = String(p.act || ''), S = Core.settingsMap(dbRead_(['Settings'])), year = String(S['Active School Year'] || ''), j = Core.dropTidyRead(S), sum = Core.dropTidySum(j);
  if (act === 'start') return dropTidyBegin_(p, S, year, j, sum);
  if (act === 'scan') return dropTidyScan_(p, year);
  if (!j) return { error: 'There is no tidy to finish or undo.' };
  if (act === 'next') {
    if (j.state === 'undoing') return { error: 'An Undo stopped partway: finish the Undo first.', tidy: j };
    if (j.state !== 'running') return { tidy: j, done: true };
    return dropTidyStep_(j, year);
  }
  if (act === 'undo') return dropTidyUndoStep_(j, year);
  return { error: 'Unknown step.' };
}
/* Q-013 (decisions 3219, 3220, 3221): the scan. When he opens Tidy up, the page asks for a few folders at a time (at: the next one) and
 * gets their clips' names and sizes (never a clip's content): for each sport folder, its loose clips by the day they were added
 * (dates in their names, how many, how many .mp4); for each folder, the same clip twice. Read only: nothing is written or moved. */
var DROP_SCAN_MS_ = 20 * 1000, DROP_SCAN_FILES_ = 3000;
function dropTidyScan_(p, year) {
  var M = Core.buildModel(dbReadAll_(), { year: year, now: dbNow_().slice(0, 16) }), units = Core.dropScanUnits(M), from = Math.max(0, Math.floor(Number(p.at) || 0));
  var stop = Date.now() + DROP_SCAN_MS_, groups = {}, doubles = [], i = from;
  var dbl = function (id, where, files) { Core.dropDoubles(files).forEach(function (x) { doubles.push({ folder: id, where: where, name: x.name, bytes: x.bytes, n: x.n }); }); };
  var info = function (f) { var o = { name: '', bytes: 0, day: '' }; try { o.name = String(f.getName()); o.bytes = Number(f.getSize()) || 0; o.day = String(importsWall_(f.getDateCreated()) || '').slice(0, 10); } catch (e) { /* unreadable: no name */ } return o; };
  for (; i < units.length; i++) {
    if (i > from && Date.now() > stop) break;  // at least one folder a call, so it always moves on
    var u = units[i], f = dropTidyFolder_(u.id), n = 0; if (!f) continue;
    if (u.kind === 'sport') {
      var list = [], fl = f.getFiles();
      while (fl.hasNext() && n < DROP_SCAN_FILES_) {
        var x = fl.next(); if (importsTrashed_(x)) continue; n++;
        var o = info(x); if (!o.day) continue; list.push(o);
        var g = groups[u.id + ':' + o.day] = groups[u.id + ':' + o.day] || { dates: {}, clips: 0, mp4: 0 }, cd = Core.dropClipDate(o.name);
        g.clips++; if (/\.mp4$/i.test(o.name)) g.mp4++; if (cd) g.dates[cd] = (g.dates[cd] || 0) + 1;
      }
      dbl(u.id, u.where, list);
    } else {
      var stack = [[f, u.where]];
      while (stack.length && n < DROP_SCAN_FILES_) {
        var top = stack.pop(), files = [], fs = top[0].getFiles();
        while (fs.hasNext() && n < DROP_SCAN_FILES_) { var y = fs.next(); if (importsTrashed_(y)) continue; n++; files.push(info(y)); }
        dbl(String(top[0].getId()), top[1], files);
        var subs = top[0].getFolders(); while (subs.hasNext()) { var sf = subs.next(); if (!importsTrashed_(sf)) stack.push([sf, top[1] + ' › ' + String(sf.getName())]); }
      }
    }
  }
  return { scan: { at: i, total: units.length, groups: groups, doubles: doubles }, done: i >= units.length };
}
/** Under the lock: the journal, and (apply) one row's Drop-offs changes: dir 'do' once it has moved, 'undo' once it is back. */
function dropTidyWrite_(j, it, dir) {
  var lock = dbLock_(), changed = false;
  try {
    var d = dir ? dbReadAll_() : dbRead_(['Settings']);
    if (dir === 'do' && it) {
      var M = Core.buildModel(d, { year: j.year, now: dbNow_().slice(0, 16) }), ch = Core.dropTidyRows(M, it), tab = d[Core.DROP_TAB] || [];
      it.rows = ch.sets;
      ch.sets.forEach(function (s) { tab.forEach(function (r) { if (String(r['Drop Key']) === s.key) Object.keys(s.set).forEach(function (c) { r[c] = s.set[c]; }); }); });
      if (ch.remove) { var gone = tab.filter(function (r) { return String(r['Drop Key']) === ch.remove; })[0]; if (gone) { it.removed = Object.assign({}, gone); d[Core.DROP_TAB] = tab.filter(function (r) { return r !== gone; }); } }
      changed = ch.sets.length > 0 || !!it.removed;
    } else if (dir === 'undo' && it) {
      var t2 = d[Core.DROP_TAB] = d[Core.DROP_TAB] || [];
      (it.rows || []).forEach(function (s) { t2.forEach(function (r) { if (String(r['Drop Key']) === s.key) Object.keys(s.was || {}).forEach(function (c) { r[c] = s.was[c]; }); }); });
      if (it.removed && !t2.some(function (r) { return String(r['Drop Key']) === String(it.removed['Drop Key']); })) t2.push(it.removed);
      changed = (it.rows || []).length > 0 || !!it.removed; it.rows = []; it.removed = null;
    }
    dbSetting_(d, Core.DROP_TIDY_KEY, JSON.stringify(j));
    if (changed) dbBumpRevision_(d);
    dbWrite_(d, changed ? [Core.DROP_TAB, 'Settings'] : ['Settings']);
  } finally { lock.releaseLock(); }
}
function dropTidyView_(year, o) { var db = dbReadAll_(); return Object.assign(viewFor_(db, year), o); }
function dropTidyObj_(it) { try { var x = it.rowKind === 'File' ? DriveApp.getFileById(it.id) : DriveApp.getFolderById(it.id); return importsTrashed_(x) ? null : x; } catch (e) { return null; } }
function dropTidyParents_(x) { var out = []; try { var ps = x.getParents(); while (ps.hasNext()) out.push(String(ps.next().getId())); } catch (e) { /* none */ } return out; }
function dropTidyFolder_(id) { try { var f = DriveApp.getFolderById(id); return importsTrashed_(f) ? null : f; } catch (e) { return null; } }
/** A file added or changed in the last hour, in it or in a folder inside it (looked at up to 3000 files): still receiving uploads. */
function dropTidyBusy_(x, isFolder) {
  var since = Date.now() - DROP_BUSY_MS_, n = 0;
  var fresh = function (f) { try { return Number(f.getLastUpdated()) > since || Number(f.getDateCreated()) > since; } catch (e) { return false; } };
  if (!isFolder) return fresh(x);
  var stack = [x];
  while (stack.length && n < 3000) {
    var f = stack.pop(), fs = f.getFiles(); while (fs.hasNext()) { n++; if (fresh(fs.next())) return true; }
    var subs = f.getFolders(); while (subs.hasNext()) stack.push(subs.next());
  }
  return false;
}
/** A folder by path under root, made when missing (made: the ids it made, for Undo). */
function dropTidyPath_(root, path, made) {
  var f = root;
  (path || []).forEach(function (nm) {
    var it = f.getFoldersByName(String(nm)), got = null; while (it.hasNext() && !got) { var c = it.next(); if (!importsTrashed_(c)) got = c; }
    if (!got) { got = f.createFolder(String(nm)); made.push(String(got.getId())); }
    f = got;
  });
  return f;
}
/** PiRaiders › <year> › Footage (Settings › Footage Folder: <year>, else found by name, else made). → folder, or null without a PiRaiders folder. */
function dropTidyShelf_(S, year, made) {
  var key = Core.DROP_SHELF_KEY + ': ' + year, id = String(S[key] || '');
  if (id) { var f = dropTidyFolder_(id); if (f) return f; }
  var main = driveMainFolder_(S); if (!main) return null;
  var dl = dlFolder_(S, 'footage', { year: year });  // Q-052: Current year › Independent › Footage
  var y = dl ? dl.folder : driveYearFolder_(main, year), shelf = dropTidyPath_(y, [Core.DROP_SHELF], made);
  var lock = dbLock_();
  try { var db = dbRead_(['Settings']); dbSetting_(db, key, shelf.getId()); dbWrite_(db, ['Settings']); } finally { lock.releaseLock(); }
  return shelf;
}
function dropTidyBegin_(p, S, year, j, sum) {
  if (j && !sum.settled) return { error: 'A tidy stopped partway: finish it or undo what moved first.', tidy: j };
  var db = dbReadAll_(), M = Core.buildModel(db, { year: year, now: dbNow_().slice(0, 16) });
  var nj = Core.dropTidyStart(M, Array.isArray(p.keys) ? p.keys.map(String) : [], { now: dbNow_().slice(0, 16), scan: p.scan });
  if (!nj) return { error: 'Nothing to move: tick a row first (at most ' + Core.DROP_TIDY_MAX + ' at a time).' };
  if (nj.items.some(function (it) { return it.kind === 'file'; }) && !driveMainFolder_(S)) return { error: 'Make the PiRaiders folder first (Settings › General › Google Drive): games you’ve looked at go in PiRaiders › ' + year + ' › Footage.' };
  if (nj.items.some(function (it) { return it.kind === 'both'; }) && !dropTidyFolder_(String(S['Footage Folder ID'] || ''))) return { error: 'The Drop Off folder can’t be opened: check Settings › Independent › Drop-offs.' };
  nj.items.forEach(function (it) {  // where each one is now: the place every later step checks against
    if (Core.dropTidyClips(it)) { it.from = String(it.id).split(':')[0]; it.day = String(it.id).split(':')[1] || ''; return; }
    var x = dropTidyObj_(it); if (!x) { it.state = 'skipped'; it.why = 'it can’t be opened (gone from Drive?)'; return; }
    it.from = dropTidyParents_(x)[0] || '';
  });
  if (JSON.stringify(nj).length > DROP_TIDY_CELL_ / 2) return { error: 'Too much for one tidy: tick fewer rows (the rest next time).' };  // bug-check: room to grow as it moves
  var lock = dbLock_();
  try {  // bug-check: a second window started one meanwhile
    var d = dbRead_(['Settings']), cur = Core.dropTidyRead(Core.settingsMap(d));
    if (cur && !Core.dropTidySum(cur).settled) return { error: 'A tidy stopped partway: finish it or undo what moved first.', tidy: cur };
    dbSetting_(d, Core.DROP_TIDY_KEY, JSON.stringify(nj)); dbWrite_(d, ['Settings']);
  } finally { lock.releaseLock(); }
  return { tidy: nj };
}
/** One row: prepare (check, find or make where it goes, list the clips) and write moving; then move; then write done. */
function dropTidyStep_(j, year) {
  var it = j.items.filter(function (x) { return x.state === 'moving'; })[0] || j.items.filter(function (x) { return x.state === 'todo'; })[0];
  if (!it) { j.state = 'done'; dropTidyWrite_(j); return dropTidyView_(year, { tidy: j, done: true }); }
  var stopAt = Date.now() + DROP_TIDY_MS_, S = Core.settingsMap(dbRead_(['Settings']));
  var skip = function (why) { it.state = 'skipped'; it.why = why; dropTidyWrite_(j); return { tidy: j }; };
  if (it.state === 'todo') {
    var made = [], dest = null;
    if (Core.dropTidyClips(it)) {
      var src = dropTidyFolder_(it.from); if (!src) return skip('its folder can’t be opened (gone from Drive?)');
      if (it.kind === 'highlight') { dest = dropTidyFolder_(String(it.hl || '')); if (!dest) return skip('its Highlights folder can’t be opened'); }  // Q-013 (3221)
      else {
        var evRow = (dbRead_(['Events']).Events || []).filter(function (e) { return String(e['Event Key']) === it.event; })[0];
        dest = evRow ? dropTidyFolder_(String(evRow['Footage Folder ID'] || '')) : null; if (!dest) return skip('its game’s folder can’t be opened');
      }
      var files = [], since = Date.now() - DROP_BUSY_MS_, busy = false, fl = src.getFiles();
      while (fl.hasNext()) {
        var f = fl.next(); if (importsTrashed_(f)) continue;
        var day = ''; try { day = String(importsWall_(f.getDateCreated()) || '').slice(0, 10); } catch (e) { day = ''; }
        if (day !== it.day) continue;
        if (it.kind === 'highlight' && !/\.mp4$/i.test(String(f.getName()))) continue;  // Q-013 bug-check: only the crew's .mp4s ever go to Highlights, whatever the page sent
        try { if (Number(f.getDateCreated()) > since) busy = true; } catch (e) { /* no date */ }
        if (files.length < DROP_TIDY_FILES_) files.push(String(f.getId()));
      }
      if (busy) return skip('still receiving uploads (a clip in the last hour): Tidy up again later');
      if (!files.length) return skip('nothing left to move (moved by hand since?)');
      var later = j.items.filter(function (x) { return x.state === 'todo'; }).length, room = Math.max(0, Math.floor((DROP_TIDY_CELL_ - JSON.stringify(j).length - 600 * later) / 80));  // bug-check: room for the rows still to come  // the journal must fit one Sheet cell (each id is kept twice while it moves)
      if (room < files.length) files = files.slice(0, room);
      if (!files.length) return skip('too much in one tidy: Tidy up again for these');
      it.files = files; it.moved = [];
    } else {
      var x = dropTidyObj_(it); if (!x) return skip('it can’t be opened (gone from Drive?)');
      if (dropTidyParents_(x).indexOf(it.from) < 0) return skip('it was moved by hand since: left where it is');
      if (dropTidyBusy_(x, it.rowKind !== 'File')) return skip('still receiving uploads (a clip in the last hour): Tidy up again later');
      if (it.kind === 'file') { var shelf = dropTidyShelf_(S, year, made); if (!shelf) return skip('there is no PiRaiders folder'); dest = dropTidyPath_(shelf, (it.to || []).slice(1), made); }
      else { var root = dropTidyFolder_(String(S['Footage Folder ID'] || '')); if (!root) return skip('the Drop Off folder can’t be opened'); dest = dropTidyPath_(root, it.to || [], made); }
    }
    it.dest = String(dest.getId()); it.state = 'moving'; j.made = (j.made || []).concat(made);
    dropTidyWrite_(j);  // BEFORE the move: what is about to move, and where
  }
  var destF = dropTidyFolder_(it.dest); if (!destF) return skip('where it goes can’t be opened');
  if (Core.dropTidyClips(it)) {
    it.moved = it.moved || []; it.failed = 0;
    for (var i = 0; i < (it.files || []).length; i++) {
      var fid = it.files[i]; if (it.moved.indexOf(fid) >= 0) continue;
      if (Date.now() > stopAt) { dropTidyWrite_(j); return { tidy: j, more: true }; }  // still moving: the next call carries on
      var cf = null; try { cf = DriveApp.getFileById(fid); } catch (e) { cf = null; }
      if (!cf || importsTrashed_(cf)) continue;
      var ps = dropTidyParents_(cf);
      if (ps.indexOf(it.dest) >= 0) { it.moved.push(fid); continue; }  // moved before a stop
      if (ps.indexOf(it.from) < 0) continue;  // moved by hand since
      try { cf.moveTo(destF); it.moved.push(fid); } catch (e) { it.failed++; }
    }
    if (!it.moved.length) { it.state = 'skipped'; it.why = it.failed ? 'Drive wouldn’t move them (a student’s clips)' : 'nothing left to move (moved by hand since?)'; dropTidyWrite_(j); return { tidy: j }; }
    if (it.failed) it.why = Core.plural(it.failed, 'clip') + ' Drive wouldn’t move stayed';
    it.files = null;  // done: moved is the list Undo needs
  } else {
    var obj = dropTidyObj_(it); if (!obj) return skip('it can’t be opened (gone from Drive?)');
    var pp = dropTidyParents_(obj);
    if (pp.indexOf(it.dest) < 0) {
      if (pp.indexOf(it.from) < 0) return skip('it was moved by hand since: left where it is');
      try { obj.moveTo(destF); }
      catch (e) {
        if (it.kind !== 'file') return skip('Drive won’t let your account move it (a student’s folder): it stays where it is');
        var sc = dropTidyShortcut_(destF, it.id);  // 3217: a student's folder: a shortcut in Footage, the folder stays put
        if (!sc) { try { sc = destF.createShortcut(it.id); } catch (e2) { return skip('Drive won’t move it or make a shortcut to it'); } }
        it.shortcut = String(sc.getId()); dropTidyWrite_(j);  // bug-check: journaled at once, so a stop now never leaves it behind
      }
    }
    if (!it.shortcut && it.rename && String(obj.getName()) !== it.rename) {
      var was = String(obj.getName()); it.oldName = it.oldName || was; dropTidyWrite_(j);  // bug-check: the old name is kept BEFORE the rename
      try { obj.setName(it.rename); } catch (e) { it.oldName = ''; it.why = 'kept its name (Drive wouldn’t rename it)'; }
    }
  }
  it.state = 'done';
  if (!j.items.some(function (x) { return x.state === 'todo' || x.state === 'moving'; })) j.state = 'done';
  dropTidyWrite_(j, it, 'do');  // AFTER the move: done, and the Drop-offs rows follow
  return j.state === 'done' ? dropTidyView_(year, { tidy: j, done: true }) : { tidy: j };
}
/** A shortcut to target already in folder (one a stopped step made), or null. */
function dropTidyShortcut_(folder, target) {
  try { var fs = folder.getFiles(); while (fs.hasNext()) { var f = fs.next(); if (!importsTrashed_(f) && f.getTargetId && String(f.getTargetId() || '') === String(target)) return f; } } catch (e) { /* none */ }
  return null;
}
/** Undo, one row per call from the last: each moved thing goes back only if it is still where the tidy put it. At the end, the folders
 * the tidy made are trashed only when empty, and the rows it never reached are marked not moved. */
function dropTidyUndoStep_(j, year) {
  if (j.state === 'undone') return { error: 'Nothing to undo.', tidy: j };  // bug-check: a tidy stopped before anything moved settles here too
  var stopAt = Date.now() + DROP_TIDY_MS_;
  if (j.state !== 'undoing') { j.state = 'undoing'; dropTidyWrite_(j); }
  var back = j.items.filter(function (x) { return x.state === 'undoing' || x.state === 'done' || x.state === 'moving'; }), it = back[back.length - 1];
  if (!it) {
    var trashed = [];
    (j.made || []).slice().reverse().forEach(function (id) {
      var f = dropTidyFolder_(id); if (!f) return;
      var live = function (l) { while (l.hasNext()) if (!importsTrashed_(l.next())) return true; return false; };
      if (live(f.getFiles()) || live(f.getFolders())) return;
      try { f.setTrashed(true); trashed.push(id); } catch (e) { /* stays */ }
    });
    j.items.forEach(function (x) { if (x.state === 'todo') { x.state = 'skipped'; x.why = 'not moved'; } });
    j.state = 'undone'; j.made = (j.made || []).filter(function (id) { return trashed.indexOf(id) < 0; });
    dropTidyWrite_(j);
    var S = Core.settingsMap(dbRead_(['Settings'])), key = Core.DROP_SHELF_KEY + ': ' + year;
    if (trashed.indexOf(String(S[key] || '')) >= 0) { var lk = dbLock_(); try { var sd = dbRead_(['Settings']); dbSetting_(sd, key, ''); dbWrite_(sd, ['Settings']); } finally { lk.releaseLock(); } }
    return dropTidyView_(year, { tidy: j, done: true });
  }
  if (it.state !== 'undoing') { it.state = 'undoing'; it.why = ''; dropTidyWrite_(j); }  // BEFORE moving back
  var from = dropTidyFolder_(it.from);
  if (Core.dropTidyClips(it)) {
    var ids = (it.moved || []).concat(it.files || []).filter(function (v, i, a) { return a.indexOf(v) === i; });
    var stuck = 0;
    for (var i = 0; i < ids.length; i++) {
      if (Date.now() > stopAt) return { tidy: j, more: true };
      var f = null; try { f = DriveApp.getFileById(ids[i]); } catch (e) { f = null; }
      if (f && dropTidyParents_(f).indexOf(it.dest) >= 0) { if (!from) stuck++; else try { f.moveTo(from); } catch (e) { stuck++; } }
    }
    if (stuck) it.why = Core.plural(stuck, 'clip') + (from ? ' Drive wouldn’t move back' : ' stayed: the folder they came from is gone');
  } else if (it.shortcut || (it.kind === 'file' && it.dest && dropTidyFolder_(it.dest) && dropTidyShortcut_(dropTidyFolder_(it.dest), it.id))) {
    var sid = it.shortcut || String(dropTidyShortcut_(dropTidyFolder_(it.dest), it.id).getId());  // bug-check: one a stopped step made
    try { var s = DriveApp.getFileById(sid); if (!importsTrashed_(s)) s.setTrashed(true); } catch (e) { /* gone already */ }
  } else {
    var obj = dropTidyObj_(it), ps0 = obj ? dropTidyParents_(obj) : [];
    if (obj && from && ps0.indexOf(it.dest) >= 0) { try { obj.moveTo(from); } catch (e) { it.why = 'Drive wouldn’t move it back'; } }
    else if (obj && !from && ps0.indexOf(it.dest) >= 0) it.why = 'the folder it came from is gone: left where it is';
    else if (obj && ps0.indexOf(it.from) < 0) it.why = 'moved by hand since: left where it is';  // bug-check: already home (a stopped Undo) says nothing
    if (obj && it.oldName) { try { obj.setName(it.oldName); } catch (e) { /* keeps the app's name */ } }
  }
  it.state = 'undone';
  dropTidyWrite_(j, it, (it.rows || []).length || it.removed ? 'undo' : '');  // the rows were changed only once it was done
  return { tidy: j, more: true };
}

/* ------------------------------------------------------------------ R-182 (row 24v; decisions 3915–3924): the Drop Off moves into
 * PiRaiders at the roll-over. apiDropRoll runs after apiRollover (as the media line does), so the new year is saved first and a Drive
 * failure only says what to do by hand. It makes only empty folders and never touches last year's folder (3921, 3922). Once a day the app
 * shares the folder it made, and only while that folder is the Footage folder (3923), with that year's active students' school emails as
 * editors (3918): never link sharing, never personal emails, editors can't share it further. Settings keep counts only. */
/** After the roll-over (p: { from, to }): make PiRaiders › <to> › Drop Off with its folders, make it the Footage folder and share it. */
function apiDropRoll(p) {
  ownerOnly_(); p = p || {};
  var from = String(p.from || ''), to = String(p.to || '');
  if (!/^\d{4}-\d{4}$/.test(from) || !/^\d{4}-\d{4}$/.test(to) || from >= to) throw new Error('Pick the school years first.');
  var db = dbReadAll_(), S = Core.settingsMap(db), main = driveMainFolder_(S), name = String(S['Program Name'] || 'PiRaiders');
  if (!main || backupsShared_(main)) throw new Error('Your ' + name + ' folder isn’t ready (or it’s shared), so the ' + to + ' Drop Off isn’t made.');
  var cur = Core.dropYearId(S, to), drop = null;
  if (cur) { try { drop = DriveApp.getFolderById(cur); if (importsTrashed_(drop)) drop = null; } catch (e) { drop = null; } }
  if (!drop) { var dld = dlNamed_(S, 'drop', Core.DROP_FOLDER_NAME, { year: to }); drop = dld ? dld.folder : driveChild_(driveYearFolder_(main, to), Core.DROP_FOLDER_NAME); }  // a second press finds the same folder (Q-052: Current year › Independent › Drop Off)
  var id = String(drop.getId()), M = Core.buildModel(db, { year: from, now: dbNow_().slice(0, 16) }), schools = {}, subs = Core.dropRollFolders(M, S);
  var tops = {};
  subs.forEach(function (x) { var f = driveChild_(drop, x.name); tops[x.name] = f; if (x.school) schools[x.school] = { id: String(f.getId()), name: x.name }; });
  // Q-015 (3223): fresh sport folders like this year's ("WHS Tennis" in WHS File Drop Off), kept so next year's roll-over may trash the empty ones.
  var sports = Core.dropRollSports(M, S), sportIds = [];
  sports.forEach(function (x) { if (tops[x.parent]) sportIds.push(String(driveChild_(tops[x.parent], x.name).getId())); });
  var lock = dbLock_(60000);
  try {
    var d = dbRead_(['Settings']), S2 = Core.settingsMap(d), foot = String(S2['Footage Folder ID'] || '');
    dbSetting_(d, Core.DROP_FOLDER_KEY + ': ' + to, 'https://drive.google.com/drive/folders/' + id);
    dbSetting_(d, Core.DROP_SPORTS_KEY + ': ' + to, sportIds.length ? JSON.stringify({ ids: sportIds }) : '');
    if (foot !== id) {
      if (foot && !S2[Core.DROP_OLD_KEY + ': ' + to]) dbSetting_(d, Core.DROP_OLD_KEY + ': ' + to, JSON.stringify({ id: foot, from: from }));
      dbSetting_(d, 'Footage Folder ID', id); dbSetting_(d, Core.DROP_SCHOOLS_KEY, JSON.stringify(schools)); dbSetting_(d, Core.FOOTAGE_PROBLEM_KEY, '');
    }
    dbBumpRevision_(d); dbWrite_(d, ['Settings']);
  } finally { lock.releaseLock(); }
  var sh = null; try { sh = dropShare_(to); } catch (e) { console.warn('Drop Off sharing: ' + e.message); }
  var where = Core.dropRollWhere(S, to, name);
  var msg = where + ' is ready, with ' + subs.map(function (x) { return x.name; }).join(', ') + '. It’s the sign-up sheet’s Footage folder now' +
    (sh && !sh.why ? ', shared with ' + sh.students + (sh.students === 1 ? ' student’s school email' : ' students’ school emails') : '') + '.' +
    (sh && sh.why ? ' ' + sh.why : '') + (sh && sh.off ? ' ' + Core.plural(sh.off, 'student') + ' with no school email on file can’t upload: fix it in People › Roster.' : '') +
    (sports.length ? ' Sport folders: ' + sports.map(function (x) { return x.name; }).join(', ') + '.' : '');
  return Object.assign(viewFor_(dbReadAll_(), to), { where: where, message: msg });
}

/* ------------------------------------------------------------------ Q-015 (3223, his Keep "Never delete", Nov 19): the roll-over's Footage
 * line. The page drives both, one short call at a time (row 9m's rule): apiFootageRoll makes PiRaiders › <to> › Footage on its first call,
 * then checks the folders Core.footageTrashList names and trashes one only when it is the app's (owned by this account), not trashed and
 * holds nothing at all; a file or folder in it, or any doubt, leaves it. Drive keeps its trash 30 days. A second press checks again and
 * trashes nothing twice. apiFootageSize only reads: names of nothing, sizes and counts of a year's Footage, carried call to call. */
var FOOT_MS_ = 20 * 1000;
/** p: { from, to, pos } → { pos, total, done, trashed (this call), made, message? }. Owner only. */
function apiFootageRoll(p) {
  ownerOnly_(); p = p || {};
  var from = String(p.from || ''), to = String(p.to || ''), pos = Math.max(0, Math.floor(Number(p.pos) || 0));
  if (!/^\d{4}-\d{4}$/.test(from) || !/^\d{4}-\d{4}$/.test(to) || from >= to) throw new Error('Pick the school years first.');
  var db = dbReadAll_(), S = Core.settingsMap(db), made = false;
  if (!pos) {
    var main = driveMainFolder_(S);
    if (main && !backupsShared_(main)) { try { made = !!dropTidyShelf_(S, to, []); } catch (e) { console.warn('Footage folder: ' + e.message); } }  // never into a folder he shared
  }
  var list = Core.footageTrashList(Core.buildModel(db, { year: from, now: dbNow_().slice(0, 16) }), S), stopAt = Date.now() + FOOT_MS_, me = importsMe_(), n = 0;
  var live = function (it) { while (it.hasNext()) if (!importsTrashed_(it.next())) return true; return false; };
  while (pos < list.length && (Date.now() < stopAt || pos === Number(p.pos || 0))) {
    var f = dropTidyFolder_(list[pos].id); pos++;
    if (!f || !me || !importsOwned_(f, me)) continue;
    try { if (live(f.getFiles()) || live(f.getFolders())) continue; f.setTrashed(true); n++; } catch (e) { console.warn('Footage: one folder was left as it is.'); }
  }
  var lock = dbLock_();
  try {
    var d = dbRead_(['Settings']), was = Core.footageRollLast(Core.settingsMap(d), to);
    dbSetting_(d, Core.FOOT_ROLL_KEY + ': ' + to, JSON.stringify({ at: dbNow_().slice(0, 16), trashed: (Number(p.pos) > 0 ? was.trashed : 0) + n, made: made || was.made }));
    dbWrite_(d, ['Settings']);
  } finally { lock.releaseLock(); }
  var out = { pos: pos, total: list.length, done: pos >= list.length, trashed: n, made: made };
  if (out.done) {
    var last = Core.footageRollLast(Core.settingsMap(dbRead_(['Settings'])), to), name = String(S['Program Name'] || 'PiRaiders');
    out.message = (last.made ? name + ' › ' + to + ' › Footage is ready. ' : '') + (last.trashed ? Core.plural(last.trashed, 'empty folder') + ' the app made ' + (last.trashed === 1 ? 'is' : 'are') + ' in Drive’s trash (kept 30 days).' : 'No empty folders to trash.') + ' No footage was deleted.';
    return Object.assign(viewFor_(dbReadAll_(), to), out);
  }
  return out;
}
/** p: { year, carry } → { year, done, bytes, files, games, carry }. One year's PiRaiders › <year> › Footage: every file's size, and its games
 * (the folders, or shortcuts to a student's folder, at school › sport › game). Read only; owner only. */
function apiFootageSize(p) {
  ownerOnly_(); p = p || {};
  var year = String(p.year || ''), S = Core.settingsMap(dbRead_(['Settings'])), y = Core.footageYears(S).filter(function (x) { return x.year === year; })[0];
  if (!y) throw new Error('No Footage folder for ' + year + '.');
  var rootId = y.id;
  if (y.path && !(p.carry && Array.isArray(p.carry.todo))) {
    var af = dlFind_(S, y.path); if (!af) return { year: year, done: true, bytes: 0, files: 0, games: 0, carry: null };
    rootId = String(af.getId());
  }
  var c = p.carry && Array.isArray(p.carry.todo) ? p.carry : { todo: [[rootId, 0]], bytes: 0, files: 0, games: 0, seen: [] }, stopAt = Date.now() + FOOT_MS_, first = true;
  c.seen = Array.isArray(c.seen) ? c.seen : [];
  while (c.todo.length && (first || Date.now() < stopAt)) {
    first = false;
    var t = c.todo.shift(), f = dropTidyFolder_(String(t[0])), depth = Number(t[1]) || 0; if (!f) continue;
    var fs = f.getFiles();
    while (fs.hasNext()) {
      var x = fs.next(); if (importsTrashed_(x)) continue;
      var tid = ''; try { tid = x.getTargetId ? String(x.getTargetId() || '') : ''; } catch (e) { tid = ''; }
      if (tid) { if (c.seen.indexOf(tid) < 0 && dropTidyFolder_(tid)) { c.seen.push(tid); if (depth + 1 === 3) c.games++; c.todo.push([tid, 9]); } continue; }  // 3217: a student's game folder, by its shortcut
      c.bytes += Number(x.getSize()) || 0; c.files++;
    }
    var ds = f.getFolders();
    while (ds.hasNext()) { var g = ds.next(); if (importsTrashed_(g)) continue; if (depth + 1 === 3) c.games++; c.todo.push([String(g.getId()), depth + 1]); }
  }
  return { year: year, done: !c.todo.length, bytes: c.bytes, files: c.files, games: c.games, carry: c };
}
/** Hourly: once a day, the sharing check (only on the folder the app made, while it's in use). */
function dropShareAuto_() {
  var S = Core.settingsMap(dbRead_(['Settings'])), year = String(S['Active School Year'] || '');
  if (!Core.dropAppMade(S, year) || Core.dropShareLast(S).at.slice(0, 10) === dbNow_().slice(0, 10)) return null;
  return dropShare_(year);
}
/** Share the app's Drop Off for year with that year's active students' school emails; take off a student who isn't on the list any more
 * (someone who isn't a student, a co-teacher you added, stays). → { at, students, added, removed, off, why } (also kept in Drop-off Share). */
function dropShare_(year) {
  var db = dbReadAll_(), S = Core.settingsMap(db);
  if (!Core.dropAppMade(S, year)) return null;
  var out = { at: dbNow_().slice(0, 16), students: 0, added: 0, removed: 0, off: 0, why: '' }, f = null;
  try { f = DriveApp.getFolderById(Core.dropYearId(S, year)); if (importsTrashed_(f)) f = null; } catch (e) { f = null; }
  if (!f) out.why = 'The Drop Off folder can’t be opened (was it moved or deleted?), so it isn’t shared with the students.';
  else {
    var M = Core.buildModel(db, { year: year, now: out.at }), dom = Core.contactDomain(S), list = Core.dropShareList(M, dom), me = importsMe_(), at = '@' + dom;
    out.students = list.emails.length; out.off = list.off.length;
    try { if (f.getSharingAccess && DriveApp.Access && f.getSharingAccess() !== DriveApp.Access.PRIVATE) f.setSharing(DriveApp.Access.PRIVATE, DriveApp.Permission ? DriveApp.Permission.NONE : 'NONE'); } catch (x) { console.warn('Drop Off link sharing: ' + x.message); }
    try { if (f.setShareableByEditors) f.setShareableByEditors(false); } catch (x) { console.warn('Drop Off: ' + x.message); }
    var isStudent = {}; (db.Students || []).forEach(function (st) { ['Student Email', 'Personal Email'].forEach(function (k) { var e = String(st[k] || '').trim().toLowerCase(); if (e) isStudent[e] = 1; }); });
    var want = {}; list.emails.forEach(function (e) { want[e] = 1; });
    var have = {}; (f.getEditors() || []).forEach(function (u) { var e = String(u.getEmail()).toLowerCase(); if (e) have[e] = 1; });
    var gone = function (e) { return !want[e] && e !== me && (isStudent[e] || e.slice(-at.length) === at); };
    Object.keys(want).forEach(function (e) { if (have[e]) return; try { f.addEditor(e); out.added++; } catch (x) { console.warn('Drop Off: one student couldn’t be added.'); /* never Drive's message: it can hold the address */ } });
    Object.keys(have).forEach(function (e) { if (!gone(e)) return; try { f.removeEditor(e); out.removed++; } catch (x) { console.warn('Drop Off: one student couldn’t be taken off.'); } });
    if (f.getViewers) (f.getViewers() || []).forEach(function (u) { var e = String(u.getEmail()).toLowerCase(); if (e && gone(e)) { try { f.removeViewer(e); out.removed++; } catch (x) { console.warn('Drop Off: one viewer couldn’t be taken off.'); } } });
  }
  var lock = dbLock_();
  try { var d = dbRead_(['Settings']); dbSetting_(d, Core.DROP_SHARE_KEY, JSON.stringify(out)); dbWrite_(d, ['Settings']); } finally { lock.releaseLock(); }
  return out;
}
/** Settings › Independent › Drop-offs › Check now (the sharing line). */
function apiDropShare() {
  ownerOnly_();
  var year = String(Core.settingsMap(dbRead_(['Settings']))['Active School Year'] || ''), r = dropShare_(year);
  if (!r) throw new Error('The app shares only the Drop Off it made, while it’s the Footage folder.');
  return Object.assign(viewFor_(dbReadAll_(), year), { message: r.why || ('Shared with ' + Core.plural(r.students, 'student') + (r.added ? ', ' + r.added + ' added' : '') + (r.removed ? ', ' + r.removed + ' taken off' : '') + '.') });
}

/* ------------------------------------------------------------------ R-161 part 1a (decisions 3185–3198, 3766): football highlights
 * linked by their names. Every hour the app lists the top of PiRaiders › <year> › Highlights (Settings › Highlights Folder: <year>, else
 * found by name; the look never makes it, decision 3815): each clip's or folder's name, size and date, a folder's clips counted one level down.
 * Nothing is opened, moved, renamed, shared or trashed. Under the lock, Core.highlightPlan links what fits one game (an Event Files row,
 * Kind Highlights) and Settings › Highlights Look: <year> keeps the list (the pass window's loose ones) and the ids linked once. */
var HL_MS_ = 60 * 1000;
function highlightAutoLook_() {
  var db = dbRead_(['Settings', 'School Years']), S = Core.settingsMap(db), year = String(S['Active School Year'] || '');
  if (!year) return null;
  return highlightLook_(S, year);
}
function highlightFolder_(S, year) {
  var id = String(S[Core.HL_FOLDER_KEY + ': ' + year] || '');
  if (id) { try { var f = DriveApp.getFolderById(id); if (!importsTrashed_(f)) return f; } catch (e) { /* gone: found by name below */ } }
  var main = driveMainFolder_(S); if (!main) return null;
  var y = Core.dlOn(S) ? dlFind_(S, Core.dlHome('highlights', { year: year, active: S['Active School Year'] })) : driveYearFind_(main, year); if (!y) return null;  // Q-052: Current year › Independent (found, never made)
  var it = y.getFoldersByName('Highlights'); while (it.hasNext()) { var h = it.next(); if (!importsTrashed_(h)) return h; }
  return null;
}
function highlightLook_(S, year) {
  var root = highlightFolder_(S, year); if (!root) return null;
  var now = dbNow_().slice(0, 16), stopAt = Date.now() + HL_MS_, items = [];
  var day = function (d) { return String(importsWall_(d) || '').slice(0, 16); };
  var add = function (it, folder) {
    if (items.length >= Core.HL_MAX_ITEMS || Date.now() > stopAt) return;
    if (it.isTrashed && it.isTrashed()) return;
    var files = 0, bytes = 0, at = '';
    try { at = day(it.getDateCreated()); } catch (e) { at = ''; }
    if (folder) { var fs = it.getFiles(); while (fs.hasNext() && files < 500) { var x = fs.next(); if (x.isTrashed && x.isTrashed()) continue; files++; try { bytes += Number(x.getSize()) || 0; } catch (e) { /* a shortcut has no size */ } } }
    else { files = 1; try { bytes = Number(it.getSize()) || 0; } catch (e) { bytes = 0; } }
    items.push({ id: it.getId(), kind: folder ? 'Folder' : 'File', name: String(it.getName()).slice(0, 200), files: files, bytes: bytes, at: at });
  };
  try {
    var subs = root.getFolders(); while (subs.hasNext()) add(subs.next(), true);
    var fs = root.getFiles(); while (fs.hasNext()) add(fs.next(), false);
  } catch (e) { console.warn('Highlights: ' + e.message); }
  var lock = dbLock_(), plan = { adds: [], updates: [], linked: 0, loose: 0 };
  try {
    var d = dbReadAll_(), M = Core.buildModel(d, { year: year, now: now }), key = Core.HL_LOOK_KEY + ': ' + year, was = Core.highlightLook(Core.settingsMap(d), year);
    plan = Core.highlightPlan(M, items, { now: now, seen: was.seen, keyMax: Core.nextKey('Event Files', d['Event Files'] || []) });
    d['Event Files'] = d['Event Files'] || [];
    plan.adds.forEach(function (r) { d['Event Files'].push(r); });
    plan.updates.forEach(function (u) { d['Event Files'].forEach(function (r) { if (String(r['File Key']) === u.key) r.Notes = u.Notes; }); });
    var look = Core.highlightLookValue({ at: now, folder: root.getId(), items: items, seen: plan.seen });  // bug-check: under a cell's 50,000 characters
    var changed = plan.adds.length || plan.updates.length, lookChanged = JSON.stringify(Object.assign({}, was, { at: '', why: '' })) !== JSON.stringify({ at: '', folder: root.getId(), items: items, seen: plan.seen, why: '' });
    if (changed || lookChanged) {
      dbSetting_(d, key, look);
      if (changed) dbBumpRevision_(d);
      dbWrite_(d, changed ? ['Event Files', 'Settings'] : ['Settings']);
    }
  } finally { lock.releaseLock(); }
  return { linked: plan.linked || 0, loose: plan.loose || 0, items: items.length };
}
/** R-161 part 1b (3185): Make the folders, on his press in the pass window. Makes PiRaiders › <year> › Highlights if it isn't there
 * (keeping it in Settings › Highlights Folder: <year>), then one folder per pass game named like the game (Core.gameFolderName) when
 * no folder of that name is there yet; never renames or moves one. Returns { folder, made: [{ id, name }], had }. p.undo: [ids] →
 * moves to Drive's trash only those folders that are still empty and sit in Highlights (or are that Highlights folder, empty);
 * returns { undone, gone: [ids trashed] } so the page forgets only those. */
var HL_MAKE_MS_ = 4 * 60 * 1000;
function apiHighlightFolders(p) {
  ownerOnly_(); p = p || {};
  var S = Core.settingsMap(dbRead_(['Settings'])), year = String(S['Active School Year'] || '');
  if (!year) return { error: 'There is no school year yet.' };
  var live = function (it) { while (it.hasNext()) { if (!importsTrashed_(it.next())) return true; } return false; };
  var empty = function (f) { return !live(f.getFiles()) && !live(f.getFolders()); };  // what's in the trash doesn't count
  if (p.undo) {
    var root0 = highlightFolder_(S, year), rootId = root0 ? root0.getId() : '', gone = [];
    var ids = (Array.isArray(p.undo) ? p.undo : []).slice(0, 200).map(String), kids = ids.filter(function (id) { return id !== rootId; });
    var inRoot = function (f) { var ps = f.getParents(); while (ps.hasNext()) if (ps.next().getId() === rootId) return true; return false; };
    kids.concat(ids.indexOf(rootId) >= 0 ? [rootId] : []).forEach(function (id) {  // the game folders first, so a Highlights folder it made is empty last
      try { var f = DriveApp.getFolderById(id); if (importsTrashed_(f) || !empty(f) || !(id === rootId || inRoot(f))) return; f.setTrashed(true); gone.push(id); } catch (e) { /* gone already */ }
    });
    if (rootId && gone.indexOf(rootId) >= 0) {  // its Highlights folder went too: the setting no longer points at the trash
      var lk = dbLock_();
      try { var sd = dbRead_(['Settings']); if (String(Core.settingsMap(sd)[Core.HL_FOLDER_KEY + ': ' + year] || '') === rootId) { dbSetting_(sd, Core.HL_FOLDER_KEY + ': ' + year, ''); dbWrite_(sd, ['Settings']); } } finally { lk.releaseLock(); }
    }
    return { undone: gone.length, gone: gone };
  }
  var main = driveMainFolder_(S);
  if (!main) return { error: 'Make the PiRaiders folder first (Settings › General › Google Drive).' };
  var made = [], root = highlightFolder_(S, year), stopAt = Date.now() + HL_MAKE_MS_, more = false;
  if (!root) { var dlh = dlFolder_(S, 'highlights', { year: year }); root = (dlh ? dlh.folder : driveYearFolder_(main, year)).createFolder('Highlights'); made.push({ id: root.getId(), name: 'Highlights' }); }  // Q-052: Current year › Independent › Highlights
  var d = dbReadAll_(), M = Core.buildModel(d, { year: year, now: dbNow_().slice(0, 16) }), had = 0;
  Core.highlightGames(M).forEach(function (ev) {
    if (Date.now() > stopAt) { more = true; return; }
    var name = Core.gameFolderName(ev), it = root.getFoldersByName(name), found = false;
    while (it.hasNext()) { if (!importsTrashed_(it.next())) { found = true; break; } }
    if (found) { had++; return; }
    var f = root.createFolder(name); made.push({ id: f.getId(), name: name });
  });
  var key = Core.HL_FOLDER_KEY + ': ' + year;
  if (String(S[key] || '') !== root.getId()) {
    var lock = dbLock_();
    try { var db = dbRead_(['Settings']); dbSetting_(db, key, root.getId()); dbWrite_(db, ['Settings']); } finally { lock.releaseLock(); }
  }
  return { folder: root.getId(), made: made, had: had, more: more };
}

/* ------------------------------------------------------------------ 2.71.0 (R-74 rungs 4 and 7, decisions 1541, 1542, 1931–)
 * Photos: an item's photos (and receipts) go in PiRaiders › Inventory › <tag>, folders nobody else can open (else My Drive ›
 * PiRaiders Inventory › <tag>). The page keeps the Item Log row; the server only puts the file in Drive.
 * The QR report form: one Google Form for good (Settings › Gear Report …), two questions (Tag on the label, What's wrong?), school
 * sign-in. Each label's QR code opens it with the tag filled in. Every hour (and Read the reports now) new answers become Problem
 * rows in the Item Log; an email is never kept, only the student key when it's a student's school email on file. */
function invPhotoFolder_(S, it) {
  var main = driveMainFolder_(S), base, dl = dlNamed_(S, 'inventory', Core.INV_FOLDER);  // Q-052: Persistent Library › Equipment › Inventory
  if (dl) { var pf = driveChild_(dl.folder, Core.invPhotoFolderName(it)); return { folder: pf, where: dl.where + ' › ' + pf.getName() }; }
  if (main && !backupsShared_(main)) base = drivePrivateChild_(main, Core.INV_FOLDER);
  else base = drivePrivateChild_(DriveApp.getRootFolder(), 'PiRaiders ' + Core.INV_FOLDER);
  var f = drivePrivateChild_(base, Core.invPhotoFolderName(it));
  return { folder: f, where: (main && !backupsShared_(main) ? main.getName() + ' › ' + Core.INV_FOLDER : 'My Drive › PiRaiders ' + Core.INV_FOLDER) + ' › ' + f.getName() };
}
/** p: { item, mime, data (base64), n } → { id, name, where } or { message }. */
function apiInvPhotoSave(p) {
  ownerOnly_(); p = p || {};
  var db = dbRead_(['Settings', 'Inventory']), S = Core.settingsMap(db);
  var row = (db.Inventory || []).filter(function (r) { return String(r['Item Key']) === String(p.item || ''); })[0];
  if (!row) return { message: 'That item isn’t in Inventory (was it deleted, or not saved yet?).' };
  var ext = Core.INV_PHOTO_MIMES[String(p.mime || '')]; if (!ext) return { message: 'Add a photo (JPG, PNG, HEIC) or a PDF.' };
  var bytes = Utilities.base64Decode(String(p.data || ''));
  if (!bytes.length) return { message: 'That file is empty.' };
  if (bytes.length > Core.INV_PHOTO_MAX) return { message: 'That file is over 10 MB.' };
  var it = { tag: String(row.Tag || ''), name: String(row.Name || '') };
  var place; try { place = invPhotoFolder_(S, it); } catch (e) { return { message: e.message }; }
  var file = place.folder.createFile(Utilities.newBlob(bytes, String(p.mime), Core.invPhotoFileName(it, dbNow_().slice(0, 16), ext, Number(p.n) || 1)));
  return { id: file.getId(), name: file.getName(), where: place.where };
}
/** Build the report form's questions and settings. Returns the Tag question's prefill entry ("entry.123"). */
function invReportBuild_(form, S) {
  var prog = S['Program Name'] || 'PiRaiders';
  form.setCollectEmail(true).setLimitOneResponsePerUser(false).setAllowResponseEdits(false).setShowLinkToRespondAgain(true)
    .setDescription('Something wrong with a piece of ' + prog + ' gear? Tell us here. The QR code on the label fills in its tag. Sign in with your school Google account.')
    .setConfirmationMessage('Thanks. It’s been reported.');
  try { if (FormApp.EmailCollectionType && form.setEmailCollectionType) form.setEmailCollectionType(FormApp.EmailCollectionType.VERIFIED); } catch (e) { /* older forms */ }
  try { form.setRequireLogin(true); } catch (e) { /* not a Workspace domain form */ }
  var tag = form.addTextItem().setTitle(Core.INV_REPORT_Q.tag).setRequired(true).setHelpText('Filled in by the QR code. If it’s blank, type the tag printed on the label (like CR-CAM03).');
  form.addParagraphTextItem().setTitle(Core.INV_REPORT_Q.what).setRequired(true).setHelpText('What happened, and what doesn’t work.');
  var url = form.createResponse().withItemResponse(tag.createResponse('TAG')).toPrefilledUrl();
  var m = /[?&](entry\.\d+)=TAG/.exec(String(url));
  if (!m) throw new Error('Google didn’t give the form a link that fills in the tag.');
  return m[1];
}
/** Inventory › Setup › Report a problem: p.action make | sync. */
function apiInvReportForm(p) {
  ensureTabs_(); p = p || {};
  var db = dbReadAll_(), S = Core.settingsMap(db), year = S['Active School Year'], id = String(S[Core.INV_REPORT.id] || ''), msg = '';
  if (p.action === 'make' && !id) {
    formsBuildBegin_();
    var form, entry;
    try {
      form = FormApp.create((S['Program Name'] || 'PiRaiders') + ' gear: report a problem');
      try {
        entry = invReportBuild_(form, S);
        try { if (typeof form.isPublished === 'function' && !form.isPublished()) form.setPublished(true); } catch (e) { /* older forms are always published */ }
      } catch (e) { trashForm_(form); throw new Error(e.message + ' The half-built form was moved to the trash, so running this again is safe.'); }
    } finally { formsBuildEnd_(); }
    drivePlace_(form.getId(), '', S, { kind: 'inventory-form' });  // the PiRaiders folder itself: it isn't a school year's form (Q-052: Persistent Library › Equipment)
    var lock, trashed = false;
    try { lock = dbLock_(); } catch (e) { trashForm_(form); throw e; }
    try {
      var d = dbReadAll_();
      if (Core.settingsMap(d)[Core.INV_REPORT.id]) { trashForm_(form); trashed = true; throw new Error('The report form was just made. Reload the app.'); }
      dbSetting_(d, Core.INV_REPORT.id, form.getId()); dbSetting_(d, Core.INV_REPORT.url, form.getPublishedUrl()); dbSetting_(d, Core.INV_REPORT.entry, entry);
      dbBumpRevision_(d); dbWrite_(d, ['Settings']);
    } catch (e) { if (!trashed) trashForm_(form); throw e; } finally { lock.releaseLock(); }
    msg = 'Report form made. Print labels (Inventory › Items) now puts a QR code on each label.';
  }
  var r = invReportSync_();
  if (!msg) msg = r ? r.message : 'There’s no report form yet. Make it in Settings › Inventory › Report a problem.';
  return Object.assign(viewFor_(dbReadAll_(), year), { message: msg });
}
/** Read new reports into the Item Log. null when there's no form. */
function invReportSync_() {
  var db = dbReadAll_(), S = Core.settingsMap(db), id = String(S[Core.INV_REPORT.id] || '');
  if (!id) return null;
  var form; try { form = FormApp.openById(id); } catch (e) { throw new Error('The report form can’t be opened (was it deleted?). Clear Gear Report Form ID in Settings and make it again in Settings › Inventory.'); }
  var tz = dbSs_().getSpreadsheetTimeZone(), sinceMs = Number(S[Core.INV_REPORT.read] || 0), newest = sinceMs, answers = [];
  var seen0 = {}; (db['Item Log'] || []).forEach(function (r) { if (/^QR:/.test(String(r.Ref || ''))) seen0[String(r.Ref).slice(3)] = 1; });
  Core.invReportUnmatched(S, []).forEach(function (x) { if (x.id) seen0[x.id] = 1; });  // bug-check (1937): an unmatched answer is read once
  (sinceMs ? form.getResponses(new Date(sinceMs - 15 * 60000)) : form.getResponses()).forEach(function (resp) {
    var ts = resp.getTimestamp().getTime(); if (ts > newest) newest = ts;
    if (seen0[resp.getId()]) return;
    var a = { id: resp.getId(), at: Core.nowIn(tz, resp.getTimestamp()), email: String(resp.getRespondentEmail() || '').toLowerCase().trim(), tag: '', what: '' };
    resp.getItemResponses().forEach(function (ir) { var t = ir.getItem().getTitle(), v = String(ir.getResponse() || '').trim(); if (t === Core.INV_REPORT_Q.tag) a.tag = v; else if (t === Core.INV_REPORT_Q.what) a.what = v; });
    answers.push(a);
  });
  var lock = dbLock_(), added = 0, unmatched = 0;
  try {
    var d = dbReadAll_(), S2 = Core.settingsMap(d); d['Item Log'] = d['Item Log'] || [];
    var res = Core.invReportRows(Core.buildModel(d, { year: S2['Active School Year'], now: dbNow_().slice(0, 16) }), answers);
    res.rows.forEach(function (r) { d['Item Log'].push(r); }); added = res.rows.length; unmatched = res.unmatched.length;
    if (unmatched) dbSetting_(d, Core.INV_REPORT.unmatched, JSON.stringify(Core.invReportUnmatched(S2, res.unmatched)));
    var was = Number(S2[Core.INV_REPORT.read] || 0), moveOn = newest > was;  // bug-check (1938): never back, when two reads overlap
    if (moveOn) dbSetting_(d, Core.INV_REPORT.read, String(newest));
    if (added) dbBumpRevision_(d);
    if (added || unmatched || moveOn) dbWrite_(d, added ? ['Item Log', 'Settings'] : ['Settings']);
  } finally { lock.releaseLock(); }
  return { added: added, unmatched: unmatched, message: (added ? Core.plural(added, 'new problem report') : 'No new problem reports') + (unmatched ? ' (' + Core.plural(unmatched, 'report') + ' for a tag that isn’t in Inventory: see Settings › Inventory)' : '') + '.' };
}
/** The hourly answer sync's part: only once the report form exists. */
function invReportAutoSync_() { return invReportSync_(); }
