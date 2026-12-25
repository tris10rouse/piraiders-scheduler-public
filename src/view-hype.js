/* PiRaiders Scheduler — Hype videos, its own place in ☰ since Q-049 (Q-024, part 1 of the hype video projects; his Keep on all 18 choices, Dec 1, 2026).
 * One row per program per school year (the Hype Videos tab): its first home game, the due range (14 to 8 days before it), the next of the 15
 * steps, who it waits on and how it stands. A program's window: its coaches from People › Contacts, the first home game, the 15 ticks and
 * Notes for Kody. Add programs… lists every sport with a home game this year, plus any other program (Cheer). The rules are in core
 * (hypeProjects, hypeProgramChoices, hypeProjectRow, hypeProjStepsValue); this file only draws them and saves through Store with Undo. */
const HYPEP = {
  TABLE: 'Hype Videos',
  short(d) { return d ? C.fmtDate(d, { weekday: false }) : ''; },
  range(due) { if (!due) return ''; const a = C.fmtDate(due.from, { weekday: false }), b = due.to.slice(0, 7) === due.from.slice(0, 7) ? String(+due.to.slice(8)) : C.fmtDate(due.to, { weekday: false }); return a + '–' + b; },
  level(s) { return { ok: 'ok', warn: 'warn', bad: 'bad', quiet: 'outline' }[s.level] || 'outline'; },
  list() { return C.hypeProjects(App.M, App.M.now.slice(0, 10)); },
  coachLine(p) {
    const h = p.coaches.head, a = p.coaches.assistants;
    if (!h.length && !a.length) return 'No coach in People › Contacts';
    return (h.length ? h.map(c => c.name).join(' and ') : 'No head coach') + (a.length ? ' · ' + plural(a.length, 'assistant') : '');
  },
  /** "you" for him, else the role as the step names it. */
  whoWord(w) { return String(w || '').toLowerCase() === 'you' ? 'you' : String(w || ''); },
  /** Q-066: one click (or Enter) on a row opens the program in the side panel; the open row is lit. */
  row(p) {
    const on = App.tmp.hpOpen === p.key;
    return '<tr class="hp-row' + (on ? ' on' : '') + '" data-hp="' + esc(p.key) + '" data-act="hypeProjOpen" data-enter="hypeProjOpen" data-key="' + esc(p.key) + '" data-fid="hp-' + esc(p.key) + '-row" tabindex="0"' +
      (on ? ' aria-current="true"' : '') + ' aria-label="' + esc(p.name + ': ' + (p.reused ? 'no new video' : p.next ? 'next, ' + p.next.label : 'all done') + ', ' + p.status.word) + '" title="Opens ' + esc(p.name) + ' beside the list">' +
      '<td><div style="font-weight:600">' + esc(p.name) + '</div><div class="muted ds-2">' + esc(HYPEP.coachLine(p)) + '</div></td>' +
      '<td class="num">' + (p.first ? esc(HYPEP.short(p.first.date) + (p.first.typed ? ' (typed)' : '')) : '<span class="muted">Not on the schedule</span>') + '</td>' +
      '<td><div>' + esc(p.reused ? 'No new video' : p.next ? p.next.label : 'All done') + '</div>' + (p.next && !p.reused ? '<div class="muted ds-2">waits on ' + esc(HYPEP.whoWord(p.waiting)) + '</div>' : '') + '</td>' +
      '<td>' + tag(p.status.word, HYPEP.level(p.status)) + '</td></tr>';
  },
  lead(list) {
    if (!list.length) return '<p class="set-lead" data-hp-lead><b>No hype video programs for ' + esc(App.M.year) + ' yet.</b> Add programs… lists every sport with a home game this year.</p>';
    const now = list.filter(p => p.status.word === 'Due now').length, late = list.filter(p => p.status.level === 'bad').length, open = list.filter(p => !p.reused && !p.steps.hasOwnProperty('paid')).length;
    const reused = list.filter(p => p.reused && !p.steps.hasOwnProperty('paid')).length, done = list.length - open - reused;
    const bits = [plural(list.length, 'program'), done ? done + ' done' : '', reused ? reused + ' keep' + (reused === 1 ? 's' : '') + ' last year’s' : '', now ? now + ' due now' : '', late ? late + ' late' : ''].filter(Boolean);
    return '<p class="set-lead" data-hp-lead><b>' + esc(bits.join(' · ')) + '.</b> Click a program to see its next step and tick each step as it happens. Each video is due 2 weeks to 8 days before its first home game.</p>';
  },
  /** Q-066 (his pick, Dec 3): a program opens in the side panel beside the list (no window). Every old way in (the To-do, the Media Router's
   * card, Act.hypeProjOpen) calls this. */
  open(key, more) {
    if (UI.modalIs('hypeproj')) UI.closeModal();
    if (more) App.tmp.hpMore = true; else if (App.tmp.hpOpen !== key) App.tmp.hpMore = false;  // the fold starts closed on each program (more: open, to show a part inside it)
    App.tmp.hpOpen = key; UI.render();
  },
  close() {
    const k = App.tmp.hpOpen; App.tmp.hpOpen = ''; UI.render();
    const r = k && $('[data-fid="hp-' + cssv(k) + '-row"]'); if (r) r.focus();
  },
  /** The open program, or null (none open, or it is no longer on this year's list). */
  openOne(list) { const k = App.tmp.hpOpen; return k ? (list || HYPEP.list()).find(x => x.key === k) || null : null; },
  /** The side panel, top to bottom: the name, status and ×; Plan, Make, Show, Pay; the blue Next box; the 15 steps in fixed rows (the date has its
   * own column, so a tick never moves a row); the facts; one fold with the rest. Each change saves at once with Undo. */
  panel(p) {
    const ro = App.readOnly(), dis = ro ? ' disabled' : '', row = p.row, P = C.hypePanel(p), n = P.next, kody = C.hypePeople(App.M.settings).kody.first;
    const close = '<button class="icon-btn" data-act="hypeProjClose" data-fid="hp-close" aria-label="Close ' + esc(p.name) + '" title="Close (Esc)">' + icon('x') + '</button>';
    const back = '<button class="btn sm hp-back" data-act="hypeProjClose" data-fid="hp-back">' + icon('left', 'ico-sm') + 'Back to the list</button>';
    const head = '<div class="hp-ph">' + back + '<div class="hp-ph-row"><h2 class="hp-pt">' + esc(p.name) + '</h2>' + tag(p.status.word, HYPEP.level(p.status)) + '<span class="grow"></span>' + close + '</div></div>';
    const bar = '<div class="hp-phases" data-hp-phases>' + P.phases.map(ph => '<div class="hp-ph-part' + (ph.now ? ' now' : '') + '"><i aria-hidden="true"><b style="width:' + Math.round(ph.done / ph.total * 100) + '%"></b></i><span>' + esc(ph.name + ' ' + ph.done + '/' + ph.total) + '</span></div>').join('') + '</div>';
    const markBtn = (cls) => '<button class="btn' + cls + '" data-act="hypeProjMark" data-key="' + esc(p.key) + '" data-step="' + esc(n.id) + '" data-fid="hp-mark" title="' + esc('Mark “' + n.label + '” done') + '"' + dis + '>Mark “' + esc(n.label) + '” done</button>';
    const reuse = HYPEP.reuseHtml(p, ro);
    const lk = C.hypeLinks(App.M).byProject[p.key], at = lk ? C.hypePlaysAt(App.M, lk.button) : null;  // Q-049: once the video is on its board button
    const plays = lk ? (at.coming ? plural(at.coming, 'home game') + ' to come, next ' + HYPEP.short(at.next) : 'No home game to come') : 'Not in the Media Router yet';
    const next = p.reused ? '<div class="hp-next" data-hp-next="reused"><div class="hp-next-k">No new video this year</div><div class="hp-next-t">Last year’s video plays again.</div><div class="hp-next-p muted">' + (lk ? '' : 'It isn’t in the Media Router yet: put last year’s file in your Hype Videos folder. ') + 'No steps are due and the To-do sends no reminders for it.</div><div class="hp-next-b">' + reuse + '</div></div>'
      : n ? '<div class="hp-next" data-hp-next="' + esc(n.id) + '"><div class="hp-next-k">' + esc('Next · step ' + n.n + ' of ' + C.HYPE_PROJECT_STEPS.length + ' · waits on ' + HYPEP.whoWord(n.who)) + '</div>' +
        '<div class="hp-next-t">' + esc(n.label) + '</div><div class="hp-next-p muted">' + esc(n.yours ? 'Your move.' : 'Tick it when the ' + n.who.toLowerCase() + ' is done.') + '</div>' +
        '<div class="hp-next-b">' + (n.mail && !ro ? HYPEP.mailBtn(p, n.mail, null, 'primary').replace('btn xs primary', 'btn primary') : '') + (ro ? '' : markBtn(n.mail ? '' : ' primary')) + '</div></div>'
      : '<div class="hp-next" data-hp-next=""><div class="hp-next-k">All ' + C.HYPE_PROJECT_STEPS.length + ' done</div><div class="hp-next-t">Paid. This program is closed.</div><div class="hp-next-p muted">Nothing waits on anyone.</div><div class="hp-next-b"></div></div>';
    const steps = '<fieldset class="hp-steps"><legend class="hp-sec">Steps <span class="muted">' + esc(p.done + ' of ' + C.HYPE_PROJECT_STEPS.length + '; Paid closes it') + '</span></legend>' +
      P.groups.map(g => '<div class="hp-grp"><div class="hp-grp-h">' + esc(g.name) + '</div>' + g.steps.map(s => {
        const who = HYPEP.whoWord(s.who);
        return '<label class="hp-step' + (s.on ? ' on' : '') + (s.next ? ' nx' : '') + '" data-hp-step="' + esc(s.id) + '"><input type="checkbox" data-change="hypeProjTick" data-key="' + esc(p.key) + '" data-step="' + esc(s.id) + '" data-fid="hp-step-' + esc(s.id) + '"' + (s.on ? ' checked' : '') + dis + '>' +
          '<span class="hp-step-l">' + esc(s.n + '. ' + s.label) + '</span><span class="hp-step-w muted" title="' + esc('Waits on ' + who) + '">' + esc(who.charAt(0).toUpperCase() + who.slice(1)) + '</span>' +
          '<span class="hp-step-d muted">' + esc(s.on ? HYPEP.short(s.date) : s.next ? 'next' : '') + '</span></label>';
      }).join('') + '</div>').join('') + '</fieldset>';
    const ev = p.first && p.first.ev;
    const fact = (k, v) => '<dt>' + esc(k) + '</dt><dd>' + v + '</dd>';
    const facts = '<dl class="hp-facts" data-hp-facts>' + fact('Coach', esc(HYPEP.coachLine(p))) +
      fact('First home game', p.first ? esc(C.fmtDate(p.first.date) + (p.first.typed ? ' (you typed it)' : (p.first.football ? ' (the first home football game' : ' (from the schedule') + (ev ? ': ' + ev.name : '') + ')')) : '<span class="muted">Not on the schedule</span>') +
      fact('Due', esc(p.due ? HYPEP.range(p.due) + ' (2 weeks to 8 days before)' : 'Once the first home game is set')) + fact('Shoot', p.shoot ? esc(C.fmtDate(p.shoot)) : '<span class="muted">Not booked</span>') +
      fact('Plays at', '<span' + (lk ? '' : ' class="muted"') + ' data-hp-plays>' + esc(plays) + '</span>') + fact('Song', p.song ? esc(p.song) : '<span class="muted">Not settled yet</span>') + '</dl>';
    const ppl = (cs, what) => cs.length ? cs.map(c => '<div><b>' + esc(c.name) + '</b> <span class="muted">' + esc(what + (c.email ? ' · ' + c.email : '')) + '</span></div>').join('') : '';
    const coaches = ppl(p.coaches.head, 'Head coach') + ppl(p.coaches.assistants, 'Assistant coach') ||
      '<div class="muted">No coach for ' + esc([p.school, p.sport].join(' ')) + ' in People › Contacts. Import contacts… › From Rank One brings in head coaches and varsity assistants.</div>';
    const firstWords = p.first ? (p.first.typed ? 'You typed ' + C.fmtDate(p.first.date) : (p.first.football ? 'The first home football game: ' : 'From the schedule: ') + C.fmtDate(p.first.date) + (ev ? ' · ' + ev.name : '')) : C.hypeFollowsFootball(p.sport) ? 'No home football game at ' + p.school + ' on the schedule: type the date.' : 'No home game of ' + p.sport + ' at ' + p.school + ' on the schedule: type the date.';
    const onBoard = lk ? '<div data-hp-board><button class="linkish" data-act="hypeProjBoard" data-sport="' + esc(lk.sport) + '" data-button="' + esc(lk.button) + '" data-fid="hp-board">Show it in the Media Router</button> <span class="muted">' + esc(lk.label + ' · ' + lk.board) + '</span></div>' : '';
    const more = '<details class="hp-more" data-hp-more' + (App.tmp.hpMore ? ' open' : '') + '><summary data-fid="hp-more">Coach’s form, Tang Drop Off, dates, emails and notes for ' + esc(kody) + '</summary><div class="stack" style="gap:12px;margin-top:12px">' + onBoard +
      '<div class="stack" style="gap:4px" data-hp-coaches>' + coaches + '</div>' +
      '<label class="field">First home game <span class="hint">' + esc(firstWords) + '. Blank = from the schedule.</span><input class="inp" type="date" style="max-width:200px" value="' + esc(String(row['First Game'] || '').slice(0, 10)) + '" data-change="hypeProjFirst" data-key="' + esc(p.key) + '" data-fid="hp-first"' + dis + '></label>' +
      '<div class="row" style="gap:8px 16px;flex-wrap:wrap;align-items:flex-start">' +
        '<label class="field" style="flex:0 1 200px">Shoot date <span class="hint">Typing it ticks Shoot booked.</span><input class="inp" type="date" value="' + esc(p.shoot) + '" data-change="hypeProjShoot" data-key="' + esc(p.key) + '" data-fid="hp-shoot"' + dis + '></label>' +
        '<label class="field" style="flex:1 1 200px">Song <span class="hint">As the coach named it. Typing it ticks Song settled.</span><input class="inp" maxlength="120" value="' + esc(p.song) + '" placeholder="Not settled yet" data-change="hypeProjSong" data-key="' + esc(p.key) + '" data-fid="hp-song"' + dis + '></label></div>' +
      HYPEP.formHtml(p) + HYPEP.dropHtml(p) + HYPEP.mailsHtml(p) +
      '<label class="field">Notes for ' + esc(kody) + ' <span class="hint">What the coach or the district asked him to change, round by round.</span><textarea class="inp" rows="4" maxlength="5000" data-change="hypeProjNotes" data-key="' + esc(p.key) + '" data-fid="hp-notes" placeholder="Round 1: move the full-team shot to the end."' + dis + '>' + esc(p.notes) + '</textarea></label>' +
      (ro ? '' : '<div><button class="btn" data-act="hypeProjRemove" data-key="' + esc(p.key) + '" data-fid="hp-remove" title="Takes it off the list. Undo brings it back.">' + icon('minus', 'ico-sm') + 'Remove from the list</button></div>') + '</div></details>';
    return '<aside class="panel hp-side" data-hp-win="' + esc(p.key) + '" data-keep="hpside" aria-label="' + esc(p.name + ' hype video') + '">' + head + '<div class="hp-pb">' + (p.reused ? next + facts : bar + next + steps + (reuse ? '<div class="hp-reuse" data-hp-reuse>' + reuse + '<span class="muted ds-2">No new video this year? Last year’s plays again: no steps, no reminders.</span></div>' : '') + facts) + more + '</div></aside>';
  },
  reuseHtml(p, ro) {
    if (ro || p.steps.hasOwnProperty('paid')) return '';
    return p.reused ? '<button class="btn" data-act="hypeProjReuse" data-key="' + esc(p.key) + '" data-on="" data-fid="hp-reuse">Make a new video after all</button>'
      : '<button class="btn sm" data-act="hypeProjReuse" data-key="' + esc(p.key) + '" data-on="1" data-fid="hp-reuse">Keep last year’s video</button>';
  },
  /* ---- Q-028 (part 2): the coach form's answers, the emails as Outlook drafts, the kickoff wave and the settings. Every email opens in Outlook
   * filled in (C.hypeMail, C.hypeMailto); he reads it and presses Send. Nothing here sends, and a step is ticked when he says it went. */
  mailLabel(kind) {
    const who = C.hypePeople(App.M.settings);
    return kind === 'changes' ? 'Changes for ' + who.kody.first : kind === 'nudgedistrict' ? 'A nudge to ' + who.april.first : C.HYPE_MAIL_KINDS[kind] || kind;
  },
  /** Who an email goes to, as counts (never an address on screen). */
  mailTip(m, full) {
    const n = (a, w) => a.length ? w + ' ' + plural(a.length, 'person', 'people') : '';
    return ['Opens Outlook', [n(m.to, 'To'), n(m.cc, 'Cc'), n(m.bcc, 'Bcc')].filter(Boolean).join(' · '), full ? '' : 'the words are copied: paste them in'].filter(Boolean).join(': ');
  },
  /** One draft as a link: a real <a href="mailto:"> (data-cmail copies a body too long for the link). */
  mailBtn(p, kind, label, cls) {
    const wave = kind === 'kickoff' ? C.hypeWave(App.M, App.now().slice(0, 10)) : null, m = C.hypeMail(App.M, p, kind, { you: App.user, wave });
    if (!m) return '';
    const mt = C.hypeMailto(m);
    return '<a class="btn xs' + (cls ? ' ' + cls : '') + '" href="' + esc(mt.href) + '" data-cmail="hype" data-hmail="' + esc(kind) + '" data-copy="' + esc(mt.full ? '' : m.body) + '" title="' + esc(HYPEP.mailTip(m, mt.full)) + '">' + icon('mail', 'ico-sm') + esc(label || HYPEP.mailLabel(kind)) + '</a>';
  },
  /** What a draft lacks, in his words. */
  missingWords(list) {
    const who = C.hypePeople(App.M.settings), w = { 'coach email': 'the coach’s email (People › Contacts)', 'videographer email': who.kody.first + '’s email', 'district email': who.april.first + '’s email', 'invoice processor email': who.krystal.first + '’s email', form: 'the coach form' };
    return list.map(x => w[x] || x);
  },
  /** The window's coach form part: the newest answer (a second answer is counted, never hidden). */
  formHtml(p) {
    const a = C.hypeLatest(p);
    if (!a) return '<div data-hp-form><div style="font-weight:600">Coach’s form</div><div class="muted ds-2">' + (p.steps.hasOwnProperty('contacted') ? 'Not back yet.' : 'Not sent yet: the kickoff email links it.') + '</div></div>';
    const line = (k, v) => v ? '<div><span class="muted">' + esc(k) + ':</span> ' + esc(v) + '</div>' : '';
    return '<div data-hp-form><div style="font-weight:600">Coach’s form <span class="muted ds-2">' + esc('answered ' + C.fmtDate(a.at.slice(0, 10), { weekday: false }) + (p.answers.length > 1 ? ' · ' + p.answers.length + ' answers, the newest shown' : '')) + '</span></div>' +
      '<div class="stack ds-2" style="gap:4px">' + line('When', a.when) + line('Song', a.song) + line('Copy', a.copy) + line('Where', a.where) + line('Access', a.access) + line('Access contact', a.contact) + line('Cell for shoot day', a.cell) + line('Feature', a.feature) + '</div></div>';
  },
  /** The window's emails: the drafts that fit where the project stands, in the order they come up. */
  mailsHtml(p) {
    const kinds = C.hypeMailKinds(p), miss = [];
    kinds.forEach(k => { const m = C.hypeMail(App.M, p, k, { you: App.user }); (m ? m.missing : []).forEach(x => { if (miss.indexOf(x) < 0) miss.push(x); }); });
    return '<div data-hp-mails><div style="font-weight:600">Emails</div><div class="muted ds-2">Each opens in Outlook, filled in, with the subject Hype Video | ' + esc(p.name) + ' | ' + esc(C.hypeYearShort(App.M.year)) + '. You read it and press Send, then tick its step.</div>' +
      '<div class="row" style="gap:8px;flex-wrap:wrap;margin-top:4px">' + kinds.map(k => HYPEP.mailBtn(p, k)).join('') + '</div>' +
      (miss.length ? '<div class="muted ds-2" data-hp-miss style="margin-top:4px">Missing: ' + esc(HYPEP.missingWords(miss).join(', ')) + '. Settings › General › Places › Hype videos has the names and emails.</div>' : '') + '</div>';
  },
  /** The page's kickoff line (choice 4): the programs whose first home game is within 8 weeks and haven't been contacted. */
  waveHtml() {
    const w = C.hypeWave(App.M, App.now().slice(0, 10)); if (!w) return '';
    return '<div class="note warn row" data-hp-wave style="gap:8px;align-items:center;margin:0 0 12px"><div class="grow"><b>Kickoff, ' + esc(w.season) + ' wave: ' + esc(plural(w.projects.length, 'program')) + '.</b> Their first home game is within 8 weeks: ' + esc(w.projects.map(p => p.name).join(', ')) + '.</div>' +
      (App.readOnly() ? '' : '<button class="btn sm" data-act="hypeKickOpen" data-fid="hp-kick">Write the kickoff…</button>') + '</div>';
  },
  /** The kickoff window: the wave's programs, who the email goes to (counts), Write the email, then I sent it (ticks Coach contacted on each). */
  kickoff() {
    const w = C.hypeWave(App.M, App.now().slice(0, 10)), close = '<button class="icon-btn" data-act="closeModal" aria-label="Close">' + icon('x') + '</button>';
    if (!w) { UI.modal('<div class="modal-h"><div class="modal-t">Kickoff email</div>' + close + '</div><div class="modal-b"><div class="note">Every program whose first home game is within 8 weeks has been contacted.</div></div><div class="modal-f"><span class="grow"></span><button class="btn primary" data-act="closeModal">Done</button></div>', { tag: 'hypekick' }); return; }
    const m = C.hypeMail(App.M, null, 'kickoff', { you: App.user, wave: w }), formMissing = m.missing.indexOf('form') >= 0;
    const rows = w.projects.map(p => { const n = p.coaches.head.concat(p.coaches.assistants).filter(c => /@/.test(c.email)).length;
      return '<tr data-hp-kick-row="' + esc(p.key) + '"><td><b>' + esc(p.name) + '</b></td><td class="num">' + esc(C.fmtDate(p.first.date, { weekday: false })) + '</td><td>' + (n ? esc(plural(n, 'coach', 'coaches')) : tag('No coach email', 'warn')) + '</td></tr>'; }).join('');
    const formNote = formMissing ? '<div class="note warn row" data-hp-kick-form style="gap:8px;align-items:center"><div class="grow">There’s no coach form for ' + esc(App.M.year) + ' yet, so the email has no link.</div><button class="btn sm" data-act="hypeFormGo" data-v="make" data-fid="hp-kick-make">Make the coach form</button></div>' : '';
    const other = m.missing.filter(x => x !== 'form');
    UI.modal('<div class="modal-h"><div class="modal-t">Kickoff email: ' + esc(w.season) + ' wave</div>' + close + '</div>' +
      '<div class="modal-b stack" style="gap:12px" data-hp-kickoff><p style="margin:0">The same email for each program whose first home game is within 8 weeks: to you, the coaches in Bcc, ' + esc(C.hypePeople(App.M.settings).kody.first) + ' in Cc. Send it in Outlook, then press I sent it.</p>' + formNote +
      '<table class="tbl"><thead><tr><th>Program</th><th>First home game</th><th>Coaches</th></tr></thead><tbody>' + rows + '</tbody></table>' +
      '<div class="muted ds-2" data-hp-kick-who>' + esc(HYPEP.mailTip(m, C.hypeMailto(m).full)) + (other.length ? '. Missing: ' + esc(HYPEP.missingWords(other).join(', ')) : '') + '.</div></div>' +
      '<div class="modal-f"><span class="grow"></span><button class="btn" data-act="closeModal">Cancel</button>' + (App.readOnly() ? '' : '<button class="btn" data-act="hypeKickSent" data-fid="hp-kick-sent" title="Ticks Coach contacted on ' + esc(plural(w.projects.length, 'program')) + '">I sent it</button>') +
      HYPEP.mailBtn(null, 'kickoff', 'Write the email', 'primary').replace('btn xs primary', 'btn primary') + '</div>', { wide: true, tag: 'hypekick' });
  },
  /** Settings › General › Places › Hype videos: who's who, and the coach form. */
  settingsPanel() {
    const M = App.M, S = M.settings, ro = App.readOnly(), dis = ro ? ' disabled' : '', K = C.HYPE_PEOPLE, who = C.hypePeople(S), y = M.year;
    const field = (k, label, hint, ph, type) => '<div class="row" data-find="' + esc(label) + '" style="gap:8px 16px;flex-wrap:wrap;align-items:flex-start;margin-top:8px"><div style="flex:1 1 260px"><div style="font-weight:600">' + esc(label) + '</div><div class="muted ds-sm">' + esc(hint) + '</div></div>' +
      '<input class="inp" style="flex:1 1 300px" type="' + (type || 'text') + '" value="' + esc(String(S[k] || '')) + '" placeholder="' + esc(ph) + '" data-change="hypeSet" data-k="' + esc(k) + '" data-fid="hp-set-' + esc(k.replace(/\W+/g, '-').toLowerCase()) + '" aria-label="' + esc(label) + '"' + dis + '></div>';
    const url = String(S[C.hypeFormKey('url', y)] || ''), read = Number(S[C.hypeFormKey('read', y)] || 0), busy = !!App.tmp.hpFormBusy;
    const form = '<div class="row" data-hp-form-set data-find="Hype video coach form" style="gap:8px 16px;flex-wrap:wrap;align-items:center;margin-top:12px"><div style="flex:1 1 260px"><div style="font-weight:600">Coach form (' + esc(y) + ')</div><div class="muted ds-sm">' +
      esc(url ? 'Made. The app reads the answers every hour' + (read ? '; the newest came ' + C.fmtDate(C.nowIn('America/Chicago', new Date(read)).slice(0, 10), { weekday: false }) : '') + '. Its program list follows Hype videos.' : 'Four questions and two optional ones; the coach picks the program. The kickoff email links it.') + '</div></div>' +
      (ro ? '' : url ? '<button class="btn sm" data-act="hypeFormGo" data-v="sync" data-fid="hp-form-sync"' + (busy ? ' disabled' : '') + '>Sync answers now</button><button class="btn sm" data-act="hypeFormCopy" data-fid="hp-form-copy">Copy link</button>'
        : '<button class="btn sm primary" data-act="hypeFormGo" data-v="make" data-fid="hp-form-make"' + (busy ? ' disabled' : '') + '>Make the coach form</button>') + '</div>';
    return Views.setup.panel('Hype videos', 'Who the hype video emails go to, the coach form, Tang Drop Off, the invoices and the shared sheet',
      field(K.kody, 'Videographer', 'His name in the emails and on the form (first name in greetings).', who.kody.name) + field(K.kodyEmail, 'Videographer’s email', 'Copied on each program’s emails.', 'name@example.com', 'email') +
      field(C.HYPE_GOOGLE, 'Videographer’s Google account', 'Tang Drop Off (to add files), last season’s footage (view only) and the shared sheet are shared with it when you press Share with ' + who.kody.first + '… below. Google may email him that it’s shared. Blank: his email above.', who.kody.email || 'name@example.com', 'email') +
      field(K.company, 'Videographer’s company', 'Named in the kickoff email.', who.company) + field(K.april, 'District approver', 'Who approves each video for the district.', who.april.name) +
      field(K.aprilEmail, 'District approver’s email', 'In Bcc on each preview, so she sees it as the coach does.', 'name@example.com', 'email') +
      field(K.krystal, 'Invoice processor', 'Who processes the invoices (first name in the invoice email).', who.krystal.name) +
      field(K.krystalEmail, 'Invoice processor’s email', 'The app emails her each new invoice by itself, you in Cc. The shared sheet is shared with her.', 'name@example.com', 'email') +
      field(C.HYPE_INV_FOLDER, 'Tang Invoices folder', 'Your folder’s link. The app files a copy of each invoice here, then in its Processed and Paid folders as they’re ticked.', 'https://drive.google.com/drive/folders/…', 'url') +
      form + HYPEP.dropSetHtml() + HYPEP.sheetSetHtml());
  },
  /** Q-030: the shared sheet: Make…, or Open. The app keeps it current every hour (and on Look now). */
  sheetSetHtml() {
    const S = App.M.settings, ro = App.readOnly(), busy = !!App.tmp.hpDropBusy, id = String(S[C.hypeSheetKey(App.M.year)] || ''), who = C.hypePeople(S);
    const hint = id ? 'One row per program. The app keeps it current every hour and reads back what ' + who.kody.first + ' or ' + who.krystal.first + ' type in Shoot date, Song, Preview link, PO, Processed and Paid.'
      : 'A Google Sheet for ' + who.kody.first + ' and ' + who.krystal.first + ', never the app’s own: one row per program, with the footage, the final and the invoice. ' + who.krystal.first + ' ticks Processed and types the PO there.';
    return '<div class="row" data-hp-sheet-set data-find="Shared sheet" style="gap:8px 16px;flex-wrap:wrap;align-items:center;margin-top:12px"><div style="flex:1 1 260px"><div style="font-weight:600">Shared sheet (' + esc(C.hypeSheetTitle(App.M.year)) + ')</div><div class="muted ds-sm">' + esc(hint) + '</div></div>' +
      (ro ? '' : id ? '<a class="btn sm" href="' + esc(C.hypeSheetUrl(id)) + '" target="_blank" rel="noopener" data-fid="hp-sheet-open">Open</a>' : '<button class="btn sm primary" data-act="hypeDropGo" data-v="sheet" data-fid="hp-sheet-make"' + (busy ? ' disabled' : '') + '>Make the shared sheet</button>') + '</div>';
  },
  /* ---- Q-029 (part 3): Tang Drop Off and last season's footage. The server makes the folder, looks in it every hour, files the app's own copies
   * and shares; the page shows what happened (names of files and counts, never an address) and takes his pick for a video it couldn't place. */
  /** Settings › General › Places › Hype videos › Tang Drop Off: Make…, or Open, Look now and the last look. */
  dropSetHtml() {
    const S = App.M.settings, ro = App.readOnly(), busy = !!App.tmp.hpDropBusy, url = String(S[C.HYPE_DROP_KEY] || ''), L = C.hypeDropLast(S), who = C.hypePeople(S), acct = C.hypeKodyAccount(S);
    const lastWords = L.at ? 'Last look ' + C.fmtDate(L.at.slice(0, 10), { weekday: false }) + ' ' + C.fmtTime(L.at.slice(11, 16)) + ': ' + [plural(L.filed, 'video') + ' filed', L.waiting ? L.waiting + ' waiting for a program' : '', L.why].filter(Boolean).join(', ') + '.' : '';
    const on = C.hypeKodyShareOn(S), k = who.kody.first;
    const shareWords = on ? 'Shared with ' + k + ' since ' + C.fmtDate(String(S[C.HYPE_DROP_SHARE]).slice(0, 10), { weekday: false }) + ', with last season’s footage. '
      : 'Not shared with ' + k + ' yet: drop a test video in Completed videos › Without logo and press Look now to see what the app does. Share with ' + k + '… when you’re ready. ';
    const hint = url ? k + ' drops finals (Completed videos › Without logo, With logo) and invoices here. Every hour the app files its own copy of each final. ' + shareWords + lastWords
      : 'One folder for ' + k + ': Invoices, Completed videos › Without logo and With logo, and Archive. Making it shares nothing: you share it with ' + k + ' when you’re ready.';
    const shareWhy = acct ? '' : 'Type ' + k + '’s Google account (or his email) first.';
    const shareBtn = on ? '' : '<button class="btn sm" data-act="hypeDropGo" data-v="share" data-fid="hp-drop-share"' + (busy || !acct ? ' disabled' : '') + (acct ? '' : ' aria-describedby="hp-drop-share-why"') + '>Share with ' + esc(k) + '…</button>' +
      (shareWhy ? '<span class="muted why ds-sm" id="hp-drop-share-why">' + esc(shareWhy) + '</span>' : '');
    const btns = ro ? '' : url ? '<a class="btn sm" href="' + esc(url) + '" target="_blank" rel="noopener" data-fid="hp-drop-open">Open</a><button class="btn sm" data-act="hypeDropGo" data-v="look" data-fid="hp-drop-look"' + (busy ? ' disabled' : '') + '>Look now</button>' + shareBtn
      : '<button class="btn sm primary" data-act="hypeDropGo" data-v="make" data-fid="hp-drop-make"' + (busy ? ' disabled' : '') + '>Make Tang Drop Off</button>';
    return '<div class="row" data-hp-drop-set data-find="Tang Drop Off" style="gap:8px 16px;flex-wrap:wrap;align-items:center;margin-top:12px"><div style="flex:1 1 260px"><div style="font-weight:600">Tang Drop Off</div><div class="muted ds-sm">' + esc(hint) + '</div></div>' + btns + '</div>';
  },
  /** The program window's part: the app's copies of the final and last season's footage. */
  dropHtml(p) {
    const who = C.hypePeople(App.M.settings), d = p.drop || {}, f = p.footage || {};
    const file = (x, none) => x ? '<a href="' + esc(C.hypeFileUrl(x.id)) + '" target="_blank" rel="noopener">' + esc(x.name || 'Open') + '</a> <span class="muted">' + esc(x.at ? 'filed ' + C.fmtDate(x.at.slice(0, 10), { weekday: false }) : '') + '</span>' : '<span class="muted">' + esc(none) + '</span>';
    const foot = f.folders.length ? f.folders.map(x => '<a href="' + esc(C.hypeFolderUrl(x.id)) + '" target="_blank" rel="noopener">' + esc(x.name || 'Footage') + '</a>').join(', ') + ' <span class="muted">shared with ' + esc(who.kody.first) + ', view only</span>'
      : '<span class="muted">' + esc(f.none && f.at ? 'No footage: last season’s games weren’t filmed.' : C.hypeKodyShareOn(App.M.settings) ? 'The app shares it within the hour.' : 'Shared with ' + who.kody.first + ' once you press Share with ' + who.kody.first + '… in Settings › General › Places › Hype videos.') + '</span>';
    return '<div data-hp-files><div style="font-weight:600">From Tang Drop Off</div><div class="stack ds-2" style="gap:4px">' +
      '<div data-hp-final><span class="muted">For the display (without logo):</span> ' + file(d.final, 'Not in yet') + '</div>' +
      '<div data-hp-logo><span class="muted">To post (with logo, shared with the coaches):</span> ' + file(d.logo, 'Not in yet') + '</div>' +
      '<div data-hp-footage><span class="muted">Last season’s footage:</span> ' + foot + '</div>' + HYPEP.invHtml(p) + '</div></div>';
  },
  /** Q-030: the invoice (filed by the app, emailed to the processor), its PO and the preview link from the shared sheet. */
  invHtml(p) {
    const v = p.invoice, who = C.hypePeople(App.M.settings), where = v ? { processed: 'Tang Invoices › Processed', paid: 'Tang Invoices › Paid' }[v.stage] || 'Tang Invoices' : '';
    const inv = v ? '<a href="' + esc(C.hypeFileUrl(v.id)) + '" target="_blank" rel="noopener">' + esc(v.number || v.name) + '</a>' + esc((v.amount ? ', ' + v.amount : '') + ' · in ' + where) + ' <span class="muted">' + esc(v.mailed ? 'emailed to ' + who.krystal.first + ' ' + C.fmtDate(v.mailed.slice(0, 10), { weekday: false }) : 'not emailed yet') + '</span>'
      : '<span class="muted">Not in yet. ' + esc(who.kody.first) + ' drops it in Tang Drop Off › Invoices.</span>';
    return '<div data-hp-invoice><span class="muted">Invoice:</span> ' + inv + (p.po ? ' <span class="muted">· PO</span> ' + esc(p.po) : '') + '</div>' +
      (p.previewLink ? '<div data-hp-preview style="overflow-wrap:anywhere"><span class="muted">Preview (from the shared sheet):</span> <a href="' + esc(p.previewLink) + '" target="_blank" rel="noopener">' + esc(p.previewLink) + '</a></div>' : '');
  },
  /** Pick the program for each video Tang Drop Off couldn't place (never a guess), then File N videos. */
  dropPick() {
    const M = App.M, wait = C.hypeDropWaiting(M.settings, M.year), t = App.tmp.hpPick || (App.tmp.hpPick = {}), list = HYPEP.list(), busy = !!App.tmp.hpDropBusy;
    const close = '<button class="icon-btn" data-act="closeModal" aria-label="Close">' + icon('x') + '</button>';
    if (!wait.length) { UI.modal('<div class="modal-h"><div class="modal-t">Tang Drop Off</div>' + close + '</div><div class="modal-b"><div class="note">Every video and invoice in Tang Drop Off is filed.</div></div><div class="modal-f"><span class="grow"></span><button class="btn primary" data-act="closeModal">Done</button></div>', { tag: 'hypedrop' }); return; }
    const picked = wait.filter(x => t[x.id]), n = picked.length, inv = wait.some(x => x.kind === 'invoice');  // Q-030: invoices wait here too
    const rows = wait.map((x, i) => '<tr data-hp-wait="' + esc(x.id) + '"><td><b>' + esc(x.name) + '</b><div class="muted ds-2">' + esc(({ logo: 'With logo', invoice: 'Invoice' }[x.kind] || 'Without logo') + ' · ' + x.why) + '</div></td>' +
      '<td><select class="sel" data-change="hypeDropPick" data-id="' + esc(x.id) + '" data-fid="hp-pick-' + esc(i) + '" aria-label="Program for ' + esc(x.name) + '">' + opt('', 'Leave it for now', t[x.id] || '') + list.map(p => opt(p.key, p.name, t[x.id] || '')).join('') + '</select></td></tr>').join('');
    UI.modal('<div class="modal-h"><div class="modal-t">Pick the program</div>' + close + '</div>' +
      '<div class="modal-b stack" style="gap:12px" data-hp-pick><p style="margin:0">The app couldn’t tell which program these are for, so it didn’t guess. Pick each one’s program, then file them.</p>' +
      '<table class="tbl"><thead><tr><th>' + (inv ? 'File' : 'Video') + '</th><th>Program</th></tr></thead><tbody>' + rows + '</tbody></table></div>' +
      '<div class="modal-f"><span class="grow"></span><button class="btn" data-act="closeModal">Cancel</button><span class="muted why" id="hp-pick-why"' + (n ? ' hidden' : '') + '>Pick a program for one first.</span>' +
      '<button class="btn primary" data-act="hypeDropFile" data-fid="hp-pick-go"' + (n && !busy ? '' : ' disabled aria-describedby="hp-pick-why"') + '>File ' + esc(n ? C.hypeWaitWords(picked) : plural(0, inv ? 'file' : 'video')) + '</button></div>', { wide: true, tag: 'hypedrop' });
  },
  /** Add programs…: the sports with a home game this year that aren't on the list, then one more by hand (School and a program such as Cheer). */
  addHtml() {
    const t = App.tmp.hpAdd || { tick: {}, school: '', other: '' }, M = App.M, ch = C.hypeProgramChoices(M), n = HYPEP.addRows(t).length;
    const schools = CT.schools();
    const rows = ch.length ? ch.map((x, i) => '<label class="check"><input type="checkbox" data-change="hypeAddTick" data-i="' + esc(i) + '" data-fid="hp-add-' + esc(i) + '"' + (t.tick[i] ? ' checked' : '') + '><span>' + esc(x.name) + ' <span class="muted">first home game ' + esc(C.fmtDate(x.first)) + '</span></span></label>').join('')
      : '<div class="muted">Every sport with a home game this year is on the list.</div>';
    const why = n ? '' : 'Tick a program or type one.';
    return '<div class="modal-h"><div class="modal-t">Add programs</div><button class="icon-btn" data-act="closeModal" aria-label="Close">' + icon('x') + '</button></div>' +
      '<div class="modal-b stack" data-hp-add style="gap:12px"><p style="margin:0">Each program gets its 15 steps, due 2 weeks to 8 days before its first home game. The coaches come from People › Contacts.</p>' +
      (ch.length > 1 ? '<div><button class="linkish" data-act="hypeAddAll" data-fid="hp-add-all">Tick all ' + esc(ch.length) + '</button></div>' : '') +
      '<div class="stack" style="gap:4px">' + rows + '</div>' +
      '<div><div style="font-weight:600">Another program</div><div class="muted ds-2">One with no games of its own. Cheer and Band are due before their school’s first home football game; for anything else, type its first home game in its window.</div>' +
      '<div class="row" style="gap:8px;flex-wrap:wrap;margin-top:4px"><select class="sel" data-change="hypeAddSchool" data-fid="hp-add-school" aria-label="School">' + schools.map(s => opt(s, s, t.school || schools[0])).join('') + '</select>' +
      '<input class="inp" style="flex:1 1 200px" maxlength="60" placeholder="Cheer, Band, Girls Soccer…" value="' + esc(t.other) + '" data-input="hypeAddOther" data-fid="hp-add-other" aria-label="Program"></div></div></div>' +
      '<div class="modal-f"><span class="grow"></span><button class="btn" data-act="closeModal">Cancel</button>' + '<span class="muted why" id="hp-add-why"' + (why ? '' : ' hidden') + '>Tick a program or type one.</span>' +
      '<button class="btn primary" data-act="hypeAddGo" data-fid="hp-add-go"' + (n ? '' : ' disabled aria-describedby="hp-add-why"') + '>Add ' + esc(plural(n, 'program')) + '</button></div>';
  },
  /** What Add programs… would add: [{ school, sport }] (a typed program's name that is an event type takes the type's own name). */
  addRows(t) {
    const M = App.M, ch = C.hypeProgramChoices(M), out = ch.filter((x, i) => t.tick[i]).map(x => ({ school: x.school, sport: x.sport }));
    const other = String(t.other || '').trim();
    if (other) {
      const school = t.school || CT.schools()[0], ty = Object.keys(M.types).find(k => C.norm(k) === C.norm(other)) || other;
      const have = (Store.rows(HYPEP.TABLE) || []).some(r => r['School Year'] === M.year && C.norm(r.School) === C.norm(school) && C.norm(r.Sport) === C.norm(ty));
      if (!have && !out.some(x => C.norm(x.school) === C.norm(school) && C.norm(x.sport) === C.norm(ty))) out.push({ school, sport: ty });
    }
    return out;
  },
  addDraw() { UI.modal(HYPEP.addHtml(), { wide: true, tag: 'hypeadd' }); },
  /** A tick (a step's box, or Mark "<step>" done): saves at once, toast with Undo. Nothing animates; the rows keep their places. */
  tick(key, id, on) {
    const cur = Store.get(HYPEP.TABLE, key); if (!cur) return;
    const steps = C.hypeProjSteps(cur.Steps), s = C.HYPE_PROJECT_STEPS.find(x => x[0] === id); if (!s) return;
    if (on === Object.prototype.hasOwnProperty.call(steps, id)) { UI.render(); return; }
    if (on) steps[id] = App.now().slice(0, 10); else delete steps[id];
    const name = C.hypeProgramName(cur.School, cur.Sport);
    Store.commit((on ? 'Tick ' : 'Untick ') + s[1] + ' (' + name + ')', tx => tx.patch(HYPEP.TABLE, key, { Steps: C.hypeProjStepsValue(steps) }));
    UI.render();
    UI.toast((on ? 'Ticked ' : 'Unticked ') + s[1] + ': ' + name + '.', '', 6000, { label: 'Undo', run: () => Store.undoStep() });
    const b = $('[data-fid="hp-step-' + cssv(id) + '"]'); if (b) b.focus({ preventScroll: true });
  }
};
// Q-066: the panel's fold remembers whether it is open while you tick
document.addEventListener('toggle', e => { const d = e.target; if (d && d.dataset && d.dataset.hpMore !== undefined) App.tmp.hpMore = d.open; }, true);
Views['e-hype'] = {
  render() {
    const ro = App.readOnly(), list = HYPEP.list(), open = HYPEP.openOne(list);
    if (App.tmp.hpOpen && !open) App.tmp.hpOpen = '';  // removed, or another year
    const plans = ro ? '' : HYPEP.mailBtn(null, 'plans', 'Email ' + C.hypePeople(App.M.settings).kody.first + ' the plans').replace('btn xs', 'btn');  // Q-028: E1, after the phone call at the rollover
    const main = ro ? '' : plans + '<button class="btn primary" data-act="hypeAddOpen" data-fid="hp-add" title="Every sport with a home game this year that isn’t on the list, and any other program">Add programs…</button>';
    const head = '<tr><th>Program</th><th>First home game</th><th>Next step</th><th>Status</th></tr>';
    const table = list.length ? '<div class="scroll-x" data-keep="hptable" style="position:relative"><table class="tbl hp-tbl" data-hp-table><thead>' + head + '</thead><tbody>' + list.map(HYPEP.row).join('') + '</tbody></table></div>'
      : '<div class="empty" data-hp-empty>No programs yet. ' + (ro ? '' : '<button class="btn sm" data-act="hypeAddOpen" data-fid="hp-add-empty">Add programs…</button>') + '</div>';
    return '<div class="ds hp-page"><div class="page-head"><h1 class="page-title">Hype videos</h1><span class="muted">' + esc(App.M.year) + '</span><span class="grow"></span><div class="row" style="gap:8px;flex-wrap:wrap">' + main + '</div></div>' + HYPEP.lead(list) + HYPEP.waveHtml() +
      '<div class="hp-split' + (open ? ' hp-open' : '') + '"><section class="panel hp-list" data-hp><div class="panel-b stack" style="gap:12px">' + table + '</div></section>' + (open ? HYPEP.panel(open) : '') + '</div></div>';
  }
};
Object.assign(Act, {
  hypeProjOpen(el) { HYPEP.open(el.dataset.key); },
  /** Q-049: a program's window → its button on the Media Router; the button's card → its program here. */
  hypeProjBoard(el) { const d = el.dataset; UI.closeModal(); UI.goTo(PBS.spec({ sport: d.sport, button: d.button })); },
  hypeProjFrom(el) { const k = el.dataset.key; UI.goTo({ tab: 'e-hype', to: '[data-hp="' + cssv(k) + '"]' }); HYPEP.open(k); },
  hypeProjClose() { HYPEP.close(); },
  hypeProjTick(el) { HYPEP.tick(el.dataset.key, el.dataset.step, el.checked); },
  /** Q-066: the Next box's Mark "<step>" done. */
  hypeProjMark(el) { HYPEP.tick(el.dataset.key, el.dataset.step, true); },
  hypeProjReuse(el) {
    const key = el.dataset.key, cur = Store.get(HYPEP.TABLE, key); if (!cur) return;
    const on = !!el.dataset.on, steps = C.hypeProjSteps(cur.Steps), name = C.hypeProgramName(cur.School, cur.Sport);
    if (on === Object.prototype.hasOwnProperty.call(steps, C.HYPE_REUSED)) { UI.render(); return; }
    if (on) steps[C.HYPE_REUSED] = App.now().slice(0, 10); else delete steps[C.HYPE_REUSED];
    Store.commit((on ? 'Keep last year’s video' : 'Make a new video') + ' (' + name + ')', tx => tx.patch(HYPEP.TABLE, key, { Steps: C.hypeProjStepsValue(steps) }));
    UI.render();
    UI.toast(on ? name + ' keeps last year’s video: no steps, no reminders.' : name + ' gets a new video this year.', '', 6000, { label: 'Undo', run: () => Store.undoStep() });
    const b = $('[data-fid="hp-reuse"]'); if (b) b.focus({ preventScroll: true });
  },
  hypeProjFirst(el) {
    const key = el.dataset.key, cur = Store.get(HYPEP.TABLE, key); if (!cur) return;
    const v = C.isDate(el.value) ? el.value : '';
    Store.commit('First home game (' + C.hypeProgramName(cur.School, cur.Sport) + ')', tx => tx.patch(HYPEP.TABLE, key, { 'First Game': v }));
    UI.render(); UI.toast(v ? 'First home game set to ' + C.fmtDate(v) + '.' : 'First home game from the schedule.', '', 6000, { label: 'Undo', run: () => { Store.undoStep(); } });
  },
  /** Q-028: the shoot date; a date ticks Shoot booked (one Undo for both). */
  hypeProjShoot(el) {
    const key = el.dataset.key, cur = Store.get(HYPEP.TABLE, key); if (!cur) return;
    const v = C.isDate(el.value) ? el.value : '', steps = C.hypeProjSteps(cur.Steps), name = C.hypeProgramName(cur.School, cur.Sport);
    if (String(cur['Shoot Date'] || '').slice(0, 10) === v) return;
    const tick = v && !steps.hasOwnProperty('booked'); if (tick) steps.booked = App.now().slice(0, 10);
    Store.commit('Shoot date (' + name + ')', tx => tx.patch(HYPEP.TABLE, key, Object.assign({ 'Shoot Date': v }, tick ? { Steps: C.hypeProjStepsValue(steps) } : {})));
    UI.render();
    UI.toast(v ? 'Shoot on ' + C.fmtDate(v) + (tick ? '; Shoot booked ticked' : '') + '.' : 'Shoot date cleared.', '', 6000, { label: 'Undo', run: () => { Store.undoStep(); } });
    const b = $('[data-fid="hp-shoot"]'); if (b) b.focus();
  },
  /** Q-028: the song; typing one ticks Song settled. */
  hypeProjSong(el) {
    const key = el.dataset.key, cur = Store.get(HYPEP.TABLE, key); if (!cur) return;
    const v = el.value.replace(/\s+/g, ' ').trim().slice(0, 120), steps = C.hypeProjSteps(cur.Steps), name = C.hypeProgramName(cur.School, cur.Sport);
    if (String(cur.Song || '') === v) return;
    const tick = v && !steps.hasOwnProperty('song'); if (tick) steps.song = App.now().slice(0, 10);
    Store.commit('Song (' + name + ')', tx => tx.patch(HYPEP.TABLE, key, Object.assign({ Song: v }, tick ? { Steps: C.hypeProjStepsValue(steps) } : {})));
    UI.render();
    UI.toast(v ? 'Song: ' + v + (tick ? '; Song settled ticked' : '') + '.' : 'Song cleared.', '', 6000, { label: 'Undo', run: () => { Store.undoStep(); } });
    const b = $('[data-fid="hp-song"]'); if (b) b.focus();
  },
  hypeKickOpen() { HYPEP.kickoff(); },
  /** Q-028: I sent it on the kickoff: ticks Coach contacted on each program in the wave (one Undo). */
  hypeKickSent() {
    const w = C.hypeWave(App.M, App.now().slice(0, 10)); if (!w) { UI.closeModal(); return; }
    const today = App.now().slice(0, 10);
    Store.commit('Kickoff sent: ' + plural(w.projects.length, 'program'), tx => w.projects.forEach(p => { const cur = Store.get(HYPEP.TABLE, p.key); if (!cur) return; const s = C.hypeProjSteps(cur.Steps); s.contacted = today; tx.patch(HYPEP.TABLE, p.key, { Steps: C.hypeProjStepsValue(s) }); }));
    UI.closeModal(); UI.render();
    UI.toast('Coach contacted ticked on ' + plural(w.projects.length, 'program') + '. The To-do reminds you of a form not back in 5 school days.', '', 8000, { label: 'Undo', run: () => Store.undoStep() });
  },
  /** Q-028: Make the coach form / Sync answers now (the server reads the Sheet, so edits are saved first). */
  async hypeFormGo(el) {
    if (App.tmp.hpFormBusy) return;
    const make = el.dataset.v === 'make', inKick = UI.modalIs('hypekick');
    App.tmp.hpFormBusy = true; UI.render();
    try {
      if (Store.pending.size) await App.save(false, true);
      const res = await Api.hypeForm({ action: make ? 'make' : 'sync' });
      if (res && res.db) { const dropped = Store.rebase(res.db, res.revision); App.rebuild(); if (dropped.length) UI.conflictDialog([], dropped); }
      UI.toast((res && res.message) || 'Done.', '', 9000);
    } catch (e) { UI.toast('Couldn’t ' + (make ? 'make the coach form' : 'sync the answers') + ': ' + (e.message || String(e)), 'err', 12000); }
    finally { App.tmp.hpFormBusy = false; UI.render(); if (inKick && UI.modalIs('hypekick')) HYPEP.kickoff(); }
  },
  hypeFormCopy() { const u = String(App.M.settings[C.hypeFormKey('url', App.M.year)] || ''); if (u) UI.copy(u, null, 'Form link'); },
  /** Q-029: Make Tang Drop Off / Look now / File (the server reads the Sheet, so edits are saved first). */
  async hypeDropGo(el, ev, picks) {
    if (App.tmp.hpDropBusy) return;
    const action = picks ? 'place' : el && ['make', 'sheet', 'share'].indexOf(el.dataset.v) >= 0 ? el.dataset.v : 'look', inPick = UI.modalIs('hypedrop');  // Q-030: sheet; his Dec 3 ask: share
    if (action === 'share') {  // anything that leaves the app asks first (DESIGN.md › Doing something)
      const who = C.hypePeople(App.M.settings), sheet = !!App.M.settings[C.hypeSheetKey(App.M.year)];
      if (!await UI.confirm('Share with ' + who.kody.first + '?', 'Tang Drop Off (he can add files), last season’s footage (view only)' + (sheet ? ' and the shared sheet' : '') +
        ' are shared with his account now, and whatever you put in Tang Drop Off from then on. Google may email him that it’s shared. Nothing else is sent.', 'Share with ' + who.kody.first)) return;
    }
    App.tmp.hpDropBusy = true; UI.render(); if (inPick) HYPEP.dropPick();
    try {
      if (Store.pending.size) await App.save(false, true);
      const res = await Api.hypeDrop({ action, picks: picks || {} });
      if (res && res.db) { const dropped = Store.rebase(res.db, res.revision); App.rebuild(); if (dropped.length) UI.conflictDialog([], dropped); }
      UI.toast((res && res.message) || 'Done.', '', 9000);
      if (picks) App.tmp.hpPick = {};
    } catch (e) { UI.toast('Couldn’t ' + ({ make: 'make Tang Drop Off', place: 'file them', sheet: 'make the shared sheet' }[action] || 'look in Tang Drop Off') + ': ' + (e.message || String(e)), 'err', 12000); }
    finally { App.tmp.hpDropBusy = false; UI.render(); if (inPick && UI.modalIs('hypedrop')) HYPEP.dropPick(); }
  },
  hypeDropOpen() { App.tmp.hpPick = {}; HYPEP.dropPick(); },
  hypeDropPick(el) { const t = App.tmp.hpPick || (App.tmp.hpPick = {}); if (el.value) t[el.dataset.id] = el.value; else delete t[el.dataset.id]; const fid = el.dataset.fid; HYPEP.dropPick(); const b = $('[data-fid="' + cssv(fid) + '"]'); if (b) b.focus(); },
  hypeDropFile() { const t = App.tmp.hpPick || {}; if (!Object.keys(t).length) return; Act.hypeDropGo(null, null, Object.assign({}, t)); },
  /** Q-028: a hype video setting (a name or an email). */
  hypeSet(el) {
    const k = el.dataset.k, v = el.value.replace(/\s+/g, ' ').trim();
    if (v && el.type === 'email' && !/^[^\s@,;]+@[^\s@,;]+\.[a-z]{2,}$/i.test(v)) { UI.toast('Type one email address, like name@example.com.', 'err'); return; }
    Act._setting(k, v, 'Hype videos: ' + k.replace(/^Hype /, ''));
  },
  hypeProjNotes(el) {
    const key = el.dataset.key, cur = Store.get(HYPEP.TABLE, key); if (!cur || String(cur['Notes for Kody'] || '') === el.value) return;
    Store.commit('Notes for Kody (' + C.hypeProgramName(cur.School, cur.Sport) + ')', tx => tx.patch(HYPEP.TABLE, key, { 'Notes for Kody': el.value }));
    UI.render();
  },
  hypeProjRemove(el) {
    const key = el.dataset.key, cur = Store.get(HYPEP.TABLE, key); if (!cur) return;
    const name = C.hypeProgramName(cur.School, cur.Sport);
    Store.commit('Remove ' + name + ' from Hype videos', tx => tx.del(HYPEP.TABLE, key));
    UI.closeModal(); UI.render(); UI.toast(name + ' removed from Hype videos. Undo brings it back.', '', 6000, { label: 'Undo', run: () => Store.undoStep() });
  },
  hypeAddOpen() { App.tmp.hpAdd = { tick: {}, school: '', other: '' }; HYPEP.addDraw(); },
  hypeAddTick(el) { const t = App.tmp.hpAdd; if (!t) return; t.tick[el.dataset.i] = !!el.checked; HYPEP.addDraw(); const b = $('[data-fid="hp-add-' + cssv(el.dataset.i) + '"]'); if (b) b.focus(); },
  hypeAddAll() { const t = App.tmp.hpAdd; if (!t) return; C.hypeProgramChoices(App.M).forEach((x, i) => { t.tick[i] = true; }); HYPEP.addDraw(); const b = $('[data-fid="hp-add-go"]'); if (b) b.focus(); },
  hypeAddSchool(el) { const t = App.tmp.hpAdd; if (!t) return; t.school = el.value; HYPEP.addDraw(); const b = $('[data-fid="hp-add-school"]'); if (b) b.focus(); },
  hypeAddOther(el) {
    const t = App.tmp.hpAdd; if (!t) return; t.other = el.value;
    const n = HYPEP.addRows(t).length, go = $('[data-fid="hp-add-go"]'), why = $('#hp-add-why');
    if (go) { go.disabled = !n; go.textContent = 'Add ' + plural(n, 'program'); }
    if (why) why.hidden = !!n;
  },
  hypeAddGo() {
    const t = App.tmp.hpAdd; if (!t) return;
    const M = App.M, add = HYPEP.addRows(t); if (!add.length) return;
    const used = [], now = App.now();
    Store.commit('Add ' + plural(add.length, 'hype video program'), tx => add.forEach(x => { const k = H.newKey(HYPEP.TABLE, used); used.push(k); tx.put(HYPEP.TABLE, C.hypeProjectRow({ key: k, year: M.year, school: x.school, sport: x.sport, now })); }));
    App.tmp.hpAdd = null; UI.closeModal(); UI.render();
    UI.toast(plural(add.length, 'program') + ' added to Hype videos.', '', 6000, { label: 'Undo', run: () => Store.undoStep() });
  }
});
['hypeProjTick', 'hypeProjMark', 'hypeProjReuse', 'hypeProjFirst', 'hypeProjNotes', 'hypeProjRemove', 'hypeAddOpen', 'hypeAddGo', 'hypeProjShoot', 'hypeProjSong', 'hypeKickSent', 'hypeFormGo', 'hypeSet', 'hypeDropGo', 'hypeDropFile'].forEach(a => EDIT_ACTS.add(a));
