/* 2.38.0 (R-34): Student schedules sends each student's files to share (the server checks them).
 * Message composer (2.4): your own words above and below the schedule table, a change notice or a
 * plain message; a live preview; who gets it (school emails, and personal emails if you tick them);
 * and a log in the Messages tab, so the same text is there for ParentSquare and for email.
 * 2.33.0: Compose.latest hands over a message picked with Tell people › Sent › Reuse (once); the New games purpose.
 * Also the Student schedules review: arrow through every message before you send them.
 * 2.26.0 (R-32): views (Cards / Table, Cards / List): the same text above and below, the app's part shown one way or the other.
 * 2.28.0 (R-07, decision 861): the schedule review for one student (App.tmp.review.only).
 */
'use strict';

const Compose = {
  PURPOSES: { 'Schedule post': 'Share the schedule',  // 2.49.1: the label follows the 2.48.0 name; the stored Purpose stays 'Schedule post'
    'Change notice': 'Change notice', 'Student schedules': 'Student schedules', 'Students': 'Message to students', 'Welcome': 'Welcome email', 'Reminder': 'Availability reminder', 'New games': 'New games message', 'Open shift': 'Open shift email', 'Ask for filmers': 'Ask for filmers email', 'Filmer reminder': 'Filmer reminder (automatic)' },
  rows(purpose) {
    return (App.M.db.Messages || []).filter(r => r.Purpose === purpose).slice().sort((a, b) => String(b['Updated At'] || '').localeCompare(String(a['Updated At'] || '')) || String(b['Message Key']).localeCompare(String(a['Message Key'])));
  },
  /** 2.33.0: Tell people › Sent › Reuse — the message it picked, for the one box that asked for it (once, within 10 minutes).
   * Only the boxes Reuse opens call this (never Email the crew or another box of the same kind). */
  take(purpose) {
    const ru = App.tmp.reuseMsg; App.tmp.reuseMsg = null;
    return ru && ru.row && ru.row.Purpose === purpose && performance.now() - ru.at < 600000 ? ru.row : null;
  },
  /** 2.83.1 (U-1, Fix now #8): the Notes of a Messages row whose emails each student got on their own (load-bearing: never reword). */
  EACH: { 'Change notice': 'Each affected student got their own email', 'Student schedules': 'Each student got their own shifts' },
  /** Your latest text for this purpose and month (written after `since`, if given). Other months stay in Start from.
   * 2.83.1: a change notice's per-student emails aren't the ParentSquare notice's text. */
  latest(purpose, month, since) {
    if (!month) return null;
    return this.rows(purpose).find(r => r.Month === month && (!since || String(r['Updated At'] || '') >= since) && !(purpose === 'Change notice' && r.Notes === this.EACH['Change notice'])) || null;
  },
  /** Take what is in the boxes right now (typing is applied a moment later, and a quick click must not lose it). */
  sync() {
    const c = App.tmp.compose; if (!c) return null;
    [['#cmpIntro', 'intro'], ['#cmpClosing', 'closing'], ['#cmpSubject', 'subject']].forEach(([sel, k]) => { const el = $(sel); if (el) c[k] = el.value; });
    return c;
  },
  paras(t) { return C.msgParas(t); },  // 2.84.0: one rule for the words above and below (Core)

  /** o: { purpose, month, title, body: {html, copyHtml, text} or null, students: [keys], defaults: {subject, intro, closing}, copy: label or '', email: label or '', after(action),
   *   views: {id: body} + viewNames: [[id, label]] + viewKey (App.ui key that remembers the choice, this computer only) } */
  open(o) {
    const prev = o.reuse || this.latest(o.purpose, o.month, o.since), d = o.defaults || {};  // 2.33.0: Tell people › Sent › Reuse names its message
    if (o.views) { const v = o.views[App.ui[o.viewKey]] ? App.ui[o.viewKey] : o.viewNames[0][0]; o = Object.assign({}, o, { view: v, body: o.views[v] }); }
    App.tmp.compose = Object.assign({ subject: (prev && prev.Subject) || d.subject || String(App.M.settings['Program Name'] || 'PiRaiders'), intro: prev ? prev.Intro || '' : d.intro || '', closing: prev ? prev.Closing || '' : d.closing || '',
      school: true, personal: false, counts: null, confirm: false, sending: false, fromKey: prev ? prev['Message Key'] : '' }, o);
    this.render();
    this.loadCounts();
  },
  async loadCounts() {
    const c = App.tmp.compose; if (!c || !c.students || !c.students.length || !c.email) return;
    try { c.counts = await Api.emailCounts({ students: c.students }); } catch (e) { c.counts = { error: e.message }; }
    if (App.tmp.compose === c) this.renderRecipients();
  },
  /** 2.84.0 (R-118 slice 1, decision 2159): the email is the copied message (C.messageHtml) plus one line at the end. */
  emailFoot() { return '<p style="font-family:Arial,Helvetica,sans-serif;color:#575d67;font-size:12px">Sent from the ' + esc(String(App.M.settings['Program Name'] || 'PiRaiders')) + ' scheduler.</p>'; },  // 2.22.0 (decision 619)
  emailHtml(c) { return C.messageHtml(c.intro, c.body ? c.body.html : '', c.closing) + this.emailFoot(); },
  /** What Copy puts on the clipboard (and what the page's own preview shows). */
  copyHtml(c) { return C.messageHtml(c.intro, c.body ? c.body.copyHtml || c.body.html : '', c.closing); },
  text(c) { return C.messageText(c.intro, c.body ? c.body.text : '', c.closing); },
  /** 2.84.0 (DESIGN.md › Previews): exactly what Copy gives; a box that only emails shows the email, its last line included. */
  /** B-22 (decision 2485): a warning when a {word} the app doesn't know is left in a message: it would go out as typed. Nothing is removed. */
  unknownNote(texts, known) {
    const w = C.msgUnknownWords(texts, known); if (!w.length) return '';
    return '<div class="note warn" data-msg-unknown>' + esc(w.join(', ')) + (w.length === 1 ? ' isn’t a word the app knows, so it would go out as typed.' : ' aren’t words the app knows, so they would go out as typed.') + ' Check the spelling.</div>';
  },
  previewHtml(c) {
    if (!String(c.intro || '').trim() && !c.body && !String(c.closing || '').trim()) return '<span class="muted">Nothing to show yet.</span>';
    return this.unknownNote([c.subject, c.intro, c.closing]) + '<div class="scroll-x preview-doc">' + (c.copy ? this.copyHtml(c) : this.emailHtml(c)) + '</div>';
  },
  addresses(c) {
    const n = c.counts; if (!n || n.error) return null;
    return c.school && c.personal ? (n.both !== undefined ? n.both : n.school + n.personal) : (c.school ? n.school : 0) + (c.personal ? n.personal : 0);
  },
  recipientsHtml(c) {
    if (!c.email) return '';
    const n = c.counts;
    const count = (k, label) => n && !n.error ? ' <span class="muted">(' + n[k] + ' of ' + n.students + ')</span>' : '';
    return '<div class="lbl" style="margin:4px 0">Send to</div><div class="row" style="gap:8px 16px">' +
      '<span>' + plural(c.students.length, 'student') + (n && !n.error && n.students < c.students.length ? ' <span class="muted">(' + n.students + ' active)</span>' : '') + '</span>' +
      '<label class="check"><input type="checkbox" data-change="cmpTo" data-k="school"' + (c.school ? ' checked' : '') + '>School emails' + count('school') + '</label>' +
      '<label class="check"><input type="checkbox" data-change="cmpTo" data-k="personal"' + (c.personal ? ' checked' : '') + '>Personal emails' + count('personal') + '</label></div>' +
      '<div class="muted" style="font-size:13px;margin-top:4px">' + (n && n.error ? 'Couldn’t count the addresses: ' + esc(n.error) : !n ? 'Counting addresses…' :
        'One email from your account to you, with every address on Bcc, so students never see each other’s addresses. Personal emails come from the Students tab on the server; this page never sees them.') + '</div>';
  },
  renderRecipients() { const el = $('#cmpTo'); if (el && App.tmp.compose) el.innerHTML = this.recipientsHtml(App.tmp.compose); this.renderFoot(); },
  footHtml(c) {
    const n = this.addresses(c);
    if (c.confirm) return '<span class="grow" style="font-weight:600">Send to ' + plural(n || 0, 'address', 'addresses') + ' now?</span><button class="btn" data-act="cmpBack">Back</button><button class="btn primary" data-act="cmpSend"' + (c.sending || !c.armed ? ' disabled' : '') + '>' + (c.sending ? 'Sending…' : 'Send now') + '</button>';
    return '<button class="btn ghost" data-act="cmpDraft" title="Keep this text in your Sheet (Messages tab) for later">Save text</button>' +
      (c.defaults && (c.defaults.intro || c.defaults.closing) ? '<button class="btn ghost" data-act="cmpReset" title="Restore the text the app wrote for you">Reset to default</button>' : '') + '<span class="grow"></span>' +
      (c.copy ? '<button class="btn' + (c.email ? '' : ' primary') + '" data-act="cmpCopy">' + icon('copy') + esc(c.copy) + '</button>' : '') +
      (c.email ? '<button class="btn primary" data-act="cmpEmail"' + (n === 0 ? ' disabled title="Nobody to send to: tick school or personal emails"' : '') + '>' + icon('mail') + esc(c.email) + (n ? ' (' + n + ')' : '') + '</button>' : '');
  },
  renderFoot() { const el = $('#cmpFoot'); if (el && App.tmp.compose) el.innerHTML = this.footHtml(App.tmp.compose); },
  render() {
    const c = App.tmp.compose; if (!c) return;
    const hist = this.rows(c.purpose).filter(r => (r.Intro || r.Closing) && r.Notes !== this.EACH[c.purpose]);  // 2.83.1: not the per-student emails' notes
    // 2.9.1: "Start from" was unclear. It brings back the words of a message you copied, emailed or saved before (kept in the Sheet's Messages tab).
    const pick = hist.length ? '<label class="field" style="max-width:520px">Reuse an earlier message <span class="hint">Copied, emailed or saved before. Picking one replaces the text below.</span><select class="sel" data-change="cmpFrom">' + opt('', 'Don’t reuse', '') +
      hist.slice(0, 25).map(r => opt(r['Message Key'], C.fmtDate(String(r['Updated At'] || r['Sent At'] || '').slice(0, 10)) + ' · ' + (r.Action === 'Draft' || !r.Action ? 'Saved' : r.Action) + ' · ' + String(r.Intro || r.Closing).replace(/\s+/g, ' ').slice(0, 48), '')).join('') + '</select></label>' : '';
    UI.modal('<div class="modal-h"><div class="modal-t">' + esc(c.title) + '</div><button class="icon-btn" data-act="cmpClose" aria-label="Close">' + icon('x') + '</button></div>' +
      '<div class="modal-b stack" data-compose>' + pick +
      (c.email ? '<label class="field">Subject<input class="inp" id="cmpSubject" data-enter="cmpNoop" data-input="cmpField" data-k="subject" value="' + esc(c.subject) + '" maxlength="200"></label>' : '') +
      '<label class="field"><span id="cmpAboveLbl">Above ' + (c.body ? 'the ' + esc(c.body.label || 'table') : 'your message') + '</span> <span class="hint">Reminders, call times, what to bring</span><textarea class="inp" id="cmpIntro" rows="3" data-input="cmpField" data-k="intro">' + esc(c.intro) + '</textarea></label>' +
      (c.body ? '<label class="field"><span id="cmpBelowLbl">Below the ' + esc(c.body.label || 'table') + '</span> <span class="hint">Optional</span><textarea class="inp" id="cmpClosing" rows="2" data-input="cmpField" data-k="closing">' + esc(c.closing) + '</textarea></label>' : '') +
      '<div><div class="row" style="margin-bottom:4px;gap:8px"><div class="lbl">Preview</div>' + (c.views ? '<div class="seg sm" role="group" aria-label="Show as" data-fid="cmpView">' + c.viewNames.map(([k, l]) => '<button class="' + (c.view === k ? 'on' : '') + '" data-act="cmpView" data-v="' + esc(k) + '">' + esc(l) + '</button>').join('') + '</div>' : '') + '</div><div class="cmp-preview" id="cmpPreview">' + this.previewHtml(c) + '</div></div>' +
      '<div id="cmpTo">' + this.recipientsHtml(c) + '</div>' +
      '<div class="muted" style="font-size:13px">' + (c.copy && c.email ? 'Copy and Email use the same text; the email adds one line at the end (“Sent from the ' + esc(String(App.M.settings['Program Name'] || 'PiRaiders')) + ' scheduler.”). Each one is kept in your Sheet (its Messages tab), so Reuse an earlier message can bring it back.' : 'Kept in your Sheet (its Messages tab), so Reuse an earlier message can bring it back.') + '</div></div>' +
      '<div class="modal-f" id="cmpFoot">' + this.footHtml(c) + '</div>', { wide: true, sticky: true });
  },
  /** Log what you did in the Messages tab. A saved draft replaces your last draft for the same month. */
  log(action, extra) { return this.logAs(App.tmp.compose, action, extra); },
  /** 2.84.0: the same log for a copy made straight from Crews › Tell people (no message box open). c: { purpose, month, subject, intro, closing, email }. */
  logAs(c, action, extra) {
    const M = App.M; if (!c) return;
    const had = Store.pending.size, now = App.now();
    const draft = action === 'Draft' && !(extra && extra.Notes) ? (M.db.Messages || []).find(r => r.Purpose === c.purpose && r.Month === (c.month || '') && r.Action === 'Draft' && !r.Notes) : null;  // 2.83.1: a per-student send (the preview logs it as Draft) never replaces your saved text
    Store.commit((action === 'Draft' ? 'Save text: ' : action + ': ') + this.PURPOSES[c.purpose], tx => tx.put('Messages', Object.assign({
      'Message Key': draft ? draft['Message Key'] : H.newKey('Messages'), 'School Year': M.year, Month: c.month || '', Purpose: c.purpose, Subject: c.email ? c.subject : '',
      Intro: c.intro, Closing: c.closing, Action: action, Recipients: '', 'Sent At': action === 'Draft' ? '' : now, Notes: '', 'Updated At': now }, extra || {})), { noRender: true });
    if (!had && !App.readOnly()) App.save(); else UI.renderMast();
  }
};

