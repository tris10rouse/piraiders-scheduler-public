/* R-175 part 1 (row 24o; the proposal's decisions 3280–3291): ☰ › Report a bug… and the key B. BUGLOG keeps the page's last 20 errors in
 * memory only (never the browser's storage: 3284); BUG is the window. What he types and what the page saw go to the server (apiBugReport),
 * which cleans it (Core.bugReportText: emails, phones, long numbers, students' names) and saves a text file in PiRaiders › Bug reports.
 * The page never sends students' names to clean, and never keeps a report anywhere. When saving fails, Copy the report (3288). */
const BUGLOG = {
  list: [],
  push(kind, msg, fn) {
    try { this.list = C.bugLogPush(this.list, { at: typeof App !== 'undefined' && App.now ? App.now() : '', kind, msg: String(msg || '').slice(0, 500), fn: fn || '' }); } catch (e) { /* the log never breaks the page */ }
  },
  /** Page errors and promises nobody caught; every failed server call (Api's methods, both in Apps Script and in the preview). */
  init() {
    window.addEventListener('error', e => { if (e && e.message) this.push('page', e.message + (e.filename ? ' at ' + String(e.filename).split('/').pop() + ':' + (e.lineno || 0) : ''), ''); });
    window.addEventListener('unhandledrejection', e => { const r = e && e.reason; this.push('page', r && r.message ? r.message : String(r || 'A promise failed')); });
    const wrap = (obj, name, label) => { const f = obj[name]; if (typeof f !== 'function' || f._bug) return;
      const w = function () { const p = f.apply(this, arguments); if (p && typeof p.then === 'function') p.then(null, err => BUGLOG.push('server', err && err.message ? err.message : String(err), label || name)); return p; };
      w._bug = true; obj[name] = w; };
    if (Api.demo) Object.keys(Api).forEach(k => { if (k !== 'bugReport' && k !== 'bugReports' && k !== 'updater') wrap(Api, k); });
    else { const f = Api.call; if (typeof f === 'function' && !f._bug) { Api.call = function (fn) { const p = f.apply(this, arguments); p.then(null, err => { if (fn !== 'apiBugReport' && fn !== 'apiBugReports') BUGLOG.push('server', err && err.message ? err.message : String(err), fn); }); return p; }; Api.call._bug = true; } }
  }
};
BUGLOG.init();

