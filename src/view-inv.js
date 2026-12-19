/* 2.81.2 (your Change on 2092): the photo rows point at the one photo; a shortcut sits in each item's folder. */
/* 2.81.1 (your Change on 2087): Add from photos files each kept photo in its new item's own folder when you press Add. */
/* 2.81.0 (1941): Setup › Reminders › Gear check after a crew event. */
/* 2.80.0 (R-104, R-105): Add from photos… and Add a receipt… on Items (view-invai.js); Import items' check screen shows Claude's photo, serial and doubt; a Receipt line opens its file. */
/* 2.78.0 (R-98, your Keep on 2015–2026): Import items… (was Add items from a file…) in the one import window (IMPW): a link, which tab, Back, the close button, a record in Imports. */
/* 2.71.0 (R-74 rungs 4 and 7; decisions 1541, 1542, 1931–): Add photos… on an item (PiRaiders › Inventory › the tag), Inventory › Setup › Report a
 * problem (the QR report form), and a QR code on each printed label. */
/* 2.72.0 (R-74 rungs 5, 8, 9 and 10; decisions 1939–): Repairs shows each repair's stage (Found, Diagnosed, Sent out) and Tested; Patterns beside Repairs;
 * an item's Warranty until and the repair-or-replace note; Setup › Reminders › Out at the shop; the gear check panel on a crew event's page (INV.gearPanel).
 * 2.70.0 (R-74 Repair details, rungs 2, 3 and 6; decisions 1536–1539, 1923–): Start a repair opens filled in from the report, What's wrong from the
 * type's usual problems (Inventory › Setup › Usual problems) plus Other, a Ticket # box, Email the tech (Inventory › Setup › Repairs › Who fixes things). */
/* 2.61.1: bug-check round fixes (see CHANGELOG [2.61.1]). */
/* 2.54.0 (his notes on 1565 and 1566): Where it lives is a dropdown grouped by school (New place… adds one), each place says which school
 * it's at (Setup › Places), Items and Count list places by school, and Batch edit sets Where it lives, Kit or Use on many items at once
 * (tick a kit's or a place's box to tick all of it).
 * 2.53.0 (R-80, his Discuss on 1497): Count one place at a time: Which place? first, only that place's items, a tag box that warns when a tag
 * lives somewhere else (Moved here / Leave it), each place's own Last counted, and Overview's Counts this school year.
 * 2.52.0 (1530): Needs you uses the shared .chk look. */
/* PiRaiders Scheduler 2.51.1 (his Nov 3 notes, 1514–1519: Setup links to the kits; Types and Places as list editors; a row opens on any cell; no Add item / Items on Overview; Set up kits from the checklist… once per kit).
 * 2.51.0 — INVENTORY (R-71, decisions 1465–1485 and 1486–; his Nov 3 ask: both parts at once, and every item marked
 * Crew or Independent: crew gear isn't checked out, it has to be ready for crew events).
 * Its own workspace, after Hours, for you only: Overview (counts, Needs you, crew gear for the next crew event, out now) · Items (by Crew gear,
 * Independent kits and Shared; an item's page beside the list: details, When did it break, history, buttons) · Repairs · Setup.
 * Rules: Core.invModel / invItems / invEvents / invBreak / invOut / invResolveOps / invStarterPlan / invManyPlan / invFilePlan / invTagSuggest.
 * Every change is one Store.commit (Save to Sheet keeps it; Undo takes it back). */
'use strict';

const INV = {
  V() { return C.invModel(App.M); },
  ro() { return App.readOnly(); },
  /** 2.59.0 (R-81, decision 1669): what Find looks at on an item: what the row shows plus its kit, serial, district tag, make, where it lives and notes (Find a tag, name or serial, as before). */
  findText(it) { return [it.tag, it.name, it.type, it.kit, it.serial, it.district, it.make, it.where, it.notes, it.status].filter(Boolean).join(' '); },
  head(title, extra) { return '<div class="page-head"><h1 class="page-title">' + esc(title) + '</h1><span class="grow"></span>' + (extra || '') + '</div>'; },
  panel(title, sub, body, actions) { return Views.setup.panel(title, sub, body, actions); },
  item(k) { return (INV.V().byKey[k] || {}).item || null; },
  useTag(it) { return tag(it.use === 'Independent' ? 'Independent' : it.use, it.use === 'Crew' ? 'A' : it.use === 'Independent' ? 'B' : 'outline'); },
  label(it) { return C.invLabel(it); },
  /** 2.70.0 (R-74 rung 3, 1538): What's wrong as a dropdown: the item type's usual problems, then Other. The current value stays even when it left the list. */
  kindSel(type, cur, attrs, sm) {  // R-45 part 4b (3741): sm = the small box, as on Repairs' open row beside Stage
    const l = C.invProblemChoices(App.M.settings, type), all = cur && l.indexOf(cur) < 0 ? l.concat([cur]) : l;
    return '<select class="sel' + (sm ? ' sm' : '') + '"' + attrs + '>' + opt('', 'Pick one…', cur || '') + all.map(p => opt(p, p, cur || '')).join('') + '</select>';
  },
  /** 2.70.0 (R-74 rung 6, 1539): Email the tech, a real Outlook link (an app action would block mailto:). A long email is copied for pasting. */
  techLink(repKey, cls, iconOnly) {  // R-45 part 4b (3741): iconOnly on Repairs' open row (the envelope, its word in the read-out and hover), so the row stays one line
    const m = C.invTechMail(App.M, repKey); if (!m) return '';
    const mt = HR.mailto(m.to, m.subject, m.body), who = m.tech && m.to ? m.tech.name : '', tip = who ? 'Opens Outlook with an email to ' + who : 'Opens Outlook: pick who it goes to (Settings › Inventory › Repairs sets the usual tech)';
    return '<a class="btn xs' + (iconOnly ? ' ico-only' : '') + (cls ? ' ' + cls : '') + '" href="' + esc(mt.href) + '" data-cmail="tech" data-fid="inv-tech-' + esc(repKey) + '" data-copy="' + esc(mt.full ? '' : m.body) + '" title="' + esc(iconOnly ? 'Email the tech: ' + tip : tip) + '"' + (iconOnly ? ' aria-label="Email the tech"' : '') + '>' + icon('mail', 'ico-sm') + (iconOnly ? '' : 'Email the tech') + '</a>';
  },
  /** Setup › Usual problems: the type whose list is open (one of your types). */
  probType() { const l = C.invOptions(App.M.settings).types, t = App.ui.invProbType; return l.indexOf(t) >= 0 ? t : l[0] || 'Other'; },
  /** 2.70.0 (R-74 rung 3, 1538): Inventory › Setup › Usual problems, one type at a time. */
  problemsPanel() {
    const M = App.M, types = C.invOptions(M.settings).types, t = INV.probType(), ro = App.readOnly() ? ' disabled' : '';
    const pick = '<label class="field" style="max-width:260px">Type<select class="sel" data-change="invProbType" data-fid="inv-prob-type"' + '>' + types.map(x => opt(x, x + ' (' + C.invProblems(M.settings, x).length + ')', t)).join('') + '</select></label>';
    return INV.panel('Usual problems', 'what Start a repair offers', '<div class="stack" style="gap:8px" data-find="Usual problems" data-fid="inv-problems"><p class="muted" style="margin:0;font-size:13px">Start a repair asks What’s wrong from the item type’s list, plus <b>Other</b>. Later, Repairs can count which problem comes up most (Headsets break at the earcup). Remove them all to go back to the usual list.</p>' +
      pick + '<div class="field"><b>' + esc(t) + '</b>' + LED.html('invProblems', { ro: !!ro }) + '<span class="hint">Other is always there.</span></div></div>');
  },
  /** 2.70.0 (R-74 rung 6, 1539): Inventory › Setup › Repairs: who usually fixes things (a contact from Home › Contacts). */
  repairsPanel() {
    const M = App.M, cur = String(M.settings[C.INV_KEYS.tech] || ''), cs = (M.contacts || []).filter(c => !c.sponsor && c.name && (c.active || c.key === cur)).sort((a, b) => a.name.localeCompare(b.name));
    const t = C.invTech(M, ''), sel = '<select class="sel" style="max-width:420px" data-change="invTechPick" data-fid="inv-tech"' + (App.readOnly() ? ' disabled' : '') + '>' + opt('', 'Nobody yet', t ? t.key : '') + cs.map(c => opt(c.key, c.name + (c.title ? ' · ' + c.title : '') + (c.email ? '' : ' (no email)'), t ? t.key : '')).join('') + '</select>';
    return INV.panel('Repairs', '', '<div class="grid-2"><label class="field" data-find="Who fixes things">Who fixes things <span class="hint">Start a repair puts them in Sent to, and Email the tech goes to them. Someone else in Sent to who is in People › Contacts gets it instead.</span>' + sel +
      (t && !/@/.test(t.email) ? '<span class="warn-t" style="font-size:13px">No email for ' + esc(t.name) + ': add it in People › Contacts.</span>' : '') + (cs.length ? '' : '<span class="hint">Add the district tech in People › Contacts first.</span>') + '</label></div>');
  },
  /** 2.71.0 (R-74 rung 7, 1542): Inventory › Setup › Report a problem: the form a label's QR code opens. */
  reportPanel() {
    const S = App.M.settings, url = String(S[C.INV_REPORT.url] || ''), ro = App.readOnly(), busy = App.tmp.invRepBusy;
    const um = C.invReportUnmatched(S, []).slice(-20);  // B-03: the newest 20 shown; 200 remembered
    const body = !url
      ? '<p style="margin:0 0 12px">Make one Google Form for reporting broken gear. Once it exists, <b>Print labels</b> (Inventory › Items) puts a QR code on each label: a student or coach scans it, signs in with their school account, and says what’s wrong. The tag is already filled in. Each report shows up in <b>Needs you</b> within the hour, and <b>Start a repair</b> opens with their words.</p>' +
        (ro ? '' : '<button class="btn sm primary" data-act="invReportGo" data-v="make" data-fid="inv-report-make"' + BUSY.attr(busy) + '>' + (busy ? 'Making it…' : 'Make the report form') + '</button>')
      : '<p style="margin:0 0 12px">The report form is ready. <b>Print labels</b> (Inventory › Items) puts its QR code on each label. Reports are read every hour; a report is a problem on the item (Needs you), with who sent it when it’s one of your students.</p>' +
        '<div class="row" style="gap:8px;flex-wrap:wrap"><a class="btn sm" href="' + esc(url) + '" target="_blank" rel="noopener" data-fid="inv-report-open">Open the form</a><button class="btn sm ghost" data-act="invReportCopy">Copy its link</button>' +
        (ro ? '' : '<button class="btn sm" data-act="invReportGo" data-v="sync" data-fid="inv-report-sync"' + BUSY.attr(busy) + '>' + (busy ? 'Reading…' : 'Read the reports now') + '</button>') + '</div>' +
        (um.length ? '<div class="note warn" style="margin-top:12px" data-fid="inv-report-unmatched"><b>Reports for a tag that isn’t in Inventory:</b> ' + esc(um.slice(-8).reverse().map(x => x.tag + ' (' + C.fmtDate(x.at) + ')').join(', ')) + '. Check the label, or add the item with that tag.</div>' : '');
    return INV.panel('Report a problem (QR codes)', url ? 'ready' : '', '<div data-find="Report a problem" data-fid="inv-report">' + body + '</div>');
  },
  /** 2.71.0 (R-74 rung 7): a QR code as SVG (black squares, a 4-module quiet zone), from the vendored qrcode-generator. '' if it can't be made. */
  qrSvg(text) {
    try {
      const q = qrcode(0, 'M'); q.addData(String(text)); q.make();
      const n = q.getModuleCount(), m = 4, size = n + 2 * m; let d = '';
      for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) if (q.isDark(r, c)) d += 'M' + (c + m) + ' ' + (r + m) + 'h1v1h-1z';
      return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + size + ' ' + size + '" shape-rendering="crispEdges" role="img" aria-label="QR code"><rect width="' + size + '" height="' + size + '" fill="#fff"/><path d="' + d + '" fill="#000"/></svg>';
    } catch (e) { return ''; }
  },
  /** One repair's problem in words: "Earcup: left earcup crackles". */
  repWords(r) { return [r.kind && r.kind !== C.INV_OTHER ? r.kind : '', r.problem].filter(Boolean).join(': ') || (r.kind || ''); },
  /** 2.54.0 (his note on 1566): Where it lives as a dropdown, places grouped by school. attrs = the select's data-* (a string).
   * o.keep: a first "Leave as is" choice (Batch edit). The current value stays even when it isn't on your list. */
  placeSel(cur, attrs, o) {
    o = o || {}; const M = App.M, G = C.invPlaceGroups(M, cur && cur !== '__keep' && cur !== '__new' ? [cur] : []), named = G.some(g => g.school);
    const one = p => opt(p, p, cur);
    return '<select class="sel' + (o.sm ? ' sm' : '') + '"' + attrs + '>' + (o.keep ? opt('__keep', 'Leave as is', cur) : '') + opt('', 'No place set', cur) +
      G.map(g => named ? '<optgroup label="' + esc(g.school || 'Not at one school') + '">' + g.places.map(one).join('') + '</optgroup>' : g.places.map(one).join('')).join('') +
      '<option value="__new">New place…</option></select>';
  },
  /** Headings by school over a list of [anything, school] pairs: '' when no place has a school. */
  schoolHead(school, prev, named) { return named && school !== prev ? '<h3 class="inv-school" data-inv-school="' + esc(school) + '">' + esc(school || 'Other places') + '</h3>' : ''; },
  /** Write a Settings row inside a commit (blank and no row in the Sheet = no row). */
  setTx(tx, k, v, blank) {
    const had = (Store.base.Settings || []).some(r => r.Setting === k);
    if (blank && !had) { if (tx.get('Settings', k)) tx.del('Settings', k); return; }
    if (tx.get('Settings', k)) tx.patch('Settings', k, { Value: String(v) }); else tx.put('Settings', { Setting: k, Value: String(v), Notes: '' });
  },
  /** The add dialog's typed boxes, kept before it's drawn again (or New place… replaces it for a moment). */
  addKeep() { const a = App.tmp.invAdd; if (!a) return; if ($('#invAddName')) a.name = $('#invAddName').value; ['Serial', 'Make', 'District'].forEach(w => { const b = $('#invAdd' + w); if (b) a[w.toLowerCase()] = b.value; }); },
  /** 2.54.0 (his note on 1565): the Batch edit bar on Items. */
  batchBar() {
    const b = App.tmp.invBatch, M = App.M, shown = INV.batchKeys(), n = shown.length, hid = Object.keys(b.sel).filter(k => b.sel[k] && INV.item(k)).length - n, kits = C.equipList(M, 'Equipment Kits');
    const any = b.where !== '__keep' || b.kit !== '__keep' || b.use !== '__keep';
    const lab = (t, h) => '<label class="row" style="gap:8px;font-size:14px">' + t + h + '</label>';
    return '<div class="bulkbar inv-batchbar" role="region" aria-label="Batch edit" data-fid="inv-batchbar"><b>' + plural(n, 'item') + ' ticked</b>' + (hid > 0 ? '<span class="warn-t" style="font-size:13px">' + hid + ' more hidden by the filter: left alone</span>' : '') + '<span class="muted" style="font-size:13px">Tick items, or the box by a kit or a place for all of it. Crew gear given a kit becomes Independent.</span>' +
      lab('Where it lives', INV.placeSel(b.where, ' style="width:auto" data-change="invBatchSet" data-k="where" data-fid="inv-bt-where"', { keep: true, sm: true })) +
      lab('Kit', '<select class="sel sm" style="width:auto" data-change="invBatchSet" data-k="kit" data-fid="inv-bt-kit">' + opt('__keep', 'Leave as is', b.kit) + opt('', 'No kit', b.kit) + kits.map(k => opt(k, k, b.kit)).join('') + '</select>') +
      lab('Use', '<select class="sel sm" style="width:auto" data-change="invBatchSet" data-k="use" data-fid="inv-bt-use">' + opt('__keep', 'Leave as is', b.use) + C.INV_USES.map(u => opt(u, u, b.use)).join('') + '</select>') +
      '<button class="btn xs primary" data-act="invBatchApply" data-fid="inv-bt-apply"' + (n && any ? '' : ' disabled') + '>Apply</button><button class="btn xs ghost" data-act="invBatchClear"' + (n ? '' : ' disabled') + '>Clear ticks</button><span class="grow"></span><button class="btn xs" data-act="invBatchDone" data-fid="inv-bt-done">Done</button></div>';
  },
  /** The ticked items Batch edit acts on: only those the filters show (QA: a hidden tick was changed too). */
  batchKeys() { const b = App.tmp.invBatch; if (!b) return []; return Views['v-items'].rows().filter(it => b.sel[it.key]).map(it => it.key); },
  /** New place…: a name and its school. target: { item: key } | { batch: true } | { add: true }. */
  newPlace(target) {
    App.tmp.invNewPlace = target; const sch = C.invSchools(App.M);
    UI.modal('<div class="modal-h"><div class="modal-t">New place</div><button class="icon-btn" data-act="invNewPlaceCancel" aria-label="Close">' + icon('x') + '</button></div><div class="modal-b stack">' +
      '<label class="field">Name<input class="inp" id="invNewPlace" placeholder="Room 104, Press box…" autofocus data-fid="inv-newplace-name"></label>' +
      (sch.length ? '<label class="field">At which school<select class="sel" id="invNewPlaceSchool" data-fid="inv-newplace-school">' + opt('', 'Not at one school', '') + sch.map(x => opt(x, x, '')).join('') + '</select></label>' : '') +
      '<p class="muted" style="margin:0;font-size:13px">It joins Settings › Inventory › Places.</p></div>' +
      '<div class="modal-f"><button class="btn" data-act="invNewPlaceCancel">Cancel</button><button class="btn primary" data-act="invNewPlaceSave" data-fid="inv-newplace-go">Add place</button></div>');
  },
  /** The state words on a row: status, out with, a problem. */
  state(x, inKit) {
    const it = x.item, bits = [];
    // R-45 part 3 (3737): each state is a word chip, never coloured text alone. Amber only for what waits on you (an open problem to
    // settle); red for gone or late (Missing, a late return); grey Note for the rest (In repair is with the tech, Out is on time; a red
    // In repair did worse in the 5-second test: 0/4 against 2/4, decision 3811).
    if (it.status !== 'In service') bits.push(it.status === 'Retired' ? '<span class="muted">Retired</span>' : tag(it.status, it.status === 'In repair' ? 'note' : 'bad'));
    if (x.brk) bits.push(tag(x.brk.open.code === 'missing' ? 'Not in the kit' : x.brk.open.code === 'damaged' ? 'Damaged' : 'Problem', 'warn'));
    if (x.out && inKit && x.out.kit) bits.push(tag('Out' + (x.out.late ? ' (late)' : ''), x.out.late ? 'bad' : 'note'));
    else if (x.out) bits.push(tag('Out with ' + x.out.who + (x.out.due ? ', due ' + C.fmtDate(x.out.due) + (x.out.late ? ' (late)' : '') : ''), x.out.late ? 'bad' : 'note'));
    if (!bits.length) bits.push('<span class="muted">In service</span>');
    return '<span class="inv-state">' + bits.join('') + '</span>';
  },
  open(k) { App.ui.invItem = k; App.ui.tab = 'v-items'; UI.setMode('inv'); App.persistUI(); UI.render(); setTimeout(() => { const el = $('[data-inv-detail]'); if (el && el.scrollIntoView && window.innerWidth < 900) el.scrollIntoView({ block: 'start', behavior: UI.scrollHow() }); }, 0); },  // R-142 part 2: glides on a click
  /** The buttons that settle an open problem (1475). */
  settleBtns(k, small) {
    if (INV.ro()) return '';
    const c = small ? 'btn xs' : 'btn sm';
    return '<button class="' + c + '" data-act="invSettle" data-key="' + esc(k) + '" data-v="fine">It’s fine</button><button class="' + c + '" data-act="invSettle" data-key="' + esc(k) + '" data-v="missing">Mark missing</button><button class="' + c + ' primary" data-act="invRepairOpen" data-key="' + esc(k) + '">Start a repair</button>';
  },
  emptyStart() {
    const ro = INV.ro(), kits = C.equipList(App.M, 'Equipment Kits');
    return '<div class="panel"><div class="panel-b stack" style="gap:8px"><p style="margin:0"><b>No gear in Inventory yet.</b> Three quick ways to start, then fill in tags and serial numbers as you go:</p>' +
      '<ul style="margin:0;padding-left:16px;line-height:1.6"><li><b>Set up kits from the checklist</b>: for each of your ' + plural(kits.length, 'kit') + ' (' + esc(kits.slice(0, 4).join(', ') + (kits.length > 4 ? '…' : '')) + '), an item for each thing on the usual checklist (Settings › Independent › Equipment form), with tags like ' + esc(C.invKitCode(kits[0] || 'MC 1')) + '-BAT. Each kit is set up once; a kit you add later gets its own turn.</li>' +
      '<li><b>Add several…</b>: type your crew gear one per line (Camera 1, TriCaster, Headset 3…).</li><li><b>Import items…</b>: a spreadsheet (CSV, Google Sheet or Excel) with a Name column, from PiRaiders Imports or a link.</li></ul>' +
      (ro ? '' : '<div class="row" style="gap:8px;flex-wrap:wrap"><button class="btn sm primary" data-act="invStarter" data-fid="inv-starter">Set up kits from the checklist…</button><button class="btn sm" data-act="invManyOpen" data-fid="inv-many">Add several…</button><button class="btn sm" data-act="invFile" data-fid="inv-file">Import items…</button><button class="btn sm ghost" data-act="invAddOpen" data-fid="inv-add">Add item</button></div>') + '</div></div>';
  },
  /** One line of a Needs you list. */
  flagRow(f) {
    const V = INV.V(), x = f.item ? V.byKey[f.item] : null;
    const btns = f.item && (f.code === 'missing' || f.code === 'damaged' || f.code === 'problem') ? INV.settleBtns(f.item, true)
      : f.code === 'lentLate' ? (INV.ro() ? '' : '<button class="btn xs" data-act="invBack" data-key="' + esc(f.item) + '">It’s back</button>')
      : f.code === 'repairLong' || f.code === 'repairOut' ? '<button class="btn xs" data-act="tab" data-tab="v-repairs">Repairs</button>'
      : f.code === 'gearCheck' ? '<button class="btn xs primary" data-act="invGearGo" data-event="' + esc(f.event) + '">Gear check</button>' : '';  // 2.72.0 (R-74 rungs 5 and 8)
    const open = f.item ? '<button class="btn xs ghost" data-act="invOpen" data-key="' + esc(f.item) + '">Open</button>' : f.code === 'gearCheck' ? '' : (V.notReady.length ? V.notReady.map(it => '<button class="btn xs ghost" data-act="invOpen" data-key="' + esc(it.key) + '">' + esc(it.tag || it.name) + '</button>').join('') : '');
    return '<div class="inv-flag chk ' + (f.level === 'bad' ? 'bad' : 'warn') + '" data-inv-flag="' + esc(C.invTodoItem(f)) + '"><div class="inv-flag-t chk-t">' + esc(f.text.charAt(0).toUpperCase() + f.text.slice(1)) + '</div>' +
      (f.brk ? '<div class="inv-brk chk-x">' + esc(f.brk.rest) + '</div>' : '') + (x && x.item.status === 'Retired' ? '' : '<div class="chk-b">' + btns + open + '</div>') + '</div>';
  },
  kitsOutRows() {
    const M = App.M, out = C.equipKitsOut(M), V = INV.V();
    const lent = V.items.filter(it => V.byKey[it.key].out && V.byKey[it.key].out.lent);
    if (!out.length && !lent.length) return '<div class="empty" style="padding:12px">Nothing is out: every kit is in and nothing is lent.</div>';
    return '<div class="scroll-x"><table class="tbl"><thead><tr><th>What</th><th>Who</th><th>Since</th><th>Due back</th></tr></thead><tbody>' +
      out.map(k => '<tr><td><b>' + esc(k.kit) + '</b> <span class="muted">(' + plural(C.invKitItems(M, k.kit).length, 'item') + ')</span></td><td>' + esc(k.student ? C.invWho(M, k.student) : 'someone') + '</td><td class="tnum">' + esc(C.fmtDate(k.at.slice(0, 10))) + '</td><td class="tnum">' + (k.late ? '<span class="bad-t">' + esc(C.fmtDate(k.due)) + ' (late)</span>' : esc(C.fmtDate(k.due))) + '</td></tr>').join('') +
      lent.map(it => { const o = V.byKey[it.key].out; return '<tr><td><button class="namebtn" data-act="invOpen" data-key="' + esc(it.key) + '">' + esc(INV.label(it)) + '</button> <span class="muted">(lent)</span></td><td>' + esc(o.who) + '</td><td></td><td class="tnum">' + (o.due ? (o.late ? '<span class="bad-t">' + esc(C.fmtDate(o.due)) + ' (late)</span>' : esc(C.fmtDate(o.due))) : '—') + '</td></tr>'; }).join('') + '</tbody></table></div>';
  },
  /** 2.53.0 (R-80): each place's last count; a place not counted this school year says so, with Count. Backlog B-24: a card per place on a phone (stack-sm), so Count is never cut. */
  countsPanel() {
    const P = C.invCountPlaces(App.M), ro = INV.ro(); if (!P.length) return '';
    const todo = P.filter(p => !p.thisYear).length;
    return INV.panel('Counts this school year', todo ? plural(todo, 'place') + ' not counted yet' : 'every place counted', '<div class="scroll-x"><table class="tbl stack-sm" data-inv-counts><thead><tr><th>Place</th><th class="num">Items</th><th>Last counted</th><th></th></tr></thead><tbody>' +
      P.map((p, i) => (P.some(x => x.school) && (!i || P[i - 1].school !== p.school) ? '<tr class="inv-school-row"><th colspan="4">' + esc(p.school || 'Other places') + '</th></tr>' : '') + '<tr data-inv-place="' + esc(p.id) + '"><td class="st-full"><b>' + esc(p.label) + '</b></td><td class="num" data-l="Items">' + p.n + '</td><td data-l="Last counted">' + (p.counted ? (p.thisYear ? '' : '<span class="warn-t">') + esc(C.fmtDate(p.counted, { year: !p.thisYear })) + (p.thisYear ? '' : ' (last school year)</span>') : '<span class="warn-t">Not yet</span>') + '</td>' +
        '<td class="st-end">' + (ro ? '' : '<button class="btn xs" data-act="invCountGo" data-id="' + esc(p.id) + '">Count</button>') + '</td></tr>').join('') + '</tbody></table></div>');
  },
  /** 2.53.0 (R-80): Which place? before a count. */
  countPick() {
    const P = C.invCountPlaces(App.M);
    UI.modal('<div class="modal-h"><div class="modal-t">Count which place?</div><button class="icon-btn" data-act="closeModal" aria-label="Close">' + icon('x') + '</button></div><div class="modal-b stack" style="gap:8px">' +
      '<p class="muted" style="margin:0;font-size:13px">Only that place’s items are listed, and only they can come up as not seen. A tag you type that lives somewhere else asks before it counts here.</p>' +
      (P.length ? P.map((p, i) => INV.schoolHead(p.school, i ? P[i - 1].school : null, P.some(x => x.school)) + '<button class="btn sm ghost inv-place-pick" style="justify-content:flex-start" data-act="invCountGo" data-id="' + esc(p.id) + '" data-fid="inv-count-' + esc(C.norm(p.id).replace(/\W+/g, '-')) + '"><b>' + esc(p.label) + '</b><span class="muted" style="font-weight:400">· ' + plural(p.n, 'item') + ' · ' + (p.counted ? 'counted ' + esc(C.fmtDate(p.counted, { year: !p.thisYear })) : 'never counted') + '</span></button>').join('') : '<div class="empty">No items yet.</div>') +
      '<button class="btn sm ghost" style="justify-content:flex-start" data-act="invCountGo" data-id="*" data-fid="inv-count-all"><b>Everything at once</b><span class="muted" style="font-weight:400">· every place</span></button></div>');
  },
  /** The scope being counted, from a place id ('*' = everything). */
  countScope(id) {
    if (id === '*') return { kind: 'all', name: '', id: '*', label: 'everything' };
    const p = C.invCountPlaces(App.M).find(x => x.id === id); return p ? { kind: p.kind, name: p.name, id: p.id, label: p.label } : null;
  },
  crewPanel() {
    const V = INV.V(), M = App.M, nx = V.nextCrew;
    if (!V.crewItems.length) return INV.panel('Crew gear', 'none marked Crew yet', '<p class="muted" style="margin:0">Crew gear stays in the control room for crew events and is never checked out. Mark an item’s Use as <b>Crew</b> (or Add several… with Use Crew) and it shows here, ready or not for the next crew event.</p>');
    const when = nx ? ' for ' + C.fmtDate(nx.date) + ' ' + nx.name : '';
    const body = V.notReady.length ? '<div class="stack" style="gap:4px">' + V.notReady.map(it => { const x = V.byKey[it.key]; return '<div class="row" style="gap:8px"><button class="namebtn" data-act="invOpen" data-key="' + esc(it.key) + '">' + esc(INV.label(it)) + '</button><span style="font-size:13px">' + INV.state(x) + '</span></div>'; }).join('') + '</div>'
      : '<p style="margin:0">' + icon('check', 'ico-sm') + ' Every crew item is in service with no problem open' + esc(when) + '.</p>';
    // Backlog B-10 part 2 (IV-1): the latest crew event's gear check, reachable from Inventory (it lives on the event's Prep tab)
    const g = C.invGearLast(M), gear = g ? '<div class="row" data-inv-gearlast="' + esc(g.ev.key) + '" style="gap:8px;flex-wrap:wrap;align-items:center;margin-top:8px"><span>Gear check after ' + esc(C.fmtDate(g.ev.date) + ' ' + g.ev.name) + ': ' +
      (g.done >= g.total ? 'done' : g.done + ' of ' + plural(g.total, 'item') + ' checked') + '</span><button class="btn xs" data-act="invGearGo" data-event="' + esc(g.ev.key) + '" data-fid="inv-gearlast">' + (g.done >= g.total ? 'Open the gear check' : 'Gear check') + '</button></div>' : '';
    return INV.panel('Crew gear', V.counts.crewReady + ' of ' + V.counts.crew + ' ready' + esc(when), body + gear);
  }
};

