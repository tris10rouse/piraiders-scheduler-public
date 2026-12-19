/* PiRaiders Core, part 30: Inventory (R-71), Add items from a file. One piece of the Core module: tools/build.js glues src/core/NN-*.js in name order into dist/core.js and Core.gs (see src/core/README.md). */
  /* 2.81.0: Inventory Gear Check Todo (1941); no repair-or-replace hint (1944). */
  /* ------------------------------------------------------------------ 2.51.0: Inventory (R-71, decisions 1465–1485; his Nov 3 ask: both parts at once,
   * and every item marked Crew or Independent: crew gear isn't checked out, it has to be ready for crew events)
   * One row per piece of gear (Inventory tab), what you did by hand (Item Log) and repairs (Repairs). The equipment form says what
   * happened to an Independent kit's items; "out" comes from the form and from Lend, never from Status. Pure: the page, the server and
   * the weekly email read it from here. */
  var INV_USES = ['Crew', 'Independent', 'Shared'];
  var INV_STATUSES = ['In service', 'In repair', 'Missing', 'Retired'];
  var INV_TYPES = ['Camera', 'Lens', 'Battery', 'SD card', 'Charger', 'Bag', 'Tripod', 'Audio', 'Headset', 'Cable', 'Monitor', 'Computer', 'Other'];
  var INV_TYPE_CODE = { Camera: 'CAM', Lens: 'LENS', Battery: 'BAT', 'SD card': 'SD', Charger: 'CHG', Bag: 'BAG', Tripod: 'TRI', Audio: 'MIC', Headset: 'HS', Cable: 'CBL', Monitor: 'MON', Computer: 'PC', Other: 'ITEM' };
  /** 2.52.1 (his note, decision 1550): the locker question is required, so it has an answer for a game with no equipment locker. */
  var EQUIP_LOCKER = ['Yes', 'No', 'N/A (no equipment locker)'];
  var INV_PLACES = ['Control room', 'Equipment locker'];
  var INV_RESULTS = ['Fixed', 'Replaced', 'Retired', 'Couldn’t fix'];
  var INV_WORKS = ['Yes, everything works', 'Something is damaged or not working'];
  var INV_LOG_KINDS = ['Note', 'Problem', 'Fine', 'Missing', 'Found', 'Lent', 'Back', 'Retired', 'Added', 'Photo', 'Receipt'];  // 2.71.0 (R-74 rung 4): Photo; 2.80.0 (R-105, 2045): Receipt
  var INV_KEYS = { types: 'Inventory Types', places: 'Inventory Places', placeSchools: 'Inventory Place Schools', prefix: 'Inventory Tag Prefix', crewPrefix: 'Inventory Crew Tag Prefix', repairDays: 'Inventory Repair Days', crewDays: 'Inventory Crew Days', problems: 'Inventory Problems', tech: 'Inventory Repair Contact', outDays: 'Inventory Out Days', gearTodo: 'Inventory Gear Check Todo' };  // 2.81.0 (your Change on 1941): the gear check's To-do can be turned off  // 2.72.0 (R-74 rung 5): days at the shop before the To-do asks
  /** The kit pages on this year's equipment form (Settings), so the form stays per kit once it has them. */
  function invPagesKey(year) { return 'Equipment Kit Pages: ' + year; }
  /** Inventory › Setup: types and places (lists), tag prefixes, days before a repair or a crew event needs you. */
  function invOptions(S) {
    S = S || {};
    var list = function (k, d) { var v = str(S[k]).replace(/\\n/g, '\n'); var l = v ? v.split(/\s*[,\n]\s*/).map(function (x) { return cleanText(x).slice(0, 40); }).filter(Boolean) : []; return l.length ? l.filter(function (x, i) { return l.indexOf(x) === i; }) : d.slice(); };
    var days = function (k, d, max) { var v = str(S[k]).trim(); if (v === '' || !isFinite(+v)) return d; return Math.max(1, Math.min(max, Math.round(+v))); };
    var pre = function (k, d) { var v = str(S[k]).toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6); return v || d; };
    return { types: list(INV_KEYS.types, INV_TYPES), places: list(INV_KEYS.places, INV_PLACES), prefix: pre(INV_KEYS.prefix, 'PR'), crewPrefix: pre(INV_KEYS.crewPrefix, 'CR'),
      repairDays: days(INV_KEYS.repairDays, 30, 365), crewDays: days(INV_KEYS.crewDays, 7, 60), outDays: days(INV_KEYS.outDays, 21, 365),
      gearTodo: str(S[INV_KEYS.gearTodo]).toUpperCase() !== 'FALSE' };  // 2.81.0 (1941): on unless you turn it off
  }
  /** A kit's name for matching: case, spaces and dashes left out, and a Roman numeral at the end read as a number (WCII = WC 2, Mc2 = MC 2). */
  function invKitNorm(k) {
    var t = str(k).toLowerCase().replace(/[\s._-]+/g, '');
    var m = /^([a-z]{2,3}?)(i{1,3}|iv)$/.exec(t); if (m) t = m[1] + { i: 1, ii: 2, iii: 3, iv: 4 }[m[2]];
    return t;
  }
  /** The kit's short code in a tag: MC 1 = MC1. */
  function invKitCode(k) { return str(k).toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 8) || 'KIT'; }
  /** A type from a word: "SD card (in the camera)" = SD card, "Charging station" = Charger. '' when nothing fits. */
  function invTypeOf(text, types) {
    var n = norm(text), l = (types || INV_TYPES);
    var hit = l.filter(function (t) { return n === norm(t); })[0];
    if (hit) return hit;
    if (/\bsd\b|memory card|\bcard\b/.test(n) && l.indexOf('SD card') >= 0) return 'SD card';  // "SD card (in the camera)" is a card, not a camera
    if (/charg/.test(n) && l.indexOf('Charger') >= 0) return 'Charger';
    var at = -1; l.forEach(function (t) { var i = norm(t) ? n.lastIndexOf(norm(t)) : -1; if (i > at) { at = i; hit = t; } });  // bug-check: the word nearest the end names it ("Camera bag" is a bag)
    if (hit) return hit;
    if (/charg/.test(n)) return 'Charger';
    if (/\bsd\b|card/.test(n)) return 'SD card';
    if (/batter/.test(n)) return 'Battery';
    if (/\bmic|audio|lav/.test(n)) return 'Audio';
    if (/head ?set/.test(n)) return 'Headset';
    if (/camera|camcorder|cam\b/.test(n)) return 'Camera';
    if (/bag|case/.test(n)) return 'Bag';
    if (/tripod|monopod|stand/.test(n)) return 'Tripod';
    if (/cable|xlr|hdmi|sdi|cord/.test(n)) return 'Cable';
    return '';
  }
  /** Every item (Inventory tab), as the page uses it. Use: blank = Independent with a kit, else Shared. */
  function invItems(M) {
    if (M._invItems) return M._invItems;
    var kits = equipList(M, 'Equipment Kits');
    M._invItems = ((M.db && M.db.Inventory) || []).filter(function (r) { return str(r['Item Key']); }).map(function (r) {
      var kit = str(r.Kit), use = INV_USES.indexOf(str(r.Use)) >= 0 ? str(r.Use) : kit ? 'Independent' : 'Shared', st = INV_STATUSES.indexOf(str(r.Status)) >= 0 ? str(r.Status) : 'In service';
      var formKit = kit && use !== 'Crew' ? kits.filter(function (k) { return invKitNorm(k) === invKitNorm(kit); })[0] || '' : '';
      var c = str(r.Count).trim() === '' ? 1 : Math.max(1, Math.round(num(r.Count) || 1));
      return { key: str(r['Item Key']), name: str(r.Name) || str(r.Tag) || str(r['Item Key']), type: str(r.Type), use: use, kit: use === 'Crew' ? '' : kit, formKit: formKit, tag: str(r.Tag),
        make: str(r['Make and Model']), serial: str(r['Serial Number']), district: str(r['District Tag']), where: str(r.Where), bought: dayOf(r.Bought), cost: str(r.Cost),
        count: c, status: st, counted: dayOf(r['Last Counted']), warranty: dayOf(r['Warranty Until']), notes: str(r.Notes), row: r };  // 2.72.0 (R-74 rung 9): Warranty Until
    }).sort(function (a, b) { return invSort(a, b); });
    return M._invItems;
  }
  function invSort(a, b) { return (a.kit || '~').localeCompare(b.kit || '~', undefined, { numeric: true }) || (a.tag || a.name).localeCompare(b.tag || b.name, undefined, { numeric: true }); }
  /** How an item reads on the equipment form: "Battery (MC1-BAT)". Commas stay out (answers are comma-separated). */
  function invLabel(it) { var n = str(it.name).replace(/,/g, ' ').replace(/\s+/g, ' ').trim(); return it.tag && n.indexOf(it.tag) < 0 ? n + ' (' + str(it.tag).replace(/[(),]/g, '') + ')' : n; }
  /** The item a label on the form means: its tag in brackets first, then its name. */
  function invByLabel(items, label) {
    var t = /\(([^()]+)\)\s*$/.exec(str(label)), tag = t ? norm(t[1]) : '';
    return (tag && items.filter(function (it) { return it.tag && norm(it.tag) === tag; })[0]) || items.filter(function (it) { return norm(invLabel(it)) === norm(label) || norm(it.name) === norm(label); })[0] || null;
  }
  /** The items in a kit the equipment form offers (not retired). */
  function invKitItems(M, kit) {
    var k = invKitNorm(kit); return invItems(M).filter(function (it) { return it.formKit && invKitNorm(it.formKit) === k && it.status !== 'Retired'; });
  }
  /** The form's checklist for a kit: its items by tag, or the kit list from Independent › Setup when the kit has none in Inventory. */
  function invKitChoices(M, kit) { var l = invKitItems(M, kit).map(invLabel); return l.length ? l.filter(function (x, i) { return l.indexOf(x) === i; }) : equipItems(M); }
  /** Part 2 (1471): the form has a page per kit once any kit has items in Inventory, and keeps them after (Settings › Equipment Kit Pages). */
  function invItemMode(M) { return !!str(M.settings[invPagesKey(M.year)]) || equipList(M, 'Equipment Kits').some(function (k) { return invKitItems(M, k).length > 0; }); }
  /** What the kit pages look like (kits and their checklists), so the server knows when to lay them out again. */
  function invPagesSig(M) { return hashText(JSON.stringify(equipList(M, 'Equipment Kits').map(function (k) { return [k, invKitChoices(M, k)]; }))); }
  /** The titles on a kit's checkout (out) or return (back) page. Each is unique on the form; answers are read by title. */
  function invKitTitles(kit, back) {
    return back ? { page: kit + ' (return)', inv: 'Everything in ' + kit + ' you are returning', works: kit + ' on return: does everything work?', dmg: kit + ' on return: what’s damaged or not working?', what: kit + ' on return: what happened?' }
      : { page: kit + ' (checkout)', inv: 'Everything in ' + kit, works: kit + ': does everything work?', dmg: kit + ': what’s damaged or not working?', what: kit + ': what happened?' };
  }
  /** A title the kit pages use (any kit), so the server can take the old ones off before laying the pages out again. */
  function invKitTitle(t) { t = str(t); return /^.+ \((checkout|return)\)$/.test(t) || /^Everything in (?!the kit$).+$/.test(t) || /: (does everything work|what’s damaged or not working|what happened)\?$/.test(t); }
  /** 2.51.0 bug-check: the answer key of a title on any layout the form has had (a kit page, or the one checklist for every kit), so an
   * answer given on the old layout is read in full after the kit pages change (answers are read before the layout, but under these titles). */
  function equipTitleKey(t) {
    t = str(t); var g = { 'Everything in the kit': 'Inventory', 'Anything missing or damaged?': 'Notes', 'Everything you are returning': 'Return Inventory', 'Anything missing or damaged on return?': 'Return Notes' };
    if (g[t]) return g[t];
    if (/^Everything in .+ you are returning$/.test(t)) return 'Return Inventory';
    if (/^Everything in .+$/.test(t)) return 'Inventory';
    var m = /^.+?( on return)?: (does everything work|what’s damaged or not working|what happened)\?$/.exec(t); if (!m) return '';
    return (m[1] ? 'Return ' : '') + { 'does everything work': 'Works', 'what’s damaged or not working': 'Damaged', 'what happened': 'Notes' }[m[2]];
  }
  /** Questions the kit pages replace (the one checklist for every kit, 2.15.0). */
  var EQUIP_GENERIC_TITLES = ['Everything in the kit', 'Anything missing or damaged?', 'Everything you are returning', 'Anything missing or damaged on return?'];
  /** A tag that isn't taken: MC1-BAT, MC1-BAT2 in a kit; PR-BAT01 loose; CR-CAM01 crew gear (1470). taken = { TAG: 1 }. */
  function invTagSuggest(M, o, taken) {
    o = o || {}; var opt = invOptions(M.settings), code = INV_TYPE_CODE[o.type] || INV_TYPE_CODE[invTypeOf(o.type || o.name)] || 'ITEM';
    taken = taken || {}; invItems(M).forEach(function (it) { if (it.tag) taken[it.tag.toUpperCase()] = 1; });
    var t, i;
    if (o.kit && o.use !== 'Crew') { var b = invKitCode(o.kit) + '-' + code; t = b; for (i = 2; taken[t]; i++) t = b + i; }
    else { var p = (o.use === 'Crew' ? opt.crewPrefix : opt.prefix) + '-' + code; for (i = 1; ; i++) { t = p + (i < 10 ? '0' + i : i); if (!taken[t]) break; } }
    taken[t] = 1; return t;
  }
  /** A new Inventory row. */
  function invRow(o) {
    return { 'Item Key': o.key, Name: cleanText(o.name).slice(0, 80), Type: cleanText(o.type).slice(0, 40), Use: INV_USES.indexOf(o.use) >= 0 ? o.use : (o.kit ? 'Independent' : 'Shared'), Kit: o.use === 'Crew' ? '' : cleanText(o.kit).slice(0, 40),
      Tag: cleanText(o.tag).toUpperCase().slice(0, 24), 'Make and Model': cleanText(o.make).slice(0, 80), 'Serial Number': cleanText(o.serial).slice(0, 60), 'District Tag': cleanText(o.district).slice(0, 40),
      Where: cleanText(o.where).slice(0, 60), Bought: isDate(o.bought) ? o.bought : '', Cost: o.cost === '' || o.cost === undefined || o.cost === null || !isFinite(+o.cost) ? '' : Math.round(+o.cost * 100) / 100,
      Count: o.count && +o.count > 1 ? Math.round(+o.count) : '', Status: INV_STATUSES.indexOf(o.status) >= 0 ? o.status : 'In service', 'Last Counted': '', Notes: cleanText(o.notes).slice(0, 400), 'Updated At': str(o.now) };
  }
  /** Set up kits from the checklist (2.51.1, his Nov 3 question "Is this a one time button?"; decision 1515): a row per thing on
   * the usual checklist, for each kit on the form that has NOTHING in Inventory yet (retired items count as something). A kit you
   * set up, even one you unticked things in, is never offered again. o.kit = that kit only (Independent › Setup's kit table). */
  function invNewKits(M) { var all = invItems(M); return equipList(M, 'Equipment Kits').filter(function (k) { return !all.some(function (it) { return invKitNorm(it.kit) === invKitNorm(k); }); }); }
  function invStarterPlan(M, o) {
    o = o || {}; var items = equipItems(M), opt = invOptions(M.settings), taken = {}, out = [];
    invNewKits(M).filter(function (k) { return !o.kit || invKitNorm(k) === invKitNorm(o.kit); }).forEach(function (kit) {
      items.forEach(function (label) {
        var type = invTypeOf(label, opt.types) || 'Other', name = type === 'SD card' ? 'SD card ' + kit : label.replace(/\s*\(.*\)\s*$/, '');
        out.push({ kit: kit, name: name, type: type, use: 'Independent', tag: invTagSuggest(M, { kit: kit, type: type, use: 'Independent' }, taken), where: 'Equipment locker' });
      });
    });
    return out;
  }
  /** 2.51.1 (decision 1517): renaming a kit on the equipment form moves its Inventory items with it (their tags stay: labels are printed). */
  function invKitRenameOps(M, from, to) {
    if (!str(from) || !str(to)) return [];
    return invItems(M).filter(function (it) { return it.kit && invKitNorm(it.kit) === invKitNorm(from) && it.kit !== to; }).map(function (it) { return { table: 'Inventory', key: it.key, patch: { Kit: to } }; });
  }
  /** 2.51.1 (his Nov 3 note: no more comma-separated boxes): one edit to a list of words (kits, staff, the checklist, types, places).
   * ed = { op: add | set | del | up | down, i, v }; o = { max (characters), noComma, min (rows kept), what (noun for messages), same(a, b) }.
   * Returns { list, err, from, to, changed }: list unchanged when err is set or nothing changed. */
  function listEdit(list, ed, o) {
    o = o || {}; ed = ed || {};
    var l = (list || []).map(str).filter(Boolean), i = Number(ed.i), max = o.max || 60, min = o.min == null ? 0 : o.min, what = o.what || 'it';
    var same = o.same || function (a, b) { return norm(a) === norm(b); };
    var clean = function (v) { v = cleanText(v); if (o.noComma) v = v.replace(/,/g, ' '); return v.replace(/\s+/g, ' ').trim().slice(0, max); };
    var res = function (nl, err, x) { x = x || {}; return { list: err ? l : nl, err: err || '', from: x.from || '', to: x.to || '', changed: !err && nl.join('\n') !== l.join('\n') }; };
    var dup = function (v, skip) { return l.some(function (x, j) { return j !== skip && same(x, v); }); };
    if (ed.op === 'add') { var v = clean(ed.v); if (!v) return res(l); if (dup(v, -1)) return res(l, v + ' is already on the list.'); return res(l.concat([v]), '', { to: v }); }
    if (!(i >= 0 && i < l.length)) return res(l);
    if (ed.op === 'set') { var w = clean(ed.v); if (!w || w === l[i]) return res(l); if (dup(w, i)) return res(l, w + ' is already on the list.'); var n = l.slice(); n[i] = w; return res(n, '', { from: l[i], to: w }); }
    if (ed.op === 'del') { if (l.length <= min) return res(l, 'Keep at least ' + (min === 1 ? 'one ' + what : min + ' ' + what + 's') + '.'); return res(l.slice(0, i).concat(l.slice(i + 1)), '', { from: l[i] }); }
    if (ed.op === 'up' || ed.op === 'down') { var j = ed.op === 'up' ? i - 1 : i + 1; if (j < 0 || j >= l.length) return res(l); var m = l.slice(); m[i] = l[j]; m[j] = l[i]; return res(m); }
    return res(l);
  }
  /** Add several…: one item per line, with the same Use, Type, Kit and Where. Returns the rows' plans with tags. */
  function invManyPlan(M, text, o) {
    o = o || {}; var opt = invOptions(M.settings), taken = {};
    return str(text).split(/\n+/).map(function (l) { return cleanText(l).slice(0, 80); }).filter(Boolean).slice(0, 200).map(function (name) {
      var type = o.type || invTypeOf(name, opt.types) || 'Other';
      return { name: name, type: type, use: o.use || 'Crew', kit: o.use === 'Crew' ? '' : str(o.kit), where: str(o.where), tag: invTagSuggest(M, { kit: o.use === 'Crew' ? '' : o.kit, type: type, use: o.use || 'Crew' }, taken) };
    });
  }
  /** Who a log row or a lend names: a student as "Ava R.", else the text. */
  function invWho(M, w) { w = str(w); var st = M.studentByKey && M.studentByKey[w]; return st ? weeklyName(st) : w; }
  /** The equipment form's answers about one item (this school year), newest last. state: fine, bad (missing or damaged), note. */
  function invFormEvents(M, it) {
    if (!it.formKit && !(it.kit && it.use !== 'Crew')) return [];
    var k = invKitNorm(it.kit), items = invItems(M), out = [];
    var mention = function (label) { var x = invLabelItem(M, it.kit, label); return !!x && x.key === it.key; };  // bug-check: one item per label, never by a word inside another's name
    (M.equipment || []).forEach(function (r) {
      if ((r.action !== 'Checkout' && r.action !== 'Return') || invKitNorm(r.kit) !== k) return;
      var ticked = str(r.inventory).split(/\s*,\s*/).filter(Boolean), miss = r.missing.filter(mention), dmg = (r.damaged || []).filter(mention), has = ticked.some(mention);
      var who = r.student ? invWho(M, r.student) : 'Someone', what = (r.action === 'Checkout' ? 'checkout' : 'return'), games = r.action === 'Checkout' ? r.games : [];
      var base = { at: r.at, src: 'form', ref: r.key, who: who, student: r.student, action: r.action, games: games, old: r.old, fineAs: who + '’s ' + what, kit: r.kit, words: str(r.notes) };  // 2.70.0 (R-74 rung 2): the student's own words, for Start a repair
      var away = it.status === 'Missing' || it.status === 'In repair';  // bug-check: not in the kit while it's missing or being repaired: a note, never a new problem
      var unsaid = r.works === 'No' && !(r.damaged || []).some(function (l) { return !!invLabelItem(M, r.kit, l); });  // verification: a damaged word no item matches says nothing about which  // bug-check: "something is damaged" with nothing ticked: not fine (the kit's own flag in invModel)
      if (miss.length) out.push(Object.assign(base, { state: r.old || away ? 'note' : 'bad', code: 'missing', short: 'Not in the kit at ' + who + '’s ' + what, text: 'Not in the kit at ' + who + '’s ' + what + (r.notes ? ': ' + r.notes : '') }));
      else if (dmg.length) out.push(Object.assign(base, { state: r.old || away ? 'note' : 'bad', code: 'damaged', short: 'Damaged or not working at ' + who + '’s ' + what, text: 'Damaged or not working at ' + who + '’s ' + what + (r.notes ? ': ' + r.notes : '') }));
      else if (has) out.push(Object.assign(base, { state: unsaid ? 'note' : 'fine', code: '', text: (unsaid ? 'In the kit at ' + who + '’s ' + what + '; they said something in the kit is damaged or not working' + (r.notes ? ': ' + r.notes : '') : 'Fine at ' + who + '’s ' + what) }));
      else if (r.notes && (r.old || !ticked.length)) out.push(Object.assign(base, { state: 'note', code: '', text: who + '’s ' + what + ': ' + r.notes }));
    });
    return out;
  }
  /** The item a checklist label means in a kit: its tag in brackets, its exact name, or (the one checklist for every kit) the one item of that type. */
  function invLabelItem(M, kit, label) {
    var list = invItems(M).filter(function (it) { return it.use !== 'Crew' && invKitNorm(it.kit) === invKitNorm(kit); }); if (!list.length || !str(label)) return null;
    var x = invByLabel(list, label); if (x) return x;
    var ty = invTypeOf(label, INV_TYPES.concat(invOptions(M.settings).types)), same = list.filter(function (i) { return ty && i.type === ty; });
    return same.length === 1 ? same[0] : null;
  }
  /** Everything that happened to an item, oldest first: form answers, your log rows and repairs. */
  function invEvents(M, it) {
    var out = invFormEvents(M, it);
    ((M.db && M.db['Item Log']) || []).forEach(function (r) {
      if (str(r['Item Key']) !== it.key) return;
      var kind = str(r.Kind), at = str(r.At).slice(0, 16), text = str(r.Text), who = invWho(M, r.Who);
      var state = kind === 'Problem' ? 'bad' : kind === 'Fine' || kind === 'Found' ? 'fine' : kind === 'Missing' || kind === 'Retired' ? 'resolve' : 'note';
      var qr = /^QR:/.test(str(r.Ref));  // 2.71.0 (R-74 rung 7): a report from the label's QR code
      var gc = /^GC:/.test(str(r.Ref)) ? M.eventByKey[str(r.Ref).slice(3)] || { name: 'a crew event', date: '' } : null;  // 2.72.0 (R-74 rung 8): the gear check after a crew event
      var gcWhat = gc ? 'the gear check after ' + (gc.date ? fmtDate(gc.date) + ' ' : '') + gc.name : '';
      var words = { Note: 'Note', Problem: qr ? 'Reported with the label’s QR code' + (who ? ' by ' + who : '') : gc ? 'Problem found at ' + gcWhat : 'Problem reported', Fine: gc ? 'Fine at ' + gcWhat : 'Checked: it’s fine', Photo: 'Photo added', Missing: 'Marked missing', Found: 'Found', Lent: 'Lent to ' + who + (isDate(r.Due) ? ', due ' + fmtDate(r.Due) : ''), Back: 'Back from ' + (who || 'lending'), Retired: 'Retired', Added: 'Added', Receipt: 'Receipt' }[kind] || kind;
      out.push({ qr: qr, gc: gc ? gcWhat : '', file: str(r['File ID']), words: text, fineAs: kind === 'Found' ? 'found' : gc ? gcWhat : 'you checked it' + (text ? ' (' + text + ')' : ''), at: at, src: 'log', ref: str(r['Log Key']), kind: kind, state: state, code: kind === 'Problem' ? 'problem' : '', text: words + (text ? ': ' + text : ''), who: who, due: dayOf(r.Due), answers: str(r.Ref) });
    });
    ((M.db && M.db.Repairs) || []).forEach(function (r) {
      if (str(r['Item Key']) !== it.key) return;
      var k = str(r['Repair Key']), op = dayOf(r.Opened), bk = dayOf(r.Back), res = str(r.Result);
      if (op) out.push({ at: op + 'T23:57', src: 'repair', ref: k, state: 'resolve', text: 'Repair started' + (str(r.Problem) ? ': ' + str(r.Problem) : '') + (str(r['Sent To']) ? ' (sent to ' + str(r['Sent To']) + ')' : '') });
      // 2.72.0 (R-74 rung 5, 1540): the stages in between, each on its day
      if (dayOf(r.Diagnosed)) out.push({ at: dayOf(r.Diagnosed) + 'T23:57', src: 'repair', ref: k + '-diag', state: 'note', text: 'Diagnosed' + (str(r['Problem Kind']) && str(r['Problem Kind']) !== INV_OTHER ? ': ' + str(r['Problem Kind']) : '') });
      if (dayOf(r['Sent Out'])) out.push({ at: dayOf(r['Sent Out']) + 'T23:57', src: 'repair', ref: k + '-out', state: 'note', text: 'Sent out' + (str(r['Sent To']) ? ' to ' + str(r['Sent To']) : '') + (str(r.Ticket) ? ' (ticket ' + str(r.Ticket) + ')' : '') });
      if (dayOf(r.Tested) && bk) out.push({ at: dayOf(r.Tested) + 'T23:59', src: 'repair', ref: k + '-tested', state: 'note', text: 'Tested: it works' });
      if (bk) out.push({ fineAs: 'back from repair', at: bk + 'T23:58', src: 'repair', ref: k + '-back', state: res === 'Fixed' || res === 'Replaced' ? 'fine' : 'note', text: 'Back from repair' + (res ? ': ' + res : '') + (str(r.Cost) ? ' · $' + str(r.Cost) : '') });
    });
    return out.sort(function (a, b) { return a.at.localeCompare(b.at) || (a.src === 'form' ? -1 : 1); });
  }
  /** When did it break (1473): the open problem (the first bad answer or report since the last time it was settled), the last time it was fine
   * before that, and who had it in between: the students who checked out its kit, or the crew events since (crew gear, 1474). null = nothing open. */
  function invBreak(M, it, evs, ticked) {
    evs = evs || invEvents(M, it); ticked = ticked || {};
    var open = null, lastFine = null, fineBefore = null;
    evs.forEach(function (e) {
      if (e.state === 'bad') { if (!open) { open = e; fineBefore = lastFine; } if (open === e && ticked[invTodoItem({ code: e.code || 'problem', item: it.key, ref: e.ref })]) open = null; }  // bug-check: the tick settles it, and a later problem is new
      else if (e.state === 'fine' || e.state === 'resolve') { if (open) open = null; if (e.state === 'fine') lastFine = e; }
    });
    if (!open) return null;
    var from = fineBefore ? fineBefore.at : '', between = [], crew = [];
    if (it.use === 'Crew' || !it.formKit) {
      if (fineBefore) M.events.filter(function (ev) { return !ev.independent && !ev.cancelled && isDate(ev.date) && ev.date >= dayOf(fineBefore.at) && ev.date <= dayOf(open.at) && M.shifts.some(function (s) { return s.event === ev; }); })
        .forEach(function (ev) {
          var names = {}; M.shifts.filter(function (s) { return s.event === ev; }).forEach(function (s) { Object.keys(studentsOnShift(M, s)).forEach(function (k) { names[k] = 1; }); });
          crew.push({ event: ev.key, date: ev.date, name: ev.name, crew: Object.keys(names).map(function (k) { return invWho(M, k); }).filter(Boolean).sort() });
        });
    } else {
      var k = invKitNorm(it.kit);
      (M.equipment || []).filter(function (r) { return r.action === 'Checkout' && invKitNorm(r.kit) === k && (!from || r.at >= from) && r.at <= open.at && r.key !== open.ref; }).forEach(function (r) {
        between.push({ student: r.student, who: r.student ? invWho(M, r.student) : 'Someone', at: r.at, games: r.games.map(function (g) { var ev = M.eventByKey[g]; return ev ? fmtDate(ev.date) : ''; }).filter(Boolean) });
      });
    }
    var text = [open.text + ' (' + fmtDate(dayOf(open.at)) + ').', fineBefore ? 'Last fine: ' + (fineBefore.fineAs || fineBefore.text) + ', ' + fmtDate(dayOf(fineBefore.at)) + '.' : 'Nothing earlier says it was fine.'];
    if (between.length) text.push('In between: ' + between.map(function (b) { return b.who + ' had ' + it.kit + (b.games.length ? ' for ' + b.games.join(' and ') : ' (' + fmtDate(dayOf(b.at)) + ')'); }).join('; ') + '.');
    else if (fineBefore && it.formKit && fineBefore.action === 'Return' && open.src === 'form') text.push('Nobody checked ' + it.kit + ' out in between: it was in the locker after ' + fineBefore.who + '’s return.');
    if (crew.length) text.push('Crew events since it was fine: ' + crew.map(function (c) { return fmtDate(c.date) + ' ' + c.name + (c.crew.length ? ' (' + c.crew.join(', ') + ')' : ''); }).join('; ') + '.');
    else if (fineBefore && (it.use === 'Crew' || !it.formKit)) text.push('No crew events since it was fine.');
    return { open: open, lastFine: fineBefore, between: between, crew: crew, text: text.join(' '), rest: text.slice(1).join(' ') };
  }
  /** Out now: an Independent item whose kit is checked out (the form), or anything you lent and haven't had back. */
  function invOut(M, it, evs, kitsOut) {
    if (it.formKit) { var o = (kitsOut || equipKitsOut(M)).filter(function (x) { return invKitNorm(x.kit) === invKitNorm(it.formKit); })[0]; if (o) return { who: o.student ? invWho(M, o.student) : 'someone', student: o.student, due: o.due, late: o.late, kit: true }; }
    var lent = null; (evs || invEvents(M, it)).forEach(function (e) { if (e.src === 'log' && e.kind === 'Lent') lent = e; else if (e.src === 'log' && e.kind === 'Back') lent = null; });
    return lent ? { who: lent.who, due: lent.due, late: !!lent.due && lent.due < dayOf(M.now), lent: true, ref: lent.ref } : null;
  }
  /** Whether a crew item is ready for crew events (his Nov 3 note): not in repair, missing or with a problem open. */
  function invReady(it, br) { return it.status === 'In service' && !br; }
  /** The To-do item of an inventory flag. */
  function invTodoItem(f) { return 'INV-' + f.code + '-' + (f.item || f.event || 'x') + '-' + f.ref; }
  /** The whole picture (cached on M): items with their history, open problem and who has them; flags for Inventory › Overview, the To-do,
   * Home and the weekly email (1475); counts; crew readiness and the next crew event. */
  function invModel(M) {
    if (M._inv) return M._inv;
    var items = invItems(M), opt = invOptions(M.settings), today = dayOf(M.now), kitsOut = equipKitsOut(M), flags = [], allFlags = [], byKey = {};
    var todoLog = {}; ((M.db && M.db['To-do Log']) || []).forEach(function (r) { if (/^INV/.test(str(r.Item)) && str(r['School Year']) === M.year) todoLog[str(r.Item)] = 1; });  // bug-check: this year's ticks, as the page and the weekly email both see them
    var flag = function (f) { f.settled = !!todoLog[invTodoItem(f)]; allFlags.push(f); if (!f.settled) flags.push(f); };
    var repairs = ((M.db && M.db.Repairs) || []).filter(function (r) { return str(r['Repair Key']); }).map(function (r) {
      return { key: str(r['Repair Key']), item: str(r['Item Key']), opened: dayOf(r.Opened), problem: str(r.Problem), kind: str(r['Problem Kind']), ticket: str(r.Ticket), diagnosed: dayOf(r.Diagnosed), sentOut: dayOf(r['Sent Out']), tested: dayOf(r.Tested), sentTo: str(r['Sent To']), cost: str(r.Cost), back: dayOf(r.Back), result: str(r.Result), ref: str(r.Ref), notes: str(r.Notes), row: r };
    });
    items.forEach(function (it) {
      var evs = invEvents(M, it), br = it.status === 'Retired' ? null : invBreak(M, it, evs, todoLog), out = it.status === 'Retired' ? null : invOut(M, it, evs, kitsOut);
      var rep = repairs.filter(function (r) { return r.item === it.key && !r.back; })[0] || null;
      var fine = evs.filter(function (e) { return e.state === 'fine'; }).pop();
      byKey[it.key] = { item: it, events: evs, brk: br, out: out, repair: rep, lastFine: fine ? dayOf(fine.at) : '', ready: invReady(it, br) };
      if (br) {
        var code = br.open.code || 'problem';
        var sh = br.open.short || (br.open.src === 'log' ? 'problem reported' : br.open.text);
        flag({ code: code, item: it.key, ref: br.open.ref, level: 'bad', text: invLabel(it) + ': ' + br.open.text.charAt(0).toLowerCase() + br.open.text.slice(1), short: invLabel(it) + ': ' + sh.charAt(0).toLowerCase() + sh.slice(1), brk: br });  // bug-check: short = no free text (the weekly email)
      }
      if (out && out.lent && out.late) flag({ code: 'lentLate', item: it.key, ref: out.ref, level: 'warn', text: invLabel(it) + ': lent to ' + out.who + ', due back ' + fmtDate(out.due) });
      if (rep && rep.sentOut && rep.sentOut <= addDays(today, -opt.outDays)) flag({ code: 'repairOut', item: it.key, ref: rep.key + '-' + rep.sentOut.replace(/-/g, ''), level: 'warn', text: invLabel(it) + ': sent out ' + fmtDate(rep.sentOut) + (rep.sentTo ? ' to ' + rep.sentTo : '') + (rep.ticket ? ' (ticket ' + rep.ticket + ')' : '') + ', still not back' });  // 2.72.0 (R-74 rung 5, 1540)
      else if (rep && rep.opened && rep.opened <= addDays(today, -opt.repairDays)) flag({ code: 'repairLong', item: it.key, ref: rep.key, level: 'warn', text: invLabel(it) + ': in repair since ' + fmtDate(rep.opened) + (rep.sentTo ? ' (' + rep.sentTo + ')' : '') });
    });
    // Bug-check: "Something is damaged or not working" with no item ticked: the kit's own flag, until a later answer on that kit says everything works.
    var formKits = equipList(M, 'Equipment Kits');
    (M.equipment || []).forEach(function (r) {
      if (r.old || r.works !== 'No' || (r.damaged || []).some(function (l) { return !!invLabelItem(M, r.kit, l); }) || (r.action !== 'Checkout' && r.action !== 'Return')) return;
      if (!formKits.some(function (k) { return invKitNorm(k) === invKitNorm(r.kit); }) || !invKitItems(M, r.kit).length) return;
      if ((M.equipment || []).some(function (x) { return x.at >= r.at && x.key !== r.key && invKitNorm(x.kit) === invKitNorm(r.kit) && x.works === 'Yes'; })) return;
      flag({ code: 'kitDamaged', item: '', event: invKitCode(r.kit), ref: r.key, level: 'bad', kit: r.kit, text: 'Something in ' + r.kit + ' is damaged or not working (' + (r.student ? invWho(M, r.student) : 'Someone') + '’s ' + (r.action === 'Checkout' ? 'checkout' : 'return') + ', ' + fmtDate(dayOf(r.at)) + '); nobody said which' + (r.notes ? ': ' + r.notes : ''), short: 'Something in ' + r.kit + ' is damaged or not working; nobody said which' });
    });
    // 2.72.0 (R-74 rung 8, 1543): a gear check after the latest crew event that's over (the last 3 days), until one item is checked or the To-do is ticked.
    if (opt.gearTodo) invGearDue(M).forEach(function (g) { flag({ code: 'gearCheck', event: g.ev.key, ref: g.ev.key, level: 'warn', go: 'gearcheck:' + g.ev.key, text: 'Gear check after ' + fmtDate(g.ev.date) + ' ' + g.ev.name + ': ' + plural(g.items, 'crew item') + ' to look over' }); });
    // Crew gear for the next crew event (his Nov 3 note): one flag for the next crew event in the window when crew gear isn't ready.
    var crewItems = items.filter(function (it) { return it.use === 'Crew' && it.status !== 'Retired'; });
    var notReady = crewItems.filter(function (it) { return !byKey[it.key].ready; });
    var next = M.events.filter(function (ev) { return !ev.independent && !ev.cancelled && isDate(ev.date) && ev.date >= today && M.shifts.some(function (s) { return s.event === ev && !s.cancelled; }); })
      .sort(function (a, b) { return a.date.localeCompare(b.date) || str(a.startDT).localeCompare(str(b.startDT)); })[0] || null;
    if (next && notReady.length && next.date <= addDays(today, opt.crewDays))
      flag({ code: 'crewNotReady', event: next.key, ref: next.date.replace(/-/g, '') + hashText(notReady.map(function (it) { return it.key; }).join(',')).slice(0, 6), level: 'bad',
        text: 'Crew gear not ready for ' + fmtDate(next.date) + ' ' + next.name + ': ' + notReady.map(function (it) { return invLabel(it) + ' (' + (it.status !== 'In service' ? it.status.toLowerCase() : 'problem open') + ')'; }).join(', ') });
    var live = items.filter(function (it) { return it.status !== 'Retired'; }), count = function (f) { return live.filter(f).reduce(function (n, it) { return n + it.count; }, 0); };
    M._inv = { items: items, byKey: byKey, repairs: repairs, flags: flags, allFlags: allFlags, opt: opt, nextCrew: next, crewItems: crewItems, notReady: notReady, itemMode: invItemMode(M),
      counts: { all: count(function () { return true; }), service: count(function (it) { return it.status === 'In service'; }), out: count(function (it) { return !!byKey[it.key].out; }),
        repair: count(function (it) { return it.status === 'In repair'; }), missing: count(function (it) { return it.status === 'Missing'; }), retired: items.filter(function (it) { return it.status === 'Retired'; }).length,
        crew: crewItems.length, crewReady: crewItems.length - notReady.length, problems: flags.length } };
    return M._inv;
  }
  /* 2.53.0 (R-80, his Discuss on 1497: "I will have to do it by venue, and a way to make sure I'm not accidentally counting from the wrong
   * venue … would be nice"): Count one place at a time. */
  var INV_COUNTED = 'Inventory Counted: ';
  /** The Settings row that keeps a place's last count. id: "Place <name>", "Kit <name>", or "No place set" (bug-check: a place named "Kit MC 2" never shares a kit's row). */
  function invCountKey(id) { return INV_COUNTED + str(id); }
  /** Is an item at this place? scope { kind: 'place' | 'kit' | 'none' | 'all', name }. A kit item is at its kit, and at the place it lives too. */
  function invAt(it, scope) {
    if (!scope || scope.kind === 'all') return true;
    if (scope.kind === 'kit') return !!it.kit && invKitNorm(it.kit) === invKitNorm(scope.name);
    if (scope.kind === 'none') return !str(it.where) && !it.kit;
    return !!str(it.where) && norm(it.where) === norm(scope.name);
  }
  /** Where an item lives, in words: its place, else its kit, else "no place set". */
  function invHome(it) { return str(it.where) || (it.kit ? it.kit : 'no place set'); }
  /** 2.54.0 (his note on 1566): which school each place is at (Inventory › Setup › Places), Settings › Inventory Place Schools = JSON
   * { place: school }. → { norm(place): school } ('' = not at one school). A school no longer on your Schools list still reads. */
  function invPlaceSchools(S) {
    var raw = str((S || {})[INV_KEYS.placeSchools]), o = Object.create(null), j = null;
    try { j = raw ? JSON.parse(raw) : null; } catch (e) { j = null; }
    if (j && typeof j === 'object' && !Array.isArray(j)) Object.keys(j).forEach(function (p) { var v = cleanText(j[p]).slice(0, 40); if (cleanText(p) && v) o[norm(p)] = v; });
    return o;
  }
  /** The setting's value after one place's school changes (school '' = not at one school), keeping only places still on the list. → string ('' = no row needed). */
  function invPlaceSchoolValue(S, place, school, places) {
    var cur = invPlaceSchools(S), keep = (places || invOptions(S).places), out = {};
    if (cleanText(place)) cur[norm(place)] = cleanText(school).slice(0, 40);
    keep.forEach(function (p) { if (cur[norm(p)]) out[p] = cur[norm(p)]; });
    return Object.keys(out).length ? JSON.stringify(out) : '';
  }
  /** Your schools, in your Schools list's order. */
  function invSchools(M) { var seen = Object.create(null); return ((M.db && M.db.Lists) || []).map(function (l) { return str(l.Schools); }).filter(function (x) { if (!x || seen[norm(x)]) return false; seen[norm(x)] = 1; return true; }); }
  /** Places grouped by school for a dropdown or a list: your schools in order, then places at no one school. extra = more place names
   * (typed on items). → [{ school ('' = none), places: [names] }] (empty groups left out). */
  function invPlaceGroups(M, extra) {
    var opt = invOptions(M.settings), sch = invPlaceSchools(M.settings), names = [], seen = Object.create(null);
    opt.places.concat(extra || []).forEach(function (p) { p = str(p); if (!p || seen[norm(p)]) return; seen[norm(p)] = 1; names.push(p); });
    var schools = invSchools(M); names.forEach(function (p) { var s = sch[norm(p)]; if (s && !schools.some(function (x) { return norm(x) === norm(s); })) schools.push(s); });
    var groups = schools.map(function (s) { return { school: s, places: names.filter(function (p) { return norm(sch[norm(p)] || '') === norm(s); }) }; });
    groups.push({ school: '', places: names.filter(function (p) { return !sch[norm(p)]; }) });
    return groups.filter(function (g) { return g.places.length; });
  }
  /** The school an item's place is at ('' when none or no place). */
  function invSchoolOf(M, where, sch) { sch = sch || invPlaceSchools(M.settings); return str(where) ? (sch[norm(where)] || '') : ''; }
  /** 2.54.0 (his note on 1565): Batch edit on Inventory › Items: set Where it lives, Kit or Use on many items at once. set = { where?, kit?, use? }
   * (a key left out = leave as is; '' = clear). Crew gear never goes in a kit: a kit makes Crew gear Independent, Crew clears the kit (the
   * item page's rule). → [{ key, patch }] for the items that change. */
  function invBatchOps(M, keys, set, now) {
    set = set || {}; var out = [], has = function (k) { return Object.prototype.hasOwnProperty.call(set, k); };
    var rows = (M.db.Inventory || []), byKey = Object.create(null); rows.forEach(function (r) { byKey[str(r['Item Key'])] = r; });
    (keys || []).forEach(function (k) {
      var r = byKey[str(k)]; if (!r) return;
      var p = {}, use = str(r.Use) || 'Independent';
      if (has('where')) p.Where = cleanText(set.where).slice(0, 80);
      if (has('use') && INV_USES.indexOf(set.use) >= 0) { p.Use = set.use; use = set.use; if (set.use === 'Crew') p.Kit = ''; }
      if (has('kit') && !(has('use') && set.use === 'Crew')) { var kit = cleanText(set.kit).slice(0, 80); p.Kit = kit; if (kit && use === 'Crew') p.Use = 'Independent'; }
      Object.keys(p).forEach(function (c) { if (str(r[c]) === str(p[c])) delete p[c]; });
      if (!Object.keys(p).length) return;
      if (now) p['Updated At'] = str(now);
      out.push({ key: str(k), patch: p });
    });
    return out;
  }
  /** 2.54.0: renaming a place on Inventory › Setup › Places moves its items with it. → [{ key, patch }] */
  function invPlaceRenameOps(M, from, to, now) {
    if (!cleanText(from) || !cleanText(to) || norm(from) === norm(to) && str(from) === str(to)) return [];
    return (M.db.Inventory || []).filter(function (r) { return str(r.Where) && norm(r.Where) === norm(from); }).map(function (r) { var p = { Where: cleanText(to).slice(0, 80) }; if (now) p['Updated At'] = str(now); return { key: str(r['Item Key']), patch: p }; });
  }
  /** The places you can count: Inventory › Setup › Places and any place typed on an item, each kit with items, and items with no place.
   * 2.54.0 (his note on 1566): sorted by school (your Schools list's order, then places at no one school, then No place set); a kit is at
   * the school most of its items' places are at.
   * → [{ id, kind, name, label, school, n (items not retired), counted ('YYYY-MM-DD' or ''), thisYear }] (places with no items are left out) */
  function invCountPlaces(M) {
    var items = invItems(M).filter(function (it) { return it.status !== 'Retired'; }), out = [], seen = Object.create(null), sch = invPlaceSchools(M.settings);
    var yStart = str(M.year).slice(0, 4) + '-08-01';
    var add = function (kind, name, id, label, school) {
      var sc = { kind: kind, name: name }, mine = items.filter(function (it) { return invAt(it, sc); }), n = mine.length; if (!n) return;
      if (kind === 'kit') { var tally = {}; mine.forEach(function (it) { var s = invSchoolOf(M, it.where, sch); if (s) tally[s] = (tally[s] || 0) + 1; }); school = Object.keys(tally).sort(function (a, b) { return tally[b] - tally[a]; })[0] || ''; }
      var c = dayOf(str((M.settings || {})[invCountKey(id)]));
      out.push({ id: id, kind: kind, name: name, label: label, school: school || '', n: n, counted: c, thisYear: !!c && c >= yStart });
    };
    invPlaceGroups(M, items.map(function (it) { return str(it.where); })).forEach(function (g) { g.places.forEach(function (p) { if (seen['p' + norm(p)]) return; seen['p' + norm(p)] = 1; add('place', p, 'Place ' + p, p, g.school); }); });
    equipList(M, 'Equipment Kits').concat(items.map(function (it) { return it.kit; })).forEach(function (k) { if (!k || seen['k' + invKitNorm(k)]) return; seen['k' + invKitNorm(k)] = 1; add('kit', k, 'Kit ' + k, k + ' (kit)'); });
    var order = invSchools(M); out.forEach(function (p) { if (p.school && !order.some(function (x) { return norm(x) === norm(p.school); })) order.push(p.school); });
    var rank = function (p) { if (!p.school) return order.length; for (var i = 0; i < order.length; i++) if (norm(order[i]) === norm(p.school)) return i; return order.length; };
    out = out.map(function (p, i) { return { p: p, i: i }; }).sort(function (a, b) { return rank(a.p) - rank(b.p) || (a.p.kind === 'kit') - (b.p.kind === 'kit') || a.i - b.i; }).map(function (x) { return x.p; });
    add('none', '', 'No place set', 'No place set');
    return out;
  }
  /** A tag typed or scanned during a count. → { item, here } (here = it lives at the place being counted), or null for an unknown tag. */
  function invCountTag(M, scope, tag) {
    var t = cleanText(tag).toUpperCase(); if (!t) return null;
    var it = invItems(M).filter(function (x) { return x.tag && x.tag.toUpperCase() === t; })[0]; if (!it) return null;
    return { item: it, here: invAt(it, scope), home: invHome(it) };
  }
  /** "It lives at …: Moved here": the patch that moves an item to the place being counted (a place sets Where; a kit sets Kit, never on crew gear). */
  function invMovePatch(it, scope, now) {
    if (!scope || scope.kind === 'all') return null;
    if (scope.kind === 'kit') return it.use === 'Crew' ? null : { Kit: scope.name, 'Updated At': str(now) };
    if (scope.kind === 'none') return { Where: '', Kit: '', 'Updated At': str(now) };
    return { Where: scope.name, 'Updated At': str(now) };
  }
  /** The rows a count writes when you press Finish: Last Counted on each item seen (a Missing one is found), and the place's own Last counted.
   * → { seen: [items], notSeen: [items] (in this place, not ticked, not out, missing or retired), settings: [ids] } */
  function invCountFinish(M, scope, ticked) {
    var V = invModel(M), items = V.items.filter(function (it) { return invAt(it, scope); });
    var seen = items.filter(function (it) { return ticked[it.key]; });
    var notSeen = items.filter(function (it) { return !ticked[it.key] && it.status !== 'Retired' && it.status !== 'Missing' && it.status !== 'In repair' && !(V.byKey[it.key].out); });  // bug-check: gear away for repair isn't "not seen"
    var ids = scope && scope.kind !== 'all' ? [scope.kind === 'kit' ? 'Kit ' + scope.name : scope.kind === 'none' ? 'No place set' : 'Place ' + scope.name] : invCountPlaces(M).map(function (p) { return p.id; });
    return { seen: seen, notSeen: notSeen, settings: ids };
  }
  /** The rows a flag's buttons write (1475): fine = It's fine, missing = Mark missing, repair = Start a repair. One Store.commit on the page. */
  function invResolveOps(M, itemKey, how, o) {
    o = o || {}; var it = invItems(M).filter(function (x) { return x.key === itemKey; })[0]; if (!it) return [];
    var now = str(o.now || M.now).slice(0, 16), br = invModel(M).byKey[itemKey].brk, ref = br ? br.open.ref : '', ops = [];
    var logKey = function () { return nextKey('Item Log', ((M.db && M.db['Item Log']) || []).concat(o.logMax ? [{ 'Log Key': o.logMax }] : []), o.used || []); };
    if (how === 'fine') ops.push({ table: 'Item Log', row: { 'Log Key': logKey(), 'Item Key': it.key, At: now, Kind: 'Fine', Text: str(o.text), Who: '', Due: '', Ref: ref } });
    if (how === 'missing') { ops.push({ table: 'Item Log', row: { 'Log Key': logKey(), 'Item Key': it.key, At: now, Kind: 'Missing', Text: str(o.text), Who: '', Due: '', Ref: ref } }); ops.push({ table: 'Inventory', key: it.key, patch: { Status: 'Missing', 'Updated At': now } }); }
    if (how === 'repair') {
      var rk = nextKey('Repairs', ((M.db && M.db.Repairs) || []).concat(o.repairMax ? [{ 'Repair Key': o.repairMax }] : []));
      ops.push({ table: 'Repairs', row: { 'Repair Key': rk, 'Item Key': it.key, Opened: dayOf(now), Problem: cleanText(o.text || (br ? br.open.text : '')).slice(0, 400), 'Problem Kind': cleanText(o.kind).slice(0, 40), 'Sent To': cleanText(o.sentTo).slice(0, 80), Ticket: cleanText(o.ticket).slice(0, 40), Cost: '', Back: '', Result: '', Ref: ref, Notes: '' } });  // 2.70.0 (R-74): the problem from the list and the tech's ticket
      // 2.83.1 (Fix now #14, IH-10): the stage you pick in Start a repair (Found, Diagnosed or Sent out): that day is today.
      if (o.stage) Object.assign(ops[ops.length - 1].row, invStagePatch({}, o.stage, dayOf(now)));
      ops.push({ table: 'Inventory', key: it.key, patch: { Status: 'In repair', 'Updated At': now } });
    }
    return ops;
  }
  /* ---- 2.70.0 (R-74 Repair details, rungs 2, 3 and 6; his Keep on 1536–1539): a repair starts filled in from the report that found it,
   * its problem comes from a short list per Type (plus Other), and the tech gets a ready-made Outlook email with a Ticket # box beside it. */
  /** The usual problems per Type (Inventory › Setup › Usual problems). A type of yours that isn't here starts with none (Other only). */
  var INV_PROBLEMS = { Camera: ['Won’t power on', 'Lens', 'Card door', 'Sensor spots', 'Screen'], Lens: ['Won’t focus', 'Scratched glass', 'Mount'],
    Battery: ['Won’t charge', 'Won’t hold a charge', 'Cracked case'], 'SD card': ['Won’t read', 'Errors', 'Lock tab'], Charger: ['Won’t charge', 'Cable', 'Lights'],
    Bag: ['Zipper', 'Strap', 'Tear'], Tripod: ['Leg lock', 'Head', 'Plate'], Audio: ['No sound', 'Crackles', 'Cable', 'Clip'], Headset: ['Earcup', 'Cable', 'Mic', 'Headband'],
    Cable: ['Connector', 'Cut or kinked', 'No signal'], Monitor: ['No picture', 'Screen', 'Power'], Computer: ['Won’t start', 'Screen', 'Keyboard', 'Slow'], Other: [] };
  var INV_OTHER = 'Other';
  /** Settings › Inventory Problems = JSON { type: [problems] } for the types you changed. → { norm(type): [problems] }. */
  function invProblemsSet(S) {
    var raw = str((S || {})[INV_KEYS.problems]), j = null, o = Object.create(null);
    try { j = raw ? JSON.parse(raw) : null; } catch (e) { j = null; }
    if (j && typeof j === 'object' && !Array.isArray(j)) Object.keys(j).forEach(function (t) {
      if (!cleanText(t) || !Array.isArray(j[t])) return;
      var seen = Object.create(null);
      o[norm(t)] = j[t].map(function (x) { return cleanText(x).replace(/\s+/g, ' ').slice(0, 40); }).filter(function (x) { if (!x || norm(x) === norm(INV_OTHER) || seen[norm(x)]) return false; seen[norm(x)] = 1; return true; });
    });
    return o;
  }
  /** A type's usual problems as you set them (without Other). An empty list of yours goes back to the usual one. */
  function invProblems(S, type) {
    var mine = invProblemsSet(S)[norm(type)];
    if (mine && mine.length) return mine.slice();
    var d = Object.keys(INV_PROBLEMS).filter(function (t) { return norm(t) === norm(type); })[0];
    return d ? INV_PROBLEMS[d].slice() : [];
  }
  /** What Start a repair offers for an item of this type: its usual problems, then Other. */
  function invProblemChoices(S, type) { return invProblems(S, type).concat([INV_OTHER]); }
  /** The setting's value after a type's list changes (list [] or the usual one = back to the usual). from/to: a renamed type takes its list with it. → '' = no row needed. */
  function invProblemsValue(S, type, list, from) {
    var cur = invProblemsSet(S), out = {}, types = invOptions(S).types;
    if (from) { cur[norm(type)] = cur[norm(from)] || invProblems({}, from); delete cur[norm(from)]; }  // bug-check (1930): a renamed type keeps the list it had, the usual one too
    if (list) cur[norm(type)] = list.map(function (x) { return cleanText(x).slice(0, 40); }).filter(Boolean);
    types.concat(type ? [type] : []).forEach(function (t) {
      var l = cur[norm(t)], d = Object.keys(INV_PROBLEMS).filter(function (x) { return norm(x) === norm(t); })[0];
      if (l && l.length && l.join('\n') !== (d ? INV_PROBLEMS[d] : []).join('\n')) out[t] = l;
    });
    return Object.keys(out).length ? JSON.stringify(out) : '';
  }
  /** The kit checkout before an answer: the games a return was for. */
  function invCheckoutBefore(M, kit, at) {
    var k = invKitNorm(kit);
    return (M.equipment || []).filter(function (r) { return r.action === 'Checkout' && invKitNorm(r.kit) === k && r.at <= at; }).sort(function (a, b) { return a.at.localeCompare(b.at); }).pop() || null;
  }
  /** Rung 2 (1537): what Start a repair opens with, from the report that found the problem: the student's words, whose return or checkout,
   * the day, and the game. kind = a problem from the type's list when the words name one (Earcup in "left earcup crackles"). → { problem, kind, ref } */
  function invRepairDraft(M, itemKey) {
    var V = invModel(M), x = V.byKey[itemKey]; if (!x || !x.brk) return { problem: '', kind: '', ref: '' };
    var o = x.brk.open, it = x.item, parts = [], words = cleanText(o.words).replace(/\s+/g, ' ');
    if (o.src === 'form') {
      parts.push(words ? '“' + words + '”' : o.code === 'missing' ? 'Not in the kit' : 'Damaged or not working');
      parts.push(o.who + '’s ' + (o.action === 'Checkout' ? 'checkout' : 'return') + ', ' + fmtDate(dayOf(o.at)));
      var co = o.action === 'Checkout' ? { games: o.games } : invCheckoutBefore(M, o.kit || it.kit, o.at);
      var games = ((co && co.games) || []).map(function (g) { var ev = M.eventByKey[g]; return ev ? fmtDate(ev.date) + ' ' + ev.name : ''; }).filter(Boolean);
      if (games.length) parts.push('the ' + games.join(' and ') + (games.length > 1 ? ' games' : ' game'));
    } else {
      parts.push(words ? '“' + words + '”' : 'Problem reported');
      parts.push(o.gc ? 'found at ' + o.gc : o.qr ? (o.who ? o.who + '’s QR report, ' : 'QR report, ') + fmtDate(dayOf(o.at)) : 'reported ' + fmtDate(dayOf(o.at)));  // 2.71.0: who scanned the label; 2.72.0: the gear check
      var crew = x.brk.crew || [];
      if (crew.length && !o.gc) parts.push('after ' + crew.slice(-1).map(function (c) { return fmtDate(c.date) + ' ' + c.name; })[0]);
    }
    // Bug-check (1930): a whole problem named in the words wins (the longest first: "won't hold a charge" is Won't hold a charge,
    // not Won't charge); only then one of its words ("left earcup crackles" = Earcup).
    var n = norm(words).replace(/[’']/g, "'"), kind = '', list = invProblems(M.settings, it.type);
    var phrase = function (p) { return norm(p).replace(/[’']/g, "'"); };
    if (n) {
      kind = list.slice().sort(function (a, b) { return phrase(b).length - phrase(a).length; }).filter(function (p) { return n.indexOf(phrase(p)) >= 0; })[0] || '';
      if (!kind) kind = list.filter(function (p) {
        var first = phrase(p).split(' ').filter(function (y) { return y.length >= 4 && y !== "won't"; })[0];
        return !!first && new RegExp('(^|[^a-z])' + first.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '([^a-z]|$)').test(n);
      })[0] || '';
    }
    return { problem: parts.join(' · ').slice(0, 400), kind: kind, ref: o.ref };
  }
  /** Rung 6 (1539): who fixes it. The contact whose name is in Sent to, else the one you picked in Inventory › Setup › Repairs. Never a student. */
  function invTech(M, sentTo) {
    var cs = (M.contacts || []).filter(function (c) { return !c.sponsor && c.name; });
    var byName = sentTo ? cs.filter(function (c) { return norm(c.name) === norm(sentTo); })[0] : null;
    if (byName) return byName;
    // Bug-check (1930): the setting names the tech by email (or by name when there's none), so a settings file brought into another
    // workbook finds the same person whatever their Contact Key is there, or nobody; a key (the first 2.70.0 build) still reads.
    var k = str((M.settings || {})[INV_KEYS.tech]); if (!k) return null;
    return cs.filter(function (c) { return c.email && norm(c.email) === norm(k); })[0] || cs.filter(function (c) { return c.key === k; })[0] || cs.filter(function (c) { return norm(c.name) === norm(k); })[0] || null;
  }
  /** What Inventory › Setup › Repairs › Who fixes things saves for a contact: their email, else their name. */
  function invTechValue(c) { return !c ? '' : /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(str(c.email)) ? str(c.email).toLowerCase() : str(c.name); }
  /** Students' names out of a text that goes to staff (the tech's email): "Carson Brooks", "Carson B." and a first name on its own become "a student".
   * Email addresses and phone numbers go too. */
  function invNoStudents(M, text) {
    // Bug-check (privacy, 1930): every word of every student's names (Scheduling Name, First Name, Last Name and each part of a
    // hyphenated one) is taken out on its own, in any case, with or without accents and either apostrophe; then a run of taken-out
    // words and initials ("Dee Smith-Jones", "Deirdre S.", "Grace O'Neil") becomes one "a student". Over-catching a word is the safe side.
    var t = str(text).normalize ? str(text).normalize('NFC') : str(text), words = Object.create(null), HOLD = '\u0001';
    // emails, phones and long numbers first, so a name inside an address never leaves part of it behind
    t = t.replace(/[^\s@]+@[^\s@]+\.[^\s@]+/g, '(email left out)').replace(/[^\s]+\s*\[at\]\s*[^\s]+/gi, '(email left out)')
      .replace(/\(?\b\d{3}\)?[-. ]?\d{3}[-. ]?\d{4}\b/g, '(phone left out)').replace(/\b\d{3}[-. ]\d{4}\b/g, '(phone left out)').replace(/\b\d{5,}\b/g, '(number left out)');  // verification: 972-5550142 and 555-0142 too
    var esc = function (x) { return x.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); };
    var ACC = { a: 'aàáâãäå', e: 'eèéêë', i: 'iìíîï', o: 'oòóôõöø', u: 'uùúûü', n: 'nñ', c: 'cç', y: 'yýÿ' };
    var rx = function (w) {
      w = w.normalize ? w.normalize('NFD').replace(/[̀-ͯ]/g, '') : w;
      return Array.from(w).map(function (ch) {
        var lo = ch.toLowerCase();
        if (/['’‘`´]/.test(ch)) return "['’‘`´]?";
        if (ACC[lo]) return '[' + ACC[lo] + ACC[lo].toUpperCase() + ']';
        return esc(ch);
      }).join('');
    };
    (M.students || []).forEach(function (s) {
      [s.name, s.firstName, s.last].forEach(function (n) {
        var whole = str(n).replace(/[.,()]/g, ' ').split(/\s+/);
        whole.concat(whole.join(' ').split(/[-\s]+/)).forEach(function (w) { w = w.trim(); if (w.length >= 2 && !/^[A-Za-z]\.?$/.test(w)) words[w.toLowerCase()] = w; });
      });
    });
    Object.keys(words).sort(function (a, b) { return b.length - a.length; }).forEach(function (k) {
      var w = words[k], ci = w.length >= 3 ? 'gi' : 'g';  // two letters (Jo, Ty): only as written; one with an accented letter (Al) matches any case: the safe side
      t = t.replace(new RegExp('(?<![\\p{L}\\p{N}])' + rx(w) + '(?![\\p{L}\\p{N}])', ci + 'u'), HOLD);
    });
    t = t.replace(new RegExp(HOLD + '(?:[\\s-]*(?:' + HOLD + '|\\p{Lu}\\.(?![\\p{L}])))*', 'gu'), 'a student');
    return t;
  }
  /** Rung 6 (1539): the Email the tech email for an open repair: tag, make and model, serial, district tag, the problem and the ticket.
   * → { to, subject, body, tech } ('' to when nobody has an address: you pick in Outlook). */
  function invTechMail(M, repairKey) {
    var V = invModel(M), r = V.repairs.filter(function (x) { return x.key === repairKey; })[0]; if (!r) return null;
    var x = V.byKey[r.item], it = x ? x.item : { name: r.item, tag: '', make: '', serial: '', district: '' };
    var c = invTech(M, r.sentTo), EM = /^[^\s@]+@[^\s@]+\.[^\s@]+$/, prog = str((M.settings || {})['Program Name']) || 'PiRaiders';
    var to = c && EM.test(str(c.email)) ? str(c.email) : '', first = c ? str(c.name).split(/\s+/)[0] : '';
    var prob = invNoStudents(M, [r.kind && r.kind !== INV_OTHER ? r.kind : '', r.problem].filter(Boolean).join(': '));
    var line = function (label, v) { return str(v) ? label + ': ' + str(v) : ''; };
    var body = ['Hi' + (first ? ' ' + first : '') + ',', '', 'Could you take a look at this piece of ' + prog + ' gear?', '',
      line('Item', it.name), line('Tag', it.tag), line('Make and model', it.make), line('Serial number', it.serial), line('District tag', it.district), line('Problem', prob || 'not noted yet'), line('Ticket #', r.ticket)]
      .filter(function (l, i) { return i < 4 || l; }).join('\n') + '\n\nThank you!';
    return { to: to, subject: 'Repair: ' + it.name + (it.tag && it.name.indexOf(it.tag) < 0 ? ' (' + it.tag + ')' : '') + (r.ticket ? ' · Ticket ' + r.ticket : ''), body: body, tech: c };
  }
  /* ---- 2.71.0 (R-74 rungs 4 and 7, your Keep on 1541 and 1542): photos on an item or a repair, in Drive under PiRaiders › Inventory ›
   * the item's tag (only you can open them), and a QR code on each label that opens a short Google Form already set to that item. */
  var INV_PHOTO_MIMES = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/heic': 'heic', 'image/heif': 'heif', 'image/webp': 'webp', 'image/gif': 'gif', 'application/pdf': 'pdf' };
  var INV_PHOTO_MAX = 10 * 1024 * 1024;
  var INV_FOLDER = 'Inventory';
  /** A photo's file name in Drive: "CR-HS02 2026-10-09 1015.jpg" (the tag, else the name; no characters Drive or Windows trip on). */
  function invPhotoFileName(it, at, ext, n) {
    var who = (str(it && it.tag) || str(it && it.name) || 'Item').replace(/[\\/:*?"<>|#%]+/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 40) || 'Item';
    var t = str(at).replace('T', ' ').slice(0, 16).replace(/:/g, '');
    return who + (t ? ' ' + t : '') + (n > 1 ? ' (' + n + ')' : '') + '.' + (str(ext).replace(/[^a-z0-9]/gi, '').toLowerCase() || 'jpg');
  }
  /** The folder a tag's photos go in, under PiRaiders › Inventory. */
  function invPhotoFolderName(it) { return (str(it && it.tag) || str(it && it.name) || 'Item').replace(/[\\/:*?"<>|#%]+/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 40) || 'Item'; }
  /** An item's photos (Item Log › Kind Photo), newest first: { key, at, name, file, repair }. repair = the repair it was added on. */
  function invPhotos(M, itemKey) {
    return ((M.db && M.db['Item Log']) || []).filter(function (r) { return str(r['Item Key']) === itemKey && str(r.Kind) === 'Photo' && str(r['File ID']); })
      .map(function (r) { return { key: str(r['Log Key']), at: str(r.At).slice(0, 16), name: str(r.Text) || 'Photo', file: str(r['File ID']), repair: str(r.Ref) }; })
      .sort(function (a, b) { return b.at.localeCompare(a.at) || b.key.localeCompare(a.key); });
  }
  /** The report form's Settings rows (one form for good: a label's QR code keeps working every year). */
  var INV_REPORT = { id: 'Gear Report Form ID', url: 'Gear Report Form URL', entry: 'Gear Report Entry', read: 'Gear Report Read', unmatched: 'Gear Report Unmatched' };
  /** The form's two questions, read back by these titles: never reword them (a form made before keeps them). */
  var INV_REPORT_Q = { tag: 'Tag on the label', what: 'What’s wrong?' };
  /** The link a label's QR code opens: the form with the Tag question filled in. '' until the form is made. */
  function invReportLink(S, tag) {
    S = S || {}; var url = str(S[INV_REPORT.url]).trim(), entry = str(S[INV_REPORT.entry]).trim(), t = str(tag).trim();
    if (!/^https:\/\/docs\.google\.com\/forms\//.test(url) || !/^entry\.\d+$/.test(entry) || !t) return '';
    return url.replace(/[?#].*$/, '') + '?usp=pp_url&' + entry + '=' + encodeURIComponent(t);
  }
  /** A tag as typed on a phone: case, spaces and dashes left out (cr cam 03 = CR-CAM03). */
  function invTagNorm(t) { return str(t).toUpperCase().replace(/[^A-Z0-9]/g, ''); }
  /** New QR reports → Item Log rows (Kind Problem, Ref "QR:<answer id>"), each answer once. answers: [{ id, at, email, tag, what }].
   * Who = the student key when the email is a student's on file, else blank: an email is never kept. A tag no item has is counted
   * (tag and day only, never the words) in unmatched. → { rows, unmatched } */
  function invReportRows(M, answers, o) {
    o = o || {}; var log = ((M.db && M.db['Item Log']) || []), seen = {}, rows = [], unmatched = [];
    log.forEach(function (r) { if (/^QR:/.test(str(r.Ref))) seen[str(r.Ref)] = 1; });
    invReportUnmatched(M.settings, []).forEach(function (x) { if (x.id) seen['QR:' + x.id] = 1; });  // bug-check (1937): an unmatched answer is counted once, though every read looks back 15 minutes
    var byTag = {}; invItems(M).forEach(function (it) { if (it.tag) byTag[invTagNorm(it.tag)] = it; });
    var byEmail = {}; (M.students || []).forEach(function (st) { if (st.email) byEmail[st.email.toLowerCase()] = st; });
    (answers || []).forEach(function (a) {
      var ref = 'QR:' + str(a.id); if (!str(a.id) || seen[ref]) return; seen[ref] = 1;
      var it = byTag[invTagNorm(a.tag)], at = str(a.at).slice(0, 16);
      if (!it) { unmatched.push({ tag: invTagShape(a.tag), at: at.slice(0, 10), id: str(a.id).replace(/[^A-Za-z0-9_-]/g, '').slice(0, 80) }); return; }
      var st = byEmail[str(a.email).toLowerCase().trim()] || null;
      var key = nextKey('Item Log', log.concat(rows).concat(o.logMax ? [{ 'Log Key': o.logMax }] : []));
      rows.push({ 'Log Key': key, 'Item Key': it.key, At: at, Kind: 'Problem', Text: cleanText(a.what).replace(/\s+/g, ' ').slice(0, 400) || 'No words given', Who: st ? st.key : '', Due: '', Ref: ref, 'File ID': '' });
    });
    return { rows: rows, unmatched: unmatched };
  }
  /** Bug-check (privacy, 1937): what an unmatched report keeps of its Tag answer: only something shaped like a tag (a letter first, letters and digits in
   * up to three dashed parts, 1–4 digits in all, no run of 6 letters), else "(not a tag)", so a name, phone or ID typed there is never kept. */
  function invTagShape(t) {
    var u = str(t).toUpperCase().replace(/[^A-Z0-9-]+/g, '');
    if (!u) return '(blank)';
    // verification: it starts with a letter, has 1–4 digits in all and no run of 6 letters, so 972-555-1234, 123-45-6789 and Program lead2 aren't tags
    return u.length <= 16 && /^[A-Z][A-Z0-9]{0,7}(-[A-Z0-9]{1,8}){0,2}$/.test(u) && /\d/.test(u) && (u.match(/\d/g) || []).length <= 4 && !/[A-Z]{6,}/.test(u) ? u : '(not a tag)';
  }
  /** Settings › Gear Report Unmatched after a read: the newest 200 tags no item has, as [{ tag, at, id }] (Inventory shows the newest 20).
   * B-03 (backlog): 200, not 20, so more than 20 unmatched reports inside one 15-minute look-back are never listed twice. */
  function invReportUnmatched(S, add) {
    var cur = []; try { cur = JSON.parse(str((S || {})[INV_REPORT.unmatched]) || '[]'); } catch (e) { cur = []; }
    if (!Array.isArray(cur)) cur = [];
    var ids = {}; return cur.concat(add || []).filter(function (x) { if (!x || !x.tag) return false; if (x.id) { if (ids[x.id]) return false; ids[x.id] = 1; } return true; }).slice(-200);
  }
  /* ---- 2.72.0 (R-74 rungs 5, 8, 9 and 10, your Keep on 1540 and 1543–1545): repair stages with dates, a gear check after crew events,
   * repair or replace, and patterns. */
  var INV_STAGES = ['Found', 'Diagnosed', 'Sent out', 'Back', 'Tested OK'];
  /** Where a repair is: the last stage with a date (Found = the day it was opened). */
  function invStage(r) { return r.back ? (r.tested ? 'Tested OK' : 'Back') : r.sentOut ? 'Sent out' : r.diagnosed ? 'Diagnosed' : 'Found'; }
  /** The day a repair reached its stage. */
  function invStageDay(r) { var st = invStage(r); return st === 'Tested OK' ? r.tested : st === 'Back' ? r.back : st === 'Sent out' ? r.sentOut : st === 'Diagnosed' ? r.diagnosed : r.opened; }
  /** Moving an open repair to Found, Diagnosed or Sent out: that stage's day is today (if it has none), the later ones are cleared. → patch */
  function invStagePatch(r, stage, today) {
    var p = {}, i = ['Found', 'Diagnosed', 'Sent out'].indexOf(stage); if (i < 0) return p;
    if (i >= 1 && !r.diagnosed) p.Diagnosed = today;
    if (i >= 2 && !r.sentOut) p['Sent Out'] = today;
    if (i < 2 && r.sentOut) p['Sent Out'] = '';
    if (i < 1 && r.diagnosed) p.Diagnosed = '';
    return p;
  }
  var INV_GEAR_DAYS = 3;  // 2.72.0 (1940): only the latest crew event that ended in the last 3 days asks
  /** Crew gear for a gear check: crew items not retired, in your order. */
  function invGearItems(M) { return invItems(M).filter(function (it) { return it.use === 'Crew' && it.status !== 'Retired'; }); }
  /** When a crew event is over: the latest end of its crew shifts ('' when it has none). */
  function invEventEnd(M, ev) {
    var ends = (M.shifts || []).filter(function (s) { return s.event === ev && !s.cancelled && s.end; }).map(function (s) { return str(s.end).slice(0, 16); }).sort();
    return ends.length ? ends[ends.length - 1] : '';
  }
  /** The gear check on one crew event: each crew item In service (or already answered) with ok / problem / '' (from Item Log rows with Ref GC:<event>). */
  function invGearCheck(M, evKey) {
    var ev = M.eventByKey[evKey] || null, rows = {}, now = str(M.now).slice(0, 16);
    ((M.db && M.db['Item Log']) || []).forEach(function (r) { if (str(r.Ref) === 'GC:' + evKey && (str(r.Kind) === 'Fine' || str(r.Kind) === 'Problem')) rows[str(r['Item Key'])] = r; });
    // In service only (an item at the shop or missing wasn't at the event), unless it already has an answer on this event
    // 2.72.0 bug-check: a gear check problem that is no longer open on Needs you (It's fine, Found, a repair started) shows settled, as Needs you does
    var V = invModel(M);
    var items = invGearItems(M).filter(function (it) { return it.status === 'In service' || rows[it.key]; }).map(function (it) {
      var r = rows[it.key], x = V.byKey[it.key] || {}, st = r ? (str(r.Kind) === 'Fine' ? 'ok' : x.brk ? 'problem' : 'settled') : '';
      return { it: it, state: st, text: r ? str(r.Text) : '', log: r ? str(r['Log Key']) : '' }; });
    var end = ev ? invEventEnd(M, ev) : '';
    return { ev: ev, end: end, ended: !!end && end <= now, items: items, done: items.filter(function (x) { return x.state; }).length, total: items.length };
  }
  /** The latest crew event over in the last 3 days with no gear check yet (needs crew gear in Inventory): [] or one. */
  function invGearDue(M) {
    var gear = invGearItems(M).filter(function (it) { return it.status === 'In service'; }); if (!gear.length) return [];
    var now = str(M.now).slice(0, 16), from = addDays(dayOf(now), -INV_GEAR_DAYS), checked = {};
    ((M.db && M.db['Item Log']) || []).forEach(function (r) { if (/^GC:/.test(str(r.Ref))) checked[str(r.Ref).slice(3)] = 1; });
    return (M.events || []).filter(function (ev) { return !ev.independent && !ev.cancelled && isDate(ev.date) && ev.date >= from && !checked[ev.key]; })
      .map(function (ev) { return { ev: ev, end: invEventEnd(M, ev), items: gear.length }; })
      .filter(function (g) { return g.end && g.end <= now; }).sort(function (a, b) { return b.end.localeCompare(a.end); }).slice(0, 1);
  }
  /** Backlog B-10 part 2 (IV-1): the gear check of the latest crew event that is over (any day, not only the last 3), for Inventory's
   *  At a glance › Crew gear. null when there is no crew gear in service or no crew event has ended yet. */
  function invGearLast(M) {
    if (!invGearItems(M).some(function (it) { return it.status === 'In service'; })) return null;
    var now = str(M.now).slice(0, 16), best = null;
    (M.events || []).forEach(function (ev) {
      if (ev.independent || ev.cancelled || !isDate(ev.date) || ev.date > dayOf(now)) return;
      var end = invEventEnd(M, ev); if (!end || end > now) return;
      if (!best || end > best.end) best = { ev: ev, end: end };
    });
    return best ? invGearCheck(M, best.ev.key) : null;
  }
  /** Repair or replace (rung 9): what its repairs have cost against what it cost, and its warranty. half = repairs reached half its cost. */
  function invWorth(M, it) {
    var reps = ((M.db && M.db.Repairs) || []).filter(function (r) { return str(r['Item Key']) === it.key; });
    var spent = reps.reduce(function (n, r) { var c = parseFloat(str(r.Cost)); return n + (isFinite(c) ? c : 0); }, 0), cost = parseFloat(str(it.cost));
    var today = dayOf(M.now);
    return { repairs: reps.length, spent: Math.round(spent * 100) / 100, cost: isFinite(cost) && cost > 0 ? cost : 0, half: isFinite(cost) && cost > 0 && spent >= cost / 2,
      warranty: it.warranty || '', under: !!it.warranty && it.warranty >= today };
  }
  /** "Under warranty until …: the maker may fix or replace it for free." '' when there's no warranty running.
   *  2.81.0 (your Skip on 1944): the repair-or-replace hint is gone; repairs rarely go out and cost isn't the worry (invWorth still counts). */
  function invWorthText(M, it, w) {
    w = w || invWorth(M, it);
    return w.under ? 'Under warranty until ' + fmtDate(w.warranty, { year: true }) + ': the maker may fix or replace it for free.' : '';
  }
  /** Patterns (rung 10, 1545): what breaks, which items, after which kind of event, and what repairs cost, this school year (from Aug 1) or all. */
  function invPatterns(M, o) {
    o = o || {}; var from = o.all ? '' : (str(M.year).slice(0, 4) || str(M.now).slice(0, 4)) + '-08-01';
    var inYear = function (d) { return !from || str(d).slice(0, 10) >= from; };
    var items = invItems(M), byType = {}, byItem = {}, after = {}, tot = { problems: 0, repairs: 0, spent: 0 };
    var T = function (t) { t = t || 'No type'; return byType[t] || (byType[t] = { type: t, problems: 0, repairs: 0, spent: 0, kinds: {} }); };
    items.forEach(function (it) {
      var I = byItem[it.key] = { it: it, problems: 0, repairs: 0, spent: 0 };
      invEvents(M, it).forEach(function (e) {
        if (e.state !== 'bad' || !inYear(e.at)) return;
        I.problems++; T(it.type).problems++; tot.problems++;
        var evs = [];
        if (e.src === 'log' && /^GC:/.test(e.answers)) { var gv = M.eventByKey[e.answers.slice(3)]; if (gv) evs.push(gv); }
        if (e.src === 'form') { var co = e.action === 'Checkout' ? { games: e.games } : invCheckoutBefore(M, e.kit || it.kit, e.at); ((co && co.games) || []).forEach(function (g) { if (M.eventByKey[g]) evs.push(M.eventByKey[g]); }); }
        evs.slice(0, 1).forEach(function (ev) { var a = after[ev.type] || (after[ev.type] = { type: ev.type, problems: 0, events: {} }); a.problems++; a.events[ev.key] = 1; });
      });
    });
    ((M.db && M.db.Repairs) || []).forEach(function (r) {
      var it = items.filter(function (x) { return x.key === str(r['Item Key']); })[0]; if (!it || !inYear(r.Opened)) return;
      var c = parseFloat(str(r.Cost)); c = isFinite(c) ? c : 0;
      var t = T(it.type); t.repairs++; t.spent += c; var k = str(r['Problem Kind']); if (k) t.kinds[k] = (t.kinds[k] || 0) + 1;
      byItem[it.key].repairs++; byItem[it.key].spent += c; tot.repairs++; tot.spent += c;
    });
    var r2 = function (n) { return Math.round(n * 100) / 100; };
    return {
      from: from, totals: { problems: tot.problems, repairs: tot.repairs, spent: r2(tot.spent) },
      types: Object.keys(byType).map(function (k) { var t = byType[k]; return { type: t.type, problems: t.problems, repairs: t.repairs, spent: r2(t.spent), kinds: Object.keys(t.kinds).map(function (n) { return { kind: n, n: t.kinds[n] }; }).sort(function (a, b) { return b.n - a.n || a.kind.localeCompare(b.kind); }) }; })
        .filter(function (t) { return t.problems || t.repairs; }).sort(function (a, b) { return (b.problems + b.repairs) - (a.problems + a.repairs) || a.type.localeCompare(b.type); }),
      items: Object.keys(byItem).map(function (k) { var I = byItem[k]; return { it: I.it, problems: I.problems, repairs: I.repairs, spent: r2(I.spent) }; })
        .filter(function (x) { return x.problems + x.repairs >= 2; }).sort(function (a, b) { return (b.problems + b.repairs) - (a.problems + a.repairs) || b.spent - a.spent; }).slice(0, 10),
      after: Object.keys(after).map(function (k) { return { type: after[k].type, problems: after[k].problems, events: Object.keys(after[k].events).length }; }).sort(function (a, b) { return b.problems - a.problems || a.type.localeCompare(b.type); })
    };
  }
  /* ---- Add items from a file… (1480): a CSV or Sheet in PiRaiders Imports, or the Inventory tab of an Export data file. */
  var INV_FILE_HEADERS = ['Name', 'Type', 'Use', 'Kit', 'Tag', 'Make and Model', 'Serial Number', 'District Tag', 'Where', 'Bought', 'Cost', 'Count', 'Status', 'Notes'];
  var INV_FILE_ALIAS = { item: 'Name', 'item name': 'Name', equipment: 'Name', description: 'Name', category: 'Type', kind: 'Type', make: 'Make and Model', model: 'Make and Model', 'make model': 'Make and Model', brand: 'Make and Model',
    serial: 'Serial Number', 'serial no': 'Serial Number', 'serial #': 'Serial Number', sn: 'Serial Number', 's n': 'Serial Number', 'asset tag': 'District Tag', 'asset': 'District Tag', 'asset number': 'District Tag', 'district asset tag': 'District Tag',
    label: 'Tag', location: 'Where', place: 'Where', room: 'Where', 'purchase date': 'Bought', purchased: 'Bought', price: 'Cost', value: 'Cost', qty: 'Count', quantity: 'Count', condition: 'Status', crew: 'Use', 'crew or independent': 'Use', 'used for': 'Use' };
  var INV_PEOPLE_HEAD = /student|personal|district|grade|graduat|parent|guardian|e-?mail|phone|mobile|cell|^id$|\bid\b|last name|first name|homeroom|advisor/i;
  function invFileRows(grid, known) {
    grid = grid || []; var raw = (grid[0] || []).map(function (h) { return str(h); });
    var head = raw.map(function (h) { var n = norm(h).replace(/[^a-z0-9 #]/g, ' ').replace(/\s+/g, ' ').trim(); return INV_FILE_HEADERS.filter(function (c) { return norm(c) === n; })[0] || (Object.prototype.hasOwnProperty.call(INV_FILE_ALIAS, n) ? INV_FILE_ALIAS[n] : ''); });  // bug-check: a header "constructor"
    if (head.indexOf('Name') < 0) return { rows: [], error: 'There is no Name (or Item) column.' };
    var bad = raw.filter(function (h, i) { return !head[i] && h && (CONTACT_STUDENT_HEAD.test(h) || INV_PEOPLE_HEAD.test(h)); })[0];  // bug-check: Email, Phone, Last Name, Homeroom… is a list of people
    if (bad) return { rows: [], error: 'This looks like a list of people (it has a ' + bad + ' column), not gear.' };
    var rows = [], dropped = 0;
    grid.slice(1).forEach(function (r) {
      var o = {}; head.forEach(function (h, i) { if (!h || str(r[i]) === '') return; var v = noLeadSym(fileText(r[i])).slice(0, h === 'Notes' ? 400 : 80); o[h] = o[h] && h === 'Make and Model' ? (o[h] + ' ' + v).slice(0, 80) : o[h] || v; });  // bug-check: Make and Model columns join
      if (!o.Name) return;
      var kn = (known && known.names) || {};
      if (['Name', 'Notes', 'Where'].some(function (h) { return /@|\d{3}[-. )]\s?\d{3}[-. ]\d{4}/.test(str(o[h])); }) || Object.prototype.hasOwnProperty.call(kn, fold(o.Name))) { dropped++; return; }  // bug-check: an email, a phone or a student's name: never kept
      rows.push(o);
    });
    return { rows: rows.slice(0, 1000), dropped: dropped };
  }
  /** What a file adds or fills in: a row matches an item by Tag, then Serial Number, then Name + Kit; a match fills blanks only (like Import data). */
  function invFilePlan(M, rows) {
    var items = invItems(M), opt = invOptions(M.settings), taken = {}, out = [], seenTag = {};
    (rows || []).forEach(function (r) { var t = cleanText(r.Tag).toUpperCase(); if (t) taken[t] = 1; });  // bug-check: a suggested tag never takes one a later row of the file has
    var kits = equipList(M, 'Equipment Kits');
    (rows || []).forEach(function (r, i) {
      var tag = cleanText(r.Tag).toUpperCase(), ser = norm(r['Serial Number']), kit = str(r.Kit) ? (kits.filter(function (k) { return invKitNorm(k) === invKitNorm(r.Kit); })[0] || cleanText(r.Kit)) : '';
      var use = (function (u) { u = norm(u); if (/crew|broadcast|control/.test(u)) return 'Crew'; if (/indep|kit|checkout/.test(u)) return 'Independent'; if (/shar|both/.test(u)) return 'Shared'; return ''; })(r.Use) || (kit ? 'Independent' : 'Crew');
      var fkit = use === 'Crew' ? '' : kit;  // bug-check: a crew row with a kit typed matches the crew item
      var cur = (tag && items.filter(function (it) { return it.tag && it.tag.toUpperCase() === tag; })[0]) || (ser && items.filter(function (it) { return norm(it.serial) === ser; })[0]) || items.filter(function (it) { return norm(it.name) === norm(r.Name) && invKitNorm(it.kit) === invKitNorm(fkit); })[0] || null;
      var st = (function (s) { s = norm(s); if (/repair|broken|damag/.test(s)) return 'In repair'; if (/miss|lost/.test(s)) return 'Missing'; if (/retir|dispos|surplus/.test(s)) return 'Retired'; return 'In service'; })(r.Status);
      var type = INV_TYPES.concat(opt.types).filter(function (t) { return norm(t) === norm(r.Type); })[0] || cleanText(r.Type).slice(0, 40) || invTypeOf(r.Name, opt.types) || 'Other';
      var bought = (function (d) { d = str(d).trim(); if (isDate(d)) return d; var m = /^(\d{1,2})\/(\d{1,2})\/(\d{2,4})$/.exec(d); if (!m) return ''; var y = +m[3] < 100 ? 2000 + +m[3] : +m[3], d2 = y + '-' + ('0' + m[1]).slice(-2) + '-' + ('0' + m[2]).slice(-2); return isDate(d2) && +m[1] <= 12 && +m[2] <= 31 ? d2 : ''; })(r.Bought);
      var cost = str(r.Cost).replace(/[$,\s]/g, ''), want = { Name: cleanText(r.Name).slice(0, 80), Type: type, Use: use, Kit: use === 'Crew' ? '' : kit, Tag: tag, 'Make and Model': cleanText(r['Make and Model']), 'Serial Number': cleanText(r['Serial Number']),
        'District Tag': cleanText(r['District Tag']), Where: cleanText(r.Where), Bought: bought, Cost: /^\d+(\.\d+)?$/.test(cost) ? Math.round(+cost * 100) / 100 : '', Count: +r.Count > 1 ? Math.round(+r.Count) : '', Status: st, Notes: cleanText(r.Notes) };
      if (tag && seenTag[tag]) { out.push({ i: i, state: 'dup', row: want, why: 'The tag ' + tag + ' is on an earlier row of the file.' }); return; }
      if (tag) seenTag[tag] = 1;
      if (cur) {
        var fill = {}; ['Type', 'Kit', 'Tag', 'Make and Model', 'Serial Number', 'District Tag', 'Where', 'Bought', 'Cost', 'Count', 'Notes'].forEach(function (c) { if (want[c] !== '' && str(cur.row[c]) === '') fill[c] = want[c]; });
        if (fill.Tag && (items.some(function (it) { return it !== cur && it.tag && it.tag.toUpperCase() === fill.Tag; }) || out.some(function (x) { return (x.fill && x.fill.Tag === fill.Tag) || (x.state === 'new' && x.row.Tag === fill.Tag); }))) delete fill.Tag;
        out.push({ i: i, state: Object.keys(fill).length ? 'fill' : 'same', row: want, cur: cur, fill: fill, why: Object.keys(fill).length ? 'Fills ' + Object.keys(fill).join(', ') + ' on ' + invLabel(cur) + '.' : 'Already in Inventory: ' + invLabel(cur) + '.' });
        return;
      }
      if (tag && items.some(function (it) { return it.tag && it.tag.toUpperCase() === tag; })) { out.push({ i: i, state: 'dup', row: want, why: 'Another item has the tag ' + tag + '.' }); return; }
      if (!want.Tag) want.Tag = invTagSuggest(M, { kit: want.Kit, type: type, use: use }, taken); else taken[want.Tag] = 1;
      out.push({ i: i, state: 'new', row: want, why: 'New' + (want.Kit ? ' in ' + want.Kit : '') + ' · ' + want.Tag + '.' });
    });
    return { items: out, counts: { new: out.filter(function (x) { return x.state === 'new'; }).length, fill: out.filter(function (x) { return x.state === 'fill'; }).length, same: out.filter(function (x) { return x.state === 'same' || x.state === 'dup'; }).length } };
  }
  /** The weekly email's and Home's one line (1483). '' when nothing needs you. */
  function invNeedsText(M) {
    var V = invModel(M), g = V.flags.filter(function (f) { return f.code === 'gearCheck'; }).length, n = V.flags.length - g; if (!n && !g) return '';
    return 'Inventory: ' + (n ? plural(n, 'item') + ' need' + (n === 1 ? 's' : '') + ' you' + (g ? ', and a gear check' : '') : 'a gear check after the last crew event');  // 2.72.0: a gear check isn't an item
  }
