const E = require('./_engine.js');
const { C, T, assert, base, model } = E;
const FS = require('fs'), PATH = require('path'), SCH = require('../../tools/engine_schemas.js');

const ms = s => Date.parse(s);
const sel = (id, gen, o) => Object.assign({ selectionId: 'sel_' + id.repeat(32).slice(0, 32), displayLabel: 'Sponsors', targetBoardKey: 'BD0009', generationSequence: gen, manifestState: 'complete' }, o || {});
const game = (key, start, end, sels, o) => Object.assign({ eventKey: key, displayName: 'Made-up game ' + key, eventBoard: { boardKey: 'BD0009', displayName: 'Arena Engine' },
  timing: { broadcastWindow: { startsAt: start, endsAt: end } }, selections: sels }, o || {});
const catalog = events => ({ feedId: E.FEED, epoch: 1, catalogSequence: 7, systems: [{ systemKey: 'BD0009', displayName: 'Arena Engine', installationIds: [] }], events });
const A = sel('a', 3), B = sel('b', 5, { displayLabel: 'Hype', targetBoardKey: 'BD0010' });
const CAT = catalog([game('EV9001', '2026-10-09T19:00:00-05:00', '2026-10-09T22:00:00-05:00', [A, B])]);
const IN_GAME = ms('2026-10-10T00:30:00Z'), WARM = ms('2026-10-09T23:50:00Z'), BEFORE = ms('2026-10-09T23:40:00Z'), AFTER = ms('2026-10-10T03:00:00Z');
const since = at => ({ [A.selectionId]: { generationSequence: 3, at }, [B.selectionId]: { generationSequence: 5, at } });

T('Q-085: the Engine holds media from 15 minutes before the broadcast window to its end; only media published after that warm-up began waits', () => {
  const at = WARM - 60000 + 15 * 60000;
  assert.deepEqual(C.engineHeld(CAT, since(at), {}, BEFORE), [], 'before the warm-up: no row');
  assert.deepEqual(C.engineHeld(CAT, since(at), {}, WARM).map(h => h.name), ['Sponsors', 'Hype'], 'in the warm-up');
  const h = C.engineHeld(CAT, since(at), {}, IN_GAME);
  assert.deepEqual(h.map(x => [x.eventKey, x.generationSequence, x.board, x.until]), [['EV9001', 3, 'BD0009', '2026-10-09T22:00:00-05:00'], ['EV9001', 5, 'BD0010', '2026-10-09T22:00:00-05:00']]);
  assert.equal(h[0].boardName, 'Arena Engine');
  assert.deepEqual(C.engineHeld(CAT, since(AFTER), {}, AFTER), [], 'after the game: no row');
  assert.deepEqual(C.engineHeld(CAT, since(ms('2026-10-09T23:30:00Z')), {}, IN_GAME), [], 'published before the warm-up: the Engine already took it');
  assert.deepEqual(C.engineHeld(CAT, {}, {}, IN_GAME), [], 'a generation with no publish time (before this release)');
  const old = { [A.selectionId]: { generationSequence: 2, at: IN_GAME } };
  assert.deepEqual(C.engineHeld(CAT, old, {}, IN_GAME), [], 'the time of an older generation never counts for a newer one');
  const gone = catalog([game('EV9001', '2026-10-09T19:00:00-05:00', '2026-10-09T22:00:00-05:00', [sel('a', 4, { manifestState: 'removed' })])]);
  assert.deepEqual(C.engineHeld(gone, { [sel('a', 4).selectionId]: { generationSequence: 4, at: IN_GAME } }, {}, IN_GAME), [], 'a removal is never sped up: no row');
});

T('Q-085: a press (Send now or Wait until after) takes the row away for that generation only; Undo brings it back; a newer generation raises a new row', () => {
  const s = since(WARM), k = 'EV9001|' + A.selectionId;
  const send = { [k]: { at: '2026-10-09T19:30:00-05:00', generationSequence: 3, until: '2026-10-09T22:00:00-05:00', send: true } };
  assert.deepEqual(C.engineHeld(CAT, s, send, IN_GAME).map(h => h.name), ['Hype'], 'Send now');
  assert.deepEqual(C.engineHeld(CAT, s, { [k]: Object.assign({}, send[k], { send: false }) }, IN_GAME).map(h => h.name), ['Hype'], 'Wait until after');
  assert.deepEqual(C.engineHeld(CAT, s, {}, IN_GAME).map(h => h.name), ['Sponsors', 'Hype'], 'Undo');
  const newer = catalog([game('EV9001', '2026-10-09T19:00:00-05:00', '2026-10-09T22:00:00-05:00', [sel('a', 4), B])]);
  const s2 = Object.assign({}, s, { [A.selectionId]: { generationSequence: 4, at: IN_GAME } });
  assert.deepEqual(C.engineHeld(newer, s2, send, IN_GAME + 60000).map(h => [h.name, h.generationSequence]), [['Sponsors', 4], ['Hype', 5]]);
  assert.deepEqual(C.engineSendNowKeep(send, newer, IN_GAME), {}, 'the press is dropped with the newer generation');
  assert.deepEqual(Object.keys(C.engineSendNowKeep(send, CAT, IN_GAME)), [k]);
  assert.deepEqual(C.engineSendNowKeep(send, CAT, AFTER), {}, 'and at the game’s end');
});

