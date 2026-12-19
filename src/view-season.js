/* R-22 part 1 (3473): Season in review's loader, all the page carries (under 2 KB); the screen comes from apiSeasonAssets. */
const SEASON = {
  st: '', err: '',
  load() {
    if (this.st === 'loading' || this.st === 'ok') return;
    this.st = 'loading';
    Api.seasonAssets().then(t => { this.put(String(t || '')); this.st = window.SR ? 'ok' : 'err'; this.err = window.SR ? '' : 'its file is incomplete'; },
      e => { this.st = 'err'; this.err = (e && e.message) || String(e); }).then(() => { if (App.ui.tab === 'x-season') UI.render(); });
  },
  put(t) {
    const css = (/<style>([\s\S]*?)<\/style>/.exec(t) || [])[1] || '', js = (/<script>([\s\S]*)<\/script>/.exec(t) || [])[1] || '';
    const st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);
    const sc = document.createElement('script'); sc.textContent = js; document.head.appendChild(sc);
    if (!window.SR) { try { (0, eval)(js); } catch (e) { this.err = e.message; } }
  }
};
Views['x-season'] = {
  render() {
    if (SEASON.st !== 'ok') SEASON.load();
    if (SEASON.st === 'ok') return SR.render();
    return '<div class="page-head"><h1 class="page-title">Season in review</h1></div><p class="ch-lead">' + (SEASON.st === 'err' ?
      '<b>Season in review didn’t open:</b> ' + esc(SEASON.err) + '. <button class="btn" data-act="srRetry" data-fid="sr-retry">Try again</button>' : '<b>Opening Season in review…</b> The first open of a visit takes a moment.') + '</p>';
  },
  after() { if (SEASON.st === 'ok' && SR.after) SR.after(); }
};
Act.srRetry = () => { SEASON.st = ''; UI.render(); };
