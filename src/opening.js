/* 5c part 1 (the Opening screen; his Keep on Option A, Dec 1, 2026). The real app's page only (tools/build.js puts it right after the
 * page's data). The server sends the page without your data ({ later: 1 }); this script draws the Opening screen at once, asks apiOpen
 * for the data, and runs the app's code (kept unrun in #prCode) only after the screen has been drawn, so both happen while you watch.
 * A failed read shows the error here with Try again; a code that fails to start shows it with Reload. App.start takes the data from
 * OPENING.data() and marks its steps (OPENING.step). The theme is read, to match the app. Q-041 (5c part 2): the app's code is kept on this computer by version (below, code()). */
var OPENING = (function () {
  var B = window.__BOOT__ || null, later = !!(B && B.later), done = false, got = null, waiting = [], err = '', codeErr = '', getErr = '', asked = 0, failed = null;
  var now = function () { try { return performance.now(); } catch (e) { return 0; } };
  var st = { start: 'done', code: 'now', data: later ? 'now' : B && B.db ? 'done' : 'now', draw: '' }, at = { shown: 0, code: 0, data: 0 };
  var STEPS = [['start', 'App started'], ['code', 'App code'], ['data', 'Reading your Sheet'], ['draw', 'Drawing Today']];
  var esc = function (s) { return String(s).replace(/[&<>"']/g, function (c) { return '&#' + c.charCodeAt(0) + ';'; }); };
  var secs = function (ms) { return ms >= 0 && ms < 600000 ? (Math.round(ms / 100) / 10).toFixed(1) + ' s' : ''; };
  // The app's theme (Settings › General › This computer), read from the same place App.start reads it, so the screen doesn't flash.
  try {
    var u = JSON.parse(localStorage.getItem('piraiders.ui.v2') || '{}') || {}, h = document.documentElement;
    if (u.theme === 'light' || u.theme === 'dark') h.setAttribute('data-theme', u.theme);
    if (u.look === 'onair') h.setAttribute('data-look', 'onair');
  } catch (e) { /* storage blocked: the computer's light or dark */ }
  function took(k) {
    if (k === 'start') { var t = B && B.timing; return t && typeof t.start === 'number' ? secs(Date.now() - now() + at.shown - t.start) : ''; }
    return at[k] ? secs(at[k] - at.shown) : '';
  }
  function draw() {
    if (done) return;
    var box = document.querySelector('#main .boot');
    if (!box) return;
    var n = STEPS.filter(function (s) { return st[s[0]] === 'done'; }).length;
    var steps = STEPS.map(function (s) {
      var k = s[0], v = st[k], t = v === 'done' ? took(k) : '';
      var name = k === 'code' && getting && v !== 'done' ? 'Getting version ' + getting : s[1];  // Q-041: his mark 3, the first open after an update
      return '<li class="open-step ' + (v || 'next') + '" data-step="' + k + '"><span class="open-dot" aria-hidden="true"></span><span class="open-name">' +
        esc(name) + (v === 'now' ? '…' : '') + '</span>' + (v === 'done' ? '<span class="sr"> ✓ done</span>' : v === 'bad' ? '<span class="sr"> (failed)</span>' : '') +
        (t ? '<span class="open-took">' + esc(t) + '</span>' : '') + '</li>';
    }).join('');
    var home = B && typeof B.home === 'string' && /^https:\/\//.test(B.home) ? B.home + (B.home.indexOf('?') < 0 ? '?' : '&') + 'code=page' : '';
    var bad = getErr ? '<div class="open-err" role="alert"><b>Couldn’t get version ' + esc(getting) + ':</b> ' + esc(getErr) + ' <button class="btn primary" type="button" data-open="code">Try again</button>' +
        (home ? ' <a class="btn" href="' + esc(home) + '" target="_top">Open with the code in the page</a>' : '') + '</div>' :
      codeErr ? '<div class="open-err" role="alert"><b>Couldn’t start the app:</b> ' + esc(codeErr) + ' <button class="btn primary" type="button" data-open="reload">Reload</button></div>' :
      err ? '<div class="open-err" role="alert"><b>Couldn’t read your Sheet:</b> ' + esc(err) + ' <button class="btn primary" type="button" data-open="retry">Try again</button></div>' : '';
    var scr = box.querySelector('.open-scr');
    if (!scr) {  // drawn once; then only its parts change, so the bar moves from where it was
      box.innerHTML = '<div class="boot-in open-scr" role="status" data-fid="opening"><div class="open-title">PiRaiders Scheduler</div><div class="open-sub">Opening…</div>' +
        '<ol class="open-steps"></ol><div class="ro-bar open-bar" aria-hidden="true"><i style="transform:scaleX(0)"></i></div><div class="open-msg"></div></div>';
      scr = box.querySelector('.open-scr');
    }
    scr.setAttribute('aria-busy', err || codeErr || getErr ? 'false' : 'true');
    scr.querySelector('.open-steps').innerHTML = steps;
    scr.querySelector('.open-bar i').style.transform = 'scaleX(' + (n / STEPS.length).toFixed(2) + ')';
    scr.querySelector('.open-msg').innerHTML = bad;
  }
  function ask() {
    if (!(window.google && google.script && google.script.run)) return;
    err = ''; st.data = 'now'; asked++; draw();
    google.script.run.withSuccessHandler(ok).withFailureHandler(bad).api('apiOpen', [(B && B.year) || '']);
  }
  function ok(boot) {
    if (!boot || !boot.db) { bad(new Error('the server sent no data.')); return; }
    at.data = now(); st.data = 'done'; if (st.code === 'done') st.draw = 'now';
    // The page's own call (Load code, Start code, Check layout) and apiOpen's (Read Sheet, Build data, Update status) make one open.
    var t1 = (B && B.timing) || {}, t2 = boot.timing || {}, ms = {}, m1 = t1.ms || {}, m2 = t2.ms || {};
    ['code', 'start', 'layout'].forEach(function (k) { if (typeof m1[k] === 'number') ms[k] = m1[k]; });
    ['sheet', 'build', 'updates'].forEach(function (k) { if (typeof m2[k] === 'number') ms[k] = m2[k]; });
    boot.timing = { start: t1.start, end: t1.end, src: t1.src || t2.src || '', ms: ms, open: { shownAt: at.shown, dataAt: at.data } };
    if (B && B.go) boot.go = B.go;
    if (B && B.send) boot.send = B.send;
    got = boot; draw();
    waiting.splice(0).forEach(function (f) { f(got); });
  }
  function bad(e) { err = String((e && e.message) || e || 'no answer.'); st.data = 'bad'; draw(); if (failed) failed(err); }
  /* Q-041 (5c part 2, his Keep on Option A): the app's code kept on this computer by version. The server sends the page with #prCode empty
   * (its version and check value on it); the copy kept in Chrome runs when it is that version's and its check value matches, else
   * apiOpenCode sends it once ("Getting version x.y.z…") and it is kept for the next open. One copy only (an older version's is replaced);
   * only the page's code here (the data's own copy is below). Storage blocked or broken: the code is asked for every time, and the app still opens. */
  function codeSum(s) {
    s = String(s === undefined || s === null ? '' : s);
    var h = 0x811c9dc5;
    for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; }
    return s.length + ':' + ('0000000' + h.toString(16)).slice(-8);
  }
  var KEPT = { db: 'piraiders-code', store: 'code', key: 'app' }, from = '', getting = '', meta = null;
  function idb(cb, ms, at) {  // the kept copy's store, or null (blocked, refused, or no answer within ms)
    var over = false, fin = function (d) { if (!over) { over = true; cb(d); } };
    setTimeout(function () { fin(null); }, ms || 1500);
    try {
      var r = window.indexedDB.open((at || KEPT).db, 1);
      r.onupgradeneeded = function () { try { r.result.createObjectStore((at || KEPT).store); } catch (e) { /* there already */ } };
      r.onsuccess = function () { fin(r.result); }; r.onerror = r.onblocked = function () { fin(null); };
    } catch (e) { fin(null); }
  }
  function keptGet(cb, at) {
    at = at || KEPT;
    var over = false, fin = function (v) { if (!over) { over = true; cb(v); } };
    idb(function (db) {
      if (!db) { fin(null); return; }
      try { var q = db.transaction(at.store, 'readonly').objectStore(at.store).get(at.key); q.onsuccess = function () { fin(q.result || null); }; q.onerror = function () { fin(null); }; }
      catch (e) { fin(null); }
      setTimeout(function () { fin(null); }, 1500);
    }, 1500, at);
  }
  /* The copy of your data kept in this browser (Tristen's yes, Dec 22, 2026): what the Sheet last held, shown while apiOpen reads the Sheet
   * again. App.start shows it but takes no edits until the Sheet's own data is here, which replaces it whole. Never unsaved edits. Used only
   * for the owner, the same version, the open year (no ?year=) and within COPY_DAYS; Settings › General › This computer turns it off. */
  var COPY = { db: 'piraiders-data', store: 'copy', key: 'app' }, COPY_DAYS = 14;
  function copyOn() { try { return localStorage.getItem('piraiders.copy') !== '"off"'; } catch (e) { return false; } }
  function copyPut(rec) {  // null takes the copy away
    return new Promise(function (res) {
      idb(function (db) {
        if (!db) { res(false); return; }
        try {
          var t = db.transaction(COPY.store, 'readwrite'), s = t.objectStore(COPY.store);
          if (rec) s.put(rec, COPY.key); else s.delete(COPY.key);
          t.oncomplete = function () { db.close(); res(true); }; t.onerror = t.onabort = function () { db.close(); res(false); };
        } catch (e) { res(false); }
      }, 5000, COPY);
    });
  }
  var copyRead = new Promise(function (res) {
    if (!later || !B.own || B.year || !copyOn()) { res(null); return; }
    keptGet(function (r) {
      var age = r ? Date.now() - r.at : 0, old = !!r && !(age >= 0 && age < COPY_DAYS * 86400000);
      if (old) copyPut(null);
      res(r && !old && r.v === B.version && r.boot && r.boot.db ? r : null);
    }, COPY);
  });
  function keep(js, v) {  // after the app shows, so it never slows the open
    setTimeout(function () {
      idb(function (db) {
        if (!db) return;
        try { db.transaction(KEPT.store, 'readwrite').objectStore(KEPT.store).put({ v: String(v || ''), sum: codeSum(js), text: js }, KEPT.key); } catch (e) { /* not kept: asked for next time */ }
      }, 5000);
    }, 1500);
  }
  function code() {
    var el = document.getElementById('prCode');
    if (!el) return;
    meta = { v: el.getAttribute('data-v') || '', sum: el.getAttribute('data-sum') || '' };
    var js = el.text; el.parentNode.removeChild(el);
    if (js) { from = 'sent'; if (meta.v && meta.sum === codeSum(js)) keep(js, meta.v); run(js); return; }  // the code came in the page
    keptGet(function (rec) {
      if (rec && typeof rec.text === 'string' && rec.v === meta.v && rec.sum === meta.sum && codeSum(rec.text) === meta.sum) { from = 'computer'; run(rec.text); return; }
      fetchCode();
    });
  }
  function fetchCode() {
    getting = meta.v || '?'; getErr = ''; st.code = 'now'; draw();
    if (!(window.google && google.script && google.script.run)) { gotBad(new Error('there is no server to ask.')); return; }
    google.script.run.withSuccessHandler(function (r) {
      var js = r && typeof r.code === 'string' ? r.code : '';
      // a newer version installed since the page was sent comes as it is (it is the server's own); this version's must match its check value
      if (!js || (r.version === meta.v && codeSum(js) !== meta.sum)) { gotBad(new Error('it came cut short or damaged.')); return; }
      from = 'sent'; getErr = ''; getting = ''; draw(); keep(js, r.version); run(js);  // bug-check: a start that fails then says App code, not Getting version
    }).withFailureHandler(gotBad).api('apiOpenCode', [meta.v]);
  }
  function gotBad(e) { if (done) return; getErr = String((e && e.message) || e || 'no answer.'); st.code = 'bad'; draw(); }
  function run(js) {
    // A script made here runs as the page's own did. If Google's frame ever refused one, the code runs through eval as one piece instead
    // (the same way Season in review's falls back), with OPENS handed out for the server's Fill page line.
    window.__PRP__ = 0;
    var p = document.createElement('script'); p.text = 'window.__PRP__=1;'; document.body.appendChild(p);
    if (window.__PRP__) { var s = document.createElement('script'); s.text = js; running = true; try { document.body.appendChild(s); } finally { running = false; } return; }
    try { (0, eval)(js + '\n;window.OPENS = OPENS;'); } catch (e) { fail(e); }
  }
  function fail(e) { if (done) return; codeErr = String((e && e.message) || e || 'unknown error.'); st.code = st.code === 'done' ? 'done' : 'bad'; draw(); }
  // Only an error while the app's code itself is being run (bug-check: an unrelated error, an extension's, never shows here); a throw in
  // App.start after that shows through UI.fatal.
  var running = false;
  window.addEventListener('error', function (ev) { if (running && !done && ev && ev.message) fail(ev.error || ev.message); });
  document.addEventListener('click', function (ev) {
    var b = ev.target && ev.target.closest ? ev.target.closest('[data-open]') : null;
    if (!b || done) return;
    var w = b.getAttribute('data-open');
    if (w === 'retry') ask(); else if (w === 'code') fetchCode(); else location.reload();
  });
  draw(); at.shown = now();
  if (later) ask();
  // Run the code once the whole page has been read (the browser reads #prCode in pieces: before that its text is cut short) and the
  // screen is on the screen: after the next frame, or after 100 ms where there is none (a tab in the background).
  var go = false, once = function () { if (!go) { go = true; code(); } };
  var soon = function () { try { requestAnimationFrame(function () { setTimeout(once, 0); }); } catch (e) { /* no frames: the timer runs it */ } setTimeout(once, 100); };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', soon); else soon();
  return {
    on: later,
    times: at,
    asked: function () { return asked; },
    /** The data from apiOpen, once it is here (Try again may take several asks). */
    data: function () { return new Promise(function (res) { if (got) res(got); else waiting.push(res); }); },
    /** The copy of the data kept in this browser ({ at, v, boot }), or null. */
    copy: function () { return copyRead; },
    copyOn: copyOn,
    /** Keeps what the Sheet last held; nothing while it is off. */
    keepCopy: function (boot) { return copyOn() && B && B.own ? copyPut({ at: Date.now(), v: String(B.version || ''), boot: boot }) : Promise.resolve(false); },
    dropCopy: function () { return copyPut(null); },
    /** While the copy is on screen a failed read is told to App (this screen is gone); ask reads the Sheet again. */
    onFail: function (f) { failed = f; if (err) f(err); },
    ask: ask,
    /** App.start: 'code' once the code is read, 'data' when the page already had it (or apiBootstrap brought it). */
    step: function (k) {
      if (k === 'code') at.code = now();
      if (k === 'data' && !at.data) at.data = now();
      st[k] = 'done'; if (st.code === 'done' && st.data === 'done') st.draw = 'now'; draw();
    },
    /** Today is drawn in its place: the screen's work is over (an error after this is the app's own). */
    finish: function () { done = true; },
    /** Q-041: where this open's app code came from: 'computer' (the kept copy), 'sent', or '' (not run yet). */
    codeFrom: function () { return from; }
  };
})();
