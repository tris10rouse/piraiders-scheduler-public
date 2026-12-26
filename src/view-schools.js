/* 2.126.1 (R-151, 2982): LOGO keeps each school logo in this browser until Drive changes it (checked every 6 hours); Reload logos. */
/* PiRaiders Scheduler 2.110.0 — Events › Schools (R-125 part 1, decisions 2693–2701, 2713–2720): each school's mascot and Daktronics
 * Shorthand (the scoreboard's logo code), and Print for the scoreboard, the page the operators hold at the stadium. The Schools tab starts
 * with his 21 rows (Core.schoolsSeed). The rules are in core (schoolList, schoolFor, schoolsNew, schoolsThisSeason, schoolPrint,
 * schoolMissingText, schoolPrintHtml, schoolPastePlan, schoolRow). Every change is an ordinary unsaved change (Undo works). The app
 * never makes up a mascot or a code and never rewrites his spelling. Not part of Board only (his Nov 11 note). */
const SCH = {
  hideOpt() { return { hideNoBoard: !App.ui.schNoBoard }; },
  shown(rows) { const h = App.ui.schNoBoard ? {} : C.schoolNoBoard(App.M).keys; return rows.filter(r => !h[r.key]); },
  noBoardBtn() {
    const H = C.schoolNoBoard(App.M); if (!H.sports.length) return '';
    const on = !App.ui.schNoBoard, what = H.sports.join(', ') + (H.count ? ' · ' + plural(H.count, 'school') : '');
    return '<button class="btn sm' + (on ? ' on' : '') + '" data-act="schNoBoard" aria-pressed="' + on + '" data-fid="sch-noboard" title="' + esc((on ? 'Hidden: ' : 'Shown: ') + what + '. No game of ' + (H.sports.length === 1 ? 'this sport' : 'these sports') + ' plays in front of a display.') + '">Hide sports with no display</button>' +
      (on && H.count ? '<span class="muted" data-sch-hidden>' + esc(plural(H.count, 'school') + ' hidden') + '</span>' : '');
  },
  /** R-136 part 2 (decisions 3437–3450): a school's box drawn as a cell you edit in place (CELL, app-base.js): plain text; a click opens
   *  the same box as before, which saves through scField. The cell keeps the box's data-fid (sc-<key>-mascot…), so Fill them in lands in it. */
  cell(s, f, v, label, box, more) {
    const id = f.toLowerCase().replace(/\W+/g, '');
    return CELL.html(box, Object.assign({ fid: 'sc-' + s.key + '-' + id, key: s.key, k: f, text: v, label: label + ', ' + s.name, table: 'Schools', cls: 'sc-c sc-c-' + id }, more || {}));
  },
  /** Q-023 part 1 (rows 8 and 9): a school's two colours as swatches (a blank one dashed); a click opens Colours… (pick or paste). A colour
   *  is only ever #RRGGBB here (C.colourHex), so it is safe in a style. The words say the colours, so a swatch is never colour alone. */
  swatches(s, ro) {
    const c = C.schoolColours(s), sw = v => '<span class="sc-sw' + (v ? '' : ' none') + '"' + (v ? ' style="background:' + C.colourHex(v) + '"' : '') + '></span>';
    const say = c.length ? s.name + ' colours: ' + c.join(' and ') : s.name + ': no colours yet';
    const inner = sw(s.primary) + sw(s.secondary);
    return ro ? '<span class="sc-sws" title="' + esc(say) + '" role="img" aria-label="' + esc(say) + '">' + inner + '</span>'
      : '<button class="sc-sws" data-act="scColours" data-key="' + esc(s.key) + '" data-fid="sc-' + esc(s.key) + '-colours" aria-label="' + esc(say + '. Change colours…') + '" title="' + esc(c.length ? c.join(' · ') + ': change' : 'Add colours') + '">' + inner + '</button>';
  },
  /** On a row with nothing typed yet: take an event the app didn't spot off the list. */
  notBtn(s, ro) {
    return ro || s.mascot || s.code ? '' : '<button class="btn sm" data-act="scNotSchool" data-key="' + esc(s.key) + '" data-fid="sc-not-' + esc(s.key) + '" title="An event, not a school: takes it off the list, the print and the logo search. You can bring it back below the list.">Not a school</button>';
  },
  /** Under every view: the rows set aside as events (Alumni Game, a meet), each with its way back. */
  aside(M, ro) {
    const list = M.schoolsAside.slice().sort((a, b) => a.name.localeCompare(b.name)); if (!list.length) return '';
    return '<section class="panel" data-sc-aside><div class="panel-b stack" style="gap:8px"><b>Not schools (' + list.length + ')</b><div class="muted">Events the schedule lists where an opponent goes. They stay off the list, the print and the logo search.</div>' +
      list.map(s => '<div class="row" data-sc-aside-row="' + esc(s.key) + '"><span class="grow">' + esc(s.name) + '</span>' + (ro ? '' : '<button class="btn sm" data-act="scIsSchool" data-key="' + esc(s.key) + '" data-fid="sc-is-' + esc(s.key) + '" aria-label="' + esc('It’s a school: ' + s.name) + '">It’s a school</button>') + '</div>').join('') + '</div></section>';
  },
  mark(key, yes) {
    const r = Store.get('Schools', key); if (!r || App.readOnly()) return;
    Store.commit((yes ? 'It’s a school: ' : 'Not a school: ') + r.School, tx => tx.patch('Schools', key, { Notes: C.schoolAnswerNotes(r.Notes, yes), 'Updated At': App.now() }));
    UI.toast(r.School + (yes ? ' is back on the list.' : ' is off the list. It’s under Not schools, below.'), '', 6000, { label: 'Undo', run: () => Store.undoStep() });
  },
  /** A school's line on the list. */
  row(s, on, ro) {
    const dis = ro ? ' disabled' : '', need = C.schoolNeeds(s);
    const box = (f, v, label, w, extra, more) => SCH.cell(s, f, v, label, '<input class="inp sm sc-' + f.toLowerCase().replace(/\W+/g, '') + '" value="' + esc(v) + '" data-change="scField" data-key="' + esc(s.key) + '" data-k="' + esc(f) + '" aria-label="' + esc(s.name + ': ' + label) + '"' + (w ? ' style="width:' + w + '"' : '') + (extra || '') + '>', more);
    const newYear = /^new this year/i.test(s.notes) && need.length;
    return '<tr data-sc-row="' + esc(s.key) + '"' + (s.active ? '' : ' class="off"') + '>' +
      '<td><div class="sc-name">' + SCH.logoBtn(s, ro) + box('School', s.name, 'School', '', ' maxlength="60"', { bold: true }) + '</div><div class="sc-sub">' + (on[s.key] ? '<span class="muted">● on this season’s games</span>' : '') + (newYear ? tag('New this year', 'warn') : '') + LF.tag(s) + SCH.notBtn(s, ro) + '</div></td>' +
      '<td>' + box('Mascot', s.mascot, 'Mascot', '', ' maxlength="60"' + (s.mascot ? '' : ' placeholder="Type the mascot"'), { need: s.active }) + '</td>' +
      '<td>' + box('Shorthand', s.code, 'Shorthand', '7.5em', ' maxlength="12" spellcheck="false" autocapitalize="characters"' + (s.code ? '' : ' placeholder="Type it"'), { need: s.active }) + '</td>' +
      '<td>' + SCH.swatches(s, ro) + '</td>' +
      '<td>' + box('Also Called', s.also.join('; '), 'Also called', '', ' maxlength="120" title="Other spellings a schedule uses, ; between"') + '</td>' +
      '<td><label class="check" title="Off: kept on the list but left off the print"><input type="checkbox" data-change="scActive" data-key="' + esc(s.key) + '"' + (s.active ? ' checked' : '') + ' data-fid="sc-' + esc(s.key) + '-active"' + dis + '><span>On the print</span></label></td>' +
      '<td>' + (ro ? '' : '<button class="icon-btn" data-act="scDel" data-key="' + esc(s.key) + '" aria-label="' + esc('Remove ' + s.name) + '" title="Remove school (Undo brings it back)" data-fid="sc-' + esc(s.key) + '-del">' + icon('minus') + '</button>') + '</td></tr>';
  },
  /** The strip on top: schools on this season's games that aren't on the list (Add them), and schools that can't print yet. */
  strip(M, ro) {
    const fresh = C.schoolsNew(M, SCH.hideOpt()), missing = C.schoolPrint(M, SCH.printFor().o).missing, hid = missing.length - SCH.shown(missing).length, out = [];
    if (fresh.length) out.push('<div class="note warn row" data-sc-new><span class="grow"><b>' + esc(plural(fresh.length, 'school') + ' on this season’s games ' + (fresh.length === 1 ? 'isn’t' : 'aren’t') + ' on the list:') + '</b> ' +
      esc(fresh.map(f => f.from ? f.name + ' (the schedule says “' + f.from + '”)' : f.name).join(', ')) + '. ' + (fresh.length === 1 ? 'It comes' : 'They come') + ' in with a blank Mascot and Shorthand for you to type.</span>' +
      (ro ? '' : '<button class="btn sm" data-act="scAddNew" data-fid="sc-add-new">Add ' + (fresh.length === 1 ? 'it' : 'them') + '</button>') + '</div>');
    if (missing.length) out.push('<div class="note warn row" data-sc-missing><span class="grow">' + esc(C.schoolMissingText(missing).join(' ') + (hid ? ' ' + (hid === 1 ? 'One is' : hid + ' are') + ' hidden by Hide sports with no display but still on the print.' : '')) + '</span>' +
      (ro ? '' : '<button class="btn sm" data-act="scFill" data-fid="sc-fill">Fill ' + (missing.length === 1 ? 'it' : 'them') + ' in</button>') + '</div>');
    return out.join('') + LF.strip(M, ro);
  },
  list(noFind) {
    const M = App.M, ro = App.readOnly(), on = C.schoolsThisSeason(M);
    const all = SCH.shown(M.schools).sort((a, b) => a.name.toLowerCase().localeCompare(b.name.toLowerCase()) || a.key.localeCompare(b.key));
    const btns = n => SCH.btns(n);
    const body = all.length ? '<div class="scroll-x" data-find-scope="schools"><table class="tbl sc-tbl"><thead><tr><th>School</th><th>Mascot</th><th>Shorthand</th><th>Colours</th><th>Also called</th><th>Print</th><th><span class="sr">Remove</span></th></tr></thead><tbody>' +
      all.map(s => this.row(s, on, ro)).join('') + '</tbody></table></div>'
      : '<div class="empty">No schools yet. Add one, or paste your list with Paste rows….</div>';
    return '<section class="panel" data-sc-section><div class="panel-b stack" style="gap:8px"><div class="row" style="gap:8px;flex-wrap:wrap"><b>' + esc(plural(all.length, 'school')) + '</b><span class="grow"></span>' + btns('') + (noFind ? '' : FIND.box('schools', 'a school')) + '</div>' + body + btns('-2') +
      '<div class="note" style="font-size:13px"><b>Shorthand</b> is the school’s logo code on the Daktronics display. <b>Also called</b> is how a schedule may spell it (Flower Mound, Pearce, High): a game’s opponent matches a school only by its whole name or one of these, so Garland never matches North Garland. The print lists every school with a mascot and a Shorthand, A to Z, on half a Letter page (print 2 per sheet, landscape).</div></div></section>';
  },
  /** Add a school…, Paste rows…, Import logos from Drive…, Find logos online…, Reload logos, Organize logos…, Download all logos (n: '' on top, '-2' under the list). */
  btns(n) {
    const M = App.M, ro = App.readOnly();
    return ro ? '' : '<span class="sc-btns' + (n ? ' sc-foot' : ' sc-top') + '"><button class="btn sm" data-act="scAdd" data-fid="sc-add' + esc(n) + '">' + icon('plus', 'ico-sm') + 'Add a school…</button><button class="btn sm" data-act="scPaste" data-fid="sc-paste' + esc(n) + '">Paste rows…</button>' +
      '<button class="btn sm" data-act="scLogoImport" data-fid="sc-logo-import' + esc(n) + '" title="Link each school to its logo in your Drive folder: pictures named by the Shorthand (HEB.png) or the school (Royse City Logo.png), checked before anything links">' + icon('drive', 'ico-sm') + 'Import logos from Drive…</button>' +
      '<button class="btn sm" data-act="lfOpen" data-fid="lf-open' + esc(n) + '" title="Look for each school’s logo online: the Texas HS Logo Project first, then the school’s own sites. The most it can cost shows before it starts.">' + icon('search', 'ico-sm') + 'Find logos online…</button>' +
      (M.schools.some(s => (C.schoolLogo(s) || {}).id) ? '<button class="btn sm" data-act="scLogoReload" data-fid="sc-logo-reload' + esc(n) + '" title="Read every school’s logo from Drive again now. The app keeps the pictures in this browser and checks Drive for changed ones every 6 hours.">' + icon('refresh', 'ico-sm') + 'Reload logos</button>' : '') +
      (M.schools.some(s => C.schoolLogo(s) || C.girlsLogo(s)) ? '<button class="btn sm" data-act="loOpen" data-fid="lo-open' + esc(n) + '" title="Put every school’s logo in one Drive folder, named by its school, mascot and Shorthand. You see the list before anything moves.">' + icon('drive', 'ico-sm') + 'Organize logos…</button>' +
        '<button class="btn sm" data-act="loZip" data-fid="lo-zip' + esc(n) + '" title="One zip of every school’s logo, named by its Shorthand (HEB.png)">' + icon('down', 'ico-sm') + 'Download all logos</button>' : '') + LORG.link() + '</span>';  // on a phone they sit under the list (5-second test)
  },
  /** R-158 part 3a: what the print is for: the picked board or sport, else every school. */
  printFor() {
    const st = SCH.state(), ch = SCH.printChoice();
    if (ch) return SCH.printFrom(ch.id === 'all' ? null : C.schoolGroup(App.M, ch.id));
    return SCH.printFrom(st.group && st.group.kind !== 'none' ? st.group : null);
  },
  printChoice() { const id = App.ui.schPrintFor; return id ? C.schoolPrintChoices(App.M, SCH.hideOpt()).find(c => c.id === id) || null : null; },
  printSel(pf) {
    const list = C.schoolPrintChoices(App.M, SCH.hideOpt()), cur = pf.id, grp = name => list.filter(c => c.group === name).map(c => opt(c.id, c.label, cur)).join('');
    const og = (name, inner) => inner ? '<optgroup label="' + esc(name) + '">' + inner + '</optgroup>' : '';
    return '<label class="sr" for="scPrintFor">What to print</label><select id="scPrintFor" class="sel" data-change="scPrintFor" data-fid="sc-print-for" title="Which venue’s display (or sport) the print is for">' +
      opt('all', 'Every school', cur) + og('Venues', grp('Venues')) + og('Sports', grp('Sports')) + '</select>';
  },
  printFrom(g) {
    if (g && g.kind === 'board') return { id: g.id, o: { board: g.key }, label: 'Print for the ' + g.name, title: 'Half a Letter page for the operators at ' + (g.venue || g.name) + ': its schools, Mascot, Shorthand, A to Z' };
    if (g && g.kind === 'sport') return { id: g.id, o: { sport: g.key }, label: 'Print for ' + g.name, title: 'Half a Letter page: the schools ' + g.name + ' plays, Mascot, Shorthand, A to Z' };
    return { id: 'all', o: {}, label: 'Print for the display', title: 'Half a Letter page for the display operators: School, Mascot, Shorthand, A to Z' };
  },
  /** Print for the scoreboard (2697–2700): at once when every school is ready; otherwise a window names the rows left off first.
   * R-158 part 3a: for the picked board or sport (its schools only), A to Z and Needs work print every school. */
  print(anyway) {
    const M = App.M, pf = SCH.printFor(), p = C.schoolPrint(M, pf.o);
    if (!p.rows.length) { UI.toast(pf.o.board || pf.o.sport ? 'Nothing to print yet for ' + (p.group ? p.group.name : 'this') + ': its schools need a Mascot and a Shorthand first.' : 'Nothing to print yet: every school needs a Mascot and a Shorthand first.', 'err'); return; }
    if (p.missing.length && !anyway) {
      UI.modal('<div class="modal-h"><div class="modal-t">' + esc(pf.label) + '</div><button class="icon-btn" data-act="closeModal" aria-label="Close">' + icon('x') + '</button></div>' +
        '<div class="modal-b stack" data-sc-print-check><div class="note warn">' + C.schoolMissingText(p.missing).map(t => '<div>' + esc(t) + '</div>').join('') + '</div>' +
        '<div>The print will have the other ' + esc(plural(p.rows.length, 'school')) + '. Fill the blanks in first, or print without them.</div></div>' +
        '<div class="modal-f"><button class="btn" data-act="scFill" data-fid="sc-print-fix">Fill them in</button><span class="grow"></span><button class="btn" data-act="closeModal">Cancel</button><button class="btn primary" data-act="scPrintGo" data-fid="sc-print-go">Print ' + esc(plural(p.rows.length, 'school')) + '</button></div>');
      return;
    }
    UI.closeModal();
    FILES.printHtml(C.schoolPrintHtml(M, Object.assign({ now: App.now() }, pf.o)));
  },
  /* ---- R-158 part 3a (R-157 part 2): Show by Board · Sport · A to Z · Needs work. Two panes like Library › Media: the boards (sports,
   * needs) on the left, the picked one's schools on the right. What he picks is kept this visit (App.ui.schShow, schPick, schChip). */
  NEEDS_ICON: { logo: 'image', code: 'rows', mascot: 'edit', found: 'check' },
  /** { show, pick, group (a board or sport group, or null), B (schoolBoards), N (schoolNeedsWork, Needs work only) }. */
  state() {
    const M = App.M, ui = App.ui, B = C.schoolBoards(M, SCH.hideOpt());
    if (!ui.schShow || !C.SCHOOL_SHOWS.some(s => s[0] === ui.schShow)) {
      const d = C.schoolPickDefault(M); ui.schShow = d === 'az' ? 'az' : 'board'; if (d !== 'az') ui.schPick = d;
    }
    const show = ui.schShow; let pick = ui.schPick || '', group = null, N = null;
    if (show === 'board') {
      const list = B.boards.concat(B.none ? [B.none] : []);
      group = list.find(g => g.id === pick) || list.find(g => g.id === C.schoolPickDefault(M)) || list[0] || null;
    } else if (show === 'sport') {
      group = B.sports.find(g => g.id === pick) || B.sports[0] || null;
    } else if (show === 'needs') {
      N = C.schoolNeedsWork(M, SCH.hideOpt());
      if (!N.groups.some(g => g.id === pick)) pick = (N.groups.find(g => g.schools.length) || N.groups[0]).id;
    }
    if (group) pick = group.id;
    ui.schPick = pick;
    return { show, pick, group, B, N };
  },
  /** One line on the left: a board, a sport, No board, or a Needs work group. */
  item(o) {
    return '<div class="ev-wrap" data-find-row="1" data-find-text="' + esc([o.name, o.sub].concat(o.names || []).join(' ')) + '"><button class="ev-item lib-item' + (o.on ? ' on' : '') + '" data-act="schPick" data-id="' + esc(o.id) + '" data-sch-item="' + esc(o.id) + '" aria-current="' + (o.on ? 'true' : 'false') + '">' +
      '<span class="tl-date lib-ico">' + icon(o.icon, 'ico-sm') + '</span><span style="min-width:0"><span class="tl-name">' + esc(o.name) + '</span><span class="muted lib-isub">' + esc(o.sub) + '</span></span>' +
      (o.status ? tag(o.status, o.level) : '<span></span>') + '</button></div>';
  },
  left(st) {
    const sec = (title, items) => items.length ? '<div class="lib-lg" data-find-group><div class="lib-lgh muted">' + esc(title) + '</div>' + items.join('') + '</div>' : '';
    const gi = g => SCH.item({ id: g.id, on: g.id === st.pick, name: g.name, icon: g.kind === 'none' ? 'info' : g.kind === 'sport' ? 'cal' : 'board', sub: (g.kind === 'board' ? g.chips.map(c => c.label).join(', ') || 'No games yet' : g.kind === 'sport' ? g.sub : 'Places with no display') + ' · ' + plural(g.schools.length, 'school'),
      status: g.status, level: g.status === 'Ready' ? 'ok' : g.status === 'No games yet' ? 'outline' : 'warn', names: g.schools.map(x => x.name) });
    if (st.show === 'board') return sec('Displays', st.B.boards.map(gi)) + sec('Other', st.B.none ? [gi(st.B.none)] : []) || '<div class="empty">No displays yet. Add a playback system in Settings › General › Playback Systems.</div>';
    if (st.show === 'sport') return sec('Sports', st.B.sports.map(gi)) || '<div class="empty">No games with an opponent this season yet.</div>';
    const ni = g => SCH.item({ id: g.id, on: g.id === st.pick, name: g.label, icon: SCH.NEEDS_ICON[g.id] || 'warn', sub: g.id === 'found' ? 'Logos the app found online · check them' : plural(g.schools.length, 'school'),
      status: String(g.schools.length), level: g.schools.length ? (g.id === 'found' ? 'outline' : 'warn') : 'ok', names: g.schools.map(x => x.name) });
    return sec('Needs work', st.N.groups.filter(g => g.id !== 'found').map(ni)) + sec('Recently', st.N.groups.filter(g => g.id === 'found').map(ni));
  },
  /** The right pane for a board or sport: its head, the chips (a board's sports, a sport's boards), the schools with Plays here and Next game. */
  pane(st) {
    const M = App.M, ro = App.readOnly(), g = st.group, back = SCH.back(st);
    if (!g) return '<section class="panel lib-pane"><div class="panel-b">' + back + '<div class="empty">Pick a display on the left.</div></div></section>';
    const chipOk = g.chips.some(c => c.label === App.ui.schChip), chip = chipOk ? App.ui.schChip : 'all';
    const chips = g.chips.length > 1 ? '<div data-sch-chips>' + UI.rangeSeg('schChip', 'schChip', chip, [['all', 'All ' + g.schools.length]].concat(g.chips.map(c => [c.label, c.label + ' ' + c.count])), g.kind === 'board' ? 'Sport' : 'Display') + '</div>' : '';
    const list = g.schools.filter(x => chip === 'all' || x.plays.indexOf(chip) >= 0);
    const box = (s, f, label, w) => SCH.cell(s, f, f === 'Mascot' ? s.mascot : s.code, label, '<input class="inp sm sc-' + f.toLowerCase() + '" value="' + esc(f === 'Mascot' ? s.mascot : s.code) + '" data-change="scField" data-key="' + esc(s.key) + '" data-k="' + esc(f) + '" aria-label="' + esc(s.name + ': ' + label) + '" maxlength="' + (f === 'Mascot' ? 60 : 12) + '"' + (w ? ' style="width:' + w + '"' : '') + ((f === 'Mascot' ? s.mascot : s.code) ? '' : ' placeholder="Type it"') + (f === 'Shorthand' ? ' spellcheck="false" autocapitalize="characters"' : '') + '>', { need: s.active });
    const row = x => {
      const s = x.key ? M.schoolByKey[x.key] : null, next = x.next ? C.fmtDate(x.next, { weekday: true }) : '—';
      if (!s) return '<tr data-sch-new><td><div class="sc-name"><span class="sc-logo">?</span><b>' + esc(x.name) + '</b></div><div class="sc-sub">' + tag('Not on the list', 'warn') + '</div></td><td colspan="3" class="muted">Add it with Add them, above</td><td>' + esc(x.plays.join(', ')) + '</td><td>' + esc(next) + '</td></tr>';
      return '<tr data-sc-row="' + esc(s.key) + '"' + (s.active ? '' : ' class="off"') + '><td><div class="sc-name">' + SCH.logoBtn(s, ro) + '<b>' + esc(s.name) + '</b></div><div class="sc-sub">' + (x.ours ? tag('our school', 'outline') : '') + (/^new this year/i.test(s.notes) && x.need.length ? tag('New this year', 'warn') : '') + LF.tag(s) + (x.ours ? '' : SCH.notBtn(s, ro)) +
        (s.also.length ? '<span class="muted">Also called: ' + esc(s.also.join('; ')) + '</span>' : '') + '</div></td><td>' + box(s, 'Mascot', 'Mascot') + '</td><td>' + box(s, 'Shorthand', 'Shorthand', '7.5em') + '</td><td>' + SCH.swatches(s, ro) + '</td><td>' + esc(x.plays.join(', ')) + '</td><td>' + esc(next) + '</td></tr>';
    };
    const body = list.length ? '<div class="scroll-x" data-find-scope="schools"><table class="tbl sc-tbl" data-sch-table><thead><tr><th>School</th><th>Mascot</th><th>Shorthand</th><th>Colours</th><th>' + (g.kind === 'sport' ? 'Display' : 'Plays here') + '</th><th>Next game</th></tr></thead><tbody>' + list.map(row).join('') + '</tbody></table></div>'
      : '<div class="empty">' + (g.kind === 'board' ? 'No games on this display this season yet.' : 'No schools here yet.') + '</div>';
    return '<section class="panel lib-pane' + (App.tmp.schSwap ? ' lib-swap' : '') + '" data-sch-pane="' + esc(g.id) + '"><div class="panel-b stack" style="gap:12px">' + back +
      '<div class="lib-ph"><div class="lib-ph-t"><h2 class="lib-h2">' + esc(g.name) + '</h2><span class="muted">' + esc(g.sub) + '</span></div></div>' + chips + body + SCH.btns('-2') + '</div></section>';
  },
  /** The right pane for a Needs work group: each school with its one fix (a logo, a Shorthand box, a Mascot box; Found online: check it). */
  needsPane(st) {
    const M = App.M, ro = App.readOnly(), g = st.N.groups.find(x => x.id === st.pick), back = SCH.back(st);
    const fix = s => {
      if (g.id === 'code' || g.id === 'mascot') { const f = g.id === 'code' ? 'Shorthand' : 'Mascot'; return SCH.cell(s, f, '', f, '<input class="inp sm" value="" data-change="scField" data-key="' + esc(s.key) + '" data-k="' + esc(f) + '" aria-label="' + esc(s.name + ': ' + f) + '" maxlength="' + (f === 'Mascot' ? 60 : 12) + '" placeholder="Type the ' + (f === 'Mascot' ? 'mascot' : 'code') + '"' + (f === 'Shorthand' ? ' style="width:7.5em" spellcheck="false" autocapitalize="characters"' : '') + '>', { need: true }); }
      return ro ? '' : '<button class="btn sm" data-act="scLogo" data-key="' + esc(s.key) + '" data-fid="sch-fix-' + esc(s.key) + '">' + (g.id === 'found' ? 'Check the logo…' : 'Pick a logo…') + '</button>';
    };
    const rows = g.schools.map(x => { const s = M.schoolByKey[x.key]; return s ? '<tr data-sc-row="' + esc(s.key) + '"><td><div class="sc-name">' + SCH.logoBtn(s, ro) + '<b>' + esc(s.name) + '</b></div><div class="sc-sub">' + (s.mascot ? '<span class="muted">' + esc(s.mascot) + '</span>' : '') + LF.tag(s) + SCH.notBtn(s, ro) + '</div></td><td>' + esc(x.boards.join(', ') || '—') + '</td><td>' + esc(x.next ? C.fmtDate(x.next, { weekday: true }) : 'No game to come') + '</td><td class="sch-fix">' + fix(s) + '</td></tr>' : ''; }).join('');
    const sub = g.id === 'found' ? 'Logos the app linked from online: check each one' : g.schools.length ? 'Soonest game first' : 'Nothing here: every school has one.';
    return '<section class="panel lib-pane' + (App.tmp.schSwap ? ' lib-swap' : '') + '" data-sch-pane="' + esc(g.id) + '"><div class="panel-b stack" style="gap:12px">' + back +
      '<div class="lib-ph"><div class="lib-ph-t"><h2 class="lib-h2">' + esc(g.label) + '</h2><span class="muted">' + esc(sub) + '</span></div></div>' +
      (rows ? '<div class="scroll-x" data-find-scope="schools"><table class="tbl sc-tbl" data-sch-table><thead><tr><th>School</th><th>Displays</th><th>Next game</th><th><span class="sr">Fix</span></th></tr></thead><tbody>' + rows + '</tbody></table></div>'
        : '<div class="empty">' + (g.id === 'found' ? 'Logos the app finds online show up here to check, with a Found online mark.' : 'Nothing to do here.') + '</div>') + '</div></section>';
  },
  /** On a phone: back to the list, a real button that names it (5-second test: a thin "‹ Schools" link was missed 4 of 4). */
  back(st) {
    const to = st.show === 'sport' ? 'All sports' : st.show === 'needs' ? 'Needs work' : 'All displays';
    return '<button class="btn sm lib-back sch-back" data-act="schBack" data-fid="sch-back">' + icon('left', 'ico-sm') + esc(to) + '</button>';
  },
  /** The line under the strip: what the pick means. */
  lead(st) {
    const g = st.group;
    if (st.show === 'needs') { const n = st.N.count, by = st.N.groups.filter(x => x.id !== 'found' && x.schools.length).map(x => x.schools.length + ' ' + ({ logo: x.schools.length === 1 ? 'logo' : 'logos', code: x.schools.length === 1 ? 'Shorthand code' : 'Shorthand codes', mascot: x.schools.length === 1 ? 'mascot' : 'mascots' })[x.id]); return n ? plural(n, 'school') + ' ' + (n === 1 ? 'needs' : 'need') + ' work: ' + by.join(', ') + ' to fill. The games coming soonest are first.' : 'Every school has a logo, a Shorthand code and a mascot.'; }
    if (st.show === 'az') return 'Every school A to Z, ● beside this season’s opponents.';
    if (!g) return st.show === 'board' ? 'No displays yet: add a playback system in Settings › General › Playback Systems, or show the schools A to Z.' : 'No games with an opponent this season yet.';
    const nx = g.schools.map(x => x.next).filter(Boolean).sort()[0], left = g.toFill || C.schoolPrint(App.M, SCH.printFrom(g.kind === 'none' ? null : g).o).missing.length;
    return (nx ? 'Next game ' + (g.kind === 'board' ? 'on the ' : 'of ') + g.name + ': ' + C.fmtDate(nx, { weekday: true }) + '. ' : g.name + ': ') + (g.toAdd ? plural(g.toAdd, 'school') + ' to add' + (g.toFill ? ', ' + g.toFill + ' to fill' : '') + '.' : left ? plural(left, 'school') + ' to fill in before the print.' : g.schools.length ? (nx ? 'Every' : 'every') + ' school is ready to print.' : 'no games this season yet.') + ' Pick a ' + (st.show === 'board' ? 'display' : 'sport') + ' to see its schools.';
  }
};
Views['e-schools'] = {
  render() {
    const M = App.M, ro = App.readOnly(), st = SCH.state(), pf = SCH.printFor();
    const clean = ro || !M.schools.length ? '' : '<button class="btn" data-act="scnOpen" data-fid="scn-open" title="Claude suggests fixes to the names the import wrote, schools on the list twice, blank mascots and Shorthand codes to try. You tick what to change.">' + icon('spark', 'ico-sm') + 'Clean up names with Claude…</button>';  // R-158 part 2 (3076)
    const main = '<button class="btn primary" data-act="scPrint" data-fid="sc-print" title="' + esc(pf.title) + '">' + icon('print', 'ico-sm') + esc(pf.label) + '</button>';
    const seg = '<div data-sch-by>' + UI.rangeSeg('schShow', 'schShow', st.show, C.SCHOOL_SHOWS, 'Show by') + '</div>';
    const by = '<div class="row sch-by" style="gap:8px;flex-wrap:wrap;align-items:center"><span class="muted">Show by</span>' + seg + SCH.noBoardBtn() + '<span class="grow"></span>' + FIND.box('schools', 'a school') + '</div>';
    const open = App.ui.schOpen ? ' lib-open' : '';
    const body = st.show === 'az' ? SCH.list(true)
      : '<div class="split lib-split' + open + '" data-sch><section class="panel ev-panel lib-left" style="flex:1 1 340px;max-width:100%;overflow:hidden"><div class="ev-list" data-keep="schlist" data-find-scope="schools">' + SCH.left(st) + '</div></section>' +
        '<div class="lib-right" style="flex:999 1 620px;min-width:0">' + (st.show === 'needs' ? SCH.needsPane(st) : SCH.pane(st)) + '</div></div>';
    return '<div class="ds lib-page"><div class="page-head"><h1 class="page-title">Schools</h1><span class="grow"></span>' + clean + '<span class="row sc-print-for" style="gap:8px">' + SCH.printSel(pf) + main + '</span></div>' +
      SCH.strip(M, ro) + '<p class="set-lead lib-lead" data-sch-lead>' + esc(SCH.lead(st)) + '</p>' + by +
      (ro || !M.schools.length ? '' : '<p class="stu-edit" data-cell-hint><b>' + (st.show === 'az' ? 'Click a name, mascot or Shorthand to change it.' : st.show === 'needs' ? 'Click a blank to type it in.' : 'Click a mascot or Shorthand to change it.') + '</b> Enter keeps it, Esc puts it back. <span class="cell-add">Add</span> marks what the print still needs.</p>') +  // R-136 part 2: the 5-second test (0/4 without it)
      body + SCH.aside(M, ro) + '</div>';
  },
  after() { App.tmp.schSwap = false; }
};
Object.assign(Act, {
  scPrint() { SCH.print(false); },
  scPrintGo() { SCH.print(true); },
  scPrintFor(el) { App.ui.schPrintFor = el.value; UI.render(); const s = $('[data-fid="sc-print-for"]'); if (s) s.focus(); },
  /** A box on a school's line: School, Mascot, Shorthand or Also called. A school needs its name; a name another school has is refused. */
  scField(el) {
    const key = el.dataset.key, k = el.dataset.k, cur = Store.get('Schools', key); if (!cur) return;
    const R = C.schoolRow({ school: el.value, mascot: el.value, code: el.value });
    const v = k === 'School' ? R.School : k === 'Mascot' ? R.Mascot : k === 'Shorthand' ? R.Shorthand
      : String(el.value || '').split(/\s*;\s*/).map(x => x.replace(/\s+/g, ' ').trim()).filter(Boolean).join('; ').slice(0, 120);
    if (String(cur[k] || '') === v) { el.value = v; return; }
    if (k === 'School') {
      if (!v) { el.value = cur.School; UI.toast('A school needs its name. Remove it with − instead.', 'err'); return; }
      const other = C.schoolFor(App.M, v);
      if (other && other.key !== key) { el.value = cur.School; UI.toast('Already on the list: ' + other.name + '.', 'err'); return; }
    }
    if (k === 'Also Called') {  // bug-check: a spelling another school already answers to would make that school's games match neither
      const clash = v.split('; ').map(a => ({ a, s: C.schoolFor(App.M, a) })).find(x => x.s && x.s.key !== key);
      if (clash) { el.value = String(cur['Also Called'] || ''); UI.toast(clash.a + ' already means ' + clash.s.name + '. Take it off ' + clash.s.name + ' first.', 'err'); return; }
    }
    Store.commit('School ' + (k === 'School' ? 'name' : k.toLowerCase()) + ': ' + (cur.School || '') + (v ? ' → ' + v : ' (blank)'), tx => tx.patch('Schools', key, { [k]: v, 'Updated At': App.now() }));
    if (k === 'Shorthand' && v) {
      const twin = App.M.schools.find(s => s.key !== key && s.code.toLowerCase() === v.toLowerCase());
      if (twin) UI.toast(twin.name + ' has the Shorthand ' + v + ' too. The operators read one code per school.', '', 8000);
    }
  },
  /** Q-023 part 1 (row 8): Colours… for one school: Primary and Secondary, each picked with the browser's colour picker or pasted as
   *  #C8102E; a blank box is no colour. Save colours saves both as one change (Undo works). */
  scColours(el) {
    const s = App.M.schoolByKey[el.dataset.key]; if (!s || App.readOnly()) return;
    App.tmp.scCol = { key: s.key, from: el.dataset.fid };
    const line = (k, label, v) => '<div class="row sc-col-line" style="gap:8px;align-items:center" data-sc-col-line="' + esc(k) + '"><span class="sc-col-l">' + esc(label) + '</span>' +
      '<input type="color" class="sc-col-pick" value="' + esc(v || '#000000') + '" data-input="scColPick" data-k="' + esc(k) + '" aria-label="' + esc(label + ' colour: pick') + '" data-fid="' + esc('sc-col-' + k + '-pick') + '">' +
      '<input class="inp sm" value="' + esc(v) + '" data-input="scColHex" data-k="' + esc(k) + '" maxlength="7" spellcheck="false" placeholder="#C8102E" aria-label="' + esc(label + ' colour: type or paste it') + '" data-fid="' + esc('sc-col-' + k + '-hex') + '" style="width:7.5em">' +
      '<button class="btn sm" data-act="scColClear" data-k="' + esc(k) + '" data-fid="' + esc('sc-col-' + k + '-clear') + '">Clear</button></div>';
    UI.modal('<div class="modal-h"><div class="modal-t">' + esc(s.name + '’s colours') + '</div><button class="icon-btn" data-act="closeModal" aria-label="Close">' + icon('x') + '</button></div>' +
      '<div class="modal-b stack" data-sc-colours><div>Pick each colour, or paste its code (like #C8102E). They show next to the Shorthand here and on the display print.</div>' +
      line('primary', 'Primary', s.primary) + line('secondary', 'Secondary', s.secondary) + '<div class="muted" data-sc-col-why aria-live="polite"></div></div>' +
      '<div class="modal-f"><span class="grow"></span><button class="btn" data-act="closeModal">Cancel</button><button class="btn primary" data-act="scColGo" data-fid="sc-col-go">Save colours</button></div>', { sticky: true });
    const f = $('#overlay [data-fid="sc-col-primary-hex"]'); if (f) f.focus();
  },
  /** The picker sets the code box; a full code in the box sets the picker. */
  scColPick(el) { const h = $('#overlay [data-fid="sc-col-' + H.css(el.dataset.k) + '-hex"]'); if (h) h.value = C.colourHex(el.value); SCH.colWhy(''); },
  scColHex(el) { const v = C.colourHex(el.value), p = $('#overlay [data-fid="sc-col-' + H.css(el.dataset.k) + '-pick"]'); if (v && p) p.value = v.toLowerCase(); SCH.colWhy(''); },
  scColClear(el) { const h = $('#overlay [data-fid="sc-col-' + H.css(el.dataset.k) + '-hex"]'); if (h) { h.value = ''; h.focus(); } SCH.colWhy(''); },
  scColGo() {
    const t = App.tmp.scCol, cur = t && Store.get('Schools', t.key); if (!cur) { UI.closeModal(); return; }
    const raw = k => String((($('#overlay [data-fid="sc-col-' + H.css(k) + '-hex"]') || {}).value) || '').trim();
    const bad = ['primary', 'secondary'].filter(k => raw(k) && !C.colourHex(raw(k)));
    if (bad.length) { SCH.colWhy((bad[0] === 'primary' ? 'Primary' : 'Secondary') + ' isn’t a colour code: type # and 6 letters or digits, like #C8102E, or pick it.'); const f = $('#overlay [data-fid="sc-col-' + H.css(bad[0]) + '-hex"]'); if (f) f.focus(); return; }
    const p = C.colourHex(raw('primary')), q = C.colourHex(raw('secondary'));
    delete App.tmp.scCol; UI.closeModal();
    if (C.colourHex(cur['Primary Colour']) === p && C.colourHex(cur['Secondary Colour']) === q) return;
    Store.commit('School colours: ' + (cur.School || '') + ([p, q].filter(Boolean).length ? ' → ' + [p, q].filter(Boolean).join(', ') : ' (none)'), tx => tx.patch('Schools', t.key, { 'Primary Colour': p, 'Secondary Colour': q, 'Updated At': App.now() }));
    const b = t.from && $('[data-fid="' + cssv(t.from) + '"]'); if (b) b.focus();
  },
  scActive(el) {
    const cur = Store.get('Schools', el.dataset.key); if (!cur) return;
    Store.commit('School ' + (el.checked ? 'on' : 'off') + ' the print: ' + cur.School, tx => tx.patch('Schools', el.dataset.key, { Active: !!el.checked, 'Updated At': App.now() }));
  },
  scNotSchool(el) { SCH.mark(el.dataset.key, false); },
  scIsSchool(el) { SCH.mark(el.dataset.key, true); },
  scDel(el) {
    const r = Store.get('Schools', el.dataset.key); if (!r) return;
    Store.commit('Remove school: ' + r.School, tx => tx.del('Schools', el.dataset.key));
    UI.toast('Removed ' + r.School + '. Undo brings it back.', '', 6000, { label: 'Undo', run: () => Store.undoStep() });
  },
  /** Add them (2696): each school on this season's games that isn't on the list, with a blank Mascot and Shorthand, marked New this year. */
  scAddNew() {
    const fresh = C.schoolsNew(App.M, SCH.hideOpt()); if (!fresh.length || App.readOnly()) return;
    const used = [], keys = fresh.map(() => { const key = H.newKey('Schools', used); used.push(key); return key; }), rows = C.schoolsNewRows(App.M, keys, App.now(), SCH.hideOpt());  // R-158 part 2: tidy names; a Lady spelling kept as Also called
    Store.commit('Add ' + plural(rows.length, 'school') + ' from this season’s games', tx => rows.forEach(r => tx.put('Schools', r)));
    UI.toast('Added ' + rows.map(r => r.School).join(', ') + '. Type each one’s Mascot and Shorthand.', '', 6000, { label: 'Undo', run: () => Store.undoStep() });
    Act.scFill();
  },
  /** The cursor to the first blank Mascot or Shorthand (A to Z). R-158 part 3a: of the picked board or sport when the print is for it;
   * a school the screen doesn't show opens A to Z first. */
  scFill() {
    UI.closeModal();
    const here = App.ui.tab === 'e-schools', o = here ? SCH.printFor().o : {};
    const m = SCH.shown(C.schoolPrint(App.M, o).missing)[0] || SCH.shown(C.schoolPrint(App.M).missing)[0] || C.schoolPrint(App.M).missing[0]; if (!m) return;
    if (SCH.shown([m]).length === 0) { App.ui.schNoBoard = true; App.persistUI(); }
    const to = '[data-fid="sc-' + cssv(m.key) + '-' + (m.need[0] === 'Mascot' ? 'mascot' : 'shorthand') + '"]';
    if (!here) { UI.goTo({ tab: 'e-schools', ui: { schShow: 'az' }, to }); return; }
    if (!$(to)) App.ui.schShow = 'az';
    if (App.ui.schShow !== 'az' && !App.ui.schOpen) App.ui.schOpen = true;  // bug-check: on a phone the box sits in the closed pane
    UI.render();
    const f = $(to); if (!f) return;
    if (f.classList.contains('cell')) CELL.open(f, { at: 'end', list: false }); else f.focus();  // R-136 part 2 (3445): the cell opens, cursor in it
    f.scrollIntoView({ block: 'center' });
  },
  /** R-158 part 3a: Show by Board · Sport · A to Z · Needs work; a board, sport or group on the left; a chip; ‹ Schools on a phone. */
  schShow(el) { App.ui.schShow = el.dataset.v; App.ui.schPick = ''; App.ui.schPrintFor = ''; App.ui.schChip = 'all'; App.ui.schOpen = false; App.tmp.schSwap = true; UI.render(); const b = $('[data-sch-by] [data-v="' + cssv(App.ui.schShow) + '"]'); if (b) b.focus(); },
  schPick(el) {
    App.tmp.schSwap = App.ui.schPick !== el.dataset.id; App.ui.schPick = el.dataset.id; App.ui.schPrintFor = ''; App.ui.schChip = 'all'; App.ui.schOpen = true; UI.render();
    const narrow = window.matchMedia && window.matchMedia('(max-width: 700px)').matches, t = narrow ? $('[data-fid="sch-back"]') : $('[data-sch-item="' + cssv(el.dataset.id) + '"]'); if (t) t.focus();
  },
  schChip(el) { App.ui.schChip = el.dataset.v; UI.render(); const b = $('[data-sch-chips] [data-v="' + cssv(el.dataset.v) + '"]'); if (b) b.focus(); },
  schNoBoard() { App.ui.schNoBoard = !App.ui.schNoBoard; App.persistUI(); UI.render(); const b = $('[data-fid="sch-noboard"]'); if (b) b.focus(); },
  schBack() { App.ui.schOpen = false; UI.render(); const b = $('[data-sch-item="' + cssv(App.ui.schPick || '') + '"]'); if (b) b.focus(); },
  /** Add a school… : one small window, the name required, Mascot and Shorthand as he types them. */
  scAdd() {
    if (App.readOnly()) return;
    UI.modal('<div class="modal-h"><div class="modal-t">Add a school</div><button class="icon-btn" data-act="closeModal" aria-label="Close">' + icon('x') + '</button></div>' +
      '<div class="modal-b stack" data-sc-add><label class="field">School<input class="inp" data-sc-new="school" maxlength="60" placeholder="Allen" data-fid="sc-new-school"></label>' +
      '<label class="field">Mascot<input class="inp" data-sc-new="mascot" maxlength="60" placeholder="Eagles" data-fid="sc-new-mascot"></label>' +
      '<label class="field">Shorthand<input class="inp" data-sc-new="code" maxlength="12" spellcheck="false" placeholder="The display’s logo code" data-fid="sc-new-code"></label>' +
      '<div class="muted" data-sc-add-why aria-live="polite"></div></div>' +
      '<div class="modal-f"><span class="grow"></span><button class="btn" data-act="closeModal">Cancel</button><button class="btn primary" data-act="scAddGo" data-fid="sc-add-go">Add the school</button></div>', { sticky: true });
  },
  scAddGo() {
    const val = n => (($('#overlay [data-sc-new="' + H.css(n) + '"]') || {}).value || ''), why = $('#overlay [data-sc-add-why]');
    const row = C.schoolRow({ school: val('school'), mascot: val('mascot'), code: val('code'), now: App.now() });
    if (!row.School) { if (why) why.textContent = 'Type the school’s name.'; const f = $('#overlay [data-sc-new="school"]'); if (f) f.focus(); return; }
    const other = C.schoolFor(App.M, row.School);
    if (other) { if (why) why.textContent = 'Already on the list: ' + other.name + '.'; return; }
    const back = C.schoolAsideFor(App.M, row.School);  // set aside as an event: the same row comes back, never a second one
    if (back) {
      const p = { School: row.School, Notes: C.schoolAnswerNotes(back.notes, true), 'Updated At': App.now() }; if (row.Mascot) p.Mascot = row.Mascot; if (row.Shorthand) p.Shorthand = row.Shorthand;
      Store.commit('It’s a school: ' + row.School, tx => tx.patch('Schools', back.key, p));
      UI.closeModal(); UI.toast(row.School + ' is back on the list.', '', 6000, { label: 'Undo', run: () => Store.undoStep() }); return;
    }
    row['School Key'] = H.newKey('Schools'); row.Notes = C.schoolAnswerNotes('', true);
    Store.commit('Add school: ' + row.School, tx => tx.put('Schools', row));
    UI.closeModal(); UI.toast('Added ' + row.School + '.', '', 6000, { label: 'Undo', run: () => Store.undoStep() });
  },
  /** Paste rows… (2715): School, Mascot, Shorthand and the two colours a line; new ones are added, a different value changes, a blank never clears. */
  scPaste() {
    if (App.readOnly()) return;
    App.tmp.scPaste = { text: '' }; SCH.pasteDraw();
  },
  scPasteType(el) { const t = App.tmp.scPaste; if (!t) return; t.text = el.value; SCH.pasteCheck(); },
  scPasteGo() {
    const t = App.tmp.scPaste; if (!t) return;
    const plan = C.schoolPastePlan(App.M, t.text), adds = plan.filter(r => r.kind === 'new'), chg = plan.filter(r => r.kind === 'change');
    if (!adds.length && !chg.length) return;
    const used = [], rows = adds.map(r => { const key = H.newKey('Schools', used); used.push(key); return C.schoolRow({ key, school: r.school, mascot: r.mascot, code: r.code, primary: r.primary, secondary: r.secondary, notes: C.schoolAnswerNotes('', true), now: App.now() }); });
    Store.commit('Paste schools: ' + [adds.length ? plural(adds.length, 'new school') : '', chg.length ? plural(chg.length, 'change') : ''].filter(Boolean).join(', '), tx => {
      rows.forEach(r => tx.put('Schools', r)); chg.forEach(r => tx.patch('Schools', r.key, Object.assign({}, r.patch, { 'Updated At': App.now() })));
    });
    delete App.tmp.scPaste; UI.closeModal();
    UI.toast(SCH.pasteWords(adds.length, chg.length) + ' done.', '', 6000, { label: 'Undo', run: () => Store.undoStep() });
  }
});
Object.assign(SCH, {
  colWhy(t) { const w = $('#overlay [data-sc-col-why]'); if (w) w.textContent = t; },
  pasteWords(a, c) { return [a ? 'Add ' + plural(a, 'school') : '', c ? (a ? 'change ' : 'Change ') + plural(c, 'school') : ''].filter(Boolean).join(' and '); },
  pasteDraw() {
    UI.modal('<div class="modal-h"><div class="modal-t">Paste schools</div><button class="icon-btn" data-act="closeModal" aria-label="Close">' + icon('x') + '</button></div>' +
      '<div class="modal-b stack" data-sc-paste><label class="field">One school a line: School, Mascot, Shorthand, Primary colour, Secondary colour (straight from a spreadsheet works too; leave out what you don’t have)' +
      '<textarea class="inp" rows="6" data-input="scPasteType" data-fid="sc-paste-box" spellcheck="false" placeholder="Sample High, Hawks, SMP, #C8102E, #FFFFFF"></textarea></label><div data-sc-paste-check></div></div>' +
      '<div class="modal-f"><span class="grow muted" data-sc-paste-why>Paste a line to see what it adds.</span><button class="btn" data-act="closeModal">Cancel</button><button class="btn primary" data-act="scPasteGo" data-fid="sc-paste-go" disabled>Add</button></div>', { wide: true, sticky: true });
  },
  /** The check under the box: counts on top, problems first, each line's outcome. */
  pasteCheck() {
    const t = App.tmp.scPaste, box = $('#overlay [data-sc-paste-check]'), go = $('#overlay [data-fid="sc-paste-go"]'), why = $('#overlay [data-sc-paste-why]'); if (!t || !box) return;
    const plan = C.schoolPastePlan(App.M, t.text), n = k => plan.filter(r => r.kind === k).length, a = n('new'), c = n('change');
    const order = { problem: 0, new: 1, change: 2, same: 3 }, label = { problem: ['Left out', 'bad'], new: ['New', 'ok'], change: ['Change', 'warn'], same: ['Same', 'outline'] };
    const what = r => r.kind === 'problem' ? r.why : r.kind === 'change' ? Object.keys(r.patch).map(f => f === 'Notes' ? 'Back on the list as a school' : f + ': ' + (r.was[f] || 'blank') + ' → ' + r.patch[f]).join(' · ') : [r.mascot || 'no mascot yet', r.code || 'no Shorthand yet', r.primary, r.secondary].filter(Boolean).join(' · ');
    box.innerHTML = plan.length ? '<div class="muted">' + esc([plural(a, 'new school'), plural(c, 'change'), n('same') + ' the same', n('problem') ? n('problem') + ' left out' : ''].filter(Boolean).join(' · ')) + '</div>' +
      '<table class="tbl"><thead><tr><th>Line</th><th>School</th><th></th><th>What happens</th></tr></thead><tbody>' + plan.slice().sort((x, y) => order[x.kind] - order[y.kind] || x.line - y.line).map(r =>
        '<tr><td class="tnum">' + r.line + '</td><td>' + esc(r.school || '–') + '</td><td>' + tag(label[r.kind][0], label[r.kind][1]) + '</td><td>' + esc(what(r)) + '</td></tr>').join('') + '</tbody></table>' : '';
    if (go) { go.disabled = !(a + c); go.textContent = a + c ? SCH.pasteWords(a, c) : 'Add'; }
    if (why) why.textContent = a + c ? '' : plan.length ? 'Nothing new to add or change.' : 'Paste a line to see what it adds.';
  }
});
['scField', 'scColours', 'scColGo', 'scActive', 'scNotSchool', 'scIsSchool', 'scDel', 'scAddNew', 'scAdd', 'scAddGo', 'scPaste', 'scPasteType', 'scPasteGo', 'scFill'].forEach(a => EDIT_ACTS.add(a));

