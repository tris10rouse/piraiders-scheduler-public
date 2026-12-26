'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const C = require('../src/core');
const schema = require('../docs/engine/catalog-3.schema.json'), shared = require('../docs/engine/selection.schema.json');

const YEAR = '2026-2027', NOW = '2026-09-17T09:00', PC = '11111111-1111-4111-8111-111111111111', PC2 = '22222222-2222-4222-8222-222222222222';
const V = n => 'piraiders-event-catalog/' + n;
const file = (key, event, data, more) => ({ 'File Key':key, 'School Year':YEAR, 'Event Key':event, Kind:'Board', Name:key + '.png', Button:key, 'Drive ID':'fake-' + key, Data:data ? JSON.stringify(data) : '', ...more });
const outs = o => ({ 'piraiders.outputs':o });
const group = { 'piraiders.group':{ sport:'Volleyball', school:'', gender:'', from:'2026-09-01' } };
const game = (key, date) => ({ 'Event Key':key, 'School Year':YEAR, 'Event Date':date, 'Event Name':'Game ' + key, 'Event Type':'Volleyball',
  Venue:'Test Arena', 'Home School':'North', 'Away School':'Visitors ' + key, 'Event Start':'18:00' });
const model = files => C.buildModel({
  Settings: [{ Setting:'Active School Year', Value:YEAR }],
  'School Years': [{ 'School Year':YEAR, 'First Day':'2026-08-01', 'Last Day':'2027-06-01' }],
  'Event Types': [{ 'Event Type':'Volleyball', 'Has Opponent':true, 'Staffing Mode':'Crew' }], Venues: [{ Venue:'Test Arena' }],
  Boards: [['SB','Board'], ['DAK','Daktronics Playback'], ['NDI','NDI Playback Engine']].map(([k, kind]) => ({ 'Board Key':k, Name:k, Kind:kind, Venue:'Test Arena', Active:true, Serves:kind === 'Board' ? '' : 'SB' })),
  'Board Buttons': [{ 'Button Key':'Season', 'Board Key':'SB', Label:'Season', Name:'Season.png', 'Drive ID':'fake-Season', 'Event Types':'Volleyball', Active:true }],
  Events: [game('G1','2026-10-01'), game('G2','2026-10-08')], 'Event Files': files
}, { year:YEAR, now:NOW });
/** The rows a plan leaves, as the page's save writes them. */
function apply(M, plan, ev) {
  const rows = M.db['Event Files'].map(r => { const p = (plan.patch || []).find(x => x.key === r['File Key']); return p ? { ...r, Data:p.Data } : r; });
  (plan.add || []).forEach((a, i) => rows.push(C.byEventNewRow({ key:'new' + i, year:YEAR, event:ev, kind:'Board', name:a.from.Name, link:a.from.Link, driveId:a.from['Drive ID'], now:NOW, from:a.from, data:a.data })));
  return model(rows);
}
const item = (M, ev, label) => C.byEventGame(M, ev).items.find(x => x.label === label);
const localOf = ms => new Date(ms - 5 * 3600000).toISOString().slice(0, 19);
function publish(M, version, tombstones = []) {
  const plan = C.engineCatalogPlan(M, [{ id:PC, board:'NDI' }], { [PC]:[1,2,3].slice(0, version).map(V) });
  const sels = C.engineSelections(M, { localOf, plan }), entries = {}, tokens = {};
  const ctx = { feedId:'33333333-3333-4333-8333-333333333333', epoch:1, generationSequence:1, generatedAt:'2026-09-17T09:00:00-05:00', assets:{} };
  sels.events.forEach(e => e.selections.forEach(s => {
    const m = C.engineManifest(s, ctx); entries[s.selectionId] = C.engineCatalogEntry(m, C.engineSha256(C.engineJson(m))); tokens[s.selectionId] = C.engineSourceToken(s);
  }));
  const cat = C.engineCatalog(sels, { ...ctx, catalogSequence:1, sourceVersion:'2.0.0', entries, tombstones, now:NOW, plan });
  return { plan, sels, entries, tokens, cat, out: ev => Object.fromEntries((cat.events.find(e => e.eventKey === ev) || { selections:[] }).selections.map(s => [s.displayLabel, s.output])) };
}
/** The parts of JSON Schema the pinned catalog schema uses. An unknown keyword fails, so nothing in it goes unchecked. */
function problems(s, v, at = '$') {
  if (s.$ref) return problems(shared.$defs[/^(?:selection\.schema\.json)?#\/\$defs\/(\w+)$/.exec(s.$ref)[1]], v, at);  // the catalog has no $defs of its own
  const is = { object:x => !!x && typeof x === 'object' && !Array.isArray(x), array:Array.isArray, string:x => typeof x === 'string', integer:Number.isInteger, number:x => typeof x === 'number', boolean:x => typeof x === 'boolean', null:x => x === null };
  const no = [], bad = w => no.push(at + ' ' + w), text = typeof v === 'string', list = Array.isArray(v), obj = is.object(v);
  for (const [k, x] of Object.entries(s)) {
    if (/^(\$schema|\$id|\$defs|definitions|title|description|\$comment|x-.*|format)$/.test(k)) continue;
    else if (k === 'type') { if (![].concat(x).some(t => is[t](v))) bad('is not ' + x); }
    else if (k === 'const') { if (v !== x) bad('is not ' + x); }
    else if (k === 'enum') { if (!x.includes(v)) bad('is not one of ' + x); }
    else if (k === 'pattern') { if (text && !new RegExp(x).test(v)) bad('pattern'); }
    else if (k === 'minLength' || k === 'maxLength') { if (text && (k[1] === 'i' ? v.length < x : v.length > x)) bad(k); }
    else if (k === 'minimum' || k === 'maximum') { if (typeof v === 'number' && (k[1] === 'i' ? v < x : v > x)) bad(k); }
    else if (k === 'minItems' || k === 'maxItems') { if (list && (k[1] === 'i' ? v.length < x : v.length > x)) bad(k); }
    else if (k === 'uniqueItems') { if (list && new Set(v.map(y => JSON.stringify(y))).size !== v.length) bad(k); }
    else if (k === 'required') { if (obj) x.filter(y => !(y in v)).forEach(y => bad('lacks ' + y)); }
    else if (k === 'properties') { if (obj) Object.keys(x).filter(y => y in v).forEach(y => no.push(...problems(x[y], v[y], at + '.' + y))); }
    else if (k === 'additionalProperties') { if (obj && x === false) Object.keys(v).filter(y => !(y in (s.properties || {}))).forEach(y => bad('has ' + y)); }
    else if (k === 'items') { if (list && !Array.isArray(x)) v.forEach((y, i) => no.push(...problems(x, y, at + '[' + i + ']'))); else if (list) x.forEach((y, i) => i < v.length && no.push(...problems(y, v[i], at + '[' + i + ']'))); }
    else if (k === 'prefixItems') { if (list) x.forEach((y, i) => i < v.length && no.push(...problems(y, v[i], at + '[' + i + ']'))); }
    else if (k === 'anyOf' || k === 'oneOf') { if (!x.some(y => !problems(y, v, at).length)) bad(k); }
    else if (k === 'allOf') x.forEach(y => no.push(...problems(y, v, at)));
    else if (k === 'if') { const y = problems(x, v, at).length ? s.else : s.then; if (y) no.push(...problems(y, v, at)); }
    else if (k === 'contains') { if (list && !v.some(y => !problems(x, y, at).length)) bad(k); }
    else if (k === 'not') { if (!problems(x, v, at).length) bad(k); }
    else if (k !== 'then' && k !== 'else') throw new Error('schema keyword not checked: ' + k);
  }
  return no;
}

test('version 3 goes out when every paired Engine that reads version 2 reads it; an older one holds nothing back', () => {
  const M = model([]), v = (a, b) => C.engineCatalogPlan(M, [{ id:PC, board:'NDI' }, { id:PC2, board:'NDI' }], { [PC]:a.map(V), [PC2]:b.map(V) }).version;
  assert.deepEqual([v([1,2,3],[1,2,3]), v([1,2,3],[1,2]), v([1,2,3],[1]), v([1,2,3],[])], [3,2,3,3]);
  assert.deepEqual([v([1,2],[1]), v([1],[1]), v([],[])], [2,1,1]);
  assert.equal(C.engineCatalogPlan(M, [], {}).version, 1);
  const pc = (id, more) => ({ id, board:'NDI', paired:true, catalog2:true, ...more });  // the page decides the same way
  assert.equal(C.enginePagePlan(M, [pc(PC, { catalog3:true })]).version, 3);
  assert.equal(C.enginePagePlan(M, [pc(PC, { catalog3:true }), pc(PC2)]).version, 2);
  assert.equal(C.enginePagePlan(M, [pc(PC, { catalog3:true }), pc(PC2, { paired:false })]).version, 3);
});

test('version 3 carries each output under the pinned schema; versions 1 and 2 never do', () => {
  const M = model([file('Hype','G1',outs({ NDI:2 })), file('Plain','G1'), file('Anthem','',{ ...group, ...outs({ NDI:3 }) })]);
  const three = publish(M, 3);
  assert.deepEqual(problems(schema, three.cat), []);
  assert.deepEqual(three.out('G1'), { Anthem:3, Hype:2, Plain:1, Season:1 });
  assert.deepEqual(three.out('G2'), { Anthem:3, Season:1 });
  const keys = Object.keys(three.cat.events[0].selections[0]);
  assert.equal(keys[keys.indexOf('targetBoardKey') + 1], 'output');
  for (const n of [1, 2]) {
    const old = publish(M, n).cat;
    assert.equal(old.contractVersion, V(n));
    assert.ok(old.events[0].selections.length);
    assert.ok(!JSON.stringify(old).includes('"output"'));
  }
  const two = publish(M, 2);  // the changeover prepares nothing again
  assert.deepEqual(three.tokens, two.tokens);
  assert.deepEqual(three.entries, two.entries);
});

test('another output changes only the catalog, never what an Engine prepared', () => {
  const M = model([file('Hype','G1')]), a = publish(M, 3);
  const plan = C.byEventOutput(M, 'G1', item(M, 'G1', 'Hype').key, 'NDI', 2), b = publish(apply(M, plan, 'G1'), 3);
  assert.deepEqual([a.out('G1').Hype, b.out('G1').Hype], [1,2]);
  assert.deepEqual(b.tokens, a.tokens);
  assert.deepEqual(b.entries, a.entries);
});

test('a removed piece is listed on Output 1', () => {
  const a = publish(model([file('Hype','G1',outs({ NDI:2 }))]), 3), id = Object.keys(a.entries).find(k => a.entries[k].displayLabel === 'Hype');
  const b = publish(model([]), 3, [{ eventKey:'G1', event:null, entry:a.entries[id], removedAt:NOW }]);
  assert.equal(b.out('G1').Hype, 1);
  assert.deepEqual(problems(schema, b.cat), []);
});

test('a slideshow is on one output: the lowest kept, whatever a picture added later says', () => {
  const pic = (key, data) => file(key, 'G1', data, { Button:'Show' });
  const on = (...L) => item(model(L), 'G1', 'Show').outputs.NDI;
  assert.equal(on(pic('A',outs({ NDI:3 })), pic('B',outs({ NDI:2 }))), 2);
  assert.equal(on(pic('A',outs({ NDI:3 })), pic('B')), 3);
  assert.equal(on(pic('A',outs({ NDI:4 })), pic('B',outs({ NDI:'2' })), pic('C',outs([2]))), 1);  // not an output: ignored
  const M = model([pic('A',{ note:'x', ...outs({ NDI:3 }) }), pic('B')]);
  const two = apply(M, C.byEventOutput(M, 'G1', item(M, 'G1', 'Show').key, 'NDI', 2), 'G1');
  assert.deepEqual(two.db['Event Files'].map(r => JSON.parse(r.Data)['piraiders.outputs']), [{ NDI:2 }, { NDI:2 }]);
  const one = apply(two, C.byEventOutput(two, 'G1', item(two, 'G1', 'Show').key, 'NDI', 1), 'G1');
  assert.deepEqual(one.db['Event Files'].map(r => r.Data), ['{"note":"x"}', '']);  // Output 1 keeps nothing, and other data stays
});

test('only an NDI Playback Engine has outputs, 1 to 3', () => {
  const M = model([file('Hype','G1')]), x = item(M, 'G1', 'Hype');
  assert.deepEqual([x.on, x.outputs], [['DAK','NDI'], { NDI:1 }]);
  assert.equal(C.byEventOutput(M, 'G1', x.key, 'DAK', 2).ok, false);
  for (const n of [0, 4, 1.5, 'x']) assert.equal(C.byEventOutput(M, 'G1', x.key, 'NDI', n).ok, false);
});

test('a group’s output reaches every game; one game can differ without changing the others', () => {
  const M = model([file('Anthem','',group)]), rule = C.byEventRules(M)[0];
  assert.deepEqual(rule.outputs, { NDI:1 });
  const M2 = apply(M, C.byEventRuleOutput(M, rule.id, 'NDI', 2), '');
  assert.deepEqual([C.byEventRules(M2)[0].outputs.NDI, publish(M2, 3).out('G1').Anthem, publish(M2, 3).out('G2').Anthem], [2,2,2]);
  const plan = C.byEventOutput(M2, 'G1', item(M2, 'G1', 'Anthem').key, 'NDI', 3), three = publish(apply(M2, plan, 'G1'), 3);
  assert.equal(plan.own, true);
  assert.deepEqual([three.out('G1').Anthem, three.out('G2').Anthem], [3,2]);
  // taking it off another system makes the game's own copy too: its output comes along
  const off = apply(M2, C.byEventOff(M2, 'G1', item(M2, 'G1', 'Anthem').key, 'DAK'), 'G1');
  assert.deepEqual(item(off, 'G1', 'Anthem').outputs, { NDI:2 });
});

test('media copied to another game starts on Output 1', () => {
  const M = model([file('Hype','G1',outs({ NDI:2 }))]), media = C.byEventMedia(M).find(x => x.label === 'Hype');
  assert.equal(item(apply(M, C.byEventDrop(M, 'G2', media, ''), 'G2'), 'G2', 'Hype').outputs.NDI, 1);
});