/* ---------------------------------------------------------------- 2.85.0 (R-118 slice 2, decisions 2186, 2238): Inventory › Overview is gone.
 * Its Needs you flags are rows (Today, and the strip on Items); Crew gear, Out now and Places counted sit at the top of Items, folded into one
 * line you open (INV.glance); In repair is Repairs. The old jumps (.inv-crew, .inv-out, .inv-counts) open the fold. */
Object.assign(INV, {
  glance() {
    const V = INV.V(), c = V.counts, P = C.invCountPlaces(App.M), done = P.filter(p => p.thisYear).length, open = !!App.tmp.invGlance;
    const sum = [c.crew ? 'Crew gear ' + c.crewReady + ' of ' + c.crew + ' ready' : '', plural(c.out, 'item') + ' out', c.repair ? c.repair + ' in repair' : '', c.missing ? c.missing + ' missing' : '', P.length ? done + ' of ' + P.length + ' places counted' : ''].filter(Boolean).join(' · ');
    return '<details class="panel inv-glance" data-inv-glance' + (open ? ' open' : '') + '><summary class="panel-h"><b>At a glance</b><span class="muted">' + esc(sum) + '</span></summary><div class="panel-b stack">' +
      '<div class="inv-crew">' + INV.crewPanel() + '</div><div class="inv-out">' + INV.panel('Out now', '', INV.kitsOutRows()) + '</div><div class="inv-counts">' + INV.countsPanel() + '</div></div></details>';
  }
});
document.addEventListener('toggle', e => { const d = e.target; if (d && d.matches && d.matches('[data-inv-glance]')) App.tmp.invGlance = d.open; }, true);

