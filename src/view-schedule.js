/* 2.115.0 (R-129 parts 1 and 2, decisions 2804–2809): with a shift open the Students list sits under the grid (sched-pool); Core.schedShifts hides cancelled shifts when ticked. */
/* 2.87.0 (R-118 slice 4, decisions 2270–2279): Schedule is Month with a side panel; one shift on the event page's Crew tab (oneShift).
 * 2.53.0 (R-79): the Shadow pop-up reads an assistant seat's position.
 * Schedule tab: shift view (drag students onto roles) and month preview grid.
 * 2.45.0 (R-62, 1309, 1317): the sliders button opens Tune Auto-fill (view-tune.js; the options pop-up is gone); Act._autoRun/_autoApply; Why's Points by slider (Act._whyParts).
 * 2.43.0 (R-30 Part 2, 1238–1240, 1268, 1279–1289): four more Auto-fill switches and Shadows for juniors; the options and summary name the lead seats (Core.leadWords); moved and planned picks in Why; the shift's Trains tag; Year 2 and up.
 * 2.42.0 (R-30 Part 1, decisions 1230–1237, 1249): five new Auto-fill switches; Learning seat tag; Why shows Next in line and Kept out; Why open? on a slot left open (App.openSlots); the run's Summary; the Big game tag.
 * 2.40.0 (R-58, decisions 1189–1193, 1197): an Attendance box beside each filled position and attendee, the count and Mark the rest present; Events › Attendance lands on the panel.
 * 2.38.0 (R-34, R-51): the shift shows its event's files (Open buttons) and the school stripe; the Month view's column heads too.
 * 2.11.0: a shift with no times counts as upcoming until its day is over (Core.notOver).
 * 2.12.0: the shift's Work, Event and Venue facts open a small editor right there (R-17).
 * 2.21.0 (R-28, decision 620): Auto-fill options are kept in the Settings sheet.
 * 2.28.0 (R-07): taking a posted name off asks who covers (COVER.ask); a marked student asks before going back; Clear warns; the Since the post panel.
 */
'use strict';

