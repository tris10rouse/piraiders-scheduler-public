const S = require('./_shared.js');
const { T, assert, C, demo, clone, NOW } = S;

const YEAR = '2026-2027';
const proj = (key, extra) => Object.assign(C.hypeProjectRow({ key, year: YEAR, school: 'High', sport: 'Volleyball', now: '2026-10-01T09:00' }), extra || {});
const panel = extra => { const db = clone(demo); db['Hype Videos'] = [proj('HV0001', extra)]; return C.hypePanel(C.hypeProjects(C.buildModel(db, { now: NOW }), '2026-10-09')[0]); };

T('Q-066: the side panel’s Next box is the first step not ticked, even with a later one ticked; the four parts count their ticks', () => {
  const a = panel({ Steps: 'contacted:2026-09-01|form:2026-09-03|song:2026-09-04' });
  assert.deepStrictEqual([a.next.n, a.next.id, a.next.label, a.next.who, a.next.yours], [3, 'booked', 'Shoot booked', 'Videographer', false], 'Shoot booked comes before Song settled');
  assert.deepStrictEqual(a.phases.map(p => [p.name, p.done, p.total, p.now]), [['Plan', 3, 4, true], ['Make', 0, 5, false], ['Show', 0, 2, false], ['Pay', 0, 4, false]]);
  assert.deepStrictEqual(a.groups.map(g => g.steps.length), [4, 5, 2, 4]);
  assert.deepStrictEqual(a.groups.reduce((o, g) => o.concat(g.steps.map(s => s.n)), []), Array.from({ length: 15 }, (_, i) => i + 1), 'every step once, in order');
  assert.deepStrictEqual(a.groups[0].steps.map(s => [s.id, s.on, s.date, s.next]), [['contacted', true, '2026-09-01', false], ['form', true, '2026-09-03', false], ['booked', false, '', true], ['song', true, '2026-09-04', false]]);
  const b = panel({ Steps: '' });
  assert.deepStrictEqual([b.next.n, b.next.label, b.next.yours, b.next.mail], [1, 'Coach contacted', true, ''], 'the kickoff is the wave’s email, not one program’s');
  const c = panel({ Steps: 'contacted|form|booked|song|filmed' });
  assert.deepStrictEqual([c.next.label, c.next.mail], ['Preview sent', 'preview'], 'a step with its email');
  const d = panel({ Steps: 'contacted|form|booked|song|filmed|preview|coachok|districtok|final|loaded' });
  assert.deepStrictEqual([d.next.label, d.next.mail, d.phases[2].now], ['Coaches told', 'loaded', true]);
  const e = panel({ Steps: C.HYPE_PROJECT_STEPS.map(s => s[0]).join('|') });
  assert.strictEqual(e.next, null, 'all 15 ticked: no next step');
  assert.ok(e.phases.every(p => p.done === p.total && !p.now));
});
