/* 2.81.0 (R-111): Check-in summary › How often. */
/* 2.80.0 (R-107, 2047): the check-in summary's own switch (off until you switch it on); the calls table names every feature as this screen does. */
/* 2.74.0 (R-92 part 2, 1956, 1957): the check screen says a timeline was read by the app (no AI); Make rundown with AI… asks what the event is (football, a band contest's packet, an event script) and sends kind. */
/* 2.73.0 (R-92, 1955): on a home football game with a run of show, Make rundown with AI… is Adjust with Claude… (FILES.aiAdjust; the game's rows go as base). */
/**
 * 2.66.0 (R-91, decisions 1853–1859): a window while Claude works (AIWAIT), a chip in the corner, a soft sound when it's done.
 * 2.61.1: bug-check round fixes (see CHANGELOG).
 * PiRaiders Scheduler: the app calls Claude (2.60.0, R-55, decisions 1680–1723).
 * Home › Settings › AI (Claude): the key (••last 4 only), Test the key, the model and effort for each feature, this month's calls.
 * Files › Make rundown with AI…: pick the AV sheet and script, Claude writes the rundown, the usual check screen opens.
 * The rules are Core.aiOptions / aiFileKind / aiRundownCsv; the server (gas/Ai.gs) holds the key and makes the call.
 */
