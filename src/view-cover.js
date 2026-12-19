/* 2.28.0 (R-07, decisions 839–852): cover a shift after posting.
 * Taking a student off a shift students already saw (the last post for the month, before the shift starts) asks who covers
 * and marks them not available for it (an Availability override), all in one Undo step. Moves between shifts stay silent;
 * Clear warns that the schedule was posted (840). Putting a marked student back asks first (843). Changes since posting are
 * listed on the shift and behind Scheduler › Overview's card (848). Nothing is sent by itself (849).
 * The rules are Core.postedOn / postedAmong / coverCandidates / coverMark / sinceChanges / sinceText. */
'use strict';

const COVER = {
  /** The post that showed this student on this shift, or null (839, 845). Any role: a student moved to another role after the post was still seen on the shift. */
  posted(a) { return (a && C.postedOn(App.M, a.shift, a.student)) || null; },
  first(name) { return String(name || '').split(' ')[0]; },
  /** Ask who covers. Resolves true when it saved (or false: nothing changed). o.pick = a cover picked already (placing someone over
   * the posted name); o.alsoOff = another assignment to take off with that pick (a move from another shift onto the posted slot). */
  ask(a, o) {
    o = o || {};
    const M = App.M, sh = M.shiftByKey[a.shift], p = COVER.posted(a); if (!sh || !p) return Promise.resolve(false);
    if (App.readOnly()) { UI.toast('This school year is closed. Switch to ' + App.boot.activeYear + ' to edit.', 'err'); return Promise.resolve(false); }
    const everyone = sh.mode === 'Everyone';
    const list = everyone ? [] : C.coverCandidates(M, sh, a.role, a.student, App.SK);
    const top = list.slice(0, 5);
    if (o.pick && !top.some(c => c.key === o.pick)) { const c = list.find(x => x.key === o.pick); top.unshift(c || COVER.anyone(sh, a, o.pick)); }
    App.tmp.cover = { a: a.key, shift: sh.key, role: a.role, student: a.student, version: p.version, month: p.month, pick: o.pick || '', origPick: o.pick || '', alsoOff: o.alsoOff || '', everyone, top: top.map(c => c.key), more: false, mark: true, note: '' };
    return new Promise(res => { COVER.render(); UI._resolve = res; });
  },
  /** A student from "Pick someone else…": anyone active and not on the shift, with the same warnings as the Students list. */
  anyone(sh, a, k) {
    const M = App.M, s = M.studentByKey[k], av = C.availability(M, k, sh.key), cl = C.clashes(M, k, sh);
    const mk = C.coverMark(M, sh.key, k), on = C.studentsOnShift(M, sh)[k];
    return { key: k, name: s ? s.name : k, code: av.code, answer: av.answer, hours: C.hoursIn(M, k, sh.month), skill: '', canDo: true,
      warn: mk ? 'taken off on ' + C.fmtDate(mk.at) + '; picking clears the mark' : on ? 'leaves ' + on.map(r => H.role(r).name).join(' and ') + ' open' : av.code === 'N' ? 'said Not available' : cl.overlap.length ? 'on an overlapping shift' : '' };
  },
  line(c) {
    return esc(c.name) + ' <span class="muted">— ' + esc(c.code === 'A' ? 'Available' : c.code === 'N' ? 'Not available' : 'No answer yet') + (c.skill ? ' · ' + (c.skill === 'Unavailable' ? 'not open for ' + esc(H.role(App.tmp.cover.role).group) + ' yet' : esc(H.role(App.tmp.cover.role).group) + ' ' + esc(c.skill)) : '')  // "Unavailable" is a skill word; it read like availability +
      ' · ' + C.fmtHours(c.hours) + ' this month' + (c.warn ? ' · <b>' + esc(c.warn) + '</b>' : '') + (c.sameDay ? ' · also works that day' : '') + '</span>';
  },
  render() {
    const T = App.tmp.cover; if (!T) return;
    const M = App.M, sh = M.shiftByKey[T.shift], st = H.stu(T.student), role = H.role(T.role), name = st.name;
    const cands = T.top.map(k => C.coverCandidates(M, sh, T.role, T.student, App.SK).find(c => c.key === k) || COVER.anyone(sh, { role: T.role }, k));
    const on = C.studentsOnShift(M, sh), others = M.students.filter(s => s.active && !on[s.key] && s.key !== T.student && T.top.indexOf(s.key) < 0).sort((x, y) => x.name.localeCompare(y.name));
    const radio = (v, label, extra) => '<label class="check cv-opt"><input type="radio" name="cvPick" value="' + esc(v) + '" data-change="coverPick"' + (T.pick === v ? ' checked' : '') + (extra || '') + '><span>' + label + '</span></label>';
    const when = C.fmtDate(sh.date) + ' · Work ' + C.fmtRange(sh.start, sh.end);
    const title = T.everyone ? name + ' was in the ' + C.fmtMonth(T.month).split(' ')[0] + ' v' + T.version + ' post.' : name + ' was in the ' + C.fmtMonth(T.month).split(' ')[0] + ' v' + T.version + ' post. Who covers ' + role.name + '?';
    const keep = UI._resolve; UI._resolve = null;  // a redraw of the dialog isn't an answer
    UI.modal('<div class="modal-h"><div class="modal-t">' + esc(title) + '</div></div>' +
      '<div class="modal-b stack" data-cover>' +
      '<p class="muted" style="margin:0">' + esc(sh.label) + ' · ' + esc(when) + '</p>' +
      (T.everyone ? '' : '<fieldset class="cv-list"><legend class="lbl">Can cover</legend><span class="hint" style="margin:-2px 0 2px">Available first, then no answer; fewest hours this month first</span>' +
        (cands.length ? cands.map(c => radio(c.key, COVER.line(c))).join('') : '<p class="muted" style="margin:4px 0">Nobody else is free for this shift.</p>') +
        radio('', 'Leave it open for now') +  // B-11 (CR6): the choices together, then Pick someone else… (it sat between them, full width)
        (T.more ? '<label class="field">Someone else<select class="sel" data-change="coverOther" data-fid="cv-other"><option value="">Pick a student…</option>' + others.map(s => {
          const c = COVER.anyone(sh, { role: T.role }, s.key); return '<option value="' + esc(s.key) + '"' + (T.pick === s.key ? ' selected' : '') + '>' + esc(s.name + (c.warn ? ' (' + c.warn + ')' : '')) + '</option>'; }).join('') + '</select></label>'
          : (others.length ? '<button class="btn xs cv-more" data-act="coverMore" data-fid="cv-more" type="button">Pick someone else…</button>' : '')) + '</fieldset>') +
      '<label class="check"><input type="checkbox" id="cvMark" data-change="coverMark"' + (T.mark ? ' checked' : '') + '><span><b>Mark ' + esc(name) + ' not available for this shift</b> <span class="hint">so Auto-fill and later swaps skip them. Untick when it was your call.</span></span></label>' +
      '<label class="field">Note <span class="hint">Optional, kept with the mark</span><input class="inp" id="cvNote" data-input="coverNote" maxlength="200" value="' + esc(T.note) + '" placeholder="texted Oct 14"></label>' +
      '</div><div class="modal-f"><button class="btn" data-act="modalNo" data-fid="cv-back" autofocus>Cancel</button><button class="btn primary" data-act="coverGo" data-fid="cv-go">Remove ' + esc(COVER.first(name)) + '</button></div>');
    UI._resolve = keep;
    const back = $('#overlay [data-fid="cv-back"]'), more = T.more && $('#overlay [data-fid="cv-other"]'); try { (more || back).focus(); } catch (e) { /* not focusable */ }
  },
  /** Save the cover in one step (847). */
  save() {
    const T = App.tmp.cover; if (!T) return false;
    const M = App.M, sh = M.shiftByKey[T.shift], a = M.assignments.find(x => x.key === T.a); if (!sh || !a) return false;
    const off = H.stu(T.student), pick = T.everyone ? '' : T.pick, by = pick ? H.stu(pick) : null, now = App.now();
    const crewRows = T.everyone ? C.crewOf(M, sh).filter(x => x.student === T.student) : [a];
    const n = Store.commit(pick ? by.name + ' covers ' + H.role(T.role).name + ' for ' + off.name : 'Remove ' + off.name + ' from ' + sh.label, tx => {
      crewRows.forEach(x => H.unassign(tx, x.key));
      if (pick) {
        if (T.alsoOff && pick === T.origPick) H.unassign(tx, T.alsoOff);
        const pm = C.coverMark(M, sh.key, pick); if (pm) tx.patch('Availability Overrides', pm.key, { Status: 'Resolved', 'Resolved At': now });  // bug-check: a marked student picked back clears their mark
        H.assign(tx, sh.key, T.role, pick, 'Manual', null, { notes: C.coverNote(M, T.student) });
      }
      if (T.mark) {
        (M.db['Availability Overrides'] || []).filter(o => o['Student Key'] === T.student && o['Shift Key'] === sh.key && o.Status === 'Active').forEach(o => tx.patch('Availability Overrides', o['Override Key'], { Status: 'Resolved', 'Resolved At': now }));
        tx.put('Availability Overrides', { 'Override Key': H.newKey('Availability Overrides'), 'School Year': M.year, 'Student Key': T.student, 'Shift Key': sh.key, Answer: 'Not Available', Channel: 'Other',
          Note: C.coverMarkNote(T.version, by ? C.weeklyName(M.studentByKey[pick]) : '', T.note, T.everyone), Status: 'Active', 'Recorded At': now, 'Resolved At': '' });
      }
    });
    if (!n) return false;
    App.suggestions = (App.suggestions || []).filter(p => !(p.shift === sh.key && p.role === T.role)); App.ui.sel = '';
    const acts = [{ label: 'Undo', run: () => Store.undoStep() }];
    // 2.84.0 (DESIGN.md › Job chains, decision 2195): after a cover on a posted month, Next tells the students it touches (their own
    // emails, the review window), then the ParentSquare change notice; before posting, it stays Email <name> their schedule.
    const posted = Views.export.latest('Published', sh.month), mo0 = App.ui.month;
    let nTell = 0; if (posted) { try { App.ui.month = sh.month; nTell = Views.export.noticeToTell().people.length; } finally { App.ui.month = mo0; } }
    if (!pick && !T.everyone && C.openShiftRoles(App.M, App.M.shiftByKey[sh.key]).indexOf(T.role) >= 0) acts.push({ label: 'Email who’s free…', run: () => OPENSHIFT.open(sh.key, T.role) });  // R-152 (2757)
    if (nTell) acts.push({ label: 'Next: tell ' + plural(nTell, 'student') + '…', run: () => { if (App.ui.month !== sh.month && App.M.months.indexOf(sh.month) >= 0) { App.ui.month = sh.month; App.rebuild(); UI.render(); } Act.reviewNotice(); } });
    else if (pick) acts.push({ label: 'Email ' + COVER.first(by.name) + ' their schedule', run: () => Act.reviewOne({ dataset: { student: pick, month: sh.month } }) });
    UI.toast(pick ? by.name + ' covers ' + H.role(T.role).name + ' for ' + off.name + (T.mark ? '; ' + COVER.first(off.name) + ' marked not available.' : '.') : off.name + ' taken off' + (T.everyone ? '' : '; ' + H.role(T.role).name + ' is open') + (T.mark ? ', marked not available.' : '.'), '', 9000, acts);
    return true;
  },
  /** Putting a marked student back on the shift asks first; Yes clears the mark (843). Resolves to the override key to resolve, '' (no mark) or null (Go back). */
  async putBack(stuKey, shKey) {
    const mk = C.coverMark(App.M, shKey, stuKey); if (!mk) return '';
    const st = H.stu(stuKey), why = mk.note.replace(/^Taken off after posting v\d+;?\s*/, '');
    const ok = await UI.confirm(st.name + ' was taken off this shift on ' + C.fmtDate(mk.at) + '. Restore them to it?', 'They are marked not available for it' + (why ? ' (' + why + ')' : '') + '. Restoring them removes the mark.', 'Restore');
    return ok ? mk.key : null;
  },
  /** Clear with names students saw: a different warning (your Change on 840). Resolves true to go ahead. */
  async clearOk(list, what) {
    const posted = C.postedAmong(App.M, list);
    if (!posted.length) return null;  // nothing posted: the usual question
    const names = posted.map(x => x.student).filter((k, i, all) => all.indexOf(k) === i).map(k => COVER.first(H.stu(k).name)), mo = C.fmtMonth(posted[0].month).split(' ')[0];
    return UI.confirm('Remove ' + plural(list.length, what) + '? ' + plural(names.length, 'name was', 'names were') + ' in the posted schedule.',
      'Students already saw ' + names.slice(0, 6).join(', ') + (names.length > 6 ? ' and ' + (names.length - 6) + ' more' : '') + ' in the ' + mo + ' v' + posted[0].version + ' post. Removing them takes them off without asking who covers or marking anyone not available. Changes since posting will list them; send a Change notice after. Locked picks stay.',
      'Remove anyway', 'danger');
  },
  /** Changes since posting for one shift (848): a panel above Students. */
  panel(sh) {
    const M = App.M, s = C.sinceChanges(M, sh.month, { shift: sh.key });
    const marked = M.students.some(st => C.coverMark(M, sh.key, st.key));  // bug-check: a mark can outlive every change (the crew matches the post again)
    if (!s.post || (!s.items.length && !marked)) return '';
    return '<section class="panel cv-since" data-since="' + esc(sh.key) + '"><div class="panel-h"><span class="lbl">Since the ' + esc(C.fmtMonth(sh.month).split(' ')[0]) + ' v' + s.version + ' post</span>' +
      '<button class="btn xs" data-act="sinceNotice" data-month="' + esc(sh.month) + '">' + icon('mail') + 'Change notice</button></div><div class="panel-b stack" style="gap:8px">' +
      s.items.map(d => '<div class="cv-line"><span>' + esc(C.sinceText(M, d)) + '</span></div>').join('') +
      // bug-check: every student marked for this shift, each with its own Clear the mark (a chain can mark several).
      M.students.map(st => ({ st, mk: C.coverMark(M, sh.key, st.key) })).filter(x => x.mk).map(x => '<div class="cv-line"><span class="muted">' + esc(x.st.name) + ' marked not available (' + esc(C.fmtDate(x.mk.at)) + ')</span>' +
        (App.readOnly() ? '' : '<button class="btn xs" data-act="coverUnmark" data-key="' + esc(x.mk.key) + '" title="' + esc(x.st.name + ' can be offered for this shift again') + '">Remove the mark</button>') + '</div>').join('') +
      '</div></section>';
  },
  /** Every posted month with changes, newest post first, grouped by shift (Scheduler › Overview's card). */
  months() {
    const M = App.M, today = String(M.now).slice(0, 10);
    return M.months.filter(mo => C.lastDayOf(mo) >= today || mo === App.ui.month).map(mo => Object.assign({ month: mo }, C.sinceChanges(M, mo))).filter(x => x.post && x.items.length)
      .sort((a, b) => String(b.post['Recorded At']).localeCompare(String(a.post['Recorded At'])));
  },
  dialog() {
    const M = App.M, list = COVER.months();
    const body = list.length ? list.map(x => {
      const byShift = []; x.items.forEach(d => { let g = byShift.find(y => y.shift === d.shift); if (!g) byShift.push(g = { shift: d.shift, date: d.date, label: d.label, items: [] }); g.items.push(d); });
      return '<section class="cv-month"><div class="row" style="justify-content:space-between"><b>' + esc(C.fmtMonth(x.month)) + ' <span class="muted">since v' + x.version + ' (' + esc(C.fmtDate(x.post['Recorded At'])) + ')</span></b>' +
        '<button class="btn xs" data-act="sinceNotice" data-month="' + esc(x.month) + '">' + icon('mail') + 'Change notice</button></div>' +
        byShift.map(g => '<div class="cv-shift"><button class="linkish" data-act="sinceOpen" data-shift="' + esc(g.shift) + '">' + esc(C.fmtDate(g.date) + ' ' + g.label) + '</button><ul>' + g.items.map(d => '<li>' + esc(C.sinceText(M, d)) + '</li>').join('') + '</ul></div>').join('') + '</section>';
    }).join('') : '<p class="muted">Everything matches the last post.</p>';
    UI.modal('<div class="modal-h"><div class="modal-t">Changes since posting</div><button class="icon-btn" data-act="closeModal" aria-label="Close">' + icon('x') + '</button></div><div class="modal-b stack" data-since-all>' + body + '</div>' +
      '<div class="modal-f"><button class="btn" data-act="closeModal">Close</button></div>', { wide: true });
  }
};