Views.schedule = {
  /* 2.87.0 (R-118 slice 4, decisions 2270–2279): Schedule is Month with a side panel. The grid is always on screen; the shift you
   * pick opens in the panel beside it with every tool the Shift view had. App.ui.schedView keeps its old values as the panel's state:
   * 'shift' = the panel is open on App.ui.shiftKey (the default: the shift happening now or next, 2271), 'month' = closed (the hours
   * list instead, 2275). One shift on its own lives on the event page's Crew tab (oneShift, 2277). */
  /** Is the panel open on a shift of the month on screen? */
  panelShift() { const u = App.ui, sh = App.M.shiftByKey[u.shiftKey]; return u.schedView !== 'month' && sh && sh.month === u.month ? sh : null; },
  /** 2.95.2 (bug-check, 2435): the panel's shift is over and its attendance shows there (open, someone on the crew): its count, else null.
   * A cancelled shift or one with nobody on it shows no attendance, so the screen keeps the month's own lead and Auto-fill month. */
  pastAtt(sh) { return this.attAt(sh, true); },
  /** past = true: the shift's day is over; false: today counts too (attendance opens on the day). */
  attAt(sh, past) {
    const M = App.M, today = M.now.slice(0, 10);
    if (!sh || !C.isDate(sh.date) || (past ? sh.date >= today : sh.date > today) || !C.attendanceOpen(sh, today, false)) return null;
    const n = C.attendanceCount(M, sh); return n.total ? n : null;
  },
  /** 2.95.2 (2436): the panel's shift has every student marked (today's or an earlier day's): the title row is its done line. */
  attDone(sh) { const n = this.attAt(sh, false); return n && !n.rest.length ? n : null; },
  /** 2.95.2 (2436): the next event with attendance to record after this shift (DESIGN.md › Job chains, 14), or null. */
  attNext(sh) { return C.attendanceToRecord(App.M, App.M.now.slice(0, 10)).filter(x => !sh || x.key !== sh.key)[0] || null; },
  render() {
    const M = App.M, u = App.ui, waiting = App.suggestions.length + App.shadowSugg.length > 0;
    const mo = C.fmtMonth(u.month).split(' ')[0], ps = this.panelShift(), att = this.pastAtt(ps) || this.attDone(ps), pastOpen = !!att;
    // 2279: the title row says what the screen is for, and the next step when suggestions wait.
    // 2.95.1 (2424): a shift that's over: the lead is about its attendance. 2.95.2 (bug-check, 2435): only when the panel really shows
    // attendance for it (not a cancelled shift, not one with nobody on it), else the month's own lead.
    // 2.95.2 (2436; 2/4 after Mark the rest present: "banner, toast and panel compete"): once it's recorded, the lead is the done line and
    // carries the Next to the next event with attendance to record (filled); the message after Mark the rest present keeps only Undo.
    const nx = att && !att.rest.length && !waiting ? this.attNext(ps) : null;
    const lead = waiting ? 'Check the dashed names, then Accept all.' : att ? (att.rest.length ? 'Record ' + C.fmtDate(ps.date) + '’s attendance in the panel: mark who came, or Mark the rest present.' : C.fmtDate(ps.date) + '’s attendance is recorded' + (Store.pending.size ? ' (Save to Sheet keeps it)' : '') + '.' + (nx ? ' Next to record: ' + C.fmtDate(nx.date) + ' ' + nx.label + '.' : '')) : !M.shifts.length ? 'Nothing to fill yet: no shifts this school year.' /* B-05 (2.107.1) */ : 'Build ' + mo + '’s crews: Auto-fill month, then Accept all. Click a shift to open it here.';
    const head = '<div class="page-head"><h1 class="ds-title">Schedule</h1>' + UI.monthCtl() + '<span class="muted sched-lead" data-fid="sched-lead">' + esc(lead) + '</span>' +
      '<span class="grow"></span>' +
      (nx ? '<button class="btn primary" data-act="attNextGo" data-shift="' + esc(nx.key) + '" data-fid="sched-att-next">Next: ' + esc(C.fmtDate(nx.date)) + ' attendance</button>' : '') +
      // 2276: always the month on screen; outlined while suggestions wait (Accept all is the blue one then)
      // 2.95.1 (R-118 step 6 release 4b, 2424): outlined too while the panel holds a shift that's over: its work is attendance
      // (Mark the rest present, then its Next), not filling the month
      '<button class="btn' + (waiting || pastOpen || !M.shifts.length ? '' : ' primary') + '" data-act="autofill" data-scope="month" data-fid="sched-autofill"' + (App.readOnly() ? ' disabled' : '') + '>' + icon('spark') + 'Auto-fill month</button>' +
      '<button class="icon-btn" data-act="autoOptions" aria-label="Tune Auto-fill" title="Tune Auto-fill: sliders and options">' + icon('sliders') + '</button>' +
      '<button class="btn sm" data-act="moreMenu" aria-haspopup="true">More</button></div>';
    if (!M.shifts.length) {  // B-05 (2.107.1): events with no shifts say so (Data check's Add a shift fixes them), not "Add events"
      const bare = C.healthCheck(M.db, M).filter(i => i.code === 'noShifts').length;
      return '<div class="ds sched-page">' + head + '<div class="panel empty" data-fid="sched-empty">' + (bare ?
        'No shifts in ' + esc(App.viewYear) + ' yet: ' + plural(bare, 'event has', 'events have') + ' no shifts, so there’s nothing to fill. Data check adds a shift to each with its type’s crew and times. <button class="btn sm primary" data-act="goSetup" data-v="health">Open Data check</button>' :
        'No shifts in ' + esc(App.viewYear) + ' yet. Add events in the Events tab.') + '</div></div>';
    }
    return '<div class="ds sched-page">' + head + this.suggestBar() + this.month() + '</div>';
  },
  suggestBar() {
    const n = App.suggestions.length, ns = App.shadowSugg.length; if (!n && !ns) return '';
    const shifts = new Set(App.suggestions.map(p => p.shift).concat(App.shadowSugg.map(p => p.shift))).size;
    const shadows = App.suggestions.filter(p => p.shadow).length + ns;
    // 2.87.0 (2272): ✓ and × on each are in the shift beside the grid
    return '<div class="note info row sched-sugg"><span class="sched-sugg-t">' + icon('spark') + '<span>' + (n ? plural(n, 'suggestion') : 'No new people') + (shadows ? ' and ' + plural(shadows, 'shadow') : '') + ' on ' + plural(shifts, 'shift') + (!n ? ' (open the shift to see them)' : ' (dashed)') + '. Accept them all, click a dashed name to accept just that one, or open a shift for ✓ and × on each' + (shadows ? ' and its shadows' : '') + '.</span></span><span class="grow"></span>' +
      '<button class="btn sm" data-act="rejectAll">Discard suggestions</button><button class="btn sm primary" data-act="acceptAll">Accept all</button></div>';
  },

  /* ---------------- one shift: the panel beside Month (2272) and the event page's Crew tab (2277) */
  /** The shift's facts: Work, Event and Venue edit in place (2.12.0, R-17). */
  facts(sh) {
    const ev = sh.event;
    const status = sh.cancelled ? tag('Cancelled', 'bad') : sh.status === 'Completed' ? tag('Completed', 'outline') : sh.status === 'In progress' ? tag('In progress', 'warn') : '';
    return '<div class="facts">' +
      // 2.12.0 (R-17): Work, Event and Venue open a small editor right here.
      '<div><span class="k">Work </span>' + Views.schedule.factBtn('<b>' + esc(C.fmtDate(sh.date)) + ', ' + esc(C.fmtRange(sh.start, sh.end)) + '</b>', 'calWhen', ' data-shift="' + esc(sh.key) + '"', 'Change this shift’s work time') + ' <span class="k">(' + C.fmtHours(sh.hours) + ')</span></div>' +
      '<div><span class="k">Event </span>' + Views.schedule.factBtn('<b>' + esc(C.fmtTime(ev.start)) + '</b>', 'evPop', ' data-event="' + esc(ev.key) + '"', 'Edit the event: date, times, venue') + ' <span class="k">· ' + esc(ev.type) + (ev.away ? ' vs ' + esc(ev.away) : '') + '</span></div>' +
      '<div><span class="k">Venue </span>' + Views.schedule.factBtn('<b>' + esc(ev.venue || '—') + '</b>', 'evPop', ' data-event="' + esc(ev.key) + '"', 'Edit the event: date, times, venue') + '</div>' +
      (FILES.links(ev) ? '<div class="sh-files"><span class="k">Files </span>' + FILES.links(ev) + '</div>' : '') +  // 2.39.1: no bare label when only media are on it  // 2.38.0 (R-34): one tap from the shift, on a phone too
      '<div><span class="k">Broadcast </span>' + (ev.broadcast ? '<b>' + esc(ev.channel || 'Pick a channel') + '</b> <span class="k">' + esc(C.fmtRange(ev.bStart, ev.bEnd)) + '</span>' : '<b>None</b>') + '</div>' +
      '<div><span class="k">Form </span><b>' + esc(sh.form) + '</b></div>' +
      (sh.bigGame && sh.mode !== 'Everyone' ? '<div><span class="tag warn" data-fid="sh-big" title="Auto-fill picks only Intermediate or better for every seat here, and the learning seat is off (the event’s Big game tick)">Big game: Intermediate or better</span></div>' :
        sh.lowStakes && sh.mode !== 'Everyone' ? '<div><span class="tag info" title="Auto-fill lets students try positions they are still learning here (Settings › Crews › Event types › Low stakes = Yes)">Low stakes: try-outs</span></div>' : '') +
      (sh.mode === 'Everyone' && C.trainsOf(App.M, sh).picked ? '<div><span class="tag info" data-fid="sh-trains" title="An advanced training day (Events › Trains positions): each attendee’s hours count as training on these positions, split evenly">Trains ' + esc(C.trainsOf(App.M, sh).groups.join(', ')) + '</span></div>' : '') +  // 2.43.0 (R-61)
      (sh.fieldTrip ? '<div>' + Views.schedule.tripTag(sh) + '</div>' : '') + (H.signTag(sh) ? '<div class="row" style="gap:8px">' + H.signTag(sh) + '<span class="k">' + esc(H.signTip(H.sign(sh))) + '</span>' + H.remindBtn(sh) + '</div>' : '') + (ev.tentative ? '<div>' + tag('Date not confirmed', 'dashed') + '</div>' : '') + (status ? '<div>' + status + '</div>' : '') + '</div>';
  },
  /** ‹ the month's shifts › and Now (2.36.0, R-50); [ and ] step it. */
  pickRow(sh, list) {
    const M = App.M;
    return '<div class="shift-pick"><button class="icon-btn" data-act="shiftStep" data-dir="-1" aria-label="Previous shift">' + icon('left') + '</button>' +
      '<label class="sr" for="shiftPick">Shift</label><select id="shiftPick" class="sel" data-change="pickShift" data-fid="shiftPick">' + list.map(s => {
        const c = C.coverage(M, s), g = H.sign(s);
        return opt(s.key, C.fmtDate(s.date) + ' — ' + s.label + (s.cancelled ? ' (cancelled)' : s.mode === 'Everyone' ? ' · ' + c.filled + ' attending' : ' · ' + c.filled + '/' + c.needed) + (g.level === 'short' || g.level === 'nobackup' ? ' · ' + g.text.toLowerCase() : ''), sh.key);
      }).join('') + '</select>' +
      '<button class="icon-btn" data-act="shiftStep" data-dir="1" aria-label="Next shift">' + icon('right') + '</button>' +
      '<button class="btn sm ghost" data-act="jumpNow" title="The shift happening now, or the next one">' + icon('clock', 'ico-sm') + 'Now</button></div>';
  },
  /** The panel beside the month's grid: the shift, its crew, Since the post, the picked student and the students list (2272). */
  panel(sh) {
    const list = C.schedShifts(H.monthShifts(), App.M.settings, sh.key), i = list.indexOf(sh), ev = sh.event;  // R-129: Hide cancelled events
    const top = '<section class="panel sh-panel sp" data-sched-panel="' + esc(sh.key) + '">' + H.cov(ev, '', sh.cancelled) +
      '<div class="panel-h sp-h"><div class="row sp-top"><span class="lbl">Shift ' + (i + 1) + ' of ' + list.length + '</span>' + ONAIR.tag(ev) + '<span class="muted ds-sm" title="Step the shifts with [ and ]"><kbd>[</kbd> <kbd>]</kbd></span><span class="grow"></span>' +
        '<button class="btn sm" data-act="openEvent" data-event="' + esc(ev.key) + '" data-etab="crew" data-fid="sp-event" title="This event’s page, on its Crew tab">Open the event</button>' +
        '<button class="btn sm icon-only" data-act="shiftMenu" data-shift="' + esc(sh.key) + '" data-fid="sp-more" aria-haspopup="true" aria-label="More for this shift" title="Auto-fill this shift, copy a crew, clear or lock this shift">…</button>' +
        '<button class="icon-btn" data-act="schedView" data-v="month" data-fid="sp-close" aria-label="Close the shift" title="Close (the hours list comes back)">' + icon('x') + '</button></div>' +
        this.pickRow(sh, list) + this.facts(sh) + (sh.notes ? '<div class="note">' + esc(sh.notes) + '</div>' : '') +
      '</div>' + (sh.mode === 'Everyone' ? this.everyone(sh) : this.roles(sh)) + '</section>';
    // R-129 part 1 (D-a): the Students list is no longer last in this panel's scroll: month() draws it under the grid (sched-pool)
    return '<div class="sched-side" data-keep="schedside" aria-label="' + esc(C.fmtDate(sh.date) + ' ' + sh.label) + '">' + top + COVER.panel(sh) + (App.M.studentByKey[App.ui.sel] ? this.studentCard(sh) : '') + '</div>';  // 2.28.0 (848): Since the post
  },
  /** The event page's Crew tab: one shift of this event with the same tools (2277). */
  oneShift(ev, sh) {
    const live = ev.shifts.filter(s => !s.cancelled || s.key === sh.key);
    const chips = live.length > 1 ? '<div class="seg sm" role="group" aria-label="Shift">' + live.map(s => '<button class="' + (s.key === sh.key ? 'on' : '') + '" data-act="evShift" data-shift="' + esc(s.key) + '" data-fid="evp-shift-' + esc(s.key) + '" aria-pressed="' + (s.key === sh.key) + '">' + esc(s.distinct ? s.name : s.label) + '</button>').join('') + '</div>' : '';
    const fill = '';  // 2.87.0 (5-second test): Auto-fill this shift is the tab's lead line (EVP.body) and the … menu
    const main = '<section class="panel col-main sh-panel" data-evcrew="' + esc(ev.key) + '" data-sched-one="' + esc(sh.key) + '">' + H.cov(ev, '', sh.cancelled) +
      '<div class="panel-h sp-h"><div class="row sp-top"><span class="lbl">' + esc(C.fmtDate(sh.date) + ', ' + C.fmtRange(sh.start, sh.end)) + '</span>' + chips + '<span class="grow"></span>' + fill +
        '<button class="btn sm" data-act="gotoShift" data-shift="' + esc(sh.key) + '" data-fid="evp-sched-' + esc(sh.key) + '" title="Crews › Schedule, with this shift beside the month">Open in Month</button>' +
        '<button class="btn sm icon-only" data-act="shiftMenu" data-shift="' + esc(sh.key) + '" data-fid="evp-more-' + esc(sh.key) + '" aria-haspopup="true" aria-label="More for this shift" title="Auto-fill this shift, copy a crew, clear or lock this shift">…</button></div>' +
        this.facts(sh) + (sh.notes ? '<div class="note">' + esc(sh.notes) + '</div>' : '') + '</div>' +
      (sh.mode === 'Everyone' ? this.everyone(sh) : this.roles(sh)) + '</section>';
    return '<div class="split">' + main + '<div class="col-side">' + COVER.panel(sh) + (App.M.studentByKey[App.ui.sel] ? this.studentCard(sh) : '') + (sh.mode === 'Everyone' ? '' : this.pool(sh)) + '</div></div>';
  },
  /** A fact you can click to change in place (2.12.0); plain text on a closed school year. */
  factBtn(html, act, data, tip) { return App.readOnly() ? html : '<button class="fact-btn" data-act="' + esc(act) + '"' + data + ' title="' + esc(tip) + '">' + html + icon('edit', 'ico-sm') + '</button>'; },
  tripTag(sh) {
    const st = FT.summary(sh);
    return '<button class="tag ' + st.cls + '" style="border:0;cursor:pointer" data-act="ftOpen" data-date="' + esc(sh.date) + '">Field trip: ' + esc(st.text) + '</button>';
  },
  roles(sh) {
    const M = App.M, slots = C.slotsFor(M, sh), cov = C.coverage(M, sh), u = App.ui;
    const sugg = {}; App.suggestions.filter(p => p.shift === sh.key).forEach(p => { sugg[p.role] = p; });
    const src = sh.override ? tag('Custom roles for this shift', 'warn') : tag(sh.event.type + ' crew', 'outline');
    let html = '<div class="roles-h"><span class="lbl">Roles</span><span class="muted tnum" style="font-size:13px">' + cov.filled + ' of ' + cov.needed + ' filled' + H.cantCome(sh) + '</span>' +
      '<span class="meter' + (cov.pct >= 1 ? ' full' : cov.pct < .5 ? ' low' : '') + '" style="width:80px"><i style="width:' + Math.round(cov.pct * 100) + '%"></i></span>' + this.attHead(sh) + '<span class="grow"></span>' + src +
      (sh.override ? '<button class="btn xs ghost" data-act="resetRoles" data-shift="' + esc(sh.key) + '">Reset to default</button>' : '') +
      '<button class="btn xs" data-act="toggleRolePick">' + (u.rolePick ? 'Done' : 'Adjust roles') + '</button></div>';
    if (u.rolePick) {
      html += '<div class="note info" style="border-radius:0;display:grid;grid-template-columns:repeat(auto-fill,minmax(190px,1fr));gap:2px 12px">' +
        M.roles.filter(r => r.active && !C.isTrainRole(r.key)).map(r => '<label class="check"><input type="checkbox" data-change="toggleShiftRole" data-shift="' + esc(sh.key) + '" data-role="' + esc(r.key) + '"' + (sh.needed.indexOf(r.key) >= 0 ? ' checked' : '') + '>' + esc(r.name) + '</label>').join('') + '</div>';
    }
    const extra = Object.keys(slots).filter(k => sh.needed.indexOf(k) < 0);
    const rows = sh.needed.slice().sort((a, b) => H.role(a).display - H.role(b).display).concat(extra), attSeen = {}, open = App.readOnly() ? [] : C.openShiftRoles(M, sh);
    rows.forEach(rk => {
      const role = H.role(rk), a = slots[rk], s = sugg[rk];
      let inner;
      if (a) { inner = this.filled(sh, role, a, !attSeen[a.student]); attSeen[a.student] = 1; }  // 2.40.0 (R-58): one attendance box per student
      else if (s) inner = this.suggested(sh, role, s);
      else inner = '<button class="drop" data-act="fillSlot" data-shift="' + esc(sh.key) + '" data-role="' + esc(rk) + '"' + (sh.cancelled ? ' disabled' : '') + '>' +
        (u.sel && App.M.studentByKey[u.sel] ? 'Place ' + esc(H.stu(u.sel).name) + ' here' : 'Drop a student here') + '</button>' +
        this.openShiftBtn(sh, rk, open) +
        (App.openSlots[sh.key + '|' + rk] ? '<button class="btn xs ghost why-open" data-act="whyOpen" data-shift="' + esc(sh.key) + '" data-role="' + esc(rk) + '" data-fid="why-open-' + esc(sh.key) + '-' + esc(rk) + '" title="Auto-fill left this open: who nearly fits">Why open?</button>' : '');  // 2.42.0 (R-30, 1236)
      html += '<div class="rrow"><div class="rname"><b>' + esc(role.name) + '</b><span>' + esc(role.group) + (role.lead ? ' · lead' : '') + (extra.indexOf(rk) >= 0 ? ' · not in crew' : '') + '</span></div>' +
        '<div class="slot" data-drop="slot" data-shift="' + esc(sh.key) + '" data-role="' + esc(rk) + '">' + inner + '</div></div>';
    });
    if (!rows.length) html += '<div class="empty">This shift needs no roles. Use Adjust roles, or set the ' + esc(sh.event.type) + ' crew in Settings › Crews › Crews per event type.</div>';
    const note = this.attNote(sh);
    return html + (note ? '<div class="panel-b" style="padding-top:4px;padding-bottom:8px">' + note + '</div>' : '');
  },
  /** R-152 (2757, 2761): Email who's free… on an open role of an upcoming shift, with "Emailed 6 · Nov 14" once sent. */
  openShiftBtn(sh, rk, open) {
    if (open.indexOf(rk) < 0) return '';
    const sent = C.openShiftSentText(App.M, sh.key, rk), nm = H.role(rk).name;
    return '<button class="btn xs ghost os-btn" data-act="openShiftEmail" data-shift="' + esc(sh.key) + '" data-role="' + esc(rk) + '" data-fid="os-' + esc(sh.key) + '-' + esc(rk) + '" title="One group email to the students free for ' + esc(nm) + '; they Reply all">' + icon('mail') + 'Email who’s free…</button>' +
      (sent ? '<span class="muted os-sent" style="font-size:13px">' + esc(sent) + '</span>' +
        // R-152 part 2 (2762): once emailed, one click records who replied first
        '<button class="btn xs ghost os-took" data-act="openShiftTook" data-shift="' + esc(sh.key) + '" data-role="' + esc(rk) + '" data-fid="os-took-' + esc(sh.key) + '-' + esc(rk) + '" title="Put the student who took ' + esc(nm) + ' on it">Who took it?</button>' : '');
  },
  tagsFor(sh, role, stuKey) {
    const M = App.M, st = H.stu(stuKey), av = H.avail(stuKey, sh.key), c = C.clashes(M, stuKey, sh), out = [];
    if (!st.active) out.push(tag(st.status || 'Inactive', 'bad'));
    // R-129 part 3 (3321, 3323, 3325): the answer tags are buttons that open Change's menu (availPop); read-only keeps plain labels
    const atag = (text, cls) => App.readOnly() ? tag(text, cls) : '<button class="tag ' + cls + ' tag-btn" data-act="availPop" data-student="' + esc(stuKey) + '" data-shift="' + esc(sh.key) + '" aria-haspopup="menu" title="Change ' + esc(H.short(stuKey)) + '’s answer for this shift">' + esc(text) + '<span class="tag-caret" aria-hidden="true">▾</span></button>';
    if (av.code === 'N') out.push(atag(av.source === 'override' ? 'Reported out' : 'Not available', 'N'));
    else if (av.code === 'R') out.push(atag(av.source === 'stale' ? (av.was ? 'Answered for the old time' : 'Asked later') : 'No response', 'R'));
    else if (av.source === 'override' && !App.readOnly()) out.push(atag('Recorded: Available', 'outline'));
    c.overlap.forEach(o => out.push(tag('Overlaps ' + C.fmtTime(o.start), 'bad')));
    c.backToBack.forEach(o => out.push(tag('Back to back ' + C.fmtTime(o.start), 'outline')));  // 2.36.0 (R-49): same venue, the next game: not a clash
    const also = c.sameDay.filter(o => c.backToBack.indexOf(o) < 0);
    if (also.length) out.push(tag('Also ' + C.fmtTime(also[0].start), st.doubles === 'No' ? 'bad' : ''));
    const gi = C.skillInfo(App.SK, stuKey, role.group);
    if (gi && !C.isTrainRole(role.key)) {
      if (!gi.level) out.push(tag(gi.unlocked ? 'First ' + role.group + ' shift' : 'Not open yet: ' + (gi.rule.unlockedBy === 'Camera rotation' ? 'cameras first' : 'camera practice first'), role.lead || !gi.unlocked ? 'warn' : 'outline'));
      else if (gi.level === 'Novice') out.push(tag('Novice', role.lead ? 'warn' : 'outline'));
      if (gi.closed) out.push(tag('Unavailable (your choice)', 'bad'));
    }
    return out.join('');
  },
  /** 2.40.0 (R-58, decisions 1189–1193): attendance on Schedule › Shift. The same rows and rule as Events › Attendance (Core.attendanceRow). */
  attOn(sh) { return C.attendanceOpen(sh, App.M.now.slice(0, 10), (App.ui.attOpen || {})[sh.key]); },
  /** "6 of 9 marked" and Mark the rest present, from the shift's day (1190, 1191). */
  attHead(sh) {
    if (!this.attOn(sh)) return '';
    const n = C.attendanceCount(App.M, sh); if (!n.total) return '';
    return '<span class="muted tnum att-count" style="font-size:13px" data-att-count="' + esc(sh.key) + '">' + n.marked + ' of ' + n.total + ' marked</span>' +
      // 2.95.2 (bug-check, 2435): on Schedule, beside the month, a shift that's over with students left to mark: this is the screen's
      // filled button (the lead names it; Auto-fill month is outlined then)
      (n.rest.length && !App.readOnly() ? '<button class="btn xs' + (App.ui.tab === 'schedule' && (this.panelShift() || {}).key === sh.key && this.pastAtt(sh) ? ' primary' : '') + '" data-act="attAll" data-shift="' + esc(sh.key) + '" data-fid="sh-att-all">Mark the rest present</button>' : '');
  },
  /** One Attendance box for a student on this shift (1189); disabled in a closed year (1193). '' before the shift's day. */
  attPick(sh, stuKey) {
    if (!this.attOn(sh)) return '';
    const a = App.M.attendance[sh.key + '|' + stuKey] || {}, cur = a.Status || '', st = H.stu(stuKey);
    return '<select class="sel sm att-sel' + (cur ? ' att-' + cur.split(' ')[0] : '') + '" data-change="attPick" data-shift="' + esc(sh.key) + '" data-student="' + esc(stuKey) + '" data-fid="att-' + esc(sh.key) + '-' + esc(stuKey) + '" aria-label="Attendance for ' + esc(st.name) + '" title="Attendance (hours and Roles… are in Events › Attendance)"' + (App.readOnly() ? ' disabled' : '') + '>' +
      opt('', 'Attendance…', cur) + C.ATT_MARKS.map(x => opt(x, x, cur)).join('') + '</select>';
  },
  /** Hours, check-in times and Roles… stay in Events › Attendance (1192). */
  attNote(sh) {
    if (!this.attOn(sh) || !C.attendanceCount(App.M, sh).total) return '';
    return '<div class="att-note muted"><span>Hours and Roles… for this shift are in</span><button class="btn xs ghost" data-act="attGoEvents" data-event="' + esc(sh.event.key) + '" data-shift="' + esc(sh.key) + '">Events › Attendance</button></div>';
  },
  filled(sh, role, a, att) {
    const st = H.stu(a.student), hrs = H.hrs(a.student, sh.month), sp = App.shadowSugg.find(x => x.assignment === a.key);
    return '<button class="who' + (App.ui.sel === a.student ? ' sel' : '') + '" draggable="true" data-drag="' + esc(a.student) + '" data-shift="' + esc(sh.key) + '" data-role="' + esc(role.key) + '" data-act="select" data-student="' + esc(a.student) + '" data-dbl="openPerson" data-dbl-tip="open their People card">' +
      dot(H.avail(a.student, sh.key).code) + '<span class="who-name">' + esc(st.name) + '</span><span class="who-meta">' + esc(H.stuMeta(st)) + ' · ' + C.fmtHours(hrs) + ' ' + H.hrsWord(sh.month) + '</span></button>' +
      '<span class="slot-tags">' + this.tagsFor(sh, role, a.student) +
        (a.shadow ? '<button class="tag info shadow-tag" data-act="shadowPop" data-key="' + esc(a.key) + '" title="Change or clear the shadow">Shadowing ' + esc(H.role(a.shadow).name) + '</button>' :
          sp ? '<span class="sugg-pair"><button class="tag dashed shadow-tag" data-act="acceptShadow" data-key="' + esc(a.key) + '" title="' + esc(sp.why.join('; ')) + '. Click to accept.">Suggest: shadow ' + esc(H.role(sp.role).name) + ' ✓</button><button class="tag dashed shadow-tag x" data-act="dismissShadow" data-key="' + esc(a.key) + '" aria-label="Skip the shadow suggestion for ' + esc(st.name) + '" title="Skip this suggestion">×</button></span>' : '') + '</span>' +
      (/assistant/i.test(role.group) && !a.shadow ? '<button class="icon-btn sm" data-act="shadowPop" data-key="' + esc(a.key) + '" aria-label="Plan a shadow for ' + esc(st.name) + '" title="Shadow another position during this shift">' + icon('eye', 'ico-sm') + '</button>' : '') +
      '<button class="icon-btn sm' + (a.locked ? ' on' : '') + '" data-act="toggleLock" data-key="' + esc(a.key) + '" aria-label="' + (a.locked ? 'Unlock' : 'Lock') + ' ' + esc(st.name) + ' in ' + esc(role.name) + '" title="' + (a.locked ? 'Locked: stays put until you unlock it (drag, auto-fill and Remove this shift’s crew skip it)' : 'Lock this pick') + '">' + icon(a.locked ? 'lock' : 'unlock', 'ico-sm') + '</button>' +
      (att ? this.attPick(sh, a.student) : '') +
      '<button class="icon-btn sm" data-act="unassign" data-key="' + esc(a.key) + '" aria-label="Remove ' + esc(st.name) + ' from ' + esc(role.name) + '" title="Remove ' + esc(st.name) + ' from ' + esc(role.name) + '">' + icon('minus') + '</button>';
  },
  suggested(sh, role, p) {
    const st = H.stu(p.student);
    return '<button class="who sugg" data-act="select" data-student="' + esc(p.student) + '" data-dbl="openPerson" data-dbl-tip="open their People card"><span class="dot ' + H.avail(p.student, sh.key).code + '"></span><span class="who-name">' + esc(st.name) + '</span><span class="who-meta">' + esc((p.seat && C.seatWhy(App.M, App.SK, p, C.slotsFor(App.M, sh), App.suggestions)) || (p.tryout && p.why.find(w => /Senior in year 1|Low-stakes/.test(w))) || p.why[0] || '') + '</span></button>' +
      '<span class="slot-tags">' + tag(p.seat ? 'Learning seat' : p.tryout ? 'Try-out' : 'Suggested', 'A') + (p.shadow ? tag('+ shadow ' + H.role(p.shadow).name, 'info') : '') + '</span>' +
      '<button class="icon-btn sm" data-act="why" data-shift="' + esc(sh.key) + '" data-role="' + esc(role.key) + '" aria-label="Why ' + esc(st.name) + '">' + icon('info', 'ico-sm') + '</button>' +
      '<button class="icon-btn sm" data-act="acceptOne" data-shift="' + esc(sh.key) + '" data-role="' + esc(role.key) + '" aria-label="Accept ' + esc(st.name) + '">' + icon('check') + '</button>' +
      '<button class="icon-btn sm" data-act="rejectOne" data-shift="' + esc(sh.key) + '" data-role="' + esc(role.key) + '" aria-label="Reject ' + esc(st.name) + '">' + icon('x') + '</button>';
  },
  everyone(sh) {
    const M = App.M, on = C.studentsOnShift(M, sh);
    const list = M.students.filter(s => s.active || on[s.key]);
    const n = Object.keys(on).length, avail = list.filter(s => H.avail(s.key, sh.key).code === 'A').length;
    return '<div class="roles-h"><span class="lbl">Attendees</span><span class="muted" style="font-size:13px">' + n + ' attending · ' + avail + ' said available</span>' + this.attHead(sh) + '<span class="grow"></span>' +
      '<button class="btn xs" data-act="addAllAvailable" data-shift="' + esc(sh.key) + '">Add everyone available</button>' +
      // 2.36.0 (R-48): quick adds by year on the crew (First Season Year), available or not
      '<span class="seg" role="group" aria-label="Add"><button data-act="trainAdd" data-who="everyone" data-shift="' + esc(sh.key) + '">Add everyone</button><button data-act="trainAdd" data-who="year2" data-shift="' + esc(sh.key) + '">2nd-years</button><button data-act="trainAdd" data-who="year2up" data-shift="' + esc(sh.key) + '" title="Every active student in program year 2 or later (an advanced training day)">Year 2 and up</button><button data-act="trainAdd" data-who="new" data-shift="' + esc(sh.key) + '">New hires</button></span>' +
      '<button class="btn xs ghost" data-act="clearAttendees" data-shift="' + esc(sh.key) + '">Remove everyone</button></div>' +
      '<div class="panel-b" style="padding-top:8px;display:grid;grid-template-columns:repeat(auto-fill,minmax(min(100%,270px),1fr));gap:4px 12px">' +
      list.map(s => {
        const a = H.avail(s.key, sh.key), asst = (on[s.key] || []).indexOf('TASST') >= 0, yr = s.year === 1 ? 'new hire' : s.year ? 'year ' + s.year : '';
        const box = '<label class="check" style="flex:1 1 auto"><input type="checkbox" data-change="toggleAttendee" data-shift="' + esc(sh.key) + '" data-student="' + esc(s.key) + '"' + (on[s.key] ? ' checked' : '') + '>' + dot(a.code) + '<span>' + esc(s.name) + ' <span class="muted" style="font-size:13px">' + esc(a.answer) + (yr ? ' · ' + esc(yr) : '') + '</span></span></label>';
        // 2.36.0 (R-48): a returning student on the day can be its Training assistant
        const btn = on[s.key] && s.year !== 1 ? '<button class="btn xs ' + (asst ? 'primary' : 'ghost') + '" data-act="trainAsst" data-shift="' + esc(sh.key) + '" data-student="' + esc(s.key) + '" aria-pressed="' + asst + '" title="A returning student who helps run the training">' + (asst ? 'Assistant ✓' : 'Assistant') + '</button>' : '';
        return '<div class="row" style="gap:8px;flex-wrap:nowrap" data-attendee="' + esc(s.key) + '">' + box + btn + (on[s.key] ? this.attPick(sh, s.key) : '') + '</div>';
      }).join('') +
      '</div><div class="panel-b">' + this.attNote(sh) + '<div class="note">Everyone mode: this event type picks attendees instead of filling roles. Change it in Settings › Crews › Event types.</div></div>';
  },

  /* ---------------- side: selected student + pool */
  studentCard(sh) {
    const M = App.M, k = App.ui.sel, st = M.studentByKey[k];
    if (!st) return '<section class="panel"><div class="panel-h"><span class="lbl">Selected student</span></div><div class="panel-b muted">Click a student to see their hours, answers and experience. Then click an empty slot to place them.</div></section>';
    const av = H.avail(k, sh.key), month = sh.month, avg = C.teamAverage(M, month), yavg = C.teamAverage(M, null), hist = C.roleHistory(M, k), rel = C.reliability(M, k);
    const top = Object.keys(hist.roles).sort((a, b) => hist.roles[b] - hist.roles[a]).slice(0, 5).map(r => H.role(r).short + ' ×' + hist.roles[r]).join(' · ');
    const strip = H.monthShifts().filter(s => !s.cancelled).map(s => {
      const a = H.avail(k, s.key), roles = (C.studentsOnShift(M, s)[k] || []);
      return '<button class="strip-c' + (s.key === sh.key ? ' cur' : '') + '" data-act="gotoShift" data-shift="' + esc(s.key) + '" title="' + esc(s.label + ' — ' + H.availLabel(a) + (roles.length ? ' · ' + roles.map(r => H.role(r).name).join(', ') : '')) + '">' +
        '<span>' + esc(s.date.slice(5).replace('-', '/')) + '</span>' + dot(a.code) + '<b>' + esc(roles.map(r => H.role(r).short).join('+')) + '</b></button>';
    }).join('');
    return '<section class="panel"><div class="panel-h"><span class="lbl">Selected student</span><span class="grow"></span>' +
      '<button class="btn xs ghost" data-act="editStudent" data-student="' + esc(k) + '">Edit</button><button class="icon-btn sm" data-act="clearSel" aria-label="Clear selection">' + icon('x') + '</button></div>' +
      '<div class="panel-b stack">' +
      '<div class="row" style="align-items:baseline"><span style="font-size:26px;font-weight:700;line-height:1">' + esc(st.name) + '</span><span class="muted">' + esc(H.stuMeta(st)) + (st.active ? '' : ' · ' + esc(st.status)) + '</span></div>' +
      '<dl class="kv">' +
        '<dt>This shift</dt><dd><span class="row" style="gap:8px">' + dot(av.code) + esc(H.availLabel(av)) + (av.at ? ' <span class="muted" style="font-weight:400">· ' + esc(C.fmtDate(av.at)) + '</span>' : '') +
          // R-129 part 3 (3326): Change… opens the same menu as the position's tag
          (!App.readOnly() && C.availChoices(av, M.formAnswers[k + '|' + sh.key]) ? '<button class="btn xs ghost" data-act="availPop" data-student="' + esc(k) + '" data-shift="' + esc(sh.key) + '" data-fid="avail-change" aria-haspopup="menu">Change…</button>' : '') + '</span></dd>' +
        '<dt>' + esc(C.fmtMonth(month).split(' ')[0]) + '</dt><dd class="tnum">' + C.fmtHours(C.hoursIn(M, k, month)) + ' <span class="muted" style="font-weight:400">(team average ' + C.fmtHours(avg) + (st.cap ? ', cap ' + st.cap + 'h' : '') + ')</span></dd>' +
        '<dt>School year</dt><dd class="tnum">' + C.fmtHours(C.hoursIn(M, k)) + ' · ' + plural((M.hoursByStudent[k] || {}).shifts || 0, 'shift') + ' <span class="muted" style="font-weight:400">(team average ' + C.fmtHours(yavg) + ')</span></dd>' +
        '<dt>Doubles</dt><dd>' + esc(st.doubles === 'Yes' ? 'Happy to work two shifts in a day' : st.doubles === 'No' ? 'Prefers one shift a day' : 'Not asked yet') + '</dd>' +
        '<dt>Showed up</dt><dd>' + (rel.recorded ? rel.present + ' on time · ' + rel.late + ' late · ' + rel.absent + ' no-show' + (rel.absent === 1 ? '' : 's') : '<span class="muted" style="font-weight:400">No attendance recorded</span>') + '</dd>' +
        '<dt>Experience</dt><dd>' + (top ? esc(top) : '<span class="muted" style="font-weight:400">None this year</span>') + '</dd>' +
      '</dl>' +
      this.skillSummary(k) +
      '<div><div class="lbl" style="margin-bottom:8px">' + esc(C.fmtMonth(month)) + '</div><div class="strip">' + strip + '</div></div>' +
      '</div></section>';
  },
  skillSummary(k) {
    const S = App.SK.byStudent[k]; if (!S) return '';
    const g = Object.keys(S.groups).map(x => S.groups[x]).filter(x => x.level || x.unlocked);
    const notes = S.notices.filter(n => n.level === 'act' && n.state !== 'Removed').slice(0, 2);
    return '<div><div class="row" style="margin-bottom:8px"><span class="lbl">Skills</span><span class="grow"></span>' + Views.people.rotationBoxes(k) + '</div><div class="skillchips">' +
      g.sort((a, b) => C.levelRank(b.level) - C.levelRank(a.level)).map(x => '<span class="lv-pair">' + esc(x.group) + ' ' + LV.chip(x, true) + '</span>').join('') + '</div>' +
      notes.map(n => '<div class="note info" style="font-size:13px;margin-top:8px"><b>' + esc(n.text) + '.</b> ' + esc(n.detail) + '</div>').join('') +
      '<button class="btn xs ghost" style="margin-top:8px" data-act="openPerson" data-student="' + esc(k) + '">Open in People</button></div>';
  },
  poolList(sh) {
    const M = App.M, u = App.ui, on = C.studentsOnShift(M, sh), q = C.norm(u.poolQuery);
    const rank = { A: 0, R: 1, N: 2 };
    let list = M.students.filter(s => s.active && !on[s.key] && (u.poolSchool === 'All' || s.school === u.poolSchool) && (!q || C.norm(s.name + ' ' + s.last + ' ' + s.school).indexOf(q) >= 0));
    const info = list.map(s => ({ s, a: H.avail(s.key, sh.key), c: C.clashes(M, s.key, sh), h: H.hrs(s.key, sh.month), x: C.roleHistory(M, s.key).total }));
    const hidden = info.filter(i => i.a.code === 'N' || i.c.overlap.length).length;
    const shown = info.filter(i => u.showUnavailable || (i.a.code !== 'N' && !i.c.overlap.length));
    shown.sort((a, b) => {
      const ra = rank[a.a.code] + (a.c.overlap.length ? 3 : 0), rb = rank[b.a.code] + (b.c.overlap.length ? 3 : 0);
      if (ra !== rb) return ra - rb;
      if (u.poolSort === 'hours' && a.h !== b.h) return a.h - b.h;
      if (u.poolSort === 'grade' && (b.s.grade || 0) !== (a.s.grade || 0)) return (b.s.grade || 0) - (a.s.grade || 0);
      if (u.poolSort === 'experience' && a.x !== b.x) return b.x - a.x;
      return a.s.name.localeCompare(b.s.name);
    });
    return { shown, hidden };
  },
  pool(sh) {
    const u = App.ui, r = this.poolList(sh);
    const chips = r.shown.map(i => {
      const s = i.s, cls = 'chip ' + i.a.code + (i.c.overlap.length ? ' clash' : '') + (u.sel === s.key ? ' sel' : '');
      const meta = i.c.overlap.length ? 'On ' + C.fmtTime(i.c.overlap[0].start) + ' shift' : i.c.sameDay.length ? 'Also ' + C.fmtTime(i.c.sameDay[0].start) + (s.doubles === 'No' ? ' · no doubles' : '') : H.stuMeta(s);
      return '<button class="' + cls + '" draggable="true" data-drag="' + esc(s.key) + '" data-act="select" data-student="' + esc(s.key) + '" data-dbl="openPerson" data-dbl-tip="open their People card" title="' + esc(s.name + ': ' + H.availLabel(i.a)) + '">' + dot(i.a.code) +
        '<span class="chip-txt"><span class="chip-name">' + esc(s.name) + '</span><span class="chip-meta">' + esc(meta) + '</span></span><span class="chip-hrs tnum">' + C.fmtHours(i.h) + '</span></button>';
    }).join('');
    return '<section class="panel"><div class="panel-h"><span class="lbl">Students</span><span class="muted" style="font-size:13px">' + r.shown.length + ' shown</span></div><div class="panel-b stack" style="gap:8px">' +
      // R-129 (5-second test, phone 0/4: only the taking-off line said how): how to put someone on, first
      '<div class="muted" style="font-size:13px" data-fid="pool-how">Click a name, then an empty position to put them on.</div>' +
      '<div class="row"><label class="search"><span class="sr">Search students</span>' + icon('search') + '<input id="poolSearch" class="inp" type="search" placeholder="Search  ( / )" value="' + esc(u.poolQuery) + '" data-input="poolQuery" data-fid="poolSearch"></label></div>' +
      '<div class="row"><div class="seg" role="group" aria-label="Sort">' + [['hours', 'Fewest hours'], ['name', 'Name'], ['grade', 'Grade'], ['experience', 'Experience']].map(([k, l]) => '<button class="' + (u.poolSort === k ? 'on' : '') + '" data-act="poolSort" data-v="' + esc(k) + '">' + l + '</button>').join('') + '</div>' +
      '<div class="seg" role="group" aria-label="School">' + ['All'].concat(App.M.db.Lists.map(l => l.Schools).filter(Boolean)).map(k => '<button class="' + (u.poolSchool === k ? 'on' : '') + '" data-act="poolSchool" data-v="' + esc(k) + '">' + esc(k) + '</button>').join('') + '</div>' +
      '<button class="btn xs ghost" data-act="toggleUnavail">' + (u.showUnavailable ? 'Hide unavailable' : 'Show ' + r.hidden + ' unavailable or busy') + '</button></div>' +
      '<div class="legend"><span>' + dot('A') + 'Available</span><span>' + dot('R') + 'No response</span><span>' + dot('N') + 'Not available</span><span>Hours = ' + (H.byMonth() ? 'this month' : 'this school year') + '</span>' + H.hrsToggle() + '</div>' +
      '<div class="pool" data-drop="pool">' + (chips || '<div class="empty" style="grid-column:1/-1">' + (r.hidden && !u.showUnavailable ?
        (u.poolQuery ? 'Nobody available matches “' + esc(u.poolQuery) + '”. ' : 'Nobody available is left. ') + plural(r.hidden, 'match is', 'matches are') + ' hidden as unavailable or busy. <button class="btn xs" data-act="toggleUnavail">Show them</button>' :
        u.poolQuery ? 'Nobody matches “' + esc(u.poolQuery) + '”. Check the spelling or the school filter.' : 'Everyone available is already on this shift.') + '</div>') + '</div>' +
      '<div class="muted" style="font-size:13px">Drag a placed student back here to take them off the shift.</div></div></section>';
  },

  /* ---------------- month grid */
  month() {
    const M = App.M, u = App.ui, open = this.panelShift(), shifts = C.schedShifts(H.monthShifts(), M.settings, open && open.key), ro = App.readOnly();  // R-129 part 2
    if (!shifts.length) return '<div class="panel empty">No shifts in ' + C.fmtMonth(u.month) + '.</div>';
    const sugg = {}; App.suggestions.forEach(p => { sugg[p.shift + '|' + p.role] = p; });
    const roles = M.roles.filter(r => r.active && !C.isTrainRole(r.key) && shifts.some(s => s.needed.indexOf(r.key) >= 0 || C.slotsFor(M, s)[r.key]));
    const head = '<tr><th style="min-width:150px" class="rh"><span class="lbl">Role</span></th>' + shifts.map(s => {
      const c = C.coverage(M, s);
      const on = open && open.key === s.key;  // 2.87.0: the shift open in the panel
      return '<th' + (on ? ' class="col-on"' : '') + '><button class="colhead' + (on ? ' on' : '') + '" data-act="gotoShift" data-shift="' + esc(s.key) + '" aria-pressed="' + !!on + '" title="Open this shift beside the grid">' + H.cov(s.event, 'top', s.cancelled) + '<span class="coldate">' + esc(C.fmtDate(s.date)) + '</span><span class="colname">' + esc(s.label) + '</span>' +
        '<span class="colfill">' + (s.cancelled ? 'Cancelled' : s.mode === 'Everyone' ? c.filled + ' attending' : c.filled + ' of ' + c.needed + ' filled' + H.cantCome(s)) + '</span>' + (H.signTag(s) ? '<span class="colsign">' + H.signTag(s) + '</span>' : '') + '</button></th>';
    }).join('') + '</tr>';
    const body = roles.map(r => '<tr><td class="rh">' + esc(r.name) + '</td>' + shifts.map(s => {
      if (s.cancelled) return '<td><span class="mcell cancel">—</span></td>';
      if (s.mode === 'Everyone' || s.needed.indexOf(r.key) < 0 && !C.slotsFor(M, s)[r.key]) return '<td><span class="mcell na" title="' + esc(r.name) + ' is not part of this crew"></span></td>';
      const a = C.slotsFor(M, s)[r.key], p = sugg[s.key + '|' + r.key];
      if (a) {
        const av = H.avail(a.student, s.key), c = C.clashes(M, a.student, s);
        const cls = 'mcell' + (av.code === 'N' || c.overlap.length ? ' N' : av.code === 'R' ? ' R' : '');
        return '<td data-drop="slot" data-shift="' + esc(s.key) + '" data-role="' + esc(r.key) + '"><button class="' + cls + '" draggable="true" data-drag="' + esc(a.student) + '" data-shift="' + esc(s.key) + '" data-role="' + esc(r.key) + '" data-act="mcell" data-shift2="' + esc(s.key) + '" data-role2="' + esc(r.key) + '" data-student="' + esc(a.student) + '" data-dbl="openPerson" data-dbl-tip="open their People card" title="' + esc(H.stu(a.student).name + ' · ' + H.availLabel(av)) + '">' + (a.locked ? icon('lock', 'ico-sm') : '') + '<span class="mt">' + esc(H.stu(a.student).name) + '</span>' + (a.shadow ? '<span class="mshadow" title="Shadowing ' + esc(H.role(a.shadow).name) + '">' + esc(H.role(a.shadow).short) + '</span>' : '') + '</button>' +
          // 2.87.0 (2274, your Oct 27 comment): Remove from the grid, shown on hover or keyboard focus; the same Remove as the panel's
          (ro || a.locked ? '' : '<button class="mcell-x" data-act="unassign" data-key="' + esc(a.key) + '" aria-label="Remove ' + esc(H.stu(a.student).name + ' from ' + r.name + ', ' + C.fmtDate(s.date)) + '" title="Remove from this shift">' + icon('minus', 'ico-sm') + '</button>') + '</td>';
      }
      if (p) return '<td data-drop="slot" data-shift="' + esc(s.key) + '" data-role="' + esc(r.key) + '"><button class="mcell sugg" data-act="acceptOne" data-shift="' + esc(s.key) + '" data-role="' + esc(r.key) + '" title="Suggested: ' + esc(p.why.map(w => /^Learning seat/.test(w) ? C.seatWhy(App.M, App.SK, p, C.slotsFor(App.M, s), App.suggestions) : w).join('; ')) + '. Click to accept.">' + '<span class="mt">' + esc(H.stu(p.student).name) + '</span>' + (p.shadow ? '<span class="mshadow">' + esc(H.role(p.shadow).short) + '</span>' : '') + '</button></td>';
      return '<td data-drop="slot" data-shift="' + esc(s.key) + '" data-role="' + esc(r.key) + '"><button class="mcell empty" data-act="mcell" data-shift2="' + esc(s.key) + '" data-role2="' + esc(r.key) + '">' + (u.sel ? '+ ' + esc(H.stu(u.sel).name) : '—') + '</button></td>';
    }).join('') + '</tr>').join('');
    const avg = H.hrsAvg(u.month), act = M.students.filter(s => s.active);
    const max = Math.max(1, avg * 1.5, ...act.map(s => H.hrs(s.key, u.month)));
    const bars = act.slice().sort((a, b) => H.hrs(b.key, u.month) - H.hrs(a.key, u.month) || a.name.localeCompare(b.name)).map(s => {
      const h = H.hrs(s.key, u.month);
      return '<div class="bar-row"><button class="btn ghost' + (u.sel === s.key ? ' on' : '') + '" style="' + (u.sel === s.key ? 'background:var(--accent-soft);color:var(--accent-text)' : '') + '" data-act="select" data-student="' + esc(s.key) + '" data-dbl="openPerson" data-dbl-tip="open their People card">' + esc(s.name) + '</button>' +
        '<div class="bar-track"><div class="bar-fill" style="width:' + (h / max * 100).toFixed(1) + '%"></div><span class="bar-avg" style="left:' + (avg / max * 100).toFixed(1) + '%" title="Team average"></span></div><span class="tnum" style="text-align:right;font-weight:600">' + C.fmtHours(h) + '</span></div>';
    }).join('');
    const zero = act.filter(s => !H.hrs(s.key, u.month)).length;
    const grid = '<section class="panel sched-grid"><div class="scroll-x" data-keep="mgrid"><table class="mgrid"><thead>' + head + '</thead><tbody>' + body + '</tbody></table></div>' +
      '<div class="panel-b muted ds-2 sched-foot">Click a name, then an empty cell to place them; drag names between cells. Hatched cells are roles that event type does not use. Red names are not available or double-booked.</div></section>';
    // 2.87.0 (2272, 2275): the open shift's panel beside the grid; closed, the hours list
    // R-129 part 1 (his Nov 11 note, D-a, D-d): with a shift open, the Students list sits under the grid, on screen at once beside the
    // sticky panel; one column (1100 px and narrower) puts it after the panel as before (styles.css › .sched-pool)
    if (open) return '<div class="sched sched-open"><div class="sched-left">' + grid + (open.mode === 'Everyone' ? '' : '<div class="sched-pool" data-fid="sched-pool">' + this.pool(open) + '</div>') + '</div>' + this.panel(open) + '</div>';
    return '<div class="sched">' + grid +
      '<section class="panel sched-hours"><div class="panel-h"><span class="lbl">' + (H.byMonth() ? esc(C.fmtMonth(u.month)) + ' hours' : 'Hours this school year') + '</span><span class="grow"></span>' + H.hrsToggle() + '</div><div class="panel-b stack">' +
      '<div class="muted" style="font-size:13px">Red line = team average (' + C.fmtHours(avg) + '). ' + (zero ? plural(zero, 'student has', 'students have') + ' no hours yet.' : 'Everyone has hours ' + (H.byMonth() ? 'this month.' : 'this year.')) + '</div><div class="bars">' + bars + '</div></div></section></div>';
  }
};

