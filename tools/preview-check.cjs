'use strict';
const assert = require('node:assert/strict');
const { chromium } = require('playwright');
const { pathToFileURL } = require('node:url');
const path = require('node:path');
async function verify(browser, file) {
  const page = await browser.newPage();
  try {
    const errors = [];
    page.on('pageerror', e => errors.push(e.name));
    page.on('requestfailed', request => {
      if (request.url().startsWith('file:')) errors.push(path.basename(request.url()));
    });
    await page.route(/^https?:/, route => route.abort());
    await page.goto(pathToFileURL(path.resolve('dist', file)).href);
    await page.waitForFunction(() => window.DEMO_DB && typeof App !== 'undefined' && App.M);
    assert.deepEqual(await page.evaluate(() => [App.M.students.length, App.M.events.length, App.M.shifts.length,
      App.M.assignments.length, App.M.now.slice(0,10), !!window.DEMO_REAL_DB]), [24,6,6,21,'2026-09-17',false]);
    assert.match(await page.innerText('body'), /Preview with sample data/i);
    // Q-172: Library › Board is retired; an old link to it opens the Media Router on Sort by playback
    assert.deepEqual(await page.evaluate(() => { UI.goTo({ tab: 'board' }); return [App.ui.tab, App.ui.byevSort, !!Views.board, !!document.querySelector('.pbs-page')]; }), ['e-byevent','playback',false,true]);
    // Q-172: an unstaffed event is listed on every Events view and opens from there
    assert.deepEqual(await page.evaluate(() => {
      Store.commit('check', tx => { tx.put('Event Types', { 'Event Type':'Unstaffed check', 'Staffing Mode':'Unstaffed' });
        tx.put('Events', { 'Event Key':'UNCHECK', 'School Year':App.M.year, 'Event Name':'Drumline', 'Event Type':'Unstaffed check', 'Event Date':'2026-09-29' }); });
      const seen = ['grid','list','cal','att'].map(v => { UI.goTo({ tab:'events', ui:{ evView:v, evUnstaffed:false } }); document.querySelector('[data-act="evUnstaffed"]').click(); return !!document.querySelector('[data-pbs-un="UNCHECK"]'); });
      document.querySelector('[data-pbs-un="UNCHECK"] button').click();
      return [seen, App.ui.tab, App.ui.pbsGame, !!document.querySelector('[data-bd-detail="UNCHECK"]')];
    }), [[true,true,true,true],'e-byevent','UNCHECK',true]);
    // A Band video found in the Hype Videos folder goes to its school's home football games, and its program says so
    assert.deepEqual(await page.evaluate(() => {
      const year = App.M.year, plays = () => { UI.goTo({ tab:'e-hype' }); HYPEP.open('HVCHECK'); return document.querySelector('[data-hp-plays]').textContent; };
      Store.commit('check', tx => { tx.put('Boards', C.boardRow({ key:'SBCHECK', name:'Check board', kind:'Board', venue:'Check Stadium' }));
        tx.put('Event Types', { 'Event Type':'Football', 'Has Opponent':true, 'Staffing Mode':'Crew' });
        [['FB1','2026-09-25','East'], ['FB2','2026-10-02','High'], ['FB3','2026-10-09','East']].forEach(([k, d, h]) => tx.put('Events', { 'Event Key':k, 'School Year':year, 'Event Name':h + ' vs Visitors', 'Event Type':'Football',
          'Event Date':d, 'Event Start':'19:00', Venue:'Check Stadium', 'Home School':h, 'Away School':'Visitors' }));
        tx.put('Hype Videos', C.hypeProjectRow({ key:'HVCHECK', year, school:'East', sport:'Band', now:App.now() })); });
      App.tmp.hype = { year, files:[{ id:'fake-band', name:'Wylie East HS Band Hype Video.mp4', mime:'video/mp4', at:'2026-09-10T10:00' }], folders:[{ name:'Hype Videos' }], copied:{}, ms:Date.now() };
      App.rebuild(); const before = plays();
      Act.hypeProjReuse({ dataset:{ key:'HVCHECK', on:'1' } }); const kept = /put last year’s file/.test(document.querySelector('[data-hp-next]').textContent);
      Act.hypeOpen(); const says = document.querySelector('[data-hype-spirit]').textContent; Act.hypeUse();
      return [before, kept, says, plays()];
    }), ['Not in the Media Router yet', true, 'Plays at every East home football game, also ones added later', '2 home games to come, next Sep 25']);
    // A file added to a game is there at once: inside the same edit, after it, and gone again with Undo (what the page keeps per model is dropped)
    assert.deepEqual(await page.evaluate(() => {
      const ev = App.M.events[0], n = () => C.eventFiles(App.M, App.M.eventByKey[ev.key]).length, out = [n()];
      Store.commit('check', tx => { tx.put('Event Files', C.eventFileRow({ key:'EFCHECK', year:App.M.year, event:ev.key, kind:'Script', name:'Check script', driveId:'fake-check', now:App.now() })); out.push(n()); });
      out.push(n()); Store.undoStep(); out.push(n());
      return out.map(x => x - out[0]);
    }), [0, 1, 1, 0]);
    // Library › Media › Graphics…: a new graphic asks where it goes; closing that leaves it not assigned with a To-do, and a place takes both away
    await page.evaluate(() => {
      Store.commit('check', tx => { tx.put('Boards', C.boardRow({ key:'SBGFX', name:'Check board', kind:'Board', venue:'Check Stadium' })); tx.put('Boards', C.boardRow({ key:'ENGGFX', name:'Check engine', kind:'NDI Playback Engine', venue:'Check Stadium', serves:'SBGFX' }));
        tx.put('Event Types', { 'Event Type':'Football', 'Has Opponent':true, 'Staffing Mode':'Crew' });
        tx.put('Events', { 'Event Key':'GFXGAME', 'School Year':App.M.year, 'Event Name':'East vs Visitors', 'Event Type':'Football', 'Event Date':'2026-09-25', 'Event Start':'19:00', Venue:'Check Stadium', 'Home School':'East', 'Away School':'Visitors' }); });
      UI.goTo({ tab:'e-library' }); document.querySelector('[data-act="gfxOpen"]').click();
    });
    await page.waitForSelector('[data-gfx-place]');
    const todo = () => page.evaluate(() => C.graphicTodo(App.M, App.M.today, App.M.db || {}).map(x => x.title));
    await page.click('[data-act="gfxCancel"].btn'); assert.deepEqual(await todo(), ['Say where the graphic “Sample matchup” goes']); assert.match(await page.innerText('[data-gfx="sample-matchup"]'), /Not assigned/);
    await page.click('[data-act="gfxPlace"]'); await page.click('[data-act="gfxSave"]'); assert.equal(await page.innerText('[data-gfx-why]'), 'Pick a sport.');
    await page.selectOption('[data-gfx-f="sport"]', 'Football'); await page.selectOption('[data-gfx-f="output"]', '2');
    const student = await page.evaluate(() => { return App.M.students[0].name; });
    await page.fill('[data-gfx-t="title"]', 'Go ' + student); await page.click('[data-act="gfxSave"]'); assert.match(await page.innerText('[data-gfx-why]'), /student’s name/); assert.equal(await page.inputValue('[data-gfx-t="title"]'), 'Go ' + student);
    await page.fill('[data-gfx-t="title"]', 'HOMECOMING'); await page.click('[data-act="gfxSave"]'); assert.match(await page.innerText('.gfx-on'), /Every Football game · Check engine · Output 2/); assert.deepEqual(await todo(), []);
    await page.click('.gfx-on [data-act="gfxPlace"]'); await page.check('[name="gfxBy"][value="games"]'); await page.check('[data-gfx-ev="GFXGAME"]'); await page.click('[data-act="gfxSave"]'); assert.match(await page.innerText('.gfx-on'), /East vs Visitors/);
    // A new version that lands on an unsaved place keeps the place, Undo keeps the new version, and the open window follows
    assert.deepEqual(await page.evaluate(async () => {
      const key = C.GRAPHIC_KEY + 'sample-matchup', was = Api.graphicsLook, db = JSON.parse(JSON.stringify(Store.base)), row = db.Settings.find(r => r.Setting === key), g = JSON.parse(row.Value);
      const on = C.GRAPHIC_ON_KEY + 'sample-matchup'; db.Settings = db.Settings.filter(r => r.Setting !== on); row.Value = JSON.stringify(Object.assign(g, { version:'2.0.0' }));
      Api.graphicsLook = async () => ({ db, revision:Store.rev, look:{ folder:true, added:[], changed:[g.id], refused:[] } }); await GFX.look(); Api.graphicsLook = was;
      const says = () => { const x = GFX.one(g.id); return [x.version, x.on.length, document.querySelectorAll('.gfx-on').length]; }, out = [says()];
      Act.gfxOff({ dataset:{ id:g.id, k:GFX.one(g.id).on[0].k } }); out.push(says()); Store.undoStep(); await new Promise(r => setTimeout(r, 50)); out.push(says()); return out;
    }), [['2.0.0', 1, 1], ['2.0.0', 0, 0], ['2.0.0', 1, 1]]);
    await page.evaluate(() => { UI.closeModal(); Store.commit('check', tx => { ['Football'].forEach(k => tx.del('Event Types', k)); tx.del('Events', 'GFXGAME'); ['SBGFX', 'ENGGFX'].forEach(k => tx.del('Boards', k)); ['', ' Games'].forEach(k => tx.del('Settings', 'Engine Graphic' + k + ': sample-matchup')); }); });
    // An edit shows at once; the top bar's count and the strip follow by themselves, and say what a fresh count says
    const crew = await page.evaluate(() => {
      UI.goTo({ tab:'schedule' }); const rows = App.M.assignments.filter(a => App.M.shiftByKey[a.shift].date > App.M.now.slice(0, 10)).slice(0, 6);
      Store.commit('check', tx => rows.forEach(a => tx.del('Assignments', a.key)));
      return { count:NEEDS._shown.list.count, drawnLate:NEEDS._stale };
    });
    assert.equal(crew.drawnLate, true);
    await page.waitForFunction(was => NEEDS.current() && NEEDS._d.list.count !== was, crew.count);
    assert.deepEqual(await page.evaluate(() => { const s = document.querySelector('[data-need-strip]').outerHTML, m = document.querySelector('#mast').innerHTML; UI.render(true); return [s === document.querySelector('[data-need-strip]').outerHTML, m === document.querySelector('#mast').innerHTML]; }), [true, true]);
    await page.evaluate(() => Store.undoStep());
    assert.deepEqual(errors, []);
    console.log('Offline preview passed', file);
  } finally { await page.close(); }
}
// The main screens as you use them: each opens, an edit typed into it is kept, a failed save loses nothing, and a reload shows what was saved.
const SCREENS = ['home', 'schedule', 'availability', 'events', 'people', 'tell', 'files', 'trips', 'e-library', 'e-schools', 'e-byevent', 'e-hype', 'e-sponsors', 'hm-students', 'hm-contacts',
  'i-games', 'i-signups', 'i-equipment', 'i-students', 'h-applicants', 'h-interviews', 'h-references', 'h-offers', 'h-season', 'k-checks', 'k-weeks', 'k-events', 'k-report', 'k-import', 'v-items', 'v-repairs',
  'x-notes', 'x-charts', 'x-training', 'x-themes', 'hm-settings', 'setup', 'i-setup', 'h-setup', 'k-setup', 'v-setup'];
