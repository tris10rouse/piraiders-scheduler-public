/* Hiring workspace (2.5): Overview, Applicants, Interviews, References and Hiring setup (Offers, 2.7.0: view-offers.js).
 * 2.105.1 (backlog B-04, 2635–2641): [ and ] follow Find (HR.findOut, App.tmp.hFindOut); Applicants › Need a fix request (HR.needsFixRequest); the Board's Offer and Waitlist always; a removed time leaves shared rooms and open slots (Act._times' gone).
 * 2.90.0 (R-118 slice 7, 2312–2322): Interviews is Book interviews in three steps (book, bookState, Act.hBookRefresh: Save and refresh times, Next: Invite); Applicants › To score (C.hiringToScore), opened on by Hiring; the last score's Next (_hScoredNext).
 * 2.50.0 (R-53, 1459–1463): Hiring › Setup › Offers and new hires › Pay schedule, this school year and next (a link only).
 * 2.29.0 (R-15, 888–890): Hiring › Season › Did the score predict the hire? (predict(), Api.hirePredict, folded; App.ui.predictOpen).
 * 2.10.0: the checklist's automatic ticks come from Core.hiringFacts (shared with the weekly email).
 * 2.11.0: the checklist is now called To-do (R-19); Hiring › Setup › To-do lists each step's rule, this year's date and what ticks it.
 * A separate set of tabs with its own colour (switch at the top), sharing the save model, the Sheet
 * and Setup with the scheduler. Emails to applicants go from your Google account (the server resolves
 * the addresses); reference requests open in Outlook, ready to send.
 * 2.19.0 (R-10): Overview shows the cards that need you (Show every card), To-do folds done steps, plain Score and Rules, stage colours,
 *   Interviews › List with a side panel (under the row on a phone), Applicants as cards on a phone.
 * 2.20.0 (R-26): Overview's cards come from cardSpecs() (Home's Needs you lists the same); a calendar of interviews, the season's dates and open times.
 * 2.21.0 (R-28): personal emails box (605); email domains and Show every card in Season and dates (646, 647); holidays moved to Setup › School year (645).
 * 2.25.1: a Hiring email preview never shrinks to one line (styles.css).
 * 2.25.0 (R-24): Setup's nav links to Setup › Backup and move.
 * 2.24.0 (R-29): Overview's sections follow your layout (Arrange); the cards follow your card order. */
'use strict';