Object.assign(Views.setup, {
  ai() {
    const S = App.M.settings, O = C.aiOptions(S), st = App.tmp.ai, ro = App.readOnly(), dis = ro ? ' disabled' : '', busy = App.tmp.aiBusy;
    if (!st && !App.tmp.aiAsk && !SetFind.building) { App.tmp.aiAsk = true; setTimeout(() => Act.aiCheck(), 0); }
    const at = x => x ? C.fmtDate(String(x).slice(0, 10)) + ', ' + C.fmtTime(String(x).slice(11, 16)) : '';
    let key = '';
    if (!st) key = BUSY.line('Checking…');
    else if (st.error) key = '<div class="note warn">Couldn’t check: ' + esc(st.error) + '</div>';
    else key = '<div class="row" style="gap:8px;flex-wrap:wrap;align-items:center"><b>Key</b> ' + (st.hasKey ? '<span class="tag ok">Saved ' + esc(st.last4) + '</span>' : '<span class="tag outline">No key yet</span>') +
      (st.preview ? ' <span class="muted">(the preview never keeps a key)</span>' : '') + '</div>' +
      '<div class="row" style="gap:8px;flex-wrap:wrap">' +
      '<input class="inp" id="aiKeyIn" type="password" autocomplete="off" spellcheck="false" placeholder="' + (st.hasKey ? 'Paste a new key to replace it' : 'Paste your key: sk-ant-…') + '" data-fid="ai-key" aria-label="Claude API key" style="min-width:260px;flex:1"' + dis + '>' +
      '<button class="btn sm primary" data-act="aiKeySave" data-fid="ai-key-save"' + (ro || busy ? ' disabled' : '') + '>Save key</button>' +
      (st.hasKey ? '<button class="btn sm" data-act="aiTest" data-fid="ai-test"' + (busy === 'test' ? BUSY.attr(1) : ro || busy ? ' disabled' : '') + '>' + (busy === 'test' ? 'Testing…' : 'Test the key') + '</button>' +
        '<button class="linkish" data-act="aiKeyClear" data-fid="ai-key-clear"' + (ro || busy ? ' disabled' : '') + '>Remove key</button>' : '') + '</div>' +
      (st.message ? '<div class="note ' + (st.ok === false ? 'bad' : 'ok') + '">' + esc(st.message) + '</div>' : '');
    const sel = (f, kind, list, cur) => '<select class="sel sm" data-change="aiPick" data-feature="' + esc(f) + '" data-kind="' + esc(kind) + '" data-fid="ai-' + esc(kind) + '-' + esc(f) + '" aria-label="' + (kind === 'model' ? 'Model' : 'Effort') + '"' + dis + '>' +
      list.map(m => opt(m[0], m[1], cur)).join('') + '</select>';
    // 2.60.0 bug-check: one block per feature with its two picks under it (a table squeezed them to "Sonn" on a phone)
    const feats = C.AI_FEATURES.map(f => '<div class="ai-feat stack" style="gap:8px" data-ai-feature="' + esc(f[0]) + '"><div><b>' + esc(f[1]) + '</b><div class="muted" style="font-size:13px">' + esc(f[2]) + '</div></div>' +
      (f[0] === 'assist' ? '<label class="row" style="gap:8px;align-items:center;font-size:14px" data-find="Monthly cap for the assistant" data-find-hint="Ask Claude in Edit rows stops for the month at this many dollars"><span class="hint">Monthly cap for the assistant ($)</span><input class="inp sm" type="number" min="1" max="1000" step="1" style="width:90px" data-change="aiAssistCap" data-fid="ai-assist-cap" aria-label="Monthly cap for the assistant in dollars" value="' + esc(String(O.assistCap)) + '"' + dis + '></label><div class="muted" style="font-size:13px">Past it, Ask Claude says so and sends nothing until next month; your other Claude features keep working.</div>' +
        '<div class="muted" style="font-size:13px" data-ai-voice data-find="The mic in Ask Claude" data-find-hint="Talk instead of typing: where your voice goes">The mic beside Send uses Chrome’s own speech-to-text: your voice goes to Google to become words, the words land in the box, and they go to Claude only when you press Send, like typed words. The app keeps no recording. The mic is hidden when Chrome or the district blocks the microphone.</div>' : '') +
      (f[0] === 'logo' ? '<label class="row" style="gap:8px;align-items:center;font-size:14px" data-find="Logo finder budget for the school year" data-find-hint="What Find logos online and the overnight logo finder may spend from Aug 1 to Jul 31"><span class="hint">Logo finder budget for the school year ($)</span><input class="inp sm" type="number" min="1" max="1000" step="1" style="width:90px" data-change="aiLogoBudget" data-fid="ai-logo-budget" aria-label="Logo finder budget for the school year in dollars" value="' + esc(String(O.logoBudget)) + '"' + dis + '></label><div class="muted" style="font-size:13px" data-ai-logo-when>Runs only when new schools arrive (each season’s schedule) and once a year to refresh. Past the budget, the overnight run waits for next school year and Find logos online asks you first.</div>' : '') +  // R-147 (2902)
      (f[0] === 'boardLook' ? '<label class="check" style="font-size:14px" data-find="Check with Claude on display pictures" data-find-hint="Claude looks at a recurring button or a sponsor’s ad for small print and misspellings"><input type="checkbox" data-change="aiBoardLookOn" data-fid="ai-boardlook-on"' + (O.boardLook ? ' checked' : '') + dis + '> Show Check with Claude… on display pictures</label>' : '') +  // R-94 part 3 (3497)
      (f[0] === 'checkin' ? '<label class="check" style="font-size:14px"><input type="checkbox" data-change="aiCheckinOn" data-fid="ai-checkin-on"' + (O.checkin ? ' checked' : '') + dis + '> Make the summary</label><label class="row" style="gap:8px;align-items:center;font-size:14px"><span class="hint">How often</span><select class="sel sm" data-change="aiCheckinEvery" data-fid="ai-checkin-every" aria-label="How often"' + dis + '>' + C.CHECKIN_EVERY.map(x => opt(x[0], x[1], O.checkinEvery)).join('') + '</select></label><div class="muted" style="font-size:13px">Each summary sums up only the answers that are new or changed since the last one (students fill the check-in once and may change it month to month).</div><div class="muted" style="font-size:13px" data-ai-checkin-note>Students’ answers leave the app without names, phone numbers or emails, and Claude doesn’t keep them (Anthropic’s API doesn’t train on them). Leave this off unless your district is fine with that.</div>' : '') +
      '<div class="row" style="gap:8px;flex-wrap:wrap;align-items:center"><span class="hint">Model</span> ' + sel(f[0], 'model', C.AI_MODELS.map(m => [m[0], m[1]]), O.models[f[0]]) + ' <span class="hint">Effort</span> ' + sel(f[0], 'effort', C.AI_EFFORTS, O.effort[f[0]]) + '</div></div>').join('');
    const mo = st && st.month, recent = (st && st.recent) || [];
    const what = r => r.feature === 'rundown' ? 'Rundown' : r.feature === 'test' ? 'Test the key' : (C.AI_FEATURES.find(f => f[0] === r.feature) || [0, r.feature])[1];  // 2.80.0: every feature by its name on this screen
    const calls = recent.length ? '<div class="scroll-x"><table class="tbl ai-calls"><thead><tr><th>When</th><th>What</th><th>Model</th><th>Time</th><th>Cost</th><th>Result</th></tr></thead><tbody>' +
      recent.map(r => '<tr><td style="white-space:nowrap">' + esc(at(r.when)) + '</td><td>' + esc(what(r)) + '</td><td>' + esc(r.model || '—') + '</td><td>' + (r.seconds ? Math.round(r.seconds) + ' s' : '') + '</td><td>' + esc(r.feature === 'test' ? 'free' : C.aiMoney(r.cost)) + '</td><td>' +
        (r.result === 'ok' ? '<span class="tag ok">OK</span>' : '<span class="tag bad">Failed</span> <span class="muted">' + esc(r.note) + '</span>') + '</td></tr>').join('') + '</tbody></table></div>' : '<div class="muted">No calls yet.</div>';
    return this.panel('AI (Claude)', 'The app asks Claude to read files for you', '<div class="stack" style="gap:16px">' +
      '<p class="muted" style="margin:0">Your Claude API key is kept in the app’s private script settings: never in the Sheet, an email or this page (it shows the last 4 only). Each call costs a few cents from the credit in your Claude Console; set a monthly spend limit there (Settings › Limits).</p>' +
      key +
      '<label class="check"><input type="checkbox" data-change="aiOn" data-fid="ai-on"' + (O.on ? ' checked' : '') + dis + '> Use Claude in the app</label>' +
      // 2.66.0 (R-91): this computer only, so it works in a closed school year too
      '<div class="row" data-find="Sound when Claude is done" data-find-hint="A soft sound when Claude finishes. This computer only" style="gap:8px;flex-wrap:wrap;align-items:center">' +
        '<label class="check" style="margin:0"><input type="checkbox" data-change="aiSound" data-fid="ai-sound"' + (AIWAIT.soundOn() ? ' checked' : '') + '> Play a soft sound when Claude is done <span class="hint">This computer only' + (!App.ui.aiSound && AIWAIT.phone() ? ': off on a phone until you tick it' : '') + '</span></label>' +
        '<button class="btn xs ghost" data-act="aiSoundTry" data-fid="ai-sound-try">Play it</button></div>' +
      '<div class="ai-feats stack" style="gap:12px"><h3 style="margin:0;font-size:16px">What Claude does</h3>' + feats + '</div>' +
      '<div class="note" style="font-size:13px">Sonnet reads more carefully (a rundown is about 5¢); Haiku costs about a twentieth as much and misses more. Effort High reads the files most carefully and takes about a minute; Medium is faster.</div>' +
      '<div data-find="Claude this month"><h3 style="margin:0 0 8px;font-size:16px">This month</h3>' + (mo ? '<div>' + plural(mo.calls, 'call') + ' · ' + esc(C.aiMoney(mo.cost)) + (mo.failed ? ' · ' + mo.failed + ' failed' : '') + '</div>' : '<div class="muted">—</div>') + '</div>' +
      '<div><h3 style="margin:0 0 8px;font-size:16px">Last 20 calls</h3>' + calls + '<div class="muted" style="font-size:13px;margin-top:8px">Every call is a row in the Sheet’s AI Log tab: when, what for, the model, the tokens and the cost. Never the files or what Claude wrote.</div></div></div>');
  }
});