Object.assign(Act, {
  coverPick(el) { const T = App.tmp.cover; if (T && el.checked) T.pick = el.value; },
  coverOther(el) { const T = App.tmp.cover; if (!T) return; T.pick = el.value; if (el.value) $$('#overlay input[name="cvPick"]').forEach(r => { r.checked = false; }); },  // bug-check: no redraw, so the arrow keys can browse
  coverMore() { const T = App.tmp.cover; if (!T) return; T.more = true; COVER.render(); },
  coverMark(el) { const T = App.tmp.cover; if (T) T.mark = el.checked; },
  coverNote(el) { const T = App.tmp.cover; if (T) T.note = el.value; },
  coverGo() {
    const T = App.tmp.cover; if (!T) return;
    // What the dialog shows now (a typed note or a pick may not have fired its event yet).
    const ch = $('#overlay input[name="cvPick"]:checked'), mk = $('#cvMark'), nt = $('#cvNote'), other = $('#overlay [data-fid="cv-other"]');
    if (ch) T.pick = ch.value; else if (other && other.value) T.pick = other.value;
    if (mk) T.mark = mk.checked; if (nt) T.note = nt.value;
    const r = UI._resolve; UI._resolve = null;
    const ok = COVER.save(); App.tmp.cover = null; UI.closeModal(); if (r) r(ok);
  },
  coverUnmark(el) {
    const o = Store.get('Availability Overrides', el.dataset.key); if (!o) return;
    if (Store.commit('Remove the mark for ' + H.stu(o['Student Key']).name, tx => tx.patch('Availability Overrides', o['Override Key'], { Status: 'Resolved', 'Resolved At': App.now() })))
      UI.toast(H.stu(o['Student Key']).name + ' can be offered for this shift again.', '', 4000, { label: 'Undo', run: () => Store.undoStep() });
  },
  sinceList() { COVER.dialog(); },
  sinceNotice(el) { UI.closeModal(); const mo = el.dataset.month; if (mo && App.M.months.indexOf(mo) >= 0) App.ui.month = mo; Act.goExport({ dataset: { v: 'notice' } }); },
  sinceOpen(el) { const sh = App.M.shiftByKey[el.dataset.shift]; if (!sh) return; UI.closeModal(); UI.goTo({ tab: 'schedule', ui: { schedView: 'shift', month: sh.month, shiftKey: sh.key }, to: '[data-since="' + cssv(sh.key) + '"]' }); },
  /** The schedule review for one student (849): their own shifts that month, one email to their own addresses. */
  reviewOne(el) {
    const k = el.dataset.student, mo = el.dataset.month;
    if (mo && App.M.months.indexOf(mo) >= 0 && App.ui.month !== mo) { App.ui.month = mo; UI.render(); }
    App.tmp.review = { i: 0, note: '', skip: {}, personal: false, confirm: false, sending: false, only: k };
    Act.rvRender();
  }
});