async function screens(browser, file) {
  const page = await browser.newPage({ viewport:{ width:1400, height:900 } });
  try {
    const errors = [];
    page.on('pageerror', e => errors.push(e.message));
    await page.route(/^https?:/, route => route.abort());
    const ready = () => page.waitForFunction(() => window.DEMO_DB && typeof App !== 'undefined' && App.M);
    const go = spec => page.evaluate(s => { UI.goTo(s); }, spec);
    await page.goto(pathToFileURL(path.resolve('dist', file)).href); await ready();
    for (const tab of SCREENS) {
      await go({ tab });
      assert.deepEqual(await page.evaluate(() => [App.ui.tab, document.querySelector('#main').innerText.trim().length > 50]), [tab, true], tab + ' opens');
    }
    // one edit in each main screen, with the mouse and the keyboard
    await go({ tab:'events', ui:{ evView:'list' } }); await page.fill('[data-fid="ev-Event Name"]', 'Renamed practice'); await page.keyboard.press('Tab');
    await go({ tab:'schedule' }); await page.locator('[data-act="unassign"][data-key="DEMO-A13"]').dispatchEvent('click');
    await go({ tab:'hm-students' }); await page.focus('[data-fid="st-DEMO1-First Name"]'); await page.keyboard.press('Enter'); await page.fill('input[data-k="First Name"][data-key="DEMO1"]', 'Astra'); await page.keyboard.press('Tab');
    await go({ tab:'hm-contacts' }); await page.click('[data-fid="ct-CT0001-dates"]');
    await go({ tab:'setup' }); await page.click('[aria-label="Practice: Producer"]');
    const kept = () => page.evaluate(() => [Store.get('Events', 'SAMPLE1')['Event Name'], Store.get('Assignments', 'DEMO-A13').Status, Store.get('Students', 'DEMO1')['First Name'], C.bool(Store.get('Contacts', 'CT0001').Dates), C.bool(Store.get('Crew Templates', 'Practice|PRO').Included)]);
    const want = ['Renamed practice', 'Removed', 'Astra', true, false];
    assert.deepEqual(await kept(), want);
    // the server says no: every edit is still waiting, and the next save takes them all
    const waiting = await page.evaluate(async () => { const real = Api.save, ids = [...Store.pending.keys()]; Api.save = async () => { throw new Error('Service unavailable'); }; await App.save(); Api.save = real; return [ids.length, ids.filter(id => !Store.pending.has(id)), App.saveError]; });
    assert.equal(waiting[0], 5); assert.deepEqual(waiting[1], []); assert.match(waiting[2], /Service unavailable/); assert.deepEqual(await kept(), want);
    await page.keyboard.press('Control+s'); await page.waitForFunction(() => !App.busy && !Store.pending.size);
    await page.reload(); await ready();
    assert.deepEqual(await kept(), want); assert.equal(await page.evaluate(() => Store.pending.size), 0);
    assert.deepEqual(errors, []);
    console.log('Screens passed', file);
  } finally { await page.close(); }
}
(async () => {
  const browser = await chromium.launch({executablePath: process.env.CHROMIUM_PATH || undefined});
  try {
    if (!process.argv.includes('--dev')) await verify(browser, 'test.html');
    await verify(browser, 'dev.html');
    await screens(browser, process.argv.includes('--dev') ? 'dev.html' : 'test.html');
  } finally { await browser.close(); }
})().catch(e => { console.error(e.message); process.exitCode = 1; });