Object.assign(Act, {
  cmpClose() { const c = App.tmp.compose; App.tmp.compose = null; UI.closeModal(); if (c && c.redraw) UI.render(); },  // bug-check: the page behind shows the view you picked
  cmpNoop() { /* Enter in the subject line never sends */ },
  cmpField(el) { const c = App.tmp.compose; if (!c) return; c[el.dataset.k] = el.value; const p = $('#cmpPreview'); if (p) p.innerHTML = Compose.previewHtml(c); },
  /** 2.26.0 (R-32): Cards or Table (Cards or List for a change notice); remembered on this computer. */
  cmpView(el) {
    const c = Compose.sync(); if (!c || !c.views || !c.views[el.dataset.v]) return;
    c.view = el.dataset.v; c.body = c.views[c.view]; App.ui[c.viewKey] = c.view; App.persistUI(); c.redraw = true;
    // Bug-check: update the dialog in place, so it keeps its scroll and the focus stays on the button you pressed.
    $$('#overlay [data-act="cmpView"]').forEach(b => b.classList.toggle('on', b.dataset.v === c.view));
    const lab = c.body.label || 'table', a = $('#cmpAboveLbl'), b = $('#cmpBelowLbl'), p = $('#cmpPreview');
    if (a) a.textContent = 'Above the ' + lab; if (b) b.textContent = 'Below the ' + lab; if (p) p.innerHTML = Compose.previewHtml(c);
  },
  cmpTo(el) { const c = App.tmp.compose; if (!c) return; c[el.dataset.k] = el.checked; Compose.renderRecipients(); },
  cmpFrom(el) {
    const c = App.tmp.compose, r = (App.M.db.Messages || []).find(x => x['Message Key'] === el.value); if (!c || !r) return;
    Object.assign(c, { intro: r.Intro || '', closing: r.Closing || '', subject: r.Subject || c.subject, confirm: false });
    Compose.render(); Compose.renderRecipients();
  },
  cmpDraft() { Compose.sync(); Compose.log('Draft'); UI.toast('Text saved. Reuse an earlier message brings it back.'); },
  /** Start over (2.9.1): the app's own text again (subject, words above and below); Undo in the toast puts yours back. */
  cmpReset() {
    const c = Compose.sync(); if (!c || !c.defaults) return;
    const mine = { subject: c.subject, intro: c.intro, closing: c.closing }, d = c.defaults;
    Object.assign(c, { subject: d.subject || c.subject, intro: d.intro || '', closing: d.closing || '', confirm: false });
    Compose.render(); Compose.renderRecipients();
    UI.toast('Reset to the text the app wrote.', '', 7000, { label: 'Restore mine', run: () => { if (App.tmp.compose !== c) return; Object.assign(c, mine); Compose.render(); Compose.renderRecipients(); } });
  },
  cmpCopy() {
    const c = Compose.sync(); if (!c) return;
    const html = '<meta charset="utf-8">' + Compose.copyHtml(c);  // 2.84.0: the same HTML as the preview above it and the page's own preview
    UI.copy(Compose.text(c), html, c.body ? c.body.label ? c.body.label.charAt(0).toUpperCase() + c.body.label.slice(1) : 'Message' : 'Message');
    Compose.log('Copied');
    const a = c.after && c.after('Copied');
    if (a) setTimeout(() => UI.toast('After you post it, record the version so change notices start from there.', '', 9000, a), 400);
  },
  cmpEmail() {
    const c = Compose.sync(); if (!c) return;
    if (Store.pending.size && c.body) { UI.toast('Save first, so the email matches the Sheet.', 'err'); return; }  // a plain message doesn't depend on the schedule
    if (!String(c.intro || '').trim() && !c.body) { UI.toast('Write a message first.', 'err'); return; }
    c.confirm = true; c.armed = false; Compose.renderFoot();
    setTimeout(() => { if (App.tmp.compose === c && c.confirm) { c.armed = true; Compose.renderFoot(); } }, 600);  // a double-click on Email must not also press Send now
  },
  cmpBack() { const c = App.tmp.compose; if (c) { c.confirm = false; Compose.renderFoot(); } },
  async cmpSend() {
    const c = Compose.sync(); if (!c || c.sending) return;
    if (!c.armed) return;
    c.sending = true; Compose.renderFoot();
    try {
      const r = await Api.emailTeam({ subject: c.subject, html: Compose.emailHtml(c), text: Compose.text(c), students: c.students, school: c.school, personal: c.personal });
      Compose.log('Emailed', { Recipients: plural(c.students.length, 'student') + ' · ' + [c.school ? 'school' : '', c.personal ? 'personal' : ''].filter(Boolean).join(' + ') + ' emails' + (r.sent ? ' · ' + r.sent + ' sent' : '') });
      App.tmp.compose = null; UI.closeModal(); if (c.redraw) UI.render();
      UI.toast(r.message, '', 9000, c.after ? c.after('Emailed') : undefined);
    } catch (e) { c.sending = false; c.confirm = false; Compose.renderFoot(); UI.toast('Couldn’t send: ' + e.message, 'err', 9000); }
  },

  /* ---------------- Student schedules: review every message, then send */
  reviewSchedules() {
    const prev = Compose.take('Student schedules') || Compose.latest('Student schedules', App.ui.month);
    App.tmp.review = { kind: 'schedules', i: 0, note: prev ? prev.Intro || '' : '', skip: {}, personal: false, confirm: false, sending: false };
    Act.rvRender();
  },
  /** 2.83.1 (U-1, Fix now #1): Change notice › Email the affected students: each one's own email, in the same review window.
   * Who comes off gets it at the school email only (you in To, them on Bcc); Personal emails reach only the others. */
  reviewNotice(note) {
    App.tmp.review = { kind: 'notice', i: 0, note: typeof note === 'string' ? note : '', skip: {}, personal: false, confirm: false, sending: false };
    Act.rvRender();
  },
  /** B-22 (2484, bug-check): after the change emails, "Email them again…" reaches everyone a change since the post touches (one you left out, say). */
  emailNoticeAll() {
    App.tmp.review = { kind: 'notice', all: true, i: 0, note: '', skip: {}, personal: false, confirm: false, sending: false };
    Act.rvRender();
  },
  rvSync() { const R = App.tmp.review, el = $('#rvNote'); if (R && el) R.note = el.value; return R; },
  rvList() {
    const R = App.tmp.review;
    if (R && R.kind === 'notice') return Views.export.noticeMessages(R.note, R.all);
    return Views.export.studentMessages(R ? R.note : '').filter(m => m.shifts.length && (!R || !R.only || m.st.key === R.only));  // 2.28.0 (849): one student after a cover
  },
  /** Does this message reach an address? (Taken off a shift: the school email only, U-1.) */
  rvReaches(R, m) { return !!(m.st.email || (R.personal && !(R.kind === 'notice' && m.off))); },
  rvRender() {
    const R = App.tmp.review; if (!R) return;
    const nb = R.kind === 'notice', list = Act.rvList(), n = list.length;
    if (!n) { UI.toast(nb ? (Views.export.noticeMails().length && Views.export.noticeText().people.length ? 'Nothing has changed since you emailed the students.' : 'Nothing has changed since the last post.') : R.only ? H.stu(R.only).name + ' has no shifts in ' + C.fmtMonth(App.ui.month) + '.' : 'Nobody has shifts this month.'); App.tmp.review = null; return; }
    R.i = Math.max(0, Math.min(n - 1, R.i));
    const m = list[R.i], skipped = Object.keys(R.skip).filter(k => R.skip[k] && list.some(x => x.st.key === k)).length, go = list.filter(x => !R.skip[x.st.key] && Act.rvReaches(R, x));
    const subj = m.subject;  // 2.22.0 (decision 617): Settings › Crews › Message wording › Student schedules
    const what = nb ? (m.off ? tag('Off a shift', 'warn') : m.on ? tag('On a shift', 'info') : tag('Shift changed', 'outline')) : '<span class="muted">' + plural(m.shifts.length, 'shift') + '</span>';
    const to = nb ? 'You, with ' + (m.st.email ? esc(m.st.email) : '<span class="muted">no school email on file</span>') + ' on Bcc' + (R.personal && !m.off ? ' <span class="muted">+ personal email on file</span>' : '') + (m.off ? ' <span class="muted">(school email only: taken off a shift)</span>' : '')
      : (m.st.email ? esc(m.st.email) : '<span class="muted">No school email on file</span>') + (R.personal ? ' <span class="muted">+ personal email on file</span>' : '');
    UI.modal('<div class="modal-h"><div class="modal-t">' + (nb ? 'Change email ' : 'Review ') + (R.i + 1) + ' of ' + n + '</div><span class="muted" style="font-size:13px">← → to move</span><button class="icon-btn" data-act="rvClose" aria-label="Close">' + icon('x') + '</button></div>' +
      '<div class="modal-b stack" data-review' + (nb ? ' data-review-notice' : '') + '>' +
      '<div class="row"><button class="icon-btn" data-act="rvStep" data-d="-1" aria-label="Previous student"' + (R.i ? '' : ' disabled') + '>' + icon('left') + '</button>' +
        '<div class="grow"><b style="font-size:20px">' + esc(m.st.name) + '</b> ' + what + (R.skip[m.st.key] ? ' ' + tag('Left out', 'warn') : '') + '</div>' +
        '<button class="icon-btn" data-act="rvStep" data-d="1" aria-label="Next student"' + (R.i < n - 1 ? '' : ' disabled') + '>' + icon('right') + '</button></div>' +
      '<dl class="kv" style="font-size:13px"><dt>To</dt><dd>' + to + '</dd><dt>Subject</dt><dd>' + esc(subj) + '</dd></dl>' +
      Compose.unknownNote([m.subject, m.text]) + '<pre class="out" style="max-height:300px">' + esc(m.text) + '</pre>' +
      '<label class="check"><input type="checkbox" data-change="rvSkip" data-student="' + esc(m.st.key) + '"' + (R.skip[m.st.key] ? ' checked' : '') + '>Leave ' + esc(m.st.name) + ' out of this send</label>' +
      '<label class="field">Note added to every message <span class="hint">Optional: reminders, dress code, call times</span><textarea class="inp" id="rvNote" rows="2" data-input="rvNote">' + esc(R.note) + '</textarea></label>' +
      '<label class="check"><input type="checkbox" data-change="rvPersonal"' + (R.personal ? ' checked' : '') + '>Also send to personal emails on file' + (nb ? ' (not for students taken off a shift)' : '') + '</label>' +
      '<div class="rv-dots" aria-hidden="true">' + list.map((x, j) => '<i class="' + (j === R.i ? 'on' : '') + (R.skip[x.st.key] ? ' off' : '') + '"></i>').join('') + '</div></div>' +
      '<div class="modal-f">' + (R.confirm ? '<span class="grow" style="font-weight:600">' + (Store.pending.size ? 'Save your ' + plural(Store.pending.size, 'change') + ', then send ' : 'Send ') + plural(go.length, 'email') + ' now' + (skipped ? ' (' + skipped + ' left out)' : '') + '?</span><button class="btn" data-act="rvConfirm" data-v="0">Back</button><button class="btn primary" data-act="rvSend"' + (R.sending || !R.armed ? ' disabled' : '') + '>' + (R.sending ? 'Sending…' : 'Send now') + '</button>' :
        '<span class="grow muted" style="font-size:13px">' + plural(go.length, 'email') + ' ready' + (skipped ? ', ' + skipped + ' left out' : '') + '. ' + (nb ? 'Each student gets only their own changes, from you, with them on Bcc.' : 'Each student gets only their own shifts.') + '</span><button class="btn" data-act="rvClose">Cancel</button><button class="btn primary" data-act="rvConfirm" data-v="1"' + (go.length ? '' : ' disabled') + '>' + icon('mail') + 'Send ' + plural(go.length, 'email') + '</button>') + '</div>', { wide: true, sticky: true });
  },
  rvStep(el) { const R = Act.rvSync(); if (!R) return; R.i += +el.dataset.d; R.confirm = false; Act.rvRender(); },
  rvSkip(el) { const R = Act.rvSync(); if (!R) return; R.skip[el.dataset.student] = el.checked; Act.rvRender(); },
  rvPersonal(el) { const R = Act.rvSync(); if (!R) return; R.personal = el.checked; Act.rvRender(); },
  rvNote(el) {
    const R = App.tmp.review; if (!R) return; R.note = el.value;
    const pre = $('#overlay pre.out'), m = Act.rvList()[R.i]; if (pre && m) pre.textContent = m.text;
  },
  rvConfirm(el) {
    const R = Act.rvSync(); if (!R) return;
    // 2.84.0 (R-118 slice 1): unsaved changes no longer stop you here (a cover's Next lands here); Send now saves them first.
    R.confirm = el.dataset.v === '1'; R.armed = false; Act.rvRender();
    if (R.confirm) setTimeout(() => { if (App.tmp.review === R && R.confirm) { R.armed = true; Act.rvRender(); } }, 600);  // a double-click on Send must not also press Send now
  },
  rvClose() { App.tmp.review = null; UI.closeModal(); },
  async rvSend() {
    if (App.readOnly()) return;  // 2.9.3: a closed school year never emails
    const R = Act.rvSync(); if (!R || R.sending) return;
    if (!R.armed) return;
    const list = Act.rvList().filter(m => !R.skip[m.st.key] && Act.rvReaches(R, m)), nb = R.kind === 'notice';
    R.sending = true; Act.rvRender();
    try {
      // 2.84.0: the emails match the Sheet: unsaved changes are saved first (the button said so).
      if (Store.pending.size) { await App.save(); if (Store.pending.size) throw new Error('your changes didn’t save, so nothing was sent. Save, then try again'); }
      const r = nb ? await Api.emailNotice({ month: App.ui.month, personal: R.personal, messages: list.map(m => ({ student: m.st.key, subject: m.subject, body: m.text, off: !!m.off })) })
        : await Api.emailSchedules({ month: App.ui.month, year: App.viewYear, personal: R.personal, messages: list.map(m => ({ student: m.st.key, subject: m.subject, body: m.text, share: m.share || [] })) });
      const purpose = nb ? 'Change notice' : 'Student schedules', off = nb ? list.filter(m => m.off).length : 0;
      App.tmp.compose = { purpose, month: App.ui.month, intro: R.note, closing: '', email: true, subject: (list[0] && list[0].subject) || C.fillMsg(C.msgText(App.M.settings, 'schedule').subject, { program: String(App.M.settings['Program Name'] || 'PiRaiders'), month: C.fmtMonth(App.ui.month), name: '' }) };
      // 2.83.1 (Fix now #8, CS-6): Notes says what each student got, so Messages never shows "(no text)".
      Compose.log(Api.demo ? 'Draft' : 'Emailed', { Notes: Compose.EACH[purpose], Recipients: plural(list.length, 'student') + (off ? ' (' + off + ' off a shift: school email only)' : '') + (R.personal ? ' · school + personal emails' : ' · school emails') + ' · ' + (r.sent || 0) + ' sent' });
      App.tmp.compose = null; App.tmp.review = null; UI.closeModal();
      // 2.84.0 (DESIGN.md › Job chains): after the students hear about a change, Next is the ParentSquare change notice.
      const nextNotice = nb && Views.export.noticeText().lines.length ? { label: 'Next: the ParentSquare change notice', run: () => UI.goTo({ tab: 'tell', ui: { tellStep: 'changes' }, to: '[data-tell-step="changes"] [data-act="tellCopyNotice"]' }) } : null;
      App.ui.tellStep = ''; if (App.ui.tab === 'tell') UI.render();
      UI.toast(r.message || ('Sent ' + r.sent + ' emails.'), '', nextNotice ? 12000 : 8000, nextNotice || undefined);
    } catch (e) { R.sending = false; R.confirm = false; Act.rvRender(); UI.toast('Couldn’t send: ' + e.message, 'err', 9000); }
  }
});

// ← and → step through the review (the main shortcuts stay off while a dialog is open).
document.addEventListener('keydown', e => {
  if (!App.tmp.review || !$('#overlay [data-review]') || e.ctrlKey || e.metaKey || e.altKey) return;
  const t = (e.target.tagName || '').toLowerCase(); if (t === 'textarea' || (t === 'input' && !/^(checkbox|radio)$/i.test(e.target.type || ''))) return;
  if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') { e.preventDefault(); Act.rvStep({ dataset: { d: e.key === 'ArrowLeft' ? -1 : 1 } }); }
});