/* R-152 part 1 (decisions 2753–2765): Email who's free… on an open role of an upcoming shift. One window per shift: its open roles as
 * ticks, who to send to (Core.openShiftList: the cover window's rule), the email (Core.openShiftEmail, editable), Email N students.
 * The server finds the addresses (school emails in To, you in Cc: your Nov 13 OK, 2753); the page sends keys and gets counts.
 * Each send is one Messages row (Purpose "Open shift"), which the open role reads back as "Emailed 6 · Nov 14" (Core.openShiftSends). */
const OPENSHIFT = {
  busy: false,  // Q-060: an email is out; Send and the button wait for it
  /** Open the window for a shift, with this role ticked; emailed already asks first (2761). */
  async open(shiftKey, roleKey) {
    const M = App.M, sh = M.shiftByKey[shiftKey]; if (!sh) return;
    if (App.readOnly()) { UI.toast('This school year is closed. Switch to ' + App.boot.activeYear + ' to edit.', 'err'); return; }
    if (OPENSHIFT.busy) { if (App.tmp.openShift && !UI.modalIs('openShift')) OPENSHIFT.render(); UI.toast('The Email who’s free email is still sending.', '', 4000); return; }  // Q-060: never a second send while one is out
    const open = C.openShiftRoles(M, sh);
    if (roleKey === '*') { if (!open.length) { UI.toast(sh.cancelled ? 'This shift is cancelled.' : 'Nothing on this shift is open to email about now.', 'err'); return; } roleKey = open.filter(r => !C.openShiftSends(M, shiftKey, r).length)[0] || open[0]; }  // R-152 part 2: Needs you's button opens on the shift's first open role (2763's row)
    if (open.indexOf(roleKey) < 0) { UI.toast(sh.cancelled ? 'This shift is cancelled.' : C.shiftStarted(M, sh) ? 'This shift has started: nobody is emailed about it now.' : H.role(roleKey).name + ' isn’t open on this shift.', 'err'); return; }
    const last = C.openShiftSends(M, shiftKey, roleKey)[0];
    if (last && !(await UI.confirm('Emailed ' + last.sent + ' on ' + C.fmtDate(last.at, { weekday: false }) + '. Send again?', 'The ' + H.role(roleKey).name + ' email went to ' + plural(last.sent, 'student') + ' on ' + C.fmtDate(last.at) + '. A second email goes to the students you tick now.', 'Email again'))) return;
    const d = C.openShiftEmail(M, sh, [roleKey]);
    App.tmp.openShift = { shift: shiftKey, roles: [roleKey], on: {}, off: {}, subject: d.subject, text: d.text, edited: false, sending: false };
    OPENSHIFT.render();
  },
  list() { const T = App.tmp.openShift; return T ? C.openShiftList(App.M, App.M.shiftByKey[T.shift], T.roles, App.SK) : []; },
  picked(c) { const T = App.tmp.openShift; return !!T.on[c.key] || (c.ticked && !T.off[c.key]); },
  line(c) {
    const T = App.tmp.openShift, groups = T.roles.map(r => H.role(r).group).filter((g, i, a) => a.indexOf(g) === i);
    return esc(c.name) + ' <span class="muted">— ' + esc(c.code === 'A' ? 'Available' : 'No answer yet') + (c.canDo ? '' : ' · not ready for ' + esc(groups.join(' or ')) + ' yet') +
      ' · ' + C.fmtHours(c.hours) + ' this month' + (c.sameDay ? ' · also works that day' : '') + '</span>';
  },
  render() {
    const T = App.tmp.openShift; if (!T) return;
    const M = App.M, sh = M.shiftByKey[T.shift]; if (!sh) return;
    const open = C.openShiftRoles(M, sh), list = OPENSHIFT.list(), n = list.filter(c => OPENSHIFT.picked(c)).length, max = C.OPEN_SHIFT_MAX;
    const roleNames = T.roles.map(r => H.role(r).name);
    const why = !T.roles.length ? 'Tick an open role first.' : !n ? 'Tick at least one student.' : n > max ? 'Google allows ' + max + ' students per email. Untick ' + (n - max) + '.' : '';
    const box = (c) => '<label class="check cv-opt"><input type="checkbox" data-change="osPick" data-key="' + esc(c.key) + '"' + (OPENSHIFT.picked(c) ? ' checked' : '') + '><span>' + OPENSHIFT.line(c) + '</span></label>';
    const ready = list.filter(c => c.code === 'A' && c.canDo), rest = list.filter(c => !(c.code === 'A' && c.canDo));
    UI.modal('<div class="modal-h"><div class="modal-t">Email who’s free for ' + esc(roleNames.join(' and ') || 'this shift') + '</div><button class="icon-btn" data-act="osClose" aria-label="Close"' + (T.sending ? ' disabled' : '') + '>' + icon('x') + '</button></div>' +
      '<div class="modal-b stack" data-openshift="' + esc(sh.key) + '">' +
      '<p class="muted" style="margin:0">' + esc(sh.label) + ' · ' + esc(C.fmtDate(sh.date) + (sh.start && sh.end ? ' · Work ' + C.fmtRange(sh.start, sh.end) : '')) + '</p>' +
      '<p class="note info os-how" style="margin:0">One group email from you: the students you tick are in To and you in Cc, so everyone sees who replies first. School emails only.</p>' +
      (open.length > 1 ? '<fieldset class="cv-list"><legend class="lbl">Open roles</legend>' + open.map(r => '<label class="check"><input type="checkbox" data-change="osRole" data-role="' + esc(r) + '"' + (T.roles.indexOf(r) >= 0 ? ' checked' : '') + '><span>' + esc(H.role(r).name) + (C.openShiftSentText(M, sh.key, r) ? ' <span class="muted">' + esc(C.openShiftSentText(M, sh.key, r)) + '</span>' : '') + '</span></label>').join('') + '</fieldset>' : '') +
      '<fieldset class="cv-list" data-os-list><legend class="lbl">Send to</legend><span class="hint" style="margin:-2px 0 2px">Ticked: said Available and ready for the role. Tick anyone below to add them.</span>' +
        (list.length ? ready.map(box).join('') + (rest.length ? '<div class="lbl" style="margin-top:8px">Also free <span class="hint">(tick to add)</span></div>' + rest.map(box).join('') : '') : '<p class="muted" style="margin:4px 0">Nobody else is free for this shift.</p>') + '</fieldset>' +
      '<label class="field">Subject<input class="inp" id="osSubject" data-enter="osNoop" data-input="osField" data-k="subject" maxlength="200" value="' + esc(T.subject) + '"></label>' +
      '<label class="field">Email <span class="hint">Written for you; change anything</span><textarea class="inp" id="osText" rows="9" data-input="osField" data-k="text">' + esc(T.text) + '</textarea></label>' +
      '<p class="muted" style="margin:0;font-size:13px">Never personal emails. Kept in your Sheet’s Messages tab.</p>' +
      '</div><div class="modal-f">' + (why ? '<span class="muted" id="osWhy" style="margin-right:auto;font-size:13px" tabindex="0">' + esc(why) + '</span>' : '') +
      '<button class="btn" data-act="osClose" data-fid="os-cancel"' + (T.sending ? ' disabled' : '') + '>Cancel</button><button class="btn primary" data-act="osSend" data-fid="os-send"' + (why || T.sending ? ' disabled aria-describedby="osWhy"' : '') + '>' + (T.sending ? 'Sending…' : 'Email ' + plural(n, 'student')) + '</button></div>', { wide: true, sticky: true, tag: 'openShift' });
  },
  /** The send, then one Messages row in one save (2761). */
  async send() {
    const T = App.tmp.openShift; if (!T || T.sending) return;
    const M = App.M, sh = M.shiftByKey[T.shift], list = OPENSHIFT.list().filter(c => OPENSHIFT.picked(c));
    const sj = $('#osSubject'), tx = $('#osText'); if (sj) T.subject = sj.value; if (tx) T.text = tx.value;
    if (!sh || !T.roles.length || !list.length || list.length > C.OPEN_SHIFT_MAX || OPENSHIFT.busy) return;
    T.sending = true; OPENSHIFT.busy = true; OPENSHIFT.render();
    let r;
    try { r = await Api.emailOpenShift({ shift: sh.key, roles: T.roles.slice(), students: list.map(c => c.key), subject: T.subject, text: T.text }); }
    catch (e) { T.sending = false; OPENSHIFT.busy = false; if (UI.modalIs('openShift')) OPENSHIFT.render(); UI.toast('Couldn’t send: ' + (e && e.message || e), 'err', 9000); return; }
    finally { OPENSHIFT.busy = false; }
    const sent = (r && r.sent) || (Api.demo ? list.length : 0), now = App.now(), had = Store.pending.size;
    Store.commit('Email who’s free: ' + T.roles.map(k => H.role(k).name).join(' and '), t => t.put('Messages', {
      'Message Key': H.newKey('Messages'), 'School Year': M.year, Month: sh.month, Purpose: C.OPEN_SHIFT_PURPOSE, Subject: T.subject, Intro: T.text, Closing: '', Action: 'Emailed',
      Recipients: plural(sent, 'student') + (sent < list.length ? ' (of ' + list.length + ' ticked; the rest have no school email on file)' : '') + ': ' + list.map(c => C.weeklyName(M.studentByKey[c.key]) || c.name).join(', ') + (Api.demo ? ' (preview: not sent)' : ''),
      'Sent At': now, Notes: C.openShiftNote(sh.key, T.roles, sent, list.map(c => c.key)), 'Updated At': now }), { noRender: true });  // part 2: the keys, for Who took it?
    if (!had && !App.readOnly()) App.save();
    App.tmp.openShift = null; if (UI.modalIs('openShift')) UI.closeModal(); UI.render();  // bug-check: never close another window opened meanwhile
    UI.toast(Api.demo ? 'The preview doesn’t send email. In the app this goes to ' + plural(list.length, 'student') + ' (school emails, in To) with you in Cc.' : (r && r.message) || 'Emailed ' + plural(sent, 'student') + '.', '', 9000);
  }
};