Object.assign(FILES, {
  /** The Make rundown with AI… button beside Rundown file… (a crew event, not read-only). */
  aiButton(ev) {
    if (ev.independent || App.readOnly() || !C.aiOptions(App.M.settings).on) return '';
    if (App.tmp.aiRdBusy) return '<button class="btn sm ghost" data-fid="ef-ai-rundown" disabled title="Claude is reading the files for ' + esc(App.tmp.aiRdBusy) + '">' + icon('doc', 'ico-sm') + 'Claude is reading…</button>';  // 2.60.0 bug-check: one call at a time
    if (FILES.aiAdjust(ev)) return '<button class="btn sm ghost" data-act="aiRdPick" data-event="' + esc(ev.key) + '" data-fid="ef-ai-rundown" title="Claude reads the script against this game’s run of show and writes each change as a check. You check it before it’s added.">' + icon('doc', 'ico-sm') + 'Adjust with Claude…</button>';  // 2.73.0 (R-92, 1955)
    return '<button class="btn sm ghost" data-act="aiRdPick" data-event="' + esc(ev.key) + '" data-fid="ef-ai-rundown" title="Claude reads the files on this event (the script, a packet or a timeline) and writes the rundown. You check it before it’s added.">' + icon('doc', 'ico-sm') + 'Make rundown with AI…</button>';
  },
  /** 2.73.0 (R-92, 1955): a football game with a run of show (its own, or its school's usual one) is adjusted to the script instead of made from an AV sheet. */
  aiAdjust(ev) {
    const R = C.usualRosSchool(App.M, ev) ? C.gameRundown(App.M, ev) : null; if (!R) return null;
    return { rows: C.rosTimedRows(App.M, ev), info: String((R.rd && R.rd.info) || (R.usual ? R.school + '’s run of show template' : 'Run of show v' + R.version)), label: R.usual ? R.school + '’s run of show template' : 'run of show v' + R.version };
  },
  /** The check screen for a rundown's text (Rundown file… and Make rundown with AI…). ai = what the server said about the call. */
  rdCheck(ev, text, name, ai) {
    const rd = C.rundownParse(text);
    if (!rd.rows.length) { UI.toast(rd.problems[0] || 'That file has no segments.', 'err', 9000); return; }
    App.tmp.efRd = { event: ev.key, text, rd, name };
    const media = C.mediaFiles(App.M, ev), plays = rd.rows.filter(C.rosRolls), missing = [];
    plays.forEach(r => { const n = r.media || r.seg; if (!media.some(m => C.mediaNameMatch(n, m.name) || (m.sponsor && C.mediaNameMatch(n, m.sponsor))) && missing.indexOf(n) < 0) missing.push(n); });
    const checks = rd.rows.filter(r => r.check).length, v = C.rundownNextVersion(App.M, ev);
    const made = ai && ai.sheet ? '<div class="note ok" data-rd-sheet>Read from ' + esc(ai.tab || 'the timeline') + ' by the app (no AI)' + (ai.scrubbed ? ', ' + plural(ai.scrubbed, 'student name') + ' taken out' : '') + '.</div>' +  // 2.74.0 (R-92 part 2, 1956)
      ((ai.notes || []).length ? '<div class="note">' + ai.notes.map(esc).join(' ') + '</div>' : '') : ai ? '<div class="note ok" data-rd-ai>Made by Claude (' + esc(ai.model) + ', ' + esc(ai.effort) + ' effort) in ' + Math.round(ai.seconds || 0) + ' s · ' + esc(C.aiMoney(ai.cost)) + '.' +
      (ai.added ? ' The app added ' + plural(ai.added, 'check') + ' where the script’s time differs from ' + (ai.adjust ? 'the run of show’s' : 'the sheet’s') + '.' : '') + (ai.scrubbed ? ' ' + plural(ai.scrubbed, 'student name') + ' taken out.' : '') + '</div>' +
      ((ai.notes || []).length ? '<div class="note">' + ai.notes.map(esc).join(' ') + '</div>' : '') : '';
    UI.modal('<div class="modal-h"><div class="modal-t">Rundown for ' + esc(ev.name) + '</div><button class="icon-btn" data-act="closeModal" aria-label="Close">' + icon('x') + '</button></div>' +
      '<div class="modal-b stack" data-rd-check>' + made +
      '<div><b>' + plural(rd.rows.length, 'segment') + '</b>, ' + plural(plays.length, 'thing') + ' to play' + (rd.info ? ' · from ' + esc(rd.info) : '') + '</div>' +
      (checks ? '<div>' + plural(checks, 'check') + (ai ? '' : ' from Claude') + ': the run of show stays a draft until you clear them.</div>' : '') +
      (rd.problems.length ? '<div class="note">' + rd.problems.map(esc).join(' ') + '</div>' : '') +
      (missing.length ? '<div class="note">No media file on the event yet for: ' + missing.map(esc).join(', ') + '. Attach or link each one as Kind Media (the app matches them by name).</div>' : '') +
      (v > 1 ? '<div class="note">This becomes <b>v' + v + '</b>. The older version stays on the event.</div>' : '') + '</div>' +
      '<div class="modal-f"><span class="grow"></span><button class="btn" data-act="closeModal">Cancel</button><button class="btn primary" data-act="efRundownAdd">Add rundown v' + v + '</button></div>');
  }
});