const HR = {
  /** 2.95.2 (2434): the first hiring step still to do and not hidden (C.hiringSteps' order), or null: Settings › Hiring › Hiring steps marks it. */
  nextStep(steps) { return (steps || C.hiringSteps(Store.work, App.HM, Views['h-season'].facts())).filter(s => !s.done && !s.hidden)[0] || null; },
  /** The Hiring › Setup › Offers and new hires box behind a link's name, as messages say it (2.9.0). */
  LINK_SETTINGS: { 'hr forms': 'Hiring HR Forms URL', 'hr forms guide': 'Hiring HR Guide URL', 'your hr forms guide': 'Hiring HR Guide URL', 'hr guide': 'Hiring HR Guide URL', 'your guide': 'Hiring HR Guide URL',
    'parentsquare join': 'ParentSquare Join URL', 'join parentsquare': 'ParentSquare Join URL', 'the parentsquare join link': 'ParentSquare Join URL', 'the hr forms link': 'Hiring HR Forms URL', 'your hr forms guide link': 'Hiring HR Guide URL' },
  /** Open Hiring setup on one setting's box, outlined (name: a Settings name or a link's name in a message). */
  goSetting(name) {
    const k = HR.LINK_SETTINGS[String(name || '').toLowerCase().replace(/ \(.*$/, '').trim()] || name;
    // The email window is in front of the box: close it (its text comes back from your template when you reopen it).
    App.tmp.compose = null; App.tmp.hMail = null; UI.closeModal();
    return UI.goTo({ tab: 'h-setup', ui: { hSetup: 'offers' }, to: '[data-change="hSetting"][data-k="' + cssv(k) + '"]' });
  },
  /* R-153 (decisions 3026–3033): next year's pay schedule box watches the district's Payroll page. Only next year's box, only while blank. */
  payNext(y) { return y && y !== App.M.year && y === App.HM.forYear && C.payrollDue(App.M.settings, y); },
  payTools(y) {
    if (!HR.payNext(y) || App.readOnly()) return '';
    const offer = C.payrollOffer(App.M.settings, y);
    return '<div class="row" style="gap:8px;margin-top:8px;flex-wrap:wrap" data-pay-tools>' + (offer ? '<button class="btn sm primary" data-act="payOpen" data-fid="pay-check">Check it…</button>' : '') +
      '<button class="btn sm" data-act="payLook" data-fid="pay-look">Look now</button>' +
      '<a class="btn sm" href="' + esc(C.payrollPage(App.M.settings)) + '" target="_blank" rel="noopener" data-fid="pay-page">Open the Payroll page ↗</a></div>';
  },
  payLine(y) { return HR.payNext(y) && !App.readOnly() ? '<div class="muted ds-sm" data-pay-line style="margin-top:4px">' + esc(C.payrollLine(App.M.settings, y)) + '</div>' : ''; },
  /** The window: A new pay schedule may be out. Nothing is saved until Use it (3030). */
  payHtml(y) {
    const v = C.payrollOffer(App.M.settings, y), yy = y.replace(/^(\d{4})-\d{2}(\d{2})$/, '$1-$2');
    if (!v) return '<div class="modal-h"><div class="modal-t">Pay schedule for ' + esc(yy) + '</div><button class="icon-btn" data-act="closeModal" aria-label="Close">' + icon('x') + '</button></div>' +
      '<div class="modal-b"><div class="note">Nothing new to check: ' + esc(C.payrollLine(App.M.settings, y)) + '</div></div><div class="modal-f"><span class="grow"></span><button class="btn" data-act="closeModal">Close</button></div>';
    const link = u => '<a href="' + esc(u) + '" target="_blank" rel="noopener" style="overflow-wrap:anywhere">' + esc(u) + '</a>';
    return '<div class="modal-h"><div class="modal-t">A new pay schedule may be out</div><button class="icon-btn" data-act="closeModal" aria-label="Close">' + icon('x') + '</button></div>' +
      '<div class="modal-b stack" data-pay-window><p style="margin-top:0">The district’s <b>' + esc(v.words || 'Monthly Payroll Cutoff Calendar') + '</b> button now points at a different file. Open it and check it’s the ' + esc(yy) + ' schedule before you use it.</p>' +
      '<table class="tbl"><tbody><tr><th scope="row">Before</th><td>' + (v.base ? link(v.base) : '<span class="muted">—</span>') + '</td></tr><tr><th scope="row">Now</th><td>' + link(v.url) + '</td></tr></tbody></table>' +
      '<div><a class="btn sm" href="' + esc(v.url) + '" target="_blank" rel="noopener" data-fid="pay-pdf">Open the PDF ↗</a></div>' +
      '<div class="note">Use it puts this link in Pay schedule, ' + esc(yy) + ', so the ' + esc(yy) + ' welcome email has it. Nothing is sent.</div></div>' +
      '<div class="modal-f"><button class="btn" data-act="payNo" data-year="' + esc(y) + '">Not that one</button><span class="grow"></span><button class="btn" data-act="closeModal">Later</button>' +
      '<button class="btn primary" data-act="payUse" data-year="' + esc(y) + '">Use it for ' + esc(yy) + '</button></div>';
  },
  /** A toast's Show me button for a missing setting. */
  showSetting(name) { return { label: 'Show me', run: () => HR.goSetting(name) }; },
  H: () => App.HM,
  S: k => App.M.settings[k] === undefined ? '' : App.M.settings[k],
  /** 2.19.1 (QA): Chrome sends a time box's change on each keystroke ("1" makes 13:10, then "4" makes 16:10), so a time
   * you are typing is saved when you leave the box, not part-way. A half-typed time that looks wrong is marked and checked then
   * too. A time picked with the mouse saves at once. Returns true when the handler should wait. */
  holdBad(el, fn, bad) {
    if (!el || typeof document === 'undefined' || !el.isConnected) return false;
    if (!el._typing && !(bad && document.activeElement === el)) return false;
    if (bad) el.setAttribute('aria-invalid', 'true'); else el.removeAttribute('aria-invalid');
    // 2.90.0: a redraw that replaces the box (the Outlook times arriving) blurs it too, from inside the redraw. A whole time or date is saved
    // right after the redraw (bug-check); a half-typed one (the box reads '' until it's whole) is left alone: that isn't you leaving the box.
    if (!el._hold) { el._hold = true; el.addEventListener('blur', () => { el._hold = false; el._typing = false; if (UI._redrawing) { if (el.value) setTimeout(() => fn(el), 0); return; } if (el.isConnected) fn(el); }, { once: true }); }
    return true;
  },
  /** Why a Hiring setup value can't be saved ('' when it's fine). Blank always means "use the default". */
  /** 2.22.0 (R-28 part 2): a text setting box (Hiring › Setup), with its default as the starting text and Reset to default. */
  textBox(id, rows, tag) {
    const e = C.HIRING_TEXT_KEYS[id], o = App.HM.opt, v = o[id], ro = App.readOnly() ? ' disabled' : '';
    return '<textarea class="inp" rows="' + rows + '" style="min-height:' + (rows * 22 + 14) + 'px" data-change="hSetText" data-k="' + esc(e[0]) + '" data-id="' + esc(id) + '" data-fid="hst-' + esc(id) + '" aria-label="' + esc(e[0].replace(/^Hiring /, '')) + '"' + ro + '>' + esc(v) + '</textarea>' +
      (o[id + 'Custom'] ? '<button class="btn xs ghost" data-act="hSetTextReset" data-k="' + esc(e[0]) + '"' + ro + '>Reset to default</button>' : '');
  },
  badSetting(k, v) {
    if (v === '') return '';
    const n = Number(v), whole = /^\d+$/.test(v);
    if (/^Hiring (Applications Open|Applications Close|Interviews Until|Decisions By)$/.test(k) && !C.isDate(v)) return 'Pick a date.';
    if (/^Hiring (Applications Open|Applications Close|Interviews Until|Decisions By)$/.test(k) && App.HM && App.HM.season) { const y = App.HM.season; if (v < y + '-08-01' || v > (y + 1) + '-07-31') return 'Pick a date in this hiring season (' + C.fmtDate(y + '-08-01') + ' to ' + C.fmtDate((y + 1) + '-07-31') + ').'; }  // 2.19.1 (QA): a date outside it was dropped without a word
    if (k === 'Hiring Reminder Hour' && !(whole && n <= 23)) return 'Reminder hour is 0 to 23 (15 = 3 PM).';
    if (/^Hiring (Interview Limit|Booking Notice \(hours\)|Target|Most Seniors|Booking Window \(days\)|Daily Limit|Gap \(minutes\))$/.test(k) && !whole) return 'Use a whole number (0 or more).';
    if (k === 'Hiring Fix Days' && !(whole && n >= 1 && n <= 30)) return 'Use 1 to 30 school days.';
    if (k === 'Hiring Reference Days') { const p = v.split(/[,\s]+/).map(Number); if (p.length !== 3 || p.some(x => !(x >= 1)) || !(p[0] < p[1] && p[1] < p[2])) return 'Use three rising numbers, like 3, 7, 14.'; }
    if (k === 'Hiring Days Off' && v.split(/[,;\n]+/).map(x => x.trim()).filter(Boolean).some(x => !/^\d{4}-\d{2}-\d{2}(\s*(\.\.|–|-)\s*\d{4}-\d{2}-\d{2})?$/.test(x))) return 'Use dates like 2027-03-15..2027-03-19, 2027-04-02.';
    if (k === 'Hiring Calendar Invites To' && !C.EMAIL_OK.test(v)) return 'That isn’t an email address.';
    if (k === 'Hiring Flyer Picture' && !C.driveFileId(v)) return 'Paste the Drive link of the picture (open it in Drive and copy the address bar).';  // R-140
    if ((k === 'Hiring Outlook Busy URL' || k === 'Hiring Flyer Link') && !/^(https|webcal):\/\/\S+$/i.test(v)) return 'Paste a full link starting with https:// (or webcal:// for Outlook).';
    if (k === 'Hiring PCF Form URL' && !/^https:\/\/\S+$/i.test(v)) return 'Paste the full link to the district PCF form, starting with https://.';
    if (k === 'Hiring PCF Folder' && !C.driveFolderId(v)) return 'Paste the link to the Drive folder (open the folder in Drive and copy the address bar).';
    if (k === 'Hiring PCF Start Date' && !C.isDate(v)) return 'Pick a date.';
    if (k === 'Hiring Reply Days' && !(whole && n >= 1 && n <= 30)) return 'Use 1 to 30 school days.';
    if (k === 'Hiring Pick Days' && !(whole && n >= 1 && n <= 30)) return 'Use 1 to 30 school days.';  // 2.22.0
    if (k === 'Hiring Slot Length (min)' && !(whole && n >= 5 && n <= 240)) return 'Use 5 to 240 minutes.';
    if (k === 'Hiring Hourly Pay' && !(n >= 0 && n < 1000 && /^\d+(\.\d{1,2})?$/.test(v))) return 'Type the pay like 14.25.';
    if (k === 'Hiring HR Forms Due' && !C.isDate(v)) return 'Pick a date.';
    if (k.indexOf(C.PAY_SCHEDULE_PREFIX) === 0 && !/^https?:\/\/\S+$/i.test(v)) return 'Paste the full link to the pay schedule (a Drive file or the district page), starting with https://.';  // 2.50.0 (R-53)
    return '';
  },
  /** Your marks on one applicant: stage, score, rule problems, interview, scorecard, references, notes.
   * Shared by the card on Applicants and the full application view. */
  markup(a, o) {
    o = o || {};
    const H = App.HM, k = a.key;
    const stageSel = '<select class="sel sm" data-change="hStage" data-key="' + esc(k) + '" data-fid="hstage-' + esc(k) + '" aria-label="Stage">' + C.HIRING_STAGES.filter(s => s !== 'Booked' || a.stage === 'Booked').map(s => opt(s, s, a.stage)).join('') + '</select>';  // 2.19.1 (QA): Booked comes from a slot (Interviews), as on the Board
    const issues = a.issues.length ? '<div class="note ' + (a.issues.some(i => !i.fix) ? 'bad' : 'warn') + '"><b>Rule problems</b><ul style="margin:8px 0 0;padding-left:16px">' + a.issues.map(i => '<li>' + esc(i.text) + (i.fix ? '' : ' <i>(can’t be fixed by editing)</i>') + '</li>').join('') + '</ul>' +
      (a.stage === 'Needs fix' ? '<div style="margin-top:8px">Fix requested ' + esc(C.fmtDate(a.fixRequested)) + ', due ' + esc(C.fmtDate(a.fixDue)) + (a.fixOverdue ? ' (overdue)' : '') + '.</div>' : '') +
      (HR.fixable(a).length ? '<div class="row" style="margin-top:8px"><button class="btn xs" data-act="hCompose" data-kind="fix" data-key="' + esc(k) + '">' + (a.stage === 'Needs fix' ? 'Send the fix request again…' : 'Send a fix request…') + '</button></div>' : '') + '</div>' : '';
    const more = (a.fixOverdue && !App.readOnly() ? '<div class="row" style="gap:8px;margin-top:8px"><button class="btn xs primary" data-act="hFixMore" data-key="' + esc(a.key) + '">Give 3 more school days</button></div>' : '');  // bug-check: shown even when the rule problems are gone (2.35.0, R-37, 1011)
    const refs = a.refs.map(f => '<div class="h-ref' + (f.status === 'Replaced' ? ' old' : '') + '"><div><b>' + esc(f.name || '—') + '</b> <span class="muted">' + esc(f.relationship) + '</span><div class="muted" style="font-size:13px;word-break:break-all">' + esc(f.email) + '</div></div>' +
      '<div style="text-align:right">' + HR.timerTag(f) + (f.avg !== null ? '<div class="muted" style="font-size:13px">avg ' + f.avg + ' of 5</div>' : '') + '</div></div>' + (f.comment ? '<div class="h-quote">' + esc(f.comment) + '</div>' : '')).join('');
    const slot = a.slot ? '<dl class="kv"><dt>When</dt><dd>' + esc(C.slotText(a.slot, { where: false })) + '</dd><dt>Where</dt><dd>' + esc(a.slot.room || a.slot.pref || '—') + (a.slot.room && !a.slot.roomOk ? ' ' + tag('Confirm room', 'warn') : '') + '</dd></dl>' +
      '<button class="btn xs" data-act="hGo" data-tab="h-interviews">Change in Interviews</button>' :
      a.stage === 'Invited' ? '<div class="muted">Invited ' + esc(C.fmtDate(a.invitedAt)) + '. Waiting for them to pick a time.</div>' : a.stage === 'Eligible' ? '<button class="btn xs primary" data-act="hCompose" data-kind="invite" data-key="' + esc(k) + '">Invite to interview…</button> <span class="muted">#' + a.queuePos + ' in the queue</span>' : '';
    const fi = o.slot ? HR.critFocus(a) : -1;
    // The scorecard in three parts, in the order you can fill them: from the application, at the interview, from the references.
    const crit = (c, ci, locked) => {
      const sc = a.scores[c.name] || {}, v = sc.value, r = v === null || v === undefined ? null : Math.round(v);
      const btns = [0, 1, 2, 3, 4, 5].map(n => '<button class="' + (r === n ? (sc.manual ? 'on' : 'auto') + ' v' + n : '') + '" data-act="hScore" data-key="' + esc(k) + '" data-c="' + esc(c.name) + '" data-v="' + esc(n) + '" title="' + esc(n === 1 ? c.low : n === 5 ? c.high : String(n)) + '"' + (locked ? ' disabled' : '') + '>' + n + '</button>').join('');
      return '<div class="h-crit' + (r !== null ? ' v' + r : '') + (ci === fi ? ' focus' : '') + (locked ? ' locked' : '') + '" data-ci="' + esc(ci) + '"><div class="h-crit-h"><b>' + esc(c.name) + '</b><span class="muted">×' + c.weight + (sc.manual ? '' : sc.auto !== null && sc.auto !== undefined ? ' · from ' + (c.source === 'Grade' ? 'next year’s grade' : 'the references') + ': ' + sc.auto : c.source !== 'Manual' ? ' · works itself out' : '') + '</span>' +
        (sc.manual && !locked ? '<button class="linkish" data-act="hScore" data-key="' + esc(k) + '" data-c="' + esc(c.name) + '" data-v="">' + (c.source === 'Manual' ? 'clear' : 'use the app’s') + '</button>' : '') + '</div>' +
        (o.slot && c.questions.length ? '<ul class="h-kit" aria-label="Interview questions">' + c.questions.map(q => '<li>' + esc(q) + '</li>').join('') + '</ul>' : '') +
        '<div class="seg sm h-score" role="group" aria-label="' + esc(c.name) + '">' + btns + '</div>' +
        (c.low || c.high ? '<div class="h-anchor muted"><span>1: ' + esc(c.low) + '</span><span>5: ' + esc(c.high) + '</span></div>' : '') +
        (locked ? '' : '<input class="inp sm" placeholder="Note" value="' + esc(sc.note || '') + '" data-change="hScoreNote" data-key="' + esc(k) + '" data-c="' + esc(c.name) + '" data-fid="hsn-' + esc(k) + '-' + esc(c.name).replace(/\W/g, '') + '" aria-label="' + esc(c.name + ' note') + '">') + '</div>';
    };
    const score = C.RATED.map(ph => {
      const list = H.activeCriteria.map((c, ci) => ({ c, ci })).filter(x => x.c.rated === ph); if (!list.length || (o.only && o.only !== ph)) return '';
      // 2.8.0: on the interview sheet these sit on the sheet itself, in large type; the sidebar points there.
      if (o.hide === ph) return '<div class="h-phase"><div class="h-phase-h">' + esc(ph) + '</div><div class="muted" style="font-size:13px">On the interview sheet, with the questions. <button class="linkish" data-act="hPaperView" data-v="app">Back to the application</button></div></div>';
      const locked = false;  // your call on #137: the parts are headings; you can rate any criterion any time
      return '<div class="h-phase"><div class="h-phase-h">' + esc(ph) + (locked ? '<span class="muted"> · opens once the interview starts</span>' : '') + '</div><div class="stack" style="gap:8px">' + list.map(x => crit(x.c, x.ci, locked)).join('') + '</div></div>';
    }).join('');
    if (o.only) return '<div class="stack h-iv-crits" style="gap:24px">' + score + '</div>';
    const interviewed = ['Interviewed', 'Offer', 'Waitlist', 'Accepted'].indexOf(a.stage) >= 0;
    const unfinished = interviewed && a.missing.length ? '<div class="note warn" id="hScoreNow"><b>Scorecard not finished:</b> ' + esc(a.missing.join(', ')) + '.' + (o.slot ? ' Type 0–5 to rate the outlined one; ↑ ↓ to move.' : '') + (a.refWait ? ' Reference Review fills in when the references answer.' : '') + '</div>' : '';
    const twins = a.seniorTwins.length ? '<div class="note warn"><b>Another senior from ' + esc(HR.campus(a.school)) + ':</b> ' + esc(a.seniorTwins.map(k => App.HM.byKey[k].name).join(', ')) + ' is also in interviews or further. You planned one senior per school.</div>' : '';
    const loose = a.looseEnds.length ? '<div class="note bad"><b>' + esc(a.stage) + ' with loose ends:</b><ul style="margin:8px 0 0;padding-left:16px">' + a.looseEnds.map(t => '<li>' + esc(t) + '</li>').join('') + '</ul></div>' : '';
    return HR.priorNote(a) + '<div class="row" style="gap:8px;align-items:center">' + stageSel + (a.reason ? '<span class="muted" style="font-size:13px">' + esc(a.reason) + '</span>' : '') + '</div>' +
      '<dl class="kv">' + (o.email ? '<dt>School email</dt><dd class="row" style="gap:8px"><span style="word-break:break-all">' + esc(a.email || '—') + '</span>' + (a.email ? '<button class="icon-btn sm" data-act="copyText" data-text="' + esc(a.email) + '" aria-label="Copy school email">' + icon('copy', 'ico-sm') + '</button>' : '') + '</dd>' : '') +
        '<dt data-score-label>' + (a.scored < a.of ? 'Score so far' : 'Final score') + '</dt><dd>' + HR.pctTag(a.shown) + ' <span class="muted" style="font-weight:400">(' + a.scored + ' of ' + a.of + ' scored' + (a.rated ? '' : '; rate one yourself to see it') + ')</span></dd></dl>' +
      issues + more + (slot ? '<div><div class="lbl" style="margin-bottom:8px">Interview</div>' + slot + '</div>' : '') +
      loose + twins + unfinished +
      (o.foldScore ? '<details class="set-how h-score-fold" data-score-fold data-det="hscore-' + esc(k) + '" style="margin-top:0"' + (HR.det('hscore-' + k) ? ' open' : '') + '><summary>Show scorecard</summary><div class="stack" style="gap:12px">' + score + '</div></details>' :
      '<div><div class="lbl" style="margin-bottom:8px">Scorecard' + (o.slot ? ' <span class="muted" style="text-transform:none;letter-spacing:0;font-weight:400">· keys: 0–5 rate, ↑ ↓ move, [ ] next applicant</span>' : '') + '</div><div class="stack" style="gap:12px">' + score + '</div></div>') +
      '<div><div class="lbl" style="margin-bottom:8px">References</div>' + (refs || '<span class="muted">None listed.</span>') + '</div>' +
      '<label class="field">Notes<textarea class="inp" style="min-height:70px" data-change="hNotes" data-key="' + esc(k) + '" data-fid="hnotes-' + k + (o.slot ? '-p' : '') + '">' + esc(a.notes) + '</textarea></label>';
  },
  /** Indexes (into activeCriteria) of the criteria you can rate now, in the order the scorecard shows them. */
  critOrder(a) {
    const out = []; C.RATED.forEach(ph => App.HM.activeCriteria.forEach((c, i) => { if (c.rated === ph) out.push(i); }));
    return out;
  },
  /** Which criterion the number keys rate on the application view: the one you moved to, else the first not yet rated. */
  critFocus(a) {
    const n = App.HM.activeCriteria.length; if (!n) return -1;
    const order = HR.critOrder(a);
    if (App.tmp.hCritFor === a.key && order.indexOf(App.tmp.hCrit) >= 0) return App.tmp.hCrit;  // only one you can rate now
    const i = order.find(n => { const sc = a.scores[App.HM.activeCriteria[n].name] || {}; return sc.value === null || sc.value === undefined; });
    return i !== undefined ? i : order.length ? order[0] : -1;
  },
  /** A margin note on one answer (kept in Hiring Scores as "Note: <question>"). */
  marginId: (k, q) => k + '|Note: ' + q,
  margin(a, q) {
    const row = Store.get('Hiring Scores', HR.marginId(a.key, q)), note = row ? String(row.Note || '') : '', open = note || (App.tmp.hMargin === a.key + '|' + q);
    return open ? '<label class="h-margin"><span class="sr">Your note</span><textarea class="inp" rows="2" placeholder="Your note on this answer" data-change="hMargin" data-key="' + esc(a.key) + '" data-q="' + esc(q) + '" data-fid="hm-' + esc(a.key) + '-' + esc(q).replace(/\W/g, '') + '">' + esc(note) + '</textarea></label>' :
      '<button class="h-margin-add" data-act="hMarginOpen" data-key="' + esc(a.key) + '" data-q="' + esc(q) + '">' + icon('note', 'ico-sm') + 'Add a note</button>';
  },
  /** 12:40 PM – 1:10 PM from two clock times. */
  trange: (a, b) => C.fmtRange('2000-01-03T' + a, '2000-01-03T' + b),
  /** Placeholders for previewing an email text: the first booked applicant, or made-up ones. */
  sampleVars() {
    const H = App.HM, a = H.applicants.find(x => x.slot) || H.applicants[0], r = a && a.refsLive[0];
    const w = C.welcomeVars(App.M, H).vars;
    const v = Object.assign({}, w, HR.vars(a || null, { refName: r ? r.name : 'Staff member', formLink: 'https://forms.gle/…', requested: C.fmtDate(H.today), editLink: '[their own edit link]', flyerLink: H.opt.flyer || '(your flyer link)',
      applyAgain: C.letterFor({ gradeNext: 10 }, App.HM.opt).applyAgain }));
    // 2.83.1 (Fix now #12, CS-12): a preview never shows an empty fix list.
    if (!String(v.issues || '').trim()) { const b = H.applicants.find(x => HR.fixable(x).length); v.issues = b ? HR.fixable(b).map(i => '- ' + i.text).join('\n') : '- (an example) Reference 2’s email has to be a school or work email.'; }
    return v;
  },
  /** The Monday of a date's week. */
  monday: d => C.addDays(d, -((C.weekday(d) + 6) % 7)),
  /** On the Rule problems list: anyone still in play who breaks a rule, or is waiting on a fix. */
  hasProblem: a => !a.closed && (a.stage === 'Needs fix' || a.issues.length > 0),
  ANSWER_KEYS: ['Work Experience', 'Activities', 'Availability', 'Transportation', 'Motivation', 'Film Classes', 'Video Experience', 'Software', 'Fast Paced', 'Portfolio', 'Other Answers', 'Ref 1 Name', 'Ref 2 Name'],
  roomOpts: list => opt('', 'Let the student pick', '') + list.map(r => opt(r, r, '')).join(''),
  /** Which fold-outs you left open (kept across re-renders). */
  det: id => !!(App.tmp.hDet && App.tmp.hDet[id]),
  /** The senior warnings in words (decision 145). */
  seniorText(H) {
    return H.seniorWarnings.map(w => w.kind === 'max' ? w.count + ' seniors in interviews or further; your most is ' + H.opt.maxSeniors + '.' : w.count + ' seniors from ' + HR.campus(w.school) + '; you planned one per school.').join(' ');
  },
  /** Free a booked slot: open again, with the student's room choice and note gone (your own notes stay). */
  release(tx, s, extra) {
    tx.patch('Interview Slots', s.key, Object.assign({ Status: 'Open', 'Applicant Key': '', 'Booked At': '', 'Room Preference': '', 'Reminder Sent At': '', Notes: C.slotWithNote(s.notes, '') },
      !s.roomOk && (!s.room || s.room === s.pref) ? { Room: '' } : {}, extra || {}));  // a room you picked stays
  },
  /** When this year's application form was closed (one setting per school year). */
  closedAt: () => HR.S('Hiring Form Closed At: ' + App.HM.year),
  STAGE_CLS: { Applied: 'outline', 'Needs fix': 'warn', Eligible: 'info', Invited: 'info', Booked: 'info', Interviewed: 'ok', Offer: 'ok', Waitlist: 'outline', Accepted: 'ok', Declined: 'outline', 'On roster': 'ok', 'Not selected': 'outline', Withdrew: 'outline' },
  stageTag: a => tag(a.stage, C.stageClass(a.stage)),  // 2.19.0 (R-10, decision 557): one colour per stage, in order
  pct: f => f === null || f === undefined ? '—' : Math.round(f * 100) + '%',
  /** A percentage coloured on the scorecard scale (0 red, 2 yellow, 5 green). */
  pctTag: f => f === null || f === undefined ? '—' : '<span class="h-pct v' + Math.round(f * 5) + '">' + Math.round(f * 100) + '%</span>',
  TIMER_CLS: { todo: 'outline', ok: 'info', amber: 'warn', remind: 'warn', ask: 'bad', done: 'ok' },
  timerTag: r => tag(r.timer.text + (r.timer.level === 'remind' ? ' · send a reminder' : r.timer.level === 'ask' ? ' · ask the student' : ''), HR.TIMER_CLS[r.timer.level] || 'outline'),
  GROUPS: { application: 'Hiring Application', reference: 'Reference Check', interview: 'Interview Sign-up', offer: 'Offer Reply' },
  form: kind => (Store.rows('Forms') || []).find(f => f['School Year'] === App.viewYear && f['Form Group'] === HR.GROUPS[kind] && f.State !== 'Closed') || null,
  link: f => f && /^https:\/\//.test(f['Responder URL']) ? f['Responder URL'] : '',
  campus: s => { const c = (App.M.db.Campuses || []).find(x => x.School === s); return c ? c['Campus Name'] : s; },
  gradeTxt: a => a.gradeNext ? 'Gr ' + a.gradeNext + ' next year' : '',
  who: k => (App.HM.byKey[k] || { name: k, first: k }),
  text: name => C.hiringText(App.M.settings, name),
  fixable: a => a.closed ? [] : a.issues.filter(i => i.fix),  // 2.32.0 bug-check: no fix request to a closed applicant
  /** 2.105.1 (B-04): Season's "Need a fix request" card: its count and the list it opens are the same people (the list showed Needs fix too). */
  needsFixRequest: a => a.stage === 'Applied' && HR.fixable(a).length > 0,
  /** 2.105.1 (B-04): who Find hides on Applicants as you open an application ({key: 1}, or null with nothing in Find), so its [ and ] step only through who Find showed. */
  findOut: () => FIND.q('applicants') ? FIND.hidden('applicants', 'key') : null,
  /** 2.19.0 (R-10, decision 556): the problem in a few words; every problem on hover. */
  rulesTag: a => a.issues.length ? '<span class="tag ' + (a.issues.some(i => !i.fix) ? 'bad' : 'warn') + ' h-rule" title="' + esc(a.issues.map(i => i.text).join('\n')) + '">' + esc(C.issueShort(a.issues[0]) + (a.issues.length > 1 ? ' +' + (a.issues.length - 1) : '')) + '</span>' : '<span class="muted">—</span>',
  /** 2.19.0 (R-10, decision 555): a plain dash until you rate someone. */
  scoreCell: a => a.rated ? HR.pctTag(a.shown) + '<div class="muted" style="font-size:12px">' + a.scored + '/' + a.of + '</div>' : '<span class="muted">—</span>',
  /** Phone width (2.19.0): Applicants as cards, Interviews › List with the editor under the row. */
  narrow: w => { try { return window.matchMedia('(max-width: ' + w + 'px)').matches; } catch (e) { return false; } },
  SIDE_W: 1024,  // 2.19.0 (QA): below this the list and the side panel don't fit side by side
  fixDue: () => C.addSchoolDays(App.HM.today, App.HM.opt.fixDays, App.HM.off),
  /** Placeholders for one applicant's email; {editLink} is filled on the server. */
  vars(a, extra) {
    const H = App.HM, s = a && a.slot, sign = HR.link(HR.form('interview'));
    const where = s ? (s.room ? 'Room: ' + s.room + (s.roomOk ? '' : ' (I’ll confirm the room)') : s.pref ? 'Room: ' + s.pref + ' (requested; I’ll confirm it)' : 'Room: I’ll email you the room') + (s.place ? ', ' + s.place : s.school ? ', ' + HR.campus(s.school) : '') : '';
    return Object.assign({ first: a ? a.first : '', student: a ? a.name : '', fixDue: C.fmtDate(HR.fixDue()), pickBy: C.fmtDate(C.hiringPickBy(H)), day: s ? C.dayWord(H.today, s.date) : 'tomorrow', length: C.hiringLengthWords(H), notice: plural(H.opt.notice, 'hour'),  // 2.83.1 (Fix now #11, HH-11)
      issues: a ? HR.fixable(a).map(i => '- ' + i.text).join('\n') : '', signupLink: sign || '(the interview sign-up form is not built yet)', signature: H.opt.fromName, staffSignature: H.opt.staffSignature,
      when: s ? C.slotText(s, { where: false }) : '', where, hiringFor: H.forYear, close: C.fmtDate(H.dates.close),
      replyLink: HR.link(HR.form('offer')) || '(build the offer reply form first: Hiring › Offers)', hrFormsLink: H.opt.hrForms || '{hrFormsLink}', hrGuideLink: H.opt.hrGuide || '{hrGuideLink}', parentSquareLink: H.opt.psJoin || '{parentSquareLink}', replyBy: C.fmtDate(C.addSchoolDays(H.today, H.opt.replyDays, H.off)), applyAgain: C.letterFor(a, H.opt).applyAgain }, extra || {});
  },
  /** mailto: link for Outlook. Long letters go without a body (they are copied for pasting). */
  mailto(to, subject, body, bcc) {
    const enc = encodeURIComponent, q = [];
    if (bcc) q.push('bcc=' + enc(bcc));
    q.push('subject=' + enc(subject));
    const withBody = 'mailto:' + enc(to || '').replace(/%40/g, '@').replace(/%2C/g, ',') + '?' + q.concat(['body=' + enc(body)]).join('&');
    return withBody.length <= 1900 ? { href: withBody, full: true } : { href: 'mailto:' + enc(to || '').replace(/%40/g, '@').replace(/%2C/g, ',') + '?' + q.join('&'), full: false };
  },
  busy: () => (App.tmp.hBusy && App.tmp.hBusy.year === App.viewYear ? App.tmp.hBusy.list : []),
  /** After a response from the server that carries the workbook: adopt it, keeping your unsaved edits. */
  adopt(res) { if (res && res.db) { const dropped = Store.rebase(res.db, res.revision); if (App.boot && res.keyMax) App.boot.keyMax = res.keyMax; if (App.boot && res.applied) App.boot.applied = res.applied; App.rebuild(); UI.render(); if (dropped.length) UI.conflictDialog([], dropped); } },
  needsSave() { if (Store.pending.size) { UI.toast('Save first, so the server works from what you see.', 'err'); return true; } return false; },
  close: () => '<button class="icon-btn" data-act="closeModal" aria-label="Close">' + icon('x') + '</button>',
  /** Earlier applications by the same student (2.8.0): [{year, stage, reason, notes, interviewed, score, letter}], newest first. */
  prior: a => (a && App.boot && App.boot.applied && App.boot.applied[a.key]) || [],
  priorTag: a => HR.prior(a).length ? ' ' + tag('Applied before', 'note') : '',
  priorNote(a) {
    const list = HR.prior(a); if (!list.length) return '';
    return '<div class="note info h-prior"><b>Applied before.</b>' + list.map(p => '<div style="margin-top:8px"><b>' + esc(p.year) + '</b>' + (p.forYear ? ' (for ' + esc(p.forYear) + ')' : '') + ': ' + esc(p.stage || '—') +
      (p.interviewed ? ', interviewed' : ', not interviewed') + (p.score !== null && p.score !== undefined ? ', score ' + HR.pct(p.score) : '') + (p.letter ? ', letter sent' : '') + '.' +
      (p.reason ? '<div><span class="muted">Why:</span> ' + esc(p.reason) + '</div>' : '') + (p.notes ? '<div><span class="muted">Your notes:</span> ' + esc(p.notes) + '</div>' : '') + '</div>').join('') + '</div>';
  }
};

/* ================================================================ Season (2.85.0, R-118 slice 2, decision 2236): what was Hiring › Season
 * without its cards and calendar (they are Needs you rows on Today and the Applicants strip, and Today's calendar): the season line, the
 * hiring steps, hire target, where applicants are, forms, flyer and Did the score predict, in your layout ('hire'). cardSpecs() and needs()
 * stay here: they are the hiring checks NEEDS.hire() turns into rows. */
Views['h-season'] = {
  /** Things waiting on you (the number on the Hiring switch). */
  needs() {
    const H = App.HM; if (!H) return {};
    const fix = H.applicants.filter(HR.needsFixRequest).length;
    const overdue = H.applicants.filter(a => a.fixOverdue).length;
    const refs = H.refs.filter(r => r.app && !r.app.closed && (r.timer.level === 'remind' || r.timer.level === 'ask')).length;
    const rooms = H.slots.filter(s => s.status === 'Booked' && !s.roomOk && s.date >= H.today).length;
    const unscored = C.hiringToScore(H).length;  // 2.90.0 (R-118 slice 7, 2319): one rule
    const invites = C.invitesPending(H, Store.work).total, loose = H.applicants.filter(a => a.looseEnds.length).length;
    const seniors = H.seniorWarnings.length;
    // Part 2 (2.7.0): replies past their date, a gap the waitlist can fill, letters ready to go.
    const offers = H.overdue.length + (H.nextUp ? 1 : 0) + (!H.lettersLocked && H.lettersDue.length && H.offered.length ? 1 : 0);
    return { fix, overdue, refs, rooms, unscored, invites, loose, seniors, offers, total: fix + overdue + refs + rooms + invites + loose + seniors + unscored + offers };
  },
  modeBadge() { try { return App.readOnly() ? 0 : this.needs().total; } catch (e) { return 0; } },
  badge() { return 0; },
  /** What the app can see for the checklist's automatic ticks (2.10.0: in core, so the weekly email agrees). */
  facts() { return C.hiringFacts(Store.work, App.HM); },
  /** 2.20.0 (R-26): the Overview's cards as data, so Home's Needs you strip lists the same ones (decision 571's rule: any card that isn't all clear). */
  cardSpecs() {
    const H = App.HM, n = this.needs();
    const card = (cls, num, title, desc, act, extra, topic) => ({ cls, num, title, desc, act, extra, topic });
    const waitingRefs = H.refs.filter(r => r.app && !r.app.closed && r.status === 'Requested').length;
    const week = C.addDays(H.today, 7), soon = H.slots.filter(s => s.status === 'Booked' && s.date >= H.today && s.date <= week);
    return LAY.sortCards('hire', 'cards', [
      card(n.fix ? 'bad' : 'ok', n.fix, n.fix ? 'Need a fix request' : 'No rule problems waiting', n.fix ? 'Applications that break a rule and have no fix request yet. Send them the fix link.' : 'Every application passes, or already has a fix request.', 'hGo', ' data-tab="h-applicants" data-v="needfix"', 'fix requests'),
      card(n.overdue ? 'warn' : 'ok', n.overdue, 'Fix overdue', n.overdue ? 'Past their fix date: mark them Not selected or give more time.' : 'Nobody is past their fix date.', 'hGo', ' data-tab="h-applicants" data-v="' + (n.overdue ? 'overdue' : 'fix') + '"', 'fix dates'),
      card(H.queue.length ? 'info' : 'ok', H.queue.length, 'In the queue', H.opt.limit !== null ? 'Interviewing ' + H.interviewing + ' of your limit of ' + H.opt.limit + '.' : 'Eligible, first come first served. ' + H.interviewing + ' interviewing so far.', 'hGo', ' data-tab="h-applicants" data-v="queue"', 'the queue'),
      card(soon.length ? 'info' : 'ok', soon.length, 'Interviews this week', soon.length ? soon.slice(0, 3).map(s => C.fmtDate(s.date) + ' ' + HR.who(s.applicant).first).join(', ') + (soon.length > 3 ? '…' : '') : 'Nothing booked in the next 7 days.', 'hGo', ' data-tab="h-interviews"' + (soon.length ? ' data-week="' + HR.monday(soon[0].date) + '"' : ''), 'interviews this week'),
      card(n.rooms ? 'warn' : 'ok', n.rooms, 'Rooms to confirm', n.rooms ? 'Booked interviews whose room you haven’t confirmed.' : 'Every booked room is confirmed.', 'hGo', ' data-tab="h-interviews"' + (() => { const r = H.slots.filter(s => s.status === 'Booked' && !s.roomOk && s.date >= H.today).sort((a, b) => a.start < b.start ? -1 : 1)[0]; return r ? ' data-week="' + HR.monday(r.date) + '"' : ''; })(), 'rooms'),
      card(n.refs ? 'bad' : waitingRefs ? 'warn' : 'ok', n.refs || waitingRefs, n.refs ? 'References to chase' : 'References out', n.refs ? 'Time for a reminder, or to ask the student.' : waitingRefs ? 'Waiting, still inside the timer.' : 'Nothing waiting.', 'hGo', ' data-tab="h-references"', 'references'),
      card(n.invites ? 'warn' : 'ok', n.invites, n.invites ? 'Invite changes not sent' : 'Invites up to date', n.invites ? 'You changed interviews or rooms. Send the updates from Interviews › Update invites.' : 'Every calendar invite matches its interview.', 'hGo', ' data-tab="h-interviews"', 'invites'),
      card(n.loose ? 'bad' : 'ok', n.loose, n.loose ? 'Offers with loose ends' : 'Offers are clean', n.loose ? 'Heading for an offer with a rule problem, a blank score or references still out.' : 'Nobody in Offer, Waitlist or Accepted has anything unfinished.', 'hGo', ' data-tab="h-applicants" data-v="' + (n.loose ? 'loose' : 'every') + '"', 'offers'),
      card(n.unscored ? 'warn' : 'ok', n.unscored, 'Scorecards to finish', n.unscored ? 'Interviewed applicants with criteria not scored yet.' : 'Every interviewed applicant is scored.', 'hGo', ' data-v="unscored" data-tab="h-applicants"', 'scorecards'),
      card(n.seniors ? 'warn' : 'ok', n.seniors, n.seniors ? 'Senior warnings' : 'Seniors on plan', n.seniors ? HR.seniorText(H) : 'At most ' + H.opt.maxSeniors + ' seniors, one from each school.', 'hGo', ' data-v="all" data-seniors="1" data-tab="h-applicants"', 'seniors')
    ].concat(H.offered.length || H.toSend.length || H.waitlist.length ? [
      card(H.overdue.length ? 'bad' : H.openOffers.length ? 'warn' : 'ok', H.openOffers.length, H.openOffers.length ? 'Offers not answered' : 'Every offer answered', H.overdue.length ? plural(H.overdue.length, 'reply', 'replies') + ' past the date.' : H.toSend.length ? plural(H.toSend.length, 'offer') + ' not sent yet.' : H.openOffers.length ? 'Waiting inside the reply window.' : plural(H.hires.length, 'hire') + ' so far.', 'hGo', ' data-tab="h-offers" data-ov="offers"', 'offer replies'),
      card(H.nextUp ? 'warn' : 'ok', H.nextUp ? 1 : 0, H.nextUp ? 'Offer the next on the waitlist' : 'No place to fill', H.nextUp ? H.nextUp.name + ' is next.' : H.waitlist.length + ' on the waitlist.', 'hGo', ' data-tab="h-offers" data-ov="offers"', 'the waitlist')] : []), c => c.topic);  // 2.24.0 (R-29, 701): your card order
  },
  render() {
    const H = App.HM, M = App.M, t = C.hireTarget(M, H), d = H.dates;
    const unbuilt = ['application', 'interview', 'reference'].filter(k => !HR.form(k))[0] || '';  // the one blue button: Build the first form missing, else Sync forms
    // Season line: the phases with your dates; today marked.
    const phases = [['Advertise', d.open, d.close], ['Screen and interview', d.close, d.interviews], ['References and scoring', d.interviews, d.decisions], ['Decide', d.decisions, C.addDays(d.decisions, 14)]];
    const cur = H.today < d.open ? -1 : H.today >= phases[phases.length - 1][2] ? phases.length : phases.findIndex(p => H.today >= p[1] && H.today < p[2]);  // 2.19.1 (QA): after Decide, everything is done
    const season = '<ol class="h-phases">' + '<li class="' + (cur === -1 ? 'on' : 'done') + '"><b>Get ready</b><span>until ' + esc(C.fmtDate(d.open)) + '</span></li>' + phases.map((p, i) =>
      '<li class="' + (i === cur ? 'on' : i < cur || (cur === -1 ? false : H.today >= p[2]) ? 'done' : '') + '"><b>' + esc(p[0]) + '</b><span>' + esc(C.fmtDate(p[1], { weekday: false })) + (i < 3 ? ' – ' + esc(C.fmtDate(p[2], { weekday: false })) : '') + '</span></li>').join('') + '</ol>' +
      (Object.keys(d.set).some(k => !d.set[k]) ? '<div class="note" style="margin-top:8px">Some dates are the defaults. Set yours in <button class="linkish" data-act="hGo" data-tab="h-setup">Setup</button>.</div>' : '');
    // Funnel: how many reached each step.
    const reach = s => H.applicants.filter(a => (C.HIRING_STAGES.indexOf(a.stage) >= C.HIRING_STAGES.indexOf(s) && a.stage !== 'Not selected' && a.stage !== 'Withdrew') || (a.interviewed && C.HIRING_STAGES.indexOf(s) <= C.HIRING_STAGES.indexOf('Interviewed'))).length;  // 2.19.1 (QA): an interviewed student not selected afterwards still got this far
    const steps = [['Applied', H.applicants.length], ['Eligible or further', reach('Eligible')], ['Invited', reach('Invited')], ['Booked', reach('Booked')], ['Interviewed', reach('Interviewed')]]
      .concat(H.offered.length ? [['Offered', H.offered.length], ['Accepted', H.hires.length]] : []);
    const max = Math.max(1, steps[0][1]);
    const funnel = '<div class="h-funnel">' + steps.map(s => '<div class="h-frow"><span class="h-fl">' + esc(s[0]) + '</span><span class="h-fbar"><i style="width:' + Math.round(s[1] / max * 100) + '%"></i></span><b class="tnum">' + s[1] + '</b></div>').join('') + '</div>' +
      '<div class="muted" style="font-size:13px;margin-top:8px">' + (H.counts['Not selected'] ? H.counts['Not selected'] + ' not selected' : 'None not selected') + ' · ' + plural(H.counts.Withdrew, 'withdrew', 'withdrew') + '</div>';
    const seniorList = H.applicants.filter(a => a.senior && !a.closed && C.HIRING_INTERVIEW_STAGES.indexOf(a.stage) >= 0), seniorsIn = seniorList.length;
    const seniorSchools = Array.from(new Set(seniorList.map(a => a.school))).map(sc => [sc, seniorList.filter(a => a.school === sc).length]);
    const target = '<dl class="kv"><dt>Graduating this spring</dt><dd>' + t.graduating + '</dd><dt>Seniors next year</dt><dd>' + t.nextYear + '</dd><dt>Suggested</dt><dd>' + t.suggested +
      ' <span class="muted" style="font-weight:400">(' + t.graduating + ' to replace + half of next year’s ' + t.nextYear + ' seniors, so no year needs a huge hire)</span></dd></dl>' +
      '<div class="row" style="margin-top:12px;gap:12px;align-items:flex-end"><label class="field">Hire target<input class="inp sm" type="number" min="0" max="40" style="width:96px" value="' + esc(H.opt.target === null ? '' : H.opt.target) + '" placeholder="' + t.suggested + '" data-change="hSetting" data-k="Hiring Target" data-fid="h-target"></label>' +
      '<label class="field">Most seniors<input class="inp sm" type="number" min="0" max="10" style="width:96px" value="' + esc(H.opt.maxSeniors) + '" data-change="hSetting" data-k="Hiring Most Seniors" data-fid="h-seniors"></label></div>' +
      '<div class="note ' + (H.seniorWarnings.length ? 'warn' : '') + '" style="margin-top:12px">' + (H.seniorWarnings.length ? '<b>Warning:</b> ' + esc(HR.seniorText(H)) + ' ' : '') + plural(seniorsIn, 'senior') + ' (next year) in interviews or further' + (seniorsIn ? ': ' + seniorSchools.map(x => esc(HR.campus(x[0])) + ' ' + x[1]).join(', ') : '') + '. Seniors get one season, so you keep it to ' + H.opt.maxSeniors + ', one from each school.</div>';
    const list = C.hiringChecklist(Store.work, H, this.facts()), phasesOrder = [];
    list.forEach(x => { if (phasesOrder.indexOf(x.phase) < 0) phasesOrder.push(x.phase); });
    // 2.19.0 (R-10, decision 554): what's next first; done steps fold into "10 done ▸".
    const doneN = list.filter(x => x.done).length, foldOpen = !!App.tmp.hDoneOpen, ordered = list.filter(x => !x.done).concat(foldOpen ? list.filter(x => x.done) : []);
    // 2.85.0 (5-second test, decision 2248): the first open step is Next; when you tick it yourself, its Done is the screen's blue button (Sync forms steps back).
    const nx = ordered.filter(x => !x.done)[0], nxDone = !!(nx && !nx.auto && nx.id !== 'flyer' && !App.readOnly() && !unbuilt);
    const nxFlyer = !!(nx && nx.id === 'flyer' && !App.readOnly() && !unbuilt && FLY.plan().ok);  // R-140: the flyer step's own button (Make this year’s flyer) is the blue one
    const check = '<div class="h-check">' + ordered.map((x, i) => {
      const late = !x.done && x.due && x.due < H.today, next = !i && !x.done;  // 2.85.0 (5-second test): the step to do first says so
      return '<label class="h-task' + (x.done ? ' done' : '') + (late ? ' late' : '') + (next ? ' next' : '') + '"><input type="checkbox"' + (x.done ? ' checked' : '') + (x.auto ? ' disabled title="Done: the app can see this"' : '') + ' data-change="hTask" data-id="' + esc(x.id) + '" data-key="' + esc(x.key) + '" data-fid="ht-' + esc(x.id) + '">' +
        '<span><b>' + (next ? tag('Next', 'info') + ' ' : '') + esc(x.task) + '</b><span class="muted">' + esc(x.phase) + (x.due ? ' · ' + (late ? 'was due ' : 'due ') + esc(C.fmtDate(x.due)) : '') + (x.auto ? ' · ticked by the app' : '') + '</span></span>' +
        (x.id === 'flyer' && !x.done ? FLY.stepBtn(next && nxFlyer) : '') +
        (next && nxDone ? '<button class="btn sm primary h-next-done" data-act="hTaskDone" data-id="' + esc(x.id) + '" data-key="' + esc(x.key) + '">Done</button>' : '') + '</label>';
    }).join('') + (doneN ? '<button class="btn xs ghost h-done-fold" data-act="hDoneFold" aria-expanded="' + foldOpen + '">' + (foldOpen ? 'Hide the ' + doneN + ' done' : doneN + ' done ▸') + '</button>' : '') + '</div><div class="row" style="margin-top:8px"><label class="field inline" for="hNewTask">Your own step</label><input class="inp sm" id="hNewTask" placeholder="e.g. Order new hires’ shirts" style="max-width:320px" data-enter="hAddTask"><button class="btn xs" data-act="hAddTask">' + icon('plus') + 'Add</button></div>';
    const forms = ['application', 'interview', 'reference'].map(k => {
      const f = HR.form(k), url = HR.link(f), label = { application: 'Application form', interview: 'Interview sign-up', reference: 'Reference check' }[k];
      return '<div class="h-formrow"><span><b>' + label + '</b><span class="muted">' + (f ? (k === 'application' && HR.closedAt() ? 'Closed to new applications' : 'Linked') : 'Not built yet') + '</span></span>' +
        (url ? '<a class="btn xs" href="' + esc(url) + '" target="_blank" rel="noopener">Open</a><button class="btn xs" data-act="copyText" data-text="' + esc(url) + '" data-label="Form link">' + icon('copy') + 'Copy link</button>' : '') +
        (!f ? '<button class="btn xs' + (k === unbuilt ? ' primary' : '') + '" data-act="hBuildForm" data-kind="' + esc(k) + '">Build</button>' : k === 'interview' ? '<button class="btn xs" data-act="hBuildForm" data-kind="interview" title="Refresh the times on the form">Refresh times</button>' : '') +
        (f && k === 'application' ? '<button class="btn xs ghost" data-act="hFormOpen" data-open="' + (HR.closedAt() ? '1' : '0') + '">' + (HR.closedAt() ? 'Reopen' : 'Close it') + '</button>' : '') + '</div>';
    }).join('');
    const staff = (Store.rows('Hiring Contacts') || []).filter(c => C.bool(c.Flyer) && C.EMAIL_OK.test(String(c.Email || '')));
    const fl = HR.text('Flyer to staff'), flv = HR.vars(null, { flyerLink: H.opt.flyer || '(add your flyer link in Settings › Hiring)', formLink: HR.link(HR.form('application')) || '(build the application form first)' });
    const flMail = HR.mailto('', C.fillText(fl.subject, flv), C.fillText(fl.body, flv), staff.map(c => c.Email).join(','));
    // 2.24.0 (R-29): the sections in your layout. To-do stays on the left of its row; the four side panels go in your order.
    const P_ = {
      todo: '<section class="panel col-main" data-panel="todo"><div class="panel-h"><span class="lbl">Hiring steps</span><span class="muted" style="font-size:13px">' + plural(list.filter(x => !x.done).length, 'step') + ' left</span><span class="grow"></span><button class="btn xs ghost" data-act="go" data-tab="h-setup" data-ui-h-setup="todo">Settings › Hiring › Hiring steps</button></div><div class="panel-b">' + check + '</div></section>',
      target: '<section class="panel" data-panel="target"><div class="panel-h"><span class="lbl">Hire target</span></div><div class="panel-b">' + target + '</div></section>',
      funnel: '<section class="panel" data-panel="funnel"><div class="panel-h"><span class="lbl">Where applicants are</span></div><div class="panel-b">' + funnel + '</div></section>',
      forms: '<section class="panel" data-panel="forms"><div class="panel-h"><span class="lbl">Forms</span></div><div class="panel-b stack" style="gap:8px">' + forms + '</div></section>',
      flyer: '<section class="panel" data-panel="flyer"><div class="panel-h"><span class="lbl">Flyer to staff</span></div><div class="panel-b stack" style="gap:8px"><span class="muted" style="font-size:13px">' + (staff.length ? 'Opens in Outlook with ' + plural(staff.length, 'contact') + ' on Bcc (Contacts marked Flyer).' : 'Mark contacts with Flyer in People › Contacts › Hiring staff.') + '</span>' +
        '<div class="row"><a class="btn sm" href="' + esc(flMail.href) + '" data-mail="flyer" data-copy="' + esc(flMail.full ? '' : C.fillText(fl.body, flv)) + '">' + icon('mail') + 'Email the flyer (Outlook)</a></div></div></section>'
    };
    const row = ps => { const side = ps.filter(p => p !== 'todo').map(p => P_[p]).join(''), main = ps.indexOf('todo') >= 0 ? P_.todo : '';
      return main && side ? '<div class="split">' + main + '<div class="col-side stack">' + side + '</div></div>' : main || '<div class="lay-grid">' + side + '</div>'; };
    return '<div class="page-head"><h1 class="page-title">Hiring season ' + esc(H.forYear) + '</h1><span class="muted">' + esc(C.fmtDate(H.today, { year: true })) + '</span><span class="grow"></span>' +
      '<button class="btn sm' + (unbuilt || nxDone || nxFlyer ? '' : ' primary') + '" data-act="hSync">' + icon('refresh') + 'Sync forms</button>' + LAY.btn('hire') + '</div>' +
      LAY.page('hire', {
        season: () => '<section class="panel" data-panel="season"><div class="panel-b" style="padding-top:12px">' + season + '</div></section>',
        todoside: { part: p => P_[p], row },
        predict: () => Views['h-season'].predict()  // 2.29.0 (R-15, decisions 888–890)
      });
  },
  /** "Did the score predict the hire?" (888–890): each past hire's interview score (today's weights) beside their season. The numbers come from
   * the server (it needs other school years), once per load; nothing shows until a past hire has scores and a season. */
  predict() {
    const P = App.tmp.predict, rev = Store.rev;
    if (!P || P.rev !== rev) {
      if (!P || !P.loading) {
        App.tmp.predict = { rev, loading: true, data: P ? P.data : null };
        Api.hirePredict().then(d => { App.tmp.predict = { rev, data: d }; if ((App.ui.tab || '') === 'h-season' && !$('#overlay')) UI.render(); }).catch(() => { App.tmp.predict = { rev, data: null, failed: true }; });
      }
      if (!P || !P.data) return '';
    }
    const d = (App.tmp.predict || {}).data; if (!d || !d.rows || !d.rows.length) return '';
    const pct = v => v === null || v === undefined ? '—' : v + '%', sc = v => v === null || v === undefined ? '—' : Math.round(v * 100) + '%';
    const open = !!App.ui.predictOpen;
    const rows = d.rows.map(r => '<tr data-predict-row="' + esc(r.key) + '"><td>' + esc(r.name) + (r.current ? ' <span class="hint">so far</span>' : '') + '</td><td>' + esc(r.hiredFor) + '</td>' +
      '<td class="tnum">' + sc(r.score) + '</td><td class="tnum">' + (r.old === null ? '—' : Math.round(r.old * 100) + '%') + '</td>' +
      '<td class="tnum">' + r.worked + ' of ' + r.scheduled + '</td><td class="tnum">' + pct(r.onTimePct) + '</td><td class="tnum">' + r.takenOff + '</td>' +
      '<td class="tnum">' + r.ind + (r.ind ? ' <span class="hint">' + (r.footage ? r.footage + ' with footage' : r.noFootage ? 'no footage found' : '') + '</span>' : '') + '</td>' +
      '<td class="tnum">' + C.fmtHours(r.hours) + '</td><td class="tnum">' + r.levels + '</td></tr>').join('');
    return '<section class="panel" data-panel="predict"><div class="panel-h"><button class="linkish" data-act="predictOpen" data-fid="h-predict" aria-expanded="' + (open ? 'true' : 'false') + '"><b>Did the score predict the hire?</b> ' + (open ? '▾' : '▸') + '</button>' +
      '<span class="muted">' + plural(d.rows.length, 'past hire') + '</span></div>' +
      (open ? '<div class="panel-b stack"><p style="margin:0" data-predict-summary>' + esc(d.summary || '') + '</p>' +
        '<div class="scroll-x"><table class="tbl"><thead><tr><th>Hire</th><th>Hired for</th><th class="tnum" title="The app\u2019s score with today\u2019s criteria and weights">Score</th><th class="tnum" title="The final score on your old tracker">Old score</th>' +
        '<th class="tnum" title="Shifts they worked, of the shifts they were on (taken off included)">Shifts worked</th><th class="tnum" title="Worked shifts not marked Late">On time</th><th class="tnum" title="Taken off the schedule before the shift">Taken off</th>' +
        '<th class="tnum">Independent games</th><th class="tnum">Hours</th><th class="tnum" title="Positions at Intermediate or better from that season\u2019s hours">Skill levels</th></tr></thead><tbody>' + rows + '</tbody></table></div>' +
        '<p class="muted" style="margin:0;font-size:13px">Hires with a finished season count toward the summary; this season\u2019s hires show “so far”. Rows brought in from old sheets keep what those sheets had.</p></div>' : '') + '</section>';
  }
};

Object.assign(Act, { predictOpen() { App.ui.predictOpen = !App.ui.predictOpen; UI.render(); } });

/* ================================================================ Applicants */
Views['h-applicants'] = {
  list() {
    const H = App.HM, u = App.ui, v = u.hView || 'all', f = u.hf || {}, q = '';  // 2.59.0 (R-81): Find is FIND's
    let l = H.applicants.filter(a => v === 'all' ? !a.closed : v === 'queue' ? a.stage === 'Eligible' : v === 'fix' ? HR.hasProblem(a) :
      v === 'interviews' ? ['Invited', 'Booked', 'Interviewed'].indexOf(a.stage) >= 0 : v === 'closed' ? a.closed :
      v === 'unscored' ? C.SCORE_STAGES.indexOf(a.stage) >= 0 && a.missing.length > 0 :  // C.hiringToScore's rule (2.90.0)
      v === 'overdue' ? a.fixOverdue : v === 'loose' ? a.looseEnds.length > 0 : v === 'needfix' ? HR.needsFixRequest(a) : true)  // 2.35.0 (R-37): the two cards' own lists  // 'every' and 'board' show everyone
      .filter(a => !f.school || a.school === f.school).filter(a => !f.grade || String(a.gradeNext) === f.grade).filter(a => !f.seniors || a.senior)
      .filter(a => !q || C.norm([a.name, a.email, a.school, a.notes].concat(HR.ANSWER_KEYS.map(k => a.row[k] || '')).join(' ')).indexOf(q) >= 0);
    const k = (u.hSort && u.hSort.k) || 'applied', dir = (u.hSort && u.hSort.dir) || 1;
    const val = { applied: a => a.appliedAt || '9', name: a => a.name.toLowerCase(), score: a => a.shown === null ? -1 : a.shown, stage: a => C.HIRING_STAGES.indexOf(a.stage), refs: a => a.refsBack }[k] || (a => a.appliedAt);
    return l.sort((a, b) => { const x = val(a), y = val(b); return (x < y ? -1 : x > y ? 1 : 0) * dir || a.key.localeCompare(b.key); });
  },
  render() {
    if (App.ui.hPaper && App.HM.byKey[App.ui.hPaper]) return this.paper(App.ui.hPaper);
    const H = App.HM, u = App.ui, v = u.hView || 'all', f = u.hf || {}, sel = App.tmp.hSel || {}, list = this.list();
    if (!u.hKey || !H.byKey[u.hKey] || !list.some(x => x.key === u.hKey)) u.hKey = list[0] ? list[0].key : '';  // the card always shows someone in the list
    // 2.90.0 (R-118 slice 7, 2319): To score sits after In play whenever someone waits (it showed only when a card opened it).
    const toScore = C.hiringToScore(H).length;
    const segs = [['board', 'Board'], ['all', 'In play']].concat(toScore || v === 'unscored' ? [['unscored', 'To score']] : []).concat([['queue', 'Queue'], ['fix', 'Rule problems'], ['interviews', 'Interviews'], ['closed', 'Closed'], ['every', 'Everyone']]).concat(v === 'overdue' ? [['overdue', 'Fix overdue']] : v === 'loose' ? [['loose', 'Loose ends']] : v === 'needfix' ? [['needfix', 'Need a fix request']] : []);
    const cnt = { all: H.applicants.filter(a => !a.closed).length, queue: H.queue.length, fix: H.applicants.filter(HR.hasProblem).length,
      interviews: H.applicants.filter(a => ['Invited', 'Booked', 'Interviewed'].indexOf(a.stage) >= 0).length, closed: H.applicants.filter(a => a.closed).length, every: H.applicants.length, board: H.applicants.length, unscored: toScore, overdue: H.applicants.filter(a => a.fixOverdue).length, needfix: H.applicants.filter(HR.needsFixRequest).length, loose: H.applicants.filter(a => a.looseEnds.length).length };
    const th = (k, label, num) => { const on = ((u.hSort && u.hSort.k) || 'applied') === k, dir = (u.hSort && u.hSort.dir) || 1;
      return '<th class="' + (num ? 'num ' : '') + 'sortable' + (on ? ' on' : '') + '" aria-sort="' + (on ? (dir > 0 ? 'ascending' : 'descending') : 'none') + '"><button class="th-btn" data-act="hSort" data-k="' + esc(k) + '" data-fid="hsort-' + esc(k) + '">' + esc(label) + (on ? (dir > 0 ? ' ▲' : ' ▼') : '') + '</button></th>'; };
    const rows = list.map(a => {
      const refs = a.refsLive.map(r => '<i class="h-dot ' + (HR.TIMER_CLS[r.timer.level] || '') + '" title="' + esc(r.name + ': ' + r.timer.text) + '"></i>').join('');
      return '<tr class="pick' + (u.hKey === a.key ? ' sel' : '') + (sel[a.key] ? ' chk' : '') + '" data-act="hPick" data-key="' + esc(a.key) + '" data-dbl="openApp" data-dbl-tip="open the application">' +
        '<td class="cb" data-act="none"><label class="cbx"><input type="checkbox" data-change="hSel" data-key="' + esc(a.key) + '" data-fid="hsel-' + esc(a.key) + '"' + (sel[a.key] ? ' checked' : '') + ' aria-label="Select ' + esc(a.name) + '"></label></td>' +
        '<td class="h-c-name"><button class="namebtn" data-act="hPick" data-key="' + esc(a.key) + '"><b>' + esc(a.name) + '</b></button>' + (a.senior ? ' ' + tag('Senior', 'note') : '') + HR.priorTag(a) +
          '<div class="muted h-sub" style="font-size:13px" title="' + esc([HR.campus(a.school), HR.gradeTxt(a)].filter(Boolean).join(' · ')) + '">' + esc([HR.campus(a.school), HR.gradeTxt(a)].filter(Boolean).join(' · ')) + '</div></td>' +  // backlog B-13 (HI-4): one line, cut with … (whole on pointing)
        '<td class="num">' + (a.stage === 'Eligible' ? '<b>#' + a.queuePos + '</b><div class="muted" style="font-size:12px">' : '<div>') + esc(a.appliedAt ? C.fmtDate(a.appliedAt) : '—') + '</div></td>' +
        '<td>' + HR.stageTag(a) + (['Interviewed', 'Offer', 'Waitlist', 'Accepted'].indexOf(a.stage) >= 0 && a.missing.length ? ' ' + tag('Scorecard not finished', 'warn') : '') + (a.looseEnds.length ? ' ' + tag('Loose ends', 'bad') : '') + (a.seniorTwins.length ? ' ' + tag('2nd senior from school', 'warn') : '') + (a.fixOverdue ? ' ' + tag('Fix overdue', 'bad') : '') + (a.reason && a.closed ? '<div class="muted" style="font-size:12px">' + esc(a.reason) + '</div>' : '') + '</td>' +
        '<td>' + HR.rulesTag(a) + '</td>' +
        '<td class="num">' + HR.scoreCell(a) + '</td>' +
        '<td><span class="h-dots">' + refs + '</span><div class="muted" style="font-size:12px">' + a.refsBack + '/' + a.refsLive.length + ' back</div></td>' +
        '<td>' + (a.slot ? esc(C.fmtDate(a.slot.date)) + '<div class="muted" style="font-size:12px">' + esc(C.fmtTime(a.slot.start)) + '</div>' : '<span class="muted">—</span>') + '</td></tr>';
    }).join('');
    const chosen = Object.keys(sel).filter(k => sel[k] && H.byKey[k]);
    const schools = Array.from(new Set(H.applicants.map(a => a.school).filter(Boolean)));
    const filters = '<div class="filters">' +
      '<label class="field inline">School<select class="sel sm" data-change="hFilter" data-k="school" data-fid="hf-school">' + opt('', 'All', f.school || '') + schools.map(s => opt(s, HR.campus(s), f.school || '')).join('') + '</select></label>' +
      '<label class="field inline">Grade next year<select class="sel sm" data-change="hFilter" data-k="grade" data-fid="hf-grade">' + opt('', 'All', f.grade || '') + ['10', '11', '12'].map(g => opt(g, g, f.grade || '')).join('') + '</select></label>' +
      '<label class="check"><input type="checkbox" data-change="hFilterChk" data-k="seniors"' + (f.seniors ? ' checked' : '') + '>Seniors only</label>' + FIND.box('applicants', 'an applicant') + '</div>';  // 2.59.0 (R-81)
    const queueNote = v === 'queue' ? '<div class="note info" style="margin:0 0 12px">First come, first served: the queue is in the order they applied. ' + (H.opt.limit !== null ? 'You are interviewing ' + H.interviewing + ' of your limit of ' + H.opt.limit + '. ' : '') +
      (H.queue.length ? (H.limitLeft === 0 ? '<span class="tag outline" data-limit-full title="Raise the limit in Settings › Hiring, or close someone’s interview, to invite more">Limit reached: nobody more to invite</span>' :  // 2.83.1 (Fix now #16, HH-10): says why, instead of a grey button
        '<button class="btn xs primary" data-act="hInviteNext" data-n="' + Math.max(1, Math.min(H.queue.length, H.limitLeft === null ? 3 : H.limitLeft || 0)) + '">Invite the next ' + Math.max(1, Math.min(H.queue.length, H.limitLeft === null ? 3 : H.limitLeft || 1)) + '…</button>') : '') + '</div>' : '';
    const bulk = chosen.length ? '<div class="bulkbar" role="region" aria-label="Selected applicants"><b>' + plural(chosen.length, 'applicant') + ' selected</b>' +
      '<button class="btn xs" data-act="hCompose" data-kind="fix">Fix request…</button><button class="btn xs primary" data-act="hCompose" data-kind="invite">Invite to interview…</button>' +
      '<button class="btn xs" data-act="hCompose" data-kind="custom">' + icon('mail') + 'Email…</button><button class="btn xs" data-act="hStageBulk" data-v="Eligible">To the queue</button>' +
      '<button class="btn xs" data-act="hStageBulk" data-v="Offer">Offer</button><button class="btn xs" data-act="hStageBulk" data-v="Waitlist">Waitlist</button>' +
      '<button class="btn xs" data-act="hNotSelected">Not selected…</button><button class="btn xs ghost" data-act="hSelNone">Clear selection</button></div>' : '';
    const allShown = list.length && list.every(a => sel[a.key]);
    if (v === 'board') return '<div class="page-head"><h1 class="page-title">Applicants</h1><div class="seg" role="group" aria-label="Show">' + segs.map(([k, l]) => '<button class="' + (v === k ? 'on' : '') + '" data-act="hView" data-v="' + esc(k) + '">' + l + ' <span class="faint">' + cnt[k] + '</span></button>').join('') + '</div>' +
      '<span class="grow"></span><button class="btn sm" data-act="hSync">' + icon('refresh') + 'Sync forms</button></div>' +
      '<section class="panel"><div class="panel-b" style="padding-top:12px">' + filters + '<p class="muted" style="margin:8px 0 0;font-size:13px">Drag a card to another column to change its stage. Click a card to open the application. Booked comes from the sign-up form, so cards can’t be dragged there.</p></div>' + this.board(list) + '</section>';
    return '<div class="page-head"><h1 class="page-title">Applicants</h1><div class="seg" role="group" aria-label="Show">' + segs.map(([k, l]) => '<button class="' + (v === k ? 'on' : '') + '" data-act="hView" data-v="' + esc(k) + '">' + l + ' <span class="faint">' + cnt[k] + '</span></button>').join('') + '</div>' +
      '<span class="grow"></span><button class="btn sm" data-act="hSync">' + icon('refresh') + 'Sync forms</button></div>' +
      // 2.90.0 (R-118 slice 7, 5-second test, 2323): To score leads with the one to score and its blue button (the card's Open application is outlined then).
      (() => { const a = v === 'unscored' && H.byKey[u.hKey]; return a && a.missing.length ? '<div class="note warn row h-score-lead" data-score-lead><span class="grow"><b>' + plural(list.length, 'scorecard') + ' to finish.</b> ' + esc(a.name) + ': ' + esc(a.missing.join(', ')) + ' not scored yet.</span>' +
        '<button class="btn primary" data-act="hPaperOpen" data-key="' + esc(a.key) + '">' + icon('doc') + 'Score ' + esc(a.first) + '’s application</button></div>' : ''; })() +
      '<div class="split"><section class="panel col-main" style="flex:1.6 1 640px"><div class="panel-b" style="padding-top:12px">' + queueNote +
        // 2.95.1 (R-118 step 6 release 4b, 2419): Closed and Everyone say in one line what they hold and that the work is elsewhere
        (v === 'closed' ? '<p class="h-view-lead" data-h-view-lead style="margin:0 0 12px"><b>' + plural(list.length, 'applicant') + ' closed:</b> withdrew, declined or not selected. Nothing to do here; pick one to see why.</p>' :
          v === 'every' ? '<p class="h-view-lead" data-h-view-lead style="margin:0 0 12px"><b>Every application this season (' + list.length + ').</b> Pick one to read it; the work is on In play, To score and Queue.</p>' : '') +
        (v === 'overdue' && list.length && !App.readOnly() ? '<div class="note warn row" data-overdue-bar><span>' + plural(list.length, 'applicant') + ' past the fix date. Mark them Not selected, or give them more time (nothing is emailed: send the fix request again if they should know).</span><span class="grow"></span><button class="btn xs primary" data-act="hFixMore" data-keys="' + esc(list.map(a => a.key).join(',')) + '">' + (list.length > 1 ? '3 more school days for all ' + list.length : 'Give 3 more school days') + '</button></div>' : '') +  // 2.35.0 (R-37, 1011)
        filters + bulk + '</div>' +
      (HR.narrow(560) ? this.phoneCards(list, sel) : '<div class="scroll-x" data-keep="happ" data-find-scope="applicants"><table class="tbl h-tbl"><thead><tr><th class="cb"><label class="cbx"><input type="checkbox" data-change="hSelAll" data-fid="hSelAll"' + (allShown ? ' checked' : '') + ' aria-label="Select every applicant shown"></label></th>' +
        th('name', 'Applicant') + th('applied', 'Applied', 1) + th('stage', 'Stage') + '<th>Rules</th>' + th('score', 'Score', 1) + th('refs', 'References') + '<th>Interview</th></tr></thead><tbody>' +
        (rows || '<tr><td colspan="8" class="empty">' + (H.applicants.length ? 'Nobody here.' : 'No applications yet. Build the application form on Season, then Sync forms.') + '</td></tr>') + '</tbody></table></div>') +
      '<div class="panel-b muted" style="font-size:13px;padding-top:8px">Score = weighted average of the criteria rated so far (n/8 shows how many); it shows once you rate something yourself. Dots: one per reference: green back, blue waiting, amber waiting long, red time to chase, hollow not sent.</div></section>' +
      '<div class="col-side">' + (u.hKey ? this.card(u.hKey) : '<section class="panel empty">Pick an applicant.</section>') + '</div></div>';
  },
  /** 2.19.0 (R-10, decision 559): on a phone, one card per applicant instead of a table that scrolls sideways. */
  phoneCards(list, sel) {
    const u = App.ui;
    if (!list.length) return '<div class="panel-b empty">' + (App.HM.applicants.length ? 'Nobody here.' : 'No applications yet. Build the application form on Season, then Sync forms.') + '</div>';
    const sk = (u.hSort && u.hSort.k) || 'applied', all = list.length && list.every(a => sel[a.key]);
    const head = '<div class="h-pcards-h"><label class="check"><input type="checkbox" data-change="hSelAll" data-fid="hSelAll"' + (all ? ' checked' : '') + '>Select all shown</label>' +
      '<label class="field inline">Sort<select class="sel sm" data-change="hSortPick" data-fid="hSortPick">' + [['applied', 'Applied'], ['name', 'Name'], ['stage', 'Stage'], ['score', 'Score'], ['refs', 'References']].map(([k, l]) => opt(k, l, sk)).join('') + '</select></label></div>';
    return head + '<div class="h-pcards" data-find-scope="applicants">' + list.map(a => '<div data-find-row="1" class="h-pcard' + (u.hKey === a.key ? ' sel' : '') + (sel[a.key] ? ' chk' : '') + '" data-act="hPick" data-key="' + esc(a.key) + '" data-dbl="openApp" data-dbl-tip="open the application">' +
      '<label class="cbx" data-act="none"><input type="checkbox" data-change="hSel" data-key="' + esc(a.key) + '" data-fid="hsel-' + esc(a.key) + '"' + (sel[a.key] ? ' checked' : '') + ' aria-label="Select ' + esc(a.name) + '"></label>' +
      '<div class="h-pc-main"><button class="namebtn" data-act="hPick" data-key="' + esc(a.key) + '"><b>' + esc(a.name) + '</b></button>' + (a.senior ? ' ' + tag('Senior', 'note') : '') +
        '<div class="muted" style="font-size:13px">' + esc([HR.campus(a.school), HR.gradeTxt(a), a.appliedAt ? 'applied ' + C.fmtDate(a.appliedAt) : ''].filter(Boolean).join(' · ')) + '</div>' +
        '<div class="h-pc-tags">' + HR.stageTag(a) + a.issues.map(i => ' ' + tag(C.issueShort(i), i.fix ? 'warn' : 'bad')).join('') + (a.fixOverdue ? ' ' + tag('Fix overdue', 'bad') : '') + '</div>' +
        (a.slot ? '<div class="muted" style="font-size:13px">Interview ' + esc(C.fmtDate(a.slot.date) + ' ' + C.fmtTime(a.slot.start)) + '</div>' : '') + '</div>' +
      '<div class="h-pc-score">' + HR.scoreCell(a) + '</div></div>').join('') + '</div>';
  },
  card(k) {
    const H = App.HM, a = H.byKey[k], ro = App.ui.hView === 'closed' || App.ui.hView === 'every';
    const answers = '<div class="h-peek">' + (String(a.row.Motivation || '').trim() ? '<div class="lbl" style="margin-bottom:4px">Why PiRaiders</div><div class="h-peek-t">' + esc(a.row.Motivation) + '</div>' : '') +
      '<button class="btn sm" data-act="hPaperOpen" data-key="' + esc(k) + '">' + icon('doc') + 'Read the full application</button></div>';
    return '<section class="panel person"><div class="panel-h"><div style="min-width:0;flex:1"><div style="font-size:20px;font-weight:700">' + esc(a.name) + (a.senior ? ' ' + tag('Senior next year', 'note') : '') + '</div>' +
      '<div class="muted" style="font-size:13px">' + esc([HR.campus(a.school), HR.gradeTxt(a), a.appliedAt ? 'applied ' + C.fmtDate(a.appliedAt) + ' ' + C.fmtTime(a.appliedAt) : ''].filter(Boolean).join(' · ')) + '</div></div>' +
      // R-45 part 2 (3736): on Closed and Everyone the card reads as read-only: Open application outlined, the scorecard folded
      '<button class="btn sm' + ((App.ui.hView === 'unscored' && a.missing.length) || ro ? '' : ' primary') + '" data-act="hPaperOpen" data-key="' + esc(k) + '">' + icon('doc') + 'Open application</button></div>' +
      '<div class="panel-b stack" style="gap:12px">' + HR.markup(a, { email: true, foldScore: ro }) + answers + '</div></section>';
  },
  /** The season as a board: a column per stage, a card per applicant (like Breezy's pipeline). */
  board(list) {
    const H = App.HM, used = s => list.some(a => a.stage === s);
    // 2.105.1 (B-04): Offer and Waitlist always show, so a card can be dragged there before anyone is in them
    const cols = ['Applied', 'Needs fix', 'Eligible', 'Invited', 'Booked', 'Interviewed', 'Offer', 'Waitlist'].concat(['Accepted', 'Declined', 'On roster'].filter(used)).concat(['Not selected', 'Withdrew']);
    const card = a => '<button class="h-bc" data-find-row="1" draggable="true" data-drag="' + esc(a.key) + '" data-act="hPaperOpen" data-key="' + esc(a.key) + '">' +
      '<span><b>' + esc(a.name) + '</b>' + (a.senior ? ' ' + tag('Senior', 'note') : '') + HR.priorTag(a) + '</span><span class="muted">' + esc([HR.campus(a.school), HR.gradeTxt(a)].filter(Boolean).join(' · ')) + '</span>' +
      '<span class="h-bc-f">' + (a.issues.length && !a.closed ? tag(plural(a.issues.length, 'problem'), a.issues.some(i => !i.fix) ? 'bad' : 'warn') : '') + (a.stage === 'Eligible' ? '<span class="muted">#' + a.queuePos + '</span>' : '') +
        (a.slot ? '<span class="muted">' + esc(C.fmtDate(a.slot.date)) + '</span>' : '') + (a.shown !== null && a.shown !== undefined ? '<b class="tnum">' + HR.pct(a.shown) + '</b>' : '') + '</span></button>';
    return '<div class="scroll-x"><div class="h-board" data-find-scope="applicants">' + cols.map(st => { const here = list.filter(a => a.stage === st);
      return '<div class="h-bcol' + (st === 'Booked' ? ' nodrop' : '') + '"' + (st === 'Booked' ? '' : ' data-drop="hStage" data-stage="' + esc(st) + '"') + '><div class="h-bcol-h">' + HR.stageTag({ stage: st }) + '<span class="faint tnum">' + here.length + '</span></div>' + here.map(card).join('') + '</div>'; }).join('') + '</div></div>';
  },
  /** The application as a sheet of paper, with your marks beside it (stage, scorecard, notes). */
  paper(k) {
    const H = App.HM, a = H.byKey[k], r = a.row;
    // [ and ] follow what you came from: on the Board, column by column, and closed students only among themselves.
    const list = App.ui.hView === 'board' ? this.list().filter(x => x.closed === a.closed).sort((x, y) => C.HIRING_STAGES.indexOf(x.stage) - C.HIRING_STAGES.indexOf(y.stage) || String(x.appliedAt).localeCompare(String(y.appliedAt)) || x.key.localeCompare(y.key)) : this.list();
    const out = App.tmp.hFindOut || {}, shown = list.filter(x => x.key === k || !out[x.key]);  // 2.105.1 (B-04): only who Find showed
    const i = shown.findIndex(x => x.key === k);
    const prev = i > 0 ? shown[i - 1] : null, next = i >= 0 && i < shown.length - 1 ? shown[i + 1] : null;
    const spec = C.hiringFormSpec({ season: H.season, staffDomain: H.opt.staffDomain });
    const issueFor = key => a.issues.filter(x => (/^Ref 1/.test(key) && /^ref1|^ref-same/.test(x.code)) || (/^Ref 2/.test(key) && /^ref2|^ref-same/.test(x.code)) || (key === 'Graduation Year' && x.code === 'grade'));
    const skip = { 'First Name': 1, 'Last Name': 1, 'Personal Email': 1, School: 1, 'Graduation Year': 1, 'Has Work Experience': 1, _refConfirm: 1 };
    const sections = []; let cur = null;
    spec.forEach(q => {
      if (q.page) { cur = { title: q.page, qs: [] }; sections.push(cur); return; }
      if (!cur || skip[q.key]) return;
      if (q.key === 'Work Experience' && /^no$/i.test(String(r['Has Work Experience'] || ''))) return;
      cur.qs.push(q);
    });
    const ans = (q) => {
      const v = String(r[q.key] === undefined ? '' : r[q.key]).trim();
      const body = !v ? '<span class="h-blank">No answer</span>' : q.key === 'Portfolio' && /^https:\/\//.test(v) ? '<a href="' + esc(v) + '" target="_blank" rel="noopener">' + esc(v) + '</a>' : esc(v);
      const bad = issueFor(q.key).map(x => '<div class="h-flag">' + icon('warn', 'ico-sm') + esc(x.text) + '</div>').join('');
      return '<div class="h-q"><div class="h-q-t">' + esc(q.title.replace(/ \(ends in @[^)]+\)/, '')) + '</div><div class="h-q-a">' + body + '</div>' + bad + HR.margin(a, q.key) + '</div>';
    };
    const other = String(r['Other Answers'] || '').trim();
    // References read best as a small table: who, how they know the student, their email, and any rule problem under it.
    const refTable = '<table class="h-paper-refs"><thead><tr><th></th><th>Name</th><th>How they know them</th><th>Email</th></tr></thead><tbody>' + [1, 2].map(n =>
      '<tr><th>' + n + '</th><td>' + esc(r['Ref ' + n + ' Name'] || '—') + '</td><td>' + esc(r['Ref ' + n + ' Relationship'] || '—') + '</td><td>' + esc(r['Ref ' + n + ' Email'] || '—') + '</td></tr>' +
      (issueFor('Ref ' + n).length ? '<tr><td></td><td colspan="3">' + issueFor('Ref ' + n).map(x => '<div class="h-flag">' + icon('warn', 'ico-sm') + esc(x.text) + '</div>').join('') + '</td></tr>' : '')).join('') + '</tbody></table>' +
      '<div class="h-q" style="border:0">' + HR.margin(a, 'References') + '</div>';
    const sheet = '<article class="h-paper" aria-label="Application from ' + esc(a.name) + '">' +
      '<header class="h-paper-h"><div class="h-paper-k">PiRaiders application · hiring for ' + esc(a.row['Hiring For'] || H.forYear) + '</div><h2>' + esc(a.name) + '</h2>' +
        '<dl class="h-paper-meta"><div><dt>School</dt><dd>' + esc(HR.campus(a.school) || '—') + '</dd></div><div><dt>Graduates</dt><dd>' + esc(a.grad || '—') + (a.gradeNext ? ' (grade ' + a.gradeNext + ' next year)' : '') + '</dd></div>' +
        '<div><dt>Applied</dt><dd>' + esc(a.appliedAt ? C.fmtDate(a.appliedAt, { year: true }) + ', ' + C.fmtTime(a.appliedAt) : '—') + '</dd></div><div><dt>School email</dt><dd>' + esc(a.email || '—') + '</dd></div>' +
        '<div><dt>Work experience</dt><dd>' + esc(r['Has Work Experience'] || '—') + '</dd></div></dl>' +
        issueFor('Graduation Year').map(x => '<div class="h-flag">' + icon('warn', 'ico-sm') + esc(x.text) + '</div>').join('') + '</header>' +
      sections.filter(s => s.qs.length).map(s => '<section class="h-paper-s"><h3>' + esc(s.title) + '</h3>' + (s.title === 'References' ? refTable : s.qs.map(ans).join('')) + '</section>').join('') +
      (other ? '<section class="h-paper-s"><h3>Other answers</h3><div class="h-q"><div class="h-q-a">' + esc(other) + '</div></div></section>' : '') + '</article>';
    const bar = '<div class="h-paper-bar"><button class="btn sm" data-act="hPaperClose">' + icon('left') + 'Back to the list</button>' +
      '<span class="muted tnum" style="font-size:13px">' + (i >= 0 ? (i + 1) + ' of ' + shown.length + (shown.length < list.length ? ' that Find shows' : ' in this list') : 'Not in the current list') + '</span><span class="grow"></span>' +
      '<button class="btn sm" data-act="hPaperGo" data-key="' + (prev ? prev.key : '') + '"' + (prev ? '' : ' disabled') + ' title="Previous ([)">' + icon('left') + (prev ? esc(prev.first) : 'Previous') + '</button>' +
      '<button class="btn sm" data-act="hPaperGo" data-key="' + (next ? next.key : '') + '"' + (next ? '' : ' disabled') + ' title="Next (])">' + (next ? esc(next.first) : 'Next') + icon('right') + '</button>' +
      '<button class="btn sm" data-act="hPrint">' + icon('print') + 'Print</button></div>';
    // 2.8.0: the interview sheet: the questions in large type, rated right under each one, beside a short summary of the application.
    const iv = App.ui.hPaperView === 'interview', seg = '<div class="seg h-paper-seg" role="group" aria-label="Show"><button class="' + (iv ? '' : 'on') + '" data-act="hPaperView" data-v="app">Application</button><button class="' + (iv ? 'on' : '') + '" data-act="hPaperView" data-v="interview">Interview sheet</button></div>';
    const glance = ['Availability', 'Activities', 'Transportation', 'Work Experience'].filter(key => String(r[key] || '').trim()).map(key => { const q = spec.find(x => x.key === key);
      return '<div class="h-q"><div class="h-q-t">' + esc(q ? q.title : key) + '</div><div class="h-q-a">' + esc(String(r[key]).trim()) + '</div></div>'; }).join('');
    const ivSheet = '<article class="h-paper h-iv" aria-label="Interview with ' + esc(a.name) + '">' +
      '<header class="h-paper-h"><div class="h-paper-k">PiRaiders interview · hiring for ' + esc(a.row['Hiring For'] || H.forYear) + '</div><h2>' + esc(a.name) + '</h2>' +
        '<dl class="h-paper-meta"><div><dt>School</dt><dd>' + esc(HR.campus(a.school) || '—') + '</dd></div><div><dt>Next year</dt><dd>' + esc(a.gradeNext ? 'Grade ' + a.gradeNext : '—') + '</dd></div>' +
        '<div><dt>Interview</dt><dd>' + esc(a.slot ? C.slotText(a.slot, { where: false }) : '—') + '</dd></div><div><dt>Room</dt><dd>' + esc(a.slot ? a.slot.room || a.slot.pref || '—' : '—') + '</dd></div></dl></header>' +
      '<section class="h-paper-s"><h3>Questions</h3>' + (H.activeCriteria.some(c => c.rated === C.RATED[1]) ? HR.markup(a, { slot: true, only: C.RATED[1] }) : '<p class="muted">No criteria are rated at the interview. Add questions in Settings › Hiring › Scorecard.</p>') + '</section>' +
      (glance ? '<section class="h-paper-s h-iv-glance"><h3>From the application</h3>' + glance + '</section>' : '') + '</article>';
    return '<div class="h-paper-wrap">' + bar.replace('<span class="grow"></span>', seg + '<span class="grow"></span>') + '<div class="h-paper-grid">' + (iv ? ivSheet : sheet) + '<aside class="h-mark panel"><div class="panel-b stack" style="gap:12px;padding-top:12px">' + HR.markup(a, iv ? { slot: true, hide: C.RATED[1] } : { slot: true }) + '</div></aside></div></div>';
  },
  after() { const el = $('[data-fid="hSelAll"]'), sel = App.tmp.hSel || {}; if (el) { const l = this.list(), n = l.filter(a => sel[a.key]).length; el.indeterminate = n > 0 && n < l.length; } }
};

