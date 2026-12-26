/* PiRaiders Core, part 34: media marked to stay on the playback computers after a season rollover (docs/engine/courier/stay.md). One piece of the Core module: tools/build.js glues src/core/NN-*.js in name order into dist/core.js and Core.gs (see src/core/README.md). */
  /* The marks are one setting, no year in its name: { <Drive ID, or deck:<ID> for a Google Slides deck>: <the media's name when it was marked> }.
   * So a mark outlives the game's row, the rollover and the file itself, and he can always take it off. */
  var STAY_KEY = 'Stays On Playback Computers', STAY_CHARS = 45000;  // a Sheet cell holds 50,000 characters
  var stayLast = { text: '', marks: null };  // the page asks once for every piece of media it draws
  function stayRead(S) { var t = str((S || {})[STAY_KEY]); if (!stayLast.marks || stayLast.text !== t) stayLast = { text: t, marks: stayMarks(S) }; return stayLast.marks; }
  function stayMarks(S) {
    var o; try { o = JSON.parse(str((S || {})[STAY_KEY]) || '{}'); } catch (e) { o = null; }
    var out = Object.create(null); if (o && typeof o === 'object' && !Array.isArray(o)) Object.keys(o).forEach(function (k) { out[k] = str(o[k]); });
    return out;
  }
  /** Is there something in the setting that isn't the marks? Then nothing is taken off and nothing is saved over it. */
  function stayBroken(S) { var v = str((S || {})[STAY_KEY]), o; if (!v) return false; try { o = JSON.parse(v); } catch (e) { return true; } return !o || typeof o !== 'object' || Array.isArray(o); }
  /** What a piece of media (byEventMedia's or byEventItem's ids) is marked by: its deck, else each of its Drive files. A web link has none. */
  function stayKeysOf(ids) {
    var deck = (ids || []).filter(function (i) { return i.indexOf('deck:') === 0; });
    return deck.length ? deck : (ids || []).filter(function (i) { return i.indexOf('id:') === 0; }).map(function (i) { return i.slice(3); });
  }
  function stayFileIds(ids) { return (ids || []).filter(function (i) { return i.indexOf('id:') === 0; }).map(function (i) { return i.slice(3); }); }
  /** Is it marked? A copy without its deck counts by its files. */
  function stayOn(S, ids) {
    var m = stayRead(S), has = function (L) { return L.length > 0 && L.every(function (k) { return k in m; }); };
    return has(stayKeysOf(ids)) || has(stayFileIds(ids));
  }
  /** The setting with this media marked, or its mark taken off. → { ok, msg, value }. */
  function staySet(S, ids, label, on) {
    var m = stayMarks(S), keys = stayKeysOf(ids), o = {};
    if (stayBroken(S)) return { ok: false, msg: 'The marks can’t be read, so nothing was changed.', value: '' };
    if (!keys.length) return { ok: false, msg: 'Only media with a file in Drive can be marked to stay.', value: '' };
    if (on) keys.forEach(function (k) { m[k] = str(label).slice(0, 60); }); else keys.concat(stayFileIds(ids)).forEach(function (k) { delete m[k]; });
    Object.keys(m).sort().forEach(function (k) { o[k] = m[k]; });
    var v = Object.keys(o).length ? JSON.stringify(o) : '';
    if (on && v.length > STAY_CHARS) return { ok: false, msg: 'Too much media is marked to stay. Take some off first.', value: '' };
    return { ok: true, msg: '', value: v };
  }
  /** Everything marked, by name: [{ label, ids, n }] (a slideshow's pictures, marked under one name, are one line). */
  function stayList(S) {
    var m = stayMarks(S), by = Object.create(null), out = [];
    Object.keys(m).forEach(function (k) {
      var x = by[m[k]]; if (!x) { x = by[m[k]] = { label: m[k] || 'Media', ids: [], n: 0 }; out.push(x); }
      x.ids.push(k.indexOf('deck:') === 0 ? k : 'id:' + k); x.n++;
    });
    return out.sort(function (a, b) { return a.label.localeCompare(b.label); });
  }
  /*SERVER-ONLY: what gas/Feed.gs writes beside each list (stay.json). Pure: no Drive and no clock. */
  var STAY_CONTRACT = 'piraiders-stay/1', STAY_FILES = 2000;
  /** The MD5s to name. was: the last state ({ md5s: { <mark>: [MD5] }, lost }), or null when it was lost: then what a stay.json on Drive names (prior)
   * stays named while anything is marked. drive(id) → { md5 } or { why }. A file's earlier versions, and one Drive no longer has, stay named
   * until its mark is taken off (Y4). → { state, files: [MD5] }. */
  function courierStay(M, was, prior, drive) {
    var marks = stayMarks(M.settings), keys = Object.keys(marks).sort(), md5s = {}, now = [], old = [], hex = function (x) { return /^[0-9a-f]{32}$/.test(x); }, seen = Object.create(null);
    var rows = ((M.db || {})['Event Files'] || []).concat((M.db || {})['Board Buttons'] || []);
    keys.forEach(function (k) {
      var ids = k.indexOf('deck:') ? [k] : rows.filter(function (r) { return slideDeckIdOf(r.Data) === k.slice(5); }).map(function (r) { return str(r['Drive ID']); }).filter(function (id, i, a) { return id && a.indexOf(id) === i; });
      var cur = ids.map(function (id) { return str((drive(id) || {}).md5); }).filter(hex), past = ((was && was.md5s && was.md5s[k]) || []).filter(hex);
      now = now.concat(cur); old = old.concat(past);
      md5s[k] = cur.concat(past).filter(function (x, i, a) { return a.indexOf(x) === i; });
      md5s[k].forEach(function (x) { seen[x] = 1; });
    });
    var lost = (!keys.length ? [] : was ? was.lost || [] : prior || []).filter(function (x) { return hex(x) && !seen[x]; });
    var files = now.concat(old, lost).filter(function (x, i, a) { return a.indexOf(x) === i; }).slice(0, STAY_FILES).sort();
    return { state: { md5s: md5s, lost: lost }, files: files };
  }
  function courierStayDoc(boardKey, seq, files) { return { contractVersion: STAY_CONTRACT, boardKey: boardKey, staySequence: seq, files: files.map(function (x) { return { md5: x }; }) }; }
  /** A stay.json's text → { seq, files }, or null when it isn't one. */
  function courierStayRead(text) {
    var d; try { d = JSON.parse(text); } catch (e) { return null; }
    if (!d || d.contractVersion !== STAY_CONTRACT || !Array.isArray(d.files) || !(+d.staySequence >= 1)) return null;
    return { seq: +d.staySequence, files: d.files.map(function (f) { return str(f && f.md5); }) };
  }
  /*END SERVER-ONLY*/