/* R-152 part 2 (decisions 2762, 2763): Who took it? on an emailed open role. The emailed students first (Core.openShiftTookList),
 * Someone else…, and Put <first name> on <role>: one Undo, as a cover ("Covers for …", Core.openShiftCoverFor) when the role was posted
 * with a name. "Tell the others it's covered" (on by default) sends one short email to the same students (the server takes them from
 * the first email's Messages row, so nobody else can be added) with you in Cc, then logs it. The app never places anyone by itself. */
const TOOK = {
  open(shiftKey, roleKey) {
    const M = App.M, sh = M.shiftByKey[shiftKey]; if (!sh) return;
    if (App.readOnly()) { UI.toast('This school year is closed. Switch to ' + App.boot.activeYear + ' to edit.', 'err'); return; }
    if (App.tmp.took && App.tmp.took.busy) { if (!UI.modalIs('took')) TOOK.render(); UI.toast('The It’s covered email is still sending.', '', 4000); return; }  // Q-060: never a second send while one is out
    if (C.openShiftRoles(M, sh).indexOf(roleKey) < 0) { UI.toast(H.role(roleKey).name + ' isn’t open on this shift any more.', 'err'); return; }
    const send = C.openShiftSends(M, shiftKey, roleKey)[0]; if (!send) { OPENSHIFT.open(shiftKey, roleKey); return; }
    App.tmp.took = { shift: shiftKey, role: roleKey, send, pick: '', more: false, tell: send.to.length > 0, subject: '', text: '', edited: false, busy: false };
    TOOK.words(); TOOK.render();
  },
  /** The It's covered words for the current pick, unless you changed them. */
  words() { const T = App.tmp.took; if (!T || T.edited) return; const d = C.openShiftCoveredEmail(App.M, T.send, T.role, T.pick); T.subject = d.subject; T.text = d.text; },
  first(k) { return COVER.first(C.weeklyName(App.M.studentByKey[k]) || H.stu(k).name); },
  render() {
    const T = App.tmp.took; if (!T) return;
    const M = App.M, sh = M.shiftByKey[T.shift]; if (!sh) return;
    const role = H.role(T.role), L = C.openShiftTookList(M, sh, T.role, T.send, App.SK), off = C.openShiftCoverFor(M, sh, T.role);
    const on = C.studentsOnShift(M, sh), listed = {}; L.emailed.concat(T.send.to.length ? [] : L.others).forEach(c => { listed[c.key] = 1; });
    const others = M.students.filter(s => s.active && !on[s.key] && !listed[s.key]).sort((x, y) => x.name.localeCompare(y.name));
    const line = c => esc(c.name) + ' <span class="muted">— ' + esc(c.code === 'A' ? 'Available' : c.code === 'N' ? 'Not available' : 'No answer yet') + ' · ' + C.fmtHours(c.hours) + ' this month' + (c.warn ? ' · <b>' + esc(c.warn) + '</b>' : '') + (c.sameDay ? ' · also works that day' : '') + '</span>';
    const radio = c => '<label class="check cv-opt"><input type="radio" name="tkPick" value="' + esc(c.key) + '" data-change="tkPick"' + (T.pick === c.key ? ' checked' : '') + '><span>' + line(c) + '</span></label>';
    const tellable = T.send.to.some(k => k !== T.pick), why = !T.pick ? 'Pick who took it.' : T.tell && tellable && !String(T.text).trim() ? 'Write the email, or untick Tell the others.' : '';
    const first = T.pick ? TOOK.first(T.pick) : '';
    UI.modal('<div class="modal-h"><div class="modal-t">Who took ' + esc(role.name) + '?</div><button class="icon-btn" data-act="tkClose" aria-label="Close"' + (T.busy ? ' disabled' : '') + '>' + icon('x') + '</button></div>' +
      '<div class="modal-b stack" data-took="' + esc(sh.key) + '">' +
      '<p class="muted" style="margin:0">' + esc(sh.label) + ' · ' + esc(C.fmtDate(sh.date) + (sh.start && sh.end ? ' · Work ' + C.fmtRange(sh.start, sh.end) : '')) + '</p>' +
      (off ? '<p class="note info" style="margin:0">' + esc(H.stu(off).name) + ' had ' + esc(role.name) + ' in the posted schedule: whoever you pick goes on as their cover, so Changes since posting lists it.</p>' : '') +
      '<fieldset class="cv-list" data-took-list><legend class="lbl">' + (T.send.to.length ? 'Emailed ' + esc(C.fmtDate(T.send.at, { weekday: false })) : 'Free for ' + esc(role.name)) + '</legend>' +
        (T.send.to.length ? '' : '<span class="hint" style="margin:-2px 0 2px">The email went out before the app kept who it went to.</span>') +
        ((T.send.to.length ? L.emailed : L.others).map(radio).join('') || '<p class="muted" style="margin:4px 0">' + (T.send.to.length ? 'Nobody you emailed is free for it now.' : 'Nobody else is free for this shift.') + '</p>') +
        (T.more ? '<label class="field">Someone else<select class="sel" data-change="tkOther" data-fid="tk-other"><option value="">Pick a student…</option>' + others.map(s => {
          const c = COVER.anyone(sh, { role: T.role }, s.key); return '<option value="' + esc(s.key) + '"' + (T.pick === s.key ? ' selected' : '') + '>' + esc(s.name + (c.warn ? ' (' + c.warn + ')' : '')) + '</option>'; }).join('') + '</select></label>'
          : (others.length ? '<button class="btn xs" data-act="tkMore" data-fid="tk-more" type="button">Someone else…</button>' : '')) + '</fieldset>' +
      (tellable ? '<label class="check"><input type="checkbox" id="tkTell" data-change="tkTell"' + (T.tell ? ' checked' : '') + '><span><b>Tell the others it’s covered</b> <span class="hint">one short email to the ' + plural(T.send.to.length, 'student') + ' you emailed, you in Cc</span></span></label>' +
        (T.tell ? '<label class="field">Subject<input class="inp" id="tkSubject" data-enter="osNoop" data-input="tkField" data-k="subject" maxlength="200" value="' + esc(T.subject) + '"></label>' +
          '<label class="field">Email<textarea class="inp" id="tkText" rows="3" data-input="tkField" data-k="text">' + esc(T.text) + '</textarea></label>' : '') : '') +
      '</div><div class="modal-f">' + (why ? '<span class="muted" id="tkWhy" style="margin-right:auto;font-size:13px" tabindex="0">' + esc(why) + '</span>' : '') +
      '<button class="btn" data-act="tkClose" data-fid="tk-cancel"' + (T.busy ? ' disabled' : '') + '>Cancel</button><button class="btn primary" data-act="tkGo" data-fid="tk-go"' + (why || T.busy ? ' disabled aria-describedby="tkWhy"' : '') + '>' +
      (T.busy ? 'Saving…' : first ? 'Put ' + esc(first) + ' on ' + esc(role.name) : 'Put on ' + esc(role.name)) + '</button></div>', { wide: true, sticky: true, tag: 'took' });
  },
  async go() {
    const T = App.tmp.took; if (!T || T.busy) return;
    const sj = $('#tkSubject'), tx = $('#tkText'), tl = $('#tkTell'); if (sj) T.subject = sj.value; if (tx) T.text = tx.value; if (tl) T.tell = tl.checked;
    let M = App.M, sh = M.shiftByKey[T.shift]; const k = T.pick, st = M.studentByKey[k];
    if (!sh || !st) return;
    if (C.openShiftRoles(M, sh).indexOf(T.role) < 0 || C.slotsFor(M, sh)[T.role]) { UI.toast(H.role(T.role).name + ' isn’t open on this shift any more.', 'err'); return; }
    const unmark = await COVER.putBack(k, sh.key);  // bug-check: its question replaces this window, so draw it again after
    if (App.tmp.took !== T) return;
    if (unmark === null) { TOOK.render(); return; }
    if (unmark) TOOK.render();
    const tell = T.tell && T.send.to.some(x => x !== k);
    let r = null;
    if (tell) {
      T.busy = true; if (UI.modalIs('took')) TOOK.render();
      try {
        if (Store.pending.has('Messages\u0001' + T.send.key)) await App.save();  // the server reads the first email's row from the Sheet
        if (Store.pending.has('Messages\u0001' + T.send.key)) throw new Error('Save first: the first email’s record isn’t in your Sheet yet.');
        r = await Api.emailOpenShiftCovered({ message: T.send.key, shift: sh.key, subject: T.subject, text: T.text });
      } catch (e) { T.busy = false; if (UI.modalIs('took')) TOOK.render(); UI.toast('Couldn’t send: ' + (e && e.message || e), 'err', 9000); return; }
    }
    M = App.M; sh = M.shiftByKey[T.shift];
    const had = Store.pending.size, now = App.now(), role = H.role(T.role), name = H.stu(k).name;
    if (tell && sh) {  // bug-check: a sent email is always logged, even when the role was filled meanwhile
      const sent = (r && r.sent) || (Api.demo ? T.send.to.length : 0);
      Store.commit('It’s covered: ' + role.name, t => t.put('Messages', {
        'Message Key': H.newKey('Messages'), 'School Year': M.year, Month: sh.month, Purpose: C.OPEN_SHIFT_PURPOSE, Subject: T.subject, Intro: T.text, Closing: '', Action: 'Emailed',
        Recipients: plural(sent, 'student') + ': ' + T.send.to.map(x => C.weeklyName(M.studentByKey[x]) || H.stu(x).name).join(', ') + (Api.demo ? ' (preview: not sent)' : ''),
        'Sent At': now, Notes: C.openShiftCoveredNote(T.send.key, sh.key, T.role, k), 'Updated At': now }), { noRender: true });
    }
    if (!sh || C.slotsFor(M, sh)[T.role]) {
      if (tell && !had && !App.readOnly()) App.save();
      if (App.tmp.took === T) { App.tmp.took = null; if (UI.modalIs('took')) UI.closeModal(); }
      UI.render(); UI.toast(role.name + ' was filled meanwhile; nobody placed.' + (tell ? ' The It’s covered email went out.' : ''), 'err', 9000); return;
    }
    const off = C.openShiftCoverFor(M, sh, T.role);
    // The placement is its own (last) step, so the toast's Undo takes back the placement and keeps the record of a sent email.
    const n = Store.commit(off ? name + ' covers ' + role.name + ' for ' + H.stu(off).name : 'Place ' + name + ' as ' + role.name, t => {
      H.assign(t, sh.key, T.role, k, 'Manual', null, off ? { notes: C.coverNote(M, off) } : undefined);
      if (unmark) t.patch('Availability Overrides', unmark, { Status: 'Resolved', 'Resolved At': now });
    });
    if (tell && !had && !App.readOnly()) App.save();
    App.tmp.took = null; if (UI.modalIs('took')) UI.closeModal(); UI.render();
    if (!n) return;
    App.suggestions = (App.suggestions || []).filter(p => !(p.shift === sh.key && p.role === T.role));
    UI.toast(name + (off ? ' covers ' + role.name + ' for ' + H.stu(off).name : ' is on ' + role.name) + '.' + (tell ? ' ' + (Api.demo ? 'The preview doesn’t send email; in the app the others are told it’s covered.' : (r && r.message) || 'The others were told it’s covered.') : ''), '', 9000, [{ label: 'Undo', run: () => Store.undoStep() }]);
  }
};