/* ================================================================ Interviews */
Views['h-interviews'] = {
  render() {
    const H = App.HM, u = App.ui, v = u.iView || 'week', busy = HR.busy(), contacts = Store.rows('Hiring Contacts') || [];
    const slots = H.slots.filter(s => v === 'all' ? true : v === 'past' ? s.date < H.today : s.date >= H.today);
    const byDate = {}; slots.forEach(s => { (byDate[s.date] = byDate[s.date] || []).push(s); });
    const holds = C.roomHolds(H, contacts), holdBy = {}; holds.forEach(h => { holdBy[h.date + '|' + h.room] = h; });
    const open = H.slots.filter(s => s.status === 'Open' && s.start > H.now.slice(0, 16));  // 2.19.1 (QA): Move to… never offers a time already gone
    // 2.19.0 (R-10, decision 558): rows you read; the boxes for the one you pick sit in a side panel (under its row on a phone).
    const narrow = HR.narrow(HR.SIDE_W), sel = slots.some(s => s.key === u.iSlot) ? u.iSlot : '', gone = !sel && u.iSlot && H.slotByKey[u.iSlot];
    const editor = s => {
      const a = s.applicant ? H.byKey[s.applicant] : null, past = s.end && s.end <= H.now;
      const ok = C.roomsFor(App.M.settings, s.school, s.period), roomOpts = ok.concat(s.room && ok.indexOf(s.room) < 0 ? [s.room] : []);
      const hold = holdBy[s.date + '|' + s.room], off = s.status === 'Cancelled' ? ' disabled' : '';
      return '<div class="h-sedit" data-slot-edit="' + esc(s.key) + '">' +
        '<div class="h-sedit-h"><b>' + esc(a ? a.name : s.status === 'Cancelled' ? 'Cancelled slot' : 'Open slot') + '</b><span class="muted">' + esc(C.fmtDate(s.date, { year: true }) + (s.label ? ' · ' + s.label : '')) + '</span>' +
          '<button class="icon-btn sm" data-act="hSlotSel" data-key="" aria-label="Close">' + icon('x') + '</button></div>' +
        '<div class="h-sedit-g"><label class="field">Starts<input class="inp sm" type="time" value="' + esc(s.start.slice(11)) + '" data-change="hSlot" data-key="' + esc(s.key) + '" data-k="Start" data-fid="hs-st-' + esc(s.key) + '" aria-label="Start"' + off + '></label>' +
          '<label class="field">Ends<input class="inp sm" type="time" value="' + esc(s.end.slice(11)) + '" data-change="hSlot" data-key="' + esc(s.key) + '" data-k="End" data-fid="hs-en-' + esc(s.key) + '" aria-label="End"' + off + '></label>' +
          '<label class="field">Date<input class="inp sm" type="date" value="' + esc(s.date) + '" data-change="hSlot" data-key="' + esc(s.key) + '" data-k="Date" data-fid="hs-d-' + esc(s.key) + '" aria-label="Date"' + off + '></label></div>' +
        '<label class="field">Room<select class="sel sm" data-change="hSlot" data-key="' + esc(s.key) + '" data-k="Room" data-fid="hs-r-' + esc(s.key) + '" aria-label="Room"' + off + '>' + opt('', s.pref ? 'Student asked: ' + s.pref : 'Room not set', s.room) + roomOpts.map(r => opt(r, r, s.room)).join('') + '</select></label>' +
        '<label class="check" style="min-height:30px"><input type="checkbox" data-change="hSlotOk" data-key="' + esc(s.key) + '"' + (s.roomOk ? ' checked' : '') + (s.room && !off ? '' : ' disabled') + '>Room confirmed</label>' +
        '<div class="muted" style="font-size:13px">' + esc(HR.campus(s.school)) + (s.pref && s.pref !== s.room ? ' · asked for ' + esc(s.pref) : '') + (hold ? ' · heads-up to ' + esc(hold.names.join(', ')) : s.room && s.roomOk ? ' · no contact for this room' : '') + '</div>' +
        '<div class="row h-acts" style="margin-top:8px">' +
          (a && s.status === 'Booked' ? (past && a.stage === 'Booked' ? '<button class="btn xs primary" data-act="hInterviewed" data-key="' + esc(s.key) + '">Interviewed</button>' : '') +
            '<button class="btn xs" data-act="hCompose" data-kind="update" data-key="' + esc(a.key) + '">Email update…</button>' +
            (open.length ? '<select class="sel sm" data-change="hMove" data-key="' + esc(s.key) + '" aria-label="Move to another time" data-fid="hmv-' + esc(s.key) + '">' + opt('', 'Move to…', '') + open.filter(o => o.key !== s.key).map(o => opt(o.key, C.slotText(o), '')).join('') + '</select>' : '') : '') +
          (s.status !== 'Cancelled' ? '<button class="btn xs ghost danger" data-act="hSlotCancel" data-key="' + esc(s.key) + '">' + (a ? 'Cancel interview' : 'Cancel slot') + '</button>' : '<button class="btn xs ghost" data-act="hSlotReopen" data-key="' + esc(s.key) + '">Reopen</button>') + '</div></div>';
    };
    const days = Object.keys(byDate).sort().map(d => '<section class="panel" style="margin-bottom:12px" data-day="' + esc(d) + '" data-find-group="1"><div class="panel-h"><span style="font-weight:700;font-size:16px">' + esc(C.fmtDate(d, { year: true })) + '</span><span class="muted" style="font-size:13px">' +
      byDate[d].filter(s => s.status === 'Booked').length + ' booked, ' + byDate[d].filter(s => s.status === 'Open').length + ' open' + '</span></div><div class="scroll-x" data-find-scope="interviews"><table class="tbl h-slots h-slots-ro"><tbody>' +
      byDate[d].map(s => {
        const a = s.applicant ? H.byKey[s.applicant] : null, clash = C.slotClashes(s, App.M, busy, H.slots);
        const row = '<tr class="pick' + (s.status === 'Cancelled' ? ' h-cancel' : '') + (s.key === sel ? ' sel' : '') + '" data-slot-row="' + esc(s.key) + '" data-act="hSlotSel" data-key="' + esc(s.key) + '">' +
          '<td style="white-space:nowrap"><button class="namebtn" data-act="hSlotSel" data-key="' + esc(s.key) + '" aria-expanded="' + (s.key === sel) + '"><b>' + esc(s.start && s.end ? C.fmtRange(s.start, s.end) : 'No time') + '</b></button><div class="muted" style="font-size:12px">' + esc(s.label) + '</div></td>' +
          '<td>' + (a ? '<button class="namebtn" data-act="hOpen" data-key="' + esc(a.key) + '" data-dbl="openApp" data-v="interview" data-dbl-tip="open the interview sheet"><b>' + esc(a.name) + '</b></button><div class="muted" style="font-size:12px">' + esc(HR.gradeTxt(a)) + (s.reminded ? ' · reminder sent' : '') + '</div>' + (s.notes ? '<div class="muted" style="font-size:12px">' + esc(s.notes) + '</div>' : '') :
            s.start >= H.now && s.status === 'Open' && C.slotHold(H, s) ? '<span class="muted" style="font-size:13px">Not on the form: ' + esc(C.slotHold(H, s)) + '</span>' : '<span class="muted">—</span>') + '</td>' +
          '<td>' + esc(s.room || (s.pref ? s.pref + ' (asked)' : 'Room not set')) + '<div class="muted" style="font-size:12px">' + esc(HR.campus(s.school)) + '</div></td>' +
          '<td>' + (s.status === 'Cancelled' ? tag('Cancelled', 'outline') : s.status === 'Open' ? tag('Open', 'info') : tag('Booked', 'ok')) + (s.status === 'Booked' && !s.roomOk ? ' ' + tag('Confirm room', 'warn') : '') + (s.roomOff ? ' ' + tag('Not offered ' + (s.period ? 'at ' + s.period : 'then'), 'bad') : '') +
            clash.map(c => '<div>' + tag(c.text, c.kind === 'slot' ? 'warn' : 'bad') + '</div>').join('') + '</td></tr>';
        return row + (narrow && s.key === sel ? '<tr class="h-sedit-row"><td colspan="4">' + editor(s) + '</td></tr>' : '');
      }).join('') + '</tbody></table></div></section>').join('');
    const side = !narrow && v !== 'week' && days ? '<div class="col-side h-sedit-side">' + (sel ? '<section class="panel"><div class="panel-b" style="padding-top:12px">' + editor(H.slotByKey[sel]) + '</div></section>' :
      '<section class="panel empty">' + (gone ? 'The interview you picked is on ' + esc(C.fmtDate(gone.date)) + ' now. <button class="linkish" data-act="hIView" data-v="all">Show all</button>' : 'Pick an interview to change its time, room or status.') + '</section>') + '</div>' : '';
    const outlook = H.opt.busyUrl ? (App.tmp.hBusy ? esc(App.tmp.hBusy.message || '') : 'Reading your Outlook calendar…') : 'Add your published Outlook calendar in Settings › Hiring › Outlook and automation to see clashes with it.';
    // 2.90.0 (R-118 slice 7, 2312, 2318): Book interviews in three steps on top (DESIGN.md › A page in steps); the title row keeps the views, Find and Update invites.
    const pend = C.invitesPending(H, Store.work);
    return '<div class="ds h-book" data-book>' +
      '<div class="ds-head"><h1 class="ds-title">Interviews</h1><div class="seg" role="group" aria-label="Show">' + [['week', 'Week'], ['upcoming', 'List'], ['past', 'Past'], ['all', 'All']].map(([k, l]) => '<button class="' + (v === k ? 'on' : '') + '" data-act="hIView" data-v="' + esc(k) + '">' + l + '</button>').join('') + '</div>' +
        '<span class="grow"></span>' + (v === 'week' ? '' : FIND.box('interviews', 'an applicant or room')) +
        // 2.90.0 (5-second test, 2323): invite changes owed are a small amber note in the title row (a full-width one under or over the steps read as the screen's next step)
        (pend.total ? '<div class="note warn row h-book-owed" data-invites-owed title="' + esc((pend.slots.length ? plural(pend.slots.length, 'interview') + (pend.holds ? ' and ' : '') : '') + (pend.holds ? plural(pend.holds, 'room heads-up') : '') + ' changed since the last invites went out. Students and staff see the old details until you send them.') + '"><span><b>' + plural(pend.total, 'invite change') + ' not sent yet</b>' + (Store.pending.size ? ' · save first' : '') + '</span>' +
          '<button class="btn" data-act="hCalendar"' + (Store.pending.size ? ' disabled' : '') + '>' + icon('cal') + 'Update invites</button></div>' :
          '<button class="btn" data-act="hCalendar" title="Send or update the calendar invites now">' + icon('cal') + 'Update invites</button>') + '</div>' +
      this.book(H) +
      // R-45 part 2 (3735): the Outlook note folds under How invites go out; it opens by itself when Outlook couldn't be read
      '<details class="set-how h-book-out" data-outlook data-det="h-outlook" style="margin:0"' + (HR.det('h-outlook') || (App.tmp.hBusy && /^Couldn’t/.test(App.tmp.hBusy.message || '')) ? ' open' : '') + '><summary>How invites go out</summary><p class="ds-2" style="margin:0"><b>Outlook:</b> ' + outlook + ' ' + (H.opt.inviteTo ? 'Invites go to ' + esc(H.opt.inviteTo) + '.' : 'Set your Outlook address in Settings › Hiring › Outlook and automation so bookings reach your calendar.') + ' Changed a time or room? Save, then Update invites sends it to you, the student and the room’s staff; bookings on the form send their own.</p></details>' +
      (v === 'week' ? this.week(H, busy) : !days ? '<section class="panel empty">' + (H.slots.length ? 'Nothing here.' : 'No interview slots yet. Add slots, then build the sign-up form.') + '</section>' :
        side ? '<div class="split"><div class="col-main" style="flex:1.6 1 560px">' + days + '</div>' + side + '</div>' :
        (gone ? '<div class="note">The interview you picked is on ' + esc(C.fmtDate(gone.date)) + ' now. <button class="linkish" data-act="hIView" data-v="all">Show all</button></div>' : '') + '<div class="stack">' + days + '</div>') + '</div>';
  },
  /** 2.90.0 (R-118 slice 7, 2313): what the three steps need to know; the step that's next is core's rule (C.bookingStep). */
  bookState(H) {
    const form = HR.form('interview'), all = C.bookableSlots(H);
    const unsaved = all.filter(s => { const p = Store.pending.get('Interview Slots\u0001' + s.key); return !!p && !p.before; }).length;  // a new slot, not an edited one (2.83.1, HH-8): not on the form yet
    const ahead = H.slots.filter(s => s.date >= H.today), queue = H.queue.length, left = H.limitLeft;
    const n = Math.max(1, Math.min(queue, left === null ? 3 : left || 0));
    const step = C.bookingStep({ form: !!form, open: all.length, unsaved, queue, limitLeft: left });
    return { form, url: HR.link(form), all, unsaved, onForm: all.length - unsaved, open: ahead.filter(s => s.status === 'Open').length, booked: ahead.filter(s => s.status === 'Booked').length, queue, left, n, step };
  },
  /** The three step cards: Add slots · Sign-up form · Invite (the Tell people look, `.tell-step`). */
  book(H) {
    const b = this.bookState(H), ro = App.readOnly(), roWhy = ro ? ' disabled title="This school year is closed"' : '';
    const btn = (step, act, label, attrs, ico) => '<button class="btn' + (b.step === step && !ro ? ' primary' : '') + '" data-act="' + esc(act) + '"' + (attrs || '') + (ro ? roWhy : '') + '>' + (ico ? icon(ico) : '') + esc(label) + '</button>';
    const card = (k, label, n, st, bx) => '<div class="tell-step' + (b.step === k ? ' now' : '') + '" data-book-step="' + esc(k) + '"><div class="tell-step-h h-book-h"><span class="tell-n" aria-hidden="true">' + n + '</span><span class="tell-step-t">' + esc(label) + '</span>' + (b.step === k ? '<span class="tell-next">Next</span>' : '') + '</div>' +
      '<div class="row tell-st">' + st + '</div><div class="row tell-btns">' + bx + '</div></div>';
    const st1 = (b.open ? tag(b.open + ' open ahead', 'outline') : tag('No open slots ahead', 'warn')) + (b.booked ? tag(b.booked + ' booked', 'ok') : '');
    const st2 = !b.form ? tag('Not built yet', 'warn') : '<span class="muted ds-2" data-form-times>' + plural(b.onForm, 'time') + ' on the form now (open slots at least ' + H.opt.notice + ' hours away)' + (b.unsaved ? '; ' + plural(b.unsaved, 'new slot') + ' not on it yet' : '') + '.</span>';
    const b2 = !b.form ? btn('form', 'hBuildForm', 'Build the sign-up form', ' data-kind="interview"') :
      (b.unsaved ? btn('form', 'hBookRefresh', 'Save and refresh times', ' title="Saves your edits, then puts the open times on the sign-up form"', 'refresh') : btn('form', 'hBookRefresh', 'Refresh times', ' title="Put the open times on the sign-up form"', 'refresh')) +
      (b.url ? '<a class="btn" href="' + esc(b.url) + '" target="_blank" rel="noopener">Open</a><button class="btn" data-act="copyText" data-text="' + esc(b.url) + '" data-label="Sign-up link">' + icon('copy') + 'Copy link</button>' : '');
    const why = !b.queue ? 'Nobody in the queue.' : b.left === 0 ? 'Limit reached: raise it in Settings › Hiring, or close someone’s interview.' : !b.form ? 'Build the sign-up form first.' : '';
    const st3 = tag(plural(b.queue, 'applicant') + ' in the queue', b.queue ? 'info' : 'outline') + (H.opt.limit !== null ? tag('Interviewing ' + H.interviewing + ' of ' + H.opt.limit, b.left === 0 ? 'warn' : 'outline') : '');
    const b3 = (why ? '<button class="btn" disabled data-act="hInviteNext" title="' + esc(why) + '">' + icon('mail') + 'Invite…</button><span class="muted ds-2" data-book-why>' + esc(why) + '</span>' :
      btn('invite', 'hInviteNext', 'Invite the next ' + b.n + '…', ' data-n="' + esc(b.n) + '"', 'mail')) + '<button class="linkish" data-act="hGo" data-tab="h-applicants" data-v="queue">Open the queue</button>';
    return '<div class="tell-steps h-book-steps">' + card('slots', 'Add slots', 1, st1, btn('slots', 'hAddSlots', 'Add slots…', '', 'plus')) + card('form', 'Sign-up form', 2, st2, b2) + card('invite', 'Invite', 3, st3, b3) + '</div>';
  },
  /** A week at a glance: days across, your interview times down, one chip per slot. */
  week(H, busy) {
    const u = App.ui, mon = HR.monday(u.iWeek && C.isDate(u.iWeek) ? u.iWeek : H.today);
    let days = [0, 1, 2, 3, 4].map(i => C.addDays(mon, i));
    const inWeek = H.slots.filter(s => s.date >= mon && s.date <= C.addDays(mon, 6));
    [5, 6].forEach(i => { const d = C.addDays(mon, i); if (inWeek.some(s => s.date === d)) days.push(d); });
    const names = H.periods.map(p => p.name), rowOf = s => names.indexOf(s.period) >= 0 ? s.period : 'Other times';
    const rows = H.periods.map(p => ({ name: p.name, sub: HR.trange(p.start, p.end) })).concat(inWeek.some(s => rowOf(s) === 'Other times') ? [{ name: 'Other times', sub: '' }] : []);
    const later = H.slots.filter(s => s.date > C.addDays(mon, 6) && s.status !== 'Cancelled')[0], earlier = H.slots.filter(s => s.date < mon && s.status !== 'Cancelled').slice(-1)[0];
    const chip = s => {
      const a = s.applicant && s.status === 'Booked' ? H.byKey[s.applicant] : null, clash = C.slotClashes(s, App.M, busy, H.slots);
      const flags = (s.status === 'Booked' && !s.roomOk ? '<i class="h-dotf warn" title="Room not confirmed"></i>' : '') + (s.roomOff ? '<i class="h-dotf bad" title="Room not offered at this time"></i>' : '') + (clash.length ? '<i class="h-dotf bad" title="' + esc(clash.map(c => c.text).join('; ')) + '"></i>' : '');
      const hold = s.status === 'Open' && s.start >= H.now ? C.slotHold(H, s) : '';
      return '<button class="h-cs ' + (s.status === 'Booked' ? 'st-b' : s.status === 'Cancelled' ? 'st-c' : hold ? 'st-o st-h' : 'st-o') + '" data-act="hSlotPop" data-key="' + esc(s.key) + '"' + (a ? ' data-app="' + esc(a.key) + '" data-dbl="openApp" data-v="interview" data-dbl-tip="open the interview sheet"' : '') + (hold ? ' title="Not on the sign-up form: ' + esc(hold) + '"' : '') + '>' +
        '<span class="h-cs-t tnum">' + esc(C.fmtTime(s.start)) + flags + '</span><span class="h-cs-n">' + (a ? esc(a.first + ' ' + (a.last ? a.last.charAt(0) + '.' : '')) : s.status === 'Cancelled' ? 'Cancelled' : 'Open') + '</span>' +
        '<span class="h-cs-r">' + esc(s.where ? s.where : HR.campus(s.school)) + '</span></button>';
    };
    const head = '<div class="h-wk-nav"><button class="icon-btn sm" data-act="hWeek" data-d="-7" aria-label="Previous week">' + icon('left') + '</button><b>' + esc(C.fmtDate(mon, { weekday: false })) + ' – ' + esc(C.fmtDate(days[days.length - 1], { weekday: false, year: true })) + '</b>' +
      '<button class="icon-btn sm" data-act="hWeek" data-d="7" aria-label="Next week">' + icon('right') + '</button><button class="btn xs" data-act="hWeek" data-to="' + HR.monday(H.today) + '">This week</button>' +
      (earlier ? '<button class="btn xs ghost" data-act="hWeek" data-to="' + HR.monday(earlier.date) + '">' + icon('left') + 'Earlier slots</button>' : '') + (later ? '<button class="btn xs ghost" data-act="hWeek" data-to="' + HR.monday(later.date) + '">Next slots ' + esc(C.fmtDate(later.date, { weekday: false })) + icon('right') + '</button>' : '') +
      '<span class="grow"></span><span class="h-legend"><span><i class="h-cs-k st-b"></i>Booked</span><span><i class="h-cs-k st-o"></i>Open</span><span><i class="h-cs-k st-h"></i>Not on the form yet</span><span><i class="h-dotf warn"></i>Room to confirm</span><span><i class="h-dotf bad"></i>Clash or room not offered</span></span></div>';
    const grid = '<div class="h-wk" style="--days:' + days.length + '"><div class="h-wk-c h-wk-corner"></div>' + days.map(d => {
      const n = inWeek.filter(s => s.date === d && s.status === 'Booked').length;
      return '<div class="h-wk-c h-wk-day' + (d === H.today ? ' today' : '') + '"><b>' + esc(C.fmtDate(d, { weekday: true }).split(' ')[0]) + '</b> ' + esc(C.fmtDate(d, { weekday: false })) + '<span class="muted">' + (H.off && H.off[d] ? 'School holiday' + (n ? ' · ' : '') : '') + (n ? n + ' booked' : '') + '</span></div>';
    }).join('') + rows.map(r => '<div class="h-wk-c h-wk-row"><b>' + esc(r.name) + '</b><span class="muted tnum">' + esc(r.sub) + '</span></div>' + days.map(d => {
      const here = inWeek.filter(s => s.date === d && rowOf(s) === r.name);
      return '<div class="h-wk-c h-wk-cell' + (d < H.today ? ' past' : '') + '" data-label="' + esc(C.fmtDate(d) + ' · ' + r.name) + '">' + here.map(chip).join('') + '</div>';
    }).join('')).join('') + '</div>';
    return '<section class="panel"><div class="panel-b" style="padding-top:12px">' + head + (inWeek.length ? '' : '<div class="note" style="margin:8px 0">No interview slots this week.' + (later ? ' The next ones are the week of ' + esc(C.fmtDate(HR.monday(later.date), { weekday: false })) + '.' : '') + '</div>') + '<div class="scroll-x">' + grid + '</div></div></section>';
  }
};