Object.assign(Act, {
  async aiCheck() {
    try { App.tmp.ai = await Api.aiState(); } catch (e) { App.tmp.ai = { error: e.message || String(e) }; }
    App.tmp.aiAsk = false;
    if (App.ui.tab === 'hm-settings' && App.ui.hmSet === 'ai') UI.render();
  },
  async _aiCall(kind, fn) {
    App.tmp.aiBusy = kind; UI.render();
    try { const r = await fn(); App.tmp.ai = Object.assign({}, r, { ok: true }); }
    catch (e) { App.tmp.ai = Object.assign({}, App.tmp.ai || {}, { ok: false, message: e.message || String(e) }); }
    App.tmp.aiBusy = ''; UI.render();
  },
  aiKeySave() {
    const i = $('#aiKeyIn'), k = i ? String(i.value || '').trim() : ''; if (i) i.value = '';
    if (!k) { UI.toast('Paste your key in the box first.', 'err'); return; }
    return Act._aiCall('key', () => Api.aiKey({ key: k }));
  },
  async aiKeyClear() {
    if (!(await UI.confirm('Remove the key?', 'The app stops calling Claude until you paste a key again. The key itself still works in the Claude Console until you delete it there.', 'Remove'))) return;
    return Act._aiCall('key', () => Api.aiKey({ clear: true }));
  },
  aiTest() { return Act._aiCall('test', () => Api.aiTest()); },
  aiBoardLookOn(el) { Act._settingDflt(C.AI_SET_KEY, C.aiSettingsValue(App.M.settings, { boardLook: el.checked }), false, el.checked ? 'Show Check with Claude on display pictures' : 'Hide Check with Claude on display pictures'); },  // R-94 part 3 (3497)
  aiCheckinOn(el) { Act._settingDflt(C.AI_SET_KEY, C.aiSettingsValue(App.M.settings, { checkin: el.checked }), false, el.checked ? 'Turn on the check-in summary' : 'Turn off the check-in summary'); },  // 2.80.0 (R-107, 2047)
  aiCheckinEvery(el) { Act._settingDflt(C.AI_SET_KEY, C.aiSettingsValue(App.M.settings, { checkinEvery: el.value }), false, 'Check-in summary: ' + ((C.CHECKIN_EVERY.find(x => x[0] === el.value) || ['', el.value])[1]).toLowerCase()); },  // 2.81.0 (R-111)
  aiOn(el) { Act._settingDflt(C.AI_SET_KEY, C.aiSettingsValue(App.M.settings, { on: el.checked }), false, el.checked ? 'Turn on Claude in the app' : 'Turn off Claude in the app'); },
  /** R-147 (2902): the assistant's monthly cap, in dollars (1 to 1000). */
  aiAssistCap(el) {
    const v = Math.round(+el.value * 100) / 100;
    if (!(v > 0 && v <= 1000)) { UI.toast('The cap is a number of dollars from 1 to 1000.', 'err'); el.value = String(C.aiOptions(App.M.settings).assistCap); return; }
    Act._settingDflt(C.AI_SET_KEY, C.aiSettingsValue(App.M.settings, { assistCap: v }), false, 'Monthly cap for the assistant: $' + v);
  },
  /** R-172 part 3 (3300): the logo finder's budget for the school year, in dollars (1 to 1000; $5 to start). */
  aiLogoBudget(el) {
    const v = Math.round(+el.value * 100) / 100;
    if (!(v > 0 && v <= 1000)) { UI.toast('The budget is a number of dollars from 1 to 1000.', 'err'); el.value = String(C.aiOptions(App.M.settings).logoBudget); return; }
    Act._settingDflt(C.AI_SET_KEY, C.aiSettingsValue(App.M.settings, { logoBudget: v }), false, 'Logo finder budget for the school year: $' + v);
  },
  aiPick(el) {
    const f = el.dataset.feature, kind = el.dataset.kind, ch = {}; ch[kind] = [f, el.value];
    const name = (C.AI_FEATURES.find(x => x[0] === f) || [f, f])[1];
    Act._settingDflt(C.AI_SET_KEY, C.aiSettingsValue(App.M.settings, ch), false, (kind === 'model' ? 'Change the model: ' : 'Change the effort: ') + name);
  },
  aiGoSettings() { UI.closeModal(); UI.goTo({ tab: 'hm-settings', ui: { hmSet: 'ai' }, to: '[data-fid="ai-key"]' }); },
  /** Make rundown with AI…: which of the event's files go to Claude. */
  aiRdPick(el) {
    const ev = App.M.eventByKey[el.dataset.event]; if (!ev) return;
    if (((App.tmp.aiRdReady || {})[ev.key] || {}).r) { Act.aiRdShow(ev.key); return; }  // 2.61.1: the one waiting for Show
    if (App.tmp.aiRdBusy) { UI.toast('Claude is still reading the files for ' + App.tmp.aiRdBusy + '.', 'err'); return; }
    if ([...Store.pending.keys()].some(k => k.indexOf('Event Files\u0001') === 0)) { UI.toast('Save first: Claude reads the files saved on the event.', 'err', 8000); return; }
    const fs = FILES.list(ev).map(f => Object.assign({}, f, { ai: C.aiFileKind(f) })), ok = fs.filter(f => f.ai.how), no = fs.filter(f => !f.ai.how && f.kind !== 'Media' && f.kind !== 'Rundown' && !f.made);
    const adj = FILES.aiAdjust(ev);  // 2.73.0 (R-92, 1955): Adjust with Claude…
    if (!ok.length) { UI.toast(adj ? 'Attach or link the game’s script on this event first (Attach… or Link…).' : 'Attach or link the event’s script (or packet) first (Attach… or Link…).', 'err', 9000); return; }
    const O = C.aiOptions(App.M.settings), v = C.rundownNextVersion(App.M, ev);
    const kind = adj ? 'football' : C.rosAiKind(ev);  // 2.74.0 (R-92 part 2, 1957): the rules for the kind of event, changeable here
    App.tmp.aiRd = { event: ev.key, adjust: !!adj };
    UI.modal('<div class="modal-h"><div class="modal-t">' + (adj ? 'Adjust with Claude: ' : 'Make rundown with AI: ') + esc(ev.name) + '</div><button class="icon-btn" data-act="closeModal" aria-label="Close">' + icon('x') + '</button></div>' +
      '<div class="modal-b stack" data-ai-pick>' + '<div class="muted" style="font-size:13px">' + (adj ? 'Claude reads the ticked script against this game’s ' + esc(adj.label) + ' (' + plural(adj.rows.length, 'row') + ') and writes rundown v' + v + ' with each change as a check. You see what it changed before it’s added.' : 'Claude reads the ticked files and writes rundown v' + v + '. You see what it found before it’s added.') + '</div>' +
      (adj ? '' : '<label class="row" style="gap:8px;align-items:center;flex-wrap:wrap"><span class="hint">What it is</span><select class="sel sm" data-ai-kind data-fid="ai-rd-kind" aria-label="What kind of event">' + C.ROS_AI_KINDS.map(k => opt(k[0], k[1], kind)).join('') + '</select></label>') +
      ok.map(f => '<label class="check"><input type="checkbox" data-ai-file="' + esc(f.key) + '"' + (!adj || f.kind === 'Script' || /script/i.test(f.name) ? ' checked' : '') + '> <span><b>' + esc(f.kind) + ':</b> ' + esc(f.name) + (f.ai.convert ? ' <span class="muted" data-ai-convert title="The app makes a Google copy to read it, then puts the copy in the trash. Your file isn’t changed.">(read through a Google copy)</span>' : '') + '</span></label>').join('') +
      (no.length ? '<div class="note" style="font-size:13px">Not sent: ' + no.map(f => esc(f.name) + ' (' + esc(f.ai.why) + ')').join('; ') + '.</div>' : '') +
      '<div class="note" style="font-size:13px">' + esc(C.aiModelLabel(O.models.rundown)) + ', ' + esc(O.effort.rundown) + ' effort (Settings › General › AI). Usually under 2 minutes and under 10¢. Students’ names never go in the rundown.</div></div>' +
      '<div class="modal-f"><span class="grow"></span><button class="btn" data-act="closeModal">Cancel</button><button class="btn primary" data-act="aiRdGo" data-fid="ai-rd-go">' + (adj ? 'Adjust' : 'Make rundown') + '</button></div>');
  },
  async aiRdGo() {
    const m = App.tmp.aiRd, ev = m && App.M.eventByKey[m.event]; if (!ev) return;
    const files = $$('#overlay [data-ai-file]').filter(x => x.checked).map(x => x.dataset.aiFile), kSel = $('#overlay [data-ai-kind]'), aiKind = kSel ? kSel.value : 'football';
    if (!files.length) { UI.toast('Tick at least one file.', 'err'); return; }
    if (App.tmp.aiRdBusy) return;
    const names = files.map(k => { const f = FILES.list(ev).find(x => x.key === k); return f ? f.kind + ': ' + f.name : ''; }).filter(Boolean), O = C.aiOptions(App.M.settings);
    const adj = m.adjust ? FILES.aiAdjust(ev) : null;
    UI.closeModal(); App.tmp.aiRd = null; App.tmp.aiRdBusy = ev.name; UI.render();
    // 2.66.0 (R-91): a window with what was sent and the time so far, instead of a toast; Keep working closes it to a chip in the corner
    AIWAIT.start({ title: adj ? 'Claude is adjusting the run of show' : 'Claude is writing the rundown', what: ev.name, files: names, model: C.aiModelLabel(O.models.rundown), effort: O.effort.rundown });
    let r = null, err = '';
    try { r = await Api.aiRundown(Object.assign({ year: ev.row['School Year'] || App.M.year, event: ev.key, files, kind: aiKind }, adj ? { base: adj.rows, baseInfo: adj.info } : {})); } catch (e) { err = e.message || String(e); } finally { App.tmp.aiRdBusy = ''; UI.render(); }
    const waiting = AIWAIT.isOpen();  // the window is still up: what Claude found takes its place
    AIWAIT.end(err ? 'fail' : 'done');
    const cur = App.M.eventByKey[ev.key]; if (!cur) { if (waiting) UI.closeModal(); return; }
    // 2.61.1 (bug-check): you opened another window while Claude worked: that window stays, and the result waits for Show.
    // each event's result waits on its own (verification: a second one no longer replaces the first, and each Show opens its own event)
    if ($('#overlay') && !waiting) { const w = { r, err }; App.tmp.aiRdReady = Object.assign({}, App.tmp.aiRdReady, { [ev.key]: w }); AIWAIT.chip(); w.toast = UI.toast((err ? 'No rundown for ' : 'The rundown for ') + ev.name + (err ? ' this time.' : ' is ready.'), err ? 'err' : '', 600000, { label: 'Show', run: () => Act.aiRdShow(ev.key) }); return; }
    Act._aiRdDone(cur, r, err);
  },
  /** 2.61.1: the result that waited for Show (also shown by Make rundown with AI… on that event, so a paid call isn't lost). */
  aiRdShow(key) {
    const all = App.tmp.aiRdReady || {}, w = all[key]; if (!w) return;
    if (w.toast && w.toast.remove) w.toast.remove();  // 2.66.0 bug-check: shown from the chip or Make rundown: its toast goes too
    const rest = Object.assign({}, all); delete rest[key]; App.tmp.aiRdReady = Object.keys(rest).length ? rest : null;
    AIWAIT.chip();  // 2.66.0: the corner chip counts what still waits
    const cur = App.M.eventByKey[key]; if (!cur) { UI.toast('That rundown’s event isn’t in this school year’s list any more. Nothing was added.', 'err', 8000); return; }
    Act._aiRdDone(cur, w.r, w.err);
  },
  _aiRdDone(cur, r, err) {
    if (err) {
      UI.modal('<div class="modal-h"><div class="modal-t">No rundown this time</div><button class="icon-btn" data-act="closeModal" aria-label="Close">' + icon('x') + '</button></div>' +
        '<div class="modal-b stack" data-ai-err><div class="note bad">' + esc(err) + '</div><div class="muted" style="font-size:13px">Nothing was added. You can still hand the files to Claude in chat (“PiRaiders run of show”) and use Rundown file….</div></div>' +
        '<div class="modal-f"><span class="grow"></span>' + (/Settings › (General › )?AI/.test(err) ? '<button class="btn" data-act="aiGoSettings">Open Settings › General › AI</button>' : '') + '<button class="btn primary" data-act="closeModal">OK</button></div>');
      return;
    }
    App.tmp.ai = null;  // Settings › AI asks again: a new call
    FILES.rdCheck(cur, r.csv, r.name, r);
  }
});
['aiKeySave', 'aiKeyClear', 'aiTest', 'aiOn', 'aiBoardLookOn', 'aiCheckinOn', 'aiCheckinEvery', 'aiPick', 'aiAssistCap', 'aiLogoBudget', 'aiRdPick', 'aiRdGo'].forEach(a => EDIT_ACTS.add(a));

