/* R-178 part 1 (decisions 3841–3846): Files and Run of show are two tabs; the Run of show tab is ROSTAB (view-ros.js). */
/* 2.86.0 (R-118 slice 3, decisions 2187, 2256–2264): the event page. Events › List and Independent › Games › List draw the
 * picked event as one page with five tabs (Summary, Crew or Sign-up, Files and run of show, Board, Prep) instead of nine panels stacked
 * five screens tall. What each tab holds and when it needs you is one core rule (C.eventPageTabs); this file only draws it.
 * Every way in (Today, the Grid's file count, Board, Schedule, a flash target) lands on the tab for its work (EVP.seek, UI.flash). */
const EVP = {
  /** Where a landing's target lives: a selector that names one of these is on that tab (2260). First match wins. */
  MARK: [['[data-files', 'files'], ['[data-mc-box', 'files'], ['[data-mc', 'files'], ['[data-ros', 'ros'], ['[data-ed-', 'ros'], ['[data-fid="ed-', 'ros'], ['[data-stored', 'ros'],  // R-178 part 1 (3842): the run of show has its own tab
    ['[data-fid="ef-rundown', 'ros'], ['[data-fid="ef-ai-rundown', 'ros'], ['[data-fid="ef-', 'files'], ['[data-fid="ros-', 'ros'], ['[data-ef', 'files'], ['#efKind', 'files'],
    ['[data-act="efRundown', 'ros'], ['[data-act="ef', 'files'], ['[data-change="ef', 'files'], ['[data-act="ros', 'ros'], ['[data-act="aiRdPick', 'ros'], ['[data-act="mimpOpen"', 'files'], ['[data-act="chkHide"][data-check^="media', 'files'],
    ['[data-board', 'board'], ['[data-bd-', 'board'], ['[data-fid="bd-', 'board'], ['[data-act="bd', 'board'], ['[data-change="bd', 'board'],
    ['[data-prep', 'prep'], ['[data-gearcheck', 'prep'], ['[data-gc-', 'prep'], ['[data-fid="gc-', 'prep'], ['[data-trips', 'prep'], ['#newTask', 'prep'], ['[data-fid="newTask', 'prep'],
    ['[data-act="task', 'prep'], ['[data-change="task', 'prep'], ['[data-change="ftStatus"', 'prep'], ['[data-act="ftOpen"', 'prep'], ['[data-act="invGear', 'prep'], ['.task', 'prep'],
    ['[data-attendance', 'crew'], ['[data-shifts', 'crew'], ['[data-evcrew', 'crew'], ['[data-fid="sh-n-', 'crew'], ['[data-fid="sh-t-', 'crew'], ['[data-fid="sh-f-', 'crew'], ['[data-fid="sh-c', 'crew'],
    ['[data-act="addShift"', 'crew'], ['[data-act="evDelete"][data-shift', 'crew'], ['[data-change="sh', 'crew'], ['[data-act="att', 'crew'], ['[data-change="att', 'crew'], ['[data-act="wl', 'crew'],
    ['[data-act="gotoShift"', 'crew'], ['[data-act="remindNonResp"', 'crew'], ['.att-row', 'crew'], ['[data-change="indOffer"', 'crew'],
    ['[data-contacts', 'summary'], ['[data-ct-ev', 'summary'], ['[data-fid="ct-', 'summary'], ['[data-fid="ev-', 'summary'], ['[data-change="ev', 'summary'], ['[data-act="evDup"', 'summary'],
    ['[data-act="evDelete"', 'summary'], ['[data-act="fixVenue"', 'summary'], ['[data-act="ct', 'summary'],
    ['[data-trn-strip', 'summary'], ['[data-evnotes', 'notes'], ['[data-note=', 'notes'], ['[data-act="noteAdd"', 'notes'],  // R-165
    ['[data-k="Custom', 'crew'], ['[data-k="Shift Name"', 'crew'], ['[data-k="Timing"', 'crew'], ['[data-k="Availability Form"', 'crew'], ['[data-k="Field Trip Needed"', 'crew'], ['[data-k="', 'summary']],
  /** Today's rows that open an event, by their To-do source: the tab and the button's words (2262). */
  SRC: { script: ['files', 'Files'], sponsor: ['files', 'Files'], rosprint: ['ros', 'Run of show'], attendance: ['crew', 'Attendance'], prep: ['prep', 'Prep tasks'] },  // R-178 part 1: rosprint, Print preview is on Run of show
  /** Is an event page on screen? (List, in Events or Independent › Games.) */
  shown() { const u = App.ui; return (u.tab === 'events' || u.tab === 'i-games') && u.evView === 'list' && !!$('[data-evp]'); },
  tabOf(sel) { for (const [m, t] of EVP.MARK) if (String(sel).indexOf(m) >= 0) return t; return ''; },
  /** Before UI.flash looks for its target: when nothing on screen matches and the target lives on another tab, switch to it. */
  seek(sel) {
    if (typeof sel !== 'string' || !EVP.shown()) return false;
    const list = sel.split('||').map(s => s.trim());
    for (const s of list) { let el = null; try { el = $(s); } catch (e) { el = null; } if (el) return false; }
    // 2.95.3 (R-119 #8, 2455): a date, time or crew call box is behind the When line's Edit: open it (on the Summary tab)
    const ev = App.M.eventByKey[App.ui.eventKey];
    if (ev && App.tmp.evWhen !== ev.key && list.some(s => /ev-Event (Date|Start|End)|data-k="Event (Date|Start|End)"|sh-(start|end)-|shCrew/.test(s))) { App.tmp.evWhen = ev.key; App.ui.evTab = 'summary'; App.persistUI(); return true; }
    for (const s of list) { const t = EVP.tabOf(s); if (t && t !== App.ui.evTab) { App.ui.evTab = t; App.persistUI(); return true; } }
    return false;
  },
  /** The tab on screen: the one you picked, if this event has it. */
  cur(info) { const t = App.ui.evTab; return info.tabs.some(x => x.key === t) ? t : 'summary'; },
  /** One blue button (2259): every button in html outlined, then the first one carrying sel made the main one. */
  one(html, sel) {
    html = html.replace(/(<(?:button|a)\b[^>]*\bclass="[^"]*?)\s+primary\b/g, '$1').replace(/(<(?:button|a)\b[^>]*\bclass=")primary\s+/g, '$1');
    if (!sel) return html;
    const i = html.indexOf(sel); if (i < 0) return html;
    const s = html.lastIndexOf('<', i), e = html.indexOf('>', i);
    let tag = html.slice(s, e);
    tag = /\bclass="/.test(tag) ? tag.replace(/\bclass="([^"]*)"/, (m, c) => 'class="' + c.replace(/\bghost\b/, '').replace(/\s+/g, ' ').trim() + ' primary"') : tag.replace(/^<(\w+)/, '<$1 class="primary"');
    return html.slice(0, s) + tag + html.slice(e);
  },
  /** The page's head line: when and where. */
  sub(ev) {
    const t = C.isTime(ev.start) ? C.fmtTime(ev.start) + (C.isTime(ev.end) ? '–' + C.fmtTime(ev.end) : '') : '';
    return [ev.date ? C.fmtDate(ev.date) : 'No date yet', t, ev.venue, ev.type].filter(Boolean).join(' · ');
  },
  /** The shift the Crew tab shows (2277): the one you picked if it is this event's, else the first coming one with a role open,
   * else the first that isn't cancelled. */
  crewShift(ev) {
    const M = App.M, live = ev.shifts.filter(s => !s.cancelled), mine = k => ev.shifts.filter(s => s.key === k)[0];
    return mine(App.ui.evShiftKey) || mine(App.ui.shiftKey) || live.filter(s => C.notOver(M, s) && C.coverage(M, s).open > 0)[0] || live[0] || ev.shifts[0] || null;
  },
  /** 2.87.0 (R-118 slice 4, 2277): one shift with Schedule's tools (its roles, the students list); Open in Month for the grid. */
  crew(ev) { const sh = this.crewShift(ev); return sh ? Views.schedule.oneShift(ev, sh) : ''; },
  /** The tab's body, with its one blue button. */
  body(ev, t, info, main) {
    const M = App.M, V = Views.events;
    if (t === 'crew') {
      const att = ev.shifts.find(s => !s.cancelled && C.attendanceOpen(s, M.now.slice(0, 10), false) && String(s.start).slice(0, 16) <= M.now.slice(0, 16) && Object.keys(C.studentsOnShift(M, s)).some(k => !M.attendance[s.key + '|' + k]));
      const open = ev.shifts.find(s => !s.cancelled && C.coverage(M, s).open > 0 && String(s.end) > M.now.slice(0, 16)) || ev.shifts.find(s => !s.cancelled);
      let html = this.crew(ev) + V.shifts(ev) + V.attendance(ev);
      if (ev.independent && !ev.shifts.length) {  // 2.86.0 (5-second test): a game's Sign-up tab leads to every sign-up, its next place
        html = html.replace('</div><div class="panel-b', '<span class="grow"></span><button class="btn sm" data-act="go" data-tab="i-signups" data-fid="evp-signups">Open Sign-ups</button></div><div class="panel-b');
        return this.one(html, 'data-fid="evp-signups"');
      }
      // 2.87.0 (2277; 5-second test, 2280): the tab leads with what the crew needs and its one button, as Summary and Files do:
      // attendance due, else Auto-fill this shift on the shift shown when a role is open, else Open in Month; every shift cancelled: Add shift.
      const sh = this.crewShift(ev), ro = App.readOnly();
      const fill = sh && !ro && sh.mode !== 'Everyone' && !sh.cancelled && C.notOver(M, sh) && C.coverage(M, sh).open > 0;
      const note = (cls, ic, b, t, btn) => '<div class="note ' + cls + ' row evp-lead" data-evp-crewlead>' + icon(ic, 'ico-sm') + '<span><b>' + esc(b) + '</b> ' + esc(t) + '</span><span class="grow"></span>' + btn + '</div>';
      const when = s => C.fmtDate(s.date) + (ev.shifts.length > 1 ? ' (' + (s.distinct ? s.name : s.label) + ')' : '');
      let lead = '';
      if (att && !ro) { const n = C.attendanceCount(M, att); lead = note('warn', 'warn', 'Attendance needs you:', n.marked + ' of ' + n.total + ' marked on ' + when(att) + '.', '<button class="btn primary" data-act="attAll" data-shift="' + esc(att.key) + '" data-fid="evp-att-lead">Mark the rest present</button>'); }
      else if (fill) { const c = C.coverage(M, sh); lead = note('warn', 'warn', 'Crew needs you:', plural(c.open, 'role') + ' open on ' + when(sh) + '.', '<button class="btn primary" data-act="autofill" data-scope="shift" data-shift="' + esc(sh.key) + '" data-fid="evp-fill-' + esc(sh.key) + '">' + icon('spark') + 'Auto-fill this shift</button>'); }
      else if (open && sh && !sh.cancelled) {  // 5-second test round 3 (2280): a full crew says so; Next goes to the tab that needs you, else Open in Month
        const c = C.coverage(M, sh), nx = info.tabs.filter(x => x.key === info.next && x.key !== 'crew')[0], full = sh.mode === 'Everyone' || !c.open;
        lead = note(full ? 'ok' : '', full ? 'check' : 'users', full ? 'The crew is set:' : 'The crew:', (sh.mode === 'Everyone' ? c.filled + ' attending' : c.filled + ' of ' + c.needed + ' filled') + ' on ' + when(sh) + (full ? '. Nothing to do here; change a seat below if plans change.' : '. Change a seat below, or open it beside the month.'),
          nx ? '<button class="btn primary" data-act="evTab" data-v="' + esc(nx.key) + '" data-fid="evp-crew-next">Next: ' + esc(nx.label) + '</button>' : '');
        return lead + this.one(html, nx ? '' : 'data-fid="evp-sched-' + esc(sh.key) + '"');
      }
      return lead ? lead + this.one(html, '') : this.one(html, 'data-act="addShift"');  // bug-check: every shift cancelled: Add shift
    }
    if (t === 'files' && !ev.independent && !App.readOnly() && App.tmp.chain17 === ev.key) {  // 2.94.0 (2349; DESIGN.md › Job chains, 17): after Import media and scripts' Next
      const all = C.mediaChecks(M, ev, { now: App.now() }).filter(c => ev.hidden.indexOf('media:' + c.id) < 0), warn = all.filter(c => c.level === 'warn').length;
      const ros = !!C.gameRundown(M, ev) || C.mediaFiles(M, ev).length > 0;
      const said = warn ? plural(warn, 'warning') + (all.length - warn ? ' and ' + plural(all.length - warn, 'note') : '') + ' below: fix each or mark it It’s fine.' : all.length ? plural(all.length, 'note') + ' below, nothing to fix.' : 'all clear.';
      const btn = ros ? '<button class="btn primary" data-act="rosPreview" data-event="' + esc(ev.key) + '" data-chain="17" data-fid="chain17-next">Next: Run of show</button>' :
        '<button class="btn primary" data-act="chainBoard" data-event="' + esc(ev.key) + '" data-fid="chain17-next">Next: Load the board</button>';
      const lead = '<div class="note' + (warn ? ' warn' : ' ok') + ' row evp-lead" data-chain17>' + icon(warn ? 'warn' : 'check', 'ico-sm') + '<span><b>Media checks:</b> ' + esc(said) + '</span><span class="grow"></span>' + btn + '</div>';
      return lead + this.one(ASSISTF.wrap(ev, FILES.panel(ev, { addTop: true, lead: true })), '');  // R-147 part 2: Ask Claude beside the tab
    }
    if (t === 'files' && !ev.independent && !App.readOnly()) {  // 2.86.0 (5-second test, round 3): the weekly job leads the tab, as Summary's Next does
      const lead = '<div class="note row evp-lead">' + icon('drive', 'ico-sm') + '<span><b>Get this game’s media and run of show ready:</b> bring its media, ads and script in at once.</span><span class="grow"></span>' +
        '<button class="btn primary" data-act="mimpOpen" data-event="' + esc(ev.key) + '" data-fid="ef-import" title="Many files at once, onto this and other events: a Drive folder, an import list, or files you pick or drop">Import media and scripts…</button></div>';
      return lead + this.one(ASSISTF.wrap(ev, FILES.panel(ev, { addTop: true, lead: true })), '');  // R-147 part 2: Ask Claude beside the tab
    }
    if (t === 'ros') {  // R-178 part 1 (3841–3846): the run of show's own tab, Edit rows as the page; Ask Claude docked beside it as on Files
      const html = ASSISTF.wrap(ev, ROSTAB.panel(ev));
      return this.one(html, ['data-fid="ros-preview"', 'data-fid="ros-claude"'].filter(x => html.indexOf(x) >= 0)[0] || '');
    }
    if (t === 'files') { const html = ASSISTF.wrap(ev, FILES.panel(ev, { addTop: true })); return this.one(html, html.indexOf('data-fid="ef-import"') >= 0 ? 'data-fid="ef-import"' : html.indexOf('data-fid="ef-add"') >= 0 ? 'data-fid="ef-add"' : 'data-fid="ef-attach"'); }
    if (t === 'board') {
      // R-158 part 1 (decision 3081): Board and media: the summary line, the Board section without Add a button…, the TriCaster media as a
      // short list in play order, and Open the Board in the Library as the blue button (Add board work… while the event has none).
      const w = C.boardWork(M, ev), sum = C.mediaSummary(M, ev);
      const med = ev.boardOnly ? [] : C.libraryGameLines(M, ev).attached.filter(l => l.kind === 'Media');
      const list = med.length ? '<section class="panel evp-media" data-evp-media><div class="panel-h"><span class="lbl">TriCaster media</span><span class="muted">' + plural(med.length, 'file') + ', in play order</span><span class="grow"></span>' +
        '<button class="linkish" data-act="libOpen" data-tab="e-library" data-event="' + esc(ev.key) + '" data-fid="evp-lib-media">See them in the Library ›</button></div><div class="panel-b"><ol class="evp-mlist">' +
        med.slice(0, 5).map(l => '<li><b' + MEDIAGO.attr('key:' + l.key) + '>' + esc(l.name) + '</b>' + (l.when ? ' <span class="muted">· ' + esc(l.when) + '</span>' : '') + '</li>').join('') + '</ol>' +
        (med.length > 5 ? '<div class="muted">and ' + (med.length - 5) + ' more</div>' : '') + '</div></section>' : '';
      // 5-second test (3153): one button here; the media's way to the Library is a link in the TriCaster media head
      // Q-021: every sport is on Library › Board now; the event page still sends you there only when it holds something for this game (its own
      // buttons, its sport's set, or board work on another of its games), so a bare game keeps Add board work as its one blue button
      const sp = w.any ? null : C.boardSportById(M, C.boardSportOf(M, ev));
      const go = w.any || (sp && (sp.set.length || sp.rows.some(r => r.work.any))) ? '<button class="btn primary" data-act="libOpen" data-tab="board" data-event="' + esc(ev.key) + '" data-fid="evp-lib-board">Open the Board in the Library</button>' : '';
      const top = (sum || go) ? '<div class="row evp-bm-top" style="flex-wrap:wrap;gap:8px;align-items:center">' + (sum ? '<b data-evp-sum>' + esc(sum) + '</b>' : '') + '<span class="grow"></span>' + go + '</div>' : '';
      const html = top + BOARD.panel(ev, { page: true }) + list;
      return this.one(html, ['data-fid="evp-lib-board"', 'data-fid="bd-add"'].filter(x => html.indexOf(x) >= 0)[0] || '');
    }
    if (t === 'prep') {
      const html = V.prep(ev) + V.trips(ev) + (typeof INV !== 'undefined' ? INV.gearPanel(ev) : '');
      const all = C.prepFor(M, ev.key), tasks = all.length, open = all.filter(t => !C.bool(t.Done)).length;
      // 2.95.1 (2414): with tasks left to tick, ticking is the work: no filled Add (DESIGN.md › One filled button: lists you edit in place)
      return this.one(html, html.indexOf('data-fid="gc-all"') >= 0 ? 'data-fid="gc-all"' : !tasks && html.indexOf('data-act="taskTemplates"') >= 0 ? 'data-act="taskTemplates"' : open ? '' : 'data-act="taskAdd"');
    }
    if (t === 'notes') {  // R-165 part 1 (2917): your notes on this event; Add a note is the tab's one blue button
      const sec = NOTE.section({ eventKey: ev.key });
      return this.one('<section class="panel" data-evnotes><div class="panel-h"><span class="ds-h2">Notes</span><span class="muted">' + (sec.n ? plural(sec.n, 'note') : 'Only you see them') + '</span><span class="grow"></span>' + sec.add + '</div>' +
        '<div class="panel-b">' + sec.body + '</div></section>', App.readOnly() ? '' : 'data-act="noteAdd"');
    }
    // 2.86.0 (5-second test): what waits on this event leads Summary, in the Needs you look with its button (DESIGN.md › Warnings).
    const nx = info.tabs.filter(x => x.key === info.next)[0];
    const lead = nx ? '<div class="note warn row evp-nextnote" data-evp-next>' + icon('warn', 'ico-sm') + '<span><b>' + esc(nx.label) + ' needs you:</b> ' + esc(nx.why) + '.</span><span class="grow"></span>' +
      '<button class="btn primary" data-act="evTab" data-v="' + esc(nx.key) + '" data-fid="evp-next">Next: ' + esc(nx.label) + '</button></div>' : '';
    return lead + TRN.strip(ev) + this.one(main + CT.panel(ev), '');  // R-166 part 1 (2937): the Training strip
  },
  /** The whole page: head, tabs, the tab's body. main = the Summary's details panel (Views.events.detail). */
  page(ev, main) {
    const info = C.eventPageTabs(App.M, ev, { now: App.now() }), t = this.cur(info), nx = info.tabs.filter(x => x.key === info.next)[0];
    const tabs = '<div class="seg evp-tabs" role="group" aria-label="' + esc(ev.name) + '">' + info.tabs.map(x => '<button class="' + (x.key === t ? 'on' : '') + '" data-act="evTab" data-v="' + esc(x.key) + '" data-fid="evp-tab-' + esc(x.key) + '" aria-pressed="' + (x.key === t) + '"' + (x.why ? ' title="' + esc(x.why) + '"' : '') + '>' +
      esc(x.label) + (x.count !== '' && x.count !== 0 ? '<span class="evp-n">' + esc(String(x.count)) + '</span>' : '') + (x.need ? '<span class="evp-dot" role="img" aria-label="' + esc('needs you: ' + x.why) + '"></span>' : '') + '</button>').join('') + '</div>';
    const next = '';  // 2.86.0 (5-second test): Summary's Next leads its body, not the head
    const head = '<section class="panel evp-head"><div class="evp-top">' + LOGO.pair(ev) + '<div class="evp-id"><h2 class="ds-h2 evp-name">' + esc(ev.name) + '</h2><div class="muted ds-2">' + esc(this.sub(ev)) + '</div></div>' +
      (ev.cancelled ? tag('Cancelled', 'bad') : '') + (ev.tentative ? tag('Date not confirmed', 'dashed') : '') + '<span class="grow"></span>' + next + '</div>' + tabs + '</section>';
    return '<div class="ds evp" data-evp="' + esc(ev.key) + '" data-evp-tab="' + esc(t) + '">' + head + this.body(ev, t, info, main) + '</div>';
  }
};

Object.assign(Act, {
  /** A tab of the event page; it stays when you pick another event (2261). */
  evTab(el) { App.ui.evTab = el.dataset.v || 'summary'; App.persistUI(); UI.render(); },
  /** 2.94.0 (2349; DESIGN.md › Job chains, 17 → 18): the chain's last Next: the game's Board tab, its button ready (job 18, Load the board). */
  chainBoard(el) {
    const k = el.dataset.event; App.tmp.chain17 = null; UI.closeModal();
    Act.openEvent({ dataset: { event: k, etab: 'board' } }); UI.flash('[data-fid="bd-attach"]||[data-fid="bd-add"]', true);
  }
});
