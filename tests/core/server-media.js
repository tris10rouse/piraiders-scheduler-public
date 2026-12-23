/* Claude, imported media and the Drop Off tidy, on the server: work paid for or already moved is never lost or left unsaid when a later step fails.
 * Claude's API is w.web here; nothing leaves the test. */
'use strict';
const { T, assert, C } = require('./_shared.js'), { world } = require('./_server.js');
const reply = (body, code = 200) => ({ getResponseCode:() => code, getContentText:() => typeof body === 'string' ? body : JSON.stringify(body) });
const YEAR = '2026-2027';

/* ---- Draft next year's training: up to eight paid calls in one press */
const training = step => {
  const w = world({ seed:d => {
    d.Settings.push({ Setting:'Training Draft: ' + YEAR, Value:'due', Notes:'' });
    d['Training Sessions'] = [{ 'Session Key':'TS0001', 'School Year':YEAR, Name:'Cameras', Order:1 }];
  } });
  w.props.PR_AI_KEY = 'sk-ant-made-up'; w.calls = 0;
  w.web = () => step(++w.calls, w); return w;
};
const uses = n => reply({ stop_reason:'tool_use', usage:{}, content:[{ type:'tool_use', id:'t' + n, name:'add_session', input:{ name:'Topic ' + n, after:'TS0001', reason:'Asked for' } }] });
T('next year’s training: a call that fails later keeps the changes already proposed, and says it stopped early', () => {
  const w = training(n => n < 3 ? uses(n) : reply({ error:{ message:'credit balance is too low' } }, 400)), out = w.gas.apiAiTrainYear({});
  assert.deepEqual([...out.cards].map(c => c.input.name), ['Topic 1', 'Topic 2']); assert.match(out.summary, /stopped early: .*out of credit/);
  assert.deepEqual(w.read('AI Log').map(r => r.Result), ['ok', 'ok', 'error']);
});
T('next year’s training: an answer cut off part-way keeps the earlier changes and none of its own', () => {
  const w = training(n => n < 2 ? uses(n) : reply(Object.assign(JSON.parse(uses(n).getContentText()), { stop_reason:'max_tokens' }))), out = w.gas.apiAiTrainYear({});
  assert.equal(out.cards.length, 1); assert.match(out.summary, /stopped early: .*ran out of room/);
});
T('next year’s training: with nothing proposed yet, a failure is still an error', () => {
  assert.throws(() => training(() => reply({}, 401)).gas.apiAiTrainYear({}), /rejected the key/);
  assert.throws(() => training(() => reply({ stop_reason:'max_tokens', content:[] })).gas.apiAiTrainYear({}), /ran out of room/);
});
T('next year’s training: slow answers stop it before Google would, with its changes', () => {
  const w = training((n, x) => { x.ms += 80000; return uses(n); }), out = w.gas.apiAiTrainYear({});
  assert.equal(w.calls, 3); assert.equal(out.cards.length, 3); assert.match(out.summary, /out of time/);
});

/* ---- a student's name in a file's name */
T('ad copy: a student’s name in the attachment’s file name never goes to Claude', () => {
  const w = world({ seed:d => { Object.assign(d.Students[0], { 'First Name':'Avery', 'Last Name':'Quillfeather' }); } }); let sent = '';
  w.props.PR_AI_KEY = 'sk-ant-made-up'; w.gas.Utilities.base64Decode = s => Buffer.from(s, 'base64'); w.gas.Utilities.newBlob = (b, mime, name) => ({ getDataAsString:() => String(b), name });
  w.web = (u, o) => { sent = o.payload; return reply({ stop_reason:'end_turn', usage:{}, content:[{ type:'text', text:'{"read":"Visit Taco Place.","text":"Visit Taco Place.","copy":"Visit Taco Place.","sponsor":"","note":""}' }] }); };
  try { w.gas.apiAiAdCopy({ data:Buffer.from('Visit Taco Place.').toString('base64'), mime:'text/plain', name:'From Avery Quillfeather.txt' }); } catch (e) { assert.match(e.message, /no read/i); }
  assert.match(sent, /THE ATTACHMENT \(From Student\.txt\)/); assert.doesNotMatch(sent, /Quillfeather/);
});

/* ---- the overnight logo finder */
T('logo finder: one school whose search keeps failing doesn’t hold up the others', () => {
  const w = world({ seed:d => { d.Schools = ['Aspen', 'Birch', 'Cedar'].map((n, i) => ({ 'School Key':'SC000' + (i + 1), School:n + ' High', Mascot:'Owls', Active:true })); } });
  w.now = '2026-10-09T02:00:00'; w.props.PR_AI_KEY = 'sk-ant-made-up';
  w.web = (u, o) => /anthropic/.test(u) ? reply({ stop_reason:'end_turn', usage:{}, content:[{ type:'text', text:/Aspen/.test(o.payload) ? 'Sorry, I looked everywhere.' : JSON.stringify({ found:false, why:'Nothing online' }) }] }) : reply('', 404);
  assert.equal(w.gas.logoFindAuto_(), 2);
  assert.deepEqual(w.read('Schools').map(s => !!s['Logo Check']), [false, true, true]);
});

