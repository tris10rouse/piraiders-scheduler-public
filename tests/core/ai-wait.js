const S = require('./_shared.js');
const { C, T, assert, deq2 } = S;

T('2.66.0 (R-91): the sound is on by default, off by default on a phone, and This computer’s choice wins either way', () => {
  deq2([C.aiSoundOn(undefined, false), C.aiSoundOn(undefined, true), C.aiSoundOn('off', false), C.aiSoundOn('on', true), C.aiSoundOn('', false)], [true, false, false, true, true]);
});
T('2.66.0 (R-91): the window’s clock reads minutes and seconds, never negative', () => {
  deq2([0, 7.9, 59, 60, 102, 725, -3, 'x'].map(C.aiClock), ['0:00', '0:07', '0:59', '1:00', '1:42', '12:05', '0:00', '0:00']);
});
T('2.66.0 (R-91): the line under the clock says what’s usual for the effort, then plain words when it runs long', () => {
  assert.match(C.aiWaitLine(30, 'high'), /about a minute at High effort/);
  assert.match(C.aiWaitLine(30, 'medium'), /under a minute/);
  assert.match(C.aiWaitLine(150, 'high'), /a little longer than usual/);
  assert.match(C.aiWaitLine(300, 'medium'), /6 minutes[\s\S]*nothing is added/);
});
T('2.66.0 (R-91): the sound is two soft notes, rising when done and falling when it failed, under a second and a half', () => {
  const d = C.aiChime('done'), f = C.aiChime('fail'), end = s => Math.max.apply(null, s.notes.map(n => n.at + n.len));
  assert.ok(d.notes[1].hz > d.notes[0].hz, 'done rises'); assert.ok(f.notes[1].hz < f.notes[0].hz, 'fail falls');
  assert.ok(d.volume > 0 && d.volume <= 0.15 && f.volume <= 0.15, 'quiet');
  assert.ok(end(d) < 1.5 && end(f) < 1.5, 'short');
  deq2(C.aiChime('anything').notes, d.notes, 'anything else is the done sound');
});
T('2.66.0 (R-91): the sound switch is one of This computer’s view settings, so a settings file carries it', () => {
  assert.ok(C.LOCAL_KEYS.indexOf('aiSound') >= 0);
  deq2(C.settingsExport(S.clone(S.demo), { local: { aiSound: 'off', theme: 'dark', junk: 1 } }).local, { aiSound: 'off', theme: 'dark' });
});