/* ================================================================ References */
Views['h-references'] = {
  badge() { return 0; },
  /** The references in a view, in the list's order (the longest wait first). 2.94.0 (2349): Next after a reminder follows the same order. */
  listOf(v) {
    const H = App.HM, live = H.refs.filter(r => r.status !== 'Replaced' && r.app && !r.app.closed);
    const want = r => v === 'all' ? true : v === 'action' ? ['todo', 'remind', 'ask'].indexOf(r.timer.level) >= 0 && (r.timer.level !== 'todo' || ['Booked', 'Interviewed', 'Invited'].indexOf(r.app.stage) >= 0) :
      v === 'waiting' ? r.status === 'Requested' : v === 'back' ? r.status === 'Replied' || r.status === 'Declined' : true;
    return live.filter(want).sort((a, b) => (b.timer.days - a.timer.days) || a.app.name.localeCompare(b.app.name) || a.slot - b.slot);
  },
  /** 2.94.0 (R-118 step 6, 2349; DESIGN.md › Job chains, 30): Next after a reference's email: the next one waiting on you (the applicant's first
   * name and last initial), its Outlook button outlined. It only goes there; the email is yours to open. */
  next(doneKey) {
    const r = this.listOf('action').filter(x => x.key !== doneKey && x.email !== C.OWN_EMAIL_MASK && (x.status === 'Not sent' || x.status === 'Requested'))[0]; if (!r) return null;
    const who = C.shortName(r.app.first, r.app.last) || r.app.name;
    return { label: 'Next: ' + who + '’s reference' + (r.name ? ' (' + r.name.split(' ')[0] + ')' : ''), run: () => UI.goTo({ tab: 'h-references', ui: { rView: 'action' }, to: 'a[data-mail][data-key="' + cssv(r.key) + '"]||[data-act="hAsk"][data-key="' + cssv(r.key) + '"]||[data-act="hRefLinks"][data-keys="' + cssv(r.key) + '"]' }) };
  },
  render() {
    const H = App.HM, u = App.ui, v = u.rView || 'action';
    const list = this.listOf(v);
    const needLinks = list.filter(r => r.status === 'Not sent' && !r.link);
    const rows = list.map(r => {
      const a = r.app, req = HR.text(r.status === 'Requested' ? 'Reference reminder' : 'Reference request');
      const vars = HR.vars(a, { refName: r.name, formLink: r.link || '(link)', requested: r.requested ? C.fmtDate(r.requested) : '' });
      const m = HR.mailto(r.email, C.fillText(req.subject, vars), C.fillText(req.body, vars));
      const mailBtn = (label, kind) => r.link ? '<a class="btn xs primary" href="' + esc(m.href) + '" data-mail="' + esc(kind) + '" data-key="' + esc(r.key) + '" data-copy="' + esc(m.full ? '' : C.fillText(req.body, vars)) + '">' + icon('mail') + label + '</a>' :
        '<button class="btn xs primary" data-act="hRefLinks" data-keys="' + esc(r.key) + '">Get link</button>';  // 2.95.0 (2352): UI.oneFilled keeps the first row's
      const actions = r.email === C.OWN_EMAIL_MASK ? '<span class="muted" style="font-size:13px">Ask the student for an adult’s email</span>' : r.status === 'Not sent' ? mailBtn('Email from Outlook', 'request') :
        r.status === 'Requested' ? (r.timer.level === 'remind' || r.timer.level === 'ask' ? mailBtn(r.reminded ? 'Remind again' : 'Reminder (Outlook)', 'remind') : '') +
          (r.timer.level === 'ask' ? '<button class="btn xs" data-act="hAsk" data-key="' + esc(r.key) + '">Ask the student…</button>' : '') : '';
      return '<tr><td><button class="namebtn" data-act="hOpen" data-key="' + esc(a.key) + '" data-dbl="openApp" data-dbl-tip="open the application"><b>' + esc(a.name) + '</b></button><div class="muted" style="font-size:12px">' + esc(a.stage) + '</div></td>' +
        '<td><b>' + esc(r.name || '—') + '</b> <span class="muted">' + esc(r.relationship) + '</span><div class="muted" style="font-size:13px;word-break:break-all">' + esc(r.email) + '</div></td>' +
        '<td>' + HR.timerTag(r) + '<div class="muted" style="font-size:12px">' + (r.requested ? 'Sent ' + esc(C.fmtDate(r.requested)) : '') + (r.reminded ? ' · reminded ' + esc(C.fmtDate(r.reminded)) : '') + (r.asked ? ' · student asked ' + esc(C.fmtDate(r.asked)) : '') + '</div>' +
          (r.status === 'Replied' ? '<div class="muted" style="font-size:13px">' + (r.avg !== null ? 'Ratings ' + r.ratings.map(x => x === null ? '–' : x).join(' / ') + ' (avg ' + r.avg + ')' : 'No ratings') + '</div>' + (r.comment ? '<div class="h-quote">' + esc(r.comment) + '</div>' : '') : '') + '</td>' +
        '<td><div class="row h-acts">' + actions +
          (r.status === 'Requested' || r.status === 'Not sent' ? '<button class="btn xs" data-act="hRefReplied" data-key="' + esc(r.key) + '" title="They replied by email, phone or in person: type in what they said">' + icon('edit') + 'Manual entry…</button>' : '') + '</div></td></tr>';
    }).join('');
    const segs = [['action', 'Needs action'], ['waiting', 'Waiting'], ['back', 'Back'], ['all', 'All']];
    const t = H.opt.refDays;
    return '<div class="page-head"><h1 class="page-title">References</h1><div class="seg" role="group" aria-label="Show">' + segs.map(([k, l]) => '<button class="' + (v === k ? 'on' : '') + '" data-act="hRView" data-v="' + esc(k) + '">' + l + '</button>').join('') + '</div>' +
      '<span class="grow"></span>' + (needLinks.length ? '<button class="btn sm" data-act="hRefLinks" data-keys="' + needLinks.map(r => r.key).join(',') + '">Get ' + plural(needLinks.length, 'form link') + '</button>' : '') +
      '<button class="btn sm" data-act="hSync">' + icon('refresh') + 'Sync answers now</button></div>' +
      // 2.95.0 (fresh-eyes check, 2386; decision 2391): one short line above the list; how the timer works folds behind it, so the first row's filled button is what the eye finds
      '<section class="panel"><div class="panel-b muted" style="padding-top:12px;font-size:13px" data-refs-lead>Each button opens Outlook with your letter and the reference’s own form link; answers come back by themselves. ' +
        '<details class="fold-inline"><summary>How the timer works</summary>Clicking one records the date (press I didn’t send it if you close Outlook without sending), which starts the timer: amber at ' + t[0] + ' school days, a reminder at ' + t[1] + ', ask the student at ' + t[2] + '.' +
        (H.refs.some(r => r.timer.soon) ? ' <b>Decisions are close, so the timer runs faster.</b>' : '') + ' Sync answers now reads them at once (the app also reads them every hour).</details></div>' +
      '<div class="scroll-x"><table class="tbl h-refs"><thead><tr><th>Applicant</th><th>Reference</th><th>Status</th><th></th></tr></thead><tbody>' + (rows || '<tr><td colspan="4" class="empty">Nothing here.</td></tr>') + '</tbody></table></div></section>';
  }
};

