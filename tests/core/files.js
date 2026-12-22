const S = require('./_shared.js');
const { T, assert, C, live, clone } = S;

const world = (o) => {
  o = o || {};
  const db = clone(live), M0 = C.buildModel(db, { now: '2026-10-09T10:00' });
  const ev0 = M0.events.find(e => /football/i.test(String(e.type || '')) && !e.cancelled && e.date >= '2026-10-09') || M0.events.find(e => !e.cancelled && e.date >= '2026-10-09');
  const k = ev0.key, rows = [{ section: 'Pregame', clock: '38:00', seg: 'National Anthem', display: 'Live' }, { section: 'Pregame', clock: '20:00', seg: 'Hype video', display: 'Video', media: 'Hype video' }];
  db['Event Files'] = (db['Event Files'] || []).filter(r => String(r['Event Key']) !== k).concat([
    { 'File Key': 'T-RD', 'Event Key': k, Kind: 'Rundown', Name: 'Rundown v1', Version: 1, Data: JSON.stringify({ rows, info: 'test', problems: [] }) },
    { 'File Key': 'T-READ', 'Event Key': k, Kind: 'Media', Name: 'Spirit read', 'Plays As': 'Read', When: 'Halftime' }
  ].concat(o.hype ? [{ 'File Key': 'T-HYPE', 'Event Key': k, Kind: 'Media', Name: 'Hype video', 'Plays As': 'Video', When: 'Pregame' }] : [])
   .concat(o.script ? [{ 'File Key': 'T-SCR', 'Event Key': k, Kind: 'Script', Name: 'Script' }] : []));
  const M = C.buildModel(db, { now: '2026-10-09T10:00' });
  return { db, M, ev: M.eventByKey[k], rows: rows.map(C.rosEditRow) };
};

T('R-147 part 2: Still needs comes from the app’s own checks: a played file with no file, a read with no words, the final PDF; each with its fix (2896)', () => {
  const { M, ev } = world();
  const n = C.assistNeeds(M, ev, { now: '2026-10-09T10:00' }), ids = n.map(x => x.id);
  const hype = n.find(x => /^media:m1-/.test(x.id)); assert.ok(hype, 'the hype video the run of show plays'); assert.equal(hype.text, 'Hype video: no file yet'); assert.equal(hype.fix, 'import_media');
  const read = n.find(x => /^media:m2-/.test(x.id)); assert.ok(read); assert.equal(read.text, 'Ad copy for Spirit read'); assert.equal(read.fix, 'ad_copy'); assert.equal(read.key, 'T-READ');
  assert.ok(ids.indexOf('pdf') >= 0, 'no PDF made yet'); assert.ok(ids.indexOf('script') < 0, 'the rundown came from the script (not the template)');
  const M2 = world({ hype: true }).M, n2 = C.assistNeeds(M2, M2.eventByKey[ev.key], { now: '2026-10-09T10:00' });
  assert.ok(!n2.some(x => /^media:m1-/.test(x.id)), 'a file for the played name: the need is gone');
  ev.hidden.push(read.id); assert.ok(!C.assistNeeds(M, ev, { now: '2026-10-09T10:00' }).some(x => x.id === read.id), 'It’s fine hides it');
  assert.deepEqual(C.assistNeeds(M, ev, { now: '2026-10-11T10:00' }), [], 'nothing once the game is over');
  assert.deepEqual(C.assistNeeds(M, null, {}), []);
});

T('R-147 part 2: assistNeedsView ticks what cleared since it was shown; assistChanged says what the window changed, from Still needs only (2897)', () => {
  const before = [{ id: 'a', text: 'Hype video: no file yet' }, { id: 'pdf', text: 'The final PDF' }], after = [{ id: 'pdf', text: 'The final PDF' }, { id: 'b', text: 'Ad copy for X' }];
  const v = C.assistNeedsView({ a: 'Hype video: no file yet', pdf: 'The final PDF' }, after);
  assert.deepEqual(v.map(x => [x.id, x.done]), [['pdf', false], ['b', false], ['a', true]]);
  assert.equal(C.assistChanged(before, after), 'Done: Hype video: no file yet. New in Still needs: Ad copy for X.');
  assert.match(C.assistChanged(before, before), /without changing anything/);
  assert.equal(C.assistChanged([{ id: 'ros-checks', text: '3 run of show checks to look at' }], [{ id: 'ros-checks', text: '1 run of show check to look at' }]), 'Now: 1 run of show check to look at (was 3 run of show checks to look at).', 'bug-check: a count that went down is a change');
});

