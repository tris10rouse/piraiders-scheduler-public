/* Export tab: ParentSquare post and change notices, student messages, BoxCast, calendars, hours.
 * 2.42.0 (R-30, 1234): the Hours report has a Picked column (and in the file).
 * 2.38.0 (R-34): a student's schedule email lists the files the crew can see under each shift, and says which to share with them.
 * 2.33.0: Tell people › Sent: the Messages tab as a list with Copy and Reuse.
 * 2.27.0 (R-21): the Hours report has Skyward and Skyward vs app columns (2.27.1 wording); a change notice skips rows you hide in the post.
 * 2.25.1: the calendar file's name keeps accents and other letters (only characters a file name can't hold are dropped).
 * 2.11.0: BoxCast import by semester, and what is already in BoxCast.
 * 2.12.0: a time changed under Calendar file › When goes through EvEdit (asks first when students saw it).
 * 2.21.0 (R-28): BoxCast choices in the Sheet (621); ParentSquare post rows (626); calendar file choices labelled "kept on this computer" (622).
 * 2.26.0 (R-32): the ParentSquare post and the change notice as cards (one per shift, school colours), with Table / List one click away. */
'use strict';

Views.export = {
  /* 2.84.0 (R-118 slice 1): Crews › Export is gone: Tell people (view-tell.js) and Files (view-files-tab.js) show what was here, and
   * Views.export keeps the rules they share (the post, the change notice, student messages, BoxCast, the calendar file, the hours
   * report's rows). An old link to Export lands on the new place (MOVED.EXPORT_TO). */
  render() { MOVED.settle(); return (Views[App.ui.tab] && App.ui.tab !== 'export' ? Views[App.ui.tab] : Views.tell).render(); },
  /* 2.33.0: the Sheet's Messages tab (Tell people › Sent). Reuse opens the same message box it came from, with this text filled in. Recipients are counts, never addresses. */
  MSG_REUSE: { 'Schedule post': 'Share the schedule', 'Change notice': 'Change notice', 'Student schedules': 'Student schedules', Students: 'People (pick the students, then Email)', Welcome: 'the welcome email', Reminder: 'Availability (Remind them…)', 'New games': 'the new games message' },
  msgRows() {
    const q = '', pf = App.tmp.msgPurpose || '';  // 2.59.0 (R-81): Find is FIND's
    return (Store.rows('Messages') || []).filter(r => String(r['School Year'] || App.viewYear) === App.viewYear && (!pf || r.Purpose === pf))
      .filter(r => !q || C.norm([r.Subject, r.Intro, r.Closing, r.Recipients, r.Purpose, Compose.PURPOSES[r.Purpose]].join(' ')).indexOf(q) >= 0)
      .sort((a, b) => String(b['Sent At'] || b['Updated At'] || '').localeCompare(String(a['Sent At'] || a['Updated At'] || '')) || String(b['Message Key']).localeCompare(String(a['Message Key'])));
  },
  msgText(r) { return [String(r.Subject || '').trim() ? 'Subject: ' + String(r.Subject).trim() : '', String(r.Intro || '').trim(), String(r.Closing || '').trim()].filter(Boolean).join('\n\n'); },
  latest(kind, month) {
    return (App.M.db.Publications || []).filter(p => p.Month === (month || App.ui.month) && p.Kind === (kind || 'Published')).sort((a, b) => (b.Version || 0) - (a.Version || 0))[0] || null;
  },
  /** 2.84.0 (R-118 slice 1, 5-second test): the screen's one blue button, for its title row: Download, with why it's greyed out beside it. */
  mainDownload(kind, label, why) {
    // In the preview a download can't be saved, so it copies the file's text instead (UI.file); the button works there too.
    return (why ? '<span class="muted ds-2 ds-why" id="dlWhy-' + esc(kind) + '" data-why>' + esc(why) + '</span>' : '') +
      '<button class="btn primary" data-act="fileOut" data-kind="' + esc(kind) + '" data-mode="download"' + (why ? ' disabled aria-describedby="dlWhy-' + esc(kind) + '" title="' + esc(why) + '"' : Api.demo ? ' title="In this preview, Download copies the file’s text"' : '') + '>' + icon('down') + esc(label) + '</button>';
  },
  fileButtons(kind, noDownload) {
    return (noDownload ? '' : '<button class="btn sm primary" data-act="fileOut" data-kind="' + esc(kind) + '" data-mode="download"' + (Api.demo ? ' disabled title="Downloads work in the Apps Script app"' : '') + '>' + icon('down') + 'Download</button>') +
      '<button class="btn sm" data-act="fileOut" data-kind="' + esc(kind) + '" data-mode="drive"' + (Api.demo ? ' disabled title="Works in the Apps Script app"' : '') + '>' + icon('drive') + 'Save to Drive</button>' +
      '<button class="btn sm" data-act="fileOut" data-kind="' + esc(kind) + '" data-mode="copy">' + icon('copy') + 'Copy</button>';
  },

  /* ---------------- ParentSquare */
  grid(changed) {
    const M = App.M, shifts = H.monthShifts().filter(s => !s.cancelled), roles = M.roles.filter(r => r.active && !C.isTrainRole(r.key) && shifts.some(s => s.needed.indexOf(r.key) >= 0));
    const hide = C.postHidden(M.settings);
    const fields = [['Event', s => s.event.name], ['Shift', s => s.distinct ? s.name : ''], ['Date', s => C.fmtDate(s.date)], ['Opponent', s => s.event.away], ['Venue', s => s.event.venue],
      ['Event start', s => C.fmtTime(s.event.start)], ['Work', s => C.fmtRange(s.start, s.end)], ['Hours', s => C.fmtHours(s.hours)]].filter(([l, fn]) => !hide[l] && shifts.some(s => fn(s)));  // 2.21.0 (decision 626): rows you left out
    const rows = fields.map(([l, fn]) => [l].concat(shifts.map(fn)));
    const who = a => H.stu(a.student).name + (a.shadow && !hide.Shadowing ? ' (shadowing ' + H.role(a.shadow).short + ')' : '');
    const crewRows = roles.map(r => [r.name].concat(shifts.map(s => s.needed.indexOf(r.key) < 0 ? '' : (C.slotsFor(M, s)[r.key] ? who(C.slotsFor(M, s)[r.key]) : ''))));
    const everyone = shifts.filter(s => s.mode === 'Everyone');
    if (everyone.length) crewRows.push(['Attending'].concat(shifts.map(s => s.mode === 'Everyone' ? Object.keys(C.studentsOnShift(M, s)).map(k => H.stu(k).name).join(', ') : '')));
    const html = '<table class="ptable"><thead><tr><th>' + esc(C.fmtMonth(App.ui.month)) + '</th>' + shifts.map(s => '<th>' + esc(C.fmtDate(s.date)) + '</th>').join('') + '</tr></thead><tbody>' +
      rows.map(r => '<tr><th>' + esc(r[0]) + '</th>' + r.slice(1).map(c => '<td>' + esc(c) + '</td>').join('') + '</tr>').join('') +
      crewRows.map((r, i) => '<tr><th>' + esc(r[0]) + '</th>' + r.slice(1).map((c, j) => {
        const s = shifts[j], role = roles[i], na = role && s.needed.indexOf(role.key) < 0 && s.mode !== 'Everyone';
        return '<td class="' + (na ? 'na' : changed && role && changed[s.key + '|' + role.key] ? 'chg' : '') + '">' + esc(c) + '</td>';
      }).join('') + '</tr>').join('') + '</tbody></table>';
    const crewText = crewRows.map((r, i) => [r[0]].concat(r.slice(1).map((c, j) => c && changed && roles[i] && changed[shifts[j].key + '|' + roles[i].key] ? c + ' (changed)' : c)));  // 2.83.1 (Fix now #7): plain text marks what the colour marks
    const text = [[C.fmtMonth(App.ui.month)].concat(shifts.map(s => C.fmtDate(s.date)))].concat(rows, crewText).map(r => r.join('\t')).join('\n');
    return { html, text, shifts, roles };
  },
  /** 2.84.0 (R-118 slice 1, decision 2159): the month as one table, styled inline, the same for the preview, Copy and the email
   * (it was two: a bordered one for Copy and a styled one for email). */
  tableHtml(g) {
    const td = 'border:1px solid #c9cdd3;padding:6px 8px;font:13px Arial,sans-serif;vertical-align:top', th = td + ';background:#f1f2ee;color:#15171a;font-weight:bold;text-align:left';
    return g.html.replace(/<table[^>]*>/, '<table border="1" cellspacing="0" cellpadding="6" style="border-collapse:collapse">').replace(/<th(\s[^>]*)?>/g, '<th style="' + th + '">').replace(/<td class="na">/g, '<td style="' + td + ';background:#eceee9">').replace(/<td class="chg">/g, '<td style="' + td + ';background:#fff3cd">').replace(/<td([^>]*)>/g, (m, a) => /style=/.test(a) ? m : '<td style="' + td + '">').replace(/ class="[^"]*"/g, '');
  },
  /** 2.26.0 (R-32): the month's shifts as cards (Core.postCards). changed: {'shift|role': 1} marks rows. */
  postCardSet(changed, o) {
    const M = App.M, cards = C.postCards(M, App.ui.month, Object.assign({ hide: C.postHidden(M.settings), changed: changed || {} }, o || {}));
    return { cards, html: C.postCardsHtml(cards), screen: C.postCardsHtml(cards, { twoCol: true }), text: C.postCardsText(cards) };  // 2.36.0: screen = two-column crews
  },
  postView() { return App.ui.postView === 'table' ? 'table' : 'cards'; },
  viewSeg(key, cur, names) { return '<div class="seg sm" role="group" aria-label="Show as" data-fid="' + esc(key) + '">' + names.map(([k, l]) => '<button class="' + (cur === k ? 'on' : '') + '" data-act="exportShowAs" data-k="' + esc(key) + '" data-v="' + esc(k) + '">' + l + '</button>').join('') + '</div>'; },
  /** 2.83.1 (Fix now #7): the rows changed since the last post, one rule for the page's preview and for Copy and Email. */
  postChanged() {
    const M = App.M, pub = this.latest('Published'), diff = pub ? C.diffSnapshots(pub.Snapshot, C.snapshot(M, App.ui.month), M) : [];
    const changed = {}; diff.forEach(d => { if (d.role) { changed[d.shift + '|' + d.role] = 1; if (d.toKey) changed[d.shift + '|' + d.role + ':' + d.toKey] = 1; } });  // B-22 (2506): who joined an Everyone shift
    return { diff, changed, n: diff.length };
  },
  /** B-22 (decision 2484): the students' change emails for this month since the latest post, newest first ([] = none yet). */
  noticeMails() {
    const pub = this.latest('Published'); if (!pub) return [];
    const since = String(pub['Recorded At'] || ''), month = App.ui.month, at = r => String(r['Sent At'] || r['Updated At'] || '');
    return Compose.rows('Change notice').filter(r => r.Month === month && r.Notes === Compose.EACH['Change notice'] && (r.Action === 'Emailed' || (Api.demo && r.Action === 'Draft')) && (!since || at(r) >= since));
  },
  /** The change emails still to send: the changes made after the students were last emailed (all of them before the first email). */
  noticeToTell() { const m = this.noticeMails()[0]; return this.noticeText(m ? { after: String(m['Sent At'] || m['Updated At'] || '') } : null); },
  noticeText(o) {
    const M = App.M, pub = this.latest('Published');
    if (!pub) return { text: '', lines: [], diff: [], people: [], affected: [], affectedKeys: [] };  // 2.83.1 bug-check: Reuse with no post never crashes
    let diff = C.diffSnapshots(pub.Snapshot, C.snapshot(M, App.ui.month), M);
    if (o && o.after) diff = C.noticeAfter(M, diff, o.after);  // B-22 (2484): only what changed after the last change emails
    const lines = diff.map(d => {
      const sh = M.shiftByKey[d.shift], when = C.fmtDate(d.date) + ' · ' + d.label;
      if (d.kind === 'Cancelled') return '• ' + when + ': CANCELLED';
      if (d.kind === 'Reinstated') return '• ' + when + ': back on the schedule (no longer cancelled)';
      if (d.kind === 'Time changed') {
        const [a1, a2] = d.from.split('/'), [b1, b2] = d.to.split('/'), moved = a1.slice(0, 10) !== b1.slice(0, 10);  // a new date says so
        return '• ' + when + ': ' + (moved ? 'now ' + C.fmtDate(b1) + ', ' + C.fmtRange(b1, b2) + ' (was ' + C.fmtDate(a1) + ', ' + C.fmtRange(a1, a2) + ')' : 'work time is now ' + C.fmtRange(b1, b2) + ' (was ' + C.fmtRange(a1, a2) + ')');
      }
      if (d.kind === 'Details changed') return '• ' + when + ': ' + d.field.toLowerCase() + ' is now ' + (d.to || '(none)') + (d.from ? ' (was ' + d.from + ')' : '');  // 2.19.1
      if (d.kind === 'Shift added') return '• ' + when + ': new shift' + (sh ? ', ' + C.fmtRange(sh.start, sh.end) : '');
      if (d.kind === 'Shift removed') {
        // Moved to another month is not removed: say where it went, so nobody skips a shift that still exists.
        if (sh && !sh.cancelled && sh.date !== d.date) return '• ' + when + ': moved to ' + C.fmtDate(sh.date) + ', ' + C.fmtRange(sh.start, sh.end);
        return '• ' + when + ': removed from the schedule';
      }
      const role = H.role(d.role).name;
      if (d.kind === 'Added') return '• ' + when + ': ' + d.to + ' is ' + role;
      if (d.kind === 'Removed') return '• ' + when + ': ' + d.from + ' is no longer ' + role;
      return '• ' + when + ': ' + d.to + ' replaces ' + d.from + ' as ' + role;
    });
    // 2.83.1 (U-1): who it touches is Core.noticePeople's rule (a cancelled, moved, reinstated or removed shift: its whole crew, as posted and now).
    const people = C.noticePeople(M, diff, C.postSnap(pub));
    const T = C.msgText(M.settings, 'notice'), vars = Object.assign({ program: String(M.settings['Program Name'] || 'PiRaiders'), month: C.fmtMonth(App.ui.month), posted: C.fmtDate(pub['Recorded At']) }, C.noticeWords(M, diff));  // 2.22.0 (decision 617); 2.61.0 (R-85): {changes} {events} {n}
    const intro = C.fillMsg(T.above, vars).trim(), closing = C.fillMsg(T.below, vars).trim(), subject = C.fillMsg(T.subject, vars);
    const text = [intro, lines.join('\n'), closing].filter(Boolean).join('\n\n');
    return { text, intro, closing, subject, lines, diff, people, affected: people.map(p => p.name), affectedKeys: people.map(p => p.key) };
  },
  /** 2.26.0 (R-32): each changed shift as a card, the changed rows marked; a cancelled or removed shift says so. */
  noticeCards(n) {
    const M = App.M, changed = {}, notes = {}, keys = [], extra = [], hidden = C.postHidden(M.settings), ROW = { Name: 'Event', Venue: 'Venue', 'Other team': 'Opponent' };
    const note = (k, s) => { notes[k] = notes[k] ? notes[k] + '; ' + s : s; };  // bug-check: several changes on one shift each say so
    n.diff.forEach((d, i) => {
      const sh = M.shiftByKey[d.shift];
      if (!sh || (d.kind === 'Shift removed' && sh.date === d.date && !sh.cancelled)) {  // gone: no card to draw, so a card that says what happened
        if (!extra.some(x => x.key === d.shift)) extra.push({ key: d.shift, date: d.date, title: C.fmtDate(d.date) + ' · ' + d.label, color: C.postColors(M.settings).other, band: C.tintColor(C.postColors(M.settings).other), info: '', work: '', crew: [], attending: [], cancelled: true, removed: true, note: 'Removed from the schedule', changedTime: false, changedDetails: false });
        return;
      }
      if (d.kind === 'Details changed' && hidden[ROW[d.field]]) return;  // 2.27.0 (verify round): a row you hide in the post isn't marked or noted
      if (keys.indexOf(d.shift) < 0) keys.push(d.shift);
      const was = v => { const p = String(v || '').split('/'); return p[0] ? C.fmtDate(p[0].slice(0, 10)) + ', ' + C.fmtRange(p[0], p[1]) : ''; };
      if (d.role && sh.mode === 'Everyone') { note(d.shift, d.kind === 'Added' ? d.to + ' attending' : d.kind === 'Removed' ? d.from + ' no longer attending' : d.to + ' attending instead of ' + d.from); if (d.toKey) changed[d.shift + '|' + d.role + ':' + d.toKey] = 1; }  // bug-check: an Everyone shift has no role rows to mark  // B-22 (2506): the name is marked too
      else if (d.role) changed[d.shift + '|' + d.role] = 1;
      else if (d.kind === 'Time changed') { changed[d.shift + '|time'] = 1; if (was(d.from)) note(d.shift, 'Was ' + was(d.from)); }
      else if (d.kind === 'Shift removed') { changed[d.shift + '|time'] = 1; note(d.shift, 'Moved here from ' + C.fmtDate(d.date)); }
      else if (d.kind === 'Details changed') { changed[d.shift + '|details'] = 1; note(d.shift, d.field + ' is now ' + (d.to || '(none)') + (d.from ? ' (was ' + d.from + ')' : '')); }
      else if (d.kind === 'Shift added') note(d.shift, 'New shift');
      else if (d.kind === 'Reinstated') note(d.shift, 'Back on the schedule');
    });
    const cards = C.postCards(M, '', { shifts: keys, changed, cancelled: true, notes, hide: C.postHidden(M.settings) }).concat(extra).sort((a, b) => String(a.date).localeCompare(String(b.date)));
    return { cards, html: C.postCardsHtml(cards), text: C.postCardsText(cards) };
  },
  /** 2.83.1 (Fix now #1, CS-1): who comes off, who goes on, and who else a change touches, by name (for you; the notice itself stays as it was). */
  noticeWho(n) {
    const off = n.people.filter(p => p.off), on = n.people.filter(p => p.on && !p.off), other = n.people.filter(p => !p.on && !p.off);
    const part = (label, list) => list.length ? '<span><b>' + label + '</b> ' + esc(list.map(p => p.name).join(', ')) + '</span>' : '';
    return n.people.length ? '<div class="row muted" data-notice-who style="gap:4px 16px;font-size:14px">' + [part('Off a shift:', off), part('On a shift:', on), part('Other changes:', other)].filter(Boolean).join('') + '</div>' : '';
  },
  /** 2.83.1 (U-1): each affected student's own email: [{ st, text, subject, off, lines }]. note: your text, in every email. */
  noticeMessages(note, all) {
    const M = App.M, n = all ? this.noticeText() : this.noticeToTell(), prog = String(M.settings['Program Name'] || 'PiRaiders');
    return n.people.map(p => { const t = C.noticePersonText(p, prog, note); return { st: M.studentByKey[p.key], off: p.off, on: p.on, lines: p.lines, subject: t.subject, text: t.body }; }).filter(m => m.st);
  },
  /* ---------------- student messages */
  /** One message per active student with only their own shifts. note: your text, added to every message. */
  studentMessages(note) {
    const M = App.M, month = App.ui.month, extra = String(note || '').trim(), T = C.msgText(M.settings, 'schedule'), prog = String(M.settings['Program Name'] || 'PiRaiders');  // 2.22.0 (decision 617)
    return M.students.filter(s => s.active).map(st => {
      const shifts = C.shiftsOfStudent(M, st.key).filter(s => s.month === month && !s.cancelled && C.notOver(M, s));  // 2.83.1 (Fix now #8, CS-7): shifts already over aren't listed
      const lines = shifts.map(s => {
        const mine = C.crewOf(M, s).filter(a => a.student === st.key);
        return ['• ' + C.fmtDate(s.date) + ': ' + s.label + ' — ' + mine.map(a => H.role(a.role).name + (a.shadow ? ', shadowing ' + H.role(a.shadow).name : '')).join(' + ') + ', ' + C.fmtRange(s.start, s.end) + (s.event.venue ? ' at ' + s.event.venue : '')].concat(C.crewFileLines(M, s)).join('\n');  // 2.38.0 (R-34, 1077): files the crew can see
      });
      const hrs = C.hoursIn(M, st.key, month);
      const vars = { program: prog, month: C.fmtMonth(month), name: st.name };
      // 2.83.1 (CS-7): once part of the month is over, the total says it includes the shifts already done.
      const done = C.shiftsOfStudent(M, st.key).some(s => s.month === month && !s.cancelled && !C.notOver(M, s));
      const text = [C.fillMsg(T.above, vars).trim(), lines.length ? lines.join('\n') + '\n\nTotal' + (done ? ' this month, with the shifts already done' : '') + ': ' + C.fmtHours(hrs) + '.' : done ? 'No shifts left this month.' : 'No shifts this month.', extra, C.fillMsg(T.below, vars).trim()].filter(Boolean).join('\n\n');
      return { st, shifts, text, subject: C.fillMsg(T.subject, vars), share: C.crewShareIds(M, st.key, shifts) };
    });
  },
  /* ---------------- BoxCast */
  /** 2.11.0 (decision 273): the month, this semester (Fall Jul–Dec, Spring Jan–Jun) or the rest of the season; each entry knows if it is already in BoxCast. */
  boxSem() { return C.semesterOf(App.M, App.ui.month + '-01'); },
  boxEntries() {
    const M = App.M, sc = App.ui.boxScope, sem = this.boxSem(), done = C.boxcastExported(M);
    const list = C.boxcastEntries(M, sc === 'season' ? {} : sc === 'semester' ? { from: sem.from, to: sem.to } : { month: App.ui.month });
    list.forEach(e => { const x = done[e.key]; e.exported = x ? x.at : ''; e.changed = !!x && x.hash !== C.boxcastHash(e); });
    return list;
  },
  /** Ticked by default: anything not in BoxCast yet, or changed since. */
  boxOn(e, sel) { const ev = App.M.eventByKey[e.key]; return e.errors.length ? false : sel[e.key] !== undefined ? sel[e.key] !== false : !(ev && ev.tentative) && !(e.exported && !e.changed); },  // 2.32.0 bug-check: an event whose date isn't confirmed starts unticked
  boxcast() {
    const M = App.M, entries = this.boxEntries(), sel = App.ui.boxSel || {}, lists = k => M.db.Lists.map(l => l[k]).filter(Boolean);
    const b = H.boxOpts();  // 2.21.0 (decision 621): saved in the Sheet
    const ready = entries.filter(e => !e.errors.length);
    const chosen = ready.filter(e => this.boxOn(e, sel)), sc = App.ui.boxScope === 'season' || App.ui.boxScope === 'semester' ? App.ui.boxScope : 'month', sem = this.boxSem();
    return '<div class="row"><span class="lbl">Range</span>' + UI.rangeSeg('boxScope', 'boxScope', sc, ['MONTH', ['semester', 'This semester (' + sem.label + ')'], ['season', 'Rest of season']], 'Range') + '</div>' +
      '<div class="grid-2"><label class="field">Source<select class="sel" data-change="boxOpt" data-k="source">' + lists('BoxCast Sources').map(x => opt(x, x, b.source)).join('') + '</select></label>' +
      '<label class="field">Broadcast type<select class="sel" data-change="boxOpt" data-k="type">' + lists('BoxCast Types').map(x => opt(x, x, b.type)).join('') + '</select></label>' +
      '<label class="field">Resolution<select class="sel" data-change="boxOpt" data-k="resolution">' + lists('BoxCast Resolutions').map(x => opt(x, x, b.resolution)).join('') + '</select></label></div>' +
      (entries.length ? '<div class="scroll-x"><table class="tbl"><thead><tr><th></th><th>Broadcast</th><th>When</th><th>Channel</th><th>Picture</th><th>Check</th></tr></thead><tbody>' + entries.map(e =>
        '<tr><td><label class="cbx"><input type="checkbox" data-change="boxPick" data-key="' + esc(e.key) + '"' + (e.errors.length ? ' disabled' : this.boxOn(e, sel) ? ' checked' : '') + ' aria-label="Include ' + esc(e.name) + '"></label></td>' +
        '<td><b>' + esc(e.name) + '</b><div class="muted ds-2">' + esc(e.description || 'No description') + (e.descFrom === 'notes' ? ' <span class="tag outline" title="From the event’s notes and Settings › Crews › BoxCast › Description from notes">from notes</span>' : '') + '</div></td><td>' + esc(C.fmtDate(e.date)) + '<div class="muted ds-2">' + esc(C.fmtRange(e.start, e.end)) + '</div></td>' +
        '<td>' + esc(e.channel || '—') + '</td><td class="mx-cell">' + MXP.cell(e) + '</td><td>' + (e.errors.length ? e.errors.map((x, n) => '<div class="tag bad" style="white-space:normal">' + esc(x) + '</div>' + Views.export.boxFixBtns(e, x, n)).join('') : e.warnings.length ? e.warnings.map(x => tag(x, 'warn')).join(' ') : tag('Ready', 'ok')) +
          (e.changed ? ' ' + tag('Changed since export: update it in BoxCast', 'bad') : e.exported ? ' ' + tag('In BoxCast since ' + C.fmtDate(e.exported, { weekday: false }), 'outline') : '') + '</td></tr>').join('') + '</tbody></table></div>' :
        '<div class="note">No upcoming broadcasts ' + (sc === 'season' ? 'this season' : sc === 'semester' ? 'this semester' : 'in ' + esc(C.fmtMonth(App.ui.month))) + '.</div>') +
      '<div class="row">' + this.fileButtons('boxcast', true) + MXP.buttons(entries, chosen) + '<button class="btn sm ghost" data-act="bxRecord"' + (chosen.length ? '' : ' disabled') + ' title="For broadcasts you set up in BoxCast yourself: they start unticked next time">Mark selected as already in BoxCast</button><span class="muted">' + plural(chosen.length, 'broadcast') + ' selected</span></div>' +
      '<p class="muted ds-2">In BoxCast: Schedule › Bulk Import (CSV). Check the time zone and channels on the confirmation screen before Finalize. The file always makes new broadcasts, so ones already in BoxCast start unticked (the app remembers each export; Save to keep it). One that changed since is ticked and flagged: update it in BoxCast instead of importing it again. Matchup pictures (1280 × 720) go on each broadcast from that confirmation screen; the CSV can’t carry them.</p>';
  },

  /** 2.34.0 (R-37): a BoxCast error's Fix, Choose or Show me (it had no button before; decision 1004). */
  boxFixBtns(e, x, n) {
    const fx = C.boxFix(App.M, e, x), b = FIX.buttons({ src: 'boxcast', id: e.key + '#' + n, fx }, null, true);  // 2.84.0: outlined (the screen's blue button is Download)
    const show = fx.kind === 'show' ? '<button class="btn xs ghost" data-act="go" data-tab="' + esc(H.evTab(e.key)) + '" data-ui-event-key="' + esc(e.key) + '" data-ui-event-scope="season" data-ui-ev-view="list" data-to="' + esc(fx.field === 'Files' ? '[data-files="' + cssv(e.key) + '"]' : '[data-fid="ev-' + cssv(fx.field) + '"]') + '">Show me</button>' : '';
    return b || show ? '<div class="row bx-fix">' + b + show + '</div>' : '';
  },

  /* ---------------- calendar */
  calEntries() {
    const u = App.ui;
    return C.calendarEntries(App.M, { month: u.icsScope === 'season' ? '' : u.month, student: u.icsWho === 'crew' ? '' : u.icsWho, includeCancelled: true }).filter(e => u.icsScope !== 'season' || e.end > App.M.now);
  },
  calendar() {
    const M = App.M, u = App.ui;
    if (u.icsWho !== 'crew' && !(M.studentByKey[u.icsWho] && M.studentByKey[u.icsWho].active)) u.icsWho = 'crew';
    const entries = this.calEntries();
    return '<div class="grid-2"><label class="field">Calendar for<select class="sel" data-change="icsWho" data-fid="icsWho">' + opt('crew', 'Whole crew (one event per shift)', u.icsWho) + M.students.filter(s => s.active).map(s => opt(s.key, s.name, u.icsWho)).join('') + '</select></label>' +
      '<div class="field"><span>Range</span>' + UI.rangeSeg('icsScope', 'icsScope', u.icsScope === 'season' ? 'season' : 'month', ['MONTH', ['season', 'Rest of the season']], 'Range') + '</div>' +  // 2.104.0 (2610): the month's arrows are here
      '<label class="field">Show as<select class="sel" data-change="icsBusy" data-fid="icsBusy">' + opt('busy', 'Busy', u.icsBusy || 'busy') + opt('free', 'Free', u.icsBusy || 'busy') + '</select></label></div>' +
      '<p class="muted ds-2">These three are kept on this computer.</p>' +  // 2.21.0 (decision 622)
      (entries.length ? '<div class="scroll-x"><table class="tbl"><thead><tr><th>Date</th><th>When</th><th>What</th><th>Where</th></tr></thead><tbody>' + entries.map(e => '<tr><td style="white-space:nowrap"><b>' + esc(C.fmtDate(e.start)) + '</b></td>' +
        '<td style="white-space:nowrap"><button class="when-btn" data-act="calWhen" data-shift="' + esc(e.shift) + '" title="Change this shift’s work time" aria-label="Change the work time: ' + esc(C.fmtRange(e.start, e.end)) + '">' + esc(C.fmtRange(e.start, e.end)) + (e.custom ? ' <span class="tag outline" title="Custom time set by you">custom</span>' : '') + ' ' + icon('clock', 'ico-xs') + '</button></td>' +
        '<td>' + esc(e.title) + (e.cancelled ? ' ' + tag('Cancelled', 'bad') : '') + '</td><td class="muted">' + esc(e.location) + '</td></tr>').join('') + '</tbody></table></div>' : '<div class="note">Nothing to export for that choice.</div>') +
      '<div class="row">' + this.fileButtons('ics', true) + '</div>' +
      '<p class="muted ds-2">Click a time under <b>When</b> to change that shift’s work time: it becomes a custom time for that shift (the same as Events › the shift › Timing: Custom), and Reset to default undoes it. Each shift keeps the same ID across exports, so re-importing updates an entry in most calendar apps instead of duplicating it. Cancelled shifts are sent as cancelled. Test with a spare calendar first in Outlook.</p>';
  },

  /* ---------------- hours */
  /** The hours report after your search, filters and sort (the CSV uses the same rows). */
  /** 2.84.0: the month the hours report shows ('' = season to date): its own pick, else the month you were on in Crews. */
  hrMo() { const u = App.ui, ms = App.M.months; if (u.hoursScope === 'season') return ''; return ms.indexOf(u.hrMonth) >= 0 ? u.hrMonth : ms.indexOf(u.month) >= 0 ? u.month : ms[0] || ''; },
  hoursRows() {
    const M = App.M, u = App.ui, f = u.hr || {}, q = '';  // 2.59.0 (R-81): Find is FIND's
    let rows = C.hoursReport(M, this.hrMo(), UI.indOn()).map(r => Object.assign({ year: (M.studentByKey[r.student] || {}).year || 0, grade: (M.studentByKey[r.student] || {}).grade || 0,
      active: !!(M.studentByKey[r.student] || {}).active, diff: r.recorded || r.helped ? C.round2(r.creditedPast - r.scheduledPast) : null, picked: this.pickedOf(r.student) }, r));
    rows = rows.filter(r => (!q || C.norm(r.name + ' ' + r.last + ' ' + r.school).indexOf(q) >= 0) && (!f.school || r.school === f.school) &&
      (!f.year || (f.year === '4' ? r.year >= 4 : String(r.year) === f.year)) && (!f.only || (f.only === 'unrecorded' ? r.unrecorded > 0 : f.only === 'absent' ? r.absences > 0 : f.only === 'none' ? !r.shifts : r.unrecorded > 0 || r.absences > 0)));
    const k = (u.hrSort && u.hrSort.k) || 'scheduled', dir = (u.hrSort && u.hrSort.dir) || -1;
    const val = { name: r => r.name.toLowerCase(), school: r => r.school, year: r => r.year, shifts: r => r.shifts, scheduled: r => r.scheduled, credited: r => r.credited, diff: r => r.diff, absences: r => r.absences, unrecorded: r => r.unrecorded, games: r => r.gameHours, picked: r => r.picked && r.picked.yes ? r.picked.got / r.picked.yes : null }  /* 2.42.0 bug-check: the exact fraction (7 of 11 below 9 of 14) */[k] || (r => r.scheduled);
    return rows.sort((a, b) => { const x = val(a), y = val(b); if (x === null || y === null) return x === y ? a.name.localeCompare(b.name) : x === null ? 1 : -1;  // nothing recorded: last
      return (x < y ? -1 : x > y ? 1 : 0) * dir || a.name.localeCompare(b.name); });
  },
  /** 2.42.0 (R-30, 1234): got X of the Y crew shifts they said yes to, for the range on screen. */
  pickedOf(stu) {
    const M = App.M, u = App.ui, mo = this.hrMo(), c = App.tmp.hrPicked;
    const PR = c && c.M === M && c.mo === mo ? c.PR : (App.tmp.hrPicked = { M, mo, PR: C.pickedRates(M, mo) }).PR;
    return PR.by[stu] || null;
  },
  /** 2.27.0 (R-21, decision 792): Skyward's clocked hours per student for the range on screen (weeks by the month they start in), and against
   * what Hours expected for those same weeks (crew shifts and independent games). */
  clockedBy(month) {
    const D = HRS.data(), out = {}; if (!D.any) return null;
    D.weeks.forEach(r => { if (month && r.week.slice(0, 7) !== month) return; if (r.clocked === null && (r.week < D.firstWeek || r.week > D.lastWeek)) return;
      const o = out[r.student] = out[r.student] || { clocked: 0, expected: 0 }; o.clocked = Math.round((o.clocked + (r.clocked || 0)) * 100) / 100; o.expected = Math.round((o.expected + r.expected) * 100) / 100; });
    return out;
  },
  hours() {
    const M = App.M, rows = this.hoursRows(), u = App.ui, f = u.hr || {}, all = C.hoursReport(M, this.hrMo(), UI.indOn()).length;
    const CK = this.clockedBy(this.hrMo()), ck = k => (CK && CK[k]) || { clocked: 0, expected: 0 };
    const IG = UI.indOn(), igCell = (n, h, noTime) => n ? n + ' · ' + C.fmtHours(h) + (noTime ? ' <span class="tag warn" title="A game with no start time counts 0:00 until you add its time on Independent › Games">' + noTime + ' no time</span>' : '') : '';
    const tot = rows.reduce((a, r) => { a.s += r.scheduled; a.c += r.credited; a.n += r.shifts; a.a += r.absences; a.u += r.unrecorded; a.g += r.games; a.gh += r.gameHours; return a; }, { s: 0, c: 0, n: 0, a: 0, u: 0, g: 0, gh: 0 });
    const th = (k, label, num, tip) => { const on = ((u.hrSort && u.hrSort.k) || 'scheduled') === k, dir = (u.hrSort && u.hrSort.dir) || -1;
      return '<th class="' + (num ? 'num ' : '') + 'sortable' + (on ? ' on' : '') + '" aria-sort="' + (on ? (dir > 0 ? 'ascending' : 'descending') : 'none') + '"' + (tip ? ' title="' + esc(tip) + '"' : '') + '><button class="th-btn" data-act="hrSort" data-k="' + esc(k) + '">' + esc(label) + (on ? (dir > 0 ? ' ▲' : ' ▼') : '') + '</button></th>'; };
    const schools = M.db.Lists.map(l => l.Schools).filter(Boolean);
    const sel = (k, label, options) => '<label class="field inline">' + label + '<select class="sel sm" data-change="hrFilter" data-k="' + esc(k) + '">' + options.map(o => opt(o[0], o[1], f[k] || '')).join('') + '</select></label>';
    const any = f.school || f.year || f.only;
    // 2.84.0 (R-118 slice 1): Crews › Hours › Report. Hours has no month in its tab row, so the range sits on the report itself (DESIGN.md › Pickers).
    const range = '<label class="field inline">Range<select class="sel sm" data-change="hrRange" data-fid="hrRange">' + opt('season', 'Season to date', u.hoursScope === 'season' ? 'season' : this.hrMo()) + M.months.map(m => opt(m, C.fmtMonth(m), u.hoursScope === 'season' ? 'season' : this.hrMo())).join('') + '</select></label>';
    return '<div class="filters">' + range +
        (schools.length > 1 ? sel('school', 'School', [['', 'All']].concat(schools.map(s => [s, s]))) : '') +
        sel('year', 'Program year', [['', 'All'], ['1', 'Year 1'], ['2', 'Year 2'], ['3', 'Year 3'], ['4', '4+']]) +
        sel('only', 'Show', [['', 'Everyone'], ['issues', 'Needs attention'], ['unrecorded', 'Attendance not recorded'], ['absent', 'Has no-shows'], ['none', 'No shifts']]) +
        (any ? '<button class="btn xs ghost" data-act="hrClear">Clear</button>' : '') + '<span class="grow"></span><span class="muted ds-2">' + (rows.length === all ? plural(all, 'student') : rows.length + ' of ' + all + ' students') + '</span>' + FIND.box('hours-report', 'a student') + '</div>' +
      '<div class="scroll-x" data-find-scope="hours-report"><table class="tbl hours-tbl"><thead><tr>' + th('name', 'Student') + th('school', 'School') + th('year', 'Yr', 1, 'Their year on the crew (1 = first year)') + th('shifts', 'Shifts', 1, 'Crew shifts they’re on in this range, cancelled ones left out') + th('picked', 'Picked', 1, 'Crew shifts they got, of the ones they said Available for (shifts already over)') + th('scheduled', 'Scheduled', 1, 'Hours of the shifts they were on (Work before to Work after)') + th('credited', 'Credited', 1, 'Hours their recorded attendance gives them, plus Work Log help') + th('diff', 'Over / under', 1, 'Credited hours minus scheduled hours, for shifts already over') + th('absences', 'No-shows', 1, 'Shifts already over marked Absent (Excused isn’t counted)') + th('unrecorded', 'Not recorded', 1, 'Shifts already over with no attendance recorded yet') + (IG ? th('games', 'Independent', 1, 'Independent games they held that are over, in this range, and their planned hours (the sport’s Work before to Work after)') : '') + (CK ? '<th class="num" title="The hours students have in Skyward (your Timesheet Weeks report), crew and independent together, for the weeks that start in this range">Skyward</th><th class="num hrs-vs" title="Skyward minus the app’s hours for the same weeks: Credited (or Scheduled where attendance isn’t recorded) plus independent games">Skyward<br>vs app</th>' : '') + '</tr></thead><tbody>' +
      (rows.map(r => '<tr data-find-row="1"><td><button class="namebtn" data-act="openPerson" data-student="' + esc(r.student) + '"><b>' + esc(r.name) + '</b></button>' + (r.active ? '' : ' <span class="muted ds-sm">inactive</span>') + (r.helped ? '<div class="muted ds-sm">+ ' + plural(r.helped, 'shift') + ' helping (Work Log)</div>' : '') + '</td><td>' + esc(r.school) + '</td><td class="num">' + (r.year || '—') + '</td><td class="num">' + r.shifts + '</td><td class="num hr-picked">' + (r.picked && r.picked.yes ? esc(r.picked.got + ' of ' + r.picked.yes) : '') + '</td><td class="num">' + C.fmtHours(r.scheduled) + '</td><td class="num">' + (r.recorded || r.helped ? C.fmtHours(r.credited) : '—') + '</td>' +
        '<td class="num">' + (r.recorded || r.helped ? (r.diff > 0 && C.fmtHours(r.diff) !== C.fmtHours(0) ? '+' : '') + C.fmtHours(r.diff) : '') + '</td><td class="num">' + (r.absences || '') + '</td><td class="num">' + (r.unrecorded > 0 ? '<span class="tag warn">' + r.unrecorded + '</span>' : '') + '</td>' + (IG ? '<td class="num hr-ind">' + igCell(r.games, r.gameHours, r.gamesNoTime) + '</td>' : '') + (CK ? '<td class="num">' + (CK[r.student] ? C.fmtHours(ck(r.student).clocked) : '—') + '</td><td class="num">' + (CK[r.student] ? (ck(r.student).clocked - ck(r.student).expected > 0 && C.fmtHours(ck(r.student).clocked - ck(r.student).expected) !== C.fmtHours(0) ? '+' : '') + C.fmtHours(ck(r.student).clocked - ck(r.student).expected) : '') + '</td>' : '') + '</tr>').join('') ||
        '<tr><td colspan="' + ((CK ? 12 : 10) + (IG ? 1 : 0)) + '" class="empty">Nobody matches.' + (any ? ' <button class="btn xs" data-act="hrClear">Clear filters</button>' : '') + '</td></tr>') +
      '<tr class="tot"><th>Total</th><td></td><td></td><th class="num">' + tot.n + '</th><td></td><th class="num">' + C.fmtHours(tot.s) + '</th><th class="num">' + C.fmtHours(tot.c) + '</th><td></td><th class="num">' + (tot.a || '') + '</th><th class="num">' + (tot.u || '') + '</th>' + (IG ? '<th class="num">' + igCell(tot.g, C.round2(tot.gh), 0) + '</th>' : '') + (CK ? '<th class="num">' + C.fmtHours(rows.reduce((n, r) => n + ck(r.student).clocked, 0)) + '</th><td></td>' : '') + '</tr></tbody></table></div>' +
      '<div class="row">' + this.fileButtons('hours', true) + '<span class="muted ds-2">' + (any ? 'The file has the ' + plural(rows.length, 'student') + ' shown, in this order.' : 'The file has every student shown, in this order.') + '</span></div><p class="muted ds-2"><b>Scheduled</b>: the hours of the shifts a student was on (Work before to Work after). <b>Credited</b>: the hours attendance gives them (Events tab) plus the Work Log. <b>Over / under</b> = credited minus scheduled, for shifts already over: +1.5 means more hours were credited than the shifts planned (Hours credited or Work Log hours, or help on an extra shift); −2 means they left early, were absent or excused, or a shift isn’t recorded yet. "Not recorded" counts past shifts with no attendance entry.' + (IG ? ' <b>Independent</b>: the independent games they held that are over, and their planned hours (the sport’s Work before to Work after; a game with no start time counts 0:00).' : '') + (CK ? ' <b>Skyward</b>: the hours students have in Skyward (Hours › Import), crew shifts and independent games together, by week. <b>Skyward vs app</b> = Skyward minus the app’s hours for those weeks (Credited, or Scheduled where attendance isn’t recorded, plus independent games): +1 means Skyward has an hour more than the app.' : '') + ' <b>Picked</b>: crew shifts they got, of the ones they said Available for (shifts already over). Click a column to sort.</p>';  // 2.42.0 (R-30, 1234)  // 2.27.1 (your Change on 830)
  },
  /** Build the file for a kind. Returns {name, content, mime, label}. */
  file(kind) {
    const M = App.M, u = App.ui, month = u.month;
    if (kind === 'boxcast') {
      const sel = u.boxSel || {}, b = H.boxOpts();
      const entries = this.boxEntries().filter(e => this.boxOn(e, sel));
      if (!entries.length) throw new Error('Select at least one ready broadcast.');
      return { name: C.programFileName(M.settings) + '_BoxCast_' + (u.boxScope === 'season' ? M.year : u.boxScope === 'semester' ? this.boxSem().label.replace(' ', '_') : month) + '.csv', mime: 'text/csv', label: 'CSV', entries,
        content: C.boxcastCsv(entries, { source: b.source, type: b.type, resolution: b.resolution }) };
    }
    if (kind === 'ics') {
      const entries = this.calEntries(); if (!entries.length) throw new Error('Nothing to export for that choice.');
      const who = u.icsWho === 'crew' ? 'Crew' : H.stu(u.icsWho).name;
      return { name: C.programFileName(M.settings) + '_' + who.replace(/[\\/:*?"<>|\s]+/g, '') + '_' + (u.icsScope === 'season' ? M.year : month) + '.ics', mime: 'text/calendar', label: 'Calendar file',
        content: C.ics(entries, { tz: M.tz, free: u.icsBusy === 'free', name: String(M.settings['Program Name'] || 'PiRaiders') + ' ' + who }) };  // 2.22.0 (decision 619)
    }
    if (kind === 'hours') {
      const rows = this.hoursRows(), CK = this.clockedBy(this.hrMo()), IG = UI.indOn();  // 2.27.0 (QA): the file has Skyward's columns too
      return { name: C.programFileName(M.settings) + '_Hours_' + (this.hrMo() || M.year) + '.csv', mime: 'text/csv', label: 'Hours report',
        content: '\uFEFF' + C.csv([['Student', 'Last name', 'School', 'Program year', 'Shifts', 'Picked (got of said yes)', 'Scheduled hours', 'Credited hours', 'Over or under (credited minus scheduled, past shifts)', 'No-shows', 'Not recorded'].concat(IG ? ['Independent games', 'Independent planned hours'] : [], CK ? ['Skyward hours', 'Skyward minus the app (credited or scheduled, plus independent games)'] : [])].concat(rows.map(r => [r.name, r.last, r.school, r.year || '', r.shifts, r.picked && r.picked.yes ? r.picked.got + ' of ' + r.picked.yes : '', r.scheduled, r.recorded || r.helped ? r.credited : '', r.diff === null ? '' : r.diff, r.absences, Math.max(0, r.unrecorded)]
          .concat(IG ? [r.games, r.gameHours] : [], CK ? (CK[r.student] ? [CK[r.student].clocked, Math.round((CK[r.student].clocked - CK[r.student].expected) * 100) / 100] : ['', '']) : [])))) };
    }
    throw new Error('Unknown export');
  }
};

Object.assign(Act, {
  msgPurpose(el) { App.tmp.msgPurpose = el.value; UI.render(); },
  msgQuery(el) { App.tmp.msgQuery = el.value; UI.render(); },
  msgMore() { App.tmp.msgMore = true; UI.render(); },
  msgCopy(el) { const r = (Store.rows('Messages') || []).find(x => x['Message Key'] === el.dataset.key); if (r) UI.copy(Views.export.msgText(r), null, 'Message'); },
  /** Reuse: the message box it came from, with this text (Compose.latest hands it over once, within 10 minutes). */
  msgReuse(el) {
    const r = (Store.rows('Messages') || []).find(x => x['Message Key'] === el.dataset.key); if (!r) return;
    App.tmp.reuseMsg = { row: r, at: performance.now() };
    const M = App.M, inMonth = r.Month && M.months.indexOf(r.Month) >= 0, month = () => { if (inMonth) App.ui.month = r.Month; };
    const now = fn => { try { fn(); } finally { App.tmp.reuseMsg = null; } };  // a box that didn't open (nothing to send) leaves nothing armed
    switch (r.Purpose) {
      case 'Schedule post': month(); return now(() => Act._composePost());
      case 'Change notice': month(); if (r.Notes === Compose.EACH['Change notice'] && Views.export.noticeToTell().people.length) { App.tmp.reuseMsg = null; return Act.reviewNotice(String(r.Intro || '')); }  // 2.83.1: the per-student emails, with that note
        if (r.Notes === Compose.EACH['Change notice'] && Views.export.noticeText().people.length) { App.tmp.reuseMsg = null; UI.toast('Nothing has changed since you emailed the students' + (inMonth ? ' about ' + C.fmtMonth(r.Month) : '') + '.'); return; }  // B-22 (2484)
        if (!Views.export.noticeText().lines.length) { App.tmp.reuseMsg = null; UI.goTo({ tab: 'export', ui: { exportView: 'notice' } }); UI.toast(Views.export.latest('Published') ? 'Nothing has changed since the last post' + (inMonth ? ' for ' + C.fmtMonth(r.Month) : '') + ', so there is no change notice to write. Copy takes the text.' : 'Record a ParentSquare post' + (inMonth ? ' for ' + C.fmtMonth(r.Month) : '') + ' first: changes after it make the change notice.'); return; } return now(() => Act._composeNotice());
      case 'Student schedules': month(); return now(() => Act.reviewSchedules());
      case 'Welcome': return now(() => Act.hWelcome());
      case 'New games': if (!C.newGames(App.M).games.length) { App.tmp.reuseMsg = null; UI.copy(Views.export.msgText(r), null, 'Message'); UI.toast('Every offered game is already in a message, so there is nothing new to send. The text is copied.', '', 8000); return; } return Act.newGamesOpen();  // it takes the message itself, before it updates the sign-up sheet
      // These two need you to pick first: the next People › Email or Remind them… box takes the text (only those boxes, within 10 minutes).
      case 'Students': UI.goTo({ tab: 'people', ui: { peopleView: 'students' } }); UI.toast('Pick the students, then Email: this text is filled in.', '', 8000); return;
      case 'Reminder': UI.goTo({ tab: 'availability', ui: { availView: 'responses' }, to: '[data-act="remindNonResp"]' }); UI.toast('Press Remind them…: this text is filled in.', '', 8000); return;
      default: App.tmp.reuseMsg = null;
    }
  },
  exportView(el) { UI.goTo({ tab: 'export', ui: { exportView: el.dataset.v } }); },  // 2.84.0: an old Export card lands on its new place
  /** 2.26.0 (R-32): Cards or Table on Tell people › Post the schedule, Cards or List on Change notice (this computer). */
  exportShowAs(el) { UI.closePop(); if (['postView', 'noticeView'].indexOf(el.dataset.k) < 0) return; App.ui[el.dataset.k] = el.dataset.v; App.persistUI(); UI.render(); },
  copyPost() { UI.closePop(); Act._composePost('copy'); },
  emailPost() { UI.closePop(); Act._composePost('email'); },
  /** The ParentSquare table in the composer: the same text is used for Copy (ParentSquare) and Email. */
  _composePost() {
    // 2.83.1 (Fix now #7, K3): Copy and Email mark the same changed rows as the page's own preview (they passed none before).
    const M = App.M, chg = Views.export.postChanged(), changed = chg.changed, g = Views.export.grid(changed), pub = Views.export.latest('Published'), month = C.fmtMonth(App.ui.month);
    const table = Views.export.tableHtml(g);  // 2.84.0 (decision 2159): one table for the preview, Copy and the email
    const cv = Views.export.postCardSet(changed);  // 2.26.0 (R-32): cards by default; the same cards are copied and emailed
    Compose.open({ purpose: 'Schedule post', month: App.ui.month, reuse: Compose.take('Schedule post'), title: 'Schedule post · ' + month, views: { cards: { html: cv.html, copyHtml: cv.html, text: cv.text, label: 'cards' }, table: { html: table, copyHtml: table, text: g.text, label: 'table' } }, viewNames: [['cards', 'Cards'], ['table', 'Table']], viewKey: 'postView',
      students: M.students.filter(s => s.active).map(s => s.key), copy: 'Copy for ParentSquare', email: 'Email the team',
      // 2.83.1 (Fix now #7, CS-3): parents read "(updated; changes are marked)", not "(update after version 1)"; nothing changed: nothing added.
      defaults: (() => { const T = C.msgText(M.settings, 'post'), v = { program: String(M.settings['Program Name'] || 'PiRaiders'), month, update: pub && chg.n ? ' (updated; changes are marked)' : '' };  // 2.22.0 (decision 617)
        return { subject: C.fillMsg(T.subject, v), intro: C.fillMsg(T.above, v).trim(), closing: C.fillMsg(T.below, v).trim() }; })(),
      after: () => ({ label: 'Record as posted', run: () => Act.recordPub({ dataset: { kind: 'Published' } }) }) });
  },
  /** I posted it: record the month as posted (2.84.0, R-118 slice 1: no question first; Undo in the toast, and it saves at once when
   * nothing else is waiting, so Next can email the students straight away). A test baseline still says Save to keep it. */
  async recordPub(el) {
    const kind = el.dataset.kind, M = App.M, month = App.ui.month, prev = Views.export.latest(kind);
    const ver = (prev ? prev.Version : 0) + 1;
    UI.closePop();
    if (kind === 'Published' && !H.monthShifts().some(x => !x.cancelled)) { UI.toast('No shifts in ' + C.fmtMonth(month) + ' to post.'); return; }  // 2.84.0 bug-check: never an empty version
    // 2.95.3 (R-119 #5, 2452): step 1's I posted it while changes since posting haven't gone out would clear step 3 before the notices went
    // out: it asks first (Tell people's step 3 is the suggested one meanwhile). Step 3's own I posted it (after Copy the change notice) doesn't.
    // Not after Copy for ParentSquare this visit: that post carries the changes, marked (the keyboard job 10 check, ux_jobs.js).
    const copiedPost = (App.tmp.tellCopied || {}).post === month + '|' + (prev ? prev.Version : 0);
    const waiting = kind === 'Published' && el.dataset.step === 'post' && prev && !copiedPost ? Views.export.postChanged().n : 0;
    if (waiting && !await UI.confirm('Record v' + ver + ' as posted?', plural(waiting, 'change') + (waiting === 1 ? ' hasn’t' : ' haven’t') + ' gone out in a change notice yet. Recording clears ' + (waiting === 1 ? 'it' : 'them') + ' from step 3, Changes since posting. To tell people first, use step 3.', 'Record anyway')) return;
    if (Store.pending.size && kind === 'Published' && !await UI.confirm('Record with unsaved changes?', 'The version will include ' + plural(Store.pending.size, 'unsaved change') + '. Save first if those are final.', 'Record anyway')) return;
    const snap = C.snapshot(M, month), had = Store.pending.size;
    const n = Store.commit('Record ' + kind.toLowerCase() + ' v' + ver, tx => tx.put('Publications', { 'Publication Key': H.newKey('Publications'), 'School Year': M.year, Month: month, Kind: kind, Version: ver,
      'Recorded At': App.now(), Snapshot: snap, Hash: C.hashText(JSON.stringify(snap)), Notes: kind === 'Published' ? 'Posted to ParentSquare' : 'Test baseline' }));
    if (!n) return;
    if (kind !== 'Published') { UI.toast(kind + ' v' + ver + ' recorded. Save to keep it.'); return; }
    App.tmp.tellCopied = null; App.ui.tellStep = '';  // Tell people moves on to the next step
    if (!had && !App.readOnly()) App.save();
    // 2.84.0 (DESIGN.md › Job chains, decision 2195): after posting, Next is emailing each student their shifts.
    const nStu = Views.export.studentMessages().filter(m => m.shifts.length).length, sent = Compose.rows('Student schedules').some(r => r.Month === month && r.Notes === Compose.EACH['Student schedules'] && (r.Action === 'Emailed' || (Api.demo && r.Action === 'Draft')));
    const acts = [{ label: 'Undo', run: () => Store.undoStep() }];
    if (nStu && !sent) acts.push({ label: 'Next: email ' + plural(nStu, 'student') + ' their shifts', run: () => Act.reviewSchedules() });
    UI.toast(C.fmtMonth(month) + ' v' + ver + ' recorded as posted.', '', 12000, acts);
  },
  copyNotice() { UI.closePop(); Act._composeNotice(); },
  /** 2.83.1 (U-1): each affected student gets their own email (the review window, as Student schedules), not the notice. */
  emailNotice() { if (Views.export.noticeToTell().people.length) Act.reviewNotice(); },
  _composeNotice() {
    const n = Views.export.noticeText(), month = C.fmtMonth(App.ui.month);
    if (!n.lines.length) return;
    Compose.open({ purpose: 'Change notice', month: App.ui.month, reuse: Compose.take('Change notice'), since: String((Views.export.latest('Published') || {})['Recorded At'] || ''), title: 'Change notice · ' + month, students: [], copy: 'Copy notice', email: '',
      views: { cards: (() => { const nc = Views.export.noticeCards(n); return { html: nc.html, copyHtml: nc.html, text: nc.text, label: 'changed shifts' }; })(), list: { html: '<p style="margin:0 0 12px">' + n.lines.map(esc).join('<br>') + '</p>', text: n.lines.join('\n'), label: 'list of changes' } }, viewNames: [['cards', 'Cards'], ['list', 'List']], viewKey: 'noticeView',
      defaults: { subject: n.subject, intro: n.intro, closing: n.closing } });
  },
  msgStu(el) { App.ui.msgStu = el.value; UI.render(); },
  copyMsg(el) { UI.closePop(); const m = Views.export.studentMessages().find(x => x.st.key === el.dataset.student); UI.copy(m.text, null, 'Message'); },
  copyAllMsgs() { UI.closePop(); UI.copy(Views.export.studentMessages().filter(m => m.shifts.length).map(m => m.text).join('\n\n———\n\n'), null, 'All messages'); },
  boxScope(el) { App.ui.boxScope = el.dataset.v; App.persistUI(); UI.render(); },
  boxOpt(el) { const k = el.dataset.k; if (!C.BOX_KEYS[k]) return; Act._settingDflt(C.BOX_KEYS[k], el.value, el.value === C.BOX_DEFAULTS[k], 'Change the BoxCast ' + k); },  // 2.21.0 (decision 621): in the Sheet, every computer the same
  boxDescT(el) { const v = C.noLeadSym(String(el.value || '').replace(/[\s\u00a0]+/g, ' ').trim()); Act._settingDflt(C.BOX_DESC_KEY, v === C.BOX_DESC_DEFAULT ? '' : v, v === '' || v === C.BOX_DESC_DEFAULT, 'Change the BoxCast description from notes'); },  // 2.61.0 (R-85); bug-check: the usual text after the clean-up is no row
  boxDescReset() { Act._settingDflt(C.BOX_DESC_KEY, '', true, 'Reset the BoxCast description to default'); },
  boxPick(el) { App.ui.boxSel = Object.assign({}, App.ui.boxSel, { [el.dataset.key]: el.checked }); UI.render(); },
  icsWho(el) { App.ui.icsWho = el.value; App.persistUI(); UI.render(); },
  icsScope(el) { App.ui.icsScope = el.value || (el.dataset && el.dataset.v) || 'month'; App.persistUI(); UI.render(); },
  icsBusy(el) { App.ui.icsBusy = el.value; App.persistUI(); },
  calWhen(el) {
    const sh = App.M.shiftByKey[el.dataset.shift]; if (!sh) return;
    const tm = dt => String(dt || '').slice(11, 16);
    UI.pop(el, '<div class="stack" style="gap:8px;max-width:300px"><b>' + esc(sh.label) + '</b><span class="muted" style="font-size:13px">' + esc(C.fmtDate(sh.date)) + (sh.timing === 'Custom' ? ' · custom time' : ' · ' + esc(sh.timing === 'Event times' ? 'same as the event' : 'standard time for ' + sh.event.type)) + '</span>' +
      '<div class="row" style="gap:8px"><label class="field">Start<input class="inp sm" type="time" id="cwStart" value="' + esc(tm(sh.start)) + '" data-enter="calWhenSave"></label><label class="field">End<input class="inp sm" type="time" id="cwEnd" value="' + esc(tm(sh.end)) + '" data-enter="calWhenSave"></label></div>' +
      '<div class="muted" style="font-size:12px">An end before the start means the next day.</div>' +
      '<div class="row"><button class="btn sm primary" data-act="calWhenSave" data-shift="' + esc(sh.key) + '">Save time</button>' + (sh.timing === 'Custom' ? '<button class="btn sm ghost" data-act="calWhenReset" data-shift="' + esc(sh.key) + '">Reset to default</button>' : '') + '</div></div>');
    const s = $('#cwStart'); if (s) s.focus();
  },
  calWhenSave(el) {
    const key = el.dataset.shift || ($('#pop [data-act="calWhenSave"]') || { dataset: {} }).dataset.shift, sh = App.M.shiftByKey[key]; if (!sh) return;
    const r = C.customTimes(App.M, key, ($('#cwStart') || {}).value, ($('#cwEnd') || {}).value);
    if (r.error) { UI.toast(r.error, 'err'); return; }
    UI.closePop();
    if (r.fields['Custom Start'] === sh.start && r.fields['Custom End'] === sh.end) return;  // same times: nothing to change
    // 2.12.0: through EvEdit, so a time students already saw asks first (decision 309) and the toast offers the Change notice.
    EvEdit.apply({ shift: key, fields: r.fields }, { label: 'Time for ' + sh.label + ': ' + C.fmtRange(r.fields['Custom Start'], r.fields['Custom End']) });
  },
  calWhenReset(el) {
    const sh = App.M.shiftByKey[el.dataset.shift]; if (!sh) return; UI.closePop();
    // Blank Timing = the event type's own rule again (Standard or Event times).
    EvEdit.apply({ shift: sh.key, fields: { Timing: '', 'Custom Start': '', 'Custom End': '' } }, { label: 'Standard time for ' + sh.label });
  },
  hoursScope(el) { App.ui.hoursScope = el.dataset.v; App.persistUI(); UI.render(); },
  /** 2.84.0: Crews › Hours › Report › Range: Season to date or a month. */
  hrRange(el) { if (el.value === 'season') App.ui.hoursScope = 'season'; else { App.ui.hoursScope = 'month'; App.ui.hrMonth = el.value; } App.tmp.hrPicked = null; App.persistUI(); UI.render(); },
  hrSort(el) { const k = el.dataset.k, cur = App.ui.hrSort || { k: 'scheduled', dir: -1 }; App.ui.hrSort = { k, dir: cur.k === k ? -cur.dir : (k === 'name' || k === 'school' ? 1 : -1) }; App.persistUI(); UI.render(); },
  hrFilter(el) { App.ui.hr = Object.assign({}, App.ui.hr, { [el.dataset.k]: el.value }); App.persistUI(); UI.render(); },
  hrSearch(el) { App.ui.hr = Object.assign({}, App.ui.hr, { q: el.value }); UI.render(); },
  hrClear() { App.ui.hr = {}; App.persistUI(); UI.render(); },
  /** 2.11.0: remember which broadcasts went to BoxCast (a Publications row, Kind BoxCast), so they start unticked next time. */
  _bxRecord(entries, how) {
    if (!entries || !entries.length || App.readOnly()) return;
    const snap = { entries: {} }; entries.forEach(e => { snap.entries[e.key] = C.boxcastHash(e); });
    Store.commit('BoxCast: ' + plural(entries.length, 'broadcast') + ' ' + how, tx => tx.put('Publications', { 'Publication Key': H.newKey('Publications'), 'School Year': App.M.year, Month: 'BoxCast', Kind: 'BoxCast', Version: '', 'Recorded At': App.now(), Snapshot: snap, Hash: '', Notes: plural(entries.length, 'broadcast') + ' ' + how }), { noRender: true });
  },
  bxRecord() { const sel = App.ui.boxSel || {}, list = Views.export.boxEntries().filter(e => Views.export.boxOn(e, sel)); Act._bxRecord(list, 'marked as already in BoxCast'); App.ui.boxSel = {}; UI.render(); UI.toast('Marked. Save to keep it.', '', 6000, { label: 'Undo' }); },
  fileOut(el) {
    let f; try { f = Views.export.file(el.dataset.kind); } catch (e) { UI.toast(e.message, 'err'); return; }
    if (el.dataset.kind === 'boxcast') { Act._bxRecord(f.entries, el.dataset.mode === 'copy' ? 'copied for BoxCast' : 'exported for BoxCast'); App.ui.boxSel = {}; setTimeout(() => UI.render(), 0); }
    if (el.dataset.mode === 'copy') UI.copy(f.content, null, f.label);
    else if (el.dataset.mode === 'drive') UI.drive(f.name, f.content, f.mime, el.dataset.kind);  // 2.33.0 (R-43): Exports › BoxCast, Calendar files, Hours reports
    else UI.file(f.name, f.content, f.mime, f.label);
  }
});