/* ================================================================ Hiring setup */
Views['h-setup'] = {
  /** The sections in the menu on the left (like Scheduler › Setup). */
  /** On a phone the menu is one scrolling row: keep the open section in view. */
  after() { const b = $('.h-subnav .sub-nav button.on'), n = b && b.parentElement; if (n && n.scrollWidth > n.clientWidth) n.scrollLeft = Math.max(0, b.offsetLeft - 16); },
  /** 2.48.0 (R-44, 1391, 1402, 1403): the six headings; Staff contacts moved to Home › Contacts (1387). */
  groups: [['Events', [['season', 'Season and dates'], ['times', 'Times and booking']]], ['People', [['scorecard', 'Scorecard'], ['offers', 'Offers and new hires']]],
    ['Forms', [['forms', 'Forms'], ['rooms', 'Interview rooms']]], ['Messages', [['emails', 'Emails and signature'], ['flyer', 'Flyer']]], ['To-do', [['todo', 'Hiring steps']]],
    ['Checks and automation', [['outlook', 'Outlook and automation']]]],
  get sections() { return SETUPNAV.flat(this.groups); },
  MOVED_LIST: [['Staff contacts (Contacts)', 'hm-contacts', { ctFor: 'hire' }], ['Drive and forms', 'hm-settings', { hmSet: 'drive' }]],
  /** 2.48.0 (1387): Hiring's staff contacts, drawn on Home › Contacts. */
  contactsPart() { return this.render({ part: 'contacts' }); },
  render(only) {
    const H = App.HM, S = k => HR.S(k), crit = Store.rows('Hiring Criteria') || [], contacts = (Store.rows('Hiring Contacts') || []).slice().sort((a, b) => String(a.School).localeCompare(b.School) || String(a.Room).localeCompare(b.Room));
    const v = this.sections.some(x => x[0] === App.ui.hSetup) ? App.ui.hSetup : 'season';
    // One row per setting, lined up: what it is (and its default), the box, a note.
    const box = (k, type, width, ph) => '<input class="inp sm" type="' + (type || 'text') + '" value="' + esc(type === 'date' ? String(S(k)).slice(0, 10) : S(k)) + '" data-change="hSetting" data-k="' + esc(k) + '" data-fid="hs-' + esc(k).replace(/\W/g, '') + '"' + (width ? ' style="max-width:' + width + 'px"' : '') + (ph ? ' placeholder="' + esc(ph) + '"' : '') + ' aria-label="' + esc(k.replace(/^Hiring /, '')) + '">';
    const row = (label, hint, control, note) => '<div class="h-set-row"><div class="h-set-k"><b>' + label + '</b>' + (hint ? '<span>' + hint + '</span>' : '') + '</div><div class="h-set-c">' + control + '</div><div class="h-set-n">' + (note || '') + '</div></div>';
    const grp = t => '<div class="h-set-g">' + t + '</div>';
    const started = H.applicants.some(a => ['Interviewed', 'Offer', 'Waitlist', 'Accepted'].indexOf(a.stage) >= 0);
    // The scorecard: one card per criterion, grouped by when you can rate it. Built-in "works itself out" criteria can't be deleted (untick Use).
    // 2.95.2 (R-118 step 6 release 4c, 2434; 1/4: "a long form of boxes, no obvious first thing"): each criterion is one line, its name,
    // Weight (what you change first) and Rated; what 1 and 5 mean and its interview questions fold under it
    const critCard = c => { const key = esc(c.Criterion), fid = 'c' + sorted.indexOf(c), on = !(c.Active === false || c.Active === 'FALSE'), cm = H.criteria.find(x => x.name === String(c.Criterion).trim()) || {};
      return '<div class="h-cset' + (on ? '' : ' off') + '" data-h-crit="' + esc(c.Criterion) + '"><div class="h-cset-h"><span class="h-cset-n"><b>' + key + '</b><span class="muted">' + esc(c.Source === 'Grade' ? 'Works itself out from next year’s grade' : c.Source === 'References' ? 'Works itself out from the reference forms' : 'You rate it') + '</span></span>' +
        '<label class="field h-cset-f set-first">Weight<input class="inp sm" type="number" min="0" max="5" step="0.025" style="width:96px" value="' + esc(c.Weight) + '" data-change="hCrit" data-key="' + key + '" data-k="Weight" data-fid="hc-w-' + esc(fid) + '"></label>' +
        '<label class="field h-cset-f">Rated<select class="sel sm" data-change="hCrit" data-key="' + key + '" data-k="Rated" data-fid="hc-r-' + esc(fid) + '">' + C.RATED.map(r => opt(r, r, cm.rated)).join('') + '</select></label><span class="grow"></span>' +
        '<label class="check"><input type="checkbox" data-change="hCritOn" data-key="' + key + '"' + (on ? ' checked' : '') + '>Use</label>' +
        (c.Source === 'Manual' || !c.Source ? '<button class="icon-btn sm" data-act="hCritDel" data-key="' + key + '" aria-label="Remove ' + key + '">' + icon('minus', 'ico-sm') + '</button>' : '') + '</div>' +
        SETUPNAV.more('sc-' + fid, 'What 1 and 5 mean, and its interview questions',
          '<div class="grid-2"><label class="field">1 means<input class="inp sm" value="' + esc(c['Score 1 Means']) + '" data-change="hCrit" data-key="' + key + '" data-k="Score 1 Means" data-fid="hc-l-' + esc(fid) + '"></label>' +
          '<label class="field">5 means<input class="inp sm" value="' + esc(c['Score 5 Means']) + '" data-change="hCrit" data-key="' + key + '" data-k="Score 5 Means" data-fid="hc-h-' + esc(fid) + '"></label></div>' +
          '<label class="field" style="margin-top:8px">Interview questions<span class="hint">One per line. Shown beside this criterion on the application view.</span><textarea class="inp" rows="' + Math.max(2, (cm.questions || []).length * 2 + 1) + '" data-change="hCrit" data-key="' + key + '" data-k="Questions" data-fid="hc-q-' + esc(fid) + '">' + esc((cm.questions || []).join('\n')) + '</textarea></label>') + '</div>'; };
    const sorted = crit.slice().sort((a, b) => (Number(a.Order) || 99) - (Number(b.Order) || 99));
    const wsum = crit.filter(c => !(c.Active === false || c.Active === 'FALSE')).reduce((t, c) => t + (Number(c.Weight) || 0), 0);
    // 2.95.2 (2434): the weights' total first; "interviews have started" is good to know, not a job, so it's a grey note (DESIGN.md › three looks)
    const criteria = '<div class="muted" style="font-size:13px;margin-bottom:8px" data-h-wsum>Weights add up to ' + C.round2(wsum) + '. ' + (wsum ? H.activeCriteria.map(c => esc(c.name) + ' ' + Math.round(c.weight / wsum * 100) + '%').join(' · ') : '') + '</div>' +
      (started ? '<div class="note" style="margin-bottom:12px">Interviews have started: a weight you change now changes everyone’s score, and the change is logged.</div>' : '<div class="note" style="margin-bottom:12px">Set the weights before your first interview, so every applicant is scored the same way.</div>') +
      C.RATED.map(ph => { const here = sorted.filter(c => ((H.criteria.find(x => x.name === String(c.Criterion).trim()) || {}).rated || C.RATED[0]) === ph); return here.length ? grp(ph) + '<div class="stack" style="gap:8px;margin-top:8px">' + here.map(critCard).join('') + '</div>' : ''; }).join('') +
      '<div class="row" style="margin-top:12px;gap:8px"><label class="field inline" for="hNewCrit">New criterion</label><input class="inp sm" id="hNewCrit" placeholder="e.g. Leadership" style="max-width:280px" data-enter="hCritAdd"><button class="btn sm" data-act="hCritAdd">' + icon('plus') + 'Add criterion</button></div>';
    const rooms = C.hiringRooms(App.M.settings), schools = (App.M.db.Campuses || []).map(c => c.School).filter(Boolean), allRooms = [].concat.apply([], Object.keys(rooms).map(k => rooms[k]));
    const roomEd = schools.map(s => '<label class="field">' + esc(HR.campus(s)) + '<span class="hint">One room per line</span><textarea class="inp" style="min-height:76px" data-change="hRooms" data-school="' + esc(s) + '" data-fid="hrooms-' + esc(s) + '">' + esc((rooms[s] || []).join('\n')) + '</textarea></label>').join('');
    const S0 = App.M.settings, periods = H.periods, shared = C.hiringSharedRooms(S0);
    // R-136 part 5 (decisions 3437–3450): the times read as plain text; a click opens one box (CELL.box, app-base.js)
    const tc = (box, l, p, fid) => CELL.box(box, { label: l + ', ' + (p.name || 'a time'), fid, key: 'htm' });
    const timesEd = (periods.length ? CELL.hint() : '') + '<div class="scroll-x"><table class="tbl h-times stack-sm"><thead><tr><th>Name</th><th>From</th><th>To</th><th></th></tr></thead><tbody>' + periods.map((p, i) =>
      '<tr><td class="st-full" data-l="Name">' + tc('<input class="inp sm" value="' + esc(p.name) + '" data-change="hTimes" data-i="' + esc(i) + '" data-k="name" aria-label="Name">', 'Name', p, 'htm-n-' + i) + '</td>' +
      '<td data-l="From">' + tc('<input class="inp sm" type="time" value="' + p.start + '" data-change="hTimes" data-i="' + esc(i) + '" data-k="start" aria-label="From">', 'From', p, 'htm-s-' + i) + '</td>' +
      '<td data-l="To">' + tc('<input class="inp sm" type="time" value="' + p.end + '" data-change="hTimes" data-i="' + esc(i) + '" data-k="end" aria-label="To">', 'To', p, 'htm-e-' + i) + '</td>' +
      '<td class="st-end"><button class="icon-btn sm" data-act="hTimesDel" data-i="' + esc(i) + '" aria-label="Remove ' + esc(p.name) + '">' + icon('minus', 'ico-sm') + '</button></td></tr>').join('') + '</tbody></table></div>' +
      '<button class="btn xs" data-act="hTimesAdd" style="margin-top:8px">' + icon('plus') + 'Add a time</button>';
    const sharedEd = shared.map((r, i) => '<div class="h-shared"><div class="grid-2"><label class="field">Room<input class="inp sm" value="' + esc(r.room) + '" data-change="hShared" data-i="' + esc(i) + '" data-k="room" data-fid="hsr-r-' + esc(i) + '"></label>' +
        '<label class="field">Where it is<span class="hint">Shown on invites instead of a school</span><input class="inp sm" value="' + esc(r.place) + '" data-change="hShared" data-i="' + esc(i) + '" data-k="place" data-fid="hsr-p-' + esc(i) + '"></label></div>' +
        schools.map(sc => '<div class="h-shared-row"><b>' + esc(HR.campus(sc)) + '</b>' + periods.map(p => '<label class="check"><input type="checkbox" data-change="hSharedTime" data-i="' + esc(i) + '" data-school="' + esc(sc) + '" data-p="' + esc(p.name) + '"' + ((r.allow[sc] || []).indexOf(p.name) >= 0 ? ' checked' : '') + '>' + esc(p.name) + '</label>').join('') + '</div>').join('') +
        (Object.keys(r.allow).some(k => r.allow[k].length) ? '' : '<div class="note warn">Tick at least one time, or students can’t pick this room.</div>') +
        '<button class="btn xs ghost danger" data-act="hSharedDel" data-i="' + esc(i) + '">Remove this room</button></div>').join('') +
      '<button class="btn xs" data-act="hSharedAdd">' + icon('plus') + 'Add a room for both schools</button>';
    const cRows = contacts.map(c => '<tr><td class="st-full" data-l="Name"><input class="inp sm" value="' + esc(c.Name) + '" data-change="hContact" data-key="' + esc(c['Contact Key']) + '" data-k="Name" aria-label="Name" data-fid="hct-n-' + esc(c['Contact Key']) + '"></td>' +
      '<td data-l="Role"><select class="sel sm" data-change="hContact" data-key="' + esc(c['Contact Key']) + '" data-k="Role" aria-label="Role">' + ['AP', 'AV teacher', 'Librarian', 'Counselor', 'Other'].map(r => opt(r, r, c.Role)).join('') + '</select></td>' +
      '<td data-l="School"><select class="sel sm" data-change="hContact" data-key="' + esc(c['Contact Key']) + '" data-k="School" aria-label="School">' + opt('', 'Any', c.School) + schools.map(s => opt(s, HR.campus(s), c.School)).join('') + '</select></td>' +
      '<td data-l="Room"><select class="sel sm" data-change="hContact" data-key="' + esc(c['Contact Key']) + '" data-k="Room" aria-label="Room">' + opt('', '—', c.Room) + (() => { const l = (c.School ? rooms[c.School] || [] : allRooms).slice(); if (c.Room && l.indexOf(c.Room) < 0) l.push(c.Room); return l; })().map(r => opt(r, r, c.Room)).join('') + '</select></td>' +
      '<td class="st-full" data-l="Email"><input class="inp sm" type="email" value="' + esc(c.Email) + '" data-change="hContact" data-key="' + esc(c['Contact Key']) + '" data-k="Email" aria-label="Email" data-fid="hct-e-' + esc(c['Contact Key']) + '"></td>' +
      '<td class="st-end" data-l="Heads-up"><label class="cbx"><input type="checkbox" data-change="hContactChk" data-key="' + esc(c['Contact Key']) + '" data-k="Room Heads-up"' + (C.bool(c['Room Heads-up']) ? ' checked' : '') + ' aria-label="Room heads-up"></label></td>' +
      '<td class="st-end" data-l="Flyer"><label class="cbx"><input type="checkbox" data-change="hContactChk" data-key="' + esc(c['Contact Key']) + '" data-k="Flyer"' + (C.bool(c.Flyer) ? ' checked' : '') + ' aria-label="Flyer email"></label></td>' +
      '<td class="st-end"><button class="icon-btn sm" data-act="hContactDel" data-key="' + esc(c['Contact Key']) + '" aria-label="Remove">' + icon('minus', 'ico-sm') + '</button></td></tr>').join('');
    const contactsHtml = '<div class="scroll-x"><table class="tbl h-staff stack-sm"><thead><tr><th>Name</th><th>Role</th><th>School</th><th>Room</th><th>Email</th><th>Heads-up</th><th>Flyer</th><th></th></tr></thead><tbody>' + (cRows || '<tr><td colspan="8" class="empty">No contacts yet.</td></tr>') + '</tbody></table></div>' +
      '<button class="btn sm" data-act="hContactAdd" style="margin-top:8px">' + icon('plus') + 'Add contact</button>';
    const texts = Object.keys(C.hiringDefaults().texts).map(name => { const t = HR.text(name);
      return '<details class="h-text" data-det="tx-' + esc(name) + '"' + (HR.det('tx-' + name) ? ' open' : '') + '><summary><b>' + esc(name) + '</b>' + (t.custom ? ' ' + tag('Yours', 'info') : '') + '</summary><div class="stack" style="gap:8px;margin-top:8px"><label class="field">Subject<input class="inp sm" value="' + esc(t.subject) + '" data-change="hText" data-name="' + esc(name) + '" data-part="subject" data-fid="htx-s-' + esc(name).replace(/\W/g, '') + '"></label>' +
        '<label class="field">Message<textarea class="inp" style="min-height:200px" data-change="hText" data-name="' + esc(name) + '" data-part="body" data-fid="htx-b-' + esc(name).replace(/\W/g, '') + '">' + esc(t.body) + '</textarea></label>' +
        (HR.det('tx-' + name) ? '<div class="field">Preview<pre class="cmp-preview" style="white-space:pre-wrap;margin:0">' + esc(C.fillText(t.subject, HR.sampleVars()) + '\n\n' + C.welcomeText(t.body, HR.sampleVars())) + '</pre></div>' : '') +
        (t.custom ? '<button class="btn xs ghost" data-act="hTextReset" data-name="' + esc(name) + '">Reset to default</button>' : '') + '</div></details>'; }).join('');
    const d = H.dates, defaults = Object.keys(d.set).filter(k => !d.set[k]).length, custom = Object.keys(C.hiringDefaults().texts).filter(n => HR.text(n).custom).length;
    const pcfMissing = C.pcfSetupProblems(App.M.settings).length;  // 2.95.2: before body (Offers and new hires opens the PCF fold with it)
    const body = {
      season: () => (Api.demo ? '<div class="note info" style="margin-bottom:8px">Preview: the dates are moved into this fall so you can see a season in progress. Your install uses the dates you type here, or Feb 1 / Mar 5 / Apr 16 / May 21 when blank.</div>' : '') + grp('Dates') +
        row('Applications open', d.set.open ? '' : 'Default: Feb 1', box('Hiring Applications Open', 'date', 220), 'The To-do counts back from this date.') +
        row('Applications close', d.set.close ? '' : 'Default: Mar 5', box('Hiring Applications Close', 'date', 220)) +
        row('Last interview day', d.set.interviews ? '' : 'Default: Apr 16', box('Hiring Interviews Until', 'date', 220)) +
        row('Decisions by', d.set.decisions ? '' : 'Default: May 21', box('Hiring Decisions By', 'date', 220), 'Reference timers speed up as this gets close.') +
        row('School holidays', 'Timers and Add slots skip these', '<span class="muted">' + esc(C.daysOffList(App.M.settings['Hiring Days Off']).map(r => (r.name ? r.name + ' ' : '') + (r.to !== r.from ? C.fmtDate(r.from, { weekday: false }) + '–' + C.fmtDate(r.to, { weekday: false }) : C.fmtDate(r.from, { weekday: false }))).join(', ') || 'None set') + '</span> <button class="btn xs ghost" data-act="go" data-tab="setup" data-ui-setup-view="year" data-to="[data-fid=&quot;set-holidays&quot;]">Change in Settings › General › School calendar</button>', 'One list for the whole app: school days, field trips, kits and these timers.') +
        grp('Hires') +
        row('Hire target', 'Blank = the suggestion (' + C.hireTarget(App.M, H).suggested + ')', box('Hiring Target', 'number', 120, String(C.hireTarget(App.M, H).suggested)), 'Also on Hiring › Season.') +
        row('Most seniors', 'Next year’s seniors you’ll hire', box('Hiring Most Seniors', 'number', 120, '2'), 'Also on Hiring › Season.') +
        grp('Application form') +
        row('Hourly pay', 'Dollars an hour', box('Hiring Hourly Pay', 'number', 120, '14.25'), 'The form’s intro says it as {pay}.') +
        row('Application form intro', 'At the top of the form', HR.textBox('appIntro', 5), 'Words in {braces}: {pay}, {hiringFor}, {close}.') +
        row('Application form thank-you', 'After a student submits', HR.textBox('appThanks', 3)) +
        row('A form already made', '', '<button class="btn xs" data-act="hFormText"' + (HR.form('application') ? '' : ' disabled title="Build the application form first"') + '>Update the form’s text</button>', 'Changes only the intro and thank-you. Questions never change (answers are read by their titles).') +
        row('Close it by itself', '', '<label class="check"><input type="checkbox" data-change="hSettingBool" data-k="Hiring Auto Close" data-fid="hs-autoclose"' + (H.opt.autoClose ? ' checked' : '') + '>Close the form when Applications close is over</label>', 'The hourly check closes it the next morning and ticks the To-do step (needs Automatic bookings and reminders on, in Outlook and automation). Open it again on Hiring › Season if you need to; it won’t close again.') +
        grp('Rules') +
        row('Interview limit', 'Blank = no limit', box('Hiring Interview Limit', 'number', 120), 'First come, first served after this.') +
        row('Days to fix an application', 'School days', box('Hiring Fix Days', 'number', 120)) +
        row('Reference timer', 'School days', box('Hiring Reference Days', 'text', 160), 'Amber, reminder, ask the student (e.g. 3, 7, 14).') +
        row('Clean applications', '', '<label class="check"><input type="checkbox" data-change="hSettingBool" data-k="Hiring Auto Queue"' + (H.opt.autoQueue ? ' checked' : '') + '>Join the interview queue by themselves</label>') +
        row('Student email domain', 'How applicants sign in', box('Hiring Student Email Domain', 'text', 240, 'apps.example.invalid'), 'An answer from another account is flagged.') +
        row('Staff email domain', 'Reference 1 must use it', box('Hiring Staff Email Domain', 'text', 240, 'example.invalid'), 'The first reference has to be a staff member at this domain.'),  // 2.85.0: Show every card went with the Overviews
      times: () => grp('Times of day') + '<p class="muted h-set-p">Add slots offers these, and each slot is labelled by the one it starts in. Interviews › Week has a row for each.</p>' + timesEd +
        grp('Booking') +
        row('Booking closes', 'Hours before a slot', box('Hiring Booking Notice (hours)', 'number', 120, '12'), 'A time leaves the sign-up form this close to it.') +
        row('Booking window', 'Days ahead · blank = any', box('Hiring Booking Window (days)', 'number', 120, '14'), 'Students see only the next ' + (H.opt.window ? H.opt.window + ' days' : 'slots, however far ahead') + '. Later times appear by themselves.') +
        row('Daily limit', 'Interviews a day · blank = none', box('Hiring Daily Limit', 'number', 120, 'No limit'), 'Once a day is full, its other times leave the form.') +
        row('Gap between interviews', 'Minutes', box('Hiring Gap (minutes)', 'number', 120, '0'), 'An open time closer than this to a booked one leaves the form.') +
        row('Interview reminder', 'To the student', '<select class="sel sm" data-change="hSettingPick" data-k="Hiring Reminder Day" data-dflt="day" data-fid="hs-remday" aria-label="Interview reminder">' + C.HIRING_REMINDER_DAYS.map(([v, l]) => opt(v, l, H.opt.reminderDay)).join('') + '</select>', H.opt.reminderDay === 'school' ? 'A Monday interview: Friday.' : H.opt.reminderDay === 'off' ? 'No reminder email.' : 'A Monday interview: Sunday.') +
        row('Reminders go out', 'From this hour (0–23)', box('Hiring Reminder Hour', 'number', 120), '15 = 3 PM.') +
        row('Days to pick a time', 'School days', box('Hiring Pick Days', 'number', 120, '3'), 'The invite email’s {pickBy}.') +
        grp('Add slots… starts with') +
        row('Interview length', 'Minutes', box('Hiring Slot Length (min)', 'number', 120, '30')) +
        row('Time of day', '', '<select class="sel sm" data-change="hSettingPick" data-k="Hiring Slot Time" data-dflt="A lunch" data-fid="hs-slottime" aria-label="Time of day">' + H.periods.map(p => opt(p.name, p.name, H.opt.slotTime)).join('') + (H.periods.some(p => p.name === H.opt.slotTime) ? '' : opt(H.opt.slotTime, H.opt.slotTime + ' (not a time above)', H.opt.slotTime)) + '</select>'),
      rooms: () => grp('Rooms at each school') + '<p class="muted h-set-p">Students pick one on the sign-up form; you confirm it on Interviews. Match the names in People › Contacts › Hiring staff.</p><div class="grid-2">' + roomEd + '</div>' +
        grp('Rooms for both schools') + '<p class="muted h-set-p">Like your office: tick when each school’s students can use it. The sign-up form explains it, and Interviews flags a booking outside those times.</p>' + sharedEd,
      // 2.95.2 (R-118 step 6 release 4c, 2434; 1/4: "a long list of link fields, nothing is the obvious first one"): what you change each
      // year comes first (this year's and next year's pay schedule, when HR forms are due); the offer window and the links that stay
      // the same follow; the PCF boxes (what NewHires.ahk types) fold under their own group, open while one still needs filling
      offers: () => grp('Each year') + '<p class="muted h-set-p">Paste the district’s pay schedule once it’s out, and set when the HR forms are due.</p>' +
        // 2.50.0 (R-53): the district pay schedule, one link per school year; blank = the welcome email leaves that part out
        [App.M.year, H.forYear].filter((y, i, a) => y && a.indexOf(y) === i).map(y => row('Pay schedule, ' + y.replace(/^(\d{4})-\d{2}(\d{2})$/, '$1-$2'), (y === App.M.year ? 'This school year' : 'Next school year') + ' · a link to the PDF', box(C.PAY_SCHEDULE_PREFIX + y, 'url', 360, 'https://… (Drive or the district site)') + HR.payTools(y),
          (C.payScheduleUrl(App.M.settings, y) ? 'In the ' + y.replace(/^(\d{4})-\d{2}(\d{2})$/, '$1-$2') + ' welcome email.' : 'Not out yet? Leave it blank: the ' + y.replace(/^(\d{4})-\d{2}(\d{2})$/, '$1-$2') + ' welcome email leaves the pay schedule out, and the hiring steps remind you.') + HR.payLine(y))).join('') +
        row('HR forms due by', 'Blank = Jul 1, or a week from today if that’s later', box('Hiring HR Forms Due', 'date', 220), 'The welcome email’s {hrBy}.') +
        grp('Offers') +
        row('Days to answer an offer', 'School days', box('Hiring Reply Days', 'number', 120, '7'), 'The offer email gives this date; you can change it each time you send.') +
        grp('Links that stay the same') + '<p class="muted h-set-p">Hires get these in the next-steps email after they accept, and again in the welcome email in August.</p>' +
        row('HR forms', 'The district’s online forms', box('Hiring HR Forms URL', 'url', 360), 'Every new part-time or temporary employee fills these out.') +
        row('Your HR forms guide', 'Step by step', box('Hiring HR Guide URL', 'url', 360)) +
        row('Join ParentSquare', 'The PiRaiders group link', box('ParentSquare Join URL', 'url', 360), 'Where you post schedules and updates.') +
        SETUPNAV.more('of-pcf', 'New hire forms (PCF): what NewHires.ahk types' + (pcfMissing ? ' ' + tag(pcfMissing + ' to fill', 'warn') : ''), '<p class="muted h-set-p">What NewHires.ahk types into the district New Hire Recommendation Form for every hire. The name, phone and references come from each hire.</p>' +
        row('PCF form link', 'The district page', box('Hiring PCF Form URL', 'url', 360), 'NewHires.ahk only fills this page.') +
        row('PCF folder', 'A Drive folder', box('Hiring PCF Folder', 'url', 360) + HR.pcfTools(), 'Save each signed PCF here as a PDF named with the student’s first and last name; "PCF filed" ticks itself.') +  // 2.34.0 (decision 996)
        row('Start date', '', box('Hiring PCF Start Date', 'date', 220)) +
        row('Interview committee', '', box('Hiring PCF Interview Committee', 'text', 260)) +
        row('Campus or location', '', box('Hiring PCF Campus', 'text', 320)) +
        row('Full or part time', '', box('Hiring PCF Employment Type', 'text', 260)) +
        row('Position', '', box('Hiring PCF Position', 'text', 360)) +
        row('Highest degree', '', box('Hiring PCF Degree', 'text', 220)) +
        row('Years of experience', '', box('Hiring PCF Years Experience', 'text', 120)), !!pcfMissing),
      forms: () => FH.own('hire'),
      flyer: () => FLY.setup(box, row, grp),  // R-140
      todo: () => {
        // 2.11.0 (R-19): every hiring step, its rule, this year's date and what ticks it; then your own steps.
        const steps = C.hiringSteps(Store.work, H, Views['h-season'].facts()), phases = [];
        steps.forEach(s => { if (phases.indexOf(s.phase) < 0) phases.push(s.phase); });
        const mine = C.hiringChecklist(Store.work, H, {}).filter(x => x.custom);
        const showMe = s => '<button class="btn xs ghost" data-act="go" data-tab="h-setup" data-ui-h-setup="season" data-to="' + esc('[data-change="hSetting"][data-k="' + cssv(s.setting) + '"]') + '">Show me</button>';
        // 2.95.2 (R-118 step 6 release 4c, 2434; 1/4: "a wide table of dates and boxes, no first step"): three columns (the rule and what
        // ticks it are the step's second line), each phase a heading row, and the next step still to do is marked Next (the lead names it)
        const next = HR.nextStep(steps);
        return '<div class="scroll-x"><table class="tbl h-steps stack-sm"><thead><tr><th>Step</th><th>This year</th><th title="Leave a step you don’t do out of the To-do, Home and the weekly email">Hide</th></tr></thead><tbody>' + phases.map(ph =>
          '<tr class="h-steps-ph"><td colspan="3"><b>' + esc(ph) + '</b></td></tr>' + steps.filter(s => s.phase === ph).map(s =>
            '<tr' + (next && s.id === next.id ? ' class="h-steps-next" data-h-step-next' : '') + '><td class="st-full"><span class="h-steps-t">' + esc(s.task) + (next && s.id === next.id ? ' ' + tag('Next', 'info') : '') + '</span>' +
              '<div class="muted h-steps-s">' + esc(s.rule) + ' · ' + (s.autoText ? 'ticks itself when ' + esc(s.autoText) : 'you tick it') + ' ' + showMe(s) + '</div></td>' +
            '<td data-l="This year"><input class="inp sm" type="date" style="width:150px" value="' + esc(s.due) + '" data-change="hStepDue" data-id="' + esc(s.id) + '" data-fid="hst-' + esc(s.id) + '" aria-label="This year’s date for ' + esc(s.task) + '">' +
              (s.moved ? ' <button class="btn xs ghost" data-act="hStepReset" data-id="' + esc(s.id) + '" title="Reset to ' + esc(C.fmtDate(s.ruleDue)) + ', the rule’s date">Reset to the rule</button>' : '') + '</td>' +
            '<td class="st-end" data-l="Hide"><label class="cbx"><input type="checkbox" data-change="hStepHide" data-id="' + esc(s.id) + '" data-fid="hsh-' + esc(s.id) + '"' + (s.hidden ? ' checked' : '') + ' aria-label="Hide ' + esc(s.task) + '"></label></td></tr>').join('')).join('') + '</tbody></table></div>' +
          '<p class="muted h-set-p" style="margin-top:12px">The same steps as Hiring › Season › Hiring steps. Each one’s date counts from Season and dates; steps the app can see tick themselves.</p>' +
          '<label class="check" style="margin:0 0 8px"><input type="checkbox" data-change="todoSetting" data-k="To-do Hiring On Home"' + (C.todoOptions(App.M.settings).hiringOnHome ? ' checked' : '') + '>Show hiring steps on Home’s To-do too <span class="muted" style="font-weight:400">(also in Settings › General › Your to-do)</span></label>' +
          grp('Your own steps') + (mine.length ? '<div class="scroll-x"><table class="tbl stack-sm h-mysteps"><thead><tr><th>Step</th><th>Due</th><th></th></tr></thead><tbody>' + mine.map(x =>
            '<tr><td class="st-full" data-l="Step"><input class="inp sm" style="min-width:260px" value="' + esc(x.task) + '" data-change="hMyStep" data-key="' + esc(x.key) + '" data-k="Task" aria-label="Step" data-fid="hms-' + esc(x.key) + '"></td>' +
            '<td data-l="Due"><input class="inp sm" type="date" style="width:150px" value="' + esc(x.due) + '" data-change="hMyStep" data-key="' + esc(x.key) + '" data-k="Due Date" aria-label="Due"></td>' +
            '<td class="st-end"><button class="icon-btn sm" data-act="hMyStepDel" data-key="' + esc(x.key) + '" aria-label="Remove ' + esc(x.task) + '">' + icon('minus', 'ico-sm') + '</button></td></tr>').join('') + '</tbody></table></div>' :
            '<p class="muted h-set-p">None yet. Add one here or on Hiring › Season.</p>') +
          '<div class="row" style="margin-top:8px"><label class="field inline" for="hNewTask">Your own step</label><input class="inp sm" id="hNewTask" placeholder="e.g. Order new hires’ shirts" style="max-width:320px" data-enter="hAddTask"><button class="btn xs" data-act="hAddTask">' + icon('plus') + 'Add</button></div>';
      },
      contacts: () => '<p class="muted h-set-p">APs, AV teachers and librarians. <b>Heads-up</b>: a calendar invite when you interview in their room (no student names). <b>Flyer</b>: on the flyer email.</p>' + contactsHtml,
      scorecard: () => criteria,
      emails: () => grp('Your name and signature') +
        row('Your name on applicant emails', 'How students see you', box('Hiring Email From Name', 'text', 260)) +
        row('Signature for staff and references', 'Name, title, district', '<textarea class="inp" style="min-height:80px" data-change="hSignature" data-fid="h-sig" aria-label="Signature">' + esc(H.opt.staffSignature) + '</textarea>') +
        grp('Personal emails') +
        row('Applicant emails', 'Each send window starts here', '<label class="check"><input type="checkbox" data-change="hSettingBool" data-k="Hiring Email Personal Too" data-fid="h-personal"' + (H.opt.personalToo ? ' checked' : '') + '>Also send to personal emails</label>', 'Untick it in a send window to leave personal emails out of that one send. School emails always.') +
        grp('Email texts') + '<p class="muted h-set-p">Words in {braces} are filled in for each person. Open one to read or change it; the preview shows it for a sample applicant.</p>' + texts +
        row('Apply again line', 'Not-selected letters, {applyAgain}', HR.textBox('applyAgain', 2), 'Only students who won’t be seniors get it. Blank = left out.') +
        grp('Calendar invite') + '<p class="muted h-set-p">The invite you and the student get for each booking. {student}, {first}, {grade}, {hiringFor}, {time}, {note}, {room}. A change goes out with your next Update invites.</p>' +
        row('Calendar invite title', '', HR.textBox('inviteTitle', 1)) + row('Calendar invite description', '', HR.textBox('inviteText', 4)) +
        grp('Room heads-up') + '<p class="muted h-set-p">The invite staff get when you interview in their room. It never names a student: {room}, {slots}, {name}, {hiringFor}. A heads-up already sent changes when its times do.</p>' +
        row('Room heads-up title', '', HR.textBox('holdTitle', 1, 'hold')) + row('Room heads-up description', '', HR.textBox('holdText', 3, 'hold')),
      outlook: () => row('Your Outlook address', 'Invites go here', box('Hiring Calendar Invites To', 'email', 320), 'Each booking sends a calendar invite to this address and the student.') +
        row('Published Outlook calendar', '.ics link (optional)', box('Hiring Outlook Busy URL', 'url', 360), 'Outlook › Settings › Calendar › Shared calendars › Publish (Can view when I’m busy). Clashes show on Interviews.') +
        // 2.95.0 (fresh-eyes check, 0/4; 2401): the state first, then only the button that changes it (Check while it isn't known yet)
        row('Automatic bookings and reminders', 'Runs on Google’s servers', '<div class="row" style="gap:8px" data-hauto>' + (App.tmp.hAuto === undefined ? '<span class="muted">Not checked yet</span><button class="btn xs" data-act="hAutoCheck">Check whether it’s on</button>' :
          tag(App.tmp.hAuto ? 'On' : 'Off', App.tmp.hAuto ? 'ok' : 'warn') + (App.tmp.hAuto ? '<button class="btn xs ghost" data-act="hAuto" data-on="0">Turn off</button>' : '<button class="btn xs" data-act="hAuto" data-on="1">Turn on</button>')) +
          '</div>', 'Books the moment a student submits, and checks every hour for reminders and new answers.')
    };
    if (only && only.part) return body[only.part]();
    const badge = { forms: FH.badge('hire'), offers: pcfMissing ? tag(String(pcfMissing) + ' to fill', 'warn') : '', season: defaults ? tag(defaults + ' default' + (defaults > 1 ? 's' : ''), 'warn') : '', times: tag(plural(H.periods.length, 'period'), 'outline'), contacts: tag(String(contacts.length), 'outline'),  // B-05 (2.107.1): Times says what its number counts
      rooms: shared.some(r => !Object.keys(r.allow).some(k => r.allow[k].length)) ? tag('Check', 'warn') : '', emails: custom ? tag(custom + ' yours', 'info') : '',
      outlook: App.tmp.hAuto === undefined ? '' : tag(App.tmp.hAuto ? 'On' : 'Off', App.tmp.hAuto ? 'ok' : 'warn') };
    const subs = { todo: 'Every hiring step: when it’s due and what ticks it', forms: 'The hiring forms; every form is in Settings › General › Drive and forms', season: 'Hiring for ' + esc(H.forYear), times: 'When interviews happen, and how students book them', scorecard: 'What you rate, 0–5', offers: 'The reply window and the district new hire form', contacts: '', rooms: '', emails: '', outlook: '' };
    return '<div class="page-head"><h1 class="page-title">Hiring settings</h1><span class="muted" style="font-size:14px">For hiring. The school calendar and places are in General; staff contacts in People › Contacts.</span>' + SetFind.box() + '</div>' + SetFind.results() + '<div class="split">' +
      '<nav class="panel h-subnav" style="flex:1 1 230px;max-width:100%;padding:8px">' + SETUPNAV.html(this.groups, v, 'hSetupView', k => badge[k] || '') + SETUPNAV.moved(this.MOVED_LIST) + '<p class="muted bk-also" style="margin:8px 8px 2px;font-size:13px">Back up or move these settings: <button class="linkish" data-act="go" data-tab="hm-settings" data-ui-hm-set="backup">Settings › General › Backup and move</button></p>' + '</nav>' +
      '<section class="panel" style="flex:999 1 640px;min-width:0"><div class="panel-h"><span style="font-size:20px;font-weight:700">' + this.sections.find(x => x[0] === v)[1] + '</span>' + (subs[v] ? '<span class="muted" style="font-size:14px">' + subs[v] + '</span>' : '') + '</div>' +
      '<div class="panel-b h-set">' + SETUPNAV.lead('h-setup', v) + body[v]() + '</div></section></div>';
  }
};