T('R-147 part 2: the Files tab’s cards: row changes keep their place for Edit rows; Open it, When a file plays, Check the script’s times and Make the PDF; anything else is one plain line', () => {
  const { rows } = world();
  const media = [{ key: 'T-READ', name: 'Spirit read', when: 'Halftime' }];
  const g = C.assistFileCards([
    { id: 'r1', name: 'change_row', input: { row: 2, changes: { clock: '18:00' } } },
    { id: 'r2', name: 'add_row', input: { after: 1, section: 'Pregame', segment: 'Senior walk' } },
    { id: 'o1', name: 'open_window', input: { window: 'ad_copy', file: 'spirit READ' } },
    { id: 'o2', name: 'open_window', input: { window: 'email_parents' } },
    { id: 'o3', name: 'open_window', input: { window: 'ad_copy', file: 'Nope' } },
    { id: 'w1', name: 'set_when', input: { file: 'Spirit read', when: 'End of Q1' } },
    { id: 'w2', name: 'set_when', input: { file: 'Spirit read', when: 'Halftime' } },
    { id: 's1', name: 'check_script_times', input: {} },
    { id: 'p1', name: 'make_pdf', input: {} },
    { id: 'x1', name: 'send_email', input: {} },
    { id: 'r3', name: 'remove_row', input: { row: 9 } }
  ], rows, { files: ['Spirit read'], media, scripts: false, rundown: true, version: 'v1' });
  assert.deepEqual(g.cards.map(k => k.id), ['r1', 'r2', 'o1', 'w1', 'p1']);
  const r1 = g.cards[0]; assert.ok(r1.inRows); assert.equal(r1.rowIdx, 1); assert.equal(r1.row, rows[1]);
  assert.equal(g.cards[1].afterIdx, 0); assert.equal(g.cards[1].rowIdx, -1);
  assert.deepEqual(g.cards[2].open, { window: 'ad_copy', key: 'T-READ' }); assert.equal(g.cards[2].label, 'Open it');
  assert.deepEqual(g.cards[3].setWhen, { key: 'T-READ', name: 'Spirit read', when: 'End of Q1', was: 'Halftime' });
  assert.match(g.cards[4].words, /\(v1\)/);
  assert.equal(g.lines.length, 6, 'one line for each that isn’t a card');
  assert.ok(g.lines.some(l => /already plays Halftime/.test(l)) && g.lines.some(l => /no script/.test(l)) && g.lines.some(l => /row that isn’t there/.test(l)));
  assert.equal(C.assistFileCards([{ id: 'q', name: 'set_when', input: { file: 'Spirit read', when: {} } }], rows, { media }).cards.length, 0, 'bug-check: a time that isn’t words');
  assert.equal(C.assistHistory([{ role: 'user', content: 'a' }, { role: 'assistant', content: [{ type: 'tool_use', id: 'x', name: 'toString', input: {} }] }, { role: 'user', content: 'b' }], 6, C.ASSIST_TOOLS).some(m => m.content.some(b => b.type === 'tool_use')), false, 'bug-check: toString is no tool');
  const e = C.assistCards([{ id: 'p', name: 'make_pdf', input: {} }], rows, {});
  assert.equal(e.cards.length, 0); assert.match(e.lines[0], /can’t do here/);
});

T('R-147 part 2: on the Files tab Claude gets Still needs and four more tools with their own rules; Edit rows’ history keeps only its own tools (2893, 2900)', () => {
  const { M, ev, rows } = world();
  const s = C.assistState(M, ev, rows, { now: '2026-10-09T10:00', where: 'files' }), txt = C.assistStateText(s);
  assert.ok(Array.isArray(s.needs) && s.needs.some(x => /^Hype video: no file yet/.test(x)));
  assert.match(txt, /STILL NEEDS:\n- Hype video: no file yet/);
  assert.ok(!('needs' in C.assistState(M, ev, rows, { now: '2026-10-09T10:00' })), 'Edit rows sends no Still needs');
  assert.deepEqual(C.ASSIST_FILE_TOOLS.map(t => t.name).slice(6), ['open_window', 'set_when', 'check_script_times', 'make_pdf', 'remember_video']);
  C.ASSIST_FILE_TOOLS.forEach(t => assert.equal(t.input_schema.additionalProperties, false, t.name));
  assert.match(C.ASSIST_RULES_FILES, /Files and run of show tab/); assert.match(C.ASSIST_RULES_FILES, /never say something is done because you suggested it/);
  assert.notEqual(C.ASSIST_RULES_FILES.indexOf('open_window, set_when, check_script_times, make_pdf'), -1);
  const msgs = [{ role: 'user', content: 'hi' }, { role: 'assistant', content: [{ type: 'tool_use', id: 't1', name: 'make_pdf', input: {} }] }, { role: 'user', content: [{ type: 'tool_result', tool_use_id: 't1', content: 'applied' }, { type: 'text', text: 'and?' }] }];
  assert.ok(!JSON.stringify(C.assistHistory(msgs, 20, C.ASSIST_TOOLS)).includes('make_pdf'), 'Edit rows: not its tool');
  assert.ok(JSON.stringify(C.assistHistory(msgs, 20, C.ASSIST_FILE_TOOLS)).includes('make_pdf'), 'the Files tab: its tool');
});

T('R-147 part 3: the mic’s words go after what is in the box, one space between, never past 1000 characters (2904)', () => {
  assert.equal(C.voiceJoin('', ' move the coin toss  to 6:55 '), 'move the coin toss to 6:55');
  assert.equal(C.voiceJoin('Please ', 'add the senior walk'), 'Please add the senior walk');
  assert.equal(C.voiceJoin('Keep this', '   '), 'Keep this', 'nothing heard: the box stays as it was');
  assert.equal(C.voiceJoin('x'.repeat(995), 'one two three').length, C.VOICE_BOX_MAX);
  assert.equal(C.VOICE_BOX_MAX, 1000);
});

T('R-147 part 3: a blocked microphone hides the mic; other errors say what to do; stopping it says nothing (2904)', () => {
  ['not-allowed', 'service-not-allowed'].forEach(code => { const x = C.voiceError(code); assert.equal(x.hide, true, code); assert.ok(/blocked/.test(x.text)); });
  assert.deepEqual(C.voiceError('aborted'), { hide: false, text: '' });
  ['no-speech', 'audio-capture', 'network', 'language-not-supported', ''].forEach(code => { const x = C.voiceError(code); assert.equal(x.hide, false, code); assert.ok(/type it/i.test(x.text), code); });
});
