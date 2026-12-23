/* PiRaiders Core, part 29: the shared sponsor sheet, a separate Google Sheet the sponsor organizer edits. One piece of the Core module: tools/build.js glues src/core/NN-*.js in name order into dist/core.js and Core.gs (see src/core/README.md). */
  /* ------------------------------------------------------------------ the shared sponsor sheet (docs/adr/sponsor-sheet.md)
   * Two tabs people edit: Sponsors (one row each) and Games (one row per sponsor and football game). The server (gas/SponsorSheet.gs) reads
   * them, and sponsorSheetPlan says what changes in the app and what each cell should say. It is a three-way comparison: recs hold a
   * fingerprint of what both sides last agreed on, so a change made on one side goes to the other and a change on both keeps the app's.
   * Running it again with nothing new gives nothing to do. */
  var SPS_KEYS = { id: 'Sponsor Sheet ID', on: 'Sponsor Sheet On' };
  var SPS_TABS = { sponsors: 'Sponsors', games: 'Games', lists: 'Lists' };
  var SPS_ANSWERS = ['Yes', 'No'];
  /** [field, heading, whose: 'them' (people type it) | 'app', width]. */
  var SPS_COLS = {
    sponsors: [['name', 'Sponsor or organization', 'them', 230], ['kind', 'Type', 'them', 110], ['active', 'Sponsoring this year?', 'them', 110], ['n1', 'Contact name', 'them', 160], ['e1', 'Contact email', 'them', 210],
      ['p1', 'Contact phone', 'them', 125], ['n2', '2nd contact name', 'them', 160], ['e2', '2nd contact email', 'them', 210], ['p2', '2nd contact phone', 'them', 125], ['link', 'Google Drive link to their media', 'them', 280],
      ['media', 'Media the app has', 'app', 260], ['years', 'School years', 'app', 130], ['note', 'From the app', 'app', 330], ['id', 'App ID', 'app', 80]],
    games: [['sponsor', 'Sponsor or organization', 'them', 230], ['game', 'Football game', 'them', 430], ['plays', 'Plays at this game?', 'them', 110], ['note', 'From the app', 'app', 400], ['id', 'App ID', 'app', 120]]
  };
  var SPS_MAX = { sponsors: 400, games: 1000, fresh: 100, files: 40 };
  function sponsorSheetOptions(S) { S = S || {}; return { id: str(S[SPS_KEYS.id]), on: bool(S[SPS_KEYS.on]) && !!str(S[SPS_KEYS.id]) }; }
  function spsFootball(ev) { return !!ev && !ev.independent && !ev.old && isDate(ev.date) && /\bfootball\b/i.test(str(ev.type)); }
  function spsSchool(M, school) {
    var c = ((M.db && M.db.Campuses) || []).filter(function (x) { return str(x.School) === str(school); })[0];
    return (c && str(c['Campus Name']).replace(/\s+school$/i, '')) || str(school);
  }
  /** The football games as the Games tab lists them, by school then date: [{ key, label, date, open (still to come, not cancelled) }]. A label is one game's. */
  function sponsorSheetGames(M) {
    var today = dayOf(M.now), seen = Object.create(null);
    return (M.events || []).filter(spsFootball).map(function (ev) {
      var who = isCrosstown(M, ev) ? 'Both schools' : spsSchool(M, ev.home);
      return { key: ev.key, date: ev.date, who: who, label: cleanText(fileText([who, fmtDate(ev.date) + ', ' + ev.date.slice(0, 4), ev.name].filter(Boolean).join(' · '))), open: !ev.cancelled && ev.date > today, off: !!ev.cancelled };
    }).sort(function (a, b) { return a.who.localeCompare(b.who) || a.date.localeCompare(b.date) || a.key.localeCompare(b.key); }).map(function (g) {
      if (seen[g.label]) g.label += ' (' + g.key + ')'; seen[g.label] = 1; return g;
    });
  }
  function spsText(v, n) { return noLeadSym(fileText(v)).slice(0, n || 120).trim(); }
  /** One cell as it is compared and kept: the same words typed another way are not a change. */
  /** Is one name the other with a slip corrected or an end added? */
  function spsAlike(a, b) {
    a = sponsorNameKey(a); b = sponsorNameKey(b); if (!a || !b) return false; if (a.indexOf(b) === 0 || b.indexOf(a) === 0) return true;
    var row = [], i, j; for (j = 0; j <= b.length; j++) row[j] = j;
    for (i = 1; i <= a.length; i++) { var d = row[0]; row[0] = i; for (j = 1; j <= b.length; j++) { var t = row[j]; row[j] = Math.min(t + 1, row[j - 1] + 1, d + (a[i - 1] === b[j - 1] ? 0 : 1)); d = t; } }
    return row[b.length] * 3 <= Math.max(a.length, b.length);
  }
  function spsClean(f, v) {
    var t = spsText(v, f === 'name' || f === 'sponsor' ? 80 : f === 'game' ? 400 : 120);
    if (f === 'e1' || f === 'e2') return t.toLowerCase();
    if (f === 'kind') return SPONSOR_KINDS.map(sponsorKindText).filter(function (k) { return norm(k) === norm(t); })[0] || t;
    if (f === 'active' || f === 'plays') return /^(yes|y|true)$/i.test(t) ? 'Yes' : /^(no|n|false)$/i.test(t) ? 'No' : t;
    return t;
  }
  function spsMark(v) { return hashText(str(v)); }
  /** The Google Drive files and folders in a cell's text and links: { list: [{ id, folder }], bad: true when it holds something else }. */
  function sponsorSheetLinks(text, links) {
    var out = [], seen = {}, urls = (str(text).match(/https?:\/\/[^\s<>"',;]+/gi) || []).concat(links || []), bad = 0;
    urls.forEach(function (u) {
      var m = /^https:\/\/(?:drive|docs)\.google\.com\//i.test(u) ? /\/folders\/([A-Za-z0-9_-]{10,})/.exec(u) : null, id = m ? m[1] : /^https:\/\/(?:drive|docs)\.google\.com\//i.test(u) ? driveFileId(u) : '';
      if (!id) { bad++; return; }
      if (!seen[id]) { seen[id] = 1; out.push({ id: id, folder: !!m }); }
    });
    return { list: out.slice(0, 10), bad: bad > 0 || (!out.length && !!str(text).trim()) };
  }
  function spsOnScreen(a) { return a.playsAs !== 'Read' && a.playsAs !== 'Audio' && !!(a.driveId || a.url); }
  /** A sponsor's ads that go on a screen this school year. */
  function spsScreenAds(M, sp, idx) { return sponsorAds(M, sp, idx).filter(function (a) { return !a.retired && spsOnScreen(a); }); }
  /** "Smile (video)" lines for Media the app has: this year's, else the newest year's. → { text, links: [{ at, end, url }] } */
  function sponsorSheetMedia(M, sp, idx) {
    var ads = spsScreenAds(M, sp, idx).map(function (a) { return { name: a.name, kind: a.playsAs, url: a.driveId ? 'https://drive.google.com/file/d/' + a.driveId + '/view' : a.url }; }), head = '';
    if (!ads.length) {
      var past = ((M.db && M.db['Event Files']) || []).filter(function (r) { return str(r['Sponsor Key']) === sp.key && fileKind(r.Kind) === 'Media' && str(r['School Year']) < M.year && str(r['Plays As']) !== 'Read' && str(r['Drive ID']); });
      var y = past.map(function (r) { return str(r['School Year']); }).sort().pop(), got = {};
      past.forEach(function (r) { var id = str(r['Drive ID']); if (str(r['School Year']) !== y || got[id]) return; got[id] = 1; ads.push({ name: str(r.Name) || 'Ad', kind: str(r['Plays As']), url: 'https://drive.google.com/file/d/' + id + '/view' }); });
      if (y) head = 'From ' + y + ':';
    }
    var text = head, links = [];
    ads.slice(0, 12).forEach(function (a) { var t = spsText(a.name, 100) || 'Ad'; if (text) text += '\n'; if (isWebLink(a.url) && !/\/demo-/.test(a.url)) links.push({ at: text.length, end: text.length + t.length, url: a.url }); text += t + (a.kind ? ' (' + a.kind.toLowerCase() + ')' : ''); });
    return { text: text, links: links };
  }
  function spsYears(M, sp) {
    var y = {}; ((M.db && M.db['Event Files']) || []).forEach(function (r) { if (str(r['Sponsor Key']) === sp.key && /^\d{4}-\d{4}$/.test(str(r['School Year']))) y[str(r['School Year'])] = 1; });
    return Object.keys(y).sort().reverse().join(', ');
  }
  /** inp: { sponsors, games: [{ row, v: { <field>: text }, links? }] (the two tabs as read), recs: { <sponsor key>: rec }, known (contactKnownPeople), now,
   * keys: { Sponsors, Contacts } (functions giving new keys), say: { <sponsor key>: [text] } (the server's own notes) }.
   * rec: { f: { field: mark }, c: [contact keys], g: { event: 'Y'|'N' }, l (their link), n (what the app last said), h (the row then), gn: { event: text }, m, mn (gas/SponsorSheet.gs's) }.
   * → { ops: [{ table, key, before, after }] for applyChanges, sets: [{ sponsor, on: [event], off: [event] }], recs, look: [text] (for the app),
   *   write: { sponsors, games: [{ row (0 = a new row), key (the sponsor), v: { field: text }, clear, links? (in media) }] }, wait: { <sponsor key>: true } (picked games, no media yet),
   *   links: { <sponsor key>: { list, bad } }, counts, took: { <sponsor key>: … } (for sponsorSheetTook, once ops and sets are saved) }. recs are right once write is done too.
   * rec also has gw: { event: marks of the words last written } and, only between saving and writing, r and gr (rows with no App ID yet). */
  function sponsorSheetPlan(M, inp) {
    inp = inp || {};
    var now = str(inp.now || M.now).slice(0, 16), idx = sponsorAdIndex(M), games = sponsorSheetGames(M), gByKey = {}, gByLabel = Object.create(null), old = inp.recs || {};
    games.forEach(function (g) { gByKey[g.key] = g; gByLabel[norm(g.label)] = g; });
    var out = { ops: [], sets: [], recs: {}, look: [], write: { sponsors: [], games: [] }, wait: {}, took: {}, links: {}, counts: { fresh: 0, fields: 0 } };
    var edits = {}, order = [];
    var put = function (table, row) { var k = table + '|' + rowKey(table, row); edits[k] = { table: table, key: rowKey(table, row), before: null, after: row }; order.push(k); };
    var patch = function (table, key, fields) {
      var k = table + '|' + key, e = edits[k];
      if (!e) { var cur = (M.db[table] || []).filter(function (r) { return rowKey(table, r) === key; })[0]; if (!cur) return; e = edits[k] = { table: table, key: key, before: Object.assign({}, cur), after: Object.assign({}, cur) }; order.push(k); }
      Object.assign(e.after, fields);
    };
    var known = inp.known || { emails: {}, names: {} };
    var student = function (name, email) { return contactIsStudent({ Name: name, Email: email }, M.settings, known) || (!!name && Object.prototype.hasOwnProperty.call(known.names || {}, fold(name))); };
    var F = SPS_COLS.sponsors.filter(function (c) { return c[2] === 'them' && c[0] !== 'link'; }).map(function (c) { return c[0]; });
    var blank = function (v, cols) { return cols.every(function (c) { return !str(v[c[0]]).trim() || c[2] === 'app'; }); };
    var names = Object.create(null); (M.sponsors || []).forEach(function (s) { names[norm(s.name)] = s.key; });

    // what this plan takes from the sheet is agreed on as soon as the app has saved it, so a correction typed meanwhile counts as a new change
    var took = function (k) { return out.took[k] = out.took[k] || { f: {}, g: {}, gr: {} }; }, priv = {};
    var tell = function (k, t) { (priv[k] = priv[k] || []).push(t); };  // for the app only: the sheet never says why a contact was left out

    /* ---- the Sponsors tab */
    var rows = (inp.sponsors || []).filter(function (r) { return !blank(r.v, SPS_COLS.sponsors) || str(r.v.id); }), byKey = {}, say = {}, claimed = {};
    // a copied row carries the same App ID: the one still named as the app has it keeps it
    rows.forEach(function (r) {
      var id = str(r.v.id), sp = M.sponsorByKey[id]; r.key = '';
      if (!id || !sp) return;
      var same = sp && norm(spsClean('name', r.v.name)) === norm(sp.name);
      if (!claimed[id] || (same && !claimed[id].same)) claimed[id] = { r: r, same: same };
    });
    Object.keys(claimed).forEach(function (id) { claimed[id].r.key = id; });
    rows.forEach(function (r) {
      if (r.key) return; var nm = norm(spsClean('name', r.v.name)), k = nm && names[nm];
      if (k && !claimed[k]) { claimed[k] = { r: r }; r.key = k; }
    });
    Object.keys(old).forEach(function (k) {  // a sponsor just made from a row whose name was corrected before the row got its App ID
      if (!old[k].r || claimed[k] || !M.sponsorByKey[k]) return; var r = rows.filter(function (x) {  // rows can shift meanwhile, so it must also look like that sponsor: nearly the same name, or one of its contacts
        return !x.key && str(x.v.id) === str(old[k].ri) && x.row === old[k].r && (spsAlike(x.v.name, M.sponsorByKey[k].name) || ['n1', 'e1', 'p1', 'n2', 'e2', 'p2'].some(function (f) { var v = spsClean(f, x.v[f]); return v && (old[k].f || {})[f] === spsMark(v); }));
      })[0];
      if (r) { claimed[k] = { r: r }; r.key = k; }
    });
    var write = function (tab, row, v, clear, key) { if (clear || Object.keys(v).length) out.write[tab].push({ row: row, v: v, clear: !!clear, key: key || '' }); };
    var diff = function (r, want) { var v = {}; Object.keys(want).forEach(function (f) { if (spsClean(f, want[f]) !== spsClean(f, r ? r.v[f] : '') || ((f === 'media' || f === 'note') && str(want[f]) !== str(r ? r.v[f] : ''))) v[f] = want[f]; }); return v; };
    var slots = function (sp, rec, r) {  // which contact is in which place: the one the row names, else the one it was last time, else the next in an empty place
      var cs = sponsorContacts(M, sp).filter(function (c) { return c.active && !student(c.name, c.email); }), at = function (f, i) { return r ? spsClean(f + (i + 1), r.v[f + (i + 1)]) : ''; };
      var pick = [null, null], was = [0, 1].map(function (i) { var k = str((rec.c || [])[i]); return cs.filter(function (c) { return c.key === k; })[0] || null; });
      var another = function (c, i) { return !!at('n', i) && norm(at('n', i)) !== norm(c.name) && sponsorContacts(M, sp).some(function (o) { return o !== c && norm(at('n', i)) === norm(o.name) && !student(o.name, o.email); }); };  // the row names someone else of theirs, on the list or off it
      var says = function (c, i) { return (at('n', i) && norm(at('n', i)) === norm(c.name)) || (at('e', i) && at('e', i) === c.email.toLowerCase() && !another(c, i)); };
      [0, 1].forEach(function (i) { if (was[i] && pick.indexOf(was[i]) < 0 && says(was[i], i)) pick[i] = was[i]; });
      [0, 1].forEach(function (i) { if (!pick[i]) pick[i] = cs.filter(function (c) { return pick.indexOf(c) < 0 && says(c, i); })[0] || null; });
      [0, 1].forEach(function (i) { if (!pick[i] && was[i] && pick.indexOf(was[i]) < 0 && !another(was[i], i)) pick[i] = was[i]; });
      cs.forEach(function (c) { if (pick.indexOf(c) >= 0) return; var i = [0, 1].filter(function (n) { return !pick[n] && !at('n', n) && !at('e', n) && !at('p', n); })[0]; if (i !== undefined) pick[i] = c; });
      return pick;
    };
    var appOf = function (sp, cs) {
      var v = { name: sp.name, kind: sponsorKindText(sp.kind), active: sp.active ? 'Yes' : 'No' };
      cs.forEach(function (c, i) { var n = i + 1; v['n' + n] = c ? c.name : ''; v['e' + n] = c ? c.email : ''; v['p' + n] = c ? str(c.row['Work Phone']) : ''; });
      return v;
    };
    var HEAD = { name: 'the name', kind: 'the type', active: 'Sponsoring this year', n1: 'the contact’s name', e1: 'the contact’s email', p1: 'the contact’s phone', n2: 'the 2nd contact’s name', e2: 'the 2nd contact’s email', p2: 'the 2nd contact’s phone' };
    var contactRow = function (name, vals) {
      return { 'Contact Key': inp.keys.Contacts(), Name: vals.n, Title: 'Other', School: '', Email: vals.e, 'Work Phone': vals.p, 'Event Type': '', Events: '', Sponsor: name, Dates: false, Files: false, 'Check Each Year': false, 'Checked For': M.year, Active: true, Source: 'Sponsor sheet', Notes: '', 'Updated At': now };
    };
    /** A contact typed on the sheet: one of theirs that was off the list comes back with its notes, else a new one. → its key */
    var addContact = function (sp, name, x) {
      var c = sp && sponsorContacts(M, sp).filter(function (y) { return !y.active && !edits['Contacts|' + y.key] && !student(y.name, y.email) && ((x.e && y.email.toLowerCase() === x.e) || (x.n && norm(y.name) === norm(x.n))); })[0];
      if (!c) { var row = contactRow(name, x); put('Contacts', row); return row['Contact Key']; }
      var set = { Active: true, 'Updated At': now }; if (x.n) set.Name = x.n; if (x.e) set.Email = x.e; if (x.p) set['Work Phone'] = x.p; patch('Contacts', c.key, set); return c.key;
    };
    /** One sponsor and its row (null: not on the sheet). */
    var one = function (sp, r) {
      var had = !!(old[sp.key] && old[sp.key].f), rec = old[sp.key] ? JSON.parse(JSON.stringify(old[sp.key])) : {}, cs = slots(sp, rec, r && !blank(r.v, SPS_COLS.sponsors) ? r : null), app = appOf(sp, cs), notes = [], take = {}, hold = {}; rec.f = rec.f || {};
      if (old[sp.key] && old[sp.key].c) { var was = Object.assign({}, rec.f); cs.forEach(function (c, i) {  // a contact in another place brings what was agreed about it
        if (!c) {  // moved away, or the row names someone else of theirs: its place is free. Someone coming back keeps their own email and phone unless those were typed too
          var typed = r ? spsClean('n' + (i + 1), r.v['n' + (i + 1)]) : '', back = typed && sponsorContacts(M, sp).some(function (o) { return !o.active && norm(o.name) === norm(typed); });
          if (rec.c[i] && r) ['n', 'e', 'p'].forEach(function (x) { var f = x + (i + 1); if (!back || !(f in was) || was[f] !== spsMark(spsClean(f, r.v[f]))) rec.f[f] = spsMark(''); });
          return;
        }
        if (c.key === str(rec.c[i])) return; ['n', 'e', 'p'].forEach(function (x) { if (c.key === str(rec.c[1 - i])) rec.f[x + (i + 1)] = was[x + (2 - i)]; else if (rec.c[i]) delete rec.f[x + (i + 1)]; });
      }); }
      var sheet = {}; F.forEach(function (f) { sheet[f] = r ? spsClean(f, r.v[f]) : ''; });
      var wiped = !!r && blank(r.v, SPS_COLS.sponsors), lost = !r || wiped, both = [];
      if (lost && had) notes.push('This row was taken off the sheet, so the app put it back. If they aren’t sponsoring, choose No instead.');
      if (!lost) {
        F.forEach(function (f) {
          var a = spsClean(f, app[f]), s = sheet[f], base = rec.f[f]; if (a === s) return;
          var sEdit = base === undefined ? s !== '' : spsMark(s) !== base, aEdit = base === undefined ? a !== '' : spsMark(a) !== base;
          if (sEdit && !aEdit) take[f] = s; else if (sEdit && aEdit) both.push(HEAD[f]);
        });
        if (both.length) notes.push('The app already had something different for ' + both.join(', ') + ', so the app’s is kept.');
        var no = function (f, why) { delete take[f]; hold[f] = 1; notes.push(why); };
        if (take.name === '') { delete take.name; notes.push('A row needs a name, so the app put it back.'); }
        if (take.name && names[norm(take.name)] && names[norm(take.name)] !== sp.key) no('name', '“' + take.name + '” is already on another row.');
        if (take.kind !== undefined && SPONSOR_KINDS.map(sponsorKindText).indexOf(take.kind) < 0) delete take.kind;
        if (take.active !== undefined && SPS_ANSWERS.indexOf(take.active) < 0) delete take.active;
        [1, 2].forEach(function (n) {  // in both places at once (half-way through a move): one contact, not two
          var o = cs[2 - n], nm = take['n' + n], em = take['e' + n]; if (!(n === 2 && nm && norm(nm) === norm(sheet.n1)) && (!o || !(nm ? norm(nm) === norm(o.name) : !cs[n - 1] && !sheet['n' + n] && em && em === o.email.toLowerCase()))) return;  // people can share an email, so a name decides
          ['n', 'e', 'p'].forEach(function (x) { delete take[x + n]; hold[x + n] = 1; }); notes.push('The same contact is listed twice. Clear one of them.');
        });
        [1, 2].forEach(function (n) {
          var e = 'e' + n, nm = 'n' + n; if (take[e] && !EMAIL_OK.test(take[e])) no(e, 'That contact email doesn’t look right.');
          if ((take[nm] || take[e]) && student(take[nm] !== undefined ? take[nm] : app[nm], take[e] !== undefined ? take[e] : app[e])) { ['n', 'e', 'p'].forEach(function (x) { if (take[x + n] !== undefined) { delete take[x + n]; hold[x + n] = 1; } }); tell(sp.key, 'The contact typed on the sheet matches a student or applicant, so it isn’t in the app.'); }
        });
      }
      var got = Object.assign({}, app, take), sf = {};
      if (take.name) { sponsorRenameOps(M, sp.key, take.name).forEach(function (o) { patch(o.table, o.key, o.fields); }); sf.Name = take.name; delete names[norm(sp.name)]; names[norm(take.name)] = sp.key; }
      if (take.kind) sf.Kind = SPONSOR_KINDS.filter(function (k) { return sponsorKindText(k) === take.kind; })[0];
      if (take.active) sf.Active = take.active === 'Yes';
      if (Object.keys(sf).length) patch('Sponsors', sp.key, Object.assign(sf, { 'Updated At': now }));
      [0, 1].forEach(function (i) {
        var n = i + 1, fs = ['n' + n, 'e' + n, 'p' + n].filter(function (f) { return take[f] !== undefined; }); if (!fs.length) return;
        var vals = { n: got['n' + n], e: got['e' + n], p: got['p' + n] }, c = cs[i];
        if (!c) { if (vals.n || vals.e || vals.p) { cs[i] = { key: addContact(sp, got.name, vals) }; } return; }
        if (!vals.n && !vals.e && !vals.p) { patch('Contacts', c.key, { Active: false, 'Updated At': now }); cs[i] = null; return; }  // kept in the app, off the list
        patch('Contacts', c.key, { Name: vals.n, Email: vals.e, 'Work Phone': vals.p, 'Updated At': now });
      });
      out.counts.fields += Object.keys(take).length;
      if (Object.keys(take).length) { var tk = took(sp.key); Object.keys(take).forEach(function (f) { tk.f[f] = spsMark(take[f]); }); tk.c = cs.map(function (c) { return c ? c.key : ''; }); }
      F.forEach(function (f) { if (!hold[f]) rec.f[f] = spsMark(spsClean(f, got[f])); });
      rec.c = cs.map(function (c) { return c ? c.key : ''; });
      if (!lost) rec.l = str(r.v.link).length > 1500 ? str(r.v.link).slice(0, 1500).replace(/\S*$/, '') : str(r.v.link);
      say[sp.key] = notes.concat((inp.say || {})[sp.key] || []); out.recs[sp.key] = rec;
      byKey[sp.key] = { sp: sp, r: r, got: got, hold: hold, rec: rec, lost: lost, name: got.name, active: got.active === 'Yes', on: [] };
      delete rec.r; delete rec.ri; delete rec.gr;
      out.links[sp.key] = sponsorSheetLinks(lost ? rec.l : str(r.v.link).slice(0, 5000), lost ? [] : r.links);
    };
    (M.sponsors || []).forEach(function (sp) { one(sp, claimed[sp.key] ? claimed[sp.key].r : null); });
    var total = (M.sponsors || []).length;
    rows.forEach(function (r) {
      if (r.key && M.sponsorByKey[r.key]) return;
      if (str(r.v.id) && !M.sponsorByKey[str(r.v.id)]) { write('sponsors', r.row, {}, true); return; }  // removed in the app: its row goes
      var v = {}, note = ''; F.forEach(function (f) { v[f] = spsClean(f, r.v[f]); });
      if (blank(r.v, SPS_COLS.sponsors)) { write('sponsors', r.row, {}, true); return; }
      var twin = names[norm(v.name)];
      if (!v.name) note = 'Add the sponsor or organization’s name.';
      else if (twin) note = 'Already on this list. Use that row instead.';
      else if (SPONSOR_KINDS.map(sponsorKindText).indexOf(v.kind) < 0) note = 'Choose a type: Sponsored for an outside business, In district for a school group.';
      else if ([1, 2].some(function (n) { return v['e' + n] && !EMAIL_OK.test(v['e' + n]); })) note = 'That contact email doesn’t look right.';
      else if (total >= SPS_MAX.sponsors || out.counts.fresh >= SPS_MAX.fresh) note = 'Waiting: too many new rows at once.';
      if (note) { write('sponsors', r.row, diff(r, { note: note, id: '', media: '', years: '' })); return; }
      var row = sponsorRow(M, { key: inp.keys.Sponsors(), name: v.name, kind: SPONSOR_KINDS.filter(function (k) { return sponsorKindText(k) === v.kind; })[0], now: now }); row.Active = v.active !== 'No';
      put('Sponsors', row); names[norm(row.Name)] = row['Sponsor Key']; total++; out.counts.fresh++;
      var tk = took(row['Sponsor Key']); tk.r = r.row; tk.ri = str(r.v.id); tk.c = ['', '']; F.forEach(function (f) { tk.f[f] = spsMark(v[f]); });  // the next look finds it and fills in the rest of the row
      [1, 2].forEach(function (n) {
        var x = { n: v['n' + n], e: v['e' + n], p: v['p' + n] }; if (!x.n && !x.e && !x.p) return;
        if (student(x.n, x.e)) { ['n', 'e', 'p'].forEach(function (f) { delete tk.f[f + n]; }); return; }  // the next look tells the app
        tk.c[n - 1] = addContact(null, row.Name, x);
      });
    });

    /* ---- the Games tab */
    var seen = {}, gRows = (inp.games || []).filter(function (r) { return !blank(r.v, SPS_COLS.games) || str(r.v.id); }), sets = {}, covered = {};
    var set = function (k, ev, on) { var s = sets[k] = sets[k] || { sponsor: k, on: [], off: [] }; (on ? s.on : s.off).push(ev); };
    var isOn = function (k, ev) { return (idx[k] || []).some(function (a) { return spsOnScreen(a) && onGame(a, ev); }); }, onGame = function (a, ev) { return a.events.some(function (e) { return e.key === ev; }); };
    var idOf = function (r) { var m = /^([^|]+)\|([^|]+)$/.exec(str(r.v.id)); return m ? { sp: m[1], ev: m[2] } : null; };
    var moved = {}; Object.keys(old).forEach(function (k) { Object.keys(old[k].gr || {}).forEach(function (row) { moved[row] = { sp: k, ev: old[k].gr[row][0], id: old[k].gr[row][1], s: old[k].gr[row][2], g: old[k].gr[row][3] }; }); });
    /** Which sponsor and game a row is about. A cell that still says what the app wrote there means the row's own (a rename or a new date in the app
     * can make those words another one's); a cell someone changed means what it says. */
    var pair = function (r) {
      var was = idOf(r), mv = moved[r.row]; if (mv && mv.id === str(r.v.id) && (mv.s === spsMark(norm(r.v.sponsor)) || mv.g === spsMark(norm(r.v.game)))) was = { sp: mv.sp, ev: mv.ev };  // saved a moment ago, its App ID not written yet
      var wrote = was && old[was.sp] && old[was.sp].gw ? str(old[was.sp].gw[was.ev]).split('|') : [], hs = byKey[was && was.sp], hg = gByKey[was && was.ev];
      var ss = wrote[0] === spsMark(norm(r.v.sponsor)), gs = wrote[1] === spsMark(norm(r.v.game)), sk = ss ? '' : names[norm(spsClean('sponsor', r.v.sponsor))] || '', g = gs ? null : gByLabel[norm(spsClean('game', r.v.game))];
      var bad = !hs || !hg ? '' : !ss && !sk && str(r.v.sponsor).trim() ? 'That name isn’t on the Sponsors tab' : !gs && !g && str(r.v.game).trim() ? 'That game isn’t on the list' : '';
      return { was: was, bad: bad, sp: sk || (hs ? was.sp : ''), ev: g ? g.key : hg ? was.ev : '' };
    };
    gRows.forEach(function (r) { r.p = pair(r); });
    var gNote = function (k, ev, t) { var rec = byKey[k].rec; rec.gn = rec.gn || {}; if (t) rec.gn[ev] = t; else delete rec.gn[ev]; };
    var settle = function (r, k, ev) {  // r null: on the game with no row
      var B = byKey[k], g = gByKey[ev], rec = B.rec, base = (rec.g || {})[ev], has = isOn(k, ev), a = has ? 'Yes' : 'No', plays = a, wait = '';
      rec.g = rec.g || {};
      if (!r || blank(r.v, SPS_COLS.games)) { if (base && g.open) gNote(k, ev, 'This row was taken off the sheet, so the app put it back. To take them off the game, choose No.'); }
      else {
        var s = spsClean('plays', r.v.plays); if (SPS_ANSWERS.indexOf(s) < 0) s = base === 'N' ? 'No' : 'Yes';
        var bs = base === 'Y' ? 'Yes' : base === 'N' ? 'No' : a, sEdit = s !== bs, aEdit = a !== bs || (!base && has);
        if (sEdit) gNote(k, ev, '');
        if (s === 'Yes' && !has && g.open && !spsScreenAds(M, B.sp, idx).length) { plays = 'Yes'; wait = 'Waiting for their media. It goes on the game when the media arrives.'; if (B.active) out.wait[k] = true; }  // the pick waits in its row
        else if (sEdit && !aEdit) {
          if (!g.open) gNote(k, ev, g.off ? 'That game is cancelled.' : 'That game is today or over, so only the app can change it.');
          else if (s === 'Yes' && !B.active) plays = 'Yes';
          else { plays = s; set(k, ev, s === 'Yes'); var tk = took(k); tk.g[ev] = s === 'Yes' ? 'Y' : 'N'; if (str(r.v.id) !== k + '|' + ev) tk.gr[r.row] = [ev, str(r.v.id), spsMark(norm(r.v.sponsor)), spsMark(norm(r.v.game))]; }
        }
        if (plays === 'Yes' && !has && g.open && !B.active) wait = 'Choose Yes under Sponsoring this year first.';
      }
      if (wait) delete rec.g[ev]; else rec.g[ev] = plays === 'Yes' ? 'Y' : 'N';
      if (plays === 'Yes') B.on.push(ev);
      rec.gw = rec.gw || {}; rec.gw[ev] = spsMark(norm(B.name)) + '|' + spsMark(norm(g.label));
      var ads = spsScreenAds(M, B.sp, idx), n = ads.filter(function (a) { return onGame(a, ev); }).length, on = n && n < ads.length ? 'On this game, ' + n + ' of ' + ads.length + ' files.' : 'On this game.';
      write('games', r ? r.row : 0, diff(r, { sponsor: B.name, game: g.label, plays: plays, note: wait || (rec.gn || {})[ev] || (g.off ? 'That game is cancelled.' : plays === 'Yes' ? on : 'Not on this game.'), id: k + '|' + ev }), false, k);
    };
    // a row that still says what it was comes before one that was changed to say the same
    gRows.slice().sort(function (a, b) { var w = function (r) { return r.p.was && r.p.was.sp === r.p.sp && r.p.was.ev === r.p.ev && !r.p.bad ? 0 : 1; }; return w(a) - w(b) || a.row - b.row; }).forEach(function (r) {
      var p = r.p, id = p.sp + '|' + p.ev, wiped = blank(r.v, SPS_COLS.games);
      if (p.was && (!byKey[p.was.sp] || !gByKey[p.was.ev]) && (wiped || !p.sp || !p.ev)) { write('games', r.row, {}, true); return; }  // last year's game, or a sponsor or game the app no longer has
      if (!p.sp || !p.ev || !byKey[p.sp]) {
        write('games', r.row, diff(r, { note: !str(r.v.sponsor).trim() ? 'Choose a sponsor.' : !p.sp || !byKey[p.sp] ? 'That name isn’t on the Sponsors tab yet.' : 'Choose a football game from the list.', id: '' })); return;
      }
      if (p.bad) {  // typed over with something unknown: left as typed, and it still counts as what it was
        var o = p.was, oid = o.sp + '|' + o.ev, on = isOn(o.sp, o.ev);
        if (!seen[oid]) { seen[oid] = 1; covered[oid] = 1; if (on) byKey[o.sp].on.push(o.ev); write('games', r.row, diff(r, { note: p.bad + '. Until it is, this row is still ' + byKey[o.sp].name + ', ' + gByKey[o.ev].label + '.' }), false, o.sp); return; }
        write('games', r.row, diff(r, { note: /name/.test(p.bad) ? 'That name isn’t on the Sponsors tab yet.' : 'Choose a football game from the list.', id: '' })); return;  // a copy of a row that is still there: a new pick, not finished
      }
      if (seen[id]) { if (wiped) write('games', r.row, {}, true); else write('games', r.row, diff(r, { note: 'Same as another row, so this one does nothing.', id: '' })); return; }
      if (wiped && !isOn(p.sp, p.ev)) { write('games', r.row, {}, true); return; }
      seen[id] = 1; covered[id] = 1; settle(r, p.sp, p.ev);
    });
    // a row changed from one game (or sponsor) to another: the old one comes off
    gRows.forEach(function (r) {
      var w = r.p.was, id = w && w.sp + '|' + w.ev; if (!w || covered[id] || !r.p.sp || !r.p.ev || (w.sp === r.p.sp && w.ev === r.p.ev) || !byKey[w.sp] || !gByKey[w.ev]) return;
      covered[id] = 1; var rec = byKey[w.sp].rec; if (!isOn(w.sp, w.ev)) { if (rec.g) delete rec.g[w.ev]; return; }
      if (!gByKey[w.ev].open || (rec.g || {})[w.ev] !== 'Y') { covered[id] = 0; return; }  // played, or put on in the app since: it keeps a row of its own
      set(w.sp, w.ev, false); took(w.sp).g[w.ev] = ''; delete rec.g[w.ev];
    });
    Object.keys(byKey).forEach(function (k) {
      var rec = byKey[k].rec; Object.keys(rec.g || {}).forEach(function (ev) { if (!gByKey[ev]) delete rec.g[ev]; });
      ['gn', 'gw'].forEach(function (x) { Object.keys(rec[x] || {}).forEach(function (ev) { if (!gByKey[ev]) delete rec[x][ev]; }); });
      games.forEach(function (g) {
        if (covered[k + '|' + g.key]) return;
        if (isOn(k, g.key)) settle(null, k, g.key); else { if (rec.g) delete rec.g[g.key]; if (rec.gn) delete rec.gn[g.key]; if (rec.gw) delete rec.gw[g.key]; }
      });
    });
    Object.keys(sets).forEach(function (k) {
      out.sets.push(sets[k]);
      if (sets[k].on.length && byKey[k].sp.every) patch('Sponsors', k, { 'Plays On': PLAYS_ON[1], 'Updated At': now });  // as ticking games on its page does
    });

    /* ---- what each sponsor's row says */
    Object.keys(byKey).forEach(function (k) {
      var B = byKey[k], rec = B.rec, notes = say[k], L = out.links[k], med = sponsorSheetMedia(M, B.sp, idx), mark = B.r ? spsMark(F.concat(['link']).map(function (f) { return spsClean(f, B.r.v[f]); }).join('\n')) : '';
      if (notes.length) { rec.n = notes.join(' ').slice(0, 500); } else if (rec.n && rec.h && mark !== rec.h) rec.n = '';  // it stays until someone changes the row
      var want = { media: med.text, years: spsYears(M, B.sp), id: k }; F.forEach(function (f) { if (!B.hold[f]) want[f] = B.got[f]; });
      if (B.lost && rec.l) want.link = rec.l;
      var after = {}; F.forEach(function (f) { after[f] = B.hold[f] ? B.r.v[f] : B.got[f]; }); after.link = B.lost ? rec.l : B.r.v.link;
      rec.h = spsMark(F.concat(['link']).map(function (f) { return spsClean(f, after[f]); }).join('\n'));
      var up = B.on.filter(function (ev) { return gByKey[ev].open; }).length;
      var lines = [rec.n, L.bad ? 'That isn’t a Google Drive link the app can read. Paste the file’s or folder’s link.' : '', rec.mn, !B.active && up ? 'Still on ' + plural(up, 'game') + ' to come. Take them off on the Games tab if they shouldn’t play.' : ''].filter(Boolean);
      want.note = (lines.length ? lines.join(' ') : B.active ? (med.text && !/^From \d/.test(med.text) ? 'In the app.' : 'In the app. No media for this year yet.') : 'In the app, not sponsoring this year.').slice(0, 900);
      if (lines.length || priv[k]) out.look.push(B.name + ': ' + lines.concat(priv[k] || []).join(' '));
      var cells = diff(B.r, want); write('sponsors', B.r ? B.r.row : 0, cells, false, k);
      if (cells.media !== undefined) out.write.sponsors[out.write.sponsors.length - 1].links = med.links;
    });
    out.ops = order.map(function (k) { return edits[k]; });
    return out;
  }
  /** The row changes that put a sponsor's media on games and take it off, for one ad: sets' { on, off }. Off takes a read off with the rest;
   * on is for what a screen shows. → adPlanOps's { puts, patches, dels }. */
  function sponsorSheetGameOps(M, ad, set, key, now, taken) {
    var has = {}; ad.events.forEach(function (e) { has[e.key] = 1; });
    var off = (set.off || []).filter(function (k) { return has[k]; }), on = !ad.retired && spsOnScreen(ad) ? (set.on || []).filter(function (k) { return !has[k]; }) : [], P = on.length ? adOnPlan(M, ad, on, taken) : { plans: [], no: 0, why: '' };
    return Object.assign(adPlanOps(M, (off.length ? adOffPlan(M, ad, off).plans : []).concat(P.plans), key, now), { why: P.no ? P.why : '' });
  }
  /** What a run took from the sheet, into the record once the app has saved it (sponsorSheetPlan's took). */
  function sponsorSheetTook(rec, t) {
    rec = rec || {}; rec.f = Object.assign(rec.f || {}, t.f); if (t.c) rec.c = t.c; if (t.r) { rec.r = t.r; rec.ri = t.ri; }
    rec.g = rec.g || {}; Object.keys(t.g).forEach(function (ev) { if (t.g[ev]) rec.g[ev] = t.g[ev]; else delete rec.g[ev]; });
    if (Object.keys(t.gr).length) rec.gr = Object.assign(rec.gr || {}, t.gr);
    return rec;
  }