/* 2.111.0 (R-125 part 2, decisions 2702–2705, 2722–): each school's logo. A row keeps your Drive file's id (no copy) or an image link. The page
 * gets a Drive logo as a small picture the server read (Api.logoImages), so it shows whatever the browser's cookie settings; an <img> waiting
 * for it carries data-logo-id and is filled in place, without a redraw.
 * R-151 (row 9h): the browser keeps each picture (localStorage 'piraiders.logos': { checked, img: { <Drive id>: { s: data URL, at: Drive's
 * last-changed time } } }) with no time limit, so the next open draws them at once. At most every 6 hours one call (Api.logoStamps) asks
 * Drive when each file last changed; a changed one is read again past the server's cache. Reload logos (Events › Schools) reads them all
 * again. Only school pictures are kept, never anything of a student's; a failed read is never kept. */
const LOGO = {
  want: new Set(), fresh: new Set(), at: {}, t: null, checking: false, calls: { images: 0, stamps: 0, fresh: [] },  // calls: this session's server calls (the checks read them)
  KEY: 'piraiders.logos', CHECK_MS: 6 * 3600 * 1000, MAX_CHARS: 2500000,
  /** What the browser keeps (an empty one when there's nothing, or it isn't readable). */
  kept() { const k = store_.get(this.KEY, null); return k && typeof k === 'object' && k.img && typeof k.img === 'object' && !Array.isArray(k.img) ? k : { v: 1, checked: 0, img: {} }; },
  /** This session's pictures by id ('' = couldn't be read), first filled from the browser's copies. */
  mem() {
    if (!App.tmp.logoImg) {
      const m = App.tmp.logoImg = {}, k = this.kept();
      Object.keys(k.img).forEach(id => { const x = k.img[id]; if (x && C.logoSrcOk(x.s)) m[id] = x.s; });
      this.check();
    }
    return App.tmp.logoImg;
  },
  /** Keep a picture read from Drive (never a failed read; nothing more once the copies reach MAX_CHARS). */
  keep(got) {
    const k = this.kept(); let n = 0;
    Object.keys(got).forEach(id => {
      const src = got[id], was = k.img[id] || {}, at = this.at[id]; delete this.at[id]; if (!C.logoSrcOk(src) || !/^data:/.test(src)) return;
      k.img[id] = { s: src, at: at || (was.s === src ? was.at || '' : '') }; n++;
    });
    if (n && !Number(k.checked)) k.checked = Date.now();  // just read from Drive: the first check is 6 hours on
    if (n && JSON.stringify(k).length <= this.MAX_CHARS) store_.set(this.KEY, k);
  },
  /** At most every 6 hours: has any kept picture changed in Drive? A changed one is read again (past the server's 6-hour cache). */
  async check() {
    const k = this.kept(), ids = Object.keys(k.img).slice(0, 200);
    if (this.checking || !ids.length || Date.now() - (Number(k.checked) || 0) < this.CHECK_MS) return;
    this.checking = true; let r = null;
    this.calls.stamps++;
    try { r = await Api.logoStamps({ ids }); } catch (e) { r = null; }
    this.checking = false; if (!r || !r.stamps) return;  // Drive didn't answer: try again next open
    const now = this.kept(), m = App.tmp.logoImg || {};
    ids.forEach(id => {
      const st = String(r.stamps[id] || ''), x = now.img[id]; if (!st || !x) return;  // unknown: keep the copy
      if (x.at !== st) {  // changed, or read when Drive's time wasn't known: read again (R-151 bug-check)
        delete now.img[id]; delete m[id]; this.at[id] = st; this.fresh.add(id); this.want.add(id); }
    });
    now.checked = Date.now(); store_.set(this.KEY, now);
    if (this.want.size) this.later();
  },
  /** Reload logos: forget every kept picture and read them all from Drive again. */
  reload() {
    store_.del(this.KEY); App.tmp.logoImg = {}; this.at = {};
    const ids = [].concat.apply([], (App.M.schools || []).map(s => [C.schoolLogo(s), C.girlsLogo(s)])).filter(l => l && l.id).map(l => l.id);
    ids.forEach(id => { this.want.add(id); this.fresh.add(id); });
    this.later(); return ids.length;
  },
  /** The picture to draw for a school ('' while it loads or when it can't be read). */
  src(s, lg) {
    const l = lg || C.schoolLogo(s); if (!l) return '';
    if (l.link) return l.link;
    const m = this.mem();
    if (m[l.id] === undefined) { this.want.add(l.id); this.later(); return ''; }
    return m[l.id];
  },
  /** A school's logo as an <img> (nothing when it has none). cls: logo-sm (lists), logo-md (the event page), logo-lg (the logo window). */
  img(s, cls, lg) {
    const l = lg || C.schoolLogo(s); if (!l) return '';
    const u = this.src(s, l), m = this.mem(), gone = l.id && m[l.id] === '';
    return '<img class="logo ' + esc(cls || 'logo-sm') + (gone ? ' gone' : '') + '" alt="' + esc(s.name + (l.girls ? ' girls’ logo' : ' logo')) + '"' + (l.id ? ' data-logo-id="' + esc(l.id) + '"' : '') + (C.logoSrcOk(u) ? ' src="' + esc(u) + '"' : '') + '>';
  },
  /** A Drive picture by id, for the import check (no school yet). */
  imgId(id, alt) {
    const m = this.mem(); if (m[id] === undefined) { this.want.add(id); this.later(); }
    return '<img class="logo logo-sm' + (m[id] === '' ? ' gone' : '') + '" alt="' + esc(alt) + '" data-logo-id="' + esc(id) + '"' + (C.logoSrcOk(m[id]) ? ' src="' + esc(m[id]) + '"' : '') + '>';
  },
  /** The two teams' logos for the event page's header (2705): home, then the opponent; nothing when neither has one. */
  pair(ev) {
    const t = C.eventSchools(App.M, ev), list = [t.home, t.away].filter((s, i, a) => s && C.schoolLogoFor(App.M, s, ev) && a.indexOf(s) === i);  // bug-check: a school with only a girls' logo
    return list.length ? '<div class="evp-logos" data-evp-logos>' + list.map(s => this.img(s, 'logo-md', C.schoolLogoFor(App.M, s, ev))).join('') + '</div>' : '';  // R-158 part 3b: a girls' game shows girls' logos
  },
  /** The pictures for the run of show the page draws (Preview, Print): { id or link: src }. */
  rosImgs(D) { const m = this.mem(), out = {}; ((D && D.logos) || []).forEach(l => { const u = l.link || m[l.id]; if (u) out[l.id || l.link] = u; }); return out; },
  later() { if (this.t) return; this.t = setTimeout(() => { this.t = null; this.fetch(); }, 0); },
  /** Every picture one screen needs in one call (up to 40 a call). */
  async fetch() {
    const ids = Array.from(this.want).slice(0, 40); ids.forEach(i => this.want.delete(i)); if (!ids.length) return;
    const fresh = ids.filter(i => this.fresh.has(i)); fresh.forEach(i => this.fresh.delete(i));
    this.calls.images++; this.calls.fresh = this.calls.fresh.concat(fresh);
    let r; try { r = await Api.logoImages(fresh.length ? { ids, fresh } : { ids }); } catch (e) { r = { images: {} }; }
    const m = this.mem();
    ids.forEach(id => {
      m[id] = String(((r && r.images) || {})[id] || '');
      const st = String(((r && r.stamps) || {})[id] || ''); if (st) this.at[id] = st;  // the stamp taken when it was read
      document.querySelectorAll('img[data-logo-id="' + cssv(id) + '"]').forEach(im => { if (C.logoSrcOk(m[id])) { im.src = m[id]; im.classList.remove('gone'); } else im.classList.add('gone'); });
    });
    this.keep(ids.reduce((o, id) => { o[id] = m[id]; return o; }, {}));
    if (this.want.size) this.later();
  }
};
Object.assign(SCH, {
  /** The logo button at the start of a school's line: its logo, or "+ Logo". */
  logoBtn(s, ro) {
    const has = !!C.schoolLogo(s);
    return '<button class="sc-logo' + (has ? ' has' : '') + '" data-act="scLogo" data-key="' + esc(s.key) + '" data-fid="sc-' + esc(s.key) + '-logo" aria-label="' + esc(s.name + ': ' + (has ? 'logo (change or remove)' : 'add a logo')) + '" title="' + (has ? 'Change or remove the logo' : 'Add a logo') + '"' + (ro ? ' disabled' : '') + '>' +
      (has ? LOGO.img(s, 'logo-sm') : icon('plus', 'ico-sm') + '<span>Logo</span>') + '</button>';
  },
  /** Add a logo… (2703, 2704, 2722): drop or choose a picture, or paste a Drive file link or an image link; TX HS Logo Project's A–Z page. */
  logoWin(key, slot) {
    const s = App.M.schoolByKey[key]; if (!s) return;
    const g = slot === 'girls', l = g ? C.girlsLogo(s) : C.schoolLogo(s), letter = (s.name.match(/[A-Za-z]/) || ['A'])[0].toUpperCase();
    SCH.sharpDrop();  // R-172 part 4 bug-check: a sharper copy still being made belongs to the window it started in
    App.tmp.scLogoKey = key; App.tmp.scLogoSlot = g ? 'girls' : '';  // R-158 part 3b: the same window sets the girls' logo
    UI.modal('<div class="modal-h"><div class="modal-t">' + (g ? 'Girls’ logo: ' : 'Logo: ') + esc(s.name) + '</div><button class="icon-btn" data-act="closeModal" aria-label="Close">' + icon('x') + '</button></div>' +
      '<div class="modal-b stack" data-sc-logo-win' + (g ? ' data-sc-girls-win' : '') + '>' +
      (g ? SCH.girlsWhen() : '') +
      (l ? '<div class="row sc-logo-now">' + LOGO.img(s, 'logo-lg', l) + '<span class="grow muted">' + ((!g && SCH.foundLine(s)) || (l.id ? 'A picture in your Drive' : 'A picture from a link')) + '</span><button class="btn sm" data-act="scLogoDel" data-fid="sc-logo-del">' + (g ? 'Remove the girls’ logo' : 'Remove the logo') + '</button></div>' : '') +
      (g ? '' : SCH.foundMore(s) + SCH.sharpLine(s) + SCH.girlsLine(s)) +
      '<div class="sc-drop" data-sc-drop>' + icon('plus', 'ico-sm') + '<span>Drop a picture here, or <button class="linkish" data-act="scLogoPick" data-fid="sc-logo-pick">choose one…</button></span><span class="muted">PNG, JPG, GIF or WebP, up to 2 MB; saved in your PiRaiders folder › Logos</span></div>' +
      '<input type="file" hidden accept="image/png,image/jpeg,image/gif,image/webp" data-change="scLogoFile" data-fid="sc-logo-file">' +
      '<label class="field">Or paste a Google Drive file link or an image link<input class="inp" data-sc-logo-link data-fid="sc-logo-link" spellcheck="false" placeholder="https://drive.google.com/file/d/…"></label>' +
      '<div class="muted" data-sc-logo-why aria-live="polite"></div>' +
      '<div class="note" style="font-size:13px">Not in your Drive? <a href="' + esc(C.txhsLogoLink(s.name)) + '" target="_blank" rel="noopener noreferrer" data-fid="sc-txhs">Find it on TX HS Logo Project ↗</a> Their ' + esc(letter) + ' page opens: press Ctrl+F and type ' + esc(s.name) + ', save the logo you like, then drop it here.</div></div>' +
      '<div class="modal-f"><span class="grow"></span><button class="btn" data-act="closeModal">Cancel</button><button class="btn primary" data-act="scLogoLink" data-fid="sc-logo-go">Use the link</button></div>');
    const z = $('#overlay [data-sc-drop]'), box = $('#overlay [data-sc-logo-link]');
    if (z) {
      z.addEventListener('dragover', e => { if (e.dataTransfer && Array.from(e.dataTransfer.types || []).indexOf('Files') >= 0) { e.preventDefault(); z.classList.add('over'); } });
      z.addEventListener('dragleave', e => { if (!z.contains(e.relatedTarget)) z.classList.remove('over'); });
      z.addEventListener('drop', e => { e.preventDefault(); z.classList.remove('over'); const f = e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0]; if (f) SCH.logoFile(key, f); });
    }
    if (box) box.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); Act.scLogoLink(); } });
  },
  /** R-158 part 3b: the logo window's girls' logo line: its picture and Change…, or Add a girls’ logo… */
  girlsLine(s) {
    const gl = C.girlsLogo(s);
    return '<div class="row sc-girls" data-sc-girls>' + (gl ? LOGO.img(s, 'logo-sm', Object.assign({ girls: true }, gl)) : '') + '<span class="grow muted">' + (gl ? 'Girls’ games show this one instead.' : 'Girls’ games use the logo above.') + '</span>' +
      '<button class="btn sm" data-act="scGirls" data-key="' + esc(s.key) + '" data-fid="sc-girls">' + (gl ? 'Change the girls’ logo…' : 'Add a girls’ logo…') + '</button></div>';
  },
  /** Which games are girls' games, and the sports box (Girls' sports, a setting). */
  girlsWhen() {
    const v = String(App.M.settings[C.GIRLS_SPORTS_KEY] || '');
    return '<div class="muted" data-sc-girls-when>Shows on girls’ games: a game whose type or name says Girls, Lady or Women’s, and every game of these sports. Every other game shows the main logo.</div>' +
      '<label class="field">Girls’ sports<input class="inp" data-change="setting" data-k="' + esc(C.GIRLS_SPORTS_KEY) + '" data-fid="sc-girls-sports" value="' + esc(v) + '" placeholder="' + esc(C.GIRLS_SPORTS_DEFAULT) + '"' + (App.readOnly() ? ' disabled' : '') + '><span class="hint">Put a semicolon between sports. Blank means ' + esc(C.GIRLS_SPORTS_DEFAULT.replace('; ', ' and ')) + '; type None for no sport (then only the words count).</span></label>';
  },
  logoWhy(t) { const w = $('#overlay [data-sc-logo-why]'); if (w) w.textContent = t; },
  /** R-172: the logo window's finder lines: the alternates the page listed (links, never downloaded: 3134), and Look online again for a
   * school with No logo found. */
  foundMore(s) {
    const st = C.logoFindState(s), c = C.logoCheckRead(s.logoCheck), out = [];
    const TAG = { lady: 'the “Lady” mark (girls’ logo)', letter: 'a letter mark', seal: 'a seal', alternate: 'an alternate', other: 'another logo' };
    if (c && c.alts.length && (st === 'found' || st === 'low' || st === 'check')) out.push('<div class="muted" data-sc-alts>Also on its page: ' + c.alts.map((a, i) => '<a href="' + esc(a.url) + '" target="_blank" rel="noopener noreferrer" data-fid="sc-alt-' + esc(String(i)) + '">' + esc(TAG[a.tag] || TAG.other) + ' ↗</a>').join(', ') + '</div>');
    const hl = C.logoHuntLine(s); if (hl) out.push('<div class="muted" data-sc-hunt>' + esc(hl) + '</div>');  // R-172 part 3 (3136)
    if (st === 'none') out.push('<div class="row" data-sc-again><span class="grow muted">' + esc(c && c.why ? 'No logo found online: ' + c.why : 'No logo found online.') + '</span><button class="btn sm" data-act="lfOpen" data-key="' + esc(s.key) + '" data-fid="sc-look-again">Look online again…</button></div>');
    return out.join('');
  },
  /** R-172: where a logo found online came from, for the logo window ('' for his own). */
  foundLine(s) {
    const st = C.logoFindState(s), c = C.logoCheckRead(s.logoCheck); if ((st !== 'found' && st !== 'low') || !c) return '';
    return 'Found online' + (c.page ? ' at <a href="' + esc(c.page) + '" target="_blank" rel="noopener noreferrer" data-fid="sc-logo-src">' + esc(c.page.replace(/^https:\/\/(www\.)?/, '').replace(/\/$/, '').slice(0, 60)) + ' ↗</a>' : '') + (c.at ? ', ' + esc(C.fmtDate(c.at.slice(0, 10))) : '') + (st === 'low' ? ' · Low quality (' + c.w + '×' + c.h + ')' : '') +
      (st === 'low' && c.sharp ? ' · sharpened (' + c.sharp.w + '×' + c.sharp.h + ')' : '');
  },
  /* R-172 part 4 (row 24l): Make a sharper copy… A free enlarger (UpscalerJS with the ESRGAN slim model on tf.js, MIT) runs in Chrome on his
   * computer; nothing is sent anywhere. It loads from jsDelivr on the first press only (exact versions), one logo at a time with Stop; the old
   * and the new side by side, he picks. The rules (who is offered it, the size, the mark) are in core. */
  // Each script with its integrity hash (bug-check, privacy): the page holds students' names, so the browser runs only these exact files
  // (checked against the npm packages, Nov 23); a changed file on the CDN is refused and the window says the enlarger couldn't load.
  SHARP_JS: [
    { p: '@tensorflow/tfjs@4.11.0/dist/tf.min.js', sri: 'sha384-KYxi/8db1ZZ+jkQnI7O2gXy6cVtDB5E8I0ZJvQ2wpL6HODnx5LpTVMe0hD4posna' },
    { p: 'upscaler@1.0.0/dist/browser/umd/upscaler.min.js', sri: 'sha384-QMCS4oRU0yhc/triRbY4mcIreg38XzA/8NNuZfTWWvv/km8cX/L63yLb3hh0IaA3' },
    { p: '@upscalerjs/esrgan-slim@1.0.0/dist/umd/models/esrgan-slim/src/x4/index.min.js', sri: 'sha384-DYTGe938MJpD698SdXwJhHm5SOraccyxoYjDnkoYLw/vlIVXYKX0Iv4bmcqTAzhW' }],
  /** The logo window's line for a Low quality logo: what it is and Make a sharper copy… ('' otherwise, and in a closed year). */
  sharpLine(s) {
    if (App.readOnly() || !C.logoSharpOk(s)) return '';
    return '<div class="note warn row" data-sc-sharp aria-live="polite"><span class="grow" data-sc-sharp-t>Only a small copy exists online. A sharper, bigger copy can be made on this computer, free. Nothing is sent anywhere.</span>' +
      '<button class="btn sm" data-act="scSharp" data-fid="sc-sharp">Make a sharper copy…</button></div>';
  },
  /** stop: a run is going (Stop); otherwise the run ended and Make a sharper copy… is offered again. */
  sharpSay(t, look, stop) {
    const n = $('#overlay [data-sc-sharp]'); if (!n) return;
    n.className = 'note row ' + (look || 'warn');
    n.innerHTML = '<span class="grow" data-sc-sharp-t>' + esc(t) + '</span>' + (stop ? '<button class="btn sm" data-act="scSharpStop" data-fid="sc-sharp-stop">Stop</button>' :
      '<button class="btn sm" data-act="scSharp" data-fid="sc-sharp">Make a sharper copy…</button>');
  },
  /** Stop a run that is going and forget it (its pictures too): another logo window opened, or this one closed. */
  sharpDrop() { const t = App.tmp.scSharp; if (t && t.ctrl && !t.out) t.ctrl.abort(); delete App.tmp.scSharp; },
  /** The three scripts, once a session (a failed load is tried again on the next press). */
  sharpLoad() {
    if (this.sharpP) return this.sharpP;
    const one = f => new Promise((res, rej) => {
      const sc = document.createElement('script'); sc.src = 'https://cdn.jsdelivr.net/npm/' + f.p; sc.integrity = f.sri; sc.crossOrigin = 'anonymous'; sc.referrerPolicy = 'no-referrer';
      sc.onload = res; sc.onerror = () => { sc.remove(); rej(new Error('load')); }; document.head.appendChild(sc);
    });
    this.sharpP = this.SHARP_JS.reduce((p, f) => p.then(() => one(f)), Promise.resolve())
      .then(() => { if (!window.tf || !window.Upscaler || !window.ESRGANSlim4x) throw new Error('load'); this.sharpReady = true; })
      .catch(e => { this.sharpP = null; throw e; });
    return this.sharpP;
  },
  pic(url) { return new Promise((res, rej) => { const im = new Image(); im.onload = () => res(im); im.onerror = () => rej(new Error('picture')); im.src = url; }); },
  /** Make a sharper copy of the small original found online: 4 times bigger, at most 2000 px on the long side, its see-through parts kept. */
  async sharpRun(key) {
    const s = App.M.schoolByKey[key]; if (!s || !C.logoSharpOk(s) || App.readOnly()) return;
    this.sharpDrop();
    const t = App.tmp.scSharp = { key, ctrl: typeof AbortController === 'function' ? new AbortController() : null };
    // still this school's logo window? If not (closed, or another school's opened), the run stops and shows nothing anywhere
    const live = () => { const ok = App.tmp.scSharp === t && App.tmp.scLogoKey === t.key && !!$('#overlay [data-sc-logo-win] [data-sc-sharp]'); if (!ok && t.ctrl && !t.out) t.ctrl.abort(); return ok; };
    // after every wait: Stop pressed (even while it loads) ends the run with "Stopped"; a window that went away ends it silently (bug-check)
    const halt = () => {
      if (t.ctrl && t.ctrl.signal.aborted) { t.done = 'stopped'; if (live()) this.sharpSay('Stopped. Nothing changed.', 'warn'); return true; }
      return !live();
    };
    this.sharpSay(this.sharpReady ? 'Making a sharper copy…' : 'Loading the free enlarger (a few seconds, first time only)…', 'warn', true);
    try { await this.sharpLoad(); } catch (e) { if (!halt()) this.sharpSay('This computer couldn’t load the free enlarger. Nothing changed. Your district’s filter may block it; the monthly look for a bigger original goes on.', 'bad'); return; }
    if (halt()) return;
    const id = C.logoSharpSource(s); let src = LOGO.mem()[id];
    if (src === undefined) { try { const r = await Api.logoImages({ ids: [id] }); src = String(((r && r.images) || {})[id] || ''); } catch (e) { src = ''; } }
    if (halt()) return;
    let orig; try { if (!C.logoSrcOk(src)) throw new Error('picture'); orig = await this.pic(src); } catch (e) { if (!halt()) this.sharpSay('Couldn’t read the logo found online. Nothing changed. Try Reload logos, then try again.', 'bad'); return; }
    if (halt()) return;
    const size = C.logoSharpSize(orig.naturalWidth, orig.naturalHeight); if (!size) { this.sharpSay('Couldn’t read the logo found online. Nothing changed.', 'bad'); return; }
    this.sharpSay('Making a sharper copy… (about 20 seconds)', 'warn', true);
    let up = null, out;
    try {
      // the input: the original on white (the enlarger reads colour only), at a quarter of the copy's size
      const inp = document.createElement('canvas'); inp.width = Math.max(1, Math.round(size.w / 4)); inp.height = Math.max(1, Math.round(size.h / 4));
      const ic = inp.getContext('2d'); ic.fillStyle = '#fff'; ic.fillRect(0, 0, inp.width, inp.height); ic.drawImage(orig, 0, 0, inp.width, inp.height);
      up = new window.Upscaler({ model: window.ESRGANSlim4x });
      let got = await up.execute(inp, { output: 'base64', patchSize: 64, padding: 4, signal: t.ctrl ? t.ctrl.signal : undefined,
        progress: p => { if (live()) this.sharpSay('Making a sharper copy… ' + Math.round(Math.max(0, Math.min(1, +p || 0)) * 100) + '%', 'warn', true); } });
      got = String(got || ''); if (!/^data:/.test(got)) got = 'data:image/png;base64,' + got;
      const big = await this.pic(got);
      // the copy at its size, with the original's see-through parts (stretched smoothly) put back
      const cv = document.createElement('canvas'); cv.width = size.w; cv.height = size.h; const cc = cv.getContext('2d');
      cc.drawImage(big, 0, 0, size.w, size.h);
      const al = document.createElement('canvas'); al.width = size.w; al.height = size.h; const ac = al.getContext('2d'); ac.imageSmoothingQuality = 'high'; ac.drawImage(orig, 0, 0, size.w, size.h);
      const a = ac.getImageData(0, 0, size.w, size.h).data, d = cc.getImageData(0, 0, size.w, size.h);
      for (let i = 3; i < d.data.length; i += 4) d.data[i] = a[i];
      cc.putImageData(d, 0, 0);
      let url = cv.toDataURL('image/png'), w = size.w, h = size.h;
      for (let k = 0; k < 4 && url.length * 0.75 > C.LOGO_MAX; k++) {  // a copy over 2 MB is made smaller until it fits
        w = Math.round(w * 0.8); h = Math.round(h * 0.8); const sm = document.createElement('canvas'); sm.width = w; sm.height = h; sm.getContext('2d').drawImage(cv, 0, 0, w, h); url = sm.toDataURL('image/png');
      }
      out = { url, w, h };
    } catch (e) {
      if (!halt()) this.sharpSay('Couldn’t make a sharper copy on this computer. Nothing changed.', 'bad');
      return;
    } finally { try { if (up && up.dispose) up.dispose(); } catch (e) { /* already gone */ } }
    if (halt()) return;
    t.out = out; t.orig = { url: src, w: orig.naturalWidth, h: orig.naturalHeight };
    this.sharpWin();
  },
  /** The second step: the original and the sharper copy side by side; Keep the original · Use the sharper copy. */
  sharpWin() {
    const t = App.tmp.scSharp, s = t && App.M.schoolByKey[t.key]; if (!s || !t.out) return;
    const side = (url, title, w, h) => '<figure class="stack sc-sharp-fig"><img class="logo sc-sharp-img" alt="' + esc(s.name + ': ' + title.toLowerCase()) + '" src="' + esc(url) + '">' +
      '<figcaption><b>' + esc(title) + '</b> <span class="muted">' + w + '×' + h + '</span></figcaption></figure>';
    UI.modal('<div class="modal-h"><div class="modal-t">Sharper copy: ' + esc(s.name) + '</div><button class="icon-btn" data-act="closeModal" aria-label="Close">' + icon('x') + '</button></div>' +
      '<div class="modal-b stack" data-sc-sharp-win><div class="row sc-sharp-pair">' + side(t.orig.url, 'The original', t.orig.w, t.orig.h) + side(t.out.url, 'The sharper copy', t.out.w, t.out.h) + '</div>' +
      '<div class="note">The sharper copy is a guess at the missing detail, not the school’s original. It’s saved beside the original in your logos folder; the app still looks for a bigger original once a month.</div></div>' +
      '<div class="modal-f"><button class="btn" data-act="scSharpKeep" data-fid="sc-sharp-keep">Keep the original</button><span class="grow"></span><button class="btn" data-act="closeModal">Cancel</button><button class="btn primary" data-act="scSharpUse" data-fid="sc-sharp-use">Use the sharper copy</button></div>');
  },
  async sharpUse() {
    const t = App.tmp.scSharp, s = t && App.M.schoolByKey[t.key]; if (!s || !t.out || t.saving || App.readOnly()) return;
    t.saving = true; const b = $('#overlay [data-fid="sc-sharp-use"]'); if (b) { b.disabled = true; b.textContent = 'Saving in Drive…'; }
    let r; try { r = await Api.logoSave({ data: t.out.url.replace(/^data:image\/png;base64,/, ''), mime: 'image/png', school: s.name, sharper: true }); } catch (e) { r = { message: String(e.message || e) }; }
    t.saving = false;
    if (!r || r.message || !r.id) { if (b) { b.disabled = false; b.textContent = 'Use the sharper copy'; } UI.toast('Couldn’t save the sharper copy: ' + ((r && r.message) || 'Drive didn’t answer.'), 'err'); return; }
    const p = C.logoSharpPatch(App.M.schoolByKey[t.key], { file: r.id, w: t.out.w, h: t.out.h, now: App.now() }); if (!p) { UI.closeModal(); return; }
    LOGO.mem()[r.id] = t.out.url;  // shows at once; Drive's copy is read the usual way next time
    Store.commit('Sharper logo: ' + s.name, tx => tx.patch('Schools', s.key, p));
    delete App.tmp.scSharp; UI.closeModal();
    UI.toast(s.name + '’s sharper copy is on. The original stays in Drive.', '', 6000, { label: 'Undo', run: () => Store.undoStep() });
  },
  /** Put a logo on a school (an unsaved change, so Undo works). */
  logoSet(key, id, link, what) {
    const s = App.M.schoolByKey[key]; if (!s) return;
    const g = App.tmp.scLogoSlot === 'girls', was = g ? C.girlsLogo(s) : C.schoolLogo(s), now = id ? { id } : link ? { link } : null;  // Q-053: what it replaces
    if (g) {  // R-158 part 3b: the girls' logo keeps a Drive file id or a link in one column
      Store.commit('Girls’ logo: ' + s.name + (what ? ' (' + what + ')' : ''), tx => tx.patch('Schools', key, { 'Girls Logo': id || link || '', 'Updated At': App.now() }));
      UI.closeModal(); UI.toast((id || link ? s.name + '’s girls’ logo is on.' : s.name + '’s girls’ logo is off.'), '', 6000, { label: 'Undo', run: () => Store.undoStep() });
    } else {
      Store.commit('Logo: ' + s.name + (what ? ' (' + what + ')' : ''), tx => tx.patch('Schools', key, { 'Logo Drive ID': id || '', 'Logo Link': link || '', 'Updated At': App.now() }));
      UI.closeModal(); UI.toast((id || link ? s.name + '’s logo is on.' : s.name + '’s logo is off.'), '', 6000, { label: 'Undo', run: () => Store.undoStep() });
    }
    RETIRE.auto(C.logoRetireList(App.M, App.M.schoolByKey[key], g ? 'girls' : '', was, now));  // Q-053: the old logo retires by itself (replaced or removed)
  },
  async logoFile(key, f) {
    const s = App.M.schoolByKey[key]; if (!s || !f) return;
    const mime = String(f.type || '').toLowerCase();
    if (C.LOGO_MIMES.indexOf(mime) < 0) { this.logoWhy('A logo is a PNG, JPG, GIF or WebP picture.'); return; }
    if (f.size > C.LOGO_MAX) { this.logoWhy('That picture is over 2 MB. Save a smaller copy, or put it in Drive and paste its link.'); return; }
    this.logoWhy('Saving ' + f.name + ' in Drive…');
    const buf = new Uint8Array(await f.arrayBuffer()); let bin = ''; for (let i = 0; i < buf.length; i += 8192) bin += String.fromCharCode.apply(null, buf.subarray(i, i + 8192));
    let r; try { r = await Api.logoSave({ data: btoa(bin), mime, school: s.name }); } catch (e) { r = { message: String(e.message || e) }; }
    if (!r || r.message || !r.id) { this.logoWhy((r && r.message) || 'The picture wasn’t saved.'); return; }
    this.logoSet(key, r.id, '', 'a picture you added');
  }
});
Object.assign(Act, {
  scLogo(el) { if (App.readOnly()) return; SCH.logoWin(el.dataset.key); },
  scGirls(el) { if (App.readOnly()) return; SCH.logoWin(el.dataset.key, 'girls'); },  // R-158 part 3b
  /** R-151: Reload logos: read every school's Drive logo again now (a picture you replaced in Drive shows at once). */
  scLogoReload() { const n = LOGO.reload(); UI.render(); UI.toast(n ? 'Reading ' + plural(n, 'logo') + ' again from Drive.' : 'No school has a logo from Drive yet.'); },
  scLogoPick() { const i = $('#overlay input[data-change="scLogoFile"]'); if (i) i.click(); },
  scLogoFile(el) { const f = el.files && el.files[0]; el.value = ''; if (f) SCH.logoFile(App.tmp.scLogoKey, f); },
  scLogoDel() { SCH.logoSet(App.tmp.scLogoKey, '', '', 'removed'); },
  scSharp() { SCH.sharpRun(App.tmp.scLogoKey); },  // R-172 part 4
  scSharpStop() { const t = App.tmp.scSharp; if (t && t.ctrl) t.ctrl.abort(); },
  scSharpKeep() { delete App.tmp.scSharp; UI.closeModal(); },
  scSharpUse() { SCH.sharpUse(); },
  async scLogoLink() {
    const key = App.tmp.scLogoKey, v = String((($('#overlay [data-sc-logo-link]') || {}).value) || '').trim();
    if (!v) { SCH.logoWhy('Paste a link first, or drop a picture.'); const b = $('#overlay [data-sc-logo-link]'); if (b) b.focus(); return; }
    if (/^https:\/\/(drive|docs)\.google\.com\//i.test(v)) {
      SCH.logoWhy('Reading the Drive file…');
      let r; try { r = await Api.logoSave({ url: v }); } catch (e) { r = { message: String(e.message || e) }; }
      if (!r || r.message || !r.id) { SCH.logoWhy((r && r.message) || 'That file can’t be used.'); return; }
      SCH.logoSet(key, r.id, '', 'a Drive file'); return;
    }
    if (/^https:\/\/([^\/]*\.)?txhslogoproject\.com(\/|$)/i.test(v)) { SCH.logoWhy('Save the picture from TX HS Logo Project and drop it here: the app doesn’t take pictures from that site by link.'); return; }  // 2703
    if (!C.logoLinkOk(v)) { SCH.logoWhy('Paste a link that starts with https://'); return; }
    SCH.logoSet(key, '', v, 'a link');
  },
  /** Import logos from Drive… (2702): the folder you used last, or 6A School Logos › Logos Edit-assets; a check screen before anything links. */
  scLogoImport(el) {
    if (App.readOnly()) return;
    App.tmp.scImp = { folder: el && el.dataset && el.dataset.folder || '', res: null, picks: {}, on: {} };
    SCH.impDraw(); SCH.impScan();
  },
  scLogoLook() { const t = App.tmp.scImp; if (!t) return; t.folder = String((($('#overlay [data-sc-imp-folder]') || {}).value) || '').trim(); t.res = null; SCH.impDraw(); SCH.impScan(); },
  scLogoTick(el) { const t = App.tmp.scImp; if (!t) return; t.on[el.dataset.key] = !!el.checked; SCH.impFoot(); },
  scLogoChoose(el) { const t = App.tmp.scImp; if (!t) return; t.picks[el.dataset.key] = el.value; t.on[el.dataset.key] = true; SCH.impDraw();
    const back = $('#overlay select[data-key="' + cssv(el.dataset.key) + '"]'); if (back) back.focus(); },  // bug-check: the cursor stays on the choice
  scLogoGo() {
    const t = App.tmp.scImp; if (!t || !t.res || !t.res.folder) return;
    const rows = SCH.impRows().filter(r => r.tick && t.on[r.key]); if (!rows.length) return;
    const fid = t.res.folder.id, M = App.M;
    const was = rows.map(r => { const s = M.schoolByKey[r.school]; return { s: r.school, g: !!r.girls, was: s ? (r.girls ? C.girlsLogo(s) : C.schoolLogo(s)) : null, now: { id: r.file.id } }; });  // Q-053
    Store.commit('Link ' + plural(rows.length, 'logo') + ' from ' + t.res.folder.name, tx => {
      rows.forEach(r => tx.patch('Schools', r.school, r.girls ? { 'Girls Logo': r.file.id, 'Updated At': App.now() } : { 'Logo Drive ID': r.file.id, 'Logo Link': '', 'Updated At': App.now() }));
      if (fid && !/^demo-/.test(fid) && String(M.settings[C.LOGO_FOLDER_KEY] || '') !== fid) {
        if (tx.get('Settings', C.LOGO_FOLDER_KEY)) tx.patch('Settings', C.LOGO_FOLDER_KEY, { Value: fid });
        else tx.put('Settings', { Setting: C.LOGO_FOLDER_KEY, Value: fid, Notes: 'The Drive folder Import logos from Drive… looked in (Library › Schools). The app keeps this.' });
      }
    });
    delete App.tmp.scImp; UI.closeModal();
    UI.toast('Linked ' + plural(rows.length, 'logo') + '.', '', 6000, { label: 'Undo', run: () => Store.undoStep() });
    // Q-053: the logos they replaced retire by themselves; an import is checked on Today › Needs you (one file per id, even on two schools)
    const recs = [];
    was.forEach(x => recs.push.apply(recs, C.logoRetireList(App.M, App.M.schoolByKey[x.s], x.g ? 'girls' : '', x.was, x.now)));
    RETIRE.auto(C.retireMerge(recs), { batch: true });  // bug-check: one file once, every school's place kept for Restore
  }
});
Object.assign(SCH, {
  async impScan() {
    const t = App.tmp.scImp; if (!t) return;
    let r; try { r = await Api.logoScan({ folder: t.folder }); } catch (e) { r = { message: String(e.message || e), ask: true }; }
    if (App.tmp.scImp !== t) return;
    t.res = r || { message: 'Nothing came back.', ask: true }; t.picks = {}; t.on = {};
    if (!t.res.message) C.schoolLogoMatches(App.M, t.res.files).rows.forEach(x => {
      if (x.pick) { t.picks[x.key] = x.pick.id; t.on[x.key] = x.state === 'new'; }
      if (x.girls) { t.picks[x.key + '|g'] = x.girls.pick.id; t.on[x.key + '|g'] = x.girls.state === 'new'; }  // R-158 part 3b
    });
    SCH.impDraw();
  },
  /** The check's rows: each school with its chosen file, what linking does, and whether it can be ticked. */
  impRows() {
    const t = App.tmp.scImp, out = []; if (!t || !t.res || t.res.message) return out;
    C.schoolLogoMatches(App.M, t.res.files).rows.forEach(x => {
      const s = App.M.schoolByKey[x.key];
      if (x.pick) {
        const file = x.files.filter(f => f.id === t.picks[x.key])[0] || x.pick, same = !!s && s.logoId === file.id;
        out.push({ key: x.key, school: x.key, name: x.name, files: x.files, file, how: file.how, same, replace: !same && x.has, tick: !same });
      }
      if (x.girls) {  // R-158 part 3b: a "girls"/"lady" picture, on its own line, for the girls' logo
        const k = x.key + '|g', file = x.girls.files.filter(f => f.id === t.picks[k])[0] || x.girls.pick, same = !!s && s.girlsLogo === file.id;
        out.push({ key: k, school: x.key, girls: true, name: x.name + ' · girls’ logo', files: x.girls.files, file, how: file.how, same, replace: !same && x.girls.has, tick: !same });
      }
    });
    return out;
  },
  impFoot() {
    const go = $('#overlay [data-fid="sc-imp-go"]'), rs = SCH.impRows().filter(r => r.tick && (App.tmp.scImp || {}).on[r.key]), n = rs.length, g = rs.filter(r => r.girls).length;
    if (go) { go.disabled = !n; go.textContent = !n ? 'Link logos' : g ? 'Link ' + (n - g ? plural(n - g, 'logo') + ' and ' : '') + plural(g, 'girls’ logo') : 'Link ' + plural(n, 'logo'); }  // R-158 part 3b (5-second test): the girls' logos counted apart
  },
  impDraw() {
    const t = App.tmp.scImp; if (!t) return;
    const r = t.res, head = '<div class="modal-h"><div class="modal-t">Import logos from Drive</div><button class="icon-btn" data-act="closeModal" aria-label="Close">' + icon('x') + '</button></div>';
    const folderBox = (val, msg) => '<div class="row sc-imp-folder" style="gap:8px;flex-wrap:wrap;align-items:flex-end"><label class="field grow">' + esc(msg) + '<input class="inp" data-sc-imp-folder data-fid="sc-imp-folder" spellcheck="false" value="' + esc(val) + '" placeholder="https://drive.google.com/drive/folders/…"></label><button class="btn sm" data-act="scLogoLook" data-fid="sc-imp-look">Look in it</button></div>';
    let body;
    if (!r) body = BUSY.line('Looking for your logos in Drive…', 'data-sc-imp-wait');
    else if (r.message) body = '<div class="note warn" data-sc-imp-msg>' + esc(r.message) + '</div>' + folderBox(t.folder, 'The folder that holds your logos (its link)');
    else {
      const M = C.schoolLogoMatches(App.M, r.files), rows = this.impRows(), none = M.rows.filter(x => !x.pick).map(x => x.name);
      const line = x => '<tr data-sc-imp-row="' + esc(x.key) + '"><td>' + (x.tick ? '<input type="checkbox" data-change="scLogoTick" data-key="' + esc(x.key) + '" data-fid="sc-imp-' + esc(x.key) + '" aria-label="' + esc(x.girls ? 'Link ' + x.name.replace(/ · girls’ logo$/, '') + '’s girls’ logo' : 'Link ' + x.name + '’s logo') + '"' + (t.on[x.key] ? ' checked' : '') + '>' : '') + '</td>' +
        '<td>' + LOGO.imgId(x.file.id, x.file.name) + '</td><td><b>' + esc(x.name) + '</b>' + (x.same ? '<div class="muted sc-imp-note">Already linked</div>' : x.replace ? '<div class="muted sc-imp-note">' + (x.girls ? 'Replaces its girls’ logo' : 'Replaces its logo') + '</div>' : '') + '</td>' +
        '<td>' + (x.files.length > 1 ? '<select class="inp sm" data-change="scLogoChoose" data-key="' + esc(x.key) + '" aria-label="' + esc(x.name + ': which picture') + '">' + x.files.map(f => '<option value="' + esc(f.id) + '"' + (f.id === x.file.id ? ' selected' : '') + '>' + esc((f.path ? f.path + ' › ' : '') + f.name) + '</option>').join('') + '</select>'
          : esc((x.file.path ? x.file.path + ' › ' : '') + x.file.name)) + '</td><td class="muted">' + (x.how === 'Shorthand' ? 'Its Shorthand' : 'Its name') + '</td></tr>';
      body = '<div class="row" style="gap:8px;flex-wrap:wrap"><span>Looking in <b>' + esc(r.folder.name) + '</b></span>' + (r.folder.url ? '<a href="' + esc(r.folder.url) + '" target="_blank" rel="noopener noreferrer">Open in Drive ↗</a>' : '') + '</div>' +
        '<div class="muted" data-sc-imp-count>' + esc([M.matched + ' of ' + plural(M.rows.length, 'school') + ' found a logo' + (M.girls ? ', and ' + plural(M.girls, 'girls’ logo') + ' (named “girls” or “lady”)' : ''), M.unused ? plural(M.unused, 'picture') + ' fit no school' : '', r.more ? r.more + ' more pictures not read' : ''].filter(Boolean).join(' · ')) + '</div>' +
        (M.girls ? '<div class="muted" data-sc-imp-girls>A “girls” or “lady” picture becomes that school’s girls’ logo, shown on girls’ games; its main logo stays. Nothing changes until you press Link.</div>' : '') +
        (rows.length ? '<div class="scroll-x"><table class="tbl sc-imp"><thead><tr><th><span class="sr">Link</span></th><th><span class="sr">Logo</span></th><th>School</th><th>Picture</th><th>Found by</th></tr></thead><tbody>' + rows.map(line).join('') + '</tbody></table></div>' : '<div class="empty">No picture in this folder is named by a school’s Shorthand or name.</div>') +
        (none.length ? '<div class="muted" data-sc-imp-none>No picture found for ' + esc(none.join(', ')) + '. Add theirs with Logo on the school’s line.</div>' : '') +
        '<details class="sc-imp-other"><summary>Look in another folder</summary>' + folderBox('', 'Another folder (its link)') + '</details>';
    }
    UI.modal(head + '<div class="modal-b stack" data-sc-imp>' + body + '</div><div class="modal-f"><span class="grow"></span><button class="btn" data-act="closeModal">Cancel</button><button class="btn primary" data-act="scLogoGo" data-fid="sc-imp-go" disabled>Link logos</button></div>', { wide: true });
    this.impFoot();
  }
});
['scLogo', 'scGirls', 'scLogoDel', 'scLogoLink', 'scLogoFile', 'scLogoImport', 'scLogoGo', 'scSharp', 'scSharpUse'].forEach(a => EDIT_ACTS.add(a));
/* R-172 part 2 (decisions 3123–3136 and the build's own): the logo finder on Library › Schools. Find logos online… shows the most it can cost
 * first, then looks for one school at a time (a progress line, Stop); the server writes each school's row (Found online) and the run can be
 * undone in one press. Check them: a picture Claude wasn't sure of, one at a time: Use it or Not this one (ordinary changes, Undo). The rules
 * are in core (logoFindState, logoFindDue, logoFindSummary, logoCheckAnswer, logoFindEstimate); the screen only draws them. */
