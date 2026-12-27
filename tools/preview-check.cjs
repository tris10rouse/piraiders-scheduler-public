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
    // Media marked to stay on the playback computers: ticked on the pressed media, listed below it, and taken off there
    assert.deepEqual(await page.evaluate(() => {
      Store.commit('check', tx => { tx.put('Boards', C.boardRow({ key:'STCHECK', name:'Check Engine', kind:'NDI Playback Engine', venue:'Check Hall' }));
        tx.put('Event Files', { 'File Key':'STFILE', 'School Year':App.M.year, Kind:'Media', Name:'Stay check.png', 'Drive ID':'fake-stay' }); });
      UI.goTo({ tab:'e-byevent', ui:{ byevSort:'playback' } }); document.querySelector('[data-pbs-media="id:fake-stay"]').click();
      document.querySelector('[data-fid="stay-mark"]').click();
      const on = [document.querySelector('[data-fid="stay-mark"]').checked, C.stayList(App.M.settings).map(x => x.label), /Stays on the computers · 1/.test(document.querySelector('[data-stay-list]').textContent)];
      document.querySelector('[data-act="stayOff"]').click(); const off = [document.querySelector('[data-fid="stay-mark"]').checked, !!document.querySelector('[data-stay-list]')];
      Store.undoStep(); Store.undoStep(); Store.undoStep(); return [on, off, C.stayList(App.M.settings).length];
    }), [[true, ['Stay check.png'], true], [false, false], 0]);
    // A video on an Engine beside two other systems: its choice at the end reads in full, and its card calls it a Video with no ending in its name
    assert.deepEqual(await page.evaluate(() => {
      const ev = App.M.events.find(e => e.date >= App.M.now.slice(0, 10));
      Store.commit('check', tx => { [['VCENG', 'NDI Playback Engine'], ['VCDAK', 'Daktronics Playback'], ['VCSW', 'Switcher']].forEach(([key, kind]) => tx.put('Boards', C.boardRow({ key, name:key, kind, venue:ev.venueName || ev.venue })));
        tx.put('Event Files', { 'File Key':'VCFILE', 'School Year':App.M.year, Kind:'Board', Name:'Made-up intro', Button:'Made-up intro', 'Drive ID':'fake-vc', 'Event Key':ev.key, 'Plays As':'Video', Data:JSON.stringify({ [C.MEDIA_PLAYS_KEY]:['VCENG'] }) }); });
      UI.goTo({ tab:'e-byevent', ui:{ byevSort:'playback', pbsGame:ev.key } });
      const s = document.querySelector('[data-what="end"]'), wide = s.cloneNode(true); wide.style.maxWidth = 'none'; s.after(wide);
      const out = [[...s.options].map(o => o.text), s.offsetWidth >= wide.offsetWidth]; wide.remove();
      const box = document.createElement('div'); box.innerHTML = BOARD.card(App.M.eventByKey[ev.key], {}, C.boardWork(App.M, App.M.eventByKey[ev.key]).buttons[0], {}); out.push(box.querySelector('.bd-kind').textContent.trim().split(' · ')[0]);
      Store.undoStep(); return out;
    }), [['Ends on black', 'Ends on last frame', 'Starts again'], true, 'Video']);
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
    // Library › Schools: an event on the list sits under Not schools; It's a school brings it back, Not a school takes a missed one off
    assert.deepEqual(await page.evaluate(() => {
      Store.commit('check', tx => [['NSA', 'Alumni Game'], ['NSB', 'Senior Night']].forEach(([key, school]) => tx.put('Schools', C.schoolRow({ key, school, now:App.now() }))));
      UI.goTo({ tab:'e-schools', ui:{ schShow:'az' } });
      const at = k => document.querySelector('[data-sc-row="' + k + '"]') ? 'list' : document.querySelector('[data-sc-aside-row="' + k + '"]') ? 'aside' : '', out = [at('NSA'), at('NSB')];
      document.querySelector('[data-act="scNotSchool"][data-key="NSB"]').click(); out.push(at('NSB'));
      document.querySelector('[data-act="scIsSchool"][data-key="NSA"]').click(); out.push(at('NSA'));
      Store.undoStep(); out.push(at('NSA')); Store.undoStep(); Store.undoStep();
      return out;
    }), ['aside', 'list', 'aside', 'list', 'aside']);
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
    // Library › Standings: set up a season, add a game, tap its winner from the To-do, and the table follows; Undo takes the winner back
    await page.evaluate(() => {
      Store.commit('check', tx => { ['North', 'South'].forEach(n => tx.put('Schools', C.schoolRow({ key:'ST' + n, school:'Check ' + n, mascot:'', code:'', primary:'', secondary:'' }))); tx.put('Event Types', { 'Event Type':'Football', 'Has Opponent':true, 'Staffing Mode':'Crew' }); });
      UI.goTo({ tab:'e-standings' });
    });
    await page.click('[data-act="stSeason"]'); await page.selectOption('[data-st="sport"]', 'Football'); await page.fill('[data-st="name"]', 'District 1-X'); await page.click('[data-act="stSeasonGo"]'); assert.equal(await page.innerText('#stWhy'), 'Tick 2 to 20 schools.');
    for (const n of ['North', 'South']) await page.check('[data-st-team="ST' + n + '"]'); await page.click('[data-act="stSeasonGo"]');
    await page.click('[data-act="stAdd"]'); await page.fill('[data-st="d"]', await page.evaluate(() => C.addDays(App.now().slice(0, 10), -1))); await page.selectOption('[data-st-a="0"]', 'STNorth'); await page.selectOption('[data-st-h="0"]', 'STSouth'); await page.click('[data-act="stAddGo"]');
    assert.equal(await page.innerText('[data-st-left]'), '1 winner missing'); assert.deepEqual(await page.evaluate(() => C.standingsTodo(App.M, App.now().slice(0, 10), App.M.db || {}).map(x => x.go)), ['standings']);
    await page.evaluate(() => { UI.goTo({ tab:'home' }); Views.home.goPlace('standings'); }); await page.click('.st-side[data-w="a"]');
    assert.deepEqual(await page.evaluate(() => [document.querySelector('[data-st-left]').textContent, ...[...document.querySelectorAll('[data-st-row]')].map(r => r.dataset.stRow + ' ' + r.children[2].textContent), document.querySelector('.st-side.on').getAttribute('aria-pressed')]), ['All in', 'STNorth 1-0', 'STSouth 0-1', 'true']);
    await page.evaluate(() => { Store.undoStep(); }); assert.equal(await page.innerText('[data-st-left]'), '1 winner missing');
    await page.evaluate(() => { Store.commit('check', tx => { tx.del('Settings', C.STANDINGS_KEY + App.M.year); tx.del('Event Types', 'Football'); ['STNorth', 'STSouth'].forEach(k => tx.del('Schools', k)); }); });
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
const SCREENS = ['home', 'game', 'schedule', 'availability', 'events', 'people', 'tell', 'files', 'trips', 'e-library', 'e-schools', 'e-standings', 'e-byevent', 'e-hype', 'e-sponsors', 'hm-students', 'hm-contacts',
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
// A sponsor's games: ticked on its page they are in the Media Router and the run of show, and the other way round; Undo and Dates follow.
async function sponsorGames(browser, file) {
  const page = await browser.newPage({ viewport:{ width:1280, height:900 } });
  try {
    const errors = []; page.on('pageerror', e => errors.push(e.message));
    await page.route(/^https?:/, route => route.abort());
    await page.goto(pathToFileURL(path.resolve('dist', file)).href);
    await page.waitForFunction(() => window.DEMO_DB && typeof App !== 'undefined' && App.M);
    await page.evaluate(() => {
      const year = App.M.year;
      Store.commit('check', tx => {
        [['CKDAK','Daktronics Playback'], ['CKNDI','NDI Playback Engine']].forEach(([key, kind]) => tx.put('Boards', C.boardRow({ key, name:'Check ' + kind, kind, venue:'Check Stadium' })));
        tx.put('Event Types', { 'Event Type':'Football', 'Has Opponent':true, 'Staffing Mode':'Crew' });
        [['CK1','2026-09-25','East','Visitors'], ['CK2','2026-10-02','High','Visitors'], ['CK3','2026-10-09','East','High'], ['CK4','2026-10-16','High','Visitors']].forEach(([k, d, h, a]) => tx.put('Events', { 'Event Key':k, 'School Year':year,
          'Event Name':h + ' vs ' + a, 'Event Type':'Football', 'Event Date':d, 'Event Start':'19:00', Venue:'Check Stadium', 'Home School':h, 'Away School':a }));
        ['East','High'].forEach((x, i) => tx.put('Lists', Object.assign({}, Store.get('Lists', String(i + 1)), { '#':i + 1, Schools:x })));
        const sp = C.sponsorRow(null, { key:'CKSP', name:'Check Dental', types:'Football' }); tx.put('Sponsors', sp);
        tx.put('Event Files', C.adRow(null, { key:'CKSP', name:'Check Dental', when:'' }, { key:'CKAD', year, name:'Check graphic', driveId:'fake-check-graphic', playsAs:'Graphic', now:App.now() }));
      });
      SPON.open('CKSP');
    });
    const says = () => page.evaluate(() => ['CK1','CK2','CK3','CK4'].map(k => { const f = C.mediaFiles(App.M, App.M.eventByKey[k]).some(x => x.driveId === 'fake-check-graphic'), s = C.byEventGame(App.M, k).systems.filter(x => x.media.length).length;
      return f && s === 2 ? 1 : !f && !s ? 0 : 'apart'; }).join(''));
    assert.equal(await page.locator('[data-act^="spApprove"], [data-change^="spApprove"]').count(), 0);
    await page.click('[data-act="spPickAd"]');
    await page.check('[data-fid="sp-pick-CK1"]'); assert.equal(await says(), '1000');
    await page.click('[data-act="spPickSchool"][data-v="High"]'); assert.deepEqual(await page.$$eval('[data-change="spPickGame"]', x => x.map(e => e.dataset.event)), ['CK2','CK3','CK4']);
    await page.click('[data-act="spPickAll"]'); assert.equal(await says(), '1111');
    await page.evaluate(() => Store.undoStep()); assert.equal(await says(), '1000');
    await page.click('[data-act="spPickView"][data-v="dates"]'); await page.click('[data-fid="sp-pick-2026-10-09"]'); assert.equal(await says(), '1010');
    assert.equal(await page.getAttribute('[data-fid="sp-pick-2026-10-09"]', 'aria-pressed'), 'true');
    // the Media Router: put on one more there, take one off there; the sponsor's page shows both
    await page.evaluate(() => { UI.goTo({ tab:'e-byevent' }); const m = C.byEventMedia(App.M).find(x => x.ad && x.ad.key === 'CKAD'); BYEV.saveMany('check', C.byEventSelDrop(App.M, ['CK4'], m, '').plans); BYEV.saveMany('check', C.byEventSelRemove(App.M, ['CK3'], m.ids).plans); SPON.open('CKSP'); });
    assert.equal(await says(), '1001');
    await page.click('[data-act="spPickSchool"][data-v=""]'); await page.click('[data-act="spPickView"][data-v="list"]');
    assert.deepEqual(await page.$$eval('[data-change="spPickGame"]', x => x.map(e => e.checked)), [true, false, false, true]);
    await page.click('[data-act="spGameOff"][data-event="CK4"]'); assert.equal(await says(), '1000');
    // on a game with no playback copy (from before the two were kept together): the page says so and one press fixes it
    await page.evaluate(() => { const ad = SPON.ad('CKAD'); Store.commit('check', tx => tx.put('Event Files', C.adOnGameRows(App.M, ad, ['CK2'], () => 'CKOLD', App.now())[0])); });
    assert.equal(await says(), '1apart00'); await page.click('[data-act="spPickBare"]'); assert.equal(await says(), '1100'); assert.equal(await page.locator('[data-sp-pick-bare]').count(), 0);
    // a slideshow that has the ad's picture in it isn't the ad: removing one never takes the other
    assert.deepEqual(await page.evaluate(() => { const year = App.M.year, row = (key, name, driveId) => Object.assign(C.eventFileRow({ key, year, event:'CK3', kind:'Board', name, driveId, now:App.now() }), { Button:'Loop' });
      Store.commit('check', tx => { tx.put('Event Files', row('CKS1', '1', 'fake-check-graphic')); tx.put('Event Files', row('CKS2', '2', 'fake-check-other')); }); const n = k => SPON.offPlans(Store.get('Event Files', k)).length;
      const out = [n('CKS1'), n('CKOLD'), !!SPON.adOf(Store.get('Event Files', 'CKS1'))]; Store.undoStep(); return out; }), [0, 1, false]);
    await page.setViewportSize({ width:390, height:844 }); await page.click('[data-act="spPickView"][data-v="dates"]');
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), 'the calendar fits a phone');
    assert.deepEqual(errors, []);
    console.log('Sponsor games passed', file);
  } finally { await page.close(); }
}
// The real app's page with a stub server: Today shows from the copy kept in the browser, nothing can be changed until the Sheet's data is in,
// a failed read can be tried again, and only what the Sheet holds is ever kept.
async function opening(browser) {
  const fs = require('node:fs'), seed = await browser.newPage();
  await seed.route(/^https?:/, r => r.abort());
  await seed.goto(pathToFileURL(path.resolve('dist/test.html')).href);
  await seed.waitForFunction(() => typeof App !== 'undefined' && App.M);
  const [boot, version] = await seed.evaluate(async () => [JSON.parse(JSON.stringify(await Api.bootstrap(''))), C.VERSION]);
  await seed.close();
  const context = await browser.newContext(), page = await context.newPage(), errors = [];
  const own = { later: 1, own: 1, version, year: '' };
  let first = own;
  const html = fs.readFileSync(path.resolve('dist/gas/Index.html'), 'utf8').replace(/<link[^>]+>/g, '');
  await context.route(/^https?:/, r => r.request().url() === 'https://app.test/' ? r.fulfill({ contentType: 'text/html', body: html.replace('<?!= bootJson ?>', () => JSON.stringify(first)) }) : r.abort());
  page.on('pageerror', e => errors.push(e.message));
  await context.addInitScript(() => {
    window.calls = []; window.__AUTOSAVE_OFF__ = true;
    const run = (ok, bad) => ({ withSuccessHandler: f => run(f, bad), withFailureHandler: f => run(ok, f), api: (name, args) => { window.calls.push({ name, args, ok, bad }); } });
    window.google = { script: { run: run(() => {}, () => {}) } };
  });
  const names = () => page.evaluate(() => calls.map(c => c.name));
  const answer = data => page.evaluate(d => { calls.filter(c => c.name === 'apiOpen').pop().ok(d); }, data);
  const shown = () => page.waitForFunction(() => typeof App !== 'undefined' && App.M && !document.querySelector('#main .boot'));
  const fresh = () => page.waitForFunction(() => App.M && !App.early && !document.querySelector('#copyPill'));
  const kept = () => page.evaluate(() => OPENING.copy().then(r => r && r.boot.revision));
  const settle = () => page.waitForTimeout(4600);  // COPY.keep waits 4 s
  const event = boot.db.Events[0], named = (name, revision) => { const b = JSON.parse(JSON.stringify(boot)); b.db.Events[0]['Event Name'] = name; b.revision = revision; return b; };
  const seen = () => page.evaluate(k => App.M.eventByKey[k].name, event['Event Key']);
  try {
    // The first visit has no copy: the Opening screen waits for the Sheet
    await page.goto('https://app.test/'); await page.waitForFunction(() => typeof App !== 'undefined' && window.calls.length);
    await page.waitForTimeout(300); assert.equal(await page.evaluate(() => !!App.M), false);
    await answer(named('First name', 101)); await shown(); await fresh();
    // An unsaved edit is never in the copy
    await page.evaluate(k => Store.commit('edit', tx => tx.patch('Events', k, { 'Event Name': 'Unsaved name' })), event['Event Key']);
    await settle();
    await page.evaluate(() => { Store.pending.clear(); });
    // The next visit shows it at once, with the draft waiting its turn
    await page.reload(); await shown();
    assert.equal(await seen(), 'First name'); assert.equal(await kept(), 101);
    assert.match(await page.innerText('#copyPill'), /Getting the latest/);
    assert.equal(await page.evaluate(() => !!App.offeredDraft), false);
    assert.equal(await page.evaluate(() => !!store_.get(App.draftKey(), null)), true, 'the draft is still there');
    // No edit, no key, no server call; moving around works
    assert.deepEqual(await page.evaluate(k => [Store.commit('no', tx => tx.patch('Events', k, { 'Event Name': 'Too soon' })), Store.pending.size], event['Event Key']), [0, 0]);
    await page.click('#mast [data-act="noteNew"]'); await page.keyboard.press('n');
    assert.equal(await page.evaluate(() => !!document.querySelector('#overlay')), false);
    assert.match(await page.innerText('#copyPill'), /you can make changes in a moment/);
    await page.keyboard.press('Control+k'); await page.keyboard.type('first na'); await page.keyboard.press('Enter');  // searching is moving around too
    assert.deepEqual(await page.evaluate(() => [App.ui.eventKey, !!document.querySelector('#overlay')]), [event['Event Key'], false]);
    await page.click('#mast .menu-btn'); await page.click('#sideMenu [data-v="evt"]');
    assert.equal(await page.evaluate(() => UI.face()), 'evt');
    await page.evaluate(() => { Api.feedStatus(); });
    assert.deepEqual(await names(), ['apiOpen'], 'every other call waits');
    // A read that fails says so and can be tried again
    await page.evaluate(() => calls[0].bad(new Error('Service timed out')));
    assert.match(await page.innerText('#copyPill'), /Couldn’t read your Sheet: Service timed out/);
    await page.click('#copyPill button'); assert.deepEqual(await names(), ['apiOpen', 'apiOpen']);
    // The Sheet's data replaces the copy whole, on the screen you moved to
    await answer(named('Second name', 102)); await fresh();
    assert.deepEqual([await seen(), await page.evaluate(() => [UI.face(), Store.rev, !!App.offeredDraft])], ['Second name', ['evt', 102, true]]);
    await page.waitForFunction(() => calls.some(c => c.name === 'apiFeedStatus'));
    assert.ok(await page.evaluate(() => OPENS.list()[0].ms.copyAt > 0), 'when the copy showed is kept with the open');
    assert.ok(await page.evaluate(k => Store.commit('now', tx => tx.patch('Events', k, { 'Event Name': 'Edited' })), event['Event Key']) > 0);
    await page.evaluate(() => { Store.pending.clear(); store_.del(App.draftKey()); });
    await settle();
    // Not for another version, a named year or anyone but the owner
    for (const other of [{ version: '0.0.1' }, { year: '2025-2026' }, { own: 0 }]) {
      first = Object.assign({}, own, other); await page.reload(); await page.waitForFunction(() => typeof OPENING !== 'undefined');
      assert.equal(await kept(), null, JSON.stringify(other));
    }
    first = own; await page.reload(); await shown(); assert.equal(await kept(), 102);
    await answer(named('Third name', 103)); await fresh();
    // Off deletes it and keeps no new one
    await page.evaluate(() => Act.copyKeep({ checked: false })); await settle();
    await page.evaluate(() => store_.set('piraiders.copy', 'on')); await page.reload(); await page.waitForFunction(() => typeof OPENING !== 'undefined');
    assert.equal(await kept(), null);
    assert.deepEqual(errors, []);
    console.log('Opening from the last visit passed');
  } finally { await context.close(); }
}
// Game day on a phone, the real page with a stub server and a made-up game night: the app opens on it, and one night goes from call to wrapped up.
async function gameDay(browser) {
  const fs = require('node:fs'), { gameNight } = require('../tests/fixtures/game-day.cjs');
  const seed = await browser.newPage(); await seed.route(/^https?:/, r => r.abort());
  await seed.goto(pathToFileURL(path.resolve('dist/test.html')).href); await seed.waitForFunction(() => typeof App !== 'undefined' && App.M);
  const [boot, version] = await seed.evaluate(async () => [JSON.parse(JSON.stringify(await Api.bootstrap(''))), C.VERSION]); await seed.close();
  boot.db = gameNight(boot.db);
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true }), page = await context.newPage(), errors = [];
  const html = fs.readFileSync(path.resolve('dist/gas/Index.html'), 'utf8').replace(/<link[^>]+>/g, '');
  await context.route(/^https?:/, r => r.request().url() === 'https://app.test/' ? r.fulfill({ contentType: 'text/html', body: html.replace('<?!= bootJson ?>', () => JSON.stringify({ later: 1, version, year: '' })) }) : r.abort());
  page.on('pageerror', e => errors.push(e.message));
  await context.addInitScript(() => {
    window.calls = []; window.__AUTOSAVE_OFF__ = true;
    const run = (ok, bad) => ({ withSuccessHandler: f => run(f, bad), withFailureHandler: f => run(ok, f), api: (name, args) => { window.calls.push({ name, args, ok, bad }); } });
    window.google = { script: { run: run(() => {}, () => {}) } };
  });
  const open = async when => {
    await page.clock.setFixedTime(new Date('2026-10-09T' + when + ':00-05:00')); await page.goto('about:blank'); await page.goto('https://app.test/');
    await page.waitForFunction(() => window.calls && calls.some(c => c.name === 'apiOpen'));
    await page.evaluate(b => { calls.filter(c => c.name === 'apiOpen').pop().ok(b); }, boot); await page.waitForFunction(() => typeof App !== 'undefined' && App.M && !document.querySelector('#main .boot'));
  };
  const later = when => page.clock.setFixedTime(new Date('2026-10-09T' + when + ':00-05:00')).then(() => page.evaluate(() => GD.tick()));
  const text = sel => page.innerText(sel), part = id => '[data-gd-part="' + id + '"]', tab = () => page.evaluate(() => App.ui.tab);
  const att = () => page.evaluate(() => Store.rows('Attendance').filter(r => r['Shift Key'] === 'GS1').map(r => r.Status).sort().join());
  const fits = async () => assert.deepEqual(await page.evaluate(() => [document.documentElement.scrollWidth <= innerWidth && !document.querySelector('#tabs').offsetHeight, [...document.querySelectorAll('.gd button, #overlay button')].filter(b => b.offsetWidth < 44 || b.offsetHeight < 44).map(b => b.outerHTML.slice(0, 80))]), [true, []], 'nothing off the side, every button big enough');
  try {
    // Four hours before call the app opens on Today, with one line to Game day; two hours before, on Game day itself
    await open('12:00'); assert.equal(await tab(), 'home'); assert.match(await text('.gd-line-in'), /Game day: North Example vs Hilltop Sample/);
    await page.click('.gd-line-in'); assert.equal(await tab(), 'game');
    await open('15:00'); assert.equal(await tab(), 'game'); await fits();
    assert.match(await text('.gd-last'), /long headset cable/); assert.match(await text('.gd-times .next'), /Call\s+4:30 PM\s+in 1 h 30 min/);
    assert.match(await text(part('crew')), /Cleo Goldfinch[^]*Said they can’t come/);
    // One tap is here, a second takes it off; Late asks for the hours; the open seat is filled by someone who said yes
    await page.click('[data-act="gdHere"]'); assert.equal(await att(), 'Present');
    await page.click('[data-act="gdHere"]'); assert.equal(await att(), '');
    await page.click('[data-act="gdPerson"]'); await page.click('[data-act="gdMark"][data-v="Late"]'); assert.equal(await att(), 'Late');
    await page.click('#overlay [data-act="gdHours"][data-v="-0.25"]'); await fits();
    assert.equal(await page.evaluate(() => { const r = Store.rows('Attendance').find(x => x['Shift Key'] === 'GS1'), s = App.M.shiftByKey.GS1; return s.hours - r['Hours Credited']; }), 0.25);
    await page.click('#overlay .modal-f [data-act="closeModal"]'); await page.waitForFunction(() => !document.querySelector('#overlay'));
    await page.click('[data-act="gdSeat"]'); assert.match(await text('[data-act="gdPlace"] >> nth=0'), /Available/); await page.click('[data-act="gdPlace"] >> nth=0');
    await page.waitForFunction(() => !document.querySelector('[data-act="gdSeat"]')); assert.equal(await page.evaluate(() => C.slotsFor(App.M, App.M.shiftByKey.GS1).RPL !== undefined), true);
    await page.click('[data-act="gdAll"]'); assert.equal(await att(), 'Late,Present,Present,Present,Present,Present');
    assert.equal(await page.getAttribute(part('crew') + ' .gd-h', 'aria-expanded'), 'false', 'a crew all marked folds to one line');
    // The same tick as the Media Router's
    for (let i = 0; i < 2; i++) await page.click('[data-act="gdLoaded"][data-on=""]');
    assert.deepEqual(await page.evaluate(() => [C.boardWork(App.M, App.M.eventByKey.GAME1).left, document.querySelector('[data-gd-part="media"]').classList.contains('done')]), [0, true]);
    // The show: the clock moves the cue, Next moves it on, and a word being typed is never lost to the clock
    await later('18:53'); const now = () => text('.gd-cue.now b'); assert.equal(await now(), 'National anthem');
    await page.click('[data-fid="gd-next"]'); assert.equal(await now(), 'Kickoff'); await page.click('[data-fid="gd-prev"]'); assert.equal(await now(), 'National anthem');
    await page.fill('#gdProblem-GAME1', 'Replay lost audio'); await later('19:05'); assert.equal(await page.inputValue('#gdProblem-GAME1'), 'Replay lost audio');
    await page.keyboard.press('Enter'); assert.match(await text(part('problems')), /Replay lost audio/); assert.equal(await page.inputValue('#gdProblem-GAME1'), '');
    await page.evaluate(() => document.activeElement.blur()); await later('19:06'); assert.equal(await page.getAttribute('.gd', 'data-gd-phase'), 'live'); await fits();
    assert.deepEqual(await page.evaluate(() => [...document.querySelectorAll('[data-gd-part]')].map(x => x.dataset.gdPart)), ['show', 'problems', 'crew', 'media']);
    // Afterward: the hours, the gear, and a note for next time
    await later('22:30'); assert.equal(await page.getAttribute('.gd', 'data-gd-phase'), 'after');
    assert.deepEqual(await page.evaluate(() => [...document.querySelectorAll('.gd-part.open')].map(x => x.dataset.gdPart)), ['gear', 'next']); await fits();
    // A problem still being typed as the event ends isn't lost, and never moves to another event; back at the Today line the page follows it
    await later('21:59'); await page.evaluate(() => { document.activeElement.blur(); App.rebuild(); UI.render(); }); await page.fill('#gdProblem-GAME1', 'Half typed');
    await page.clock.setFixedTime(new Date('2026-10-09T22:31:00-05:00')); await page.evaluate(() => { App.rebuild(); UI.render(); });
    assert.deepEqual([await page.getAttribute('.gd', 'data-gd-phase'), await page.inputValue('#gdProblem-GAME1')], ['after', 'Half typed']);
    await page.fill('#gdProblem-GAME1', ''); await page.evaluate(() => { document.activeElement.blur(); UI.render(); }); assert.equal(await page.locator('#gdProblem-GAME1').count(), 0);
    // The phone's Back closes a sheet and stays on the page
    await page.click(part('att') + ' .gd-h'); await page.click('[data-act="gdPerson"]'); await page.evaluate(() => Nav.restore({ nav: Nav.snap() }));
    assert.deepEqual(await page.evaluate(() => [!!document.querySelector('#overlay'), App.ui.tab]), [false, 'game']); await page.click(part('att') + ' .gd-h');
    await page.click(part('hours') + ' .gd-h'); assert.match(await text(part('hours')), /5 people worked the whole[^]*Late/); await fits();
    await page.click('[data-act="invGearAll"]'); await page.fill('#gdNext-GAME1', 'Test replay audio at call'); await page.click('[data-for="gdNext-GAME1"]');
    assert.match(await text('.gd-word'), /All wrapped up/);
    assert.deepEqual(await page.evaluate(() => Store.rows('Scratch Pad').filter(r => r['Event Key'] === 'GAME1').map(r => [r.Text, r.Tags])), [['Replay lost audio', 'problem'], ['Test replay audio at call', 'next-time']]);
    assert.deepEqual(errors, []);
    console.log('Game day passed');
  } finally { await context.close(); }
}
// Search everything: Ctrl+K or the magnifier, then each kind of result opens its own place
async function searching(browser, file) {
  const page = await browser.newPage({ viewport:{ width:1400, height:900 } });
  try {
    const errors = []; page.on('pageerror', e => errors.push(e.message));
    await page.route(/^https?:/, route => route.abort());
    await page.goto(pathToFileURL(path.resolve('dist', file)).href);
    await page.waitForFunction(() => window.DEMO_DB && typeof App !== 'undefined' && App.M);
    assert.deepEqual(await page.evaluate(() => [SEARCH.list, SEARCH.settings]), [null, null], 'nothing is made until the search opens');
    await page.evaluate(() => Store.commit('check', tx => {
      const now = App.now(), year = App.M.year;
      tx.put('Schools', { 'School Key':'SCFIND', School:'Quillfeather', Mascot:'Herons', Active:true });
      tx.put('Sponsors', Object.assign(C.sponsorRow(App.M, { key:'SPFIND', name:'Quince Bakery', now }), { Active:false }));
      tx.put('Contacts', { 'Contact Key':'CTFIND', Name:'Quade Sample', Title:'Head coach', Active:false });
      tx.put('Inventory', { 'Item Key':'ITFIND', Name:'Quiet headset', Type:'Audio', Status:'In service' });
      tx.put('Event Files', C.eventFileRow({ key:'EFFIND', year, event:App.M.events[0].key, kind:'Script', name:'quarter_script.pdf', driveId:'fake-find', now }));
      tx.put('Applicants', { 'Applicant Key':'APFIND', 'School Year':year, 'First Name':'Quora', 'Last Name':'Example', Stage:'Applied' });
    }));
    const open = async (q, kind) => {
      await page.keyboard.press('Control+k'); await page.keyboard.type(q);
      assert.equal(await page.evaluate(() => (SEARCH.hits[SEARCH.at] || {}).kind), kind, q);
      await page.keyboard.press('Enter');
      assert.equal(await page.evaluate(() => !!document.querySelector('#overlay')), false, q + ' closes the search');
    };
    const inView = sel => page.waitForFunction(s => { const e = document.querySelector(s), r = e && e.getBoundingClientRect(); return !!r && r.height > 0 && r.top >= 0 && r.top < innerHeight; }, sel, { timeout:5000 });
    const tab = () => page.evaluate(() => App.ui.tab), student = await page.evaluate(() => App.M.students[20]), event = await page.evaluate(() => App.M.events[3].key);
    // a Find or a filter left on a screen never hides what the search opens there
    await page.evaluate(() => { ['people', 'schools', 'library', 'contacts-all'].forEach(k => FIND.set(k, 'zzz')); App.ui.schNoBoard = false; App.ui.ctFilter = 'check'; App.ui.libKind = 'video'; });
    await open(student.name, 'student'); assert.equal(await page.evaluate(() => App.ui.personKey), student.key); await inView('.person');
    await open('quillf', 'school'); await inView('[data-sc-row="SCFIND"]');
    await open('quince', 'sponsor'); await inView('[data-sp-page="SPFIND"]');
    await open('quade', 'contact'); await inView('[data-ct="CTFIND"]');
    await open('quiet head', 'item'); assert.deepEqual([await tab(), await page.evaluate(() => App.ui.invItem)], ['v-items', 'ITFIND']);
    await open('quora', 'applicant'); assert.deepEqual([await tab(), await page.evaluate(() => App.ui.hPaper)], ['h-applicants', 'APFIND']);
    await open('script quarter', 'file'); assert.equal(await tab(), 'e-library'); await page.waitForFunction(() => /quarter_script/.test(document.querySelector('#main').innerText));
    await page.evaluate(() => Store.commit('check', tx => tx.put('Event Files', Object.assign(C.eventFileRow({ key:'EFMADE', year:App.M.year, event:App.M.events[1].key, kind:'Run of show', name:'Quorum v1.pdf', driveId:'fake-made', now:App.now() }), { Notes:'Made by the app' }))));
    await open('quorum', 'file'); assert.equal(await tab(), 'events'); await page.waitForFunction(() => /Quorum v1/.test(document.querySelector('#main').innerText));  // Library › Media leaves the app's own PDFs out
    await open('repairs', 'screen'); assert.equal(await tab(), 'v-repairs');
    await page.evaluate(k => Store.commit('check', tx => tx.patch('Events', k, { 'Event Name':'Quarry Invitational' })), event); await open('quarry', 'event'); assert.equal(await page.evaluate(() => App.ui.eventKey), event);
    // the settings come in after a pause and land on their box
    await page.keyboard.press('Control+k'); await page.keyboard.type('time zone'); await page.waitForFunction(() => SEARCH.hits.some(x => x.kind === 'setting'));
    await page.evaluate(() => SEARCH.pick(SEARCH.hits.findIndex(x => x.kind === 'setting'))); await page.waitForFunction(() => UI.face() === 'set');
    // never over another window, and Ctrl+K again or Esc closes it
    await page.evaluate(() => Act.noteNew()); await page.keyboard.press('Control+k'); assert.equal(await page.evaluate(() => !!SEARCH.el()), false); await page.evaluate(() => UI.closeModal());
    await page.keyboard.press('Control+k'); assert.match(await page.innerText('.sx-list'), /Opened last/i); await page.keyboard.press('Control+k'); assert.equal(await page.evaluate(() => !!SEARCH.el()), false);
    await page.keyboard.press('Control+k'); await page.keyboard.type('zzqq'); assert.match(await page.innerText('.sx-list'), /Nothing matches/); await page.keyboard.press('Escape'); assert.equal(await page.evaluate(() => !!SEARCH.el()), false);
    // a phone: the magnifier is on the bar's one row, the window fills the screen, a tap opens
    await page.setViewportSize({ width:360, height:740 }); await page.evaluate(() => UI.goTo({ tab:'e-byevent' }));
    const row = await page.evaluate(() => ['.menu-btn', '.mast-search-btn', '.mast-gear'].map(s => Math.round(document.querySelector('#mast ' + s).getBoundingClientRect().top)));
    assert.equal(new Set(row).size, 1, 'one row: ' + row);
    await page.click('#mast [data-act="search"]'); await page.fill('.sx-in', student.name);
    await page.waitForFunction(() => document.querySelector('.sx-win').getAnimations().length === 0);  // it has grown to full size
    assert.deepEqual(await page.evaluate(() => { const r = document.querySelector('.sx-win').getBoundingClientRect(); return [r.left, r.top, r.width, document.documentElement.scrollWidth <= innerWidth]; }), [0, 0, 360, true]);
    await page.click('.sx-hit'); await inView('.person');
    assert.deepEqual(errors, []);
    console.log('Search everything passed');
  } finally { await page.close(); }
}
(async () => {
  const browser = await chromium.launch({executablePath: process.env.CHROMIUM_PATH || undefined});
  try {
    if (!process.argv.includes('--dev')) await verify(browser, 'test.html');
    await verify(browser, 'dev.html');
    if (!process.argv.includes('--dev')) await opening(browser);
    if (!process.argv.includes('--dev')) await gameDay(browser);
    await searching(browser, process.argv.includes('--dev') ? 'dev.html' : 'test.html');
    await screens(browser, process.argv.includes('--dev') ? 'dev.html' : 'test.html');
    await sponsorGames(browser, process.argv.includes('--dev') ? 'dev.html' : 'test.html');
  } finally { await browser.close(); }
})().catch(e => { console.error(e.message); process.exitCode = 1; });