/* ---------------------------------------------------------------- Items */
Views['v-items'] = {
  rows(found) {
    const V = INV.V(), u = App.ui, q = '', use = u.invUse || '', st = u.invStatus || 'active', cnt = App.tmp.invCount;
    return V.items.filter(it => (!cnt || !cnt.scope || C.invAt(it, cnt.scope)) && (!use || it.use === use) && (st === 'all' ? true : st === 'active' ? it.status !== 'Retired' : st === 'problems' ? !!V.byKey[it.key].brk || it.status === 'In repair' || it.status === 'Missing' : it.status === st) &&
      (!q || C.norm([it.name, it.tag, it.type, it.kit, it.serial, it.district, it.make, it.where, it.notes].join(' ')).indexOf(q) >= 0) &&
      (!found || C.findMatch(INV.findText(it), FIND.q('inv-items'))));  // 2.59.0 (R-81): Print labels and Tick the shown ones take what Find leaves
  },
  row(it) {
    const V = INV.V(), x = V.byKey[it.key], cnt = App.tmp.invCount, bt = App.tmp.invBatch, on = App.ui.invItem === it.key;
    const box = cnt ? '<td><label class="cbx"><input type="checkbox" data-change="invCountTick" data-key="' + esc(it.key) + '"' + (cnt.ticked[it.key] ? ' checked' : '') + ' aria-label="Seen: ' + esc(INV.label(it)) + '"></label></td>'
      : bt ? '<td><label class="cbx"><input type="checkbox" data-change="invBatchTick" data-key="' + esc(it.key) + '"' + (bt.sel[it.key] ? ' checked' : '') + ' aria-label="Pick ' + esc(INV.label(it)) + '"></label></td>' : '';
    const ra = ' data-act="invRow" data-key="' + esc(it.key) + '"';  // 2.51.1 (his Nov 3 note): every cell opens the item (not the count box: its click must reach it)
    return '<tr class="inv-row' + (on ? ' on' : '') + '" data-inv-row="' + esc(it.key) + '" data-find-text="' + esc(INV.findText(it)) + '">' + box + '<td class="tnum" style="white-space:nowrap"' + ra + '><b>' + esc(it.tag || '—') + '</b></td><td' + ra + '><button class="namebtn" data-act="invOpen" data-key="' + esc(it.key) + '" data-dbl="invOpen" data-dbl-tip="Opens the item">' + esc(it.name) + (it.count > 1 ? ' ×' + it.count : '') + '</button></td>' +
      '<td class="muted" style="font-size:13px"' + ra + '>' + esc(it.type) + '</td><td style="font-size:13px"' + ra + '>' + INV.state(x, true) + '</td><td class="tnum muted" style="font-size:13px"' + ra + '>' + esc(x.lastFine ? C.fmtDate(x.lastFine) : '') + '</td></tr>';
  },
  group(title, sub, items, extra, kit) {
    if (!items.length) return '';
    const cnt = App.tmp.invCount, bt = App.tmp.invBatch;
    const all = bt ? '<label class="cbx inv-gtick" title="Tick every item in ' + esc(title) + '"><input type="checkbox" data-change="invBatchGroup" data-keys="' + esc(items.map(it => it.key).join(',')) + '"' + (items.every(it => bt.sel[it.key]) ? ' checked' : '') + ' aria-label="Tick all of ' + esc(title) + '" data-fid="inv-bt-' + esc(C.norm(title).replace(/\W+/g, '-')) + '"></label>' : '';
    return '<div class="inv-group" data-find-group="1"' + (kit ? ' data-inv-kit="' + esc(C.invKitNorm(kit)) + '"' : '') + '><div class="inv-gh">' + all + '<b>' + esc(title) + '</b>' + (sub ? '<span class="muted">' + sub + '</span>' : '') + (extra || '') + '</div>' +
      '<div class="scroll-x" data-find-scope="inv-items"><table class="tbl inv-tbl"><thead><tr>' + (cnt ? '<th>Seen</th>' : bt ? '<th>Pick</th>' : '') + '<th>Tag</th><th>Item</th><th>Type</th><th>State</th><th title="The last time the form or you said it was fine">Last fine</th></tr></thead><tbody>' + items.map(it => this.row(it)).join('') + '</tbody></table></div></div>';
  },
  render() {
    const V = INV.V(), u = App.ui, ro = INV.ro(), M = App.M, cnt = App.tmp.invCount;
    if (!V.items.length) return INV.head('Items') + INV.emptyStart();
    const rows = this.rows(), kits = C.equipList(M, 'Equipment Kits'), out = C.equipKitsOut(M), newKits = C.invNewKits(M);
    // Backlog B-10 part 2 (IV-6): Add item, then the other ways to add behind one More ways to add… (Add several, Import items, Claude's two);
    // Set up new kits stays out while a kit waits, since it says something is left to do.
    const tools = ro ? '' : '<button class="btn sm primary" data-act="invAddOpen" data-fid="inv-add">' + icon('plus', 'ico-sm') + 'Add item</button>' +
      '<button class="btn sm" data-act="invAddMore" data-fid="inv-addmore" aria-haspopup="true">More ways to add…</button>' + INV.claudeInput() +
      (newKits.length ? '<button class="btn sm" data-act="invStarter" data-fid="inv-starter" title="' + esc(newKits.join(', ')) + ': nothing in Inventory yet. Makes an item for each thing on the usual checklist (Settings › Independent › Equipment form); each kit is set up once.">Set up ' + plural(newKits.length, 'new kit') + '…</button>' : '') +
      '<button class="btn sm" data-act="invCountStart" data-fid="inv-count"' + (cnt || App.tmp.invBatch ? ' disabled' : '') + '>Count</button>' +
      '<button class="btn sm" data-act="invBatchStart" data-fid="inv-batch" title="Tick several items (or a whole kit or place) and set Where it lives, Kit or Use on all of them at once"' + (cnt || App.tmp.invBatch ? ' disabled' : '') + '>Batch edit</button>';
    const filt = '<div class="row inv-filt" style="gap:8px;flex-wrap:wrap;margin-bottom:12px">' +
      '<select class="sel sm" style="width:auto" data-change="invUse" data-fid="inv-use" aria-label="Use">' + opt('', 'Crew, Independent and Shared', u.invUse || '') + C.INV_USES.map(x => opt(x, x === 'Crew' ? 'Crew gear' : x === 'Independent' ? 'Independent kits' : 'Shared', u.invUse || '')).join('') + '</select>' +
      '<select class="sel sm" style="width:auto" data-change="invStatus" data-fid="inv-status" aria-label="Status">' + [['active', 'Not retired'], ['problems', 'With a problem'], ['In repair', 'In repair'], ['Missing', 'Missing'], ['Retired', 'Retired'], ['all', 'Everything']].map(([v, l]) => opt(v, l, u.invStatus || 'active')).join('') + '</select>' +
      '<button class="btn sm ghost" data-act="invLabels" data-fid="inv-labels" title="A sheet of tags for the items shown, to print on labels">Print labels</button>' + FIND.box('inv-items', 'an item') + '</div>';  // 2.59.0 (R-81)
    const inScope = cnt ? V.items.filter(it => it.status !== 'Retired' && C.invAt(it, cnt.scope)) : [];
    const countBar = cnt ? '<div class="note info inv-countbar" data-fid="inv-countbar"><div class="row" style="gap:8px;flex-wrap:wrap;align-items:center"><b>Counting ' + esc(cnt.scope.label) + ':</b> <span>tick what you can see, or type or scan its tag. ' + inScope.filter(it => cnt.ticked[it.key]).length + ' of ' + inScope.length + ' ticked.</span>' +
      '<input class="inp sm" style="width:150px;text-transform:uppercase" placeholder="Tag, then Enter" data-change="invCountTagIn" data-fid="inv-count-tag" aria-label="Type or scan a tag" autocomplete="off">' +
      '<span class="grow"></span><button class="btn xs primary" data-act="invCountDone" data-fid="inv-count-done">Finish</button><button class="btn xs" data-act="invCountAll">Tick the shown ones</button><button class="btn xs ghost" data-act="invCountCancel">Cancel</button></div></div>' : '';
    const batchBar = App.tmp.invBatch ? INV.batchBar() : '';
    const crew = rows.filter(it => it.use === 'Crew'), shared = rows.filter(it => it.use === 'Shared'), ind = rows.filter(it => it.use === 'Independent');
    // 2.54.0 (his note on 1566): places in your order, by school, with a heading per school once any place has one
    const byWhere = list => { const g = Object.create(null), label = Object.create(null); list.forEach(it => { const n = it.where ? C.norm(it.where) : ''; if (!g[n]) { g[n] = []; label[n] = it.where || 'No place set'; } g[n].push(it); });
      const out = []; C.invPlaceGroups(M, Object.keys(g).filter(Boolean).map(n => label[n])).forEach(G => G.places.forEach(p => { const n = C.norm(p); if (g[n]) { out.push([label[n], g[n], G.school]); delete g[n]; } }));
      if (g['']) out.push(['No place set', g[''], '']); return out; };
    const bySchool = list => { const l = byWhere(list), named = l.some(x => x[2]); let prev = null; return l.map(([w, items, sc]) => { const h = INV.schoolHead(sc, prev, named); prev = sc; return h + this.group(w, plural(items.length, 'item'), items); }).join(''); };
    let html = '';
    if (crew.length) html += '<h2 class="inv-sec">Crew gear <span class="muted">ready for crew events, never checked out</span></h2>' + bySchool(crew);
    if (ind.length) {
      const kitNames = kits.slice(); ind.forEach(it => { if (it.kit && !kitNames.some(k => C.invKitNorm(k) === C.invKitNorm(it.kit))) kitNames.push(it.kit); });
      html += '<h2 class="inv-sec">Independent kits <span class="muted">on the equipment form</span></h2>' + kitNames.map(k => { const l = ind.filter(it => C.invKitNorm(it.kit) === C.invKitNorm(k)); const o = out.find(x => C.invKitNorm(x.kit) === C.invKitNorm(k));
        return this.group(k, (o ? '<span class="warn-t">out with ' + esc(o.student ? C.invWho(M, o.student) : 'someone') + ', due ' + esc(C.fmtDate(o.due)) + '</span>' : plural(l.length, 'item')) + (kits.some(x => C.invKitNorm(x) === C.invKitNorm(k)) ? '' : ' · <span class="warn-t">not a kit on the equipment form</span>'), l, '', k); }).join('') +
        this.group('No kit', 'Independent, but not in a kit', ind.filter(it => !it.kit));
    }
    if (shared.length) html += '<h2 class="inv-sec">Shared <span class="muted">used by both</span></h2>' + bySchool(shared);
    if (!rows.length) html = '<div class="empty" style="padding:12px">Nothing matches. <button class="linkish" data-act="invClear">Show everything</button></div>';
    const sel = u.invItem && V.byKey[u.invItem] ? Views['v-items'].detail(u.invItem) : '<div class="panel"><div class="panel-b muted">Pick an item to see its details, when it broke, and its history.</div></div>';
    return INV.head('Items', '<div class="row" style="gap:8px;flex-wrap:wrap">' + tools + '</div>') + (cnt || App.tmp.invBatch ? '' : INV.glance()) + countBar + batchBar + filt +
      '<div class="split inv-split"><div class="inv-list" style="flex:3 1 560px;min-width:0">' + html + '</div><div class="inv-detail" data-inv-detail style="flex:2 1 380px;min-width:0">' + sel + '</div></div>';
  },
  detail(k) {
    const V = INV.V(), x = V.byKey[k], it = x.item, M = App.M, ro = INV.ro(), opt0 = V.opt, kits = C.equipList(M, 'Equipment Kits');
    const f = (label, col, html) => '<label class="field">' + label + html + '</label>';
    const inp = (col, type, extra) => '<input class="inp" type="' + (type || 'text') + '" value="' + esc(it.row[col] === undefined || it.row[col] === null ? '' : it.row[col]) + '" data-change="invField" data-key="' + esc(k) + '" data-k="' + esc(col) + '" data-fid="inv-f-' + esc(col.replace(/\W+/g, '').toLowerCase()) + '"' + (ro ? ' disabled' : '') + (extra || '') + '>';
    const sel = (col, list, cur) => '<select class="sel" data-change="invField" data-key="' + esc(k) + '" data-k="' + esc(col) + '" data-fid="inv-f-' + esc(col.replace(/\W+/g, '').toLowerCase()) + '"' + (ro ? ' disabled' : '') + '>' + list.map(v => Array.isArray(v) ? opt(v[0], v[1], cur) : opt(v, v || '—', cur)).join('') + '</select>';
    const types = opt0.types.indexOf(it.type) < 0 && it.type ? opt0.types.concat([it.type]) : opt0.types;
    const where = INV.placeSel(it.where || '', ' data-change="invField" data-key="' + esc(k) + '" data-k="Where" data-fid="inv-f-where"' + (ro ? ' disabled' : ''));  // 2.54.0 (his note on 1566): a dropdown, not a typed box
    const kitList = [['', 'No kit']].concat(kits.map(x => [x, x])).concat(it.kit && !kits.some(x => C.invKitNorm(x) === C.invKitNorm(it.kit)) ? [[it.kit, it.kit + ' (not on the form)']] : []);
    const brk = x.brk ? '<div class="note bad inv-break" data-fid="inv-break"><b>When did it break?</b> ' + esc(x.brk.text) + '<div class="row" style="gap:8px;flex-wrap:wrap;margin-top:8px">' + INV.settleBtns(k) + '</div></div>' : '';
    const outLine = x.out ? '<div class="note ' + (x.out.late ? 'bad' : 'info') + '">Out with <b>' + esc(x.out.who) + '</b>' + (x.out.due ? ', due back ' + esc(C.fmtDate(x.out.due)) + (x.out.late ? ' (late)' : '') : '') + (x.out.kit ? ' (' + esc(it.formKit) + ' is checked out on the equipment form).' : '.') +
      (x.out.lent && !ro ? ' <button class="btn xs" data-act="invBack" data-key="' + esc(k) + '">It’s back</button>' : '') + '</div>' : '';
    const seen = it.status === 'Missing' ? x.events.filter(e => e.state === 'fine' && e.src === 'form').filter(e => { const lastMiss = x.events.filter(y => y.src === 'log' && y.kind === 'Missing').pop(); return !lastMiss || e.at > lastMiss.at; }).pop() : null;
    const seenLine = seen ? '<div class="note info">' + esc(seen.text) + ' (' + esc(C.fmtDate(seen.at.slice(0, 10))) + ') after you marked it missing.' + (ro ? '' : ' <button class="btn xs" data-act="invFound" data-key="' + esc(k) + '">Found</button>') + '</div>' : '';
    const photos = C.invPhotos(M, k), onRep = x.repair ? photos.filter(p => p.repair === x.repair.key).length : 0;
    // 2.70.0 (R-74): the problem from the list, the ticket and Email the tech beside the open repair
    const rep = x.repair ? '<div class="note warn" data-fid="inv-repnote">In repair since ' + esc(C.fmtDate(x.repair.opened)) + (x.repair.sentTo ? ' (' + esc(x.repair.sentTo) + ')' : '') + ': ' + esc(INV.repWords(x.repair) || 'no problem noted') + (x.repair.ticket ? ' · Ticket #' + esc(x.repair.ticket) : '') + (onRep ? ' · ' + plural(onRep, 'photo') : '') +
      '<div class="row" style="gap:8px;flex-wrap:wrap;margin-top:8px">' + INV.techLink(x.repair.key) + (ro ? '' : '<button class="btn xs" data-act="tab" data-tab="v-repairs">Ticket # and details</button><button class="btn xs" data-act="invRepairClose" data-key="' + esc(x.repair.key) + '">Back from repair…</button>') + '</div></div>' : '';
    const acts = ro ? '' : '<div class="row" style="gap:8px;flex-wrap:wrap">' +
      (x.out || it.use === 'Crew' ? '' : '<button class="btn xs" data-act="invLendOpen" data-key="' + esc(k) + '" data-fid="inv-lend">Lend…</button>') +
      '<button class="btn xs" data-act="invLogOpen" data-key="' + esc(k) + '" data-v="Problem" data-fid="inv-problem">Report a problem…</button><button class="btn xs" data-act="invLogOpen" data-key="' + esc(k) + '" data-v="Note" data-fid="inv-note">Add a note…</button>' +
      (x.repair || x.brk ? '' : '<button class="btn xs" data-act="invRepairOpen" data-key="' + esc(k) + '" data-fid="inv-repair">Start a repair…</button>') +
      (it.status === 'Missing' ? '<button class="btn xs" data-act="invFound" data-key="' + esc(k) + '">Found</button>' : it.status !== 'Retired' && !x.brk ? '<button class="btn xs" data-act="invSettle" data-key="' + esc(k) + '" data-v="missing">Mark missing</button>' : '') +
      (it.status === 'Retired' ? '<button class="btn xs" data-act="invUnretire" data-key="' + esc(k) + '">Back in service</button>' : '<button class="btn xs ghost" data-act="invRetire" data-key="' + esc(k) + '">Retire</button>') +
      '<button class="btn xs ghost danger" data-act="invDelete" data-key="' + esc(k) + '">Delete permanently</button></div>';
    // 2.71.0 (R-74 rung 4, 1541): photos and receipts, in Drive under PiRaiders › Inventory › the tag; only you can open them
    const photoHtml = '<div data-fid="inv-photos"><div class="inv-gh"><b>Photos</b><span class="muted">' + (photos.length ? plural(photos.length, 'photo or receipt', 'photos and receipts') : 'damage, receipts') + '</span>' +
      (ro ? '' : '<span class="grow"></span><button class="btn xs" data-act="invPhotoAdd" data-key="' + esc(k) + '" data-fid="inv-photo-add">' + icon('plus', 'ico-sm') + 'Add photos…</button><input type="file" multiple accept="image/*,application/pdf" style="display:none" data-change="invPhotoFiles" data-key="' + esc(k) + '">') + '</div>' +
      (photos.length ? '<div class="inv-hist">' + photos.map(p => '<div class="inv-h note" data-photo="' + esc(p.key) + '"><span class="tnum muted">' + esc(C.fmtDate(p.at.slice(0, 10))) + '</span><span>' + esc(p.name) + (p.repair ? ' <span class="muted">· on a repair</span>' : '') +
        ' <button class="linkish" data-act="invPhotoOpen" data-file="' + esc(p.file) + '">Open</button>' + (ro ? '' : ' <button class="linkish" data-act="invPhotoRemove" data-key="' + esc(p.key) + '" title="Takes it off this item. The file stays in Drive.">Remove</button>') + '</span></div>').join('') + '</div>'
        : '<p class="muted" style="margin:0;font-size:13px">Take a photo of the damage or the receipt; on a phone, Add photos… opens the camera.</p>') + '</div>';
    const hist = x.events.slice().reverse();
    const histHtml = hist.length ? '<div class="inv-hist">' + hist.slice(0, 60).map(e => '<div class="inv-h ' + esc(e.state) + '"><span class="tnum muted">' + esc(C.fmtDate(e.at.slice(0, 10))) + '</span><span>' + esc(e.text) + (e.games && e.games.length ? ' <span class="muted">(' + esc(e.games.map(g => { const ev = M.eventByKey[g]; return ev ? C.fmtDate(ev.date) + ' ' + ev.type : ''; }).filter(Boolean).join(', ')) + ')</span>' : '') + (e.old ? ' <span class="muted">· old data</span>' : '') + (e.kind === 'Receipt' && e.file ? ' <button class="linkish" data-act="invPhotoOpen" data-file="' + esc(e.file) + '" data-rcpt="1">Open</button>' : '') + '</span></div>').join('') + (hist.length > 60 ? '<div class="muted">and ' + (hist.length - 60) + ' older</div>' : '') + '</div>'
      : '<p class="muted" style="margin:0">Nothing yet. ' + (it.formKit ? 'Every checkout and return of ' + esc(it.formKit) + ' on the equipment form shows here.' : it.use === 'Crew' ? 'Crew gear isn’t on the form: report a problem or add a note by hand.' : 'Add a note or report a problem by hand.') + '</p>';
    return '<section class="panel" data-inv-item="' + esc(k) + '"><div class="panel-h"><span style="font-size:20px;font-weight:700">' + esc(it.name) + '</span>' + (it.tag ? '<span class="tag outline">' + esc(it.tag) + '</span>' : '') + INV.useTag(it) + '<span class="grow"></span><button class="icon-btn" data-act="invClose" aria-label="Close">' + icon('x') + '</button></div><div class="panel-b stack" style="gap:12px">' +
      brk + seenLine + outLine + rep + INV.worthNote(it) + acts + photoHtml +
      '<div class="grid-2">' + f('Name', 'Name', inp('Name')) + f('Tag <span class="hint">on its label</span>', 'Tag', inp('Tag', 'text', ' style="text-transform:uppercase"')) +
      f('Use <span class="hint">' + (it.use === 'Crew' ? 'ready for crew events, never checked out' : it.use === 'Independent' ? 'in a kit students check out' : 'used by both') + '</span>', 'Use', sel('Use', C.INV_USES.map(v => [v, v]), it.use)) +
      (it.use === 'Crew' ? f('Where it lives', 'Where', where) : f('Kit <span class="hint">on the equipment form</span>', 'Kit', sel('Kit', kitList, it.kit))) +
      f('Type', 'Type', sel('Type', [''].concat(types), it.type)) + f('Status', 'Status', sel('Status', C.INV_STATUSES, it.status)) +
      (it.use === 'Crew' ? '' : f('Where it lives', 'Where', where)) +
      f('Make and model', 'Make and Model', inp('Make and Model')) + f('Serial number', 'Serial Number', inp('Serial Number')) + f('District tag', 'District Tag', inp('District Tag')) +
      f('Bought', 'Bought', inp('Bought', 'date')) + f('Cost ($)', 'Cost', inp('Cost', 'number', ' min="0" step="0.01"')) + f('Count <span class="hint">blank = 1</span>', 'Count', inp('Count', 'number', ' min="1" step="1"')) +
      f('Warranty until <span class="hint">optional: Start a repair says when it’s still covered</span>', 'Warranty Until', inp('Warranty Until', 'date')) +  // 2.72.0 (R-74 rung 9, 1544)
      f('Last counted', 'Last Counted', '<input class="inp" disabled value="' + esc(it.counted ? C.fmtDate(it.counted, { year: true }) : 'Never') + '">') + '</div>' +
      '<label class="field">Notes<textarea class="inp" style="min-height:56px" data-change="invField" data-key="' + esc(k) + '" data-k="Notes" data-fid="inv-f-notes"' + (ro ? ' disabled' : '') + '>' + esc(it.row.Notes || '') + '</textarea></label>' +
      '<div><div class="inv-gh"><b>History</b><span class="muted">newest first</span></div>' + histHtml + '</div></div></section>';
  }
};