/* ---- 2.66.0 (R-91, decisions 1853–): a window while Claude works (what was sent, the time so far, Keep working),
 * a chip in the corner when you keep working (click it to see the window again; it says when a result waits for Show),
 * and a soft sound when it's done (Home › Settings › AI (Claude), this computer only). The rules are Core.aiClock / aiWaitLine / aiChime / aiSoundOn. */
const AIWAIT = {
  job: null,        // { title, what, files: [names], effort, model, t0 } while Claude works
  timer: 0,
  ctx: null,        // the AudioContext, made on the click that starts the work (a browser plays sound only after a click)
  played: [],       // the sounds played this visit ('done' / 'fail'): the browser checks read it
  phone() { try { return matchMedia('(max-width: 600px)').matches && matchMedia('(pointer: coarse)').matches; } catch (e) { return false; } },
  soundOn() { return C.aiSoundOn(App.ui.aiSound, this.phone()); },
  prime() {
    try {
      const A = window.AudioContext || window.webkitAudioContext; if (!A) return null;
      if (!this.ctx) this.ctx = new A();
      if (this.ctx.state === 'suspended' && this.ctx.resume) this.ctx.resume().catch(() => {});
      return this.ctx;
    } catch (e) { return null; }
  },
  /** Play the sound now (kind 'done' or 'fail'). Quiet, under a second and a half; nothing if the browser has no sound. */
  chime(kind) {
    this.played.push(kind);
    const ctx = this.prime(); if (!ctx) return false;
    try {
      const s = C.aiChime(kind), t0 = ctx.currentTime + 0.03, out = ctx.createGain();
      out.gain.value = s.volume; out.connect(ctx.destination);
      s.notes.forEach(n => {
        const o = ctx.createOscillator(), g = ctx.createGain(), a = t0 + n.at;
        o.type = 'sine'; o.frequency.value = n.hz;
        g.gain.setValueAtTime(0.0001, a); g.gain.exponentialRampToValueAtTime(1, a + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, a + n.len);
        o.connect(g); g.connect(out); o.start(a); o.stop(a + n.len + 0.05);
      });
      return true;
    } catch (e) { return false; }
  },
  secs() { return this.job ? (performance.now() - this.job.t0) / 1000 : 0; },
  /** Start: the window opens at once. Call it from the click that starts the work, so the sound may play later. */
  start(job) {
    if (this.soundOn()) this.prime();
    this.job = Object.assign({ files: [] }, job, { t0: performance.now() });
    clearInterval(this.timer); this.timer = setInterval(() => this.tick(), 1000);
    this.show();
  },
  /** The work is over (done or failed): the clock stops, the chip goes, the sound plays if it's on. */
  end(kind) {
    clearInterval(this.timer); this.timer = 0; this.job = null;
    if (this.soundOn()) this.chime(kind === 'fail' ? 'fail' : 'done');
    this.chip();
  },
  isOpen() { return UI.modalIs('aiwait'); },
  show() {
    const j = this.job; if (!j) return;
    UI.modal('<div class="modal-h"><div class="modal-t">' + esc(j.title) + '</div></div>' +
      '<div class="modal-b stack" data-aiwait>' +
      '<div><b>' + esc(j.what) + '</b>' + (j.model ? ' <span class="muted">· ' + esc(j.model) + (j.effort ? ', ' + esc(j.effort) + ' effort' : '') + '</span>' : '') + '</div>' +
      '<div class="aiw-bar" role="progressbar" aria-label="Claude is working"><span></span></div>' +
      '<div class="aiw-time" aria-live="polite"><b data-aiw-clock>' + esc(C.aiClock(this.secs())) + '</b> so far · <span data-aiw-line>' + esc(C.aiWaitLine(this.secs(), j.effort)) + '</span></div>' +
      (j.files.length ? '<div><div class="hint">Sent to Claude</div><ul class="aiw-files">' + j.files.map(f => '<li>' + icon('doc', 'ico-sm') + esc(f) + '</li>').join('') + '</ul></div>' : '') +
      '<div class="muted" style="font-size:13px">You can keep working. When it’s ready, what Claude found opens here' + (this.soundOn() ? ', with a soft sound' : '') + '.</div></div>' +
      '<div class="modal-f"><label class="check" style="margin:0"><input type="checkbox" data-change="aiSound" data-fid="aiw-sound"' + (this.soundOn() ? ' checked' : '') + '> Sound when done</label><span class="grow"></span>' +
      '<button class="btn primary" data-act="aiWaitHide" data-fid="aiw-hide">Keep working</button></div>', { tag: 'aiwait' });
    const k = $('#overlay [data-fid="aiw-hide"]'); if (k) k.focus();  // bug-check: Enter means Keep working, never the sound box (modal() focuses the first box)
    this.chip();
  },
  tick() {
    if (!this.job) return;
    const s = this.secs(), c = $('#overlay [data-aiw-clock]'), l = $('#overlay [data-aiw-line]');
    if (c) c.textContent = C.aiClock(s);
    if (l) { const t = C.aiWaitLine(s, this.job.effort); if (l.textContent !== t) l.textContent = t; }
    this.chip();
  },
  /** The chip in the corner: while Claude works and the window is closed (click: the window again), or when a result waits for Show. */
  chip() {
    let el = document.getElementById('aiChip');
    const ready = Object.keys(App.tmp.aiRdReady || {}), j = this.job;
    let html = '', kind = '';
    if (j && !this.isOpen()) { kind = 'busy'; html = '<span class="aiw-dot" aria-hidden="true"></span>Claude is working · <b>' + esc(C.aiClock(this.secs())) + '</b>'; }
    else if (!j && ready.length) {
      // bug-check: a failed call waits too ({ err }): say so, never "ready"
      const all = App.tmp.aiRdReady, ok = ready.filter(k => !all[k].err).length;
      kind = ok ? 'ready' : 'failed';
      html = icon(ok ? 'check' : 'warn', 'ico-sm') + (ready.length > 1 ? (ok ? ok + ' ready' : '') + (ok && ok < ready.length ? ', ' : '') + (ok < ready.length ? (ready.length - ok) + ' didn’t work' : '') : ok ? 'Rundown ready' : 'No rundown this time') + ' · <b>Show</b>';
    }
    if (!kind) { if (el) el.remove(); return; }
    if (!el) { el = document.createElement('button'); el.type = 'button'; el.id = 'aiChip'; el.className = 'ai-chip'; el.onclick = () => Act.aiChip(); document.body.appendChild(el); }
    el.dataset.kind = kind; el.setAttribute('aria-label', kind === 'busy' ? 'Claude is working: show the window' : kind === 'failed' ? 'Show why there is no rundown' : 'Show what Claude found');
    if (el.innerHTML !== html) el.innerHTML = html;
  }
};

Object.assign(Act, {
  aiWaitHide() { UI.closeModal(); AIWAIT.chip(); },
  aiChip() {
    if (AIWAIT.job) { if (!$('#overlay')) AIWAIT.show(); return; }
    const k = Object.keys(App.tmp.aiRdReady || {})[0]; if (k) { if ($('#overlay')) UI.closeModal(); Act.aiRdShow(k); }
    AIWAIT.chip();
  },
  /** Sound when Claude is done: this computer only (This computer's view settings). */
  aiSound(el) {
    App.ui.aiSound = el.checked ? 'on' : 'off'; App.persistUI();
    if (el.checked) { AIWAIT.prime(); if (el.dataset.fid !== 'aiw-sound') AIWAIT.chime('done'); }
    if (!$('#overlay [data-aiwait]')) UI.render();
  },
  aiSoundTry() { AIWAIT.chime('done'); }
});
