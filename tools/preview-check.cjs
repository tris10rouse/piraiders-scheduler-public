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
