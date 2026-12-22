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
    assert.deepEqual(errors, []);
    console.log('Offline preview passed', file);
  } finally { await page.close(); }
}
(async () => {
  const browser = await chromium.launch({executablePath: process.env.CHROMIUM_PATH || undefined});
  try {
    if (!process.argv.includes('--dev')) await verify(browser, 'test.html');
    await verify(browser, 'dev.html');
  } finally { await browser.close(); }
})().catch(e => { console.error(e.message); process.exitCode = 1; });
