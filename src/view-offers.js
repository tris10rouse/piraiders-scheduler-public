/* 2.75.0 (R-95, 1986): Hiring › Offers › New hire forms stops on a PCF start date from an earlier hiring year. */
/* Hiring, Part 2 (2.7.0; next steps and Drive save 2.8.0): Offers and new hires.
 * 2.50.0 (R-53): the welcome email leaves out the pay schedule part until there is a link (Core.welcomeText); the panel says so.
 * 2.33.0: the welcome email takes a message picked with Tell people › Sent › Reuse.
 * Offers: send offer emails with the reply form, see who answered, offer the next on the waitlist, and the
 * not-selected letters (they wait until every offer is answered). Onboarding: one row per hire with the steps
 * from the reply form to the second training day; Add to roster, the PCF folder, the new hire forms for
 * NewHires.ahk and the welcome email. Phones and student IDs never reach this page: it sees "on file". */
'use strict';

const OF = {
  /** The Hiring setup box behind the first PCF setup problem (2.9.0 Show me): a bad link or date first, then the first blank. */
  pcfFixKey(S) {
    const url = String(S['Hiring PCF Form URL'] || '').trim(), d = String(S['Hiring PCF Start Date'] || '').trim();
    if (url && !/^https:\/\/\S+$/i.test(url)) return 'Hiring PCF Form URL';
    if (d && !C.isDate(d.slice(0, 10))) return 'Hiring PCF Start Date';
    return (C.PCF_REQUIRED.find(k => !String(S[k[0]] || '').trim()) || ['Hiring PCF Form URL'])[0];
  },
  /** The reply-by date an offer sent today gets (Hiring › Setup › Offers and new hires › Days to answer). */
  replyBy: () => C.addSchoolDays(App.HM.today, App.HM.opt.replyDays, App.HM.off),
  ob: () => C.hiringOnboarding(Store.work, App.HM, App.M),
  /** Hires who said yes but aren't on the roster yet. */
  toRoster: ob => ob.hires.filter(h => h.stage === 'Accepted' && !h.studentKey),
  detailsTags(a) {
    return (a.hasPhone ? tag('Phone', 'ok') : tag('No phone', 'warn')) + ' ' + (a.hasId ? tag('Student ID', 'ok') : tag('No student ID', 'warn')) +
      (a.preferred ? ' <span class="muted ds-2">goes by ' + esc(a.preferred) + '</span>' : '');
  },
  /** The end of hiring, step by step (2.8.0): what is done, what is next, and where each step happens. */
  steps(ob) {
    const H = App.HM, hires = H.hires, any = H.offered.length > 0;
    const list = [
      ['Send the offers', !any ? 'Set your picks to Offer on Applicants' : H.toSend.length ? H.toSend.length + ' not sent yet' : 'Every offer sent', any && !H.toSend.length],
      // R-45 part 2 (3735): the five status tiles folded in here: waiting, past the date, accepted and declined say themselves once, on this card
      ['Wait for answers', !any ? 'Students reply on the form' : [H.openOffers.length ? H.openOffers.length + ' waiting' + (H.overdue.length ? ' (' + H.overdue.length + ' past the reply date)' : '') : 'Every offer answered',
        H.hires.length ? H.hires.length + ' accepted' : '', H.declined.length ? H.declined.length + ' declined' : ''].filter(Boolean).join(' · '), any && !H.openOffers.length, H.overdue.length ? 'bad' : ''],
      ['Send the letters', H.lettersDue.length ? (H.lettersLocked ? H.lettersDue.length + ' waiting for the last answer' : H.lettersDue.length + ' to send: two clicks each kind') : 'None waiting', any && !H.openOffers.length && !H.lettersDue.length],
      ['Email next steps', hires.length ? hires.filter(a => a.nextSteps).length + ' of ' + hires.length + ' hires: HR forms and ParentSquare' : 'After each hire accepts', hires.length > 0 && hires.every(a => a.nextSteps)],
      ['PCFs and roster', hires.length ? hires.filter(a => a.pcfAt && a.studentKey).length + ' of ' + hires.length + ' done' : 'New hires › Paperwork', hires.length > 0 && hires.every(a => a.pcfAt && a.studentKey)],
      ['August', 'Year-end rollover, then Home › New school year: dates, forms, the welcome email', false]];
    const cur = list.findIndex(x => !x[2]);
    return '<ol class="h-phases of-steps" aria-label="The end of hiring">' + list.map((x, i) => '<li class="' + (x[2] ? 'done' : i === cur ? 'on' : '') + (x[3] ? ' ' + x[3] : '') + '"' + ' data-of-step="' + (i + 1) + '"><b>' + (i + 1) + '. ' + esc(x[0]) + '</b><span>' + esc(x[1]) + '</span></li>').join('') + '</ol>';
  },
  /** The welcome email is for this school year's training, so only while those days are still ahead. */
  welcomeReady() { const w = C.welcomeVars(App.M, App.HM); return w.days.length >= 2 && w.days[1].date >= App.HM.today ? w : null; }
};