/* 2.19.1 (QA): typing in a Hiring time or date box (not Tab, Enter or Esc) means "save when I leave it" (HR.holdBad). */
if (typeof document !== 'undefined') document.addEventListener('keydown', e => {
  const t = e.target; if (!t || t.tagName !== 'INPUT' || !/^(time|date)$/.test(t.type) || !/^(hSlot|hTimes)$/.test(t.dataset.change || '')) return;
  if (e.key === 'Enter') { if (t._typing) { t._typing = false; t.blur(); } return; }
  if (e.key !== 'Tab' && e.key !== 'Escape' && e.key !== 'Shift') t._typing = true;
}, true);

/* ================================================================ actions */
Object.assign(Act, {
  hGo(el) {
    if (el.dataset.v && el.dataset.tab === 'h-applicants') { App.ui.hView = el.dataset.v; App.ui.hPaper = ''; App.tmp.hFindOut = null; App.ui.hf = el.dataset.seniors ? { seniors: true } : {}; FIND.clear('applicants'); Act._hPrune(); }  // 2.19.1 (QA): a card's count is for everyone, so its list starts with no filter or search
    if (el.dataset.week) { App.ui.iView = 'week'; App.ui.iWeek = el.dataset.week; }  // the week the card counted
    if (el.dataset.setup) App.ui.hSetup = el.dataset.setup;
    if (el.dataset.ov) App.ui.oView = el.dataset.ov;
    Act.tab({ dataset: { tab: el.dataset.tab } });
  },
  hView(el) { App.ui.hView = el.dataset.v; App.persistUI(); Act._hPrune(); UI.render(); },
  hSetupView(el) { App.ui.hSetup = el.dataset.v; App.persistUI(); UI.render(); window.scrollTo(0, 0); },
  hIView(el) { App.ui.iView = el.dataset.v; App.persistUI(); UI.render(); },
  hWeek(el) { App.ui.iWeek = el.dataset.to || C.addDays(HR.monday(App.ui.iWeek && C.isDate(App.ui.iWeek) ? App.ui.iWeek : App.HM.today), +el.dataset.d || 0); App.persistUI(); UI.render(); },
  /** A slot on the week view: its details and what you can do with it. */
  hSlotPop(el) {
    const H = App.HM, s = H.slotByKey[el.dataset.key]; if (!s) return;
    const a = s.applicant && s.status === 'Booked' ? H.byKey[s.applicant] : null, clash = C.slotClashes(s, App.M, HR.busy(), H.slots), past = s.end && s.end <= H.now;
    UI.pop(el, '<div class="pop-t"><b style="color:var(--ink)">' + esc(C.fmtDate(s.date) + ' · ' + C.fmtRange(s.start, s.end)) + '</b>' + (s.period ? ' · ' + esc(s.period) : '') + '</div>' +
      '<div class="pop-t">' + (a ? '<b style="color:var(--ink)">' + esc(a.name) + '</b> · ' + esc(HR.gradeTxt(a)) + '<br>' : s.status === 'Cancelled' ? 'Cancelled<br>' : 'Open<br>') +
        esc(s.room ? s.room + (s.roomOk ? ' (confirmed)' : ' (not confirmed)') : s.pref ? 'Asked for ' + s.pref : 'Room not set') + (s.place ? ', ' + esc(s.place) : ', ' + esc(HR.campus(s.school))) +
        (s.roomOff ? '<br><span style="color:var(--bad)">That room isn’t offered ' + esc(s.period ? 'at ' + s.period : 'then') + ' for ' + esc(HR.campus(s.school)) + '.</span>' : '') +
        clash.map(c => '<br><span style="color:var(--bad)">' + esc(c.text) + '</span>').join('') + (s.status === 'Open' && s.start >= H.now && C.slotHold(H, s) ? '<br>Not on the sign-up form: ' + esc(C.slotHold(H, s)) : '') + (C.slotNote(s.notes) ? '<br>Note: ' + esc(C.slotNote(s.notes)) : '') + '</div>' +
      (a ? '<button data-act="hPaperFromPop" data-key="' + esc(a.key) + '">' + icon('doc') + 'Open application</button>' : '') +
      (a && past && a.stage === 'Booked' ? '<button data-act="hInterviewed" data-key="' + esc(s.key) + '">' + icon('check') + 'Mark interviewed</button>' : '') +
      (a ? '<button data-act="hCompose" data-kind="update" data-key="' + esc(a.key) + '">' + icon('mail') + 'Email update…</button>' : '') +
      '<button data-act="hSlotEdit" data-date="' + esc(s.date) + '" data-key="' + esc(s.key) + '">' + icon('edit') + 'Change time, room or status</button>');
  },
  /** Double-click a student's name in Hiring (2.9.0): their full application, or the interview sheet (data-v="interview"). */
  openApp(el) {
    const k = el.dataset.app || el.dataset.key; if (!App.HM.byKey[k]) { UI.toast('That application is in another school year.'); return; }
    App.tmp.hFindOut = App.ui.tab === 'h-applicants' ? HR.findOut() : null;
    Object.assign(App.ui, { hPaper: k, hKey: k, hPaperView: el.dataset.v === 'interview' ? 'interview' : 'app' });
    Act.tab({ dataset: { tab: 'h-applicants' } });
  },
  hPaperFromPop(el) { UI.closePop(); App.tmp.hFindOut = null; App.ui.hPaper = App.ui.hKey = el.dataset.key; Act.tab({ dataset: { tab: 'h-applicants' } }); },
  /** Slot menu › Change time, room or status: the list, on that slot's row, outlined green with the cursor in its start time (2.9.1). */
  hSlotEdit(el) {
    UI.closePop();
    const s = App.HM.slotByKey[el.dataset.key];  // a cancelled slot's boxes are locked: outline it, and leave the cursor alone (Enter must not press Reopen)
    // 2.19.0: the slot is picked, so its boxes are open in the side panel (under its row on a phone); the outline lands on them.
    UI.goTo({ tab: 'h-interviews', ui: { iView: el.dataset.date < App.HM.today ? 'past' : 'upcoming', iSlot: el.dataset.key || '' }, to: (el.dataset.key ? '[data-slot-edit="' + cssv(el.dataset.key) + '"]||' : '') + '[data-day="' + cssv(el.dataset.date) + '"]', focus: !(s && s.status === 'Cancelled') });
  },
  /** 2.19.0 (R-10, decision 558): pick an interview in the list; pick it again (or ×) to close its boxes. */
  hSlotSel(el) {
    const k = el.dataset.key || '', was = App.ui.iSlot; App.ui.iSlot = App.ui.iSlot === k ? '' : k; App.persistUI(); UI.render();
    // 2.19.0 (QA): the cursor goes into the boxes when you pick, and back to the row when you close.
    setTimeout(() => { const ed = App.ui.iSlot && '[data-slot-edit="' + cssv(App.ui.iSlot) + '"]', f = ed ? $(ed + ' input:not([disabled])') || $(ed + ' button') : was && $('tr[data-slot-row="' + cssv(was) + '"] .namebtn'); if (f) f.focus(); }, 0);
  },
  hDoneFold() { App.tmp.hDoneOpen = !App.tmp.hDoneOpen; UI.render(); },
  hRView(el) { App.ui.rView = el.dataset.v; App.persistUI(); UI.render(); },
  hPick(el) { App.ui.hKey = el.dataset.key; App.persistUI(); UI.render(); },
  hOpen(el) {
    const vis = Views['h-applicants'].list().some(a => a.key === el.dataset.key);
    if (!vis) { App.ui.hView = ['board', 'unscored'].indexOf(App.ui.hView) >= 0 ? 'all' : 'every'; App.ui.hf = {}; }  // a filter or view that hides them would show someone else (2.90.0: from To score, In play as from the Board; closed ones go to Everyone below)
    App.ui.hPaper = ''; App.ui.hKey = el.dataset.key; App.ui.hView = App.HM.byKey[el.dataset.key] && App.HM.byKey[el.dataset.key].closed ? 'every' : ['board', 'unscored'].indexOf(App.ui.hView) >= 0 ? 'all' : App.ui.hView; Act.tab({ dataset: { tab: 'h-applicants' } }); },
  hSortPick(el) { const k = el.value, dir = k === 'score' || k === 'refs' ? -1 : 1; App.ui.hSort = { k, dir }; App.persistUI(); UI.render(); },
  hSort(el) { const s = App.ui.hSort || {}; App.ui.hSort = { k: el.dataset.k, dir: s.k === el.dataset.k ? -(s.dir || 1) : (el.dataset.k === 'score' || el.dataset.k === 'refs' ? -1 : 1) }; App.persistUI(); UI.render(); },
  hSearch(el) { App.ui.hf = Object.assign({}, App.ui.hf, { q: el.value }); App.persistUI(); Act._hPrune(); UI.render(); },
  hFilter(el) { App.ui.hf = Object.assign({}, App.ui.hf, { [el.dataset.k]: el.value }); App.persistUI(); Act._hPrune(); UI.render(); },
  hFilterChk(el) { App.ui.hf = Object.assign({}, App.ui.hf, { [el.dataset.k]: el.checked }); App.persistUI(); Act._hPrune(); UI.render(); },
  /** Ticked applicants the list no longer shows are unticked, so a bulk action never reaches someone you can't see. */
  _hPrune() { const s = App.tmp.hSel || {}, shown = {}; Views['h-applicants'].list().forEach(a => { shown[a.key] = 1; }); Object.keys(s).forEach(k => { if (!shown[k]) delete s[k]; }); },
  hSel(el) { const s = App.tmp.hSel = App.tmp.hSel || {}; s[el.dataset.key] = el.checked; UI.render(); },
  hSelAll(el) { const s = App.tmp.hSel = App.tmp.hSel || {}, off = FIND.hidden('applicants', 'key'); Views['h-applicants'].list().forEach(a => { if (!off[a.key]) s[a.key] = el.checked; }); UI.render(); },  // 2.59.0: only the rows Find shows
  hSelNone() { App.tmp.hSel = {}; UI.render(); },
  _hSelected() { const s = App.tmp.hSel || {}, off = App.ui.tab === 'h-applicants' ? FIND.hidden('applicants', 'key') : {}; return Object.keys(s).filter(k => s[k] && App.HM.byKey[k] && !off[k]); },  // 2.111.1 (B-23, 2487): never a row Find hides
  /** 2.111.1 (backlog B-23, decision 2487): typing in Find unticks the ticked rows it hides, and says so. */
  _hFindUntick() {
    const s = App.tmp.hSel || {}, off = FIND.hidden('applicants', 'key'), gone = Object.keys(s).filter(k => s[k] && off[k]);
    if (!gone.length) return;
    gone.forEach(k => { delete s[k]; });
    UI.render(); UI.toast(gone.length + ' unticked: hidden by Find');
  },
  hSetting(el) {
    let v = el.value.trim(); const k = el.dataset.k;
    if (el.type === 'number' && v !== '') v = String(Number(v));
    const bad = HR.badSetting(k, v);
    if (bad) { UI.toast(bad, 'err', 6000); UI.render(true); return; }
    Act._settingDflt(k, v, v === '' && k !== 'Hiring Booking Window (days)');  // bug-check: a box cleared again leaves nothing to save (a blank booking window means "any", so it's kept)
    // Season dates out of order: say so (the phases on the Overview would run backwards).
    const order = ['Hiring Applications Open', 'Hiring Applications Close', 'Hiring Interviews Until', 'Hiring Decisions By'];
    if (order.indexOf(k) >= 0) {
      const d = App.HM.dates, got = [d.open, d.close, d.interviews, d.decisions];
      const i = got.findIndex((x, j) => j && x && got[j - 1] && x < got[j - 1]);
      if (i > 0) UI.toast(order[i].replace('Hiring ', '') + ' is before ' + order[i - 1].replace('Hiring ', '') + '. Check Season and dates.', 'err', 7000);
    }
  },
  /** 2.22.0: a setting picked from a list; its default leaves nothing to save. */
  hSettingPick(el) { Act._settingDflt(el.dataset.k, el.value, el.value === el.dataset.dflt); },
  /** 2.22.0 (628, 634, 635): a hiring text. Lines are kept as \\n in the Sheet. Blank = the default, except the apply-again line (blank = left out). */
  hSetText(el) {
    const k = el.dataset.k, id = el.dataset.id, d = C.HIRING_TEXT_KEYS[id][1], v = el.value.replace(/\r\n/g, '\n').replace(/\s+$/, '');
    let t = v; if (id === 'inviteTitle' || id === 'holdTitle') { t = v.replace(/\s*\n\s*/g, ' '); if (t !== v) el.value = t; }  // bug-check: a title is saved on one line
    Act._settingDflt(k, t.replace(/\n/g, '\\n'), t === d || (t === '' && id !== 'applyAgain'));
  },
  hSetTextReset(el) { const k = el.dataset.k; if ((Store.base.Settings || []).some(r => r.Setting === k)) Store.commit('Reset to default: ' + k, tx => tx.del('Settings', k)); else if (Store.get('Settings', k)) Store.commit('Reset to default: ' + k, tx => tx.del('Settings', k)); },
  /** 2.22.0 (633): hide a built-in hiring step. */
  hStepHide(el) {
    const ids = App.HM.opt.hiddenSteps.filter(x => x !== el.dataset.id); if (el.checked) ids.push(el.dataset.id);
    Act._settingDflt('Hiring Steps Hidden', ids.join(', '), !ids.length, (el.checked ? 'Hide' : 'Show') + ' a hiring step');
  },
  /** 2.22.0 (628): Update the form's text (the application form's intro and thank-you, never a question). */
  async hFormText(el) {
    if (HR.needsSave()) return;
    el.disabled = true;
    try { const res = await Api.hiringFormText({ year: App.viewYear }); HR.adopt(res); UI.toast(res.message, '', 7000); } catch (e) { UI.toast(e.message, 'err', 7000); el.disabled = false; }
  },
  hSettingBool(el) { const v = el.checked ? 'TRUE' : 'FALSE', d = { 'Hiring Auto Queue': 'TRUE', 'Hiring Email Personal Too': 'TRUE' }[el.dataset.k] || 'FALSE'; Act._settingDflt(el.dataset.k, v, v === d); },  // bug-check: back to the default leaves nothing to save
  hSignature(el) { Act._setting('Hiring Staff Signature', el.value.replace(/\r?\n/g, '\\n')); },
  hRooms(el) {
    const rooms = C.hiringRooms(App.M.settings); rooms[el.dataset.school] = el.value.split(/\n+/).map(x => x.trim().replace(/[|;:]/g, ' ')).filter(Boolean);
    Act._setting('Hiring Rooms', Object.keys(rooms).filter(k => rooms[k].length).map(k => k + ': ' + rooms[k].join(' | ')).join('; '), 'Change interview rooms');
  },
  /** Interview times and shared rooms are each one setting, rewritten from the whole list. */
  /** Save the interview times; a renamed time is renamed in the rooms for both schools too, in the same step. */
  _times(list, rename, gone) {
    const spec = list.length ? list.map(p => p.name + ' ' + p.start + '-' + p.end).join('; ') : 'none';
    // 2.105.1 (B-04): a removed time leaves Rooms for both schools too (rename: [old, new]; gone: the removed name)
    const shared = rename || gone ? C.hiringSharedRooms(App.M.settings).map(r => { Object.keys(r.allow).forEach(k => { r.allow[k] = gone ? r.allow[k].filter(t => C.norm(t) !== C.norm(gone)) : r.allow[k].map(t => C.norm(t) === C.norm(rename[0]) ? rename[1] : t); }); return r; }) : null;
    Store.commit('Change interview times', tx => {
      const set = (k, v) => { if (tx.get('Settings', k)) tx.patch('Settings', k, { Value: v }); else tx.put('Settings', { Setting: k, Value: v, Notes: '' }); };
      set('Hiring Interview Times', spec);
      if (shared) set('Hiring Shared Rooms', Act._sharedSpec(shared));
      // Slots labelled with the old name take the new one, so invites and the sign-up form say the same thing.
      if (rename) App.HM.slots.filter(s => C.norm(s.label) === C.norm(rename[0])).forEach(s => tx.patch('Interview Slots', s.key, { Label: rename[1] }));
      // A removed time's name leaves the open slots still to come (the sign-up form's wording); booked and past slots keep theirs, so no invite changes.
      if (gone) App.HM.slots.filter(s => C.norm(s.label) === C.norm(gone) && s.status === 'Open' && s.start > App.HM.now.slice(0, 16)).forEach(s => tx.patch('Interview Slots', s.key, { Label: '' }));
    });
  },
  hTimes(el) {
    const list = App.HM.periods.map(p => Object.assign({}, p)), p = list[+el.dataset.i]; if (!p) return;
    const v = el.dataset.k === 'name' ? el.value.replace(/[;|:,]/g, ' ').replace(/\s+/g, ' ').trim() : C.normTime(el.value);
    if (el.dataset.k !== 'name' && HR.holdBad(el, Act.hTimes, !C.isTime(v))) return;
    el.removeAttribute('aria-invalid');
    if (el.dataset.k === 'name' ? !v : !C.isTime(v)) { UI.toast(el.dataset.k === 'name' ? 'Give the time a name.' : 'Pick a time.', 'err'); UI.render(true); return; }
    if (el.dataset.k === 'name' && list.some((x, i) => i !== +el.dataset.i && C.norm(x.name) === C.norm(v))) { UI.toast('There is already a time called ' + v + '.', 'err'); UI.render(true); return; }
    const was = p.name;
    p[el.dataset.k] = v;
    if (p.end <= p.start) { UI.toast('The end has to be after the start.', 'err'); UI.render(true); return; }
    Act._times(list, el.dataset.k === 'name' && was !== v ? [was, v] : null);
  },
  hTimesAdd() {
    const list = App.HM.periods.slice(), last = list[list.length - 1], st = last && last.end < '23:00' ? last.end : '15:30';
    let name = 'New time', n = 2; while (list.some(p => C.norm(p.name) === C.norm(name))) name = 'New time ' + n++;
    list.push({ name, start: st, end: C.addMin('2000-01-03T' + st, 30).slice(11) }); Act._times(list);
  },
  hTimesDel(el) { const p = App.HM.periods[+el.dataset.i]; Act._times(App.HM.periods.filter((x, i) => i !== +el.dataset.i), null, p ? p.name : ''); },
  _sharedSpec: list => list.filter(r => r.room).map(r => r.room + (r.place ? ' @ ' + r.place : '') + Object.keys(r.allow).filter(k => r.allow[k].length).map(k => ' | ' + k + ': ' + r.allow[k].join(', ')).join('')).join('; '),
  _shared(list) { Act._setting('Hiring Shared Rooms', Act._sharedSpec(list), 'Change rooms for both schools'); },
  hShared(el) {
    const list = C.hiringSharedRooms(App.M.settings), r = list[+el.dataset.i]; if (!r) return;
    r[el.dataset.k] = el.value.replace(/[;|@]/g, ' ').replace(/\s+/g, ' ').trim();
    if (!r.room) { UI.toast('Give the room a name.', 'err'); UI.render(true); return; }
    if (el.dataset.k === 'room' && list.some((x, i) => i !== +el.dataset.i && C.norm(x.room) === C.norm(r.room))) { UI.toast('There is already a room called ' + r.room + '.', 'err'); UI.render(true); return; }
    Act._shared(list);
  },
  hSharedTime(el) {
    const list = C.hiringSharedRooms(App.M.settings), r = list[+el.dataset.i]; if (!r) return;
    const cur = (r.allow[el.dataset.school] || []).filter(x => x !== el.dataset.p);
    if (el.checked) cur.push(el.dataset.p);
    r.allow[el.dataset.school] = App.HM.periods.map(p => p.name).filter(n => cur.indexOf(n) >= 0);
    Act._shared(list);
  },
  hSharedAdd() { const list = C.hiringSharedRooms(App.M.settings); let room = 'New room', n = 2; while (list.some(r => C.norm(r.room) === C.norm(room))) room = 'New room ' + n++; list.push({ room, place: '', allow: {} }); Act._shared(list); },
  hSharedDel(el) { Act._shared(C.hiringSharedRooms(App.M.settings).filter((r, i) => i !== +el.dataset.i)); },
  hText(el) { Act._setting('Hiring Text: ' + el.dataset.name + (el.dataset.part === 'subject' ? ' (subject)' : ''), el.dataset.part === 'body' ? el.value.replace(/\r?\n/g, '\\n') : el.value, 'Change the ' + el.dataset.name + ' email'); },
  hTextReset(el) { Store.commit('Reset the ' + el.dataset.name + ' email', tx => { ['', ' (subject)'].forEach(x => { if (tx.get('Settings', 'Hiring Text: ' + el.dataset.name + x)) tx.del('Settings', 'Hiring Text: ' + el.dataset.name + x); }); }); },
  async hCrit(el) {
    const H = App.HM, started = H.applicants.some(a => ['Interviewed', 'Offer', 'Waitlist', 'Accepted'].indexOf(a.stage) >= 0);
    let v = el.value; if (el.dataset.k === 'Weight') v = Math.max(0, Math.min(5, Number(v) || 0));
    if (el.dataset.k === 'Weight' && started && !await UI.confirm('Change a weight mid-season?', 'Interviews have started, so this changes every applicant’s score. The change is kept in the Change Log.', 'Change it')) { UI.render(true); return; }
    Store.commit('Edit ' + el.dataset.key, tx => tx.patch('Hiring Criteria', el.dataset.key, { [el.dataset.k]: v }));
  },
  hCritAdd() {
    const box = $('#hNewCrit'), name = box ? box.value.replace(/\s+/g, ' ').trim().replace(/[|]/g, ' ') : ''; if (!name) { UI.toast('Type a name for the criterion.', 'err'); return; }
    if (/^Note: /i.test(name) || (Store.rows('Hiring Criteria') || []).some(c => C.norm(c.Criterion) === C.norm(name))) { UI.toast('There is already a criterion called ' + name + '.', 'err'); return; }
    const order = Math.max(0, ...(Store.rows('Hiring Criteria') || []).map(c => Number(c.Order) || 0)) + 1;
    Store.commit('Add criterion ' + name, tx => tx.put('Hiring Criteria', { Criterion: name, Order: order, Weight: 0.25, Source: 'Manual', Rated: C.RATED[1], 'Score 1 Means': '', 'Score 5 Means': '', Active: true, Questions: '' }));
  },
  async hCritDel(el) {
    const k = el.dataset.key, used = (Store.rows('Hiring Scores') || []).filter(r => r.Criterion === k && r.Score !== '' && r.Score !== null && r.Score !== undefined).length;
    if (used) { UI.toast(k + ' already has ' + plural(used, 'score') + '. Untick Use to stop using it; its scores stay on file.', 'err', 7000); return; }
    if (!await UI.confirm('Remove ' + k + '?', 'It leaves the scorecard for every applicant. Nobody has a score for it yet.', 'Remove', 'danger')) return;
    Store.commit('Remove criterion ' + k, tx => tx.del('Hiring Criteria', k));
  },
  hCritOn(el) { Store.commit((el.checked ? 'Use ' : 'Stop using ') + el.dataset.key, tx => tx.patch('Hiring Criteria', el.dataset.key, { Active: el.checked })); },
  hContact(el) {
    if (el.dataset.k === 'Email' && el.value.trim() && !C.EMAIL_OK.test(el.value.trim())) { UI.toast('That isn’t an email address.', 'err', 6000); UI.render(true); return; }
    Store.commit('Edit contact', tx => tx.patch('Hiring Contacts', el.dataset.key, { [el.dataset.k]: el.dataset.k === 'Email' ? el.value.trim().toLowerCase() : el.value })); },
  hContactChk(el) { Store.commit('Edit contact', tx => tx.patch('Hiring Contacts', el.dataset.key, { [el.dataset.k]: el.checked })); },
  hContactAdd() { Store.commit('Add contact', tx => tx.put('Hiring Contacts', { 'Contact Key': H.newKey('Hiring Contacts'), Name: '', Role: 'Librarian', School: '', Room: '', Email: '', 'Room Heads-up': true, Flyer: false, Notes: '' })); },
  hContactDel(el) { Store.commit('Remove contact', tx => tx.del('Hiring Contacts', el.dataset.key)); },
  /** 2.85.0: Done on Season's Next step: the same as ticking it. */
  hTaskDone(el) { Act.hTask({ dataset: { id: el.dataset.id, key: el.dataset.key }, checked: true, closest: () => null }); },
  hTask(el) {
    const id = el.dataset.id, key = el.dataset.key;
    if (el.checked && !App.tmp.hDoneOpen && el.closest && el.closest('.h-check')) setTimeout(() => { const f = $('[data-act="hDoneFold"]'); if (f) f.focus(); }, 0);  // 2.19.0: the step folds away; the cursor goes to "N done"
    Store.commit((el.checked ? 'Done: ' : 'Not done: ') + id, tx => {
      if (key && tx.get('Hiring Checklist', key)) tx.patch('Hiring Checklist', key, { Done: el.checked, 'Done At': el.checked ? App.now() : '' });
      else tx.put('Hiring Checklist', { 'Task Key': H.newKey('Hiring Checklist'), 'School Year': App.viewYear, Phase: '', Task: '', 'Due Date': '', Done: el.checked, 'Done At': el.checked ? App.now() : '', Auto: id, Order: 0, Notes: '' });
    });
  },
  /* Hiring › Setup › To-do (2.11.0): one step's date for this year (blank = back to its rule), and your own steps. */
  hStepDue(el) {
    const id = el.dataset.id, v = /^\d{4}-\d{2}-\d{2}$/.test(el.value) ? el.value : '';
    const row = Store.rows('Hiring Checklist').find(r => r['School Year'] === App.viewYear && r.Auto === id);
    Store.commit('Change the date of a hiring step', tx => {
      if (row) tx.patch('Hiring Checklist', row['Task Key'], { 'Due Date': v });
      else tx.put('Hiring Checklist', { 'Task Key': H.newKey('Hiring Checklist'), 'School Year': App.viewYear, Phase: '', Task: '', 'Due Date': v, Done: false, 'Done At': '', Auto: id, Order: 0, Notes: '' });
    });
  },
  hStepReset(el) { Act.hStepDue({ dataset: { id: el.dataset.id }, value: '' }); },
  hMyStep(el) {
    const k = el.dataset.k, v = k === 'Task' ? el.value.trim() : (/^\d{4}-\d{2}-\d{2}$/.test(el.value) ? el.value : '');
    if (k === 'Task' && !v) { UI.toast('A step needs a name. Use Remove (−) to take it off.', 'err'); UI.render(true); return; }
    Store.commit('Edit a hiring step', tx => tx.patch('Hiring Checklist', el.dataset.key, { [k]: v }));
  },
  hMyStepDel(el) { Store.commit('Remove a hiring step', tx => tx.del('Hiring Checklist', el.dataset.key)); UI.toast('Step removed.', '', 5000, { label: 'Undo' }); },
  hAddTask() {
    const box = $('#hNewTask'), t = box && box.value.trim(); if (!t) return;
    Store.commit('Add a hiring step', tx => tx.put('Hiring Checklist', { 'Task Key': H.newKey('Hiring Checklist'), 'School Year': App.viewYear, Phase: 'Yours', Task: t, 'Due Date': '', Done: false, 'Done At': '', Auto: '', Order: 99, Notes: '' }));
  },
  async hStage(el) {
    const k = el.dataset.key, v = el.value, a = App.HM.byKey[k];
    if (a && a.stage === 'Offer' && a.offerSent && v !== 'Offer' && v !== 'Accepted' && v !== 'Declined' &&
      !await UI.confirm('Take back ' + a.first + '’s offer?', 'The offer email went out ' + C.fmtDate(a.offerSent) + '. Changing the stage doesn’t email them: tell them yourself.', 'Change to ' + v, 'danger')) { UI.render(true); return; }
    if (v === 'Not selected' || v === 'Withdrew') { UI.render(true); Act.hNotSelected(null, v, [k]); return; }  // just this one; your ticks stay
    Act._hStageTo([k], v);
  },
  /** Change stages. Someone moved back before Booked gives up their interview time (the invite is cancelled by Update invites). */
  _hStageTo(keys, v) {
    const H = App.HM, back = ['Applied', 'Needs fix', 'Eligible', 'Invited'].indexOf(v) >= 0;
    const freed = back ? H.slots.filter(s => s.status === 'Booked' && keys.indexOf(s.applicant) >= 0 && s.start > H.now.slice(0, 16)) : [];  // 2.9.3: a past interview stays on record (2.19.1: one earlier today too)
    Store.commit((keys.length === 1 ? HR.who(keys[0]).name : plural(keys.length, 'applicant')) + ': ' + v, tx => {
      keys.forEach(k => tx.patch('Applicants', k, { Stage: v, 'Stage At': App.now(), 'Stage Reason': '' }));
      freed.forEach(s => HR.release(tx, s));
    });
    if (freed.length) UI.toast(plural(freed.length, 'interview time') + ' opened up again. After saving, press Interviews › Update invites to cancel the invite' + (freed.length > 1 ? 's' : '') + '.', '', 6000);
  },
  hStageBulk(el) {
    const v = el.dataset.v, all = Act._hSelected();
    // "To the queue" only for people who haven't booked yet; closed and interviewed students are left alone.
    // Offer and Waitlist: only students you interviewed who haven't answered an offer yet (#170).
    // An offer already emailed stays an offer: move it back by its own Stage menu, which asks first.
    const decide = k => { const a = App.HM.byKey[k]; return ['Interviewed', 'Offer', 'Waitlist'].indexOf(a.stage) >= 0 && a.stage !== v && !(a.stage === 'Offer' && a.offerSent); };
    const keys = v === 'Eligible' ? all.filter(k => ['Applied', 'Needs fix', 'Invited'].indexOf(App.HM.byKey[k].stage) >= 0) : v === 'Offer' || v === 'Waitlist' ? all.filter(decide) : all.filter(k => !App.HM.byKey[k].closed);
    if (keys.length < all.length) UI.toast(plural(all.length - keys.length, 'applicant') + ' left as they are (' + (v === 'Eligible' ? 'already in the queue, booked, interviewed or closed' : v === 'Offer' || v === 'Waitlist' ? 'not interviewed yet, already ' + v + ', or already answered' : 'closed') + ').', '', 6000);
    if (keys.length) Act._hStageTo(keys, v);
    App.tmp.hSel = {}; UI.render();
  },
  hNotSelected(el, stage, only) {
    let keys = only || Act._hSelected();
    if (!only) {  // an offer already emailed is taken back only from its own Stage menu, which asks first
      const kept = keys.filter(k => App.HM.byKey[k].stage === 'Offer' && App.HM.byKey[k].offerSent);
      if (kept.length) { keys = keys.filter(k => kept.indexOf(k) < 0); UI.toast(plural(kept.length, 'applicant') + ' left as they are (their offer email already went out).', '', 6000); }
      const done = keys.filter(k => App.HM.byKey[k].closed || ['Accepted', 'On roster'].indexOf(App.HM.byKey[k].stage) >= 0);  // 2.19.1 (QA): a hire, a decline or a withdrawal isn't overwritten from a selection
      if (done.length) { keys = keys.filter(k => done.indexOf(k) < 0); UI.toast(plural(done.length, 'applicant') + ' left as they are (already decided).', '', 6000); }
    }
    if (!keys.length) return;
    stage = typeof stage === 'string' ? stage : 'Not selected';  // from a button the second argument is the click event
    UI.modal('<div class="modal-h"><div class="modal-t">' + (stage === 'Withdrew' ? 'Withdrew' : 'Not selected') + ': ' + plural(keys.length, 'applicant') + '</div>' + HR.close() + '</div><div class="modal-b stack">' +
      '<label class="field">Reason<select class="sel" id="hReason">' + (stage === 'Withdrew' ? [opt('Withdrew', 'They withdrew', '')] : C.NOT_SELECTED_REASONS.map(r => opt(r, r, ''))).join('') + '</select></label>' +
      '<label class="field">Note (optional)<input class="inp" id="hReasonNote" placeholder="What happened, in your words"></label>' +
      '<p class="muted" style="margin:0">No email is sent now. Send the not-selected letter from Hiring › Offers once every offer is answered.' + (App.HM.slots.some(s => s.status === 'Booked' && keys.indexOf(s.applicant) >= 0 && s.start > App.HM.now.slice(0, 16)) ? ' Their interview time opens again; press Interviews › Update invites after saving to cancel their invite.' : '') + '</p></div>' +
      '<div class="modal-f"><button class="btn" data-act="closeModal">Cancel</button><button class="btn primary" data-act="hNotSelectedGo" data-stage="' + esc(stage) + '" data-keys="' + keys.join(',') + '">Save reason</button></div>');
  },
  hNotSelectedGo(el) {
    const keys = el.dataset.keys ? el.dataset.keys.split(',') : Act._hSelected(), why = ($('#hReason') || {}).value || '', note = (($('#hReasonNote') || {}).value || '').trim();
    UI.closeModal();
    const freed = App.HM.slots.filter(s => s.status === 'Booked' && keys.indexOf(s.applicant) >= 0 && s.start > App.HM.now.slice(0, 16));
    Store.commit(plural(keys.length, 'applicant') + ': ' + el.dataset.stage, tx => {
      keys.forEach(k => tx.patch('Applicants', k, { Stage: el.dataset.stage, 'Stage At': App.now(), 'Stage Reason': why + (note ? ': ' + note : '') }));
      freed.forEach(s => HR.release(tx, s));  // their interview time opens again; the invite is cancelled on Save
    });
    if (!el.dataset.keys || keys.length > 1) App.tmp.hSel = {}; else delete (App.tmp.hSel || {})[keys[0]];
    UI.render();
    if (freed.length) UI.toast(plural(freed.length, 'interview time') + ' opened up again. After saving, press Interviews › Update invites to cancel the invite' + (freed.length > 1 ? 's' : '') + '.', '', 6000);
  },
  /** A card dropped on another stage column. Not selected and Withdrew ask for a reason, as everywhere else. */
  async drop_hStage(el, d) {
    const k = d && d.student, a = App.HM.byKey[k], st = el.dataset.stage; if (!a || !st || a.stage === st) return;
    if (a.stage === 'Offer' && a.offerSent && st !== 'Accepted' && st !== 'Declined' &&
      !await UI.confirm('Take back ' + a.first + '’s offer?', 'The offer email went out ' + C.fmtDate(a.offerSent) + '. Changing the stage doesn’t email them: tell them yourself.', 'Change to ' + st, 'danger')) return;
    if (st === 'Not selected' || st === 'Withdrew') { Act.hNotSelected(null, st, [k]); return; }
    Act._hStageTo([k], st);
  },
  hPaperOpen(el) { App.tmp.hFindOut = HR.findOut(); App.ui.hPaper = el.dataset.key; App.ui.hKey = el.dataset.key; App.persistUI(); UI.render(); window.scrollTo(0, 0); },
  hPaperClose() { App.ui.hPaper = ''; App.tmp.hFindOut = null; App.persistUI(); UI.render(); },
  hPaperView(el) { App.ui.hPaperView = el.dataset.v === 'interview' ? 'interview' : 'app'; App.persistUI(); UI.render(); window.scrollTo(0, 0); },
  hPaperGo(el) { if (!el.dataset.key) return; App.ui.hPaper = App.ui.hKey = el.dataset.key; App.persistUI(); UI.render(); window.scrollTo(0, 0); },
  hPrint() { window.print(); },
  hMarginOpen(el) { App.tmp.hMargin = el.dataset.key + '|' + el.dataset.q; UI.render(); const t = $('[data-fid="hm-' + cssv(el.dataset.key) + '-' + el.dataset.q.replace(/\W/g, '') + '"]'); if (t) t.focus(); },
  hMargin(el) {
    const k = el.dataset.key, q = el.dataset.q, id = HR.marginId(k, q), v = el.value.trim();
    Store.commit('Note on ' + HR.who(k).first + '’s answer', tx => {
      const cur = tx.get('Hiring Scores', id);
      if (!v) { if (cur) tx.del('Hiring Scores', id); return; }
      if (cur) tx.patch('Hiring Scores', id, { Note: v, 'Updated At': App.now() });
      else tx.put('Hiring Scores', { 'Applicant Key': k, Criterion: 'Note: ' + q, 'School Year': App.viewYear, Score: '', Note: v, 'Updated At': App.now() });
    });
    App.tmp.hMargin = '';
  },
  hNotes(el) { Store.commit('Notes: ' + HR.who(el.dataset.key).name, tx => tx.patch('Applicants', el.dataset.key, { Notes: el.value })); },
  hScore(el) {
    const k = el.dataset.key, c = el.dataset.c, id = k + '|' + c, v = el.dataset.v, waited = C.hiringToScore(App.HM).some(a => a.key === k);
    Store.commit(HR.who(k).name + ': ' + c + (v === '' ? ' cleared' : ' ' + v), tx => {
      const cur = tx.get('Hiring Scores', id);
      if (v === '') { if (cur && !cur.Note) tx.del('Hiring Scores', id); else if (cur) tx.patch('Hiring Scores', id, { Score: '' }); return; }
      if (cur) tx.patch('Hiring Scores', id, { Score: Number(v) }); else tx.put('Hiring Scores', { 'Applicant Key': k, Criterion: c, 'School Year': App.viewYear, Score: Number(v), Note: '', 'Updated At': App.now() });
    });
    if (v !== '' && waited) Act._hScoredNext(k);
  },
  /** 2.90.0 (R-118 slice 7, 2321): the last score on a scorecard offers the next one to score, or Book interviews when none are left (job chain 28). */
  _hScoredNext(k) {
    const H = App.HM, left = C.hiringToScore(H);
    if (left.some(a => a.key === k)) return;  // this scorecard still has criteria to score
    const next = left.filter(a => a.key !== k).sort((x, y) => String(x.appliedAt).localeCompare(String(y.appliedAt)) || x.key.localeCompare(y.key))[0];
    const go = next ? { label: 'Next: ' + next.first, run: () => { App.ui.hView = 'unscored'; App.ui.hKey = App.ui.hPaper = next.key; App.tmp.hCritFor = ''; Act.tab({ dataset: { tab: 'h-applicants' } }); } } :
      { label: 'Next: Book interviews', run: () => Act.tab({ dataset: { tab: 'h-interviews' } }) };
    UI.toast(HR.who(k).first + '’s scorecard is done.' + (next ? ' ' + plural(left.length, 'scorecard') + ' left to score.' : ' Nobody else waits to be scored.'), '', 8000, go);
  },
  hScoreNote(el) {
    const k = el.dataset.key, c = el.dataset.c, id = k + '|' + c;
    Store.commit('Note: ' + c, tx => { const cur = tx.get('Hiring Scores', id); if (cur) tx.patch('Hiring Scores', id, { Note: el.value }); else if (el.value.trim()) tx.put('Hiring Scores', { 'Applicant Key': k, Criterion: c, 'School Year': App.viewYear, Score: '', Note: el.value, 'Updated At': App.now() }); });
  },
  hInviteNext(el) { const n = +el.dataset.n || 1; App.tmp.hSel = {}; App.HM.queue.slice(0, n).forEach(a => { App.tmp.hSel[a.key] = true; }); Act.hCompose({ dataset: { kind: 'invite' } }); },

  /* ---------- emails to applicants (from your Google account) */
  async hCompose(el) {
    UI.closePop();
    if (HR.needsSave()) return;
    const kind = el.dataset.kind, keys = el.dataset.key ? [el.dataset.key] : Act._hSelected(), H = App.HM;
    const fits = a => kind === 'fix' ? HR.fixable(a).length > 0 : kind === 'invite' ? ['Applied', 'Needs fix', 'Eligible', 'Invited'].indexOf(a.stage) >= 0 : kind === 'update' ? !a.closed :
      kind === 'offer' ? a.stage === 'Offer' : kind === 'letter' ? a.stage === 'Not selected' && !a.letterSent && (el.dataset.letter === 'interviewed') === a.interviewed :
      kind === 'nextsteps' ? a.hired && !a.nextSteps : true;
    const picked = keys.map(k => H.byKey[k]).filter(Boolean), apps = picked.filter(fits);
    if (!apps.length) { UI.toast(kind === 'fix' ? 'None of them has a rule problem they can fix.' : kind === 'invite' ? 'None of them can be invited: they are already booked, interviewed or closed.' : kind === 'offer' ? 'Set them to Offer first.' : kind === 'letter' ? 'No letter waiting for them.' : kind === 'nextsteps' ? 'Every hire already has their next steps.' : 'Pick applicants first.', 'err', 6000); return; }
    if (apps.length < picked.length) UI.toast(plural(picked.length - apps.length, 'applicant') + ' left out (' + (kind === 'invite' ? 'already booked, interviewed or closed' : kind === 'fix' ? 'nothing they can fix' : kind === 'offer' ? 'not set to Offer' : kind === 'letter' ? 'no letter waiting' : kind === 'nextsteps' ? 'already emailed, or not hired' : 'closed') + ').', '', 6000);
    const badLinks = kind === 'nextsteps' ? [['hrForms', 'HR forms'], ['hrGuide', 'HR forms guide'], ['psJoin', 'ParentSquare join']].filter(x => !/^https?:\/\/\S+$/i.test(H.opt[x[0]] || '')).map(x => x[1]) : [];
    if (badLinks.length) { UI.toast('Add the ' + badLinks.join(' and ') + ' link in Settings › Hiring › Offers and new hires first (a web address, like https://…).', 'err', 9000, HR.showSetting(badLinks[0])); return; }
    if (kind === 'offer' && !HR.form('offer')) { UI.toast('Build the offer reply form first (Hiring › Offers), so the offer has a link.', 'err', 7000); return; }
    let override = false;
    if (kind === 'letter' && H.lettersLocked) {
      if (!await UI.confirm('Send the letters now?', plural(H.openOffers.length, 'offer') + ' still waiting for an answer. If someone declines, you might want to offer a place to one of these students instead.', 'Send anyway', 'danger')) return;
      override = true;
    }
    if (kind === 'invite' && H.opt.limit !== null) { const over = H.interviewing + apps.filter(a => C.HIRING_INTERVIEW_STAGES.indexOf(a.stage) < 0).length - H.opt.limit; if (over > 0) UI.toast('That goes ' + over + ' over your interview limit of ' + H.opt.limit + '.', 'err', 6000); }
    if (kind === 'invite' && !HR.form('interview')) { UI.toast('Build the interview sign-up form first (Interviews tab), so the invite has a link.', 'err', 6000); return; }
    const name = { fix: 'Fix request', invite: 'Interview invite', update: 'Interview update', custom: '', offer: 'Offer', nextsteps: 'Next steps (accepted)', letter: el.dataset.letter === 'interviewed' ? 'Not selected (interviewed)' : 'Not selected (not interviewed)' }[kind];
    const t = name ? HR.text(name) : { subject: 'PiRaiders', body: 'Hi {first},\n\n\n\n{signature}' };
    App.tmp.hMail = { kind, keys: apps.map(a => a.key), subject: t.subject, body: t.body, i: 0, personal: H.opt.personalToo, replyBy: kind === 'offer' ? C.addSchoolDays(H.today, H.opt.replyDays, H.off) : '', override, letter: el.dataset.letter || '' };
    Act._hMailRender();
    try { const c = await Api.hiringCounts({ applicants: App.tmp.hMail.keys }); if (App.tmp.hMail && $('#hmBody')) { App.tmp.hMail.counts = c; Act._hMailRender(); }  /* closed meanwhile: stay closed */ } catch (e) { /* counts are a nicety */ }
  },
  _hMailRender() {
    // A redraw (counts arriving, a new reply date) keeps what was typed and where the cursor was.
    const open = $('#overlay #hmBody'), ae = document.activeElement, keepId = open && ae && ae.id && $('#overlay').contains(ae) ? ae.id : '';
    if (open && App.tmp.hMail) Act._hMailTake(App.tmp.hMail);
    Act._hMailDraw();
    const f = keepId && $('#' + keepId); if (f) f.focus();
  },
  _hMailDraw() {
    const m = App.tmp.hMail, H = App.HM, a = H.byKey[m.keys[m.i]] || H.byKey[m.keys[0]], v = HR.vars(a, m.replyBy ? { replyBy: C.fmtDate(m.replyBy) } : null);
    const c = m.counts, title = { fix: 'Fix request', invite: 'Interview invite', update: 'Interview update', custom: 'Email', offer: 'Offer', nextsteps: 'Next steps', letter: m.letter === 'interviewed' ? 'Not-selected letter (interviewed)' : 'Not-selected letter (not interviewed)' }[m.kind];
    UI.modal('<div class="modal-h"><div class="modal-t">' + title + ': ' + plural(m.keys.length, 'applicant') + '</div>' + HR.close() + '</div><div class="modal-b stack">' +
      '<label class="field">Subject<input class="inp" id="hmSubj" data-draft value="' + esc(m.subject) + '"></label>' +
      '<label class="field">Message<span class="hint">' + (m.kind === 'offer' ? '{first}, {replyBy}, {replyLink}, {hiringFor}' : m.kind === 'nextsteps' ? '{first}, {hrFormsLink}, {hrGuideLink}, {parentSquareLink}, {hiringFor}' : m.kind === 'letter' ? '{first}, {hiringFor}, {applyAgain}' : '{first}, {fixDue}, {issues}, {editLink}, {signupLink}, {pickBy}, {length}, {notice}, {when}, {where}') + ' are filled in for each person</span><textarea class="inp" id="hmBody" data-draft style="min-height:200px">' + esc(m.body) + '</textarea></label>' +
      (m.kind === 'offer' ? '<label class="field" style="max-width:240px">Reply by<input class="inp" type="date" id="hmReplyBy" data-draft value="' + esc(m.replyBy) + '" data-change="hMailReplyBy"></label>' : '') +
      '<div class="row" style="gap:8px"><button class="icon-btn sm" data-act="hMailStep" data-d="-1" aria-label="Previous"' + (m.i ? '' : ' disabled') + '>' + icon('left') + '</button><b>' + esc(a.name) + '</b><span class="muted">' + (m.i + 1) + ' of ' + m.keys.length + '</span><button class="icon-btn sm" data-act="hMailStep" data-d="1" aria-label="Next"' + (m.i < m.keys.length - 1 ? '' : ' disabled') + '>' + icon('right') + '</button></div>' +
      '<pre class="cmp-preview" style="white-space:pre-wrap;max-height:260px;overflow:auto">' + esc(C.fillText(m.subject, v)) + '\n\n' + esc(C.fillText(m.body, v).replace(/\{editLink\}/g, '[their own edit link]')) + '</pre>' +
      (App.HM.opt.personalToo ? '<label class="check"><input type="checkbox" id="hmPersonal"' + (m.personal ? ' checked' : '') + '>Also send to personal emails on file' + (c ? ' (' + c.personal + ' of ' + c.applicants + ')' : '') + '</label>' :
        '<p class="muted" style="margin:4px 0;font-size:13px">School emails only: personal emails are off in Settings › Hiring › Emails and signature.</p>') +  // 2.21.0 (decision 605): the server sends none then
      (m.kind === 'fix' ? '<div class="note">They have until ' + esc(C.fmtDate(HR.fixDue())) + ' (' + App.HM.opt.fixDays + ' school days). ' + (m.keys.every(k => ['Applied', 'Eligible', 'Needs fix'].indexOf((App.HM.byKey[k] || {}).stage) >= 0) ? 'Their stage becomes Needs fix.' : 'Applied and Eligible become Needs fix; anyone further along keeps their stage and interview.') + (c && c.editLinks < c.applicants ? ' <b>' + (c.applicants - c.editLinks) + ' have no edit link yet (sync first); they are skipped.</b>' : '') + '</div>' : '') +
      (m.kind === 'invite' ? '<div class="note">Their stage becomes Invited. They pick a time on the sign-up form.</div>' : '') +
      (m.kind === 'offer' ? '<div class="note">They answer on the offer reply form by ' + esc(C.fmtDate(m.replyBy)) + '. Their stage stays Offer until they do; then it becomes Accepted or Declined by itself.</div>' : '') +
      (m.kind === 'nextsteps' ? '<div class="note">Each hire gets it once (school and summer email). New hires shows it as <b>Next steps emailed</b>.</div>' : '') +
      (m.kind === 'letter' ? '<div class="note">' + (m.override ? '<b>Sent before every offer is answered (your call).</b> ' : '') + 'Each letter is recorded, so nobody gets it twice. Students who aren’t seniors next year also get a line asking them to apply again.</div>' : '') + '</div>' +
      '<div class="modal-f"><button class="btn" data-act="closeModal">Cancel</button><button class="btn primary" data-act="hMailSend">Send ' + plural(m.keys.length, 'email') + '</button></div>', { wide: true });
  },
  hMailStep(el) { const m = App.tmp.hMail; Act._hMailTake(m); m.i = Math.max(0, Math.min(m.keys.length - 1, m.i + (+el.dataset.d))); Act._hMailRender(); },
  _hMailTake(m) { m.subject = $('#hmSubj').value; m.body = $('#hmBody').value; m.personal = $('#hmPersonal') ? $('#hmPersonal').checked : false; const rb = $('#hmReplyBy'); if (rb && C.isDate(rb.value)) m.replyBy = rb.value; },
  hMailReplyBy(el) { const m = App.tmp.hMail; if (!m) return; if (!C.isDate(el.value) || el.value < App.HM.today) { UI.toast('Pick a date from today on.', 'err'); el.value = m.replyBy; return; } Act._hMailTake(m); Act._hMailRender(); },
  async hMailSend(el) {
    const m = App.tmp.hMail; Act._hMailTake(m);
    const left = (m.subject + ' ' + m.body).match(/\{(hrFormsLink|hrGuideLink|parentSquareLink)\}/g) || [];
    const vv = HR.vars(null), unset = left.filter((x, i) => left.indexOf(x) === i && !/^https?:\/\//i.test(vv[x.slice(1, -1)] || ''));
    if (unset.length) { const names = unset.map(x => ({ '{hrFormsLink}': 'HR forms', '{hrGuideLink}': 'your HR forms guide', '{parentSquareLink}': 'Join ParentSquare' })[x]); UI.toast('Add the missing link first (Settings › Hiring › Offers and new hires): ' + names.join(', '), 'err', 9000, HR.showSetting(names[0])); return; }
    el.disabled = true; el.textContent = 'Sending…';
    const messages = m.keys.map(k => { const v = HR.vars(App.HM.byKey[k], m.replyBy ? { replyBy: C.fmtDate(m.replyBy) } : null); return { applicant: k, subject: C.fillText(m.subject, v), body: C.fillText(m.body, v) }; });
    try {
      const res = await Api.hiringEmail({ kind: m.kind, year: App.viewYear, messages, personal: m.personal, replyBy: m.replyBy || undefined, override: m.override || undefined });
      UI.closeModal(); App.tmp.hMail = null; App.tmp.hSel = {};
      HR.adopt(res); UI.toast(res.message, res.skipped && res.skipped.length ? 'err' : '', 7000);
    } catch (e) { el.disabled = false; el.textContent = 'Send'; UI.toast('Not sent: ' + e.message, 'err', 8000); }
  },
  async hAsk(el) {
    const r = App.HM.refs.find(x => x.key === el.dataset.key); if (!r || HR.needsSave()) return;
    const t = HR.text('Ask the student'), v = HR.vars(r.app, { refName: r.name, requested: C.fmtDate(r.requested) });
    // backlog B-09 (HI-11): this one the app sends itself (the other reference buttons open Outlook), so the window says so in those words
    if (!await UI.confirm('Ask ' + r.app.first + ' to check in?', C.fillText(t.body, v) + '\n\n(The app sends this one itself, to their school email only. It doesn’t open Outlook.)', 'Send it')) return;
    try { const res = await Api.hiringEmail({ kind: 'ask', year: App.viewYear, refs: [r.key], personal: false, messages: [{ applicant: r.applicant, subject: C.fillText(t.subject, v), body: C.fillText(t.body, v) }] }); HR.adopt(res); UI.toast(res.message); }
    catch (e) { UI.toast('Not sent: ' + e.message, 'err'); }
  },

  /* ---------- references (Outlook) */
  async hRefLinks(el) {
    if (HR.needsSave()) return;
    el.disabled = true;
    try { const res = await Api.hiringRefLinks({ year: App.viewYear, keys: el.dataset.keys.split(',') }); HR.adopt(res); UI.toast('Form links ready. Click Email from Outlook to send each one.'); }
    catch (e) { UI.toast('Couldn’t make the links: ' + e.message, 'err'); el.disabled = false; }
  },
  hRefReplied(el) {
    const r = App.HM.refs.find(x => x.key === el.dataset.key); if (!r) return;
    const sel = id => '<select class="sel sm" id="' + esc(id) + '">' + opt('', '—', '') + [1, 2, 3, 4, 5].map(n => opt(n, n, '')).join('') + '</select>';
    UI.modal('<div class="modal-h"><div class="modal-t">' + 'Manual entry: ' + esc(r.name) + '</div>' + HR.close() + '</div><div class="modal-b stack">' +
      '<div class="row" style="gap:12px"><label class="field">Reliability' + sel('hrr1') + '</label><label class="field">Work ethic' + sel('hrr2') + '</label><label class="field">Teamwork' + sel('hrr3') + '</label></div>' +
      '<p class="muted" style="margin:0">For a reference who answered by email, phone or in person. Ratings are optional.</p>' +
      '<label class="field">What they said<textarea class="inp" id="hrrC" placeholder="A line or two"></textarea></label>' +
      '<label class="check"><input type="checkbox" id="hrrD">They declined (don’t know the student well enough)</label></div>' +
      '<div class="modal-f"><button class="btn" data-act="closeModal">Cancel</button><button class="btn primary" data-act="hRefRepliedGo" data-key="' + esc(r.key) + '">Save</button></div>');
  },
  hRefRepliedGo(el) {
    const n = id => { const v = ($('#' + id) || {}).value; return v ? Number(v) : ''; }, k = el.dataset.key;
    const f = { Status: $('#hrrD').checked ? 'Declined' : 'Replied', 'Replied At': App.now(), Reliability: n('hrr1'), 'Work Ethic': n('hrr2'), Teamwork: n('hrr3'), Comment: $('#hrrC').value.trim() };
    UI.closeModal(); Store.commit('Reference replied', tx => tx.patch('References', k, f));
  },

  /* ---------- interviews */
  hAddSlots() {
    const has = {}; App.HM.slots.forEach(s => { if (s.status !== 'Cancelled') has[s.date] = 1; });  // 2.90.0 (R-118 slice 7, 2322): start on a day with no slots yet
    const H = App.HM, schools = (App.M.db.Campuses || []).map(c => c.School).filter(Boolean), d0 = (() => { let d = C.addDays(H.today, 1), n = 0; while (n++ < 60 && ([0, 6].indexOf(new Date(d + 'T12:00:00').getDay()) >= 0 || (H.off && H.off[d]) || has[d])) d = C.addDays(d, 1); return d; })();  // 2.83.1 (Fix now #10, HH-7): the next school day, not a day off
    const p0 = H.periods.find(p => C.norm(p.name) === C.norm(H.opt.slotTime)) || H.periods.find(p => /^a lunch$/i.test(p.name)) || H.periods[0] || { name: '', start: '12:40', end: '13:10' };  // 2.22.0 (decision 630)
    UI.modal('<div class="modal-h"><div class="modal-t">Add interview slots</div>' + HR.close() + '</div><div class="modal-b stack">' +
      '<div class="grid-2"><label class="field">From<input class="inp" type="date" id="hasFrom" value="' + d0 + '"></label><label class="field">Until<input class="inp" type="date" id="hasTo" value="' + d0 + '"></label></div>' +
      '<div class="row" style="gap:8px">' + ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'].map((d, i) => '<label class="check"><input type="checkbox" class="hasDay" value="' + (i + 1) + '" checked>' + d + '</label>').join('') + '</div>' +
      '<div class="grid-2"><label class="field">School<select class="sel" id="hasSchool" data-change="hAddSlotsPick">' + schools.map(s => opt(s, HR.campus(s), '')).join('') + '</select></label>' +
        '<label class="field">When<span class="hint">From Settings › Hiring › Times and booking</span><select class="sel" id="hasWhen" data-change="hAddSlotsPick">' + H.periods.map(p => opt(p.name, p.name + ' (' + HR.trange(p.start, p.end) + ')', p0.name)).join('') + opt('', 'Other time', p0.name) + '</select></label></div>' +
      '<div class="grid-2"><label class="field">Start<input class="inp" type="time" id="hasStart" value="' + p0.start + '" data-change="hAddSlotsPick"></label><label class="field">End<input class="inp" type="time" id="hasEnd" value="' + p0.end + '" data-change="hAddSlotsPick"></label></div>' +
      '<div class="grid-2"><label class="field">Interview length (minutes)<span class="hint">Splits the time into slots. Blank = one slot.</span><input class="inp" type="number" min="5" id="hasLen" value="' + H.opt.slotLen + '" data-change="hAddSlotsPick"></label>' +
        '<label class="field">Room<span class="hint">Or let the student pick</span><select class="sel" id="hasRoom"></select></label></div>' +
      '<div class="note" id="hasPreview"></div>' +
      '<p class="muted" style="margin:0">A room you choose here counts as confirmed. Slots that clash with a PiRaiders shift or your Outlook calendar are flagged.</p></div>' +
      '<div class="modal-f"><button class="btn" data-act="closeModal">Cancel</button><button class="btn primary" data-act="hAddSlotsGo">Add slots</button></div>');
    Act.hAddSlotsPick({ id: 'hasWhen' });
  },
  /** Keep the Add slots dialog consistent: a time of day fills start and end; the room list follows the school and time. */
  hAddSlotsPick(el) {
    const H = App.HM, when = $('#hasWhen'), st = $('#hasStart'), en = $('#hasEnd'); if (!when) return;
    if (el && el.id === 'hasWhen') { const p = H.periods.find(x => x.name === when.value); if (p) { st.value = p.start; en.value = p.end; } }
    else if (el && (el.id === 'hasStart' || el.id === 'hasEnd')) when.value = C.periodOf(H.periods, st.value) || '';
    const room = $('#hasRoom'), keep = room.value;
    room.innerHTML = HR.roomOpts(C.roomsFor(App.M.settings, $('#hasSchool').value, when.value)); room.value = keep;
    const n = C.splitTimes(st.value, en.value, Number($('#hasLen').value) || 0);
    $('#hasPreview').textContent = n.length ? plural(n.length, 'slot') + ' a day: ' + n.map(x => C.fmtTime(x[0])).join(', ') + (when.value ? ' (' + when.value + ')' : '') : 'Check the start, end and length.';
  },
  hAddSlotsGo() {
    const from = $('#hasFrom').value, to = $('#hasTo').value || from, days = $$('.hasDay').filter(x => x.checked).map(x => +x.value);
    const st = $('#hasStart').value, en = $('#hasEnd').value, len = Number($('#hasLen').value) || 0, school = $('#hasSchool').value, room = $('#hasRoom').value, MAX = 200;
    const label = $('#hasWhen').value || C.periodOf(App.HM.periods, st) || '';
    const times = C.splitTimes(st, en, len);
    if (!C.isDate(from) || !times.length || to < from) { UI.toast('Check the dates and times.', 'err'); return; }
    const out = [];
    const have = {}; App.HM.slots.forEach(s => { if (s.status !== 'Cancelled') have[s.date + '|' + s.start.slice(11) + '|' + s.school] = 1; });
    let dup = 0, more = false; const offs = [];
    for (let d = from; d <= to; d = C.addDays(d, 1)) {
      if (days.indexOf(C.weekday(d)) >= 0 && App.HM.off && App.HM.off[d]) offs.push(d);
      if (days.indexOf(C.weekday(d)) < 0 || (App.HM.off && App.HM.off[d])) continue;  // weekdays you ticked, school holidays skipped
      times.forEach(t => { if (have[d + '|' + t[0] + '|' + school]) dup++; else if (out.length < MAX) out.push([d, t[0], t[1]]); else more = true; });
    }
    // 2.83.1 (Fix now #10, HH-7): say why nothing matched.
    if (!out.length) { UI.toast(dup ? 'Those slots are already there.' : offs.length ? 'No school days in that range: ' + offs.slice(0, 3).map(d => C.fmtDate(d)).join(', ') + (offs.length > 3 ? '…' : '') + (offs.length === 1 ? ' is a day off' : ' are days off') + ' (Settings › General › School calendar). Pick other dates.' : 'None of the weekdays you ticked is in that range. Tick more days or change the dates.', 'err', 9000); return; }
    UI.closeModal();
    const used = [];
    Store.commit('Add ' + plural(out.length, 'interview slot'), tx => out.forEach(x => {
      const key = H.newKey('Interview Slots', used); used.push(key);
      tx.put('Interview Slots', { 'Slot Key': key, 'School Year': App.viewYear, Date: x[0], Start: x[1], End: x[2], Label: label, School: school, Room: room, 'Room Preference': '', 'Room Confirmed': !!room, Status: 'Open', 'Applicant Key': '', 'Booked At': '', 'Calendar Event ID': '', 'Reminder Sent At': '', Notes: '', 'Updated At': App.now() });
    }));
    // 2.90.0 (R-118 slice 7, 2315): the message says what's next, and the cursor goes to it (step 2's blue button).
    UI.toast('Added ' + plural(out.length, 'slot') + (dup ? ' (' + plural(dup, 'was', 'were') + ' already there)' : '') + (more ? '. That’s the most at once; add the rest after ' + C.fmtDate(out[out.length - 1][0]) : '') + '. Next: ' + (HR.form('interview') ? 'Save and refresh times' : 'Build the sign-up form') + ' (step 2), so students can pick them.', more ? 'err' : '', 8000);  // bug-check: no form yet, step 2's button builds it
    if (App.ui.tab === 'h-interviews') setTimeout(() => { const b = $('[data-book-step="form"] .btn.primary'); if (b && !$('#overlay')) b.focus(); }, 0);
  },
  /** 2.90.0 (R-118 slice 7, 2314, 2316): step 2 of Book interviews. Saves your edits first (like Send now, 2216), then puts the open
   * times on the sign-up form; its message offers Next: Invite the next N… when someone waits (job chain 29). */
  async hBookRefresh(el) {
    if (App.readOnly() || Act._hBooking) return;
    Act._hBooking = true; const was = el && el.textContent; if (el && el.tagName) { el.disabled = true; el.textContent = 'Working…'; }
    try {
      const n = Store.pending.size;
      if (n) { await App.save(false, true); if (Store.pending.size) return; }  // the save failed or met a conflict: it said so; nothing is refreshed
      const res = await Api.hiringBuildForm({ kind: 'interview', year: App.viewYear }); HR.adopt(res);
      const b = Views['h-interviews'].bookState(App.HM);
      const next = b.step === 'invite' ? { label: 'Next: Invite the next ' + b.n + '…', run: () => Act.hInviteNext({ dataset: { n: String(b.n) } }) } : null;
      const owed = C.invitesPending(App.HM, Store.work).total;
      const t = UI.toast((n ? 'Saved ' + plural(n, 'change') + ' to the Sheet. ' : '') + plural(b.onForm, 'time') + ' on the sign-up form' + (Api.demo ? ' (in the preview there is no real form)' : '') + '.' + (owed ? ' ' + plural(owed, 'invite change') + ' not sent yet: Update invites.' : ''), '', 9000, next);
      if (next && App.ui.tab === 'h-interviews') setTimeout(() => { const f = (t && t.isConnected && t.querySelector('button')) || $('[data-book-step="invite"] .btn.primary'); if (f && !$('#overlay')) f.focus(); }, 0);
    } catch (e) { UI.toast('Couldn’t refresh the sign-up form: ' + e.message, 'err', 8000); }
    finally { Act._hBooking = false; if (el && el.isConnected) { el.disabled = false; el.textContent = was; } }
  },
  hSlot(el) {
    const s = App.HM.slotByKey[el.dataset.key], k = el.dataset.k; let v = el.value;
    if ((k === 'Start' || k === 'End') && v) v = C.normTime(v);
    const st = k === 'Start' ? v : s.start.slice(11), en = k === 'End' ? v : s.end.slice(11);
    const wrong = (k === 'Date' && !C.isDate(v)) || ((k === 'Start' || k === 'End') && (!C.isTime(v) || en <= st));
    if ((k === 'Date' || k === 'Start' || k === 'End') && HR.holdBad(el, Act.hSlot, wrong)) return;
    if (wrong) {
      UI.toast(k === 'Date' ? 'Pick a date.' : 'The interview has to end after it starts.', 'err'); UI.render(true); return;
    }
    el.removeAttribute('aria-invalid');
    if (v === ({ Date: s.date, Start: s.start.slice(11), End: s.end.slice(11) })[k]) return;  // left the box with the time it had
    const f = { [k]: v };
    if (k === 'Room') f['Room Confirmed'] = false;
    if (k === 'Date' || k === 'Start') f['Reminder Sent At'] = '';
    // A slot labelled with one of your interview times follows its new start time ("A lunch" moved to 1:15 becomes "B lunch").
    if (k === 'Start' && (!s.label || App.HM.periods.some(p => p.name === s.label))) f.Label = C.periodOf(App.HM.periods, v) || '';
    Store.commit('Interview ' + C.fmtDate(s.date) + ': ' + k.toLowerCase(), tx => tx.patch('Interview Slots', s.key, f));
  },
  hSlotOk(el) { Store.commit(el.checked ? 'Room confirmed' : 'Room not confirmed', tx => tx.patch('Interview Slots', el.dataset.key, { 'Room Confirmed': el.checked })); },
  async hSlotCancel(el) {
    const s = App.HM.slotByKey[el.dataset.key], a = s.applicant ? App.HM.byKey[s.applicant] : null;
    if (a && !await UI.confirm('Cancel ' + a.first + '’s interview?', 'Save, then press Update invites to cancel the calendar invite. ' + (a.stage === 'Booked' ? a.first + ' goes back to Invited, so they can pick a new time. Send them an update email afterwards if you like.' : a.first + ' stays ' + a.stage + '.'), 'Yes, cancel it', 'danger')) return;
    Store.commit('Cancel interview slot', tx => {
      tx.patch('Interview Slots', s.key, { Status: 'Cancelled' });
      if (a && a.stage === 'Booked') tx.patch('Applicants', a.key, { Stage: 'Invited', 'Stage At': App.now(), 'Stage Reason': 'Interview cancelled ' + C.fmtDate(s.date) });
    });
  },
  hSlotReopen(el) { const s = App.HM.slotByKey[el.dataset.key]; Store.commit('Reopen interview slot', tx => HR.release(tx, s)); },
  hMove(el) {
    const from = App.HM.slotByKey[el.dataset.key], to = App.HM.slotByKey[el.value]; if (!from || !to) return;
    // The student's invite moves with them (one update in Outlook). A time that still holds someone else's invite needs Update invites first, or that invite would never be cancelled.
    if (from.eventId && to.eventId && to.eventId !== from.eventId) { UI.toast('That time still has the last student’s invite. Press Interviews › Update invites first to cancel it, then move.', 'err', 8000); UI.render(); return; }
    Store.commit('Move ' + HR.who(from.applicant).first + ' to ' + C.fmtDate(to.date), tx => {
      tx.patch('Interview Slots', to.key, Object.assign({ Status: 'Booked', 'Applicant Key': from.applicant, 'Booked At': App.now(), 'Room Preference': from.pref, 'Reminder Sent At': '', Notes: C.slotWithNote(to.notes, C.slotNote(from.notes)) },
        from.eventId ? { 'Calendar Event ID': from.eventId, 'Invite Sent': from.applicant + ':moved' } : {}));
      HR.release(tx, from, from.eventId ? { 'Calendar Event ID': '', 'Invite Sent': '' } : {});
    });
    if (App.ui.iSlot === from.key) {  // 2.19.0 (QA): the panel follows the student to the new time, cursor included
      App.ui.iSlot = to.key; App.persistUI(); UI.render();
      setTimeout(() => { const f = $('[data-slot-edit="' + cssv(to.key) + '"] input:not([disabled])'); if (f) f.focus(); }, 0);
    }
  },
  hInterviewed(el) {
    UI.closePop();
    const s = App.HM.slotByKey[el.dataset.key];
    Store.commit(HR.who(s.applicant).name + ': interviewed', tx => tx.patch('Applicants', s.applicant, { Stage: 'Interviewed', 'Stage At': App.now(), 'Stage Reason': '' }));
    // Straight to the scorecard, beside the application, while the interview is fresh.
    App.ui.hKey = App.ui.hPaper = s.applicant; App.tmp.hCritFor = ''; Act.tab({ dataset: { tab: 'h-applicants' } });
    const n = $('#hScoreNow'); if (n && n.scrollIntoView) n.scrollIntoView({ block: 'center', behavior: UI.scrollHow() });  // R-142 part 2: glides on a click
    UI.toast('Marked interviewed. Score it now, while it’s fresh.', '', 5000);
  },
  async hCalendar(el) {
    if (HR.needsSave()) return;
    if (el) el.disabled = true;
    try { const res = await Api.hiringCalendar({ year: App.viewYear }); HR.adopt(res); UI.toast(res.message, res.errors && res.errors.length ? 'err' : '', 8000); }
    catch (e) { UI.toast('Calendar: ' + e.message, 'err', 8000); }
    finally { if (el) el.disabled = false; }
  },
  async hBuildForm(el) {
    if (HR.needsSave()) return;
    el.disabled = true; const was = el.textContent; el.textContent = 'Working…';
    try { const res = await Api.hiringBuildForm({ kind: el.dataset.kind, year: App.viewYear }); HR.adopt(res); UI.toast(res.message, '', 8000); }
    catch (e) { UI.toast('Couldn’t build the form: ' + e.message, 'err', 8000); el.disabled = false; el.textContent = was; }
  },
  async hFormOpen(el) {
    const open = el.dataset.open === '1';
    if (!open && !await UI.confirm('Close the application form?', 'Students can no longer apply. Applicants can still edit to fix their applications.', 'Close it')) return;
    try { const res = await Api.hiringFormAccepting({ year: App.viewYear, open }); HR.adopt(res); UI.toast(res.message); } catch (e) { UI.toast(e.message, 'err'); }
  },
  async hSync(el) {
    if (el) el.disabled = true;
    try { const res = await Api.hiringSync(App.viewYear); HR.adopt(res); UI.toast(res.message, res.failed ? 'err' : '', 7000); }
    catch (e) { UI.toast('Couldn’t sync: ' + e.message, 'err'); }
    finally { if (el) el.disabled = false; }
  },
  async hAuto(el) { try { const r = await Api.hiringAutomation({ on: el.dataset.on === '1' }); App.tmp.hAuto = r.on; UI.toast(r.message); UI.render(); } catch (e) { UI.toast(e.message, 'err'); } },
  async hAutoCheck() { try { const r = await Api.hiringAutomationState(); App.tmp.hAuto = r.on; UI.render(); } catch (e) { UI.toast(e.message, 'err'); } }
});

/* Outlook links: a real <a href="mailto:"> (an app action would block it). Clicking one records the
 * request or reminder date (and copies a long letter for pasting). */
document.addEventListener('click', e => {
  const a = e.target.closest && e.target.closest('a[data-mail]'); if (!a) return;
  if (a.dataset.copy) UI.copy(a.dataset.copy, null, 'Letter');
  const k = a.dataset.key, kind = a.dataset.mail; if (!k || App.readOnly()) return;
  const had = Store.pending.size;
  Store.commit(kind === 'remind' ? 'Reference reminder sent' : 'Reference request sent', tx => tx.patch('References', k, kind === 'remind' ? { 'Reminded At': App.now() } : { Status: 'Requested', 'Requested At': App.now() }));
  if (!had) App.save(false, true);  // only this change: keep the timer honest without a separate Save (2.94.0, 5-second test: quietly, one message)
  // 2.83.1 (Fix now #16, HH-15): closed Outlook without sending? One press takes the date back off (and saves, as the click did).
  const mine = Store.undo[Store.undo.length - 1];
  const next = Views['h-references'].next(k);  // 2.94.0 (2349; DESIGN.md › Job chains, 30): the next reference waiting
  UI.toast(kind === 'remind' ? 'Reminder recorded for today. Send it in Outlook.' : 'Request recorded: the timer starts today. Send it in Outlook.', '', 12000,
    [{ label: 'I didn’t send it', run: () => { if (mine && Store.undo[Store.undo.length - 1] === mine) { Store.undoStep(); if (!had) App.save(); UI.toast(kind === 'remind' ? 'Reminder taken back: the earlier date stands.' : 'Request taken back.'); } else UI.toast('Newer edits came after that one. Use Undo at the top to step back in order.'); } }].concat(next ? [next] : []));
});

document.addEventListener('keydown', e => {
  if (App.ui.tab !== 'h-applicants' || !App.ui.hPaper || e.ctrlKey || e.metaKey || e.altKey) return;
  const t = (e.target.tagName || '').toLowerCase(); if (t === 'input' || t === 'textarea' || t === 'select' || $('#overlay') || $('#pop')) return;
  const a = App.HM.byKey[App.ui.hPaper], crit = App.HM.activeCriteria;
  // Rate without the mouse: 0–5 scores the outlined criterion and moves on; arrows move.
  const order = a ? HR.critOrder(a) : [];  // the criteria you can rate, in the order the scorecard shows them
  if (a && /^[0-5]$/.test(e.key) && order.length && !App.readOnly()) {
    e.preventDefault(); const i = HR.critFocus(a); if (order.indexOf(i) < 0) return;
    Act.hScore({ dataset: { key: a.key, c: crit[i].name, v: e.key } });
    App.tmp.hCritFor = a.key; App.tmp.hCrit = order[Math.min(order.length - 1, order.indexOf(i) + 1)]; UI.render(true); return;
  }
  if (a && (e.key === 'ArrowDown' || e.key === 'ArrowUp') && order.length) {
    e.preventDefault(); const at = Math.max(0, order.indexOf(HR.critFocus(a)));
    App.tmp.hCritFor = a.key; App.tmp.hCrit = order[Math.max(0, Math.min(order.length - 1, at + (e.key === 'ArrowDown' ? 1 : -1)))]; UI.render(true);
    const f = $('.h-crit.focus'); if (f && f.scrollIntoView) f.scrollIntoView({ block: 'nearest' }); return;
  }
  if (e.key !== '[' && e.key !== ']') return;
  const keys = $$('[data-act="hPaperGo"]').map(x => x.dataset.key), key = e.key === '[' ? keys[0] : keys[1];
  if (key) { e.preventDefault(); Act.hPaperGo({ dataset: { key } }); }
});
document.addEventListener('toggle', e => {
  const d = e.target; if (!d || !d.dataset || !d.dataset.det) return;
  App.tmp.hDet = App.tmp.hDet || {}; App.tmp.hDet[d.dataset.det] = d.open;
  if (d.open && /^tx-/.test(d.dataset.det) && !d.querySelector('.cmp-preview')) UI.render(true);  // show the email's preview
}, true);

/* After a save that changed interview slots, rooms or contacts: say how many invite changes wait for Update invites. */
App.afterSave.push(changes => {
  // Your changes to interviews, rooms or contacts wait for Interviews › Update invites (your call on #107).
  const touched = changes.some(c => c.table === 'Interview Slots' || c.table === 'Hiring Contacts' || (c.table === 'Settings' && /^Hiring (Rooms|Shared Rooms|Interview Times|Calendar Invites To)$/.test(c.key)));
  if (!touched || !App.HM || Act._hBooking) return;  // 2.90.0: Save and refresh times says it in its own one message
  const n = C.invitesPending(App.HM, Store.work).total;
  if (n) UI.toast('Saved. ' + plural(n, 'invite change') + ' not sent yet: Interviews › Update invites.', '', 7000);
});

/* Outlook busy times: read once per visit when you open Interviews. */
const _hRender = Views['h-interviews'].render;
Views['h-interviews'].render = function () {
  if (App.HM && App.HM.opt.busyUrl && !App.tmp.hBusyLoading && !(App.tmp.hBusy && App.tmp.hBusy.year === App.viewYear)) {
    App.tmp.hBusyLoading = true;
    Api.hiringBusy({ from: App.HM.today, to: App.HM.dates.interviews > App.HM.today ? App.HM.dates.interviews : C.addDays(App.HM.today, 60) })
      .then(r => { App.tmp.hBusy = { year: App.viewYear, list: r.busy || [], message: r.message }; App.tmp.hBusyLoading = false; if (App.ui.tab === 'h-interviews') UI.render(); })
      .catch(e => { App.tmp.hBusy = { year: App.viewYear, list: [], message: 'Couldn’t read Outlook: ' + e.message }; App.tmp.hBusyLoading = false; });
  }
  return _hRender.call(this);
};

// 2.19.0: crossing phone width redraws Applicants (cards) and Interviews › List (boxes under the row).
['(max-width: 560px)', '(max-width: 1024px)'].forEach(q => {
  try {
    const m = window.matchMedia(q), f = () => { if (App.M && App.ui && (App.ui.tab === 'h-applicants' || App.ui.tab === 'h-interviews')) UI.render(); };
    if (m.addEventListener) m.addEventListener('change', f); else if (m.addListener) m.addListener(f);
  } catch (e) { /* no matchMedia */ }
});
FIND.after.applicants = () => { if (App.ui.tab === 'h-applicants' && !App.ui.hPaper) Act._hFindUntick(); };  // 2.111.1 (B-23, 2487)

/* R-153: Look now, the window, Use it and Not that one (Hiring settings › Offers and new hires › Pay schedule, next year). */
Object.assign(Act, {
  async payLook() {
    if (App.tmp.payBusy) return;
    if (Store.pending.size) { UI.toast('Save first, then look.', 'err'); return; }
    App.tmp.payBusy = true;
    try {
      const res = await Api.payrollLook({ year: App.viewYear });
      if (res.db) { Store.rebase(res.db, res.revision); App.rebuild(); }
      UI.render();
      if (res.seen && res.seen.state === 'new') Act.payOpen(); else UI.toast(res.message, res.seen && (res.seen.state === 'unread' || res.seen.state === 'none') ? 'err' : 'ok', 8000);
    } catch (e) { UI.toast('Couldn’t look at the Payroll page: ' + e.message, 'err', 10000); }
    finally { App.tmp.payBusy = false; }
  },
  payOpen() { UI.modal(HR.payHtml(App.HM.forYear), { tag: 'payroll' }); },
  payUse(el) {
    const y = el.dataset.year, v = C.payrollOffer(App.M.settings, y); if (!v) { UI.closeModal(); return; }
    const yy = y.replace(/^(\d{4})-\d{2}(\d{2})$/, '$1-$2');
    Act._setting(C.PAY_SCHEDULE_PREFIX + y, v.url, 'Use the new pay schedule for ' + yy);
    UI.closeModal(); UI.render();
    UI.toast('Pay schedule, ' + yy + ' is set: the ' + yy + ' welcome email has it.', 'ok', 6000, { label: 'Undo', run: () => { Store.undoStep(); UI.render(); } });
  },
  payNo(el) {
    const y = el.dataset.year, v = C.payrollSeen(App.M.settings, y); if (!v.url) { UI.closeModal(); return; }
    Act._setting(C.PAYROLL_DECLINED_PREFIX + y, v.url, 'Not that pay schedule');
    UI.closeModal(); UI.render();
    UI.toast('The app won’t offer that file again; it tells you when the button points somewhere new.', '', 6000, { label: 'Undo', run: () => { Store.undoStep(); UI.render(); } });
  }
});
EDIT_ACTS.add('payLook'); EDIT_ACTS.add('payUse'); EDIT_ACTS.add('payNo');
/* R-140 (decisions 3330–3341): the hiring flyer. Settings › Hiring › Flyer (the one-time set-up and the yearly boxes), the flyer step's
 * button on Hiring › Season, the window (what goes on it) and the result (its three files). The server makes it (Hiring.gs). */
const FLY = {
  plan() { return C.flyerPlan(App.M.settings, Store.work.Forms || [], App.HM.year); },
  /** The QR code as a PNG (base64, no prefix): 10 pixels a square and a 4-square quiet zone, black on white. */
  qrPng(text) {
    const q = qrcode(0, 'M'); q.addData(String(text)); q.make();
    const n = q.getModuleCount(), px = 10, size = (n + 8) * px, cv = document.createElement('canvas'); cv.width = cv.height = size;
    const g = cv.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, size, size); g.fillStyle = '#000';
    for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) if (q.isDark(r, c)) g.fillRect((c + 4) * px, (r + 4) * px, px, px);
    return cv.toDataURL('image/png').replace(/^data:image\/png;base64,/, '');
  },
  tplUrl: id => id && !/^demo/.test(id) ? 'https://docs.google.com/presentation/d/' + encodeURIComponent(id) + '/edit' : '',
  /** Make this year's flyer, or why it can't be made yet (with the button that fixes it). */
  makeBtn(pl, primary, where) {
    const ro = App.readOnly() ? ' disabled title="Read only"' : '';
    if (pl.missing === 'form') return '<button class="btn sm" disabled title="Build the application form first">Make this year’s flyer</button><span class="muted h-fly-why">Build the application form first</span>' +
      (where === 'season' ? '' : '<button class="btn xs" data-act="go" data-tab="h-season">Go to Hiring › Season</button>');
    if (pl.missing) return '<button class="btn sm" disabled title="' + esc(pl.why) + '">Make this year’s flyer</button><span class="muted h-fly-why">' + (pl.missing === 'picture' ? 'Add your flyer picture first' : 'Make the template first') + '</span>' +
      (where === 'season' ? '<button class="btn xs" data-act="go" data-tab="h-setup" data-ui-h-setup="flyer">Set up the flyer</button>' : '');
    return '<button class="btn sm' + (primary ? ' primary' : '') + '" data-act="hFlyerOpen"' + ro + '>' + (pl.made ? 'Make it again' : 'Make this year’s flyer') + '</button>';
  },
  stepBtn(primary) { return '<span class="h-fly-step">' + this.makeBtn(this.plan(), primary, 'season') + '</span>'; },
  /** Settings › Hiring › Flyer. */
  setup(box, row, grp) {
    const pl = this.plan(), url = this.tplUrl(pl.template), ro = App.readOnly() ? ' disabled title="Read only"' : '';
    const tpl = '<button class="btn xs' + (pl.template ? '' : ' primary') + '" data-act="hFlyerTemplate"' + ro + '>' + (pl.template ? 'Update the template’s picture' : 'Make the template') + '</button>';
    const y = pl.forYear.replace(/^(\d{4})-\d{2}(\d{2})$/, '$1-$2');
    // 5-second test (2 of 4 on the first try: the main button was below the fold): what this year's flyer is and its button come first;
    // the one-time how-to folds away once the template is made.
    return '<div class="row h-fly-top" data-fly-top><b>' + esc(y) + ' flyer:</b><span class="muted">' + (pl.made ? 'made ' + esc(C.fmtDate(pl.made.slice(0, 10))) : 'not made yet') + '</span>' + this.makeBtn(pl, !!pl.template, 'setup') + '</div>' +
      '<details class="h-fly-fold"' + (pl.template ? '' : ' open') + '><summary>How the one-time set-up works</summary>' +
      '<ol class="h-fly-how"><li>In Photoshop, hide the link text, the QR code and the pay. Export a PNG and put it in Drive.</li>' +
      '<li>Paste its Drive link below and press <b>Make the template</b>. The app makes a Slides file with your picture behind three boxes.</li>' +
      '<li>Open the template once and drag the three boxes where they go. Pick their font there too (keep each box’s alt text).</li></ol></details>' +
      grp('Once') +
      row('Flyer picture', 'No link, QR code or pay', '<div class="h-fly-pic">' + box(C.FLYER_PICTURE, 'url', 360, 'https://drive.google.com/file/d/…') + '<div>' + tpl + '</div></div>',
        pl.template ? (url ? '<a href="' + esc(url) + '" target="_blank" rel="noopener">Open the template</a> (PiRaiders › Hiring)' : 'Template made (the preview has no Drive).') : 'A PNG or JPEG in your Drive.') +
      grp('Each year') +
      row('Link on the flyer', 'Blank: the form’s own short link', box(C.FLYER_TEXT, 'text', 260, 'forms.gle/…'), 'The words printed on it. The QR code always opens the application form.') +
      row('Hourly pay', 'Dollars an hour', box('Hiring Hourly Pay', 'number', 120, '14.25'), 'Also in the form’s intro as {pay}.') +
      row('This year’s flyer', 'Filled by Make this year’s flyer', box('Hiring Flyer Link', 'url', 360), 'Or paste a link. Goes in the flyer email to staff.');
  },
  /** The window: what goes on the flyer, then Make it. */
  open() {
    const pl = this.plan(), y = pl.forYear.replace(/^(\d{4})-\d{2}(\d{2})$/, '$1-$2');
    if (!pl.ok) { UI.toast(pl.why, 'err', 7000); return; }
    UI.modal('<div class="modal-h"><div class="modal-t">Make this year’s flyer</div>' + HR.close() + '</div><div class="modal-b stack" data-fly-make>' +
      '<dl class="kv h-fly-kv"><dt>For</dt><dd>' + esc(y) + ' hiring</dd>' +
      '<dt>Link on the flyer</dt><dd>' + (pl.linkText ? esc(pl.linkText) : 'The form’s own short link (forms.gle/…)') + '</dd>' +
      '<dt>QR code opens</dt><dd>The ' + esc(y) + ' application form</dd>' +
      '<dt>Pay</dt><dd>' + esc(pl.pay) + '</dd>' +
      '<dt>Saved in</dt><dd>' + esc(pl.where) + '</dd></dl>' +
      '<p class="muted" style="margin:0">' + (pl.made ? 'Made before this year: the same three files are updated, so links you already sent keep working.' : 'Makes a Slides copy, a PNG and a PDF (page 1 the flyer, page 2 four copies to cut out).') + ' Last year’s files stay as they are.</p></div>' +
      '<div class="modal-f"><button class="btn" data-act="closeModal">Cancel</button><button class="btn primary" data-act="hFlyerGo">Make it</button></div>', { tag: 'flyer' });
  },
  /** The result: the three files. */
  done(f) {
    const link = (label, href, primary) => f.demo ? '<button class="btn' + (primary ? '' : '') + '" data-act="hFlyerDemo">' + label + '</button>' : '<a class="btn" href="' + esc(href) + '" target="_blank" rel="noopener">' + label + '</a>';
    UI.modal('<div class="modal-h"><div class="modal-t">This year’s flyer is ' + (f.again ? 'updated' : 'ready') + '</div>' + HR.close() + '</div><div class="modal-b stack" data-fly-done>' +
      '<p style="margin:0">Saved in ' + esc(f.where) + ' as <b>' + esc(f.name) + '</b>.</p>' +
      '<div class="row" style="gap:8px">' + link('PDF to print', f.pdf) + link('PNG', f.png) + link('Open in Slides', f.slides) + '</div>' +
      '<p class="muted" style="margin:0">On it: ' + esc(f.linkText) + ' · ' + esc(f.pay) + '. The PDF’s page 2 has four copies to cut out.</p>' +
      '<p class="muted" style="margin:0">Settings › Hiring › This year’s flyer now links to this PDF (the staff email sends it), and the step is ticked.</p>' +
      '<div class="note info" style="margin:0">Scan the QR code with your phone once before you print. Staff can open the PDF only if it’s shared with them (in Drive: Share › General access).</div></div>' +
      '<div class="modal-f"><span class="grow"></span><button class="btn primary" data-act="closeModal">Done</button></div>', { tag: 'flyer' });
  }
};
Object.assign(Act, {
  async hFlyerTemplate(el) {
    const link = String(HR.S(C.FLYER_PICTURE) || '').trim();
    if (!C.driveFileId(link)) { UI.toast('Paste the Drive link of your flyer picture first.', 'err', 7000); return; }
    const was = el.textContent; el.disabled = true; el.textContent = 'Working…';
    try { const res = await Api.hiringFlyerTemplate({ link, year: App.HM.year }); HR.adopt(res); UI.toast(res.message, 'ok', 9000); }
    catch (e) { UI.toast(e.message, 'err', 10000); }
    finally { if (el.isConnected) { el.disabled = false; el.textContent = was; } }
  },
  hFlyerOpen() { if (HR.needsSave()) return; FLY.open(); },
  async hFlyerGo(el) {
    const pl = FLY.plan(); if (!pl.ok) { UI.closeModal(); UI.toast(pl.why, 'err', 7000); return; }
    el.disabled = true; el.textContent = 'Making…';
    const b = $('[data-fly-make]'); if (b) b.insertAdjacentHTML('beforeend', '<div class="note" role="status">Making the flyer in Google Slides. This takes about half a minute.</div>');
    try { const res = await Api.hiringFlyerMake({ year: App.HM.year, qr: FLY.qrPng(pl.qrUrl), qrFor: pl.qrUrl }); HR.adopt(res); FLY.done(res.flyer); }
    catch (e) { UI.closeModal(); UI.toast('Couldn’t make the flyer: ' + e.message, 'err', 12000); }
  },
  hFlyerDemo() { UI.toast('Preview: in Apps Script this opens the file in Drive.'); }
});
EDIT_ACTS.add('hFlyerTemplate'); EDIT_ACTS.add('hFlyerOpen'); EDIT_ACTS.add('hFlyerGo');