T('Q-085: send-now.json carries a mark only for a Send now pressed in the game it is for, while that game is on; it fits the schema agreed with the Engine', () => {
  const k = 'EV9001|' + A.selectionId, p = { [k]: { at: '2026-10-09T19:30:00-05:00', generationSequence: 3, until: '2026-10-09T22:00:00-05:00', send: true } };
  const doc = C.engineSendNow(CAT, p, '2026-10-09T19:30:05-05:00', IN_GAME);
  assert.deepEqual(doc, { contractVersion: 'piraiders-send-now/1', feedId: E.FEED, epoch: 1, catalogSequence: 7, generatedAt: '2026-10-09T19:30:05-05:00',
    marks: [{ eventKey: 'EV9001', selectionId: A.selectionId, generationSequence: 3, sendNow: '2026-10-09T19:30:00-05:00', until: '2026-10-09T22:00:00-05:00' }] });
  assert.deepEqual(SCH.check('send-now', doc), []);
  assert.deepEqual(C.engineSendNow(CAT, { [k]: Object.assign({}, p[k], { send: false }) }, 'x', IN_GAME).marks, [], 'Wait until after is never a mark');
  assert.deepEqual(C.engineSendNow(CAT, p, 'x', AFTER).marks, [], 'the game is over');
  const two = catalog([game('EV9001', '2026-10-09T19:00:00-05:00', '2026-10-09T22:00:00-05:00', [A]), game('EV9002', '2026-10-16T19:00:00-05:00', '2026-10-16T22:00:00-05:00', [A])]);
  const nextWeek = ms('2026-10-17T00:30:00Z');
  assert.deepEqual(C.engineSendNow(two, p, 'x', nextWeek).marks, [], 'a mark from an earlier game is never carried to the next one');
  const pNext = { ['EV9002|' + A.selectionId]: Object.assign({}, p[k]) };
  assert.deepEqual(C.engineSendNow(two, pNext, 'x', nextWeek).marks, [], 'a press stamped in another game’s window never counts');
  assert.deepEqual(C.engineSendNow(catalog([game('EV9001', '2026-10-09T19:00:00-05:00', '2026-10-09T22:00:00-05:00', [sel('a', 4)])]), p, 'x', IN_GAME).marks, [], 'a newer generation is not covered');
});

T('Q-085: Today › Needs you: one row per held media and playback system (two Engine machines on one system give one row); a game on a Daktronics and an Engine system gives one row each', () => {
  const M = model(base(), '2026-10-09T19:30');
  M.boardByKey = Object.assign({}, M.boardByKey, { BD0009: { key: 'BD0009', name: 'Arena Engine' } });
  const h = C.engineHeld(CAT, since(WARM), {}, IN_GAME);
  const rows = C.engineHeldRows(M, h.concat(h), '2026-10-09T19:30');
  assert.deepEqual(rows.map(r => r.title), ['Waiting until after Made-up game EV9001: Sponsors', 'Waiting until after Made-up game EV9001: Hype']);
  assert.equal(rows[0].sub, 'Arena Engine gets it when the game ends (10:00 PM). Send now loads it during the game; the Engine never replaces what is on air.');
  assert.ok(!/button/i.test(rows.map(r => r.title + r.sub).join(' ')), 'media and playback system, never "button"');
  const dak = C.courierHeldRows(M, [{ held: [{ board: 'BD0001', fileKey: 'EF9701', version: 2, name: 'Sponsors.png', eventKey: 'EV9001', until: '2026-10-09T22:00:00-05:00' }] }], '2026-10-09T19:30');
  assert.equal(dak.length + C.engineHeldRows(M, h.slice(0, 1), '2026-10-09T19:30').length, 2, 'one row for the Daktronics, one for the Engine');
  assert.deepEqual(C.engineHeldRows(Object.assign({}, M, { readOnly: true }), h, '2026-10-09T19:30'), [], 'never in a closed year');
});


T('Q-085 review: engineHeldUntil is the end of the latest game a committed generation was published in (0 when none), so the server reads Drive only before then; a press prune with no catalog goes by time only', () => {
  const ev = game('EV9001', '2026-10-09T19:00:00-05:00', '2026-10-09T22:00:00-05:00', []), end = ms('2026-10-10T03:00:00Z');
  const ent = at => ({ a: { since: { generationSequence: 3, at }, catalogEvent: ev, state: 'complete' } });
  assert.equal(C.engineHeldUntil(ent(IN_GAME)), end);
  assert.equal(C.engineHeldUntil(ent(WARM)), end, 'in the warm-up');
  assert.equal(C.engineHeldUntil(ent(BEFORE)), 0, 'published before the warm-up');
  assert.equal(C.engineHeldUntil(ent(AFTER)), 0, 'published after the game');
  assert.equal(C.engineHeldUntil({ a: Object.assign(ent(IN_GAME).a, { state: 'removed' }) }), 0, 'a removal never waits');
  assert.equal(C.engineHeldUntil({ a: { catalogEvent: ev } }), 0, 'no publish time');
  assert.equal(C.engineHeldUntil({}), 0);
  const k = 'EV9001|' + A.selectionId, p = { [k]: { at: '2026-10-09T19:30:00-05:00', generationSequence: 9, until: '2026-10-09T22:00:00-05:00', send: false } };
  assert.deepEqual(Object.keys(C.engineSendNowKeep(p, null, IN_GAME)), [k], 'no catalog: kept while the game is on');
  assert.deepEqual(C.engineSendNowKeep(p, null, AFTER), {}, 'and dropped after it');
  assert.ok(C.ENGINE_SEND_NOW_PRESS_MAX > 0 && C.ENGINE_SEND_NOW_PRESS_MAX <= 40);
});