/* ---------------- actions */
Object.assign(Act, {
  schedView(el) { App.ui.schedView = el.dataset.v; App.persistUI(); UI.render(); },
  pickShift(el) { App.ui.shiftKey = el.value; App.persistUI(); UI.render(); },
  shiftStep(el) {
    // Steps through the whole season (skipping cancelled shifts) and follows it into the next month.
    const all = App.M.shifts.filter(s => !s.cancelled || s.key === App.ui.shiftKey), i = all.findIndex(s => s.key === App.ui.shiftKey);
    let j = i + (+el.dataset.dir);
    while (j >= 0 && j < all.length && all[j].cancelled) j += +el.dataset.dir;
    if (j < 0 || j >= all.length) return;
    App.ui.shiftKey = all[j].key; App.ui.month = all[j].month; App.persistUI(); UI.render();
  },
  /** Open a shift in the panel beside Month (2.87.0, 2273, 2278); from another tab, Schedule opens at its top. */
  gotoShift(el) { const sh = App.M.shiftByKey[el.dataset.shift]; if (!sh) return; const away = App.ui.tab !== 'schedule'; App.ui.tab = 'schedule'; App.ui.schedView = 'shift'; App.ui.month = sh.month; App.ui.shiftKey = sh.key; App.keepCancelled = sh.cancelled ? sh.key : '';  /* R-129: opened on purpose */ App.persistUI(); UI.render(); if (away) window.scrollTo(0, 0); },
  /** The event page's Crew tab: another of this event's shifts (2277). */
  // bug-check: its own key (App.rebuild resets shiftKey to a shift of the month on screen, so an event's shift in another month was unreachable)
  evShift(el) { if (!App.M.shiftByKey[el.dataset.shift]) return; App.ui.evShiftKey = el.dataset.shift; App.persistUI(); UI.render(); },
  /** Open a shift with one role outlined (2.9.0): data-shift, data-role. */
  openShiftRole(el) {
    const sh = App.M.shiftByKey[el.dataset.shift]; if (!sh) return;
    const role = el.dataset.role || (el.dataset.student ? (C.studentsOnShift(App.M, sh)[el.dataset.student] || [])[0] : '');
    UI.goTo({ tab: 'schedule', ui: { schedView: 'shift', month: sh.month, shiftKey: sh.key }, to: role ? '.slot[data-shift="' + cssv(sh.key) + '"][data-role="' + cssv(role) + '"]' : '', focus: false });
  },
  select(el) { const k = el.dataset.student; App.ui.sel = App.ui.sel === k && !el.closest('.slot, td') ? '' : k; UI.render(); },
  clearSel() { App.ui.sel = ''; UI.render(); },
  poolQuery(el) { App.ui.poolQuery = el.value; UI.render(); },
  poolSort(el) { App.ui.poolSort = el.dataset.v; App.persistUI(); UI.render(); },
  poolSchool(el) { App.ui.poolSchool = el.dataset.v; App.persistUI(); UI.render(); },
  toggleUnavail() { App.ui.showUnavailable = !App.ui.showUnavailable; App.persistUI(); UI.render(); },
  fillSlot(el) {
    const k = App.ui.sel;
    if (!k) { UI.toast('Pick a student first (click a name), or drag one onto this slot.'); const s = $('#poolSearch'); if (s) s.focus(); return; }
    Act._place(el.dataset.shift, el.dataset.role, k, null);
  },
  /** A cell of the month's grid (2273): a name is picked for placing and its shift opens beside the grid; an empty cell places the
   * picked name, or opens its shift with that role outlined. */
  mcell(el) {
    const M = App.M, sh = M.shiftByKey[el.dataset.shift2], a = C.slotsFor(M, sh)[el.dataset.role2];
    if (a) { App.ui.sel = a.student; App.ui.schedView = 'shift'; App.ui.shiftKey = sh.key; App.persistUI(); UI.render(); return; }
    if (App.ui.sel) { Act._place(sh.key, el.dataset.role2, App.ui.sel, null); return; }
    App.ui.schedView = 'shift'; App.ui.shiftKey = sh.key; App.persistUI(); UI.render();
    UI.flash('.sched-side .slot[data-shift="' + cssv(sh.key) + '"][data-role="' + cssv(el.dataset.role2) + '"]');
  },
  async _place(shKey, roleKey, stuKey, fromRole, fromShift) {
    let M = App.M, sh = M.shiftByKey[shKey], st = H.stu(stuKey), role = H.role(roleKey);
    if (!sh || sh.cancelled) { UI.toast('That shift is cancelled.', 'err'); return; }
    const prev = C.slotsFor(M, sh)[roleKey], moving = fromRole && fromShift === shKey;
    const fromA = fromRole && fromShift ? C.slotsFor(M, M.shiftByKey[fromShift])[fromRole] : null;
    if (prev && prev.locked && prev.student !== stuKey) { UI.toast(H.stu(prev.student).name + ' is locked in ' + role.name + '. Unlock first (lock icon).', 'err'); return; }
    if (fromA && fromA.locked && !(fromShift === shKey && fromRole === roleKey)) { UI.toast(st.name + ' is locked in ' + H.role(fromRole).name + '. Unlock first.', 'err'); return; }
    // 2.28.0 (R-07): placing someone over a name students saw asks who covers (840); a marked student asks before going back (843).
    const sameShift = fromShift === shKey && fromRole;
    if (prev && prev.student !== stuKey && !sameShift && COVER.posted(prev)) { await COVER.ask(prev, { pick: stuKey, alsoOff: fromShift && fromShift !== shKey && fromA ? fromA.key : '' }); UI.render(); return; }
    const unmark = sameShift ? '' : await COVER.putBack(stuKey, shKey); if (unmark === null) return;
    M = App.M; sh = M.shiftByKey[shKey];
    const clearMark = tx => { if (unmark) tx.patch('Availability Overrides', unmark, { Status: 'Resolved', 'Resolved At': App.now() }); };
    if (fromShift && fromShift !== shKey && fromA) {
      // Dragging between shifts in the month grid moves the person (silent, your Change on 840).
      const n = Store.commit('Move ' + st.name + ' to ' + sh.label, tx => { H.unassign(tx, fromA.key); H.assign(tx, shKey, roleKey, stuKey, 'Manual'); clearMark(tx); });
      if (n) UI.toast(st.name + ' moved to ' + role.name + ', ' + C.fmtDate(sh.date) + '.', '', 4000, { label: 'Undo', run: () => Store.undoStep() });
      return;
    }
    const av = H.avail(stuKey, shKey), c = C.clashes(M, stuKey, sh);
    const n = Store.commit((moving ? 'Move ' : 'Place ') + st.name + ' as ' + role.name, tx => { H.assign(tx, shKey, roleKey, stuKey, 'Manual', moving ? fromRole : null); clearMark(tx); });
    if (!n) return;
    App.suggestions = App.suggestions.filter(p => !(p.shift === shKey && p.role === roleKey));
    const warn = av.code === 'N' ? st.name + ' said Not available for this shift. Click the red tag to change it.' : c.overlap.length ? st.name + ' is already on an overlapping shift.' : '';
    const msg = warn || (prev && !moving ? st.name + ' replaced ' + H.stu(prev.student).name + ' as ' + role.name + '.' : st.name + (moving ? ' moved to ' : ' placed as ') + role.name + '.');
    UI.toast(msg, warn ? 'err' : '', warn ? 6000 : 3600, { label: 'Undo', run: () => Store.undoStep() });
    App.ui.sel = '';
    UI.render();
  },
  drop_slot(el, d) {
    if (d.shift === el.dataset.shift && d.role === el.dataset.role) return;
    Act._place(el.dataset.shift, el.dataset.role, d.student, d.role, d.shift);
  },
  drop_pool(el, d) {
    if (!d.role) return;
    const a = C.slotsFor(App.M, App.M.shiftByKey[d.shift])[d.role]; if (!a) return;
    if (a.locked) { UI.toast(H.stu(a.student).name + ' is locked. Unlock first (lock icon).', 'err'); return; }
    if (COVER.posted(a)) { COVER.ask(a).then(() => UI.render()); return; }  // 2.28.0 (839)
    delete App.openSlots[d.shift + '|' + d.role];  // B-05 verifier: dragged back to the list = Remove (Why open? stays gone)
    if (Store.commit('Remove ' + H.stu(a.student).name, tx => H.unassign(tx, a.key))) UI.toast(H.stu(a.student).name + ' taken off ' + H.role(d.role).name + '.', '', 4000, { label: 'Undo', run: () => Store.undoStep() });
  },
  unassign(el) {
    const a = App.M.assignments.find(x => x.key === el.dataset.key); if (!a) return;
    if (a.locked) { UI.toast('Unlock this pick first (lock icon).'); return; }
    if (COVER.posted(a)) { COVER.ask(a).then(() => UI.render()); return; }  // 2.28.0 (839)
    delete App.openSlots[a.shift + '|' + a.role];  // B-05 bug-check: Why open?'s fits come back after Undo only, not after a Remove by hand
    const decide = !!(el.closest && el.closest('[data-conf]'));  // 2.94.0 (2349): Remove on Availability › Needs a decision offers the next conflict
    if (Store.commit('Remove ' + H.stu(a.student).name, tx => H.unassign(tx, a.key))) {
      if (decide) Act._nextConflict(a.shift, 'Done: ' + H.short(a.student) + ' removed.', { shift: a.shift, role: a.role });
      else UI.toast(H.stu(a.student).name + ' removed.', '', 4000, { label: 'Undo', run: () => Store.undoStep() });
    }
  },
  toggleLock(el) {
    const a = App.M.assignments.find(x => x.key === el.dataset.key); if (!a) return;
    Store.commit((a.locked ? 'Unlock ' : 'Lock ') + H.stu(a.student).name, tx => tx.patch('Assignments', a.key, { Locked: !a.locked }));
  },
  toggleRolePick() { App.ui.rolePick = !App.ui.rolePick; UI.render(); },
  toggleShiftRole(el) {
    const sh = App.M.shiftByKey[el.dataset.shift || App.ui.shiftKey], list = sh.needed.slice(), k = el.dataset.role, i = list.indexOf(k);
    if (i >= 0) list.splice(i, 1); else list.push(k);
    const tpl = (App.M.templates[sh.event.type] || []).slice().sort().join(',');
    const value = list.slice().sort().join(',') === tpl ? '' : list.length ? list.join(',') : '-';
    Store.commit('Change roles for ' + sh.label, tx => tx.patch('Shifts', sh.key, { 'Roles Override': value }));
  },
  resetRoles(el) { const sh = App.M.shiftByKey[(el && el.dataset && el.dataset.shift) || App.ui.shiftKey]; Store.commit('Reset roles for ' + sh.label, tx => tx.patch('Shifts', sh.key, { 'Roles Override': '' })); },
  async toggleAttendee(el) {
    const M = App.M, sh = M.shiftByKey[el.dataset.shift], k = el.dataset.student;
    const existing = C.crewOf(M, sh).filter(a => a.student === k);
    // 2.28.0 (846): a posted attendee asks the mark question; a marked one asks before coming back (843).
    const seen = existing.find(a => COVER.posted(a)); if (seen) { await COVER.ask(seen); UI.render(); return; }
    const unmark = existing.length ? '' : await COVER.putBack(k, sh.key); if (unmark === null) return;
    Store.commit((existing.length ? 'Remove ' : 'Add ') + H.stu(k).name, tx => {
      if (unmark) tx.patch('Availability Overrides', unmark, { Status: 'Resolved', 'Resolved At': App.now() });
      if (existing.length) existing.forEach(a => H.unassign(tx, a.key));
      else { const now = App.now(); tx.put('Assignments', { 'Assignment Key': H.newKey('Assignments'), 'School Year': M.year, 'Shift Key': sh.key, 'Role Key': 'TRAIN', 'Student Key': k, Status: 'Scheduled', Locked: false, Source: 'Manual', Notes: '', 'Created At': now, 'Updated At': now, 'Student Name': H.stu(k).name, 'Role Name': H.role('TRAIN').name, 'Shift Label': sh.date + ' ' + sh.label }); }
    });
  },
  addAllAvailable(el) {
    const M = App.M, sh = M.shiftByKey[el.dataset.shift], on = C.studentsOnShift(M, sh), used = [];
    const add = M.students.filter(s => s.active && !on[s.key] && H.avail(s.key, sh.key).code === 'A');
    if (!add.length) { UI.toast(M.students.some(s => s.active && H.avail(s.key, sh.key).code === 'A') ? 'Everyone who said available is already attending.' : 'Nobody has said Available for this shift yet.'); return; }
    Store.commit('Add ' + plural(add.length, 'attendee'), tx => add.forEach(s => {
      const key = H.newKey('Assignments', used); used.push(key); const now = App.now();
      tx.put('Assignments', { 'Assignment Key': key, 'School Year': M.year, 'Shift Key': sh.key, 'Role Key': 'TRAIN', 'Student Key': s.key, Status: 'Scheduled', Locked: false, Source: 'Auto-fill', Notes: '', 'Created At': now, 'Updated At': now, 'Student Name': s.name, 'Role Name': H.role('TRAIN').name, 'Shift Label': sh.date + ' ' + sh.label });
    }));
  },
  /** 2.36.0 (R-50): Jump to now: the event (Events › List, Independent › Games › List) or shift (Schedule) happening now, else the next. */
  jumpNow() {
    const M = App.M, u = App.ui;
    if (u.tab === 'schedule') {
      const sh = C.nowOrNext(M, M.shifts.filter(s => UI.inScope(s.event)), 'shift'); if (!sh) { UI.toast('Nothing is coming up this school year.'); return; }
      u.shiftKey = sh.key; u.month = sh.month; App.rebuild(); App.persistUI(); UI.render(); return;
    }
    const list = M.events.filter(e => (e.key === u.eventKey || Views.events.coverOk(e, u.listCover || '')));
    const ev = C.nowOrNext(M, list, 'event'); if (!ev) { UI.toast('Nothing is coming up this school year.'); return; }
    if (u.eventScope !== 'season') { if (M.months.indexOf(ev.month) >= 0) { u.eventScope = 'month'; u.month = ev.month; } else u.eventScope = 'season'; }
    u.eventKey = ev.key; App.tmp.evReveal = true; App.rebuild(); App.persistUI(); UI.render();
  },
  /** 2.36.0 (R-48): Add everyone / 2nd-years / New hires to a training day, in one Undo. */
  trainAdd(el) {
    const M = App.M, sh = M.shiftByKey[el.dataset.shift]; if (!sh) return;
    const who = el.dataset.who, r = C.trainingAdds(M, sh, who), used = [], what = { everyone: 'everyone', year2: '2nd-years', year2up: 'year 2 and up', new: 'new hires' }[who] || who;
    const unk = r.unknown && who !== 'everyone' ? ' ' + plural(r.unknown, 'student has', 'students have') + ' no first season year (People › Roster), so they were left out.' : '';
    if (!r.add.length) { UI.toast((who === 'everyone' ? 'Every active student is already on it.' : 'No ' + what + ' to add.') + unk, '', 7000); return; }
    if (Store.commit('Add ' + what + ' (' + r.add.length + ')', tx => r.add.forEach(k => {
      const key = H.newKey('Assignments', used); used.push(key); const now = App.now(), st = H.stu(k);
      tx.put('Assignments', { 'Assignment Key': key, 'School Year': M.year, 'Shift Key': sh.key, 'Role Key': 'TRAIN', 'Student Key': k, Status: 'Scheduled', Locked: false, Source: 'Manual', Notes: '', 'Created At': now, 'Updated At': now, 'Student Name': st.name, 'Role Name': H.role('TRAIN').name, 'Shift Label': sh.label });
    }))) UI.toast(plural(r.add.length, 'student') + ' added.' + unk + ' Save to keep it.', '', 7000, { label: 'Undo' });
  },
  /** 2.36.0 (R-48): Training assistant on or off for one attendee (adds the role to Setup › Roles the first time). */
  trainAsst(el) {
    const M = App.M, sh = M.shiftByKey[el.dataset.shift], k = el.dataset.student; if (!sh) return;
    const mine = M.assignments.filter(a => a.shift === sh.key && a.student === k); if (!mine.length) return;  // bug-check: every row for them, even a doubled one
    const to = mine.some(a => a.role === 'TASST') ? 'TRAIN' : 'TASST', row = to === 'TASST' ? C.TASST_ROW : null;
    Store.commit(H.stu(k).name + (to === 'TASST' ? ': Training assistant' : ': trainee'), tx => {
      if (row && !tx.get('Roles', 'TASST')) tx.put('Roles', Object.assign({}, row));
      mine.forEach(a => tx.patch('Assignments', a.key, { 'Role Key': to, 'Role Name': to === 'TASST' ? (tx.get('Roles', 'TASST') || row || {})['Role Name'] || 'Training assistant' : H.role('TRAIN').name, 'Updated At': App.now() }));
    });
  },
  async clearAttendees(el) { const sh = App.M.shiftByKey[el.dataset.shift]; const crew = C.crewOf(App.M, sh).filter(a => !a.locked); if (!crew.length) return; if (await COVER.clearOk(crew, 'attendee') === false) return; Store.commit('Remove attendees', tx => crew.forEach(a => H.unassign(tx, a.key))); },

  /* auto-fill */
  /** 2.45.0 (R-62): one Auto-fill run with these sliders (the Tune panel's, else the saved ones). → { res, targets, o } or { err }. */
  _autoRun(w, quiet, keys, scope, ts) {  // Q-003: ts = Turn sharing (the Tune panel's, else the saved one)
    // 2.87.0 (2276): the panel closed, or the title row's button: the month; Tune's Run with a shift open follows Tune's Fill
    const M = App.M, o = Object.assign({}, H.autoOpts(), App.ui.schedView === 'month' || scope === 'month' ? { scope: 'month' } : {});
    const cur = M.shiftByKey[keys && keys.length === 1 ? keys[0] : App.ui.shiftKey];
    if ((!keys || keys.length === 1) && (keys || o.scope !== 'month') && cur && cur.mode === 'Everyone') return { err: 'This event picks attendees, not roles. Use “Add everyone available”.' };
    if (keys && keys.length === 1 && cur && (cur.cancelled || !C.notOver(M, cur))) return { err: cur.cancelled ? 'This shift is cancelled.' : 'This shift has already happened.' };
    const targets = (keys ? keys.map(k => M.shiftByKey[k]) : o.scope === 'month' ? H.monthShifts() : [cur]).filter(s => s && !s.cancelled && C.notOver(M, s) && s.mode !== 'Everyone');  // keys: the same shifts again (Discard)
    if (!targets.length) return { err: o.scope === 'month' ? 'No upcoming role-based shifts left in this month.' : cur && cur.cancelled ? 'This shift is cancelled.' : 'This shift has already happened.' };
    const res = C.autoFill(M, targets, Object.assign({}, o, { weights: w || (TUNE.st() ? TUNE.st().w : H.autoWeights()), turnSharing: ts || (TUNE.st() ? TUNE.st().ts : H.turnSharing()), skillsModel: App.SK, pending: App.suggestions, pendingShadows: App.shadowSugg }));
    void quiet; return { res, targets, o };
  },
  _autoApply(r) {
    const res = r.res, keys = new Set(r.targets.map(s => s.key));
    App.suggestions = App.suggestions.filter(p => !keys.has(p.shift)).concat(res.picks);
    App.shadowSugg = App.shadowSugg.filter(p => !keys.has(p.shift)).concat(res.shadows || []);
    // 2.42.0 (R-30, 1236, 1237): slots left open keep their closest fits; the run's summary is one click away
    Object.keys(App.openSlots).forEach(k => { if (keys.has(k.split('|')[0])) delete App.openSlots[k]; });
    res.short.forEach(x => { App.openSlots[x.shift + '|' + x.role] = { near: x.near || [], far: x.far || 0 }; });
    App.tmp.autoSummary = res.summary || null;
  },
  /** Auto-fill (2276): data-scope="month" the month on screen; data-scope="shift" + data-shift one shift (the panel's …, the Crew tab). */
  autofill(el) {
    const d = (el && el.dataset) || {}, one = d.scope === 'shift' && App.M.shiftByKey[d.shift || App.ui.shiftKey];
    const r = one ? Act._autoRun(null, false, [one.key]) : Act._autoRun(null, false, null, d.scope === 'month' ? 'month' : ''); if (r.err) { UI.toast(r.err); return; }
    const res = r.res, targets = r.targets;
    Act._autoApply(r);
    if (TUNE.st()) { const t = TUNE.st(); t.last = C.autoResults(App.M, res); t.baseKey = ''; }  // the strip follows a run from the toolbar too
    UI.render();
    const nsh = res.picks.filter(p => p.shadow).length + (res.shadows || []).length;
    const msg = res.picks.length || nsh ? (res.picks.length ? plural(res.picks.length, 'suggestion') : 'No new people') + (nsh ? ' and ' + plural(nsh, 'shadow') : '') + ' ready. Check the dashed slots.' : targets.some(s => !(s.start && s.end && s.end > s.start)) ? 'Nothing to suggest: set this shift’s times first (Auto-fill needs them).' : 'Nothing to suggest: every role is filled or nobody fits.';  // 2.27.1 verify round
    // B-11 (CR3): marked, so Accept all or Discard suggestions takes this message down (it no longer says what's on screen)
    const done = UI.toast(res.short.length ? msg + ' ' + plural(res.short.length, 'role') + ' left open (Why open? shows who nearly fits).' : msg, '', 8000, res.summary ? { label: 'Summary', run: () => { if (App.tmp.autoSummary === res.summary) Act.autoSummary(); else UI.toast('That run’s suggestions are gone (a newer run, or another school year).'); } } : null);  // 2.42.0 bug-check: an older toast never shows a newer run
    if (done && done.dataset) done.dataset.autoRun = '1';
  },
  /** B-11 (CR3): the "N suggestions ready. Check the dashed slots" message goes once they are accepted or discarded. */
  _autoToastGone() { $$('#toasts .toast[data-auto-run]').forEach(t => t.remove()); },
  /** 2.45.0 (R-62, 1309): the sliders button opens Tune Auto-fill (it replaced the Auto-fill options pop-up). */
  autoOptions() { TUNE.open(); },
  // 2.21.0 (decision 620): each change goes into the Settings sheet (saved with your next Save). In Setup › Preferences too (data-pref).
  autoScope(el) { const o = H.autoOpts(); o.scope = el.dataset.v === 'month' ? 'month' : 'shift'; H.setAutoOpts(o); if (el.dataset.pref === 'tune') TUNE.rerun(); else UI.render(); },
  autoBalanceBy(el) { const o = H.autoOpts(); o.balanceBy = el.dataset.v === 'month' ? 'month' : 'year'; H.setAutoOpts(o); if (el.dataset.pref === 'tune') TUNE.rerun(); else UI.render(); },
  autoOpt(el) { const o = H.autoOpts(); o[el.dataset.k] = el.checked; H.setAutoOpts(o); if (el.closest && el.closest('#tune')) TUNE.rerun(); },
  resetAutoOpts(el) { H.setAutoOpts(clone(C.AUTO_DEFAULTS), 'Reset Auto-fill options to default'); UI.render(); void el; },
  runAuto() { UI.closeModal(); Act.autofill(); },
  why(el) {
    const p = App.suggestions.find(x => x.shift === el.dataset.shift && x.role === el.dataset.role); if (!p) return;
    const line = t => '<div style="padding:4px 8px;font-size:14px">• ' + esc(t) + '</div>';
    UI.pop(el, '<div class="why-pop" data-fid="why-pop"><div class="pop-t">Why ' + esc(H.stu(p.student).name) + ' for ' + esc(H.role(p.role).name) + '</div>' + p.why.map(w => /^Learning seat/.test(w) && App.M.shiftByKey[p.shift] ? C.seatWhy(App.M, App.SK, p, C.slotsFor(App.M, App.M.shiftByKey[p.shift]), App.suggestions) : w).map(line).join('') +
      (p.moved || p.score === null || p.score === undefined ? '' : '<div class="pop-t">Score ' + p.score + ' (higher is a better fit)</div>' + Act._whyParts(p)) +  // 2.43.0 (1240): a moved pick has no score of its own (2.44.0: nor a traded one, 1294)
      // 2.42.0 (R-30, 1236): why not someone else
      ((p.next || []).length ? '<div class="pop-t">Next in line</div>' + p.next.map(n => line(H.stu(n.student).name + ': ' + (n.held ? 'held back by turn sharing' : n.tied ? 'tied, lost the tie-break' : (Math.round(n.behind * 10) / 10) + (Math.round(n.behind * 10) === 10 ? ' point' : ' points') + ' behind') + (n.why ? ' · ' + n.why : ''))).join('') : '') +
      ((p.kept || []).length ? '<div class="pop-t">Kept out</div>' + p.kept.map(n => line(H.stu(n.student).name + ': ' + n.text)).join('') : '') + '</div>');
  },
  /** 2.45.0 (R-62, 1317): the points each Tune Auto-fill slider added to this pick (at the slider's setting). */
  _whyParts(p) {
    const parts = p.parts || {}, ids = C.WEIGHTS.filter(x => Math.abs(parts[x.id] || 0) >= 0.05);
    if (!ids.length) return '';
    return '<div style="padding:2px 8px 4px;font-size:13px" data-fid="why-parts"><span class="muted">Points by slider:</span> ' + ids.map(x => { const v = Math.round(parts[x.id] * 10) / 10; return esc(x.label) + ' ' + (v > 0 ? '+' : '−') + Math.abs(v); }).join(' · ') + '</div>';
  },
  /** 2.42.0 (R-30, 1236): a slot Auto-fill left open: who nearly fits, and the one rule each would break. */
  whyOpen(el) {
    const k = el.dataset.shift + '|' + el.dataset.role, x = App.openSlots[k]; if (!x) return;
    const near = x.near || [], sh = App.M.shiftByKey[el.dataset.shift];
    // 2.42.0 bug-check: students one rule away, best fit first; the hint names where that rule is changed
    const big = sh && sh.bigGame && near.some(n => /Big game/.test(n.text));
    UI.pop(el, '<div class="why-pop" data-fid="why-open-pop"><div class="pop-t">Why ' + esc(H.role(el.dataset.role).name) + ' is open</div>' +
      (near.length ? '<div style="padding:4px 8px;font-size:13px" class="muted">Nobody fits every rule. One rule away, best fit first:</div>' + near.map(n => '<div style="padding:4px 8px;font-size:14px">• <b>' + esc(H.stu(n.student).name) + '</b>: ' + esc(n.text) + '</div>').join('') +
        '<div style="padding:8px 8px;font-size:13px" class="muted">To place one anyway, drag them in, or tap them in the list and then the slot' + (big ? '. Or untick Big game on the event.' : '. Or change the rule in Tune Auto-fill › More options.') + '</div>'
        : x.far ? '<div style="padding:4px 8px;font-size:14px">Nobody is one rule away: ' + plural(x.far, 'student') + ' would need two or more rules relaxed (skills, answers or caps). Place someone by hand if you need to.</div>'
        : '<div style="padding:4px 8px;font-size:14px">Nobody else is available: everyone left said Not available, is on this shift or on one that overlaps.</div>') + '</div>');
  },
  /** 2.42.0 (R-30, 1237): what the last Auto-fill run did. */
  autoSummary() {
    const s = App.tmp.autoSummary; if (!s) return;
    const row = (k, v) => '<dt>' + esc(k) + '</dt><dd class="tnum">' + v + '</dd>', sub = t => '<div class="muted" style="font-weight:400;font-size:13px;line-height:1.35">' + t + '</div>';  // 2.42.0 bug-check: the note on its own line fits a phone
    UI.modal('<div class="modal-h"><div class="modal-t">Auto-fill summary</div><button class="icon-btn" data-act="closeModal" aria-label="Close">' + icon('x') + '</button></div><div class="modal-b stack" data-fid="auto-summary">' +
      '<dl class="kv">' + row('Suggested', plural(s.filled, 'slot') + ' of ' + s.open + ' open') + row('Left open', s.left ? s.left + sub('Why open? on each shows who nearly fits') : 'None') +
        row('Hours spread', C.fmtHours(s.spreadBefore) + ' → ' + C.fmtHours(s.spreadAfter) + sub('Most minus fewest ' + (s.worked ? 'counted ' : '') + 'hours this school year, with these suggestions.' + (s.spreadAfter > s.spreadBefore + 0.05 ? ' It can grow when only a few students can take a seat (a lead seat, a Big game) or the others are busy, capped or said no.' : ''))) +
        row('Learners on lead seats', String(s.learners) + sub(esc(C.leadWords(App.M)))) + (s.tryouts ? row('Try-outs', String(s.tryouts)) : '') +
        (s.planned ? row('Counting on planned progress', plural(s.planned, 'suggestion') + sub('A shadow or hours on an earlier shift (already on the schedule or suggested) make the student ready by then (Why says which)')) : '') +
        (s.moved ? row('Moved by the even-out pass', plural(s.moved, 'suggestion') + sub('Swapped or handed on for more even hours and more mixed crews')) : '') +
        row('Rarely together, now on a crew', plural(s.newPairs, 'pair') + sub('Students who had shared 2 crews or fewer')) + '</dl>' +
      '<p class="muted" style="margin:0;font-size:13px">Nothing is saved until you accept the suggestions and Save.</p></div><div class="modal-f"><button class="btn primary" data-act="closeModal">Close</button></div>', {});
  },
  acceptOne(el) {
    const p = App.suggestions.find(x => x.shift === el.dataset.shift && x.role === el.dataset.role); if (!p) return;
    App.suggestions = App.suggestions.filter(x => x !== p);
    Store.commit('Accept ' + H.stu(p.student).name, tx => H.assign(tx, p.shift, p.role, p.student, 'Auto-fill', null, { shadow: p.shadow || '', notes: p.plan ? p.plan.note : '' }));  // 2.43.0 (1268): what it counts on
  },
  rejectOne(el) { App.suggestions = App.suggestions.filter(x => !(x.shift === el.dataset.shift && x.role === el.dataset.role)); App.pruneSeats(); UI.render(); },  // 2.42.0 bug-check: a learning seat goes with its mentor
  acceptAll() {
    const picks = App.suggestions.slice(), shadows = App.shadowSugg.slice(); App.suggestions = []; App.shadowSugg = [];
    Act._autoToastGone();
    Store.commit('Accept ' + plural(picks.length + shadows.length, 'suggestion'), tx => {
      picks.forEach(p => H.assign(tx, p.shift, p.role, p.student, 'Auto-fill', null, { shadow: p.shadow || '', notes: p.plan ? p.plan.note : '' }));
      shadows.forEach(p => { if (tx.get('Assignments', p.assignment)) tx.patch('Assignments', p.assignment, { 'Shadow Role': p.role }); });
    });
    // 2.84.0 (DESIGN.md › Job chains, decision 2195): after building the month's crews, Next is posting it (Crews › Tell people).
    UI.toast(plural(picks.length + shadows.length, 'suggestion') + ' accepted. Save to keep them.', '', 9000, [{ label: 'Undo', run: () => Store.undoStep() }, { label: 'Next: post the schedule', run: () => UI.goTo({ tab: 'tell', ui: { tellStep: 'post' } }) }]);
  },
  rejectAll() { App.suggestions = []; App.shadowSugg = []; Act._autoToastGone(); UI.render(); },
  acceptShadow(el) {
    const p = App.shadowSugg.find(x => x.assignment === el.dataset.key); if (!p) return;
    App.shadowSugg = App.shadowSugg.filter(x => x !== p);
    Store.commit(H.stu(p.student).name + ' shadows ' + H.role(p.role).name, tx => tx.patch('Assignments', p.assignment, { 'Shadow Role': p.role }));
  },
  dismissShadow(el) { App.shadowSugg = App.shadowSugg.filter(x => x.assignment !== el.dataset.key); App.pruneSeats(); UI.render(); },  // 2.43.0 (1268): a suggestion counting on that shadow goes too
  /** Pick which position someone watches and learns during their shift (usually from an assistant slot). */
  shadowPop(el) {
    const M = App.M, a = M.assignments.find(x => x.key === el.dataset.key); if (!a) return;
    const sh = M.shiftByKey[a.shift], S = App.SK.byStudent[a.student], st = H.stu(a.student);
    const opts = sh.needed.filter(k => k !== a.role).map(k => H.role(k)).filter(r => !C.isTrainRole(r.key)).map(r => {
      const gi = S ? C.skillInfo(App.SK, a.student, r.group) : null, need = gi ? Math.max(0, gi.rule.shadowsFirst - gi.shadowN) : 0;  // 2.53.0 (R-79): an assistant seat reads its position
      const host = C.slotsFor(M, sh)[r.key];
      const via = gi && gi.rule.shadowFrom.length ? 'Learned by working ' + gi.rule.shadowFrom.map(x => H.role(x).name).join(' or ') : '';
      const note = !gi ? '' : C.levelRank(gi.level) >= 2 ? gi.level + ' already' : !gi.unlocked ? 'Not open yet' : via ? via : need ? need + ' more shadow' + (need > 1 ? 's' : '') + ' suggested' : gi.shadowN ? plural(gi.shadowN, 'shadow') + ' so far' : 'Ready to learn';
      const worth = !gi || (C.levelRank(gi.level) < 2 && gi.unlocked);  // 2.95.0 bug-check: Suggested only on a position still worth shadowing
      return { r, note, worth, rank: gi ? (C.levelRank(gi.level) >= 2 ? 3 : !gi.unlocked ? 2 : via ? 1.5 : 0) - gi.rule.priority / 10 : 1, host: host ? H.stu(host.student).name : '' };
    }).sort((x, y) => x.rank - y.rank);
    // 2.95.0 (fresh-eyes check, 5 shadow menus failed the 5-second test; decision 2394): the title says what to pick, the best pick is marked
    // Suggested (the list was already sorted best first), and a student who knows every position here is told so.
    const learn = opts.length && opts[0].worth;
    // 2.95.1 (R-118 step 6 release 4b, 2425): when every position is Intermediate already (0/4: "which do I pick, and why?"), the menu
    // says so as its title and the answer is No shadow needed; the positions fold under Shadow one anyway
    const optList = opts.map((o, i) => '<button class="opt" data-act="setShadow" data-key="' + esc(a.key) + '" data-v="' + esc(o.r.key) + '"><span class="opt-t">' + esc(o.r.name) + (a.shadow === o.r.key ? ' ✓' : '') + (i === 0 && learn ? ' ' + tag('Suggested', 'info') : '') + '</span><span class="opt-d">' + esc([o.note, o.host ? 'with ' + o.host : ''].filter(Boolean).join(' · ')) + '</span></button>').join('');
    UI.pop(el, '<div class="stack" style="gap:8px;max-width:320px">' + (learn || a.shadow ?
      '<b>Pick a position for ' + esc(st.name) + ' to shadow</b><div class="muted" style="font-size:13px">While working ' + esc(H.role(a.role).name) + '. Shadow time counts toward that position’s skill.' + (learn ? ' Best first.' : ' ' + esc(st.name) + ' is Intermediate or better at every position here, so shadowing adds little.') + '</div>' + optList :
      '<b data-shadow-known>' + esc(st.name) + ' already knows every position here</b><div class="muted" style="font-size:13px">Intermediate or better at each, so shadowing during ' + esc(H.role(a.role).name) + ' adds little. Nothing to pick.</div>' +
        '<button class="btn sm primary" data-act="closePopBtn" data-fid="shadow-none">No shadow needed</button>' +
        '<details class="pop-why" data-shadow-anyway><summary>Shadow one anyway (' + opts.length + ')</summary><div class="stack" style="gap:4px;margin-top:8px">' + optList + '</div></details>') +
      (a.shadow ? '<button class="btn sm" data-act="setShadow" data-key="' + esc(a.key) + '" data-v="">No shadow</button>' : '') + '</div>',
      // 2.95.2 (R-118 step 6 release 4c, 2433; 0/4: "covers the panel, competes with the grid hint"): beside the panel, over the grid,
      // level with the student's row, and the strip and the grid's hint fade while it is open
      { beside: el.closest('.sched-side'), quiet: true });
  },
  closePopBtn() { UI.closePop(true); },  // 2.95.1 (2425): No shadow needed: changes nothing
  /** R-129 part 3 (row 10b, decisions 3321–3329): change a student's answer for one shift from Schedule. The choices come from
   * Core.availChoices (one rule); a choice records an Availability Overrides row (Other, "Changed on Schedule"; 3322) through
   * Act._override, the same path as Availability › Recorded by you. Opens beside the side panel, never over it. */
  availPop(el) {
    const M = App.M, k = el.dataset.student, shKey = el.dataset.shift, sh = M.shiftByKey[shKey]; if (!sh || App.readOnly()) return;
    const av = H.avail(k, shKey), ch = C.availChoices(av, M.formAnswers[k + '|' + shKey]); if (!ch) return;
    const btn = c => '<button class="opt" data-act="' + (c.act === 'set' ? 'availSet' : c.act === 'clear' ? 'availClear' : 'closePopBtn') + '" data-student="' + esc(k) + '" data-shift="' + esc(shKey) + '"' + (c.answer ? ' data-v="' + esc(c.answer) + '"' : '') + '>' +
      '<span class="opt-t">' + (c.answer ? dot(c.answer === 'Available' ? 'A' : 'N') : '') + esc(c.label) + '</span>' +
      // 5-second test round 2: each choice says what it changes
      '<span class="opt-d">' + esc(c.act === 'set' ? 'Counts as ' + (c.answer === 'Available' ? 'available' : 'not available') + ' for this shift only. Nobody is moved.' : c.act === 'clear' ? 'Goes back to their form answer for this shift.' : 'Changes nothing; just closes this.') + '</span></button>';
    UI.pop(el, '<div class="avail-pop" role="menu" aria-label="Change ' + esc(H.short(k)) + '’s answer" data-pop-arrows>' +
      '<div class="pop-h"><b>' + esc(H.short(k)) + '’s answer for ' + esc(C.fmtDate(sh.date)) + '</b></div>' +
      '<div class="pop-t">Their form said: ' + esc(ch.form ? ch.form.answer + (ch.form.at ? ' (sent ' + C.fmtDate(ch.form.at) + ')' : '') : 'no answer') + (ch.yours ? '<br>Recorded by you: ' + esc(ch.yours) : '') + '</div>' +
      ch.choices.map(btn).join('') + '</div>',
      { beside: el.closest('.sched-side') || $('.col-side'), quiet: true });
  },
  availSet(el) {
    const k = el.dataset.student, sh = App.M.shiftByKey[el.dataset.shift], ans = el.dataset.v; UI.closePop(true);
    if (!sh) return;  // the shift went away while the menu was open (bug-check)
    Act._override(k, sh.key, ans, 'Other', 'Changed on Schedule', false, 'Recorded ' + H.short(k) + ' as ' + (ans === 'Available' ? 'available' : 'not available') + ' for ' + C.fmtDate(sh.date) + '.');
  },
  availClear(el) {
    const k = el.dataset.student, sh = App.M.shiftByKey[el.dataset.shift];
    // bug-check: no toast (and no Undo that would undo something else) when there was no entry left to remove
    const had = (App.M.db['Availability Overrides'] || []).some(o => o['Student Key'] === k && o['Shift Key'] === el.dataset.shift && o.Status === 'Active');
    Act.clearOverride(el);
    if (!had || !sh) return;
    UI.toast('Removed your entry: ' + H.short(k) + ' uses the form again for ' + C.fmtDate(sh.date) + '.', '', 4000, { label: 'Undo', run: () => Store.undoStep() });
  },
  /** 2.95.2 (2436): the done line's Next: the next event with attendance to record, beside the month (it marks nobody itself). */
  attNextGo(el) {
    const nx = App.M.shiftByKey[el.dataset.shift]; if (!nx) return;
    UI.goTo({ tab: 'schedule', ui: { month: nx.month, shiftKey: nx.key, schedView: 'shift', sel: '' }, rebuild: true, to: '[data-fid="sh-att-all"]' });
  },
  setShadow(el) {
    const a = App.M.assignments.find(x => x.key === el.dataset.key); if (!a) return;
    const v = el.dataset.v;
    Store.commit(v ? H.stu(a.student).name + ' shadows ' + H.role(v).name : 'Clear shadow for ' + H.stu(a.student).name, tx => tx.patch('Assignments', a.key, { 'Shadow Role': v }));
    App.shadowSugg = App.shadowSugg.filter(x => x.assignment !== a.key);
    UI.closePop();
  },

  /* more menu */
  moreMenu(el) {
    // 2.87.0 (2272): the month's; a shift's own are on the panel's … (shiftMenu), where you can see which shift they act on.
    UI.pop(el, '<button data-act="clearUnlocked" data-scope="month">' + icon('minus') + 'Remove this month’s crews still to come (locked picks stay)</button>' +
      '<button data-act="shortcuts">' + icon('info') + 'Keyboard shortcuts</button>');
  },
  /** The panel's …: this shift's tools (2272). */
  shiftMenu(el) {
    const sh = App.M.shiftByKey[el.dataset.shift]; if (!sh) return; const k = ' data-shift="' + esc(sh.key) + '"', ro = App.readOnly();
    UI.pop(el, (sh.mode === 'Everyone' || ro ? '' : '<button data-act="autofill" data-scope="shift"' + k + ' data-fid="sp-fill">' + icon('spark') + 'Auto-fill this shift</button>') +
      '<button data-act="copyCrewDialog"' + k + '>' + icon('copy') + 'Copy crew from another shift</button>' +
      '<button data-act="clearUnlocked" data-scope="shift"' + k + '>' + icon('minus') + 'Remove this shift’s crew (locked picks stay)</button>' +
      '<button data-act="lockShift"' + k + '>' + icon('lock') + 'Lock everyone on this shift</button>');
  },
  async clearUnlocked(el) {
    UI.closePop();
    const M = App.M, scope = el.dataset.scope;
    const shifts = (scope === 'month' ? H.monthShifts().filter(s => C.notOver(M, s)) : [M.shiftByKey[el.dataset.shift || App.ui.shiftKey]]).filter(Boolean);
    const list = [].concat(...shifts.map(s => C.crewOf(M, s))).filter(a => !a.locked);
    if (!list.length) { UI.toast('Nothing to remove.'); return; }
    const posted = await COVER.clearOk(list, 'assignment');  // 2.28.0 (your Change on 840): names students saw get their own warning
    if (posted === false || (posted === null && !await UI.confirm('Remove ' + plural(list.length, 'assignment') + '?', 'Locked picks stay. You can undo this.', 'Remove', 'danger'))) return;
    Store.commit('Remove ' + plural(list.length, 'assignment'), tx => list.forEach(a => H.unassign(tx, a.key)));
  },
  lockShift(el) {
    UI.closePop();
    const sh = App.M.shiftByKey[(el && el.dataset && el.dataset.shift) || App.ui.shiftKey]; if (!sh) return;
    const crew = C.crewOf(App.M, sh).filter(a => !a.locked);
    if (crew.length) Store.commit('Lock ' + plural(crew.length, 'pick'), tx => crew.forEach(a => tx.patch('Assignments', a.key, { Locked: true })));
  },
  copyCrewDialog(el) {
    UI.closePop();
    const M = App.M, sh = M.shiftByKey[(el && el.dataset && el.dataset.shift) || App.ui.shiftKey]; if (!sh) return;
    const sources = M.shifts.filter(s => s.key !== sh.key && C.crewOf(M, s).length && s.mode === sh.mode).sort((a, b) => (b.event.type === sh.event.type) - (a.event.type === sh.event.type) || b.start.localeCompare(a.start)).slice(0, 14);
    UI.modal('<div class="modal-h"><div class="modal-t">Copy crew into ' + esc(sh.label) + '</div><button class="icon-btn" data-act="closeModal" aria-label="Close">' + icon('x') + '</button></div><div class="modal-b stack">' +
      '<p class="muted" style="margin:0">Fills empty roles only. Students who said Not available or are busy at that time are skipped.</p>' +
      (sources.length ? sources.map(s => '<button class="xcard" data-act="copyCrew" data-to="' + esc(sh.key) + '" data-from="' + esc(s.key) + '"><b>' + esc(C.fmtDate(s.date)) + ' · ' + esc(s.label) + '</b><span>' + plural(C.crewOf(M, s).length, 'person', 'people') + ' · ' + esc(s.event.type) + '</span></button>').join('') : '<div class="empty">No other shifts have a crew yet.</div>') +
      '</div>', { wide: false });
  },
  copyCrew(el) {
    UI.closeModal();
    const M = App.M, sh = M.shiftByKey[el.dataset.to || App.ui.shiftKey], from = M.shiftByKey[el.dataset.from], slots = C.slotsFor(M, sh), on = C.studentsOnShift(M, sh);
    let skipped = 0;
    const picks = C.crewOf(M, from).filter(a => {
      if (sh.mode !== 'Everyone' && (sh.needed.indexOf(a.role) < 0 || slots[a.role])) return false;
      if (on[a.student] || H.avail(a.student, sh.key).code === 'N' || C.clashes(M, a.student, sh).overlap.length) { skipped++; return false; }
      return true;
    });
    if (!picks.length) { UI.toast('Nothing copied: roles are filled or those students are unavailable.'); return; }
    Store.commit('Copy crew from ' + from.label, tx => picks.forEach(a => H.assign(tx, sh.key, a.role, a.student, 'Copied')));
    UI.toast('Copied ' + plural(picks.length, 'person', 'people') + (skipped ? '; skipped ' + skipped + ' unavailable' : '') + '.', '', 5000, { label: 'Undo', run: () => Store.undoStep() });
  }
});