const LF = {
  /** The tag on a school's line. */
  tag(s) {
    const st = C.logoFindState(s), c = C.logoCheckRead(s.logoCheck);
    const src = c && c.page ? ' title="' + esc('From ' + c.page.replace(/^https:\/\//, '') + (c.at ? ', ' + C.fmtDate(c.at.slice(0, 10)) : '')) + '"' : '';
    if (st === 'found') return '<span class="tag ok" data-sc-found' + src + '>Found online</span>';
    if (st === 'low') return '<span class="tag warn" data-sc-found' + src + '>' + esc(C.logoFoundLabel(s)) + '</span>';  // R-172 part 4: "· sharpened"
    if (st === 'check') return '<span class="tag warn" data-sc-tocheck>Logo to check</span>';
    if (st === 'none') return '<span class="muted" data-sc-nologo>No logo found</span>';
    return '';
  },
  /** The finder's lines in the strip: logos to check (Needs you), and what the last run found. */
  strip(M, ro) {
    const sum = C.logoFindSummary(M), out = [];
    if (sum.check.length) out.push('<div class="note warn row" data-lf-check><span class="grow"><b>' + esc(plural(sum.check.length, 'logo') + ' found online ' + (sum.check.length === 1 ? 'needs' : 'need') + ' your check:') + '</b> ' +
      esc(sum.check.map(s => s.name).join(', ')) + '.</span>' + (ro ? '' : '<button class="btn sm" data-act="lfCheck" data-fid="lf-check">Check ' + (sum.check.length === 1 ? 'it' : 'them') + '</button>') + '</div>');
    if (sum.newer.length) out.push('<div class="note warn row" data-lf-newer><span class="grow"><b>' + esc(sum.newer.length === 1 ? 'Newer logo? ' + sum.newer[0].name + ' has a different logo online than last year.' : 'Newer logos? ' + sum.newer.length + ' schools have a different logo online than last year:') + '</b>' +
      (sum.newer.length > 1 ? ' ' + esc(sum.newer.map(s => s.name).join(', ')) + '.' : '') + '</span>' + (ro ? '' : '<button class="btn sm" data-act="lfNewer" data-fid="lf-newer">Compare ' + (sum.newer.length === 1 ? 'it' : 'them') + '</button>') + '</div>');  // R-172 part 3 (3303)
    const run = App.tmp.lfDone;
    if (run && run.linked && !ro) out.push('<div class="note row" data-lf-done><span class="grow">' + esc(LF.doneLine(run)) + '</span><button class="btn sm" data-act="lfUndo" data-fid="lf-undo">Undo</button></div>');
    return out.join('');
  },
  doneLine(r) {
    return [r.linked ? plural(r.linked, 'logo') + ' linked' : '', r.low ? r.low + ' of them Low quality' : '', r.check ? r.check + ' to check' : '', r.none ? r.none + ' with no logo found' : '', r.stopped ? 'stopped' : '']
      .filter(Boolean).join(' · ').replace(/^./, c => c.toUpperCase()) + (r.cost ? ' · ' + C.aiMoney(r.cost) : '') + '.';
  },
  /** Find logos online…: the schools it would look for, by group, ticked; the most it can cost; this month against the finder's limit. */
  async open(only) {
    if (App.readOnly()) return;
    const due = C.logoFindDue(App.M, { again: true }), t = App.tmp.lf = { on: {}, info: null, running: false };
    due.forEach(s => { if (only ? s.key === only : C.logoFindState(s) === 'todo') t.on[s.key] = true; });
    this.draw();
    try { t.info = await Api.logoFindInfo(); } catch (e) { t.info = { error: String(e.message || e) }; }
    if (App.tmp.lf === t && !t.running) this.draw();
  },
  draw() {
    const t = App.tmp.lf; if (!t) return;
    const due = C.logoFindDue(App.M, { again: true }), todo = due.filter(s => C.logoFindState(s) === 'todo'), again = due.filter(s => C.logoFindState(s) === 'none');
    const n = due.filter(s => t.on[s.key]).length, inf = t.info, est = C.logoFindEstimate(n, inf ? inf.left : 0);
    const box = s => '<label class="check lf-pick"><input type="checkbox" data-change="lfTick" data-key="' + esc(s.key) + '" data-fid="lf-' + esc(s.key) + '"' + (t.on[s.key] ? ' checked' : '') + '><span>' + esc(s.name) + (s.mascot ? ' <span class="muted">' + esc(s.mascot) + '</span>' : '') + '</span></label>';
    const group = (list, title, k) => list.length ? '<fieldset class="lf-group" data-lf-group="' + esc(k) + '"><legend><b>' + esc(title) + '</b> <button class="linkish" data-act="lfAll" data-k="' + esc(k) + '" data-fid="lf-all-' + esc(k) + '">' + (list.every(s => t.on[s.key]) ? 'None' : 'All') + '</button></legend><div class="lf-boxes">' + list.map(box).join('') + '</div></fieldset>' : '';
    // R-172 part 3 (3300, 3301): the school year's budget; a run that could pass it asks first instead of stopping halfway
    const money = !inf ? '<div class="muted" data-lf-money>Reading this school year’s spending…</div>'
      : inf.error ? '<div class="note bad" data-lf-money>' + esc(inf.error) + '</div>'
      : '<div data-lf-money><b>At most ' + esc(C.aiMoney(est.most)) + '</b> for ' + esc(plural(n, 'school')) + ' (about 30¢ a school at the most; a school the Logo Project’s list places costs about 1¢). This school year: ' + esc(C.aiMoney(inf.used)) + ' of the finder’s ' + esc(C.aiMoney(inf.cap)) + (inf.left < est.most ? '. That’s more than is left: the app asks you first.' : '.') + '</div>';
    const why = !inf ? 'Reading this school year’s spending…' : inf.error ? inf.error : !inf.on ? 'AI is off in Settings › General › AI (Claude).' : !inf.key ? 'Paste your Claude key in Settings › General › AI (Claude) first.' : !n ? 'Tick a school first.' : '';
    const body = !due.length ? '<div class="empty" data-lf-empty>Every school has a logo, or waits for your check. Nothing to look for.</div>'
      : '<div><b>The app looks for each ticked school’s main athletics logo:</b> the Texas HS Logo Project first, then the school’s own sites. A sure, right picture links itself (Found online, with Undo); anything else waits for your check.</div>' +
        group(todo, 'Without a logo (' + todo.length + ')', 'todo') + group(again, 'No logo found before (' + again.length + ')', 'none') + money +
        '<div class="muted" style="font-size:13px">Only each school’s name and mascot go to Claude. Wylie High and Wylie East are never looked for. Found pictures are saved in your PiRaiders folder › Logos › Found online, exactly as downloaded.</div>';
    UI.modal('<div class="modal-h"><div class="modal-t">Find logos online</div><button class="icon-btn" data-act="closeModal" aria-label="Close">' + icon('x') + '</button></div>' +
      '<div class="modal-b stack" data-lf-win>' + body + '</div>' +
      '<div class="modal-f"><span class="grow"></span>' + (why && due.length ? '<span class="muted lf-why" id="lf-why" tabindex="0">' + esc(why) + '</span>' : '') + '<button class="btn" data-act="closeModal">Cancel</button><button class="btn primary" data-act="lfGo" data-fid="lf-go"' + (why ? ' disabled aria-describedby="lf-why"' : '') + '>' + esc(n ? 'Find ' + plural(n, 'logo') : 'Find logos') + '</button></div>', { wide: true });
  },
  /** One school at a time; the window shows a progress line and Stop; the run's rows come back from the server as each finishes. */
  async go(over) {
    const t = App.tmp.lf; if (!t || t.running) return;
    if (Store.pending.size) { await App.save(); if (Store.pending.size) return; }
    const list = C.logoFindDue(App.M, { again: true }).filter(s => t.on[s.key]); if (!list.length) return;
    const af = C.logoFindAskFirst(list.length, t.info ? t.info.left : 0);
    if (af.ask && over !== true) { this.ask(af); return; }
    t.running = true; t.stop = false;
    const run = 'LF' + App.now().replace(/\D/g, '').slice(2, 12) + Math.floor(Math.random() * 90 + 10), done = { run, linked: 0, low: 0, check: 0, none: 0, cost: 0, stopped: false };
    // bug-check: the running window closes only by Stop (Esc presses Stop), and the end closes only this window, never another one
    UI.modal('<div class="modal-h"><div class="modal-t">Find logos online</div></div><div class="modal-b stack" data-lf-win></div><div class="modal-f"></div>', { sticky: true, tag: 'lf-run' });
    const line = (i, s) => {
      const b = $('#overlay [data-lf-win]'); if (!b || !UI.modalIs('lf-run')) return;
      b.innerHTML = '<div data-lf-progress aria-live="polite"><b>' + esc((i + 1) + ' of ' + list.length + ': ' + s.name) + '</b> <span class="muted">' + esc(LF.doneLine(done).replace(/\.$/, '') || 'Looking…') + '</span></div><div class="sl-bar" role="progressbar" aria-label="Schools looked for" aria-valuemin="0" aria-valuemax="' + list.length + '" aria-valuenow="' + i + '"><i style="transform:scaleX(' + (i / list.length).toFixed(3) + ')"></i></div>';
      const f = $('#overlay .modal-f'); if (f && !f.querySelector('[data-fid="lf-stop"]')) f.innerHTML = '<span class="grow"></span><button class="btn" data-act="lfStop" data-fid="lf-stop" data-esc-btn data-esc-stay>Stop</button>';
    };
    for (let i = 0; i < list.length && !t.stop; i++) {
      line(i, list[i]);
      let r; try { r = await Api.logoFind({ key: list[i].key, run, again: true, year: App.viewYear, over: over === true }); } catch (e) { r = { message: String(e.message || e) }; }
      if (r && r.db) { const dropped = Store.rebase(r.db, r.revision); App.rebuild(); if (dropped.length) UI.conflictDialog([], dropped); }
      if (r && r.capped) { done.stopped = true; UI.toast('This school year’s ' + C.aiMoney(r.cap) + ' for the logo finder is used: it stopped. Change it in Settings › General › AI (Claude).', 'err', 10000); break; }
      if (r && r.message) { done.stopped = true; UI.toast(r.message, 'err', 10000); break; }
      if (r && r.s) { if (r.s === 'linked' || r.s === 'low') done.linked++; if (r.s === 'low') done.low++; if (r.s === 'check') done.check++; if (r.s === 'none') done.none++; done.cost += +r.cost || 0; }
    }
    if (t.stop) done.stopped = true;
    t.running = false; App.tmp.lfDone = done; if (UI.modalIs('lf-run')) UI.closeModal(); UI.render();
    UI.toast(LF.doneLine(done), '', 10000, done.linked ? { label: 'Undo', run: () => Act.lfUndo() } : done.check ? { label: 'Check them', run: () => Act.lfCheck() } : null);
  },
  /** R-172 part 3 (3301): the run could cost more than is left this school year: Go ahead anyway · Only the first N · Cancel. */
  ask(af) {
    const t = App.tmp.lf; if (!t) return;
    UI.modal('<div class="modal-h"><div class="modal-t">Find logos online</div><button class="icon-btn" data-act="closeModal" aria-label="Close">' + icon('x') + '</button></div>' +
      '<div class="modal-b stack" data-lf-ask><div><b>This could cost up to ' + esc(C.aiMoney(af.most)) + '; ' + esc(C.aiMoney(af.left)) + ' is left this school year.</b></div><div>' +
      esc((af.fits ? 'Go ahead anyway, or look for only the first ' + plural(af.fits, 'school') + ' (what the budget still covers). ' : 'The budget is used. ') + 'You can raise the budget in Settings › General › AI (Claude).') + '</div></div>' +
      '<div class="modal-f"><span class="grow"></span><button class="btn" data-act="lfDraw">Back</button>' + (af.fits ? '<button class="btn" data-act="lfFirst" data-n="' + esc(String(af.fits)) + '" data-fid="lf-first">Only the first ' + af.fits + '</button>' : '') +
      '<button class="btn primary" data-act="lfOver" data-fid="lf-over">Go ahead anyway</button></div>', { tag: 'lf-ask' });
  },
  first(n) {
    const t = App.tmp.lf; if (!t) return;
    C.logoFindDue(App.M, { again: true }).filter(s => t.on[s.key]).forEach((s, i) => { if (i >= n) t.on[s.key] = false; });
    this.go(false);
  },
  /** R-172 part 3 (3303): Newer logo? The logo on the school now beside the different one the yearly look found; Use the new one · Keep this one. */
  newer() {
    const s = C.logoNewerList(App.M)[0];
    if (!s) { UI.closeModal(); UI.toast('No newer logo is waiting.'); return; }
    const c = C.logoCheckRead(s.logoCheck), w = c.newer, left = C.logoNewerList(App.M).length;
    App.tmp.lfKey = s.key;
    const side = (id, title, size, page) => '<figure class="stack" style="gap:8px;margin:0;align-items:center">' + LOGO.imgId(id, s.name + ' ' + title.toLowerCase()).replace('logo logo-sm', 'logo logo-lg') +
      '<figcaption class="stack" style="gap:2px;align-items:center"><b>' + esc(title) + '</b><span class="muted">' + esc(size) + '</span>' + (page ? '<a href="' + esc(page) + '" target="_blank" rel="noopener noreferrer">Its page ↗</a>' : '') + '</figcaption></figure>';
    UI.modal('<div class="modal-h"><div class="modal-t">Newer logo? ' + esc(s.name) + '</div><button class="icon-btn" data-act="closeModal" aria-label="Close">' + icon('x') + '</button></div>' +
      '<div class="modal-b stack" data-lf-newer-win><div><b>The yearly look found a different logo for ' + esc(s.name + (s.mascot ? ' ' + s.mascot : '')) + '.</b> Schools change logos; the app never swaps one by itself.</div>' +
      '<div class="row" style="gap:24px;justify-content:center;flex-wrap:wrap">' + side(c.cand, 'On it now', (c.w ? c.w + '×' + c.h : '') + (c.at ? ' · found ' + C.fmtDate(c.at.slice(0, 10)) : ''), c.page) +
      side(w.cand, 'Found online now', (w.w ? w.w + '×' + w.h : '') + (w.at ? ' · ' + C.fmtDate(w.at.slice(0, 10)) : ''), w.page) + '</div>' +
      (left > 1 ? '<div class="muted">' + esc((left - 1) + ' more after this one') + '</div>' : '') + '</div>' +
      '<div class="modal-f"><button class="btn" data-act="lfNewerKeep" data-fid="lf-newer-keep">Keep this one</button><span class="grow"></span><button class="btn" data-act="closeModal">Cancel</button><button class="btn primary" data-act="lfNewerUse" data-fid="lf-newer-use">Use the new one</button></div>');
  },
  newerAnswer(use) {
    const s = App.M.schoolByKey[App.tmp.lfKey]; if (!s) return;
    const p = C.logoNewerAnswer(s, use, App.now()); if (!p) return;
    const was = C.schoolLogo(s);
    Store.commit((use ? 'Newer logo used: ' : 'Logo kept: ') + s.name, tx => tx.patch('Schools', s.key, p));
    UI.toast(use ? s.name + '’s newer logo is on.' : s.name + ' keeps its logo.', '', 6000, { label: 'Undo', run: () => Store.undoStep() });
    if (use) RETIRE.auto(C.logoRetireList(App.M, App.M.schoolByKey[s.key], '', was, C.schoolLogo(App.M.schoolByKey[s.key])));  // Q-053: the old one retires by itself
    if (C.logoNewerList(App.M).length) this.newer(); else UI.closeModal();
  },
  /** Check a logo: the next waiting school's picture, its page and the reason; Use it · Not this one. */
  check() {
    const s = C.logoFindSummary(App.M).check[0];
    if (!s) { UI.closeModal(); UI.toast('No logo is waiting for your check.'); return; }
    const c = C.logoCheckRead(s.logoCheck), left = C.logoFindSummary(App.M).check.length;
    App.tmp.lfKey = s.key;
    UI.modal('<div class="modal-h"><div class="modal-t">Check a logo: ' + esc(s.name) + '</div><button class="icon-btn" data-act="closeModal" aria-label="Close">' + icon('x') + '</button></div>' +
      '<div class="modal-b stack" data-lf-check-win><div class="row" style="gap:16px;align-items:flex-start">' + LOGO.imgId(c.cand, s.name + ' logo found online').replace('logo logo-sm', 'logo logo-lg') +
      '<div class="stack grow" style="gap:8px"><div><b>Is this ' + esc(s.name + (s.mascot ? ' ' + s.mascot : '')) + '’s main logo?</b></div><div>' + esc(c.why) + '</div>' +
      (c.page ? '<div><a href="' + esc(c.page) + '" target="_blank" rel="noopener noreferrer" data-fid="lf-page">Open the page it came from ↗</a></div>' : '') +
      '<div class="muted">' + esc((c.w ? c.w + '×' + c.h + ' pixels · ' : '') + (c.how === 'code' ? 'Placed by the app on the Texas HS Logo Project' : 'Found by Claude') + (left > 1 ? ' · ' + (left - 1) + ' more after this one' : '')) + '</div></div></div></div>' +
      '<div class="modal-f"><button class="btn" data-act="lfNo" data-fid="lf-no">Not this one</button><span class="grow"></span><button class="btn" data-act="closeModal">Cancel</button><button class="btn primary" data-act="lfYes" data-fid="lf-yes">Use it</button></div>');
  },
  answer(use) {
    const s = App.M.schoolByKey[App.tmp.lfKey]; if (!s) return;
    const p = C.logoCheckAnswer(s, use, App.now()); if (!p) return;
    Store.commit((use ? 'Logo checked: ' : 'Logo not this one: ') + s.name, tx => tx.patch('Schools', s.key, p));
    UI.toast(use ? s.name + '’s logo is on.' : 'Put aside. ' + s.name + ' shows No logo found.', '', 6000, { label: 'Undo', run: () => Store.undoStep() });
    if (C.logoFindSummary(App.M).check.length) this.check(); else UI.closeModal();
  }
};
Object.assign(Act, {
  lfOpen(el) { LF.open(el && el.dataset && el.dataset.key || ''); },
  lfTick(el) { const t = App.tmp.lf; if (!t) return; t.on[el.dataset.key] = !!el.checked; LF.draw(); const f = $('#overlay [data-fid="lf-' + cssv(el.dataset.key) + '"]'); if (f) f.focus(); },
  lfAll(el) {
    const t = App.tmp.lf; if (!t) return;
    const list = C.logoFindDue(App.M, { again: true }).filter(s => C.logoFindState(s) === el.dataset.k), all = list.every(s => t.on[s.key]);
    list.forEach(s => { t.on[s.key] = !all; }); LF.draw();
  },
  lfGo() { LF.go(); },
  lfDraw() { LF.draw(); },
  lfOver() { LF.go(true); },
  lfFirst(el) { LF.first(+el.dataset.n || 0); },
  lfNewer() { LF.newer(); },
  lfNewerUse() { LF.newerAnswer(true); },
  lfNewerKeep() { LF.newerAnswer(false); },
  lfStop() { const t = App.tmp.lf; if (t) t.stop = true; const b = $('#overlay [data-fid="lf-stop"]'); if (b) { b.disabled = true; b.textContent = 'Stopping after this school…'; } },
  lfCheck() { LF.check(); },
  lfYes() { LF.answer(true); },
  lfNo() { LF.answer(false); },
  /** Today's Check them (3133): the overnight run's logos are marked seen (so the line goes) and Library › Schools opens. */
  lfSeen(el) {
    const lf = C.logoFoundOvernight(App.M, App.M.now); if (!lf || App.readOnly()) { UI.goTo({ tab: 'e-schools' }); return; }
    Store.commit('Logos found overnight: checked', tx => lf.schools.forEach(s => { const p = C.logoSeenPatch(s, App.now()); if (p) tx.patch('Schools', s.key, p); }));
    UI.goTo({ tab: 'e-schools', ui: { schShow: 'az' }, to: '[data-sc-row="' + cssv(lf.schools[0].key) + '"]' });
  },
  lfUndoNight(el) { App.tmp.lfDone = { run: String(el.dataset.run || '') }; return Act.lfUndo(); },
  async lfUndo() {
    const d = App.tmp.lfDone; if (!d || !d.run) return;
    if (Store.pending.size) { await App.save(); if (Store.pending.size) return; }
    let r; try { r = await Api.logoFindUndo({ run: d.run, year: App.viewYear }); } catch (e) { r = { message: String(e.message || e) }; }
    if (r && r.db) { const dropped = Store.rebase(r.db, r.revision); App.rebuild(); if (dropped.length) UI.conflictDialog([], dropped); }
    App.tmp.lfDone = null; UI.render();
    UI.toast(r && r.message ? r.message : 'Undone: ' + plural((r && r.undone) || 0, 'logo') + ' taken off. The pictures stay in Drive.', r && r.message ? 'err' : '');
  }
});
['lfOpen', 'lfGo', 'lfOver', 'lfFirst', 'lfNewer', 'lfNewerUse', 'lfNewerKeep', 'lfYes', 'lfNo', 'lfUndo', 'lfSeen', 'lfUndoNight'].forEach(a => EDIT_ACTS.add(a));

/* Organize logos… (asked for Dec 16): every school's logo in the app's Logos folder in Drive, named by its school, mascot and Shorthand; the
 * other files of the logo folders he ticks go to its To organize folder. The window lists it all first; Undo puts the last run back. The rules
 * are in core (logoFilePlan); the server moves (Api.logoOrganize). Download all logos is a zip named by Shorthand (Api.boardZip). */
const LORG = {
  /** The Logos folder's link, once the app has organized it. */
  link() {
    const f = C.logoFilingRead(App.M.settings); if (!f || !f.folder) return '';
    return '<a class="btn sm" href="https://drive.google.com/drive/folders/' + esc(f.folder) + '" target="_blank" rel="noopener noreferrer" data-lo-link>Logos folder ↗</a>';
  },
  async saved() { if (Store.pending.size) await App.save(); return !Store.pending.size; },
  async open() {
    if (App.readOnly() || !(await this.saved())) return;
    const t = App.tmp.lo = { res: null, on: {} };
    this.draw();
    let r; try { r = await Api.logoOrganize({}); } catch (e) { r = { error: String(e.message || e) }; }
    if (App.tmp.lo !== t) return;
    this.got(r); this.draw();
  },
  got(r) { const t = App.tmp.lo; t.res = r; t.on = {}; ((r.plan || {}).folders || []).forEach(d => { t.on[d.id] = d.on; }); },
  count() { const t = App.tmp.lo, P = t.res && t.res.plan; return P ? P.logos.length + P.folders.filter(d => t.on[d.id]).reduce((n, d) => n + d.files.length, 0) : 0; },
  draw() {
    const t = App.tmp.lo; if (!t) return;
    const r = t.res, P = r && r.plan, n = this.count(), names = (l, f) => '<ul class="muted" style="margin:4px 0 0;padding-left:16px;max-height:240px;overflow:auto">' + l.map(x => '<li>' + f(x) + '</li>').join('') + '</ul>';
    let body;
    if (!r) body = BUSY.line('Looking at your logo folders in Drive…', 'data-lo-wait');
    else if (r.error) body = '<div class="note bad" data-lo-err>' + esc(r.error) + '</div>';
    else body = (r.message ? '<div class="note" data-lo-done>' + esc(r.message) + '</div>' : '') +
      '<div>Every school’s logo goes in <b>' + esc(r.folder.where) + '</b>' + (r.folder.url ? ' (<a href="' + esc(r.folder.url) + '" target="_blank" rel="noopener noreferrer">open in Drive ↗</a>)' : '') + ', named by its school, mascot and Shorthand. Nothing is deleted, and links to the files keep working.</div>' +
      '<div data-lo-logos><b>' + esc(P.logos.length ? plural(P.logos.length, 'logo') + ' to move or rename' : 'Every logo is in place') + '</b>' + (P.right && P.logos.length ? '<span class="muted"> · ' + P.right + ' already in place</span>' : '') +
        (P.logos.length ? '<details><summary>Show the new names</summary>' + names(P.logos, x => esc(x.old) + ' → ' + esc(x.to)) + '</details>' : '') + '</div>' +
      (P.folders.length ? '<fieldset class="lf-group" data-lo-others><legend><b>Files that aren’t a school’s logo</b></legend><div class="muted">Tick a folder to move its files into ' + esc(r.folder.name + ' › ' + C.LOGO_ORG_NAME) + '. Leave a folder unticked if a graphics project uses its files.</div>' +
        P.folders.map(d => '<div><label class="check"><input type="checkbox" data-change="loTick" data-id="' + esc(d.id) + '" data-fid="lo-' + esc(d.id) + '"' + (t.on[d.id] ? ' checked' : '') + '><span>' + esc(d.name) + ' <span class="muted">· ' + esc(plural(d.files.length, 'file')) + '</span></span></label><details><summary>Show the files</summary>' + names(d.files, x => esc(x.name)) + '</details></div>').join('') + '</fieldset>' : '') +
      (r.shared ? '<div class="note warn" data-lo-shared>Your Logos folder is shared with someone, so only logos move into it. Files that aren’t a school’s logo stay where they are.</div>' : '') +
      (P.links.length ? '<div class="muted" data-lo-links>On a web link, so there’s no file to move: ' + esc(P.links.join(', ')) + '.</div>' : '') +
      (P.stays.length ? '<details data-lo-stays><summary>' + esc(plural(P.stays.length, 'file')) + ' will stay where ' + (P.stays.length === 1 ? 'it is' : 'they are') + '</summary>' + names(P.stays, x => esc(x.name + ': ' + x.why)) + '</details>' : '') +
      (r.more ? '<div class="muted">' + esc(plural(r.more, 'more file')) + ' not read yet. Organize again after this.</div>' : '');
    UI.modal('<div class="modal-h"><div class="modal-t">Organize logos</div><button class="icon-btn" data-act="closeModal" aria-label="Close">' + icon('x') + '</button></div><div class="modal-b stack" data-lo-win>' + body + '</div>' +
      '<div class="modal-f">' + (r && r.undo ? '<button class="btn" data-act="loUndo" data-fid="lo-undo">Undo the last run (' + esc(plural(r.undo.count, 'file')) + ')</button>' : '') + '<span class="grow"></span><button class="btn" data-act="closeModal">' + (r && !n ? 'Close' : 'Cancel') + '</button>' +
      (r && !r.error && !n ? '' : '<button class="btn primary" data-act="loGo" data-fid="lo-go"' + (n ? '' : ' disabled') + '>' + (n ? 'Organize ' + esc(plural(n, 'file')) : 'Organize') + '</button>') + '</div>', { wide: true, tag: 'lo' });
  },
  /** Move or Undo: the server works in turns of a few minutes, so the page calls until none are left. */
  async run(p, words) {
    const t = App.tmp.lo; if (!t || t.busy || App.readOnly()) return;
    if (!(await this.saved())) return;
    t.busy = true;
    UI.modal('<div class="modal-h"><div class="modal-t">Organize logos</div></div><div class="modal-b stack" data-lo-win>' + BUSY.line(words, 'data-lo-busy') + '<div class="muted">This can take a few minutes. Keep this page open.</div></div>', { sticky: true, tag: 'lo-run' });
    let r, done = 0;
    try { do { r = await Api.logoOrganize(Object.assign({ year: App.viewYear }, p)); done += r.moved; } while (r.left && r.moved); if (r.left) r.error = 'Drive stopped answering after ' + plural(done, 'file') + '. Open Organize logos… again to carry on.'; }
    catch (e) { r = { error: String(e.message || e) + (done ? ' ' + plural(done, 'file') + ' had moved already.' : '') }; }
    t.busy = false;
    if (r.db) { const dropped = Store.rebase(r.db, r.revision); App.rebuild(); if (dropped.length) UI.conflictDialog([], dropped); }
    this.got(r); if (UI.modalIs('lo-run')) { UI.closeModal(); UI.render(); this.draw(); } else UI.render();
  },
  /** Download all logos: a window names the schools left out first, as Download for the board › Logos does. */
  zip(anyway) {
    const Z = C.schoolLogoZipList(App.M);
    if (!Z.files.length) { UI.toast('Nothing to download yet. ' + C.boardLogoMissingText(Z.missing).join(' '), 'err', 10000); return; }
    if (Z.missing.length && anyway !== true) {
      UI.modal('<div class="modal-h"><div class="modal-t">Download all logos</div><button class="icon-btn" data-act="closeModal" aria-label="Close">' + icon('x') + '</button></div>' +
        '<div class="modal-b stack" data-lo-zip-check><div class="note warn">' + C.boardLogoMissingText(Z.missing).map(x => '<div>' + esc(x) + '</div>').join('') + '</div><div>The zip will have the other ' + esc(plural(Z.files.length, 'logo')) + '.</div></div>' +
        '<div class="modal-f"><button class="btn" data-act="bdLogoZipFill" data-fid="lo-zip-fix">Fill them in</button><span class="grow"></span><button class="btn" data-act="closeModal">Cancel</button><button class="btn primary" data-act="loZipGo" data-fid="lo-zip-go">Download ' + esc(plural(Z.files.length, 'logo')) + '</button></div>');
      return;
    }
    UI.closeModal();
    return Act.bdZip({ dataset: { alllogos: '1' } });
  }
};
Object.assign(Act, {
  loOpen() { return LORG.open(); },
  loTick(el) { const t = App.tmp.lo; if (!t) return; t.on[el.dataset.id] = !!el.checked; const n = LORG.count(), b = $('#overlay [data-fid="lo-go"]'); if (!b) { LORG.draw(); const f = $('#overlay [data-fid="lo-' + cssv(el.dataset.id) + '"]'); if (f) f.focus(); return; } b.disabled = !n; b.textContent = n ? 'Organize ' + plural(n, 'file') : 'Organize'; },
  loGo() { const t = App.tmp.lo; if (t) return LORG.run({ move: true, folders: Object.keys(t.on).filter(id => t.on[id]) }, 'Organizing your logos in Drive…'); },
  loUndo() { return LORG.run({ undo: true }, 'Putting the files back…'); },
  loZip() { return LORG.zip(); },
  loZipGo() { return LORG.zip(true); }
});
['loOpen', 'loGo', 'loUndo'].forEach(a => EDIT_ACTS.add(a));

/* R-158 part 2 (row 9o; decisions 3074, 3076, 3077): Clean up names with Claude… on Library › Schools. One window: what goes and about what it
 * costs (nothing sent until Ask Claude), then the check list in groups (Fix the name · Merge into the school you already have · Fill a blank
 * mascot · Suggest a Shorthand code), a tick a row, Apply = one change saved at once with Undo (IMPW.saved). The rules are in core
 * (schoolNamesAsk, schoolNameFixes, schoolFixOps); the server makes the one call (Api.aiSchoolNames). */
const SCN = {
  async open() {
    if (App.readOnly() || !App.M.schools.length) return;
    const t = App.tmp.scn = { stage: 'ask', est: null, plan: null, on: {}, busy: false };
    this.draw();
    try { t.est = await Api.aiSchoolNames({ estimate: true }); } catch (e) { t.est = { error: String(e.message || e) }; }
    if (App.tmp.scn === t && t.stage === 'ask') this.draw();
  },
  head() { return '<div class="modal-h"><div class="modal-t">Clean up school names with Claude</div><button class="icon-btn" data-act="closeModal" aria-label="Close">' + icon('x') + '</button></div>'; },
  sent(est) {
    return 'Sent: school names, Also called, mascots, codes and which sports play them. No student details.' + (est && est.cost !== undefined ? ' ' + C.centsText(est.cost).replace(/^./, c => c.toUpperCase()) + ' on your Claude key' + '.' : '');
  },
  draw() {
    const t = App.tmp.scn; if (!t) return;
    if (t.stage !== 'check') {
      const est = t.est, n = App.M.schools.length;
      const why = t.busy ? '' : !est ? 'Reading what it costs…' : est.error ? est.error : '';
      const body = t.busy ? '<div data-scn-busy aria-live="polite"><span class="spin" aria-hidden="true"></span> Claude is reading your ' + esc(plural(n, 'school')) + '… This takes about half a minute.</div>'
        : '<div><b>Claude reads your ' + esc(plural(n, 'school')) + ' and suggests fixes:</b> a name the import wrote, a school on the list twice, a blank mascot, a Shorthand code to try. Nothing changes until you tick and press Apply; one Undo brings it all back.</div>' +
          '<div class="muted" data-scn-sent style="font-size:13px">' + esc(this.sent(est)) + '</div>' + (est && est.error ? '<div class="note bad" data-scn-err>' + esc(est.error) + '</div>' : '');
      UI.modal(this.head() + '<div class="modal-b stack" data-scn-win>' + body + '</div>' +
        IMPW.foot({ busy: t.busy, why, go: { act: 'scnAsk', label: 'Ask Claude', disabled: !!why || t.busy, fid: 'scn-ask' } }), { wide: true, sticky: true });
      return;
    }
    const plan = t.plan, rows = plan.groups.flatMap(g => g.rows), on = rows.filter(r => t.on[r.id]).length;
    const line = r => {
      const note = r.kind === 'merge' ? (r.why ? r.why + ' · ' : '') + 'one school: the extra row comes off the list and its games come along' : r.kind === 'mascot' && !r.tick && !r.sure ? 'Claude isn’t sure: look first' : r.kind === 'code' ? (r.why ? r.why + ' · ' : '') + 'a guess in your codes’ style' : r.why;
      return '<label class="check scn-row" data-scn-row="' + esc(r.id) + '"><input type="checkbox" data-change="scnTick" data-id="' + esc(r.id) + '" data-fid="scn-' + esc(r.id.replace(/\W+/g, '-')) + '"' + (t.on[r.id] ? ' checked' : '') + '>' +
        '<span><b>' + esc(r.from) + '</b> → <b>' + esc(r.to) + '</b>' + (r.ours ? ' ' + tag('our school', 'outline') : '') + (note ? ' <span class="muted">' + esc(note) + '</span>' : '') + '</span></label>';
    };
    const group = g => '<fieldset class="lf-group" data-scn-group="' + esc(g.id) + '"><legend><b>' + esc(g.label) + '</b> <span class="muted">· ' + g.rows.length + (g.id === 'code' ? ' · not ticked: check them against the display first' : '') + '</span></legend>' +
      '<div class="stack" style="gap:4px">' + g.rows.map(line).join('') + '</div></fieldset>';
    const body = !rows.length ? '<div class="empty" data-scn-empty>Nothing to clean up: Claude found nothing to fix in your ' + esc(plural(t.read || App.M.schools.length, 'school')) + '.</div>'
      : '<div data-scn-lead>Claude read your ' + esc(plural(t.read || App.M.schools.length, 'school')) + ' and suggests ' + esc(plural(rows.length, 'change')) + '. ' + rows.filter(r => r.tick).length + ' ' + (rows.filter(r => r.tick).length === 1 ? 'is' : 'are') + ' ticked. Nothing changes until you press Apply; one Undo brings it all back.</div>' +
        plan.groups.map(group).join('') +
        '<div class="muted" style="font-size:13px" data-scn-never>Never changed: a name, mascot or code you typed (Claude only fills blanks and fixes what the import wrote); your games’ own text. A merged school’s spellings are kept as Also called, so its games still match.</div>';
    UI.modal(this.head() + '<div class="modal-b stack" data-scn-win>' + body + '</div>' +
      (rows.length ? IMPW.foot({ left: '<span class="muted" data-scn-count>' + esc(on + ' of ' + rows.length + ' ticked') + '</span>', why: on ? '' : 'Tick a change first.', go: { act: 'scnApply', label: on ? 'Apply ' + plural(on, 'change') : 'Apply', disabled: !on, fid: 'scn-apply' } })
        : '<div class="modal-f"><span class="grow"></span><button class="btn primary" data-act="closeModal" data-fid="scn-close">Close</button></div>'), { wide: true, sticky: true });
  }
};
Object.assign(Act, {
  scnOpen() { SCN.open(); },
  async scnAsk() {
    const t = App.tmp.scn; if (!t || t.busy) return;
    if (Store.pending.size) { await App.save(); if (Store.pending.size) return; }  // the server reads the Sheet
    t.busy = true; SCN.draw();
    let r; try { r = await Api.aiSchoolNames({}); } catch (e) { r = { error: String(e.message || e) }; }
    if (App.tmp.scn !== t) return;
    t.busy = false;
    if (r.error) { t.est = Object.assign({}, t.est, { error: r.error }); SCN.draw(); return; }
    t.stage = 'check'; t.plan = r.plan; t.read = r.schools; t.on = {};
    r.plan.groups.forEach(g => g.rows.forEach(x => { if (x.tick) t.on[x.id] = true; }));
    SCN.draw();
  },
  scnTick(el) { const t = App.tmp.scn; if (!t || !t.plan) return; t.on[el.dataset.id] = !!el.checked; const keep = el.dataset.fid; SCN.draw(); const f = $('#overlay [data-fid="' + cssv(keep) + '"]'); if (f) f.focus(); },
  async scnApply() {
    const t = App.tmp.scn; if (!t || !t.plan) return;
    const ops = C.schoolFixOps(App.M, t.plan, Object.keys(t.on).filter(k => t.on[k]), App.now()); if (!ops.count) return;
    Store.commit('Clean up school names: ' + plural(ops.count, 'change'), tx => { ops.dels.forEach(k => tx.del('Schools', k)); ops.puts.forEach(p => tx.patch('Schools', p.key, p.fields)); });
    delete App.tmp.scn; UI.closeModal();
    await IMPW.saved('School names cleaned up: ' + plural(ops.count, 'change'));
  }
});
['scnOpen', 'scnAsk', 'scnTick', 'scnApply'].forEach(a => EDIT_ACTS.add(a));