Object.assign(Act, {
  openShiftTook(el) { TOOK.open(el.dataset.shift, el.dataset.role); },
  tkClose() { const T = App.tmp.took; if (T && T.busy) return; App.tmp.took = null; UI.closeModal(); },  // bug-check: no Cancel while the email is going
  tkGo() { TOOK.go(); },
  tkPick(el) { const T = App.tmp.took; if (!T || !el.checked) return; T.pick = el.value; const s = $('#overlay [data-fid="tk-other"]'); if (s) s.value = ''; TOOK.words(); OPENSHIFT.keepFocus(() => TOOK.render(), 'input[name="tkPick"][value="' + cssv(T.pick) + '"]'); },
  tkOther(el) { const T = App.tmp.took; if (!T) return; T.pick = el.value; TOOK.words(); OPENSHIFT.keepFocus(() => TOOK.render(), '[data-fid="tk-other"]'); },
  tkMore() { const T = App.tmp.took; if (!T) return; T.more = true; OPENSHIFT.keepFocus(() => TOOK.render(), '[data-fid="tk-other"]'); },
  tkTell(el) { const T = App.tmp.took; if (!T) return; T.tell = el.checked; OPENSHIFT.keepFocus(() => TOOK.render(), '#tkTell'); },
  tkField(el) { const T = App.tmp.took; if (!T) return; T[el.dataset.k] = el.value; T.edited = true; },
  openShiftEmail(el) { OPENSHIFT.open(el.dataset.shift, el.dataset.role); },
  osNoop() { /* Enter in the subject line never sends a group email (bug-check) */ },
  osClose() { const T = App.tmp.openShift; if (T && T.sending) return; App.tmp.openShift = null; UI.closeModal(); },  // Q-060: no Cancel while the email is going
  osSend() { OPENSHIFT.send(); },
  osPick(el) {
    const T = App.tmp.openShift; if (!T) return; const k = el.dataset.key, c = OPENSHIFT.list().find(x => x.key === k); if (!c) return;
    delete T.on[k]; delete T.off[k]; if (el.checked && !c.ticked) T.on[k] = 1; if (!el.checked && c.ticked) T.off[k] = 1;
    OPENSHIFT.keepFocus(() => OPENSHIFT.render(), '[data-change="osPick"][data-key="' + cssv(k) + '"]');
  },
  osRole(el) {
    const T = App.tmp.openShift; if (!T) return; const r = el.dataset.role, sh = App.M.shiftByKey[T.shift];
    T.roles = el.checked ? T.roles.concat([r]) : T.roles.filter(x => x !== r);
    const order = C.openShiftRoles(App.M, sh); T.roles.sort((a, b) => order.indexOf(a) - order.indexOf(b));
    if (!T.edited && T.roles.length) { const d = C.openShiftEmail(App.M, sh, T.roles); T.subject = d.subject; T.text = d.text; }  // your words stay once you change them
    OPENSHIFT.keepFocus(() => OPENSHIFT.render(), '[data-change="osRole"][data-role="' + cssv(r) + '"]');
  },
  osField(el) { const T = App.tmp.openShift; if (!T) return; T[el.dataset.k] = el.value; T.edited = true; }
});
OPENSHIFT.keepFocus = (draw, sel) => { const b = $('#overlay .modal-b'), top = b ? b.scrollTop : 0; draw(); const nb = $('#overlay .modal-b'); if (nb) nb.scrollTop = top; const f = $('#overlay ' + sel); if (f) f.focus(); };