Views['h-offers'] = {
  render() {
    const H = App.HM, v = App.ui.oView === 'onboard' || App.ui.oView === 'newhires' ? App.ui.oView : 'offers';
    const ob = OF.ob();
    const seg = '<div class="seg" role="group" aria-label="Show">' +
      [['offers', 'Offers and letters', H.offered.length], ['onboard', 'New hires', ob.hires.length], ['newhires', 'New hire forms', ob.hires.filter(h => !h.pcfAt).length]].map(([k, l, n]) => '<button class="' + (v === k ? 'on' : '') + '" data-act="hOView" data-v="' + esc(k) + '">' + l + ' <span class="faint">' + n + '</span></button>').join('') + '</div>';
    // 2.84.0 (R-118 slice 1): New hire forms moved here from Crews › Export, built to DESIGN.md.
    if (v === 'newhires') {  // the blue button sits in the title row (2.84.0's 5-second test)
      const pend = ob.hires, setup = C.pcfSetupProblems(App.M.settings, pend.map(h => h.forYear).filter(Boolean).sort().pop()), why = App.readOnly() ? 'This school year is closed.' : !pend.length ? 'No hires yet: they appear when they accept their offer.' : setup.length ? 'Fix the setting in the note below first.' : '';
      return '<div class="ds" data-newhires><div class="ds-head"><h1 class="ds-title">Offers</h1>' + seg + '<span class="grow"></span><button class="btn" data-act="hSync">' + icon('refresh') + 'Sync forms</button>' +
        (why ? '<span class="muted ds-2 ds-why" id="nhWhy" data-why>' + esc(why) + '</span>' : '') + '<button class="btn primary" data-act="hNewHireCsv" data-save="drive"' + (why ? ' disabled aria-describedby="nhWhy"' : '') + '>' + icon('down') + 'Save to Drive for NewHires.ahk' + (pend.length ? ' (' + pend.length + ')' : '') + '</button></div>' +
        Views['h-offers'].newhires() + '</div>';
    }
    return '<div class="page-head"><h1 class="page-title">Offers</h1><div class="seg" role="group" aria-label="Show">' +
      [['offers', 'Offers and letters', H.offered.length], ['onboard', 'New hires', ob.hires.length], ['newhires', 'New hire forms', ob.hires.filter(h => !h.pcfAt).length]].map(([k, l, n]) => '<button class="' + (v === k ? 'on' : '') + '" data-act="hOView" data-v="' + esc(k) + '">' + l + ' <span class="faint">' + n + '</span></button>').join('') + '</div>' +
      '<span class="grow"></span><button class="btn sm" data-act="hSync">' + icon('refresh') + 'Sync forms</button></div>' +
      // 2.95.1 (R-118 step 6 release 4b, 2418): New hires leads with its own line, not the offer steps (they lit up "Wait for answers")
      (v === 'onboard' ? '' : '<section class="panel" style="margin-bottom:16px"><div class="panel-b" style="padding-top:12px">' + OF.steps(ob) + '</div></section>') +
      (v === 'onboard' ? this.onboard(ob) : this.offers());
  },
  offers() {
    const H = App.HM, form = HR.form('offer'), url = HR.link(form);
    // R-45 part 2 (3735): the five status tiles are gone (the step cards above say the same once) and, once the reply form is built, its
    // Open, Copy link and note fold under the Offers table (decision 3805). Before it is built, Build the reply form stays in sight on top: it comes first.
    const formNote = '<span class="muted" style="font-size:13px">Students accept or decline with their school Google account. Accepting asks for their cell phone, student ID and a summer email; those stay on the server. Declining skips those questions. Replies come in with Sync forms, or by themselves every hour.</span>';
    const formRow = url ? '' : '<section class="panel" style="margin:0 0 12px"><div class="panel-b stack" style="padding-top:12px;gap:8px"><div class="row" style="gap:8px"><b>Offer reply form</b>' +
      '<button class="btn xs primary" data-act="hBuildForm" data-kind="offer">Build the reply form</button>' + formNote + '</div></div></section>';
    const formFold = url ? '<details class="set-how of-form" data-of-form data-det="of-form" style="margin:0 0 12px"' + (HR.det('of-form') ? ' open' : '') + '><summary>Offer reply form</summary><div class="row" style="gap:8px">' +
      '<a class="btn xs" href="' + esc(url) + '" target="_blank" rel="noopener">Open</a><button class="btn xs" data-act="copyText" data-text="' + esc(url) + '" data-label="Reply form link">' + icon('copy') + 'Copy link</button>' + formNote + '</div></details>' : '';
    // 2.9.3: the latest decline by reply date (the list is in application order)
    const lastNo = H.declined.slice().sort((x, y) => String(x.repliedAt || x.stageAt || '').localeCompare(String(y.repliedAt || y.stageAt || ''))).pop();
    const next = H.nextUp ? '<div class="note warn row" style="margin-bottom:12px;gap:8px"><span>' + (H.opt.target !== null ? '<b>Room for ' + plural(H.room, 'more hire') + '</b> (hire target ' + H.opt.target + ').' : '<b>' + esc(lastNo ? lastNo.name : 'Someone') + ' declined.</b>') +
      ' Next on the waitlist: <b>' + esc(H.nextUp.name) + '</b> (' + HR.pct(H.nextUp.shown) + ').</span><span class="grow"></span><button class="btn sm primary" data-act="hOffer" data-key="' + esc(H.nextUp.key) + '">Offer to ' + esc(H.nextUp.first) + '</button></div>' : '';
    const list = H.openOffers.concat(H.hires, H.declined).sort((a, b) => C.HIRING_STAGES.indexOf(a.stage) - C.HIRING_STAGES.indexOf(b.stage) || a.name.localeCompare(b.name));
    const rows = list.map(a => {
      const status = a.stage === 'Offer' ? (a.offerSent ? 'Sent ' + C.fmtDate(a.offerSent) + ' · reply by ' + C.fmtDate(a.replyBy) : 'Not sent yet') : a.reply ? a.reply + (a.repliedAt ? ' ' + C.fmtDate(a.repliedAt) : '') : a.stage;
      const acts = (a.stage === 'Offer' ? '<button class="btn xs' + (a.offerSent ? '' : ' primary') + '" data-act="hCompose" data-kind="offer" data-key="' + esc(a.key) + '">' + (a.offerSent ? 'Send again…' : 'Send offer…') + '</button>' : '') +
        (a.stage === 'Offer' || a.stage === 'Declined' || (a.stage === 'Accepted' && !a.reply) ? '<button class="btn xs" data-act="hReply" data-key="' + esc(a.key) + '" title="They answered by email or in person">Record a reply…</button>' : '') +
        (a.hired && (!a.hasPhone || !a.hasId) && !App.readOnly() ? '<button class="btn xs" data-act="hContactHire" data-key="' + esc(a.key) + '">Add phone or ID…</button>' : '');
      return '<tr><td><button class="namebtn" data-act="hOpen" data-key="' + esc(a.key) + '" data-dbl="openApp" data-dbl-tip="open the application"><b>' + esc(a.name) + '</b></button>' + (a.senior ? ' ' + tag('Senior', 'note') : '') + '<div class="muted" style="font-size:13px">' + esc([HR.campus(a.school), HR.gradeTxt(a)].filter(Boolean).join(' · ')) + '</div></td>' +
        '<td>' + HR.stageTag(a) + (a.replyOverdue ? ' ' + tag('Past the reply date', 'bad') : '') + (a.stage === 'On roster' && a.reply === 'Declined' ? ' ' + tag('Declined after joining the roster', 'bad') : '') + '<div class="muted" style="font-size:13px">' + esc(status) + '</div></td>' +
        '<td class="num">' + HR.pctTag(a.shown) + '</td>' +
        '<td>' + (a.hired ? OF.detailsTags(a) : a.stage === 'Declined' ? '<span class="muted" style="font-size:13px">' + esc(a.reason) + '</span>' : '<span class="muted">—</span>') + '</td>' +
        '<td><div class="row h-acts">' + acts + '</div></td></tr>';
    }).join('');
    const offersPanel = '<section class="panel" style="margin-bottom:12px"><div class="panel-h"><span class="lbl">Offers</span>' + (H.toSend.length ? '<button class="btn sm primary" data-act="hOfferSend">' + icon('mail') + 'Send ' + plural(H.toSend.length, 'offer') + '…</button>' : '') + '</div>' +
      '<div class="scroll-x" data-keep="hoff"><table class="tbl" style="min-width:760px"><thead><tr><th>Student</th><th>Where they are</th><th class="num">Score</th><th>Details</th><th></th></tr></thead><tbody>' +
      (rows || '<tr><td colspan="5" class="empty">No offers yet. On Applicants, set the students you want to hire to <b>Offer</b> and the next best to <b>Waitlist</b>.</td></tr>') + '</tbody></table></div></section>';
    const wait = H.waitlist.map(a => '<tr><td class="num tnum"><b>' + a.waitPos + '</b></td><td><button class="namebtn" data-act="hOpen" data-key="' + esc(a.key) + '" data-dbl="openApp" data-dbl-tip="open the application"><b>' + esc(a.name) + '</b></button><div class="muted" style="font-size:13px">' + esc([HR.campus(a.school), HR.gradeTxt(a)].filter(Boolean).join(' · ')) + '</div></td>' +
      '<td class="num">' + HR.pctTag(a.shown) + '</td><td><button class="btn xs" data-act="hOffer" data-key="' + esc(a.key) + '">Offer</button></td></tr>').join('');
    const waitPanel = '<section class="panel" style="margin-bottom:12px"><div class="panel-h"><span class="lbl">Waitlist</span><span class="muted" style="font-size:13px">Best score first, then who applied first</span></div>' +
      '<div class="scroll-x"><table class="tbl"><thead><tr><th class="num">#</th><th>Student</th><th class="num">Score</th><th></th></tr></thead><tbody>' + (wait || '<tr><td colspan="4" class="empty">Nobody on the waitlist.</td></tr>') + '</tbody></table></div></section>';
    const due = H.lettersDue, inter = due.filter(a => a.interviewed), not = due.filter(a => !a.interviewed);
    const sent = H.applicants.filter(a => a.stage === 'Not selected' && a.letterSent);
    const letters = '<section class="panel" id="hLetters"><div class="panel-h"><span class="lbl">Not-selected letters</span></div><div class="panel-b stack" style="gap:8px">' +
      (H.lettersLocked && due.length ? '<div class="note">' + plural(H.openOffers.length, 'offer') + ' still waiting for an answer. Letters wait until every offer is answered, so you can still offer a place to someone on the list. You can send them anyway if you need to.</div>' : '') +
      '<div class="row" style="gap:8px"><button class="btn sm' + (H.lettersLocked ? '' : ' primary') + '" data-act="hLetters" data-v="interviewed"' + (inter.length ? '' : ' disabled') + '>' + icon('mail') + 'Interviewed (' + inter.length + ')…</button>' +
        '<button class="btn sm' + (H.lettersLocked ? '' : ' primary') + '" data-act="hLetters" data-v="not"' + (not.length ? '' : ' disabled') + '>' + icon('mail') + 'Not interviewed (' + not.length + ')…</button></div>' +
      '<div class="muted" style="font-size:13px">Two letters (Settings › Hiring › Emails and signature): one thanks them for the interview, one for applying. Students who aren’t seniors next year get a line asking them to apply again. Waitlisted students get no letter until you set them to Not selected. ' + (sent.length ? plural(sent.length, 'letter') + ' already sent.' : '') + '</div></div></section>';
    return formRow + next + offersPanel + formFold + '<div class="split"><div class="col-main" style="flex:1 1 360px;min-width:0">' + waitPanel + '</div><div class="col-side" style="flex:1 1 360px;min-width:0">' + letters + '</div></div>';
  },
  onboard(ob) {
    const H = App.HM, steps = ob.steps, add = OF.toRoster(ob), w = OF.welcomeReady();
    const cell = (h, s) => {
      if (s.later) return '<td class="ob-c later" title="' + esc(s.note) + '"><span class="muted">' + esc(s.note === 'August, after the rollover' ? 'Aug' : '—') + '</span></td>';
      if (s.auto) return '<td class="ob-c' + (s.done ? ' done' : '') + '" title="' + esc(s.note || s.label) + '">' + (s.done ? icon('check', 'ico-sm') : s.id === 'details' && !App.readOnly() ? '<button class="linkish" data-act="hContactHire" data-key="' + esc(h.key) + '">Add…</button>' : '<span class="muted">—</span>') + '</td>';
      return '<td class="ob-c' + (s.done ? ' done' : '') + '"><label class="cbx" title="' + esc(s.done ? s.label + ' ' + C.fmtDate(s.at) + (s.note ? ' (' + s.note + ')' : '') : s.label) + '"><input type="checkbox" data-change="hOnb" data-key="' + esc(h.key) + '" data-col="' + esc(s.col) + '"' + (s.done ? ' checked' : '') + ' aria-label="' + esc(h.name + ': ' + s.label) + '"></label>' +
        (s.file ? '<a class="ob-file" href="' + esc(s.file) + '" target="_blank" rel="noopener" title="Open the PCF">PDF</a>' : '') + '</td>';
    };
    const rows = ob.hires.map(h => '<tr data-hire="' + esc(h.key) + '"><td><button class="namebtn" data-act="' + (h.lastCycle ? 'none' : 'hOpen') + '" data-key="' + esc(h.key) + '"' + (h.lastCycle ? '' : ' data-dbl="openApp" data-dbl-tip="open the application"') + '><b>' + esc(h.name) + '</b></button>' + (h.lastCycle ? ' ' + tag('Hired last spring', 'outline') : '') +
      '<div class="muted" style="font-size:13px">' + h.onboardDone + ' of ' + h.onboardOf + (h.preferred ? ' · goes by ' + esc(h.preferred) : '') + '</div></td>' + h.onboard.map(s => cell(h, s)).join('') + '</tr>').join('');
    const head = '<tr><th>New hire</th>' + steps.map(s => '<th class="ob-h">' + esc(s[1]) + '</th>').join('') + '</tr>';
    const grid = '<section class="panel" style="margin-bottom:12px"><div class="panel-h"><span class="lbl">Checklist</span><span class="muted" style="font-size:13px">Ticks with a check mark fill in by themselves; tick the rest when they’re done.</span></div>' +
      '<div class="scroll-x" data-keep="hob"><table class="tbl ob-tbl"><thead>' + head + '</thead><tbody>' + (rows || '<tr><td colspan="' + (steps.length + 1) + '" class="empty">No new hires yet. They appear here when they accept their offer.</td></tr>') + '</tbody></table></div>' +
      '<div class="panel-b muted" style="font-size:13px;padding-top:8px">Details in = phone and student ID from the reply form. PCF filed ticks itself when a PDF with their first and last name lands in your PCF folder. Training days tick from attendance on the first two Training events of their first school year (after the rollover).</div></section>';
    const pend = ob.hires.filter(h => h.stage === 'Accepted' || h.stage === 'On roster');
    const nextDue = ob.hires.filter(h => !h.lastCycle && !h.nextSteps && H.byKey[h.key]);
    const actions = '<div class="split"><section class="panel col-main" style="flex:1 1 360px;min-width:0"><div class="panel-h"><span class="lbl">Paperwork</span></div><div class="panel-b stack" style="gap:8px">' +
      '<div class="row" style="gap:8px"><button class="btn sm' + (nextDue.length ? ' primary' : '') + '" data-act="hNextSteps"' + (nextDue.length && !App.readOnly() ? '' : ' disabled') + '>' + icon('mail') + 'Email next steps' + (nextDue.length ? ' (' + nextDue.length + ')' : '') + '…</button>' +
        '<span class="muted" style="font-size:13px">Right after they accept: the district HR forms with your guide, and joining PiRaiders on ParentSquare' + (H.opt.hrForms && H.opt.psJoin ? '' : ' (add the links in <button class="linkish" data-act="hGo" data-tab="h-setup" data-setup="offers">Settings › Hiring › Offers and new hires</button>)') + '.</span></div>' +
      '<div class="row" style="gap:8px"><button class="btn sm primary" data-act="hRoster"' + (add.length && !App.readOnly() ? '' : ' disabled') + '>' + icon('plus') + 'Add to roster' + (add.length ? ' (' + add.length + ')' : '') + '</button>' +
        '<span class="muted" style="font-size:13px">Each becomes a student with Status <b>Incoming</b>, starting next season on cameras. The year-end rollover makes them Active.</span></div>' +
      '<div class="row" style="gap:8px"><button class="btn sm" data-act="hNewHireCsv" data-save="drive"' + (pend.length && !App.readOnly() ? '' : ' disabled') + '>' + icon('down') + 'Save the new hire file to Drive' + (pend.length ? ' (' + pend.length + ')' : '') + '</button>' +
        '<button class="btn sm ghost" data-act="hNewHireCsv"' + (pend.length && !App.readOnly() ? '' : ' disabled') + '>Download</button>' +
        '<span class="muted" style="font-size:13px">A CSV with each hire’s phone, student ID and references, for NewHires.ahk and the district New Hire Recommendation Form (PCF). Saved in your PCF folder. Also in New hire forms.</span></div>' +
      '<div class="row" style="gap:8px"><button class="btn sm" data-act="hPcfCheck"' + (App.readOnly() ? ' disabled' : '') + '>' + icon('refresh') + 'Check the PCF folder</button>' +
        (H.opt.pcfFolder ? '<span class="muted" style="font-size:13px">Save each PCF as a PDF named with the student’s first and last name, like “PCF - Maya Quintero.pdf”.</span>' : '<span class="muted" style="font-size:13px">Add your PCF folder in <button class="linkish" data-act="hGo" data-tab="h-setup" data-setup="offers">Settings › Hiring › Offers and new hires</button>.</span>') + '</div></div></section>' +
      '<section class="panel col-side" style="flex:1 1 360px;min-width:0"><div class="panel-h"><span class="lbl">Welcome and training email</span></div><div class="panel-b stack" style="gap:8px">' +
      (w ? '<span class="muted" style="font-size:13px">Training ' + esc(w.vars.trainingDates) + '. Goes to every active and incoming student on Bcc, from the message composer.' + (w.missing.length ? ' Still missing: ' + esc(w.missing.join('; ')) + '.' : '') + (w.payMissing ? ' No ' + esc(String(App.M.year).replace(/^(\d{4})-\d{2}(\d{2})$/, '$1-$2')) + ' pay schedule link yet, so the email leaves that part out (<button class="linkish" data-act="hGo" data-tab="h-setup" data-setup="offers">Settings › Hiring › Offers and new hires</button>).' : '') + '</span><div class="row"><button class="btn sm primary" data-act="hWelcome">' + icon('mail') + 'Write the welcome email…</button></div>' :
        '<span class="muted" style="font-size:13px">Send it in August, after the year-end rollover: it is built from the two Training events of the new school year, the training venue’s address in Settings › General › Places › Venues, and the new year’s football sign-up and skills check-in forms.</span>') + '</div></section></div>';
    // 2.95.1 (2418): one line says who is in and what is next; the paperwork (with the filled button) comes before the checklist
    const done = ob.hires.reduce((n, h) => n + h.onboardDone, 0), of = ob.hires.reduce((n, h) => n + h.onboardOf, 0);
    const lead = !ob.hires.length ? '' : '<p class="ob-lead" data-ob-lead style="margin:0 0 12px"><b>' + plural(ob.hires.length, 'new hire') + ': ' + done + ' of ' + of + ' steps done.</b> ' +
      (nextDue.length ? 'Next: Email next steps… (right after they accept).' : add.length ? 'Next: Add to roster.' : 'Tick each box on the checklist as it’s done.') + '</p>';
    return lead + actions.replace('<div class="split">', '<div class="split" style="margin-bottom:12px">') + grid;
  }
};

