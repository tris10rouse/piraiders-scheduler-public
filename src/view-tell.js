/* Crews › Tell people (2.84.0, R-118 slice 1: decisions 2188 (U-23), 2195 (U-30), 2212–; built to docs/DESIGN.md).
 * One page in three steps for the month on screen: 1 Post the schedule (ParentSquare), 2 Email students their shifts, 3 Changes
 * since posting; Sent (every message you copied, emailed or saved) below. It was Crews › Export's Share the schedule, Change notice,
 * Student schedules and Messages (Files has the rest).
 * - The next step's button is the page's one blue button (Views.tell.now). The step cards are also the preview's tabs.
 * - Each preview is exactly what Copy or Send gives: the post and the change notice are C.messageHtml (the HTML Copy puts on the
 *   clipboard), a student's email is its plain text. Edit the words… opens the message box with the same text.
 * - The rules stay where they were (Views.export: postChanged, noticeText, noticeCards, studentMessages, latest), so Home, the message
 *   box and the review window use the same ones. */
'use strict';

Views.tell = {
  STEPS: [['post', 'Post the schedule'], ['email', 'Email students their shifts'], ['changes', 'Changes since posting']],
  /** Where the month stands. */
  state() {
    const M = App.M, month = App.ui.month, X = Views.export, pub = X.latest('Published'), chg = X.postChanged();
    const msgs = X.studentMessages(), withShifts = msgs.filter(m => m.shifts.length);
    const sent = (purpose, since) => Compose.rows(purpose).find(r => r.Month === month && r.Notes === Compose.EACH[purpose] && (r.Action === 'Emailed' || (Api.demo && r.Action === 'Draft')) && (!since || String(r['Sent At'] || r['Updated At'] || '') >= since));
    const emailed = sent('Student schedules'), notice = pub ? X.noticeText() : null, ver = pub ? pub.Version : 0;
    const noticeMailed = pub ? X.noticeMails()[0] || null : null;
    // B-22 (decision 2484): once the students have their change emails, only the changes made after that are offered as new emails
    const toTell = !pub ? [] : noticeMailed ? X.noticeToTell().people : notice.people;
    const copied = App.tmp.tellCopied || {};
    return { M, month, pub, ver, chg, msgs, withShifts, emailed, notice, noticeMailed, people: notice ? notice.people : [], toTell,
      copiedPost: copied.post === month + '|' + ver, copiedNotice: copied.notice === month + '|' + ver };
  },
  /** The step that's next: post (nothing posted), changes (changed since the post: tell the students it touches, then ParentSquare), email (students not emailed this month), done. */
  now(s) { return !s.pub ? 'post' : s.chg.n ? 'changes' : s.withShifts.length && !s.emailed ? 'email' : 'done'; },
  /** Which preview shows: the step you picked, or the one that's next. */
  pick(s) { const p = App.ui.tellStep; return this.STEPS.some(x => x[0] === p) ? p : this.now(s) === 'done' ? 'post' : this.now(s); },
  /** The page's one blue button: [step, act]. */
  main(s) {
    const n = this.now(s);
    if (App.readOnly()) return n === 'email' ? 'reviewSchedules' : n === 'changes' ? 'tellCopyNotice' : 'tellCopyPost';  // bug-check: a closed year never offers a record it can't make
    if (n === 'done') return '';  // 2.95.0 (fresh-eyes check, CR4; 2396): posted, emailed and nothing changed: no step is next, so nothing is filled
    if (n === 'post') return s.copiedPost ? 'recordPub' : 'tellCopyPost';
    if (n === 'email') return 'reviewSchedules';
    return s.toTell.length ? 'emailNotice' : s.copiedNotice ? 'recordPub' : 'tellCopyNotice';
  },
  /** The words above and below, as the message box would start with them (your latest text for this month, or the app's). */
  words(purpose, since) {
    const M = App.M, prev = Compose.latest(purpose, App.ui.month, since), prog = String(M.settings['Program Name'] || 'PiRaiders'), month = C.fmtMonth(App.ui.month);
    let d;
    if (purpose === 'Schedule post') { const pub = Views.export.latest('Published'), T = C.msgText(M.settings, 'post'), v = { program: prog, month, update: pub && Views.export.postChanged().n ? ' (updated; changes are marked)' : '' }; d = { subject: C.fillMsg(T.subject, v), intro: C.fillMsg(T.above, v).trim(), closing: C.fillMsg(T.below, v).trim() }; }
    else { const n = Views.export.noticeText(); d = { subject: n.subject, intro: n.intro, closing: n.closing }; }
    return prev ? { subject: prev.Subject || d.subject, intro: prev.Intro || '', closing: prev.Closing || '' } : d;
  },
  /** The post's body as the message box gets it: { html, copyHtml, text, label }. */
  postBody() {
    const X = Views.export, changed = X.postChanged().changed;
    if (X.postView() === 'table') { const g = X.grid(changed), t = X.tableHtml(g); return { html: t, copyHtml: t, text: g.text, label: 'table' }; }
    const cv = X.postCardSet(changed); return { html: cv.html, copyHtml: cv.html, text: cv.text, label: 'cards' };
  },
  noticeBody() {
    const X = Views.export, n = X.noticeText();
    if (App.ui.noticeView === 'list') return { html: '<p style="margin:0 0 12px">' + n.lines.map(esc).join('<br>') + '</p>', text: n.lines.join('\n'), label: 'list of changes' };
    const nc = X.noticeCards(n); return { html: nc.html, copyHtml: nc.html, text: nc.text, label: 'changed shifts' };
  },
  /** The exact message Copy gives: { html (with the charset line for the clipboard), page (for the preview), text, words }. */
  message(kind) {
    const purpose = kind === 'notice' ? 'Change notice' : 'Schedule post', since = kind === 'notice' ? String((Views.export.latest('Published') || {})['Recorded At'] || '') : '';
    const w = this.words(purpose, since), b = kind === 'notice' ? this.noticeBody() : this.postBody();
    const page = C.messageHtml(w.intro, b.copyHtml || b.html, w.closing);
    return { page, html: '<meta charset="utf-8">' + page, text: C.messageText(w.intro, b.text, w.closing), words: w, purpose };
  },

  render() {
    const s = this.state(), now = this.now(s), pick = this.pick(s), main = this.main(s), ro = App.readOnly();
    const btn = (act, label, attrs, ico) => '<button class="btn' + (act === main ? ' primary' : '') + '" data-act="' + esc(act) + '"' + (attrs || '') + '>' + (ico ? icon(ico) : '') + esc(label) + '</button>';
    const more = (step, label) => '<button class="btn icon-only" data-act="tellMore" data-v="' + esc(step) + '" aria-label="More for ' + esc(label) + '" title="More">…</button>';
    const empty = !H.monthShifts().some(x => !x.cancelled), nextVer = s.ver + 1;  // bug-check: a month with no shifts has nothing to record
    const recWhy = ro ? 'This school year is closed' : empty ? 'No shifts in ' + C.fmtMonth(s.month) + ' to post' : '';
    const rec = btn('recordPub', 'I posted it', ' data-kind="Published" title="' + esc(recWhy || 'Record ' + C.fmtMonth(s.month) + ' v' + nextVer + ' as posted') + '"' + (recWhy ? ' disabled' : ''));
    // 1 Post the schedule
    const st1 = !s.pub ? tag('Not posted yet', 'warn') : tag('Posted v' + s.ver + ' · ' + C.fmtDate(s.pub['Recorded At']), 'outline') + (s.chg.n ? tag(plural(s.chg.n, 'change') + ' since', 'warn') : tag('Matches the post', 'ok'));
    const b1 = btn('tellCopyPost', 'Copy for ParentSquare', '', 'copy') + (s.copiedNotice ? '' : rec.replace(' data-kind=', ' data-step="post" data-kind=')) + more('post', 'Post the schedule');  // 2.95.3 (R-119 #5, 2452): asks first while changes wait
    // 2 Email students their shifts
    const nStu = s.withShifts.length, when = r => C.fmtDate(String(r['Sent At'] || r['Updated At'] || '').slice(0, 10));
    const st2 = s.emailed ? '<span data-sched-sent>' + tag((s.emailed.Action === 'Emailed' ? 'Emailed ' : 'Preview: sent ') + when(s.emailed) + ' · ' + String(s.emailed.Recipients || '').split(' · ')[0], 'ok') + '</span>' : nStu ? tag('Not emailed yet', s.pub ? 'warn' : 'outline') : tag('Nobody has shifts', 'outline');
    const b2 = btn('reviewSchedules', 'Email ' + plural(nStu, 'student') + '…', nStu ? '' : ' disabled title="Nobody has shifts in ' + esc(C.fmtMonth(s.month)) + '"', 'mail') + more('email', 'Email students their shifts');
    // 3 Changes since posting
    const np = s.people.length, nt = s.toTell.length;
    const st3 = !s.pub ? tag('After you post', 'outline') : s.chg.n ? tag(plural(s.chg.n, 'change'), 'warn') + (np ? tag(plural(np, 'student'), 'outline') : '') + (s.noticeMailed ? '<span data-notice-mailed>' + tag('Students emailed ' + when(s.noticeMailed), 'ok') + '</span>' + (nt ? tag(plural(nt, 'student') + ' changed since', 'warn') : '') : '') : tag('None since v' + s.ver, 'ok');
    const b3 = !s.pub || !s.chg.n ? '<span class="muted ds-2" data-tell-why>' + (!s.pub ? 'Post first: changes after that show up here.' : 'Nothing changed since you posted.') + '</span>' :
      (!nt && np && s.noticeMailed ? btn('emailNoticeAll', 'Email them again…', ' title="Everyone a change since the post touches (one you left out, say)"', 'mail') : '') +  // B-22 bug-check
      (nt ? btn('emailNotice', 'Tell the ' + plural(nt, 'student') + (s.noticeMailed ? ' about what’s new' : '') + '…', ' title="' + (s.noticeMailed ? 'Only what changed after you emailed the students' : 'Each one gets their own short email') + '"', 'mail') : '') + btn('tellCopyNotice', 'Copy the change notice', '', 'copy') + (s.copiedNotice ? rec : '') + more('changes', 'Changes since posting');
    const card = (k, label, n, stx, bx) => '<div class="tell-step' + (pick === k ? ' on' : '') + (now === k ? ' now' : '') + '" data-tell-step="' + esc(k) + '">' +
      '<button class="tell-step-h" data-act="tellStep" data-v="' + esc(k) + '" aria-pressed="' + (pick === k) + '" aria-label="' + esc(label) + ': show its preview"><span class="tell-n" aria-hidden="true">' + n + '</span><span class="tell-step-t">' + esc(label) + '</span>' + (now === k ? '<span class="tell-next">Next</span>' : '') + '</button>' +
      '<div class="row tell-st">' + stx + '</div><div class="row tell-btns">' + bx + '</div></div>';
    return '<div class="ds tell" data-tell>' +
      '<div class="ds-head"><h1 class="ds-title">Tell people</h1>' + UI.monthCtl() + '</div>' +
      '<div class="tell-steps">' + card('post', 'Post the schedule', 1, st1, b1) + card('email', 'Email students their shifts', 2, st2, b2) + card('changes', 'Changes since posting', 3, st3, b3) + '</div>' +
      '<section class="tell-prev" data-tell-prev="' + esc(pick) + '">' + this['prev_' + pick](s) + '</section>' +
      this.sent() + '</div>';
  },
  /** A Needs you note above the post: open roles, conflicts, unsaved changes. */
  heads(s) {
    const M = App.M, month = s.month, shifts = H.monthShifts().filter(x => !x.cancelled);
    const open = shifts.filter(x => C.notOver(M, x)).reduce((t, x) => t + C.coverage(M, x).open, 0);
    const conf = C.conflicts(M, { month, upcomingOnly: true }).filter(c => c.level === 'error' && !c.reviewed).length;
    const parts = [open ? plural(open, 'open role') : '', conf ? plural(conf, 'unresolved conflict') : '', Store.pending.size ? plural(Store.pending.size, 'unsaved change') : ''].filter(Boolean);
    if (!parts.length) return '';
    return '<div class="note warn row" data-tell-heads><span class="grow">' + parts.join(' · ') + '. You can still post.</span>' +
      (open ? '<button class="btn sm" data-act="go" data-tab="schedule" data-ui-sched-view="month">Open Schedule</button>' : '') +
      (conf ? '<button class="btn sm" data-act="go" data-tab="availability" data-ui-avail-view="decide">Decide conflicts</button>' : '') +
      (Store.pending.size ? '<button class="btn sm" data-act="save">Save</button>' : '') + '</div>';
  },
  prev_post(s) {
    const m = this.message('post'), X = Views.export, cards = X.postView() !== 'table';
    const empty = !H.monthShifts().some(x => !x.cancelled);
    return '<div class="row tell-prev-h"><h2 class="ds-h2">What you copy for ParentSquare</h2><span class="muted ds-2">' + (cards ? 'One card per shift' : 'The month as a table') + (s.chg.n && s.pub ? '. Yellow marks what changed since v' + s.ver : '') + '.</span></div>' +
      this.heads(s) + Compose.unknownNote([m.words.subject, m.words.intro, m.words.closing]) +
      (empty ? '<div class="empty">No shifts in ' + esc(C.fmtMonth(s.month)) + ' yet.</div>' : '<div class="tell-doc preview-doc" data-preview="post" tabindex="0" aria-label="Preview of the post">' + m.page + '</div>') +
      '<div class="row"><button class="btn sm" data-act="copyPost">Edit the words…</button><span class="muted ds-2">For everyone you post to in ParentSquare. Your words are kept in Sent.</span></div>';
  },
  prev_email(s) {
    const list = s.msgs, sel = App.ui.msgStu && list.find(m => m.st.key === App.ui.msgStu) || s.withShifts[0] || list[0];
    if (!sel) return '<h2 class="ds-h2">Each student’s email</h2><div class="empty">No active students.</div>';
    return '<div class="row tell-prev-h"><h2 class="ds-h2">Each student’s email</h2><span class="muted ds-2">Only their own shifts. You read each one again before it goes.</span></div>' +
      '<label class="field tell-who">Student<select class="sel" data-change="msgStu" data-fid="msgStu">' + list.map(m => opt(m.st.key, m.st.name + ' — ' + plural(m.shifts.length, 'shift'), sel.st.key)).join('') + '</select></label>' +
      Compose.unknownNote([sel.subject, sel.text]) + '<div class="tell-doc tell-mail preview-doc" data-preview="email"><div class="tell-mail-h">Subject: ' + esc(sel.subject) + '</div><div class="tell-mail-b">' + esc(sel.text) + '</div></div>' +
      '<p class="muted ds-2">' + plural(s.withShifts.length, 'student') + ' with shifts get one email each, from your account, to their school email on file (personal emails only if you tick them in the window).</p>';
  },
  prev_changes(s) {
    const X = Views.export;
    if (!s.pub) return '<h2 class="ds-h2">Changes since posting</h2><div class="note">Post ' + esc(C.fmtMonth(s.month)) + ' first (step 1). Changes after that show up here.</div>';
    if (!s.chg.n) return '<h2 class="ds-h2">Changes since posting</h2><div class="note ok">Nothing changed since v' + s.ver + '.</div>';
    const m = this.message('notice');
    return '<div class="row tell-prev-h"><h2 class="ds-h2">The change notice</h2><span class="muted ds-2">For ParentSquare: everyone sees the same ' + (App.ui.noticeView === 'list' ? 'list' : 'cards') + '.</span></div>' +
      X.noticeWho(s.notice) + Compose.unknownNote([m.words.subject, m.words.intro, m.words.closing]) +
      '<div class="tell-doc preview-doc" data-preview="changes" tabindex="0" aria-label="Preview of the change notice">' + m.page + '</div>' +
      '<div class="row"><button class="btn sm" data-act="copyNotice">Edit the words…</button><span class="muted ds-2">' + (s.noticeMailed && s.people.length && !s.toTell.length ? 'You emailed the students ' + esc(C.fmtDate(String(s.noticeMailed['Sent At'] || s.noticeMailed['Updated At'] || '').slice(0, 10))) + '. A change after that gets its own email here.' : s.toTell.length ? 'Tell the ' + plural(s.toTell.length, 'student') + '… sends each one their own short email instead: who comes off is told which shift and who covers it (school email only).' : 'No student’s shift changed, so there is nobody to email.') + '</span></div>';
  },
  /** Sent (was Tell people › Sent): every message you copied, emailed or saved, newest first, with Copy and Reuse. */
  sent() {
    const X = Views.export, all = (Store.rows('Messages') || []).filter(r => String(r['School Year'] || App.viewYear) === App.viewYear), rows = X.msgRows(), shown = rows.slice(0, 500);
    const purposes = Object.keys(Compose.PURPOSES).filter(p => all.some(r => r.Purpose === p));
    const when = r => { const t = String(r['Sent At'] || r['Updated At'] || ''); return t ? C.fmtDate(t.slice(0, 10)) + (t.length > 11 ? ' ' + C.fmtTime(t.slice(11, 16)) : '') : ''; };
    const act = { Copied: tag('Copied', 'outline'), Emailed: tag('Emailed', 'ok'), Draft: tag('Saved', 'outline') };
    const item = (r, i) => {
      const each = r.Notes && Compose.EACH[r.Purpose] === r.Notes, text = String(r.Intro || '').trim() ? String(r.Intro).trim() + (each ? '\n(' + r.Notes + '.)' : '') : each ? r.Notes + ' (no note added).' : '', sub = String(r.Subject || '').trim();
      return '<div class="msg-row' + (i >= 60 && !App.tmp.msgMore ? ' find-later' : '') + '" data-find-row="1" data-msg="' + esc(r['Message Key']) + '"><div class="row"><span class="muted tnum ds-2 msg-when">' + esc(when(r)) + '</span>' + (act[r.Action] || '') + tag(Compose.PURPOSES[r.Purpose] || r.Purpose || 'Message', 'outline') +
        (r.Month ? '<span class="muted ds-2">' + esc(C.fmtMonth(r.Month)) + '</span>' : '') + '<span class="grow"></span>' +
        '<button class="btn sm" data-act="msgCopy" data-key="' + esc(r['Message Key']) + '">' + icon('copy', 'ico-sm') + 'Copy</button>' + (X.MSG_REUSE[r.Purpose] && !App.readOnly() ? '<button class="btn sm" data-act="msgReuse" data-key="' + esc(r['Message Key']) + '" title="Open ' + esc(X.MSG_REUSE[r.Purpose]) + ' with this text">Reuse</button>' : '') + '</div>' +
        '<details class="msg-body"' + (App.tmp.msgOpen === r['Message Key'] ? ' open' : '') + '><summary>' + (sub ? '<b>' + esc(sub) + '</b> · ' : '') + '<span class="muted">' + esc(text.replace(/\s+/g, ' ').slice(0, 140) || '(no text)') + (text.length > 140 ? '…' : '') + '</span>' + (r.Recipients ? ' <span class="muted">· ' + esc(r.Recipients) + '</span>' : '') + '</summary>' +
        '<div class="msg-text">' + esc(text).replace(/\n/g, '<br>') + (String(r.Closing || '').trim() ? '<div class="muted">Below: ' + esc(String(r.Closing).trim()).replace(/\n/g, '<br>') + '</div>' : '') + '</div></details></div>';
    };
    return '<section class="tell-sent" data-sent><div class="row"><h2 class="ds-h2">Sent</h2><span class="muted ds-2">' + plural(all.length, 'message') + ' this school year</span><span class="grow"></span>' +
      '<select class="sel sm" style="width:auto" data-change="msgPurpose" data-fid="msgPurpose" aria-label="Which messages">' + opt('', 'All messages', App.tmp.msgPurpose || '') + purposes.map(p => opt(p, Compose.PURPOSES[p], App.tmp.msgPurpose || '')).join('') + '</select>' +
      FIND.box('messages', 'a message') + '</div>' +
      '<p class="muted ds-2">Everything you copied, emailed or saved from a message box (the Sheet’s Messages tab). <b>Copy</b> takes the subject and text; <b>Reuse</b> opens the same message box with this text. Cards and tables aren’t kept: they’re made fresh each time.</p>' +
      '<div class="msg-list" id="msgList" data-find-scope="messages">' + (shown.length ? shown.map(item).join('') : '<div class="empty">' + (all.length ? 'No message matches.' : 'Nothing yet. A message lands here the first time you copy, email or save one.') + '</div>') +
      (rows.length > 60 && !App.tmp.msgMore ? '<button class="btn sm" data-act="msgMore">Show all ' + rows.length + '</button>' : '') + '</div></section>';
  }
};