/* ---------------------------------------------------------------- Repairs */
Views['v-repairs'] = {
  render() {
    const V = INV.V(), ro = INV.ro(), today = App.M.now.slice(0, 10);
    const name = r => { const it = INV.item(r.item); return it ? '<button class="namebtn" data-act="invOpen" data-key="' + esc(it.key) + '">' + esc(INV.label(it)) + '</button>' : esc(r.item); };
    const open = V.repairs.filter(r => !r.back).sort((a, b) => a.opened.localeCompare(b.opened)), done = V.repairs.filter(r => r.back).sort((a, b) => b.back.localeCompare(a.back));
    const inp = (r, col, w, type) => '<input class="inp sm" style="width:' + w + 'px" type="' + (type || 'text') + '" value="' + esc(r.row[col] === undefined || r.row[col] === null ? '' : r.row[col]) + '" data-change="invRepField" data-key="' + esc(r.key) + '" data-k="' + esc(col) + '" data-fid="rp-' + esc(r.key) + '-' + esc(col.replace(/\W+/g, '').toLowerCase()) + '"' + (ro ? ' disabled' : '') + '>';
    const days = d => Math.max(0, Math.round((Date.parse(today) - Date.parse(d)) / 864e5));
    // 2.70.0 (R-74, 1538, 1539): What's wrong from the type's list, Ticket # and Email the tech on every open repair
    const kind = r => { const it = INV.item(r.item); return INV.kindSel(it ? it.type : '', r.kind, ' style="width:136px" data-change="invRepField" data-key="' + esc(r.key) + '" data-k="Problem Kind" data-fid="rp-' + esc(r.key) + '-problemkind" aria-label="What’s wrong"' + (ro ? ' disabled' : ''), true); };
    // 2.72.0 (R-74 rung 5, 1540): the stage (Found, Diagnosed, Sent out) with its day; Days counts from it, red past Out at the shop (21) once sent out
    const stage = r => { const st = C.invStage(r); return '<select class="sel sm" style="width:110px" data-change="invStage" data-key="' + esc(r.key) + '" data-fid="rp-' + esc(r.key) + '-stage" aria-label="Stage"' + (ro ? ' disabled' : '') + '>' + ['Found', 'Diagnosed', 'Sent out'].map(x => opt(x, x, st)).join('') + '</select><div class="muted tnum" style="font-size:12px">since ' + esc(C.fmtDate(C.invStageDay(r))) + '</div>'; };
    const late = r => r.sentOut ? days(r.sentOut) >= V.opt.outDays : days(r.opened) >= V.opt.repairDays;
    const openT = open.length ? '<div class="scroll-x" data-find-scope="inv-repairs"><table class="tbl rep-open" data-rep-open><thead><tr><th>Item</th><th>Stage</th><th>What’s wrong</th><th>Details</th><th>Sent to</th><th>Ticket #</th><th>Opened</th><th>Days</th><th>Cost ($)</th><th></th></tr></thead><tbody>' + open.map(r => '<tr data-repair="' + esc(r.key) + '"><td>' + name(r) + '</td><td>' + stage(r) + '</td><td>' + kind(r) + '</td><td>' + inp(r, 'Problem', 160) + '</td><td>' + inp(r, 'Sent To', 120) + '</td><td>' + inp(r, 'Ticket', 90) + '</td><td class="tnum">' + esc(C.fmtDate(r.opened)) + '</td><td class="tnum' + (late(r) ? ' bad-t' : '') + '" title="' + (r.sentOut ? 'Days since it was sent out' : 'Days since the repair started') + '">' + days(r.sentOut || r.opened) + '</td><td>' + inp(r, 'Cost', 64, 'number') + '</td><td><div class="row" data-repair-acts style="gap:8px;flex-wrap:nowrap">' + INV.techLink(r.key, '', true) + (ro ? '' : '<button class="btn xs primary" data-act="invRepairClose" data-key="' + esc(r.key) + '" style="white-space:nowrap">Back from repair…</button>') + '</div></td></tr>').join('') + '</tbody></table></div>'
      : '<div class="empty" style="padding:12px">No repair is open. Start one from an item, or from a problem in Needs you.</div>';
    const doneT = done.length ? '<div class="scroll-x" data-find-scope="inv-repairs"><table class="tbl"><thead><tr><th>Item</th><th>Problem</th><th>Sent to</th><th>Ticket #</th><th>Opened</th><th>Back</th><th>Result</th><th>Tested</th><th>Cost ($)</th></tr></thead><tbody>' + done.map(r => '<tr data-repair-done="' + esc(r.key) + '"><td>' + name(r) + '</td><td style="font-size:13px">' + esc(INV.repWords(r)) + '</td><td style="font-size:13px">' + esc(r.sentTo) + '</td><td style="font-size:13px">' + esc(r.ticket) + '</td><td class="tnum">' + esc(C.fmtDate(r.opened)) + '</td><td class="tnum">' + esc(C.fmtDate(r.back)) + '</td><td>' + esc(r.result) + '</td><td class="tnum">' + (r.tested ? esc(C.fmtDate(r.tested)) : ro || (r.result !== 'Fixed' && r.result !== 'Replaced') ? '' : '<button class="btn xs" data-act="invTested" data-key="' + esc(r.key) + '" data-fid="rp-' + esc(r.key) + '-tested" title="It was tested and works: today">Tested OK</button>') + '</td><td class="tnum">' + esc(r.cost) + '</td></tr>').join('') + '</tbody></table></div>' : '';
    const spent = done.concat(open).reduce((n, r) => n + (isFinite(+r.cost) ? +r.cost : 0), 0);
    // 2.72.0 (R-74 rung 10, 1545): Repairs | Patterns
    const pv = App.ui.invRepView === 'patterns', sw = '<div class="seg" role="group" aria-label="Repairs view" data-fid="inv-rep-view">' + [['repairs', 'Repairs'], ['patterns', 'Patterns']].map(([v, l]) => '<button class="' + ((v === 'patterns') === pv ? 'on' : '') + '" data-act="invRepView" data-v="' + esc(v) + '" aria-pressed="' + ((v === 'patterns') === pv) + '">' + l + '</button>').join('') + '</div>';
    if (pv) return INV.head('Repairs', sw) + INV.patterns();
    return INV.head('Repairs', sw + FIND.box('inv-repairs', 'an item or repair')) + INV.panel('Open', plural(open.length, 'repair'), openT) + (doneT ? INV.panel('Done', plural(done.length, 'repair') + (spent ? ' · $' + spent.toFixed(2) + ' in all' : ''), doneT) : '');
  }
};

/* ---------------------------------------------------------------- Setup */
Views['v-setup'] = {
  body() {
    const M = App.M, S = M.settings, ro = App.readOnly() ? ' disabled' : '', o = C.invOptions(S), mode = C.invItemMode(M), url = String(S['Equipment Form URL: ' + M.year] || '');
    const list = (id, label, hint, fid, lo) => '<div class="field" data-find="' + esc(label) + '" data-fid="' + esc(fid) + '"><b>' + esc(label) + '</b><span class="hint">' + hint + '</span>' + LED.html(id, lo) + '</div>';
    const kits = C.equipList(M, 'Equipment Kits'), withItems = kits.filter(k => C.invKitItems(M, k).length).length;
    const num = (k, label, hint, v, max, fid) => '<label class="field">' + label + '<span class="row" style="gap:8px"><input class="inp sm" type="number" min="1" max="' + max + '" step="1" style="width:84px" value="' + esc(v) + '" data-change="invSetNum" data-k="' + esc(k) + '" data-fid="' + esc(fid) + '"' + ro + '><span class="muted">days</span></span><span class="hint">' + hint + '</span></label>';
    const pre = (k, label, hint, v, fid) => '<label class="field">' + label + '<input class="inp sm" style="width:100px;text-transform:uppercase" value="' + esc(v) + '" data-change="invSetPre" data-k="' + esc(k) + '" data-fid="' + esc(fid) + '"' + ro + '><span class="hint">' + hint + '</span></label>';
    // 2.51.1 (his Nov 3 note: "can't it just take me to the independent page for this?"): kits are set in one place only.
    return INV.panel('Kits', plural(kits.length, 'kit') + ' · ' + withItems + ' with items here', '<p style="margin:0 0 12px">Your kits are set in <b>Settings › Independent › Equipment form</b>: add, rename, reorder, and see each kit’s items here by tag. ' +
        (mode ? 'The equipment form has a page per kit: the kit’s own checklist by tag, and “Does everything work?”.' : 'Once a kit has items here, the equipment form gets a page per kit: its own checklist by tag, and “Does everything work?”.') +
        (url ? ' The form changes at its next read (every hour, or Sync answers now).' : '') + '</p><div class="row" style="gap:8px;flex-wrap:wrap"><button class="btn sm primary" data-act="invKitsSetup" data-fid="inv-kits">Open the kits in Independent settings</button><button class="btn sm ghost" data-act="eqPeek">Preview the questions…</button></div>') +
      INV.panel('Lists', '', '<div class="grid-2">' + list('invTypes', 'Types', 'Remove them all to reset to the default list.', 'inv-types') + list('invPlaces', 'Places', 'Where things live, and which school each is at (Items and Count list them by school).', 'inv-places', { head: ['Place', 'School'] }) + '</div>') +
      INV.problemsPanel() + INV.repairsPanel() + INV.reportPanel() +
      INV.panel('Tags', '', '<div class="grid-2">' + pre(C.INV_KEYS.prefix, 'Start of a loose item’s tag', 'Independent or Shared gear with no kit: PR-BAT01.', o.prefix, 'inv-prefix') + pre(C.INV_KEYS.crewPrefix, 'Start of a crew item’s tag', 'Crew gear: CR-CAM01. A kit item’s tag starts with its kit (MC1-BAT).', o.crewPrefix, 'inv-crewprefix') + '</div>') +
      INV.panel('Reminders', '', '<div class="grid-2">' + num(C.INV_KEYS.repairDays, 'A repair needs you after', 'Open this long: on Needs you and the To-do.', o.repairDays, 365, 'inv-repairdays') + num(C.INV_KEYS.crewDays, 'Crew gear: look ahead', 'Crew gear not ready this many days before a crew event: on Needs you and the To-do.', o.crewDays, 60, 'inv-crewdays') + num(C.INV_KEYS.outDays, 'Out at the shop', 'Sent out this long and not back (Repairs › Stage): on Needs you and the To-do.', o.outDays, 365, 'inv-outdays') + '</div>' +
        '<label class="check" style="margin-top:12px" data-find="Gear check To-do"><input type="checkbox" data-change="settingBool" data-k="' + esc(C.INV_KEYS.gearTodo) + '" data-fid="inv-geartodo"' + (o.gearTodo ? ' checked' : '') + ro + '>Gear check after a crew event: on Needs you and the To-do<span class="hint" style="display:block">Off: the event page still has its Gear check; nothing reminds you.</span></label>');  // 2.81.0 (your Change on 1941)
  },
  render() {
    return '<div class="page-head"><h1 class="page-title">Inventory settings</h1><span class="muted" style="font-size:14px">For the gear list: places, checks, the problem report form and repairs. Kits are set in Independent settings › Equipment form.</span>' + SetFind.box() + '</div>' + SetFind.results() + '<div style="display:flex;flex-direction:column;gap:16px">' + this.body() + '</div>';
  }
};