/* ---- imported media */
const game = { 'Event Key':'EV9001', 'School Year':YEAR, 'Event Date':'2026-10-01', 'Event Name':'East vs Oak', 'Event Type':'Football', 'Event Start':'2026-10-01T19:00', 'Event End':'2026-10-01T22:00', 'Broadcast Needed':true };
const imported = (n, before) => {
  const w = world({ drive:true, seed:d => { d.Events.push(game); } }), home = w.folder('Stadium Playback');
  w.files = Array.from({ length:n }, (_, i) => w.file('ad ' + i + '.mp4', home, { mime:'video/mp4', text:'video ' + i }));
  w.place = f => w.gas.apiMediaImportPlace({ jobs:[{ id:f.id, event:'EV9001', mode:'shortcut' }] }).done[0].shortcutId;
  w.cuts = w.files.map(w.place); if (before) before(w);
  const d = w.gas.dbRead_(['Event Files']);
  w.files.forEach((f, i) => d['Event Files'].push({ 'File Key':'EF9' + String(i).padStart(3, '0'), 'School Year':YEAR, 'Event Key':'EV9001', Kind:'Media', Name:f.name, 'Drive ID':f.id, Link:f.getUrl(), Notes:C.IMPORT_NOTE + '2026-09-01 · ' + C.IMPORT_SHORTCUT + w.cuts[i] }));
  w.gas.dbWrite_(d, ['Event Files']); w.rows = () => w.read('Event Files').filter(r => /^EF9/.test(r['File Key'])); return w;
};
T('import: a shortcut in Drive’s trash isn’t used again; a new one is made, and a live one is', () => {
  const w = imported(1); assert.equal(w.place(w.files[0]), w.cuts[0]);
  w.items[w.cuts[0]].setTrashed(true); const again = w.place(w.files[0]);
  assert.notEqual(again, w.cuts[0]); assert.equal(w.items[again].isTrashed(), false);
});
T('import: after a game its shortcut becomes a copy, and goes only once the Sheet names the copy', () => {
  const w = imported(1), cut = w.items[w.cuts[0]]; w.busy = true;
  assert.throws(() => w.gas.mediaImportSwap_(), /Another save/); assert.equal(cut.isTrashed(), false); assert.equal(w.rows()[0]['Drive ID'], w.files[0].id);
  w.busy = false; w.now = '2026-10-10T10:00'; w.gas.mediaImportSwap_();
  const copy = w.items[w.rows()[0]['Drive ID']]; assert.notEqual(copy.id, w.files[0].id); assert.equal(copy.text, 'video 0'); assert.equal(cut.isTrashed(), true);
  assert.equal(Object.values(w.items).filter(x => x.name === 'ad 0.mp4' && !x.isTrashed()).length, 2);  // the original and one copy: the first try's copy was used
});
T('import: files in the trash don’t use up the day’s copies', () => {
  const w = imported(22, x => x.files.slice(0, 20).forEach(f => f.setTrashed(true))); w.gas.mediaImportSwap_();
  assert.deepEqual(w.rows().map((r, i) => r['Drive ID'] !== w.files[i].id).slice(18), [false, false, true, true]);
});
T('import: a workbook’s cells lose students’ names box by box, and the other boxes stay as they are', () => {
  const w = world(), db = { Students:[{ 'First Name':'Avery', 'Last Name':'Quillfeather' }], Sponsors:[{ Name:'Quillfeather Tacos' }] };
  const rows = [{ a:'Avery Quillfeather walks on', b:'', n:4 }, { a:'Quillfeather Tacos ad', b:'QUILLFEATHER solo', n:5 }];
  assert.deepEqual(JSON.parse(JSON.stringify(w.gas.miScrubRows_(rows, ['a', 'b'], db))), [{ a:'Student walks on', b:'', n:4 }, { a:'Quillfeather Tacos ad', b:'Student solo', n:5 }]);
});

/* ---- Tidy up the Drop Off: Undo */
const tidied = () => {
  const w = world(), from = w.folder('WHS Tennis'), dest = w.folder('East vs Oak'), clips = [0, 1, 2].map(i => w.file('clip' + i + '.mp4', dest));
  const d = w.gas.dbRead_(['Settings']);
  w.gas.dbSetting_(d, C.DROP_TIDY_KEY, JSON.stringify({ v:1, year:YEAR, at:'2026-10-08T10:00', state:'done', made:[], items:[{ n:1, key:'k', kind:'loose', id:from.id + ':2026-10-01', name:'WHS Tennis', label:'Oct 1 East vs Oak', from:from.id, dest:dest.id, state:'done', why:'', files:null, moved:clips.map(c => c.id) }] }));
  w.gas.dbWrite_(d, ['Settings']);
  w.undo = () => { for (let i = 0; i < 9; i++) { const r = w.gas.apiDropTidy({ act:'undo' }); if (r.done || r.error) return r; } throw new Error('never done'); };
  return Object.assign(w, { from, dest, clips });
};
T('Drop Off tidy: Undo puts every clip back and has nothing to add', () => {
  const w = tidied(), r = w.undo(); assert.deepEqual(w.clips.map(w.where), ['WHS Tennis', 'WHS Tennis', 'WHS Tennis']); assert.equal(r.tidy.items[0].why, '');
});
T('Drop Off tidy: Undo says which clips Drive wouldn’t move back', () => {
  const w = tidied(); w.clips[1].stuck = true; const r = w.undo();
  assert.deepEqual(w.clips.map(w.where), ['WHS Tennis', 'East vs Oak', 'WHS Tennis']); assert.equal(r.tidy.items[0].why, '1 clip Drive wouldn’t move back');
});
T('Drop Off tidy: Undo says so when the folder the clips came from is gone', () => {
  const w = tidied(); w.from.setTrashed(true); const r = w.undo();
  assert.deepEqual(w.clips.map(w.where), ['East vs Oak', 'East vs Oak', 'East vs Oak']); assert.match(r.tidy.items[0].why, /3 clips stayed: the folder they came from is gone/);
});