/* 2.40.0 (R-58): an attendance mark from Schedule › Shift. Attendance… (blank) clears it. */
Object.assign(Act, {
  /** 2.40.0 (decision 1197): the link lands on the event's Attendance panel, scrolled to and outlined (as Show me does). */
  attGoEvents(el) {
    const k = el.dataset.event, sk = el.dataset.shift;
    if (sk && App.M.shiftByKey[sk] && !C.attendanceOpen(App.M.shiftByKey[sk], App.M.now.slice(0, 10), false)) App.ui.attOpen = Object.assign({}, App.ui.attOpen, { [sk]: true });  // Record early carries over
    Act.openEvent({ dataset: { event: k, etab: 'crew' } });  // 2.86.0: its page's Crew tab
    setTimeout(() => UI.flash('[data-attendance="' + cssv(k) + '"]'), 0);
  },
  attPick(el) {
    const M = App.M, s = M.shiftByKey[el.dataset.shift], k = el.dataset.student; if (!s || !k) return;
    const cur = Store.get('Attendance', s.key + '|' + k), row = C.attendanceRow(cur, s, k, M.year, el.value, App.now());
    if (!row) { if (cur) Store.commit('Clear attendance: ' + H.stu(k).name, tx => tx.del('Attendance', s.key + '|' + k)); return; }
    if (cur && cur.Status === row.Status) return;
    Store.commit(H.stu(k).name + ': ' + row.Status, tx => tx.put('Attendance', row));
  }
});