/* ---------------------------------------------------------------- actions */
Object.assign(Act, {
  invOpen(el) { INV.open(el.dataset.key); },
  /** 2.51.1 (his Nov 3 note): a click anywhere on an item's row opens it; while counting, it ticks the row instead. */
  invRow(el, e) {
    const cnt = App.tmp.invCount, bt = App.tmp.invBatch;
    if (cnt) { cnt.ticked[el.dataset.key] = !cnt.ticked[el.dataset.key]; UI.render(); return; }
    if (bt) { bt.sel[el.dataset.key] = !bt.sel[el.dataset.key]; UI.render(); return; }
    INV.open(el.dataset.key);
  },
  invKitGo(el) { FIND.clear('inv-items'); UI.goTo({ tab: 'v-items', ui: { invUse: '', invQuery: '', invStatus: 'active', invItem: '' }, to: '[data-inv-kit="' + cssv(C.invKitNorm(el.dataset.kit)) + '"]' }); },
  invKitsSetup() { UI.goTo({ tab: 'i-setup', ui: { iSetup: 'equip' }, to: '[data-led-list="kits"]' }); },
  invClose() { App.ui.invItem = ''; App.persistUI(); UI.render(); },
  /* ---- 2.54.0 (his notes on 1565, 1566): Batch edit, New place…, a place's school */
  invBatchStart() { App.tmp.invCount = null; App.tmp.invBatch = { sel: {}, where: '__keep', kit: '__keep', use: '__keep' }; UI.render(); },
  invBatchTick(el) { const b = App.tmp.invBatch; if (!b) return; b.sel[el.dataset.key] = el.checked; UI.render(); },
  invBatchGroup(el) { const b = App.tmp.invBatch; if (!b) return; const off = FIND.hidden('inv-items', 'invRow'); String(el.dataset.keys || '').split(',').filter(Boolean).forEach(k => { if (!off[k]) b.sel[k] = el.checked; }); UI.render(); },  // 2.59.0: only what Find shows
  invBatchSet(el) {
    const b = App.tmp.invBatch; if (!b) return;
    if (el.dataset.k === 'where' && el.value === '__new') { el.value = b.where; INV.newPlace({ batch: true }); return; }
    b[el.dataset.k] = el.value; UI.render();
  },
  invBatchClear() { const b = App.tmp.invBatch; if (b) b.sel = {}; UI.render(); },
  invBatchDone() { App.tmp.invBatch = null; UI.render(); },
  invBatchApply() {
    const b = App.tmp.invBatch; if (!b) return;
    const keys = INV.batchKeys(), set = {};
    ['where', 'kit', 'use'].forEach(k => { if (b[k] !== '__keep') set[k] = b[k]; });
    const ops = C.invBatchOps(App.M, keys, set, App.now());
    b.sel = {};  // the bar and the ticks clear before the redraw (the skills board's lesson, 2.53.0)
    if (!ops.length) { UI.render(); UI.toast('Nothing to change: the ticked items already have that.'); return; }
    Store.commit('Batch edit: ' + plural(ops.length, 'item'), tx => ops.forEach(o => tx.patch('Inventory', o.key, o.patch)));
    UI.toast(plural(ops.length, 'item') + ' changed. Undo takes it back.');
  },
  invNewPlaceSave() {
    const t = App.tmp.invNewPlace || {}, M = App.M, box = $('#invNewPlace'), name = C.cleanText(box ? box.value : '').replace(/,/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 40);
    const sch = $('#invNewPlaceSchool') ? $('#invNewPlaceSchool').value : '';
    if (!name) { UI.toast('Type the place’s name.', 'err'); if (box) box.focus(); return; }
    const o = C.invOptions(M.settings), have = o.places.find(p => C.norm(p) === C.norm(name)), place = have || name, list = have ? o.places : o.places.concat([name]);
    const sv = sch || !have ? C.invPlaceSchoolValue(M.settings, place, sch, list) : null;
    App.tmp.invNewPlace = null; UI.closeModal();
    Store.commit((have ? 'Use ' : 'New place: ') + place, tx => {
      if (!have) INV.setTx(tx, C.INV_KEYS.places, list.join('\\n'), false);
      if (sv !== null) INV.setTx(tx, C.INV_KEYS.placeSchools, sv, !sv);
      if (t.item && tx.get('Inventory', t.item)) tx.patch('Inventory', t.item, { Where: place });
    });
    if (t.batch && App.tmp.invBatch) { App.tmp.invBatch.where = place; UI.render(); }
    if (t.add && App.tmp.invAdd) { App.tmp.invAdd.where = place; INV.addModal(); }
  },
  invNewPlaceCancel() { const t = App.tmp.invNewPlace || {}; App.tmp.invNewPlace = null; UI.closeModal(); if (t.add && App.tmp.invAdd) INV.addModal(); else UI.render(); },
  invProbType(el) { App.ui.invProbType = el.value; App.persistUI(); UI.render(true); },
  /* 2.71.0 (R-74 rung 4, 1541): Add photos… sends each photo or PDF to Drive (PiRaiders › Inventory › the tag), then adds them as one unsaved change. */
  invPhotoAdd(el) { const i = el.parentNode && el.parentNode.querySelector('input[type="file"][data-change="invPhotoFiles"]'); if (i) i.click(); },
  async invPhotoFiles(el) {
    const k = el.dataset.key, files = Array.from(el.files || []); el.value = ''; const it = INV.item(k); if (!files.length || !it) return;
    const byExt = { pdf: 'application/pdf', jpg: 'image/jpeg', jpeg: 'image/jpeg', png: 'image/png', heic: 'image/heic', heif: 'image/heif', webp: 'image/webp', gif: 'image/gif' }, done = [], bad = [];
    const wait = UI.toast('Saving ' + plural(files.length, 'file') + ' to Drive…', '', 60000);
    try {
      for (let i = 0; i < files.length && i < 12; i++) {
        const f = files[i], ext = String((/\.([a-z0-9]+)$/i.exec(f.name || '') || [])[1] || '').toLowerCase();
        const mime = C.INV_PHOTO_MIMES[f.type] ? f.type : byExt[ext] || '';  // a HEIC photo often has no type on Windows
        if (!C.INV_PHOTO_MIMES[mime]) { bad.push(f.name + ' isn’t a photo or a PDF'); continue; }
        if (f.size > C.INV_PHOTO_MAX) { bad.push(f.name + ' is over 10 MB'); continue; }
        const buf = new Uint8Array(await f.arrayBuffer()); let bin = ''; for (let j = 0; j < buf.length; j += 8192) bin += String.fromCharCode.apply(null, buf.subarray(j, j + 8192));
        let r; try { r = await Api.invPhotoSave({ item: k, mime, data: btoa(bin), n: done.length + 1 }); } catch (e) { r = { message: String(e.message || e) }; }
        if (r && r.id) done.push(r); else bad.push((f.name || 'A file') + ': ' + ((r && r.message) || 'not saved'));
      }
    } finally { if (wait) wait.remove(); }
    if (files.length > 12) bad.push('only 12 at a time');
    if (done.length) {
      const x = INV.V().byKey[k], rep = x && x.repair ? x.repair.key : '', now = App.now().slice(0, 16);
      Store.commit('Photos: ' + it.name, tx => done.forEach(r => tx.put('Item Log', { 'Log Key': H.newKey('Item Log'), 'Item Key': k, At: now, Kind: 'Photo', Text: r.name || 'Photo', Who: '', Due: '', Ref: rep, 'File ID': r.id })));
      UI.toast(plural(done.length, 'file') + ' saved in ' + (done[0].where || 'Drive') + '. Save to keep them on the item.' + (bad.length ? ' Not saved: ' + bad.join('; ') + '.' : ''), bad.length ? 'err' : '', 9000);
    } else UI.toast('Nothing was saved: ' + bad.join('; ') + '.', 'err', 9000);
  },
  invPhotoOpen(el) {
    if (Api.demo) { UI.toast('Preview: there’s no real file here. In the app, Open shows it in Google Drive.'); return; }
    window.open('https://drive.google.com/file/d/' + encodeURIComponent(el.dataset.file) + '/view', '_blank', 'noopener');
  },
  /** Remove only takes it off the item; the file stays in Drive (as with agreements, decision 1058). */
  invPhotoRemove(el) { const k = el.dataset.key; if (!Store.get('Item Log', k)) return; Store.commit('Remove a photo', tx => tx.del('Item Log', k)); UI.toast('Removed from the item. The file stays in Google Drive.', '', 5000, { label: 'Undo' }); },
  /* 2.71.0 (R-74 rung 7, 1542): the report form. */
  async invReportGo(el) {
    if (App.tmp.invRepBusy) return;
    App.tmp.invRepBusy = true; UI.render();
    try {
      const res = await Api.invReportForm({ action: el.dataset.v === 'make' ? 'make' : 'sync' });
      if (res && res.db) { const dropped = Store.rebase(res.db, res.revision); App.rebuild(); if (dropped.length) UI.conflictDialog([], dropped); }
      UI.toast((res && res.message) || 'Done.', '', 9000);
    } catch (e) { UI.toast(e.message || String(e), 'err', 9000); }
    finally { App.tmp.invRepBusy = false; UI.render(); }
  },
  invReportCopy() { const u = String(App.M.settings[C.INV_REPORT.url] || ''); if (u) UI.copy(u, null, 'Form link'); },
  invTechPick(el) { const c = (App.M.contacts || []).find(x => x.key === el.value), v = C.invTechValue(c); Store.commit('Inventory › Repairs: who fixes things', tx => INV.setTx(tx, C.INV_KEYS.tech, v, !v)); },
  invPlaceSchool(el) {
    const v = C.invPlaceSchoolValue(App.M.settings, el.dataset.place, el.value);
    Store.commit(el.dataset.place + ': ' + (el.value || 'not at one school'), tx => INV.setTx(tx, C.INV_KEYS.placeSchools, v, !v));
  },
  invGo(el) { UI.flash(el.dataset.to); },
  invQuery(el) { App.ui.invQuery = el.value.slice(0, 60); App.persistUI(); UI.render(); },
  invUse(el) { App.ui.invUse = el.value; App.persistUI(); UI.render(); },
  invStatus(el) { App.ui.invStatus = el.value; App.persistUI(); UI.render(); },
  invClear() { FIND.clear('inv-items'); App.ui.invQuery = ''; App.ui.invUse = ''; App.ui.invStatus = 'active'; App.persistUI(); UI.render(); },
  invField(el) {
    const k = el.dataset.key, col = el.dataset.k, row = Store.get('Inventory', k); if (!row) return;
    if (col === 'Where' && el.value === '__new') { el.value = row.Where || ''; INV.newPlace({ item: k }); return; }
    let v = el.value;
    if (col === 'Tag') { v = C.cleanText(v).toUpperCase().slice(0, 24); if (v && INV.V().items.some(it => it.key !== k && it.tag && it.tag.toUpperCase() === v)) { UI.toast('Another item has the tag ' + v + '. Tags are unique.', 'err'); el.value = row.Tag || ''; return; } }
    else if (col === 'Cost') v = v === '' || !isFinite(+v) ? '' : Math.max(0, Math.round(+v * 100) / 100);
    else if (col === 'Count') v = v === '' || !isFinite(+v) || +v <= 1 ? '' : Math.round(+v);
    else if (col === 'Name' && !C.cleanText(v)) { UI.toast('An item needs a name.', 'err'); el.value = row.Name || ''; return; }
    else if (col === 'Notes') v = C.cleanText(v).slice(0, 400);
    else if (col === 'Bought' || col === 'Warranty Until') v = C.isDate(v) ? v : '';  // 2.72.0
    else v = C.cleanText(v).slice(0, 80);
    const patch = { [col]: v };
    if (col === 'Use' && v === 'Crew') patch.Kit = '';
    if (col === 'Kit' && v && row.Use === 'Crew') patch.Use = 'Independent';
    Store.commit('Change ' + (row.Name || k) + ': ' + col, tx => tx.patch('Inventory', k, patch));
  },
  /* ---- adding */
  invAddOpen(el) {
    const M = App.M, kits = C.equipList(M, 'Equipment Kits'), o = INV.V().opt, use = App.ui.invUse || (el && el.dataset.use) || 'Crew';
    App.tmp.invAdd = { use, kit: use === 'Independent' ? kits[0] || '' : '', type: '', name: '', where: use === 'Crew' ? 'Control room' : '' };
    INV.addModal();
  },
  invAddSet(el) { const a = App.tmp.invAdd; if (!a) return; if (el.dataset.k === 'where' && el.value === '__new') { INV.addKeep(); INV.newPlace({ add: true }); return; } a[el.dataset.k] = el.value; if (el.dataset.k === 'use' && el.value === 'Crew') a.kit = ''; if (el.dataset.k === 'use' && el.value === 'Independent' && !a.kit) a.kit = C.equipList(App.M, 'Equipment Kits')[0] || ''; if (el.dataset.k !== 'tag') a.tagTouched = a.tagTouched || false; if (el.dataset.k === 'tag') a.tagTouched = true; if (/^(use|kit|type)$/.test(el.dataset.k)) INV.addModal(); else if (el.dataset.k === 'name' && !a.tagTouched) { const o = INV.V().opt, tg = $('#invAddTag'); a.tag = C.invTagSuggest(App.M, { kit: a.kit, type: a.type || C.invTypeOf(a.name, o.types) || 'Other', use: a.use }); if (tg) tg.value = a.tag; } },  // a name or tag never redraws the dialog (a click on Add right after typing keeps working)
  invAdd() {
    const a = App.tmp.invAdd; if (!a) return;
    const name = C.cleanText($('#invAddName') ? $('#invAddName').value : a.name); if (!name) { UI.toast('Give it a name.', 'err'); return; }
    const M = App.M, type = a.type || C.invTypeOf(name, INV.V().opt.types) || 'Other', tg = $('#invAddTag'), typed = tg && tg.value !== a.tag ? tg.value : a.tag, tag = C.cleanText(a.tagTouched || (tg && tg.value !== a.tag) ? typed : C.invTagSuggest(M, { kit: a.kit, type, use: a.use })).toUpperCase();
    if (tag && INV.V().items.some(it => it.tag && it.tag.toUpperCase() === tag)) { UI.toast('Another item has the tag ' + tag + '.', 'err'); return; }
    const key = H.newKey('Inventory'), row = C.invRow({ key, name, type, use: a.use, kit: a.kit, tag, where: a.where, serial: a.serial, make: a.make, district: a.district, now: App.now() });
    App.tmp.invAdd = null; UI.closeModal();
    Store.commit('Add ' + name + ' to Inventory', tx => tx.put('Inventory', row));
    INV.open(key); UI.toast(name + ' added (' + (tag || 'no tag') + '). Save to Sheet keeps it.');
  },
  invManyOpen() { App.tmp.invMany = { use: App.ui.invUse || 'Crew', type: '', kit: '', where: 'Control room', text: '' }; INV.manyModal(); },
  invManySet(el) { const t = App.tmp.invMany; if (!t) return; const box = $('#invManyText'); if (box) t.text = box.value; t[el.dataset.k] = el.value; if (el.dataset.k === 'use') { t.where = el.value === 'Crew' ? 'Control room' : 'Equipment locker'; if (el.value !== 'Independent') t.kit = ''; } INV.manyModal(); },
  invManyText(el) { const t = App.tmp.invMany; if (!t) return; t.text = el.value; const plan = C.invManyPlan(App.M, t.text, t), p = $('#invManyPrev'), b = $('#overlay [data-act="invMany"]'); if (p) p.textContent = INV.manyPrev(plan); if (b) { b.disabled = !plan.length; b.textContent = 'Add ' + plural(plan.length, 'item'); } },  // never redraws: a click on Add right after typing keeps working
  invMany() {
    const t = App.tmp.invMany; if (!t) return; const box = $('#invManyText'); if (box) t.text = box.value;
    const plan = C.invManyPlan(App.M, t.text, t); if (!plan.length) { UI.toast('Type at least one item, one per line.', 'err'); return; }
    App.tmp.invMany = null; UI.closeModal();
    INV.addPlan(plan, 'Add ' + plural(plan.length, 'item') + ' to Inventory');
  },
  invStarter(el) { App.tmp.invStart = { plan: C.invStarterPlan(App.M, { kit: el && el.dataset && el.dataset.kit }), picks: {} }; App.tmp.invStart.plan.forEach((x, i) => { App.tmp.invStart.picks[i] = true; }); INV.starterModal(); },
  invStarterPick(el) { const t = App.tmp.invStart; if (!t) return; if (el.dataset.kit !== undefined && el.dataset.i === undefined) t.plan.forEach((x, i) => { if (x.kit === el.dataset.kit) t.picks[i] = el.checked; }); else t.picks[el.dataset.i] = el.checked; INV.starterModal(); },
  invStarterGo() {
    const t = App.tmp.invStart; if (!t) return; const plan = t.plan.filter((x, i) => t.picks[i]);
    App.tmp.invStart = null; UI.closeModal(); if (!plan.length) { UI.toast('Nothing ticked.'); return; }
    const ks = plan.map(x => x.kit).filter((k, i, a) => a.indexOf(k) === i); INV.addPlan(plan, 'Set up ' + (ks.length === 1 ? ks[0] : plural(ks.length, 'kit')) + ' from the checklist');
  },
  /* ---- from a file (1480) */
  async invFile() {
    App.tmp.invf = { step: 'pick', busy: true }; INV.fileModal(); const mine = App.tmp.invf;
    try { const r = await Api.importFiles(); if (App.tmp.invf !== mine || !UI.modalIs('invf')) return; App.tmp.invf = { step: 'pick', files: r.files || [], folder: r.folder, more: r.more }; }
    catch (e) { if (App.tmp.invf !== mine) return; if (!UI.modalIs('invf')) { App.tmp.invf = null; UI.toast(e.message || String(e), 'err', 8000); return; } App.tmp.invf = { step: 'pick', error: 'Couldn’t open PiRaiders Imports: ' + (e.message || e) }; }  // 2.61.1: another window open by then stays
    INV.fileModal();
  },
  invFileRead(el) { const id = el.dataset.id, f = ((App.tmp.invf && App.tmp.invf.files) || []).find(x => x.id === id); Act._invRead({ id }, f ? f.name : ''); },
  invFileLink() { const url = IMPW.link(); if (url) Act._invRead({ url }, url); },
  invFileTab(el) { const t = App.tmp.invf; if (t && t.src) Act._invRead(Object.assign({}, t.src, { tab: el.dataset.tab }), t.name); },
  async _invRead(src, name) {
    App.tmp.invf = Object.assign({}, App.tmp.invf, { step: 'busy', name: name || '' }); INV.fileModal(); const mine = App.tmp.invf;
    try {
      const r = await Api.inventoryRead(src); if (App.tmp.invf !== mine || !UI.modalIs('invf')) return;
      if (r.needTab) { App.tmp.invf = Object.assign({}, mine, { step: 'tab', src, name: r.name, tabs: r.tabs || [] }); INV.fileModal(); return; }
      const plan = C.invFilePlan(App.M, r.rows || []), picks = {}; plan.items.forEach((it, i) => { if (it.state === 'new' || it.state === 'fill') picks[i] = true; });
      App.tmp.invf = { step: 'check', name: r.name, tab: r.tab || '', fileId: IMPW.fileId(r, src), link: !!r.link, plan, picks, dropped: r.dropped || 0 };
    } catch (e) { if (App.tmp.invf !== mine) return; App.tmp.invf = Object.assign({}, mine, { step: 'pick' }); if (UI.modalIs('invf')) INV.fileModal(); UI.toast(e.message || String(e), 'err', 9000); return; }
    INV.fileModal();
  },
  invFilePick(el) { const t = App.tmp.invf; if (!t) return; t.picks[el.dataset.i] = el.checked; INV.fileModal(); },
  invFileApply() {
    const t = App.tmp.invf; if (!t || !t.plan) return; const now = App.now();
    const picked = t.plan.items.filter((it, i) => t.picks[i]); App.tmp.invf = null; UI.closeModal();
    if (!picked.length) { UI.toast('Nothing to add.'); return; }
    let n = 0, fl = 0; const filed = [];
    const nDone = Store.commit('Inventory from ' + t.name, tx => { picked.forEach(it => {
      const ph = t.gear ? (t.gear.files || [])[(t.gear.photo[it.i] || 0) - 1] : null;  // 2.80.0 (R-104): the photo the item was seen in
      if (it.state === 'new') { const r = it.row, key = H.newKey('Inventory'); tx.put('Inventory', C.invRow({ key, name: r.Name, type: r.Type, use: r.Use, kit: r.Kit, tag: r.Tag, make: r['Make and Model'], serial: r['Serial Number'], district: r['District Tag'], where: r.Where, bought: r.Bought, cost: r.Cost, count: r.Count, status: r.Status, notes: C.aiUnsure(r.Notes) ? '' : r.Notes, now })); n++;
        if (ph) { const lk = H.newKey('Item Log'); tx.put('Item Log', { 'Log Key': lk, 'Item Key': key, At: now.slice(0, 16), Kind: 'Photo', Text: ph.name || 'Photo', Who: '', Due: '', Ref: '', 'File ID': ph.id }); filed.push({ file: ph.id, key, tag: r.Tag || '', name: r.Name || '', log: lk }); } }
      else if (it.state === 'fill' && it.cur) { const f = Object.assign({}, it.fill); if (C.aiUnsure(f.Notes)) delete f.Notes; tx.patch('Inventory', it.cur.key, Object.assign(f, { 'Updated At': now })); fl++; }
    }); IMPW.record(tx, { kind: 'Inventory', id: t.fileId || (t.gear ? 'photos ' + now.slice(0, 16) : 'link'), name: t.name + (t.tab ? ' › ' + t.tab : ''), added: n, updated: fl }); });  // 2.78.0 (R-98, 2018)
    if (t.gear) App.tmp.invg = null;
    // 2.89.0 (R-118 slice 6, 2298): saved at once; the photos are filed after the save (the items are in the Sheet by then)
    const saving = nDone ? IMPW.saved(plural(n, 'item') + ' added' + (fl ? ', ' + fl + ' filled in' : ''), { file: t.gear ? null : { kind: 'Inventory', id: t.fileId, link: t.link } }) : Promise.resolve(false);
    if (filed.length) saving.then(ok => Act._invGearFile(filed, ok));
  },
  /** 2.81.1 (your Change on 2087, decision 2092): the kept photos are filed in each new item's own folder. 2.81.2 (your Change on 2092): a
   * shortcut there, so the photo row still points at the one photo and takes the shortcut's name. Before Save to Sheet the items are only
   * here, so the server gets each item's tag and name. */
  async _invGearFile(filed, fold) {
    const by = {}; filed.forEach(x => { (by[x.file] = by[x.file] || []).push({ key: x.key, tag: x.tag, name: x.name }); });
    let r; try { r = await Api.invGearFile({ moves: Object.keys(by).map(f => ({ file: f, items: by[f] })) }); }
    catch (e) { UI.toast('The photos stay in Inventory › Added from photos: ' + (e.message || e), 'err', 8000); return; }
    const got = (r.files || []).map(f => ({ f, x: filed.find(x => x.file === f.file && x.key === f.item) })).filter(o => o.x && Store.get('Item Log', o.x.log));
    const prev = fold && typeof fold === 'object' ? fold : null;  // the import's own undo step (IMPW.saved), never just the newest
    if (got.length && Store.commit('Photos into each item’s folder', tx => got.forEach(o => tx.patch('Item Log', o.x.log, { 'File ID': o.f.id, Text: o.f.name }))) && prev) {
      // 2.89.0 (R-118 slice 6, 2298): the import saved at once; the photo rows join its Undo step and are saved too
      if (Store.undo.indexOf(prev) >= 0) { const step = Store.undo.pop(); prev.changes = prev.changes.concat(step.changes); }
      App.save(false, true);
    }
    if (r.failed) UI.toast(plural(r.failed, 'photo') + ' stayed in Inventory › Added from photos' + (r.message ? ': ' + r.message : '') + '.', 'err', 8000);
  },
  /* ---- settling a problem (1475) */
  invSettle(el) {
    const k = el.dataset.key, how = el.dataset.v, it = INV.item(k); if (!it) return;
    const ops = C.invResolveOps(App.M, k, how, { now: App.now(), logMax: (App.boot.keyMax || {})['Item Log'], used: [] });
    if (!ops.length) return;
    INV.commitOps(ops, how === 'fine' ? it.name + ': it’s fine' : it.name + ': missing');
    UI.toast(how === 'fine' ? INV.label(it) + ': settled as fine.' : INV.label(it) + ' is marked missing. Found puts it back.', '', 5000, { label: 'Undo' });
  },
  invFound(el) { const k = el.dataset.key, it = INV.item(k); if (!it) return; INV.log(k, 'Found', '', '', '', 'Found ' + it.name, { Status: 'In service' }); },
  invRetire(el) { const k = el.dataset.key, it = INV.item(k); if (!it) return; INV.log(k, 'Retired', '', '', '', 'Retire ' + it.name, { Status: 'Retired' }); UI.toast(INV.label(it) + ' is retired: hidden from the lists (Show: Retired), history kept.', '', 5000, { label: 'Undo' }); },
  invUnretire(el) { const k = el.dataset.key, it = INV.item(k); if (!it) return; Store.commit('Back in service: ' + it.name, tx => tx.patch('Inventory', k, { Status: 'In service' })); },
  async invDelete(el) {
    const k = el.dataset.key, it = INV.item(k); if (!it) return; const x = INV.V().byKey[k], n = x.events.filter(e => e.src !== 'form').length;
    if (!await UI.confirm('Delete ' + INV.label(it) + '?', 'For an item added by mistake. It goes from Inventory' + (n ? ' with ' + plural(n, 'note, repair or log row', 'notes, repairs and log rows') : '') + '. To keep its history, use Retire instead. Undo works until you save.', 'Delete', 'danger')) return;
    Store.commit('Delete ' + it.name + ' from Inventory', tx => {
      (Store.work['Item Log'] || []).filter(r => r['Item Key'] === k).forEach(r => tx.del('Item Log', r['Log Key']));
      (Store.work.Repairs || []).filter(r => r['Item Key'] === k).forEach(r => tx.del('Repairs', r['Repair Key']));
      tx.del('Inventory', k);
    });
    App.ui.invItem = ''; App.persistUI(); UI.render();
  },
  invLogOpen(el) {
    const k = el.dataset.key, kind = el.dataset.v, it = INV.item(k); if (!it) return; const today = App.M.now.slice(0, 10);
    UI.modal('<div class="modal-h"><div class="modal-t">' + (kind === 'Problem' ? 'Report a problem: ' : 'Add a note: ') + esc(INV.label(it)) + '</div></div><div class="modal-b stack">' +
      '<label class="field">' + (kind === 'Problem' ? 'What’s wrong' : 'Note') + '<textarea class="inp" id="invLogText" style="min-height:70px" autofocus></textarea></label>' +
      '<label class="field">When <span class="hint">' + (kind === 'Problem' ? 'the day it was found; the app lists who had it since it was last fine' : '') + '</span><input class="inp" type="date" id="invLogDate" value="' + esc(today) + '" max="' + esc(today) + '"></label></div>' +
      '<div class="modal-f"><button class="btn" data-act="closeModal">Cancel</button><button class="btn primary" data-act="invLogSave" data-key="' + esc(k) + '" data-v="' + esc(kind) + '">' + (kind === 'Problem' ? 'Report it' : 'Add the note') + '</button></div>');
  },
  invLogSave(el) {
    const k = el.dataset.key, kind = el.dataset.v, text = C.cleanText($('#invLogText') ? $('#invLogText').value : '').slice(0, 400), d = $('#invLogDate') ? $('#invLogDate').value : '';
    if (!text) { UI.toast(kind === 'Problem' ? 'Say what’s wrong.' : 'Type the note.', 'err'); return; }
    const today = App.M.now.slice(0, 10), at = C.isDate(d) && d < today ? d + 'T12:00' : App.now().slice(0, 16);
    UI.closeModal(); INV.log(k, kind, text, '', '', (kind === 'Problem' ? 'Problem: ' : 'Note: ') + (INV.item(k) || {}).name, null, at);
  },
  invLendOpen(el) {
    const k = el.dataset.key, it = INV.item(k); if (!it) return; const M = App.M, due = C.addDays(M.now.slice(0, 10), 7);
    const studs = M.students.filter(s => s.active).sort((a, b) => a.name.localeCompare(b.name));
    UI.modal('<div class="modal-h"><div class="modal-t">Lend ' + esc(INV.label(it)) + '</div></div><div class="modal-b stack"><p class="muted" style="margin:0;font-size:13px">For gear going out without the equipment form: a teacher, a club, a student for a project.</p>' +
      '<label class="field">To a student<select class="sel" id="invLendStu"><option value="">Someone else (type below)</option>' + studs.map(s => opt(s.key, s.name, '')).join('') + '</select></label>' +
      '<label class="field">Or a name<input class="inp" id="invLendName" placeholder="Staff member (yearbook)"></label><label class="field">Due back<input class="inp" type="date" id="invLendDue" value="' + esc(due) + '" min="' + esc(App.M.now.slice(0, 10)) + '"></label></div>' +
      '<div class="modal-f"><button class="btn" data-act="closeModal">Cancel</button><button class="btn primary" data-act="invLend" data-key="' + esc(k) + '">Lend</button></div>');
  },
  invLend(el) {
    if ((INV.item(el.dataset.key) || {}).use === 'Crew') { UI.toast('Crew gear stays ready for crew events: it isn’t lent.', 'err'); return; }  // bug-check (his Nov 3 note)
    const k = el.dataset.key, st = $('#invLendStu') ? $('#invLendStu').value : '', nm = C.cleanText($('#invLendName') ? $('#invLendName').value : '').slice(0, 60), due = $('#invLendDue') ? $('#invLendDue').value : '';
    if (!st && !nm) { UI.toast('Pick a student or type a name.', 'err'); return; }
    UI.closeModal(); INV.log(k, 'Lent', '', st || nm, C.isDate(due) && due >= App.M.now.slice(0, 10) ? due : '', 'Lend ' + (INV.item(k) || {}).name);
  },
  invBack(el) { const k = el.dataset.key; INV.log(k, 'Back', '', '', '', 'Back: ' + (INV.item(k) || {}).name); },
  invRepairOpen(el) {
    const k = el.dataset.key, it = INV.item(k); if (!it) return;
    // 2.70.0 (R-74, 1537–1539): opens filled in from the report that found it, the problem from the type's list, the usual tech in Sent to, a Ticket # box
    const d = C.invRepairDraft(App.M, k), tech = C.invTech(App.M, '');
    UI.modal('<div class="modal-h"><div class="modal-t">Start a repair: ' + esc(INV.label(it)) + '</div></div><div class="modal-b stack">' +
      '<label class="field">What’s wrong <span class="hint">the usual problems for ' + esc(it.type || 'this type') + ' (Settings › Inventory › Usual problems)</span>' + INV.kindSel(it.type, d.kind, ' id="invRepKind" data-fid="inv-rep-kind"') + '</label>' +
      '<label class="field">Details <span class="hint">' + (d.problem ? 'from the report that found it: change anything' : 'what you saw, and when') + '</span><textarea class="inp" id="invRepProblem" data-fid="inv-rep-problem" style="min-height:64px" autofocus>' + esc(d.problem) + '</textarea></label>' +
      '<div class="grid-2"><label class="field">Sent to <span class="hint">optional: the district tech, the maker, a shop</span><input class="inp" id="invRepTo" data-fid="inv-rep-to" value="' + esc(tech ? tech.name : '') + '"></label>' +
      '<label class="field">Ticket # <span class="hint">optional: add it later when the tech sends one</span><input class="inp" id="invRepTicket" data-fid="inv-rep-ticket"></label></div>' +
      INV.worthNote(it) +  // 2.72.0 (R-74 rung 9): under warranty, or repairs reached half its cost
      // 2.83.1 (Fix now #14, IH-10): the repair's stage is yours to pick, so the window and Repairs say the same thing.
      '<label class="field">Stage <span class="hint">where the repair is today</span><select class="sel" id="invRepStage" data-fid="inv-rep-stage">' + ['Found', 'Diagnosed', 'Sent out'].map(s => opt(s, s === 'Sent out' ? 'Sent out (it’s with the tech)' : s, 'Found')).join('') + '</select></label>' +
      '<p class="muted" style="margin:0;font-size:13px">From now until you mark it back, the item is In repair (it isn’t ready for crews) and the repair is on Inventory › Repairs at the stage you pick. Email the tech is on the repair once it’s started.</p></div>' +
      '<div class="modal-f"><button class="btn" data-act="closeModal">Cancel</button><button class="btn primary" data-act="invRepair" data-key="' + esc(k) + '">Start the repair</button></div>');
  },
  invRepair(el) {
    const k = el.dataset.key, it = INV.item(k); if (!it) return;
    const val = id => $(id) ? $(id).value : '';
    const stage = ['Found', 'Diagnosed', 'Sent out'].indexOf(val('#invRepStage')) >= 0 ? val('#invRepStage') : 'Found';
    const ops = C.invResolveOps(App.M, k, 'repair', { now: App.now(), text: val('#invRepProblem'), kind: val('#invRepKind'), ticket: val('#invRepTicket'), sentTo: val('#invRepTo'), stage, repairMax: (App.boot.keyMax || {}).Repairs });
    const rk = (ops.find(o => o.table === 'Repairs') || { row: {} }).row['Repair Key'];
    UI.closeModal(); INV.commitOps(ops, 'Repair: ' + it.name);
    UI.toast(INV.label(it) + ' is in repair, stage ' + stage + '.', '', 7000, { label: 'Open Repairs', run: () => UI.goTo({ tab: 'v-repairs', to: rk ? '[data-repair="' + cssv(rk) + '"]' : '' }) });  // 2.83.1: to the row with Email the tech and Ticket #
  },
  invRepairClose(el) {
    const r = Store.get('Repairs', el.dataset.key); if (!r) return; const it = INV.item(r['Item Key']), today = App.M.now.slice(0, 10);
    UI.modal('<div class="modal-h"><div class="modal-t">Back from repair' + (it ? ': ' + esc(INV.label(it)) : '') + '</div></div><div class="modal-b stack">' +
      '<label class="field">Back on<input class="inp" type="date" id="invRcBack" value="' + esc(today) + '"></label>' +
      '<label class="field">Result<select class="sel" id="invRcResult">' + C.INV_RESULTS.map(x => opt(x, x, 'Fixed')).join('') + '</select></label>' +
      '<label class="field">Cost ($) <span class="hint">optional</span><input class="inp" type="number" min="0" step="0.01" id="invRcCost" value="' + esc(r.Cost === undefined || r.Cost === null ? '' : r.Cost) + '"></label>' +
      '<label class="check"><input type="checkbox" id="invRcTested" data-fid="inv-rc-tested"> Tested: it works <span class="hint">you tried it after it came back (or tick Tested OK on Repairs later)</span></label>' +  // 2.72.0 (R-74 rung 5)
      '<p class="muted" style="margin:0;font-size:13px">Fixed or Replaced: the item is In service again. Retired: it’s retired. Couldn’t fix: it stays In repair until you change its status.</p></div>' +
      '<div class="modal-f"><button class="btn" data-act="closeModal">Cancel</button><button class="btn primary" data-act="invRepairDone" data-key="' + esc(r['Repair Key']) + '">Save</button></div>');
  },
  invRepairDone(el) {
    const k = el.dataset.key, r = Store.get('Repairs', k); if (!r) return;
    const back = $('#invRcBack') ? $('#invRcBack').value : '', res = $('#invRcResult') ? $('#invRcResult').value : 'Fixed', cost = $('#invRcCost') ? $('#invRcCost').value : '', tested = !!($('#invRcTested') && $('#invRcTested').checked);
    if (!C.isDate(back)) { UI.toast('Pick the day it came back.', 'err'); return; }
    UI.closeModal();
    Store.commit('Back from repair', tx => {
      tx.patch('Repairs', k, Object.assign({ Back: back, Result: res, Cost: cost === '' || !isFinite(+cost) ? (r.Cost || '') : Math.round(+cost * 100) / 100 }, tested && (res === 'Fixed' || res === 'Replaced') ? { Tested: back } : {}));
      const st = res === 'Fixed' || res === 'Replaced' ? 'In service' : res === 'Retired' ? 'Retired' : '';
      if (st && Store.get('Inventory', r['Item Key'])) tx.patch('Inventory', r['Item Key'], { Status: st });
    });
  },
  invRepField(el) {
    const k = el.dataset.key, col = el.dataset.k; if (!Store.get('Repairs', k)) return;
    if (['Problem', 'Sent To', 'Cost', 'Problem Kind', 'Ticket'].indexOf(col) < 0) return;  // 2.70.0: only the repair's own boxes
    let v = el.value; v = col === 'Cost' ? (v === '' || !isFinite(+v) ? '' : Math.max(0, Math.round(+v * 100) / 100)) : C.cleanText(v).slice(0, col === 'Problem' ? 400 : col === 'Problem Kind' || col === 'Ticket' ? 40 : 80);
    Store.commit('Change a repair: ' + col, tx => tx.patch('Repairs', k, { [col]: v }));
  },
  /* ---- 2.72.0 (R-74 rungs 5, 8 and 10) */
  invStage(el) {
    const k = el.dataset.key, row = Store.get('Repairs', k); if (!row) return;
    const p = C.invStagePatch({ diagnosed: row.Diagnosed, sentOut: row['Sent Out'] }, el.value, App.M.now.slice(0, 10));
    if (!Object.keys(p).length) return;
    Store.commit('Repair stage: ' + el.value, tx => tx.patch('Repairs', k, p));
  },
  invTested(el) { const k = el.dataset.key; if (!Store.get('Repairs', k)) return; Store.commit('Repair tested: it works', tx => tx.patch('Repairs', k, { Tested: App.M.now.slice(0, 10) })); },
  invRepView(el) { App.ui.invRepView = el.dataset.v === 'patterns' ? 'patterns' : ''; App.persistUI(); UI.render(); },
  invPatAll(el) { App.ui.invPatAll = el.dataset.v ? '1' : ''; App.persistUI(); UI.render(); },
  invGearGo(el) { const k = el.dataset.event; Act.openEvent({ dataset: { event: k, etab: 'prep' } }); /* 2.86.0: the gear check is on Prep */ setTimeout(() => { if ($('[data-gearcheck]')) UI.flash('[data-gearcheck]'); }, 60); },
  invGearOk(el) { const ev = el.dataset.event, k = el.dataset.key, it = INV.item(k); if (!it) return; Store.commit('Gear check: ' + it.name + ' OK', tx => INV.gearSet(tx, ev, k, 'Fine', '')); },
  invGearAll(el) {
    const ev = el.dataset.event, g = C.invGearCheck(App.M, ev), left = g.items.filter(x => !x.state); if (!left.length) return;
    Store.commit('Gear check: all the rest OK', tx => left.forEach(x => INV.gearSet(tx, ev, x.it.key, 'Fine', '')));
    UI.toast(plural(left.length, 'crew item') + ' marked OK.', '', 4000, { label: 'Undo' });
  },
  invGearProblem(el) {
    const ev = el.dataset.event, k = el.dataset.key, it = INV.item(k), e = App.M.eventByKey[ev]; if (!it) return;
    const cur = C.invGearCheck(App.M, ev).items.filter(x => x.it.key === k)[0] || {};
    UI.modal('<div class="modal-h"><div class="modal-t">Problem: ' + esc(INV.label(it)) + '</div></div><div class="modal-b stack">' +
      '<label class="field">What’s wrong <span class="hint">found at the gear check after ' + esc(e ? C.fmtDate(e.date) + ' ' + e.name : 'the event') + '</span><textarea class="inp" id="invGcText" data-fid="gc-text" style="min-height:64px" autofocus>' + esc(cur.state === 'problem' ? cur.text : '') + '</textarea></label>' +
      '<p class="muted" style="margin:0;font-size:13px">It goes on Inventory › Needs you. Start a repair there opens with these words.</p></div>' +
      '<div class="modal-f"><button class="btn" data-act="closeModal">Cancel</button><button class="btn primary" data-act="invGearProblemSave" data-event="' + esc(ev) + '" data-key="' + esc(k) + '">Save</button></div>');
  },
  invGearProblemSave(el) {
    const ev = el.dataset.event, k = el.dataset.key, it = INV.item(k), t = C.cleanText($('#invGcText') ? $('#invGcText').value : '').slice(0, 400); if (!it) return;
    if (!t) { UI.toast('Say what’s wrong.', 'err'); return; }
    UI.closeModal(); Store.commit('Gear check: ' + it.name + ' problem', tx => INV.gearSet(tx, ev, k, 'Problem', t));
  },
  /* ---- Count everything (1479) */
  invCountStart() { INV.countPick(); },  // 2.53.0 (R-80): Which place? first
  invCountGo(el) {
    FIND.clear('inv-items');  // 2.59.0 bug-check: a count starts with every item of the place
    App.tmp.invBatch = null;  // 2.54.0: counting and Batch edit never at once
    const sc = INV.countScope(el.dataset.id); if (!sc) return; UI.closeModal();
    App.tmp.invCount = { ticked: {}, scope: sc }; Object.assign(App.ui, { invStatus: 'active', invQuery: '', invUse: '' });
    if (App.ui.tab !== 'v-items') { UI.setMode(UI.modeOf('v-items')); App.ui.tab = 'v-items'; App.persistUI(); }  // 2.85.0: Count… on Today's row starts it there too
    UI.render(); setTimeout(() => { const x = $('[data-fid="inv-count-tag"]'); if (x) x.focus(); }, 30);
  },
  /** 2.53.0 (R-80): a tag typed or scanned: ticks its row; one that lives elsewhere asks Moved here / Leave it. */
  invCountTagIn(el) {
    const c = App.tmp.invCount, v = String(el.value || '').trim(); if (!c || !v) return;
    const refocus = () => setTimeout(() => { const x = $('[data-fid="inv-count-tag"]'); if (x) { x.value = ''; x.focus(); } }, 30);
    const r = C.invCountTag(App.M, c.scope, v);
    if (!r) { UI.toast('No item has the tag ' + v.toUpperCase() + '.', 'err'); el.value = ''; refocus(); return; }
    if (r.item.status === 'Retired') { UI.toast(r.item.tag + ' is retired.', 'err'); el.value = ''; refocus(); return; }
    if (r.here) { c.ticked[r.item.key] = true; UI.render(); UI.toast(r.item.tag + ' ticked: ' + r.item.name + '.', '', 2500); refocus(); return; }
    App.tmp.invMoveAsk = r.item.key; el.value = '';
    const canMove = !!C.invMovePatch(r.item, c.scope, '');
    UI.modal('<div class="modal-h"><div class="modal-t">' + esc(r.item.tag) + ' lives at ' + esc(r.home) + '</div></div><div class="modal-b"><p style="margin:0"><b>' + esc(r.item.name) + '</b> isn’t one of ' + esc(c.scope.label) + '’s items. ' +
      (canMove ? 'If it’s here now, <b>Moved here</b> changes where it lives and counts it. Otherwise leave it: it isn’t counted here.' : 'Crew gear can’t go in a kit, so it isn’t counted here.') + '</p></div>' +
      '<div class="modal-f"><button class="btn" data-act="invMoveLeave" data-fid="inv-move-leave">Leave it</button>' + (canMove ? '<button class="btn primary" data-act="invMoveHere" data-fid="inv-move-here">Moved here</button>' : '') + '</div>');
  },
  invMoveLeave() { const k = App.tmp.invMoveAsk, it = k && INV.item(k); App.tmp.invMoveAsk = ''; UI.closeModal(); if (it) UI.toast(it.tag + ' left at ' + C.invHome(it) + '; not counted here.'); setTimeout(() => { const x = $('[data-fid="inv-count-tag"]'); if (x) x.focus(); }, 30); },
  invMoveHere() {
    const c = App.tmp.invCount, k = App.tmp.invMoveAsk, it = k && INV.item(k); App.tmp.invMoveAsk = ''; UI.closeModal(); if (!c || !it) return;
    const patch = C.invMovePatch(it, c.scope, App.now()); if (!patch) return;
    Store.commit('Moved ' + (it.tag || it.name) + ' to ' + c.scope.label, tx => tx.patch('Inventory', it.key, patch));
    c.ticked[it.key] = true; UI.render(); UI.toast(it.tag + ' moved here and ticked. Undo puts it back.', '', 6000, { label: 'Undo', run: () => Store.undoStep() });  // the toast's Undo only ever undoes this move
    setTimeout(() => { const x = $('[data-fid="inv-count-tag"]'); if (x) x.focus(); }, 30);
  },
  invCountTick(el) { const c = App.tmp.invCount; if (!c) return; c.ticked[el.dataset.key] = el.checked; UI.render(); },
  invCountAll() { const c = App.tmp.invCount, V = INV.V(); if (!c) return; Views['v-items'].rows(true).forEach(it => { if (it.status !== 'Retired' && it.status !== 'Missing' && it.status !== 'In repair' && !V.byKey[it.key].out && C.invAt(it, c.scope)) c.ticked[it.key] = true; }); UI.render(); },  // bug-check: never "finds" missing or out gear in bulk
  invCountCancel() { App.tmp.invCount = null; UI.render(); },
  invCountDone() {
    const c = App.tmp.invCount; if (!c) return; const today = App.M.now.slice(0, 10);
    const F = C.invCountFinish(App.M, c.scope, c.ticked), seen = F.seen, notSeen = F.notSeen;  // 2.53.0 (R-80): this place only
    App.tmp.invCount = null;
    const now = App.now().slice(0, 16);  // bug-check: a missing item you saw at the count is found
    Store.commit('Count ' + c.scope.label + ': ' + plural(seen.length, 'item') + ' seen', tx => {
      seen.forEach(it => { tx.patch('Inventory', it.key, Object.assign({ 'Last Counted': today }, it.status === 'Missing' ? { Status: 'In service' } : {})); if (it.status === 'Missing') tx.put('Item Log', { 'Log Key': H.newKey('Item Log'), 'Item Key': it.key, At: now, Kind: 'Found', Text: 'Seen at the count', Who: '', Due: '', Ref: '' }); });
      F.settings.forEach(id => { const k = C.invCountKey(id); if (tx.get('Settings', k)) tx.patch('Settings', k, { Value: today }); else tx.put('Settings', { Setting: k, Value: today, Notes: 'The last count of this place (Inventory › Items › Count). The app keeps this.' }); });
    });
    if (!notSeen.length) { UI.render(); UI.toast(plural(seen.length, 'item') + ' counted at ' + c.scope.label + '. Everything there that isn’t out was seen.'); return; }
    App.tmp.invNotSeen = notSeen.map(it => it.key); INV.notSeenModal();
  },
  invNotSeenMissing(el) {
    const keys = el.dataset.key ? [el.dataset.key] : (App.tmp.invNotSeen || []); const now = App.now(); let used = [];
    const ops = []; keys.forEach(k => { C.invResolveOps(App.M, k, 'missing', { now, text: 'Not seen at the count ' + C.fmtDate(now.slice(0, 10)), logMax: (App.boot.keyMax || {})['Item Log'], used }).forEach(o => { if (o.row && o.row['Log Key']) used.push(o.row['Log Key']); ops.push(o); }); });
    App.tmp.invNotSeen = (App.tmp.invNotSeen || []).filter(k => keys.indexOf(k) < 0);
    INV.commitOps(ops, 'Count: ' + plural(keys.length, 'item') + ' missing');
    if (App.tmp.invNotSeen.length) INV.notSeenModal(); else UI.closeModal();
  },
  /* ---- labels (1470) */
  invLabels() {
    const rows = Views['v-items'].rows(true).filter(it => it.tag); if (!rows.length) { UI.toast('No item shown has a tag.', 'err'); return; }
    const prog = esc(App.M.settings['Program Name'] || 'PiRaiders'), S = App.M.settings;
    // 2.71.0 (R-74 rung 7, 1542): once the report form exists, each label has a QR code that opens it with the tag filled in
    const qr = it => { const u = C.invReportLink(S, it.tag); return u ? '<div class="q">' + INV.qrSvg(u) + '</div>' : ''; };
    const any = rows.some(it => C.invReportLink(S, it.tag));
    const html = '<!doctype html><html><head><meta charset="utf-8"><title>Inventory labels</title><style>@page{margin:0.5in}body{font-family:Arial,Helvetica,sans-serif;margin:0}.g{display:grid;grid-template-columns:repeat(3,1fr);gap:0}.l{border:1px dashed #bbb;height:1in;padding:6px 10px;box-sizing:border-box;display:flex;align-items:center;gap:8px;break-inside:avoid}.x{display:flex;flex-direction:column;justify-content:center;min-width:0}.q{flex:none;width:0.85in;height:0.85in}.q svg{width:100%;height:100%;display:block}.t{font-size:' + (any ? '18' : '22') + 'px;font-weight:700;letter-spacing:.5px}.n{font-size:11px;color:#333}.p{font-size:9px;color:#777}</style></head><body><div class="g">' +
      rows.map(it => '<div class="l">' + qr(it) + '<div class="x"><div class="t">' + esc(it.tag) + '</div><div class="n">' + esc(it.name) + (it.kit ? ' · ' + esc(it.kit) : '') + '</div><div class="p">' + prog + (it.district ? ' · ' + esc(it.district) : '') + (C.invReportLink(S, it.tag) ? '<br>Scan to report a problem' : '') + '</div></div></div>').join('') + '</div></body></html>';
    FILES.printHtml(html);
  }
});
['invField', 'invAddOpen', 'invAdd', 'invManyOpen', 'invMany', 'invStarter', 'invStarterGo', 'invFile', 'invFileRead', 'invFileApply', 'invFileLink', 'invFileTab', 'invSettle', 'invFound', 'invRetire', 'invUnretire', 'invDelete', 'invLogOpen', 'invLogSave', 'invLendOpen', 'invLend', 'invBack',
  'invRepairOpen', 'invRepair', 'invRepairClose', 'invRepairDone', 'invRepField', 'invCountStart', 'invCountGo', 'invMoveHere', 'invCountDone', 'invNotSeenMissing', 'invRow', 'invKitGo', 'invSetList', 'invBatchStart', 'invBatchApply', 'invNewPlaceSave', 'invPlaceSchool', 'invSetNum', 'invSetPre', 'invTechPick', 'invPhotoAdd', 'invPhotoFiles', 'invPhotoRemove', 'invReportGo', 'invStage', 'invTested', 'invGearOk', 'invGearAll', 'invGearProblem', 'invGearProblemSave'].forEach(a => EDIT_ACTS.add(a));