Object.assign(Act, {
  /** A step card: show its preview (until the next step moves on, or you open the tab again). */
  tellStep(el) { App.ui.tellStep = el.dataset.v; App.persistUI(); UI.render(); },
  /** The … on a step: what's used less (Show as, the team email, versions; copy one student's message or all). */
  tellMore(el) {
    const v = el.dataset.v, X = Views.export, M = App.M, month = App.ui.month;
    const b = (act, label, attrs) => '<button data-act="' + esc(act) + '"' + (attrs || '') + '>' + esc(label) + '</button>';
    let html = '';
    if (v === 'post') {
      const hist = (M.db.Publications || []).filter(p => p.Month === month).sort((a, c) => String(c['Recorded At'] || '').localeCompare(String(a['Recorded At'] || '')));
      html = b('exportShowAs', X.postView() === 'table' ? 'Show as cards' : 'Show as a table', ' data-k="postView" data-v="' + (X.postView() === 'table' ? 'cards' : 'table') + '"') +
        b('emailPost', 'Email it to the team…') +  // B-22 (decision 2483): Save as test baseline is gone (nothing read the version it recorded)
        (hist.length ? '<div class="pop-t">Versions</div>' + hist.map(p => '<div class="pop-t tnum">' + esc(p.Kind + ' v' + p.Version + ' · ' + C.fmtDate(p['Recorded At'], { year: true }) + ' ' + C.fmtTime(p['Recorded At'])) + '</div>').join('') : '');
    } else if (v === 'email') {
      const list = X.studentMessages(), sel = App.ui.msgStu && list.find(m => m.st.key === App.ui.msgStu) || list.filter(m => m.shifts.length)[0] || list[0];
      html = (sel ? b('copyMsg', 'Copy ' + sel.st.name + '’s email', ' data-student="' + esc(sel.st.key) + '"') : '') + b('copyAllMsgs', 'Copy all ' + list.filter(m => m.shifts.length).length);
    } else {
      html = b('exportShowAs', App.ui.noticeView === 'list' ? 'Show as cards' : 'Show as a list', ' data-k="noticeView" data-v="' + (App.ui.noticeView === 'list' ? 'cards' : 'list') + '"') + b('copyNotice', 'Edit the words…');
    }
    UI.pop(el, html);
  },
  /** 1 Post: copy the message straight away (no window): exactly what the preview shows. */
  async tellCopyPost() {
    if (!H.monthShifts().some(x => !x.cancelled)) { UI.toast('No shifts in ' + C.fmtMonth(App.ui.month) + ' to post.'); return; }
    const T = Views.tell, m = T.message('post'), pub = Views.export.latest('Published'), ver = (pub ? pub.Version : 0) + 1, month = App.ui.month;
    UI.closePop();
    if (App.readOnly()) { UI.copy(m.text, m.html, 'Post'); return; }  // bug-check: a closed year copies, logs nothing and asks for no record
    const ok = await UI.copy(m.text, m.html, 'Post', { msg: 'Copied. Paste it in ParentSquare, then record it.', action: { label: 'I posted it: record v' + ver, run: () => Act.recordPub({ dataset: { kind: 'Published' } }) } });
    if (!ok) return;
    App.tmp.tellCopied = Object.assign({}, App.tmp.tellCopied, { post: month + '|' + (ver - 1) });
    Compose.logAs({ purpose: 'Schedule post', month, subject: m.words.subject, intro: m.words.intro, closing: m.words.closing, email: false }, 'Copied');
    UI.render();
  },
  /** 3 Changes: copy the change notice for ParentSquare. */
  async tellCopyNotice() {
    const T = Views.tell, n = Views.export.noticeText(); if (!n.lines.length) return;
    const m = T.message('notice'), pub = Views.export.latest('Published'), ver = pub ? pub.Version : 0, month = App.ui.month;
    UI.closePop();
    if (App.readOnly()) { UI.copy(m.text, m.html, 'Change notice'); return; }
    const ok = await UI.copy(m.text, m.html, 'Change notice', { msg: 'Copied. Paste it in ParentSquare, then record it so the next notice starts from here.', action: { label: 'I posted it: record v' + (ver + 1), run: () => Act.recordPub({ dataset: { kind: 'Published' } }) } });
    if (!ok) return;
    App.tmp.tellCopied = Object.assign({}, App.tmp.tellCopied, { notice: month + '|' + ver });
    Compose.logAs({ purpose: 'Change notice', month, subject: m.words.subject, intro: m.words.intro, closing: m.words.closing, email: false }, 'Copied');
    UI.render();
  }
});