/* Hiring › Offers › New hire forms (2.84.0; was Crews › Hiring › Offers › New hire forms): the same download as Offers › New hires. */
Views['h-offers'].newhires = function () {
  const ob = OF.ob(), pend = ob.hires, S = App.M.settings, setup = C.pcfSetupProblems(S, pend.map(h => h.forYear).filter(Boolean).sort().pop());  // 2.75.0 (R-95, 1986): a start date from an earlier hiring year stops it here too
  return '<h2 class="ds-h2">New hire forms (PCF)</h2>' +
    '<p class="muted">One district New Hire Recommendation Form per hire. Save the CSV to Drive (your PCF folder) or download it, run <b>NewHires.ahk</b> on your work computer, then review, sign and submit each form yourself and save it as a PDF in your PCF folder. Phones and student IDs go straight into the file; this page never shows them.</p>' +
    (setup.length ? '<div class="note warn row"><span>' + esc(setup.join(' ')) + '</span><span class="grow"></span><button class="btn xs" data-act="go" data-tab="h-setup" data-ui-h-setup="offers" data-to="' + esc('[data-change="hSetting"][data-k="' + cssv(OF.pcfFixKey(S)) + '"]') + '">Show me</button></div>' : '') +
    '<div class="scroll-x"><table class="tbl"><thead><tr><th>New hire</th><th>Details</th><th>PCF</th></tr></thead><tbody>' + (pend.map(h => '<tr><td><b>' + esc(h.name) + '</b>' + (h.lastCycle ? ' ' + tag('Hired last spring', 'outline') : '') + '</td><td>' + OF.detailsTags(h) + '</td><td>' +
      (h.pcfAt ? tag('Filed ' + C.fmtDate(h.pcfAt), 'ok') : tag('Not filed', 'outline')) + '</td></tr>').join('') || '<tr><td colspan="3" class="empty">No hires yet: they appear when they accept their offer (Hiring › Offers).</td></tr>') + '</tbody></table></div>' +
    '<div class="row"><button class="btn sm" data-act="hNewHireCsv"' + (pend.length && !setup.length && !App.readOnly() ? '' : ' disabled') + '>' + icon('down') + 'Download instead</button></div>';  // 2.84.0: Save to Drive is the title row's blue button
};