Object.assign(Act, {
  invSetList(el) { const l = String(el.value || '').split(/\s*[,\n]\s*/).map(x => C.cleanText(x).slice(0, 40)).filter(Boolean); const k = el.dataset.k, def = k === C.INV_KEYS.types ? C.INV_TYPES : C.INV_PLACES; Act._settingDflt(k, l.join('\\n'), !l.length || l.join('\n') === def.join('\n'), 'Change Inventory › ' + (k === C.INV_KEYS.types ? 'Types' : 'Places')); },
  invSetNum(el) { const k = el.dataset.k, v = String(el.value).trim(); Act._settingDflt(k, v === '' ? '' : String(Math.max(1, Math.round(+v) || 1)), v === '', 'Change ' + k); },
  invSetPre(el) { const k = el.dataset.k, v = String(el.value || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6); Act._settingDflt(k, v, !v || v === (k === C.INV_KEYS.prefix ? 'PR' : 'CR'), 'Change ' + k); }
});

Object.assign(INV, {
  /** 2.72.0 (R-74 rung 9): Under warranty, as a note ('' when not). 2.81.0: the repair-or-replace hint is gone (your Skip on 1944). */
  worthNote(it) { const t = C.invWorthText(App.M, it); return t ? '<div class="note info" data-fid="inv-worth">' + esc(t) + '</div>' : ''; },
  /** 2.72.0 (R-74 rung 10, 1545): Repairs › Patterns: which types break, how, which items keep coming back, after which events. */
  patterns() {
    const all = !!App.ui.invPatAll, P = C.invPatterns(App.M, { all }), money = n => '$' + (+n).toFixed(2).replace(/\.00$/, '');
    const scope = '<div class="seg sm" role="group" aria-label="Which years" data-fid="inv-pat-scope"><button class="' + (all ? '' : 'on') + '" data-act="invPatAll" data-v="" aria-pressed="' + !all + '">This school year</button><button class="' + (all ? 'on' : '') + '" data-act="invPatAll" data-v="1" aria-pressed="' + all + '">All years</button></div>';
    const head = '<div class="row" style="gap:8px;flex-wrap:wrap;margin-bottom:4px">' + scope + '<span class="muted" style="font-size:13px">' + (P.from ? 'Since ' + esc(C.fmtDate(P.from, { year: true })) + ': ' : 'Everything on file: ') + plural(P.totals.problems, 'problem') + ', ' + plural(P.totals.repairs, 'repair') + (P.totals.spent ? ', ' + money(P.totals.spent) + ' on repairs' : '') + '</span></div>';
    if (!P.totals.problems && !P.totals.repairs) return '<div data-fid="inv-patterns">' + head + INV.panel('Patterns', '', '<p class="muted" style="margin:0">Nothing broke ' + (all ? 'yet' : 'this school year') + '. Problems (reported, from the equipment form, the QR report form or a gear check) and repairs add up here.</p>') + '</div>';
    const types = '<div class="scroll-x"><table class="tbl" data-fid="inv-pat-types"><thead><tr><th>Type</th><th>Problems</th><th>Repairs</th><th>Spent</th><th>Most often</th></tr></thead><tbody>' + P.types.map(t => '<tr><td><b>' + esc(t.type) + '</b></td><td class="tnum">' + t.problems + '</td><td class="tnum">' + t.repairs + '</td><td class="tnum">' + (t.spent ? money(t.spent) : '') + '</td><td style="font-size:13px">' + esc(t.kinds.filter(x => x.kind !== C.INV_OTHER).slice(0, 3).map(x => x.kind + (x.n > 1 ? ' ×' + x.n : '')).join(', ')) + '</td></tr>').join('') + '</tbody></table></div>';
    const items = P.items.length ? '<div class="scroll-x"><table class="tbl" data-fid="inv-pat-items"><thead><tr><th>Item</th><th>Problems</th><th>Repairs</th><th>Spent</th><th></th></tr></thead><tbody>' + P.items.map(x => '<tr><td><button class="namebtn" data-act="invOpen" data-key="' + esc(x.it.key) + '">' + esc(INV.label(x.it)) + '</button></td><td class="tnum">' + x.problems + '</td><td class="tnum">' + x.repairs + '</td><td class="tnum">' + (x.spent ? money(x.spent) : '') + '</td><td style="font-size:13px">' + esc(C.invWorthText(App.M, x.it)) + '</td></tr>').join('') + '</tbody></table></div>' : '<p class="muted" style="margin:0">No item has had more than one problem or repair.</p>';
    const after = P.after.length ? '<div class="scroll-x"><table class="tbl" data-fid="inv-pat-after"><thead><tr><th>Event</th><th>Problems after</th><th>Events</th></tr></thead><tbody>' + P.after.map(a => '<tr><td>' + esc(a.type) + '</td><td class="tnum">' + a.problems + '</td><td class="tnum">' + a.events + '</td></tr>').join('') + '</tbody></table></div>' : '<p class="muted" style="margin:0">None tied to an event yet: gear checks and equipment form checkouts name the event.</p>';
    return '<div data-fid="inv-patterns">' + head + INV.panel('By type', 'what breaks, and how', types) + INV.panel('Items that keep coming back', 'two or more problems or repairs', items) + INV.panel('After which events', 'from gear checks and equipment form checkouts', after) + '</div>';
  },
  /** 2.72.0 (R-74 rung 8, 1543): the gear check on a crew event's page once it's over: OK or Problem… per crew item. */
  gearPanel(ev) {
    const M = App.M; if (!ev || ev.independent) return '';
    const g = C.invGearCheck(M, ev.key); if (!g.ended || !g.total) return '';
    const recent = C.addDays(g.end.slice(0, 10), 14) >= M.now.slice(0, 10); if (!recent && !g.done) return '';  // older events only when they have one
    const ro = INV.ro(), left = g.total - g.done;
    const rows = g.items.map(x => '<div class="gc-row ' + (x.state === 'ok' ? 'fine' : x.state === 'problem' ? 'bad' : '') + '" data-gc-item="' + esc(x.it.key) + '"><span><b>' + esc(INV.label(x.it)) + '</b>' + (x.state === 'problem' ? ' <span class="muted">· ' + esc(x.text) + '</span>' : x.state === 'settled' ? ' <span class="muted">· ' + esc(x.text) + ' (settled)</span>' : x.state === 'ok' ? ' <span class="muted">· OK</span>' : '') + '</span>' +
      (ro ? '' : '<span class="row" style="gap:8px"><button class="btn xs' + (x.state === 'ok' ? ' on' : '') + '" data-act="invGearOk" data-event="' + esc(ev.key) + '" data-key="' + esc(x.it.key) + '" aria-pressed="' + (x.state === 'ok') + '">OK</button><button class="btn xs' + (x.state === 'problem' ? ' on' : '') + '" data-act="invGearProblem" data-event="' + esc(ev.key) + '" data-key="' + esc(x.it.key) + '">Problem…</button></span>') + '</div>').join('');
    return '<section class="panel" data-gearcheck="' + esc(ev.key) + '"><div class="panel-h"><span class="lbl">Gear check</span><span class="muted" style="font-size:13px">' + (left ? plural(left, 'crew item') + ' to look over' : 'Done: ' + plural(g.total, 'crew item')) + '. A problem goes on Inventory › Needs you, with this event named.</span><span class="grow"></span>' +
      (ro || !left ? '' : '<button class="btn xs primary" data-act="invGearAll" data-event="' + esc(ev.key) + '" data-fid="gc-all">All the rest OK</button>') + '</div><div class="panel-b"><div class="gc-list">' + rows + '</div></div></section>';
  },
  /** One gear check answer: replaces this item's earlier answer on this event. */
  gearSet(tx, evKey, k, kind, text) {
    const old = (Store.rows('Item Log') || []).filter(r => String(r['Item Key']) === k && String(r.Ref) === 'GC:' + evKey && (r.Kind === 'Fine' || r.Kind === 'Problem')).pop();
    const at = App.now().slice(0, 16);
    if (old) tx.patch('Item Log', old['Log Key'], { Kind: kind, Text: text || '', At: at });
    else tx.put('Item Log', { 'Log Key': H.newKey('Item Log'), 'Item Key': k, At: at, Kind: kind, Text: text || '', Who: '', Due: '', Ref: 'GC:' + evKey });
  },
  /** One Item Log row (and maybe an Inventory patch), one Undo. */
  log(k, kind, text, who, due, label, patch, at) {
    const key = H.newKey('Item Log'), row = { 'Log Key': key, 'Item Key': k, At: (at || App.now()).slice(0, 16), Kind: kind, Text: text || '', Who: who || '', Due: due || '', Ref: '' };
    Store.commit(label || kind, tx => { tx.put('Item Log', row); if (patch && Store.get('Inventory', k)) tx.patch('Inventory', k, patch); });
  },
  commitOps(ops, label) {
    const keys = { 'Item Log': 'Log Key', Repairs: 'Repair Key' };
    Store.commit(label, tx => ops.forEach(o => { if (o.row) { const t = o.table, kc = keys[t]; if (kc) o.row[kc] = H.newKey(t); tx.put(t, o.row); } else tx.patch(o.table, o.key, o.patch); }));
  },
  addPlan(plan, label) {
    const now = App.now(), taken = {}; INV.V().items.forEach(it => { if (it.tag) taken[it.tag.toUpperCase()] = 1; });
    let n = 0;
    Store.commit(label, tx => plan.forEach(p => { const tag = p.tag && !taken[p.tag.toUpperCase()] ? p.tag : ''; if (tag) taken[tag.toUpperCase()] = 1; tx.put('Inventory', C.invRow({ key: H.newKey('Inventory'), name: p.name, type: p.type, use: p.use, kit: p.kit, tag, where: p.where, now })); n++; }));
    if (App.ui.mode === 'inv') { App.ui.tab = 'v-items'; App.persistUI(); } UI.render();  // 2.51.1: Set up its items… on Settings › Independent stays there
    UI.toast(plural(n, 'item') + ' added with tags. Save to Sheet keeps them; Undo takes them back.', '', 7000, { label: 'Undo' });
  },
  addModal() {
    const a = App.tmp.invAdd; if (!a) return; const M = App.M, kits = C.equipList(M, 'Equipment Kits'), o = INV.V().opt;
    INV.addKeep();
    const sug = C.invTagSuggest(M, { kit: a.kit, type: a.type || C.invTypeOf(a.name, o.types) || 'Other', use: a.use });
    if (!a.tagTouched) a.tag = sug;
    const seg = '<div class="seg" role="group" aria-label="Use">' + C.INV_USES.map(u => '<button class="' + (a.use === u ? 'on' : '') + '" data-act="invAddSet" data-k="use" value="' + esc(u) + '">' + esc(u) + '</button>').join('') + '</div>';
    UI.modal('<div class="modal-h"><div class="modal-t">Add an item</div></div><div class="modal-b stack">' +
      '<label class="field">Name<input class="inp" id="invAddName" value="' + esc(a.name) + '" placeholder="Camera 3, TriCaster, Battery…" autofocus data-change="invAddSet" data-k="name"></label>' +
      '<div class="field"><span>Use</span>' + seg + '<span class="hint">' + (a.use === 'Crew' ? 'Crew gear stays ready for crew events and is never checked out.' : a.use === 'Independent' ? 'In a kit students check out on the equipment form.' : 'Used by crews and independent filming.') + '</span></div>' +
      '<div class="grid-2">' + (a.use === 'Independent' ? '<label class="field">Kit<select class="sel" data-change="invAddSet" data-k="kit">' + opt('', 'No kit', a.kit) + kits.map(k => opt(k, k, a.kit)).join('') + '</select></label>' : '') +
      '<label class="field">Type<select class="sel" data-change="invAddSet" data-k="type">' + opt('', 'Guess from the name', a.type) + o.types.map(t => opt(t, t, a.type)).join('') + '</select></label>' +
      '<label class="field">Where it lives' + INV.placeSel(a.where || '', ' data-change="invAddSet" data-k="where" data-fid="inv-add-where"') + '</label>' +
      '<label class="field">Tag <span class="hint">on its label</span><input class="inp" id="invAddTag" style="text-transform:uppercase" value="' + esc(a.tag) + '" data-change="invAddSet" data-k="tag"></label>' +
      '<label class="field">Serial number <span class="hint">optional</span><input class="inp" id="invAddSerial" value="' + esc(a.serial || '') + '"></label><label class="field">Make and model <span class="hint">optional</span><input class="inp" id="invAddMake" value="' + esc(a.make || '') + '"></label>' +
      '<label class="field">District tag <span class="hint">optional</span><input class="inp" id="invAddDistrict" value="' + esc(a.district || '') + '"></label></div>' +
      '</div>' +
      '<div class="modal-f"><button class="btn" data-act="closeModal">Cancel</button><button class="btn primary" data-act="invAdd" data-fid="inv-add-go">Add</button></div>');
  },
  manyPrev(plan) { return plan.length ? plural(plan.length, 'item') + ': ' + plan.slice(0, 8).map(p => p.name + ' (' + p.tag + ', ' + p.type + ')').join(', ') + (plan.length > 8 ? '…' : '') : ''; },
  manyModal() {
    const t = App.tmp.invMany; if (!t) return; const M = App.M, kits = C.equipList(M, 'Equipment Kits'), o = INV.V().opt, plan = C.invManyPlan(M, t.text, t);
    UI.modal('<div class="modal-h"><div class="modal-t">Add several items</div></div><div class="modal-b stack">' +
      '<label class="field">One item per line <span class="hint">e.g. Camera 1, Camera 2, TriCaster, Replay computer, Headset 1…</span><textarea class="inp" id="invManyText" style="min-height:140px" data-change="invManyText" autofocus>' + esc(t.text) + '</textarea></label>' +
      '<div class="grid-2"><label class="field">Use<select class="sel" data-change="invManySet" data-k="use">' + C.INV_USES.map(u => opt(u, u, t.use)).join('') + '</select></label>' +
      (t.use === 'Independent' ? '<label class="field">Kit<select class="sel" data-change="invManySet" data-k="kit">' + opt('', 'No kit', t.kit) + kits.map(k => opt(k, k, t.kit)).join('') + '</select></label>' : '') +
      '<label class="field">Type<select class="sel" data-change="invManySet" data-k="type">' + opt('', 'Guess from each name', t.type) + o.types.map(x => opt(x, x, t.type)).join('') + '</select></label>' +
      '<label class="field">Where they live<select class="sel" data-change="invManySet" data-k="where">' + opt('', '—', t.where) + o.places.map(p => opt(p, p, t.where)).join('') + '</select></label></div>' +
      '<div class="muted" id="invManyPrev" style="font-size:13px">' + esc(INV.manyPrev(plan)) + '</div></div>' +
      '<div class="modal-f"><button class="btn" data-act="closeModal">Cancel</button><button class="btn primary" data-act="invMany" data-fid="inv-many-go"' + (plan.length ? '' : ' disabled') + '>Add ' + plural(plan.length, 'item') + '</button></div>');
  },
  starterModal() {
    const t = App.tmp.invStart; if (!t) return; const kits = []; t.plan.forEach(x => { if (kits.indexOf(x.kit) < 0) kits.push(x.kit); });
    const n = t.plan.filter((x, i) => t.picks[i]).length;
    const body = t.plan.length ? kits.map(k => { const rows = t.plan.map((x, i) => [x, i]).filter(([x]) => x.kit === k), all = rows.every(([, i]) => t.picks[i]);
      return '<div class="inv-st"><label class="check"><input type="checkbox" data-change="invStarterPick" data-kit="' + esc(k) + '"' + (all ? ' checked' : '') + '><b>' + esc(k) + '</b></label><div class="inv-st-l">' +
        rows.map(([x, i]) => '<label class="check"><input type="checkbox" data-change="invStarterPick" data-i="' + esc(i) + '"' + (t.picks[i] ? ' checked' : '') + '>' + esc(x.name) + ' <span class="muted">' + esc(x.tag) + '</span></label>').join('') + '</div></div>'; }).join('')
      : '<p class="muted" style="margin:0">Every kit on the equipment form already has items in Inventory.</p>';
    UI.modal('<div class="modal-h"><div class="modal-t">Set up ' + (kits.length === 1 ? esc(kits[0]) : 'kits') + ' from the checklist</div></div><div class="modal-b stack"><p class="muted" style="margin:0;font-size:13px">For each kit with nothing in Inventory yet: an item for each thing on the usual checklist (Settings › Independent › Equipment form), with a tag to write on its label. Untick what a kit doesn’t have. Each kit is set up once: after that, add or remove its items on Items. Add serial numbers later on each item.</p>' + body + '</div>' +
      '<div class="modal-f"><button class="btn" data-act="closeModal">Cancel</button><button class="btn primary" data-act="invStarterGo" data-fid="inv-starter-go"' + (n ? '' : ' disabled') + '>Add ' + plural(n, 'item') + '</button></div>', { wide: true });
  },
  /** Import items… (1480; was Add items from a file…, 2.78.0: the one import window, R-98). */
  fileModal() {
    const t = App.tmp.invf; if (!t) return;
    let body = '', foot = IMPW.foot({});
    if (t.step === 'pick') {
      body = IMPW.pick({ kind: 'Inventory', files: t.files, folder: t.folder, more: t.more, act: 'invFileRead', linkAct: 'invFileLink', busy: t.busy, error: t.error, filter: f => f.kind === 'csv' || f.kind === 'sheet' || f.kind === 'excel',
        note: 'Your gear list: a CSV, Google Sheet or Excel file with a <b>Name</b> (or Item) column, and any of Type, Use (Crew or Independent), Kit, Tag, Make and Model, Serial Number, District Tag, Where, Bought, Cost, Count, Status and Notes. A match (same tag, serial number, or name in the same kit) only fills blanks.' });
    } else if (t.step === 'busy') body = IMPW.wait('Reading ' + (t.name || 'the file') + '…');
    else if (t.step === 'tab') { body = IMPW.tabs({ name: t.name, tabs: t.tabs, act: 'invFileTab' }); foot = IMPW.foot({ back: 'invFile' }); }
    else {
      const P = t.plan, word = { new: 'New', fill: 'Fills in', same: 'Same', dup: 'Skipped' };
      body = '<p style="margin:0"><b>' + esc(t.name) + '</b>' + (t.tab ? ' › ' + esc(t.tab) : '') + ': ' + P.counts.new + ' new, ' + P.counts.fill + ' to fill in, ' + P.counts.same + ' already here or skipped.</p>' + (t.dropped ? '<p class="muted" style="margin:0;font-size:13px" data-impw-left>Left out: ' + plural(t.dropped, 'row') + ' with an email, a phone number or a student’s name.</p>' : '') + '<div class="stack" style="gap:4px;max-height:50vh;overflow:auto">' +
        P.items.map((it, i) => '<div class="ct-f-row ' + it.state + '">' + (it.state === 'new' || it.state === 'fill' ? '<label class="cbx"><input type="checkbox" data-change="invFilePick" data-i="' + esc(i) + '"' + (t.picks[i] ? ' checked' : '') + ' aria-label="' + esc(it.row.Name) + '"></label>' : '<span style="width:20px"></span>') + tag(word[it.state], it.state === 'new' ? 'A' : 'outline') +
          '<div><b>' + esc(it.row.Name) + '</b>' + (it.row['Make and Model'] ? ' <span class="muted">' + esc(it.row['Make and Model']) + '</span>' : '') + (it.row['Serial Number'] ? ' <span class="muted">S/N ' + esc(it.row['Serial Number']) + '</span>' : '') +
          '<div class="muted" style="font-size:13px">' + esc([t.gear && t.gear.photo[i] ? 'Photo ' + t.gear.photo[i] : '', it.row.Use, it.row.Type, it.why].filter(Boolean).join(' · ')) + '</div>' + (C.aiUnsure(it.row.Notes) ? '<div class="note warn" style="font-size:13px;margin-top:2px" data-gear-unsure>' + esc(it.row.Notes) + '</div>' : '') + '</div></div>').join('') + '</div>' + IMPW.land(false);
      const on = P.items.filter((x, i) => t.picks[i]), add = on.filter(x => x.state === 'new').length, upd = on.length - add;
      foot = IMPW.foot({ back: t.gear ? 'invGearBack' : 'invFile', why: 'Nothing to add: tick an item, or everything here is already in the app.', go: { act: 'invFileApply', fid: 'inv-file-apply', label: C.importGoLabel(add, upd), disabled: !(add || upd) } });      if (t.gear) body = '<p class="muted" style="margin:0;font-size:13px" data-gear-note>Read by Claude (' + esc(t.gear.model) + ', ' + t.gear.seconds + ' s). Check each one: a match (same serial number, or name in the same kit) only fills blanks; a line Claude wasn’t sure of starts unticked.' + (t.gear.where ? ' The photos are in ' + esc(t.gear.where) + ' and go on the items you add.' : '') + '</p>' + body;
      body = IMPW.counts({ add, update: upd, left: (P.counts.same || 0) + (P.counts.dup || 0) }) + body;  // 2.89.0 (2302)
    }
    UI.modal(IMPW.head(t.gear ? 'Add from photos' : 'Import items') + '<div class="modal-b stack">' + body + '</div>' + foot, { tag: 'invf', wide: true });
  },
  notSeenModal() {
    const keys = App.tmp.invNotSeen || []; if (!keys.length) { UI.closeModal(); return; }
    UI.modal('<div class="modal-h"><div class="modal-t">Not seen at the count</div></div><div class="modal-b stack"><p class="muted" style="margin:0;font-size:13px">' + plural(keys.length, 'item') + ' you didn’t tick (gear that’s out is left off). Mark one missing, or leave it.</p><div class="stack" style="gap:4px">' +
      keys.map(k => { const it = INV.item(k); return it ? '<div class="row" style="gap:8px"><span class="grow">' + esc(INV.label(it)) + ' <span class="muted">' + esc(it.kit || it.where || '') + '</span></span><button class="btn xs" data-act="invNotSeenMissing" data-key="' + esc(k) + '">Mark missing</button></div>' : ''; }).join('') + '</div></div>' +
      '<div class="modal-f"><button class="btn" data-act="closeModal">Leave them</button><button class="btn danger" data-act="invNotSeenMissing">Mark all ' + keys.length + ' missing</button></div>');
  }
});