const BUG = {
  /** Where he is, as he sees it: "Crews › Schedule", "Settings › Crews", "Today". */
  screen() {
    try {
      const t = App.ui.tab, f = UI.face(t), ws = SIDE.name(f);
      const lists = { set: SET_TABS, ppl: PEOPLE_TABS, evt: EVT_TABS, lib: LIB_TABS, hype: HYPE_TABS, spon: SPON_TABS, extra: EXTRA_TABS }[f] || UI.allTabs();
      const hit = lists.concat(UI.allTabs()).find(x => x[0] === t), tl = hit ? hit[1] : '';
      return !tl || tl === ws ? ws : ws + ' › ' + tl;
    } catch (e) { return ''; }
  },
  facts() {
    const M = App.M;
    return { screen: this.screen(), tab: App.ui.tab || '', version: (App.boot && App.boot.version) || C.VERSION, year: M ? M.year : '', when: App.now(), browser: C.bugBrowser(navigator.userAgent), errors: BUGLOG.list.slice(-C.BUG_ERRORS) };
  },
  open() {
    if (SIDE.open) SIDE.hide(true, false);
    const b = App.tmp.bug = { what: '', expected: '', urgent: false, copy: '', busy: false, facts: this.facts(), mine: null };
    this.draw('[data-bug-what]');
    this.loadMine(b);
  },
  /** R-175 part 2 (3290): Your reports, read once when the window opens; only the list's box is redrawn, so typing and the caret are kept. */
  loadMine(b) {
    const done = r => { if (App.tmp.bug !== b) return; b.mine = r; const el = $('#overlay [data-bug-mine]'); if (el) el.outerHTML = this.mineHtml(b); };
    try { Promise.resolve(Api.bugReports()).then(r => done(r || { ok: false }), e => done({ ok: false, error: e && e.message ? e.message : String(e) })); }
    catch (e) { done({ ok: false, error: e && e.message ? e.message : String(e) }); }
  },
  SHOW: 5,  // Your reports shows the newest 5; Show all opens the rest (at most 20), so the window stays short
  mineAll() { const b = App.tmp.bug; if (!b) return; b.mineAll = true; const el = $('#overlay [data-bug-mine]'); if (el) el.outerHTML = this.mineHtml(b); const r = $$('#overlay .bug-mine-row')[this.SHOW]; if (r) r.setAttribute('tabindex', '-1'), r.focus(); },
  mineHtml(b) {
    const m = b.mine, TAG = { sent: '', norepeat: '', queued: ' warn', fixed: ' ok' };
    const when = w => w ? C.fmtDate(w.slice(0, 10)) + ', ' + C.fmtTime(w.slice(11, 16)) : '';
    const open = m && /^https:\/\//.test(m.url || '') ? '<a class="btn xs" href="' + esc(m.url) + '" target="_blank" rel="noopener" data-fid="bug-folder">' + icon('drive', 'ico-sm') + 'Open the folder</a>' : '';
    let body;
    if (!m) body = BUSY.line('Loading your reports…', '', 'p', 'bug-mine-note');
    else if (!m.ok) body = '<p class="muted bug-mine-note">Couldn’t load your reports' + (m.error ? ': ' + esc(m.error) : '') + '.</p>';
    else if (m.why === 'nofolder') body = '<p class="muted bug-mine-note">Your reports show here once your PiRaiders folder is made.</p>';
    else if (!(m.reports || []).length) body = '<p class="muted bug-mine-note">No reports yet. What the fixes lane does with each one shows here.</p>';
    else body = '<ul class="bug-mine-list">' + m.reports.slice(0, b.mineAll ? m.reports.length : BUG.SHOW).map(r => '<li class="bug-mine-row"><span class="tag' + (TAG[r.status.kind] || '') + '" title="' + esc(r.status.label) + '">' +
      esc(r.status.kind === 'queued' ? 'Queued' : r.status.kind === 'norepeat' ? 'Couldn’t repeat' : r.status.label) + '</span>' +
      '<span class="bug-mine-what">' + esc(r.what || '(no words)') + '<span class="muted bug-mine-when">' + esc(when(r.when)) + (r.screen ? ' · ' + esc(r.screen) : '') + (r.urgent ? ' · urgent' : '') +
      (r.status.kind === 'queued' || r.status.kind === 'norepeat' ? ' · ' + esc(r.status.label) : '') + '</span></span></li>').join('') + '</ul>' +
      (!b.mineAll && m.reports.length > BUG.SHOW ? '<button class="btn xs bug-mine-more" data-act="bugMineAll" data-fid="bug-more">Show all ' + m.reports.length + '</button>' : '');
    return '<div class="field bug-mine" data-bug-mine><div class="row bug-mine-h"><span>Your reports</span><span class="grow"></span>' + open + '</div>' + body + '</div>';
  },
  close() { delete App.tmp.bug; UI.closeModal(); },
  draw(focus) {
    const b = App.tmp.bug; if (!b) return;
    const f = b.facts, n = BUGLOG.list.length, last = BUGLOG.list[n - 1];
    const when = (() => { const d = String(f.when || ''); return d ? C.fmtDate(d.slice(0, 10)) + ', ' + C.fmtTime(d.slice(11, 16)) : ''; })();
    const facts = [['Screen', f.screen || '—'], ['Version', f.version + (f.year ? ' · school year ' + f.year : '')], ['When', when], ['Browser', f.browser || '—'],
      ['Recent errors', n ? Math.min(n, C.BUG_ERRORS) + ' · “' + String(last.msg).slice(0, 80) + (String(last.msg).length > 80 ? '…' : '') + '”' : 'none']];
    UI.modal('<div class="modal-h"><div class="modal-t">Report a bug</div><button class="icon-btn" data-act="bugCancel" aria-label="Close">' + icon('x') + '</button></div>' +
      '<div class="modal-b stack bug-win" data-bug-win>' +
      '<label class="field">What happened?<textarea class="inp" rows="4" maxlength="4000" data-bug-what data-fid="bug-what" placeholder="Tell me what went wrong.">' + esc(b.what) + '</textarea></label>' +
      '<label class="field"><span>What did you expect? <span class="hint">(optional)</span></span><textarea class="inp" rows="2" maxlength="2000" data-bug-expected data-fid="bug-expected">' + esc(b.expected) + '</textarea></label>' +
      '<label class="check bug-urgent"><input type="checkbox" data-bug-urgent data-fid="bug-urgent"' + (b.urgent ? ' checked' : '') + '> <span><b>Urgent:</b> a student’s phone, personal email or ID showed somewhere, an email went to the wrong people, or something I saved is gone.</span></label>' +
      '<div class="field"><span>Filled in for you <span class="muted">· nothing else is sent</span></span><dl class="kv bug-facts">' + facts.map(([k, v]) => '<dt>' + esc(k) + '</dt><dd>' + esc(v) + '</dd>').join('') + '</dl></div>' +
      '<p class="muted bug-rule">Before it’s saved, emails, phone numbers and long numbers become [email], [phone] and [number], and students’ names become Student 1, Student 2. No picture of the screen is sent.</p>' +
      '<div class="bug-why" data-bug-why role="status" aria-live="polite">' + esc(b.why || '') + '</div>' + this.mineHtml(b) + '</div>' +
      '<div class="modal-f"><span class="muted bug-keys">Saved in PiRaiders › Bug reports · Enter sends · Shift+Enter: a new line</span><span class="grow"></span>' +
      (b.copy ? '<button class="btn" data-act="bugCopy" data-fid="bug-copy">Copy the report</button>' : '') +
      '<button class="btn" data-act="bugCancel">Cancel</button><button class="btn primary" data-act="bugSend" data-fid="bug-send"' + BUSY.attr(b.busy) + '>' + (b.busy ? 'Sending…' : 'Send report') + '</button></div>', { sticky: true, tag: 'bug' });
    const keep = () => { const w = $('#overlay [data-bug-what]'), x = $('#overlay [data-bug-expected]'), u = $('#overlay [data-bug-urgent]'); if (!App.tmp.bug) return; if (w) b.what = w.value; if (x) b.expected = x.value; if (u) b.urgent = u.checked; };
    $$('#overlay [data-bug-what], #overlay [data-bug-expected]').forEach(ta => {
      ta.addEventListener('input', keep);
      ta.addEventListener('keydown', e => { if (e.key === 'Enter' && !e.shiftKey && !e.ctrlKey && !e.metaKey && !e.altKey && !e.isComposing) { e.preventDefault(); e.stopPropagation(); keep(); BUG.send(); } });
    });
    const u = $('#overlay [data-bug-urgent]'); if (u) u.addEventListener('change', keep);
    const el = focus && $('#overlay ' + focus); if (el) { el.focus(); if (el.setSelectionRange && el.value) el.setSelectionRange(el.value.length, el.value.length); }
  },
  why(msg, focus) { const b = App.tmp.bug; if (!b) return; b.why = msg; this.draw(focus); },
  payload() { const b = App.tmp.bug, f = b.facts; return { what: b.what, expected: b.expected, urgent: b.urgent, screen: f.screen, tab: f.tab, version: f.version, year: f.year, browser: f.browser, errors: f.errors }; },
  async send() {
    const b = App.tmp.bug; if (!b || b.busy) return;
    if (!String(b.what).trim()) { this.why('Say what happened first.', '[data-bug-what]'); return; }
    b.busy = true; b.why = ''; this.draw();
    const p = this.payload();
    let r;
    try { r = await Api.bugReport(p); }
    catch (e) { r = { ok: false, why: 'offline', error: e && e.message ? e.message : String(e), text: C.bugReportText(Object.assign({}, p, { when: App.now() }), []).text }; }
    if (App.tmp.bug !== b) {  // bug-check: closed while it was sending: still say what happened
      if (r && r.ok) UI.toast('Report sent. It’s saved in ' + (r.where || 'PiRaiders › Bug reports') + '.', '', 8000);
      else UI.toast('The report wasn’t saved (you closed it while it was sending). Press B to write it again.', 'err', 8000);
      return;
    }
    b.busy = false;
    if (r && r.ok) { this.close(); UI.toast('Report sent. It’s saved in ' + (r.where || 'PiRaiders › Bug reports') + '; the fixes lane reads it on its next run.', '', 8000); return; }
    if (r && r.why === 'empty') { this.why('Say what happened first.', '[data-bug-what]'); return; }
    b.copy = (r && r.text) || '';
    this.why(r && r.why === 'nofolder' ? 'Not saved: your PiRaiders folder isn’t made yet. Copy the report and paste it in the chat instead.' :
      'Not saved' + (r && r.error ? ': ' + r.error : '') + '. Your words are still here: try again, or copy the report and paste it in the chat.', '[data-fid="bug-copy"]');
  },
  async copy() {
    const b = App.tmp.bug; if (!b || !b.copy) return;
    try { await navigator.clipboard.writeText(b.copy); UI.toast('Copied the report. Paste it in the chat.'); }
    catch (e) { UI.toast('Couldn’t copy: ' + (e && e.message ? e.message : e), 'err'); }
  }
};

Object.assign(Act, {
  /** ☰ › Report a bug… and the key B (3280). */
  bugReport(el, ev) { BUG.open(); },
  bugSend() { BUG.send(); },
  bugCancel() { BUG.close(); },
  bugCopy() { BUG.copy(); },
  bugMineAll() { BUG.mineAll(); }  // R-175 part 2: Your reports › Show all
});