Object.assign(Act, {
  hOView(el) { App.ui.oView = el.dataset.v; App.persistUI(); UI.render(); },
  hLetterJump() { App.ui.oView = 'offers'; UI.render(); const t = $('#hLetters'); if (t && t.scrollIntoView) t.scrollIntoView({ block: 'start', behavior: UI.scrollHow() }); },  // R-142 part 2: glides on a click
  hOfferSend() {
    const H = App.HM; if (!H.toSend.length) { App.ui.oView = 'offers'; UI.render(); return; }
    App.tmp.hSel = {}; H.toSend.forEach(a => { App.tmp.hSel[a.key] = true; });
    Act.hCompose({ dataset: { kind: 'offer' } });
  },
  /** Make an offer to someone on the waitlist: their stage becomes Offer; then send the email. */
  hOffer(el) {
    const a = App.HM.byKey[el.dataset.key]; if (!a) return;
    Store.commit(a.name + ': Offer', tx => tx.patch('Applicants', a.key, { Stage: 'Offer', 'Stage At': App.now(), 'Stage Reason': a.stage === 'Waitlist' ? 'From the waitlist (#' + a.waitPos + ')' : '' }));
    // backlog B-09 (HI-13): the message's Next saves and opens the offer email for them (the email needs a saved Sheet)
    UI.toast(a.first + ' is set to Offer. Next, the offer email.', '', 9000, App.readOnly() ? null : { label: 'Next: Save and write ' + a.first + '’s offer…', run: async () => {
      await App.save(); if (Store.pending.size || App.saveError) return;
      Act.hCompose({ dataset: { kind: 'offer', key: a.key } });
    } });
  },
  hLetters(el) {
    const H = App.HM, v = el.dataset.v, list = H.lettersDue.filter(a => (v === 'interviewed') === a.interviewed);
    if (!list.length) return;
    App.tmp.hSel = {}; list.forEach(a => { App.tmp.hSel[a.key] = true; });
    Act.hCompose({ dataset: { kind: 'letter', letter: v } });
  },
  /** A reply by email, phone or in person. Accepted or Declined; the phone and ID go in with Add phone or ID. */
  hReply(el) {
    const a = App.HM.byKey[el.dataset.key]; if (!a) return;
    UI.modal('<div class="modal-h"><div class="modal-t">Record ' + esc(a.first) + '’s reply</div>' + HR.close() + '</div><div class="modal-b stack">' +
      '<div class="row" style="gap:16px"><label class="check"><input type="radio" name="hRep" value="Accepted"' + (a.reply !== 'Declined' ? ' checked' : '') + '>Accepted</label><label class="check"><input type="radio" name="hRep" value="Declined"' + (a.reply === 'Declined' ? ' checked' : '') + '>Declined</label></div>' +
      '<label class="field">Note (optional)<input class="inp" id="hRepNote" placeholder="How they told you"></label>' +
      '<p class="muted" style="margin:0">For a reply that didn’t come through the reply form. If they accepted, Save, then press <b>Add phone or ID…</b> on their row (the numbers are kept on the server).</p></div>' +
      '<div class="modal-f"><button class="btn" data-act="closeModal">Cancel</button><button class="btn primary" data-act="hReplyGo" data-key="' + esc(a.key) + '">Save</button></div>');
  },
  hReplyGo(el) {
    const k = el.dataset.key, r = ($$('input[name="hRep"]').find(x => x.checked) || {}).value || 'Accepted', note = (($('#hRepNote') || {}).value || '').trim(), a = App.HM.byKey[k];
    UI.closeModal();
    const stage = a.stage === 'On roster' ? 'On roster' : r;
    Store.commit(a.name + ': ' + r, tx => tx.patch('Applicants', k, { Reply: r, 'Replied At': App.now(), Stage: stage, 'Stage At': App.now(), 'Stage Reason': r + ' (you recorded it)' + (note ? ': ' + note : '') + (/from the waitlist/i.test(a.reason || '') ? ' · ' + a.reason : '') }));  // 2.25.1: keeps "From the waitlist" so Offers counts the place as filled
    if (r === 'Accepted' && (!a.hasPhone || !a.hasId)) UI.toast('Recorded. Save, then press Add phone or ID… on ' + a.first + '’s row.', '', 7000);
  },
  /** Phone, student ID or summer email for a hire: straight to the server, never kept in the page. */
  hContactHire(el) {
    const a = App.HM.byKey[el.dataset.key] || OF.ob().hires.find(h => h.key === el.dataset.key); if (!a) return;
    if (HR.needsSave()) return;
    UI.modal('<div class="modal-h"><div class="modal-t">' + esc(a.name) + ': phone and student ID</div>' + HR.close() + '</div><div class="modal-b stack">' +
      '<div class="row" style="gap:8px">' + (a.hasPhone ? tag('Phone on file', 'ok') : tag('No phone', 'warn')) + (a.hasId ? tag('Student ID on file', 'ok') : tag('No student ID', 'warn')) + '</div>' +
      '<div class="grid-2"><label class="field">Cell phone<input class="inp" id="hcPhone" data-draft type="tel" autocomplete="off" placeholder="' + (a.hasPhone ? 'Leave blank to keep it' : '972-555-0123') + '"></label>' +
      '<label class="field">District student ID<input class="inp" id="hcId" data-draft autocomplete="off" placeholder="' + (a.hasId ? 'Leave blank to keep it' : '') + '"></label></div>' +
      '<label class="field">Personal email (summer)<input class="inp" id="hcMail" data-draft type="email" autocomplete="off" placeholder="Leave blank to keep what is on file"></label>' +
      '<p class="muted" style="margin:0">Saved straight to the Sheet on the server. This page never shows them again' + (a.studentKey ? '; the roster gets them too' : '') + '.</p></div>' +
      '<div class="modal-f"><button class="btn" data-act="closeModal">Cancel</button><button class="btn primary" data-act="hContactHireGo" data-key="' + esc(a.key) + '">Save</button></div>');
  },
  async hContactHireGo(el) {
    if (App.readOnly()) return;  // 2.9.3
    const p = { key: el.dataset.key, year: App.viewYear, phone: $('#hcPhone').value.trim(), studentId: $('#hcId').value.trim(), personalEmail: $('#hcMail').value.trim() };
    if (!p.phone && !p.studentId && !p.personalEmail) { UI.toast('Type a phone, a student ID or an email.', 'err'); return; }
    el.disabled = true;
    try { const res = await Api.hiringSetContact(p); UI.closeModal(); HR.adopt(res); UI.toast(res.message); }
    catch (e) { el.disabled = false; UI.toast(e.message, 'err', 7000); }
  },
  /** A manual onboarding tick (PCF, HR online, HR in person, ParentSquare): the date you ticked it. */
  hOnb(el) {
    const col = el.dataset.col, k = el.dataset.key; if (!col) return;
    const row = Store.get('Applicants', k); if (!row) return;
    Store.commit((el.checked ? 'Done: ' : 'Not done: ') + ({ 'Next Steps Sent At': 'Next steps emailed' }[col] || col.replace(/ At$/, '')) + ' for ' + (row['First Name'] || k), tx => tx.patch('Applicants', k, Object.assign({ [col]: el.checked ? App.now() : '' }, col === 'PCF Filed At' && !el.checked ? { 'PCF File': '' } : {})));
  },
  /** 2.111.1 (B-23, 2519): "Is Ana Rivera already on the roster?": the same student (one of twins) or a new one. → a student key, 'new', or null (Cancel). */
  async _rosterAsk(h, twins) {
    let pick = '';
    const p = UI.confirm('Is ' + h.name + ' already on the roster?', 'A student with the same name is on file with no school email, so the app can’t tell. Pick who ' + h.name + ' is.', 'Continue');
    const b = $('#overlay .modal-b'), yes = $('#overlay [data-act="modalYes"]');
    if (b) {
      const radio = (v, label, sub) => '<label class="check"><input type="radio" name="rosterTwin" value="' + esc(v) + '"><span>' + esc(label) + (sub ? ' <span class="hint">' + esc(sub) + '</span>' : '') + '</span></label>';
      b.insertAdjacentHTML('beforeend', '<div class="stack" role="radiogroup" aria-label="Who ' + esc(h.name) + ' is" data-roster-twins style="margin-top:12px">' +
        twins.map(t => radio(t.key, 'The same student as ' + t.name, '(' + [t.status, t.grad ? 'class of ' + t.grad : ''].filter(Boolean).join(', ') + ')')).join('') + radio('new', 'A different student: add a new one', '') + '</div>');
      if (yes) yes.disabled = true;
      b.querySelectorAll('input[name="rosterTwin"]').forEach(i => i.addEventListener('change', () => { pick = i.value; if (yes) yes.disabled = false; }));
      setTimeout(() => { const first = b.querySelector('input[name="rosterTwin"]'); if (first && first.isConnected) first.focus(); }, 0);  // after the last window's focus goes back
    }
    return (await p) ? pick || null : null;
  },
  async hRoster(el) {
    if (HR.needsSave()) return;
    const add = OF.toRoster(OF.ob()); if (!add.length) return;
    if (!await UI.confirm('Add ' + plural(add.length, 'new hire') + ' to the roster?', add.map(h => h.name).join(', ') + '. Each becomes a student with Status Incoming, starting next season. They aren’t scheduled until the year-end rollover makes them Active. A student already on file with the same school email is linked instead.', 'Add to roster')) return;
    // 2.111.1 (backlog B-23, decision 2519): a same-name student with no school email on file: ask before adding a second one
    const answers = {}, studs = Store.rows('Students');
    for (const h of add) {
      const a = Store.get('Applicants', h.key) || {}, email = String(a['School Email'] || '').toLowerCase().trim();
      if (email && studs.some(s => String(s['Student Email'] || '').toLowerCase().trim() === email)) continue;
      const tw = C.rosterTwins(studs, a); if (!tw.length) continue;
      const ans = await Act._rosterAsk(h, tw); if (ans === null) return;
      answers[h.key] = ans;
    }
    el.disabled = true;
    try { const res = await Api.hiringAddToRoster({ year: App.viewYear, keys: add.map(h => h.key), answers: answers }); HR.adopt(res); UI.toast(res.message, '', 8000); }
    catch (e) { el.disabled = false; UI.toast('Couldn’t add them: ' + e.message, 'err', 8000); }
  },
  async hPcfCheck(el) {
    if (el) el.disabled = true;
    try { const res = await Api.hiringPcfCheck({ year: App.viewYear }); HR.adopt(res); UI.toast(res.message, '', 7000); }
    catch (e) { UI.toast('PCF folder: ' + e.message, 'err', 8000); }
    finally { if (el) el.disabled = false; }
  },
  /** The next-steps email (2.8.0): every hire this spring who hasn't had it. */
  hNextSteps() {
    const keys = OF.ob().hires.filter(h => !h.lastCycle && !h.nextSteps && App.HM.byKey[h.key]).map(h => h.key); if (!keys.length) return;
    App.tmp.hSel = {}; keys.forEach(k => { App.tmp.hSel[k] = true; });
    Act.hCompose({ dataset: { kind: 'nextsteps' } });
  },
  async hNewHireCsv(el) {
    if (HR.needsSave()) return;
    const keys = OF.ob().hires.map(h => h.key); if (!keys.length) return;
    const drive = el && el.dataset && el.dataset.save === 'drive';
    if (el) el.disabled = true;
    try {
      const res = await Api.hiringNewHireCsv({ year: App.viewYear, keys, save: drive ? 'drive' : '' });
      if (drive && res.url) {
        UI.modal('<div class="modal-h"><div class="modal-t">Saved to Drive</div>' + HR.close() + '</div><div class="modal-b stack"><p style="margin:0">' + esc(res.message) + '</p>' +
          '<p class="muted" style="margin:0">Open it on your work computer (Drive for desktop, or download it from Drive) and pick it in NewHires.ahk. It holds phones and student IDs: delete it once the PCFs are filed.</p></div>' +
          '<div class="modal-f"><button class="btn" data-act="closeModal">Close</button><a class="btn primary" href="' + esc(res.url) + '" target="_blank" rel="noopener">Open in Drive</a></div>');
        return;
      }
      if (!res.csv) { UI.toast(res.message, 'err', 9000); return; }
      await UI.file(res.filename, res.csv, 'text/csv', 'New hire forms CSV');
      UI.toast(res.message, res.problems && res.problems.length ? 'err' : '', 9000);
    } catch (e) { UI.toast('New hire forms: ' + e.message, 'err', 8000); }
    finally { if (el) el.disabled = false; }
  },
  hWelcome() {
    const w = OF.welcomeReady(); if (!w) { UI.toast('The welcome email needs two Training events still ahead this school year (Events).', 'err', 7000); return; }
    const t = HR.text('Welcome and training'), M = App.M;
    const students = M.students.filter(s => s.active || s.status === 'Incoming').map(s => s.key);
    Compose.open({ purpose: 'Welcome', month: '', reuse: Compose.take('Welcome'), title: 'Welcome and training email', body: null, students, copy: 'Copy for ParentSquare', email: 'Send',
      defaults: { subject: C.fillText(t.subject, w.vars), intro: C.welcomeText(t.body, w.vars), closing: '' } });  // 2.50.0 (R-53): no pay schedule link yet = that part left out
    // A missing link names its box in Hiring setup: Show me goes there (2.9.0).
    const link = w.missing.map(x => (/^(the HR forms link|your HR forms guide link|the ParentSquare join link)/.exec(x) || [])[1]).filter(Boolean)[0];
    // bug-check (R-53): your own text with {payScheduleLink} and no link yet: say so, like the other links
    const miss = w.missing.concat(/\{payScheduleLink\}/.test(t.body) && w.payMissing ? ['the pay schedule link (Settings › Hiring › Offers and new hires), or take that line out'] : []);
    if (miss.length) UI.toast('Fill in by hand: ' + miss.join('; ') + '. Words still in {braces} show where.', 'err', 9000, link ? HR.showSetting(link) : undefined);
  }
});