/* 2.51.1 (his Nov 3 note): Inventory › Setup › Lists as list editors. Removing every entry goes back to the usual list. */
LED.defs.invTypes = { noun: 'type', ph: 'Add a type (Gimbal)', o: { max: 40, what: 'type' }, get: M => C.invOptions(M.settings).types,
  /** 2.70.0 (R-74): a renamed type takes its usual problems with it, in the same Undo. */
  save(l, info) {
    const S = App.M.settings, isDef = !l.length || l.join('\n') === C.INV_TYPES.join('\n');
    const pv = info && info.op === 'set' && info.from && info.to ? C.invProblemsValue(Object.assign({}, S, { [C.INV_KEYS.types]: l.join('\\n') }), info.to, null, info.from) : null;
    if (App.ui.invProbType === (info && info.from)) App.ui.invProbType = info.to;
    // Bug-check (1930): the items of a renamed type take the new name too (as a renamed place moves its items), so they keep its problems
    const moves = pv !== null ? (Store.work.Inventory || []).filter(r => C.norm(r.Type) === C.norm(info.from)).map(r => r['Item Key']) : [];
    Store.commit('Change Inventory › Types', tx => { INV.setTx(tx, C.INV_KEYS.types, l.join('\\n'), isDef); if (pv !== null) INV.setTx(tx, C.INV_KEYS.problems, pv, !pv); moves.forEach(k => tx.patch('Inventory', k, { Type: info.to, 'Updated At': App.now() })); });
    if (moves.length) UI.toast(plural(moves.length, 'item') + ' renamed to ' + info.to + ' with it.');
  } };
/* 2.70.0 (R-74 rung 3, 1538): the open type's usual problems (Inventory › Setup › Usual problems). Other is always added; it isn't on the list. */
LED.defs.invProblems = { noun: 'problem', ph: 'Add a problem (Boom arm)', o: { max: 40, what: 'problem', same: (a, b) => C.norm(a) === C.norm(b) }, get: M => C.invProblems(M.settings, INV.probType()),
  save(l) {
    const t = INV.probType(), keep = l.filter(x => C.norm(x) !== C.norm(C.INV_OTHER));
    if (keep.length < l.length) UI.toast('Other is always on the list; it isn’t added twice.');
    const v = C.invProblemsValue(App.M.settings, t, keep);
    Store.commit('Change Inventory › Usual problems: ' + t, tx => INV.setTx(tx, C.INV_KEYS.problems, v, !v));
  } };
LED.defs.invPlaces = { noun: 'place', ph: 'Add a place (Room 104)', o: { max: 40, what: 'place', noComma: true }, get: M => C.invOptions(M.settings).places,
  /** 2.54.0 (his note on 1566): which school each place is at. */
  extra(M, v, i) {
    const sch = C.invSchools(M), cur = C.invPlaceSchools(M.settings)[C.norm(v)] || '', l = cur && !sch.some(x => C.norm(x) === C.norm(cur)) ? sch.concat([cur]) : sch;
    if (!l.length) return '<span class="muted" style="font-size:13px">No schools yet</span>';
    return '<select class="sel sm" data-change="invPlaceSchool" data-place="' + esc(v) + '" data-fid="inv-place-school-' + esc(i) + '" aria-label="School for ' + esc(v) + '"' + (App.readOnly() ? ' disabled' : '') + '>' + opt('', 'Not at one school', cur) + l.map(x => opt(x, x, cur)).join('') + '</select>';
  },
  /** One Undo: the list, the schools that go with it, and (2.54.0) a renamed place's items move with it. */
  save(l, info) {
    const M = App.M, S = M.settings, isDef = !l.length || l.join('\n') === C.INV_PLACES.join('\n'), sch = C.invPlaceSchools(S);
    let moves = [];
    if (info && info.op === 'set' && info.from && info.to) { if (sch[C.norm(info.from)]) sch[C.norm(info.to)] = sch[C.norm(info.from)]; moves = C.invPlaceRenameOps(M, info.from, info.to, App.now()); }
    const obj = {}; l.forEach(p => { if (sch[C.norm(p)]) obj[p] = sch[C.norm(p)]; }); const sv = Object.keys(obj).length ? JSON.stringify(obj) : '';
    const ck = info && info.op === 'set' && info.from && info.to ? [C.invCountKey('Place ' + info.from), C.invCountKey('Place ' + info.to)] : null, cr = ck && Store.get('Settings', ck[0]);
    Store.commit('Change Inventory › Places', tx => {
      INV.setTx(tx, C.INV_KEYS.places, l.join('\\n'), isDef); INV.setTx(tx, C.INV_KEYS.placeSchools, sv, !sv); moves.forEach(o => tx.patch('Inventory', o.key, o.patch));
      if (cr && cr.Value && !tx.get('Settings', ck[1])) { tx.put('Settings', { Setting: ck[1], Value: cr.Value, Notes: '' }); tx.del('Settings', ck[0]); }  // QA: its Last counted goes with it
    });
    if (moves.length) UI.toast(plural(moves.length, 'item') + ' moved to ' + info.to + ' with it.');
  } };
