/* PiRaiders Core, part 34: the Broadcast Engine publisher, pure (R-176 part 1a.1; contract docs/engine/R-176-engine-contract.md draft 0.3.2). One piece of the Core module: tools/build.js glues src/core/NN-*.js in name order into dist/core.js and Core.gs (see src/core/README.md). */
  /* R-176 part 1b (row 24p): the two Settings rows of Settings › General › Event feed and the one rule for which saves change the feed.
   * These few lines reach the page too (outside SERVER-ONLY): the page reads whether the feed is on, and after a save that changed board
   * work it asks the server to publish at once (the timed job would find it within 1 to 15 minutes anyway). */
  var FEED_KEYS = { folder: 'Event Feed Folder ID', off: 'Event Feed Off' };
  /** The feed is on: its exchange folder was made and it wasn't turned off. */
  function feedOn(S) { S = S || {}; return !!str(S[FEED_KEYS.folder]) && !bool(S[FEED_KEYS.off]); }
  /** Tables whose change can reach every event's decks (a board's venue, a season button, an event type's lead and tail, the year). */
  var FEED_ALL_TABLES = ['Boards', 'Board Buttons', 'Event Types', 'School Years', 'Schools', 'Venues'];
  /** Contract 4.3: the events a save changes for the feed, as their keys, or ['*'] for every event. changes: the save's
   * [{ table, key, before, after }]. An Event Files row counts for the event it left and the one it joined. */
  function feedDirtyKeys(changes) {
    var out = [], add = function (k) { k = str(k); if (k && out.indexOf(k) < 0) out.push(k); };
    (changes || []).forEach(function (c) {
      var t = c && c.table;
      if (t === 'Events') add(c.key);
      else if (t === 'Event Files') { add((c.before || {})['Event Key']); add((c.after || {})['Event Key']); }
      else if (t === 'Settings' && (str(c.key).indexOf(GRAPHIC_KEY) === 0 || str(c.key).indexOf(GRAPHIC_ON_KEY) === 0)) add('~graphics');  // where a graphic goes: a publish at once, but no event's media is checked again
      else if (FEED_ALL_TABLES.indexOf(t) >= 0 || (t === 'Settings' && str(c.key) === 'Active School Year')) add('*');
    });
    return out.indexOf('*') >= 0 ? ['*'] : out;
  }
  /** R-176 part 2 (contract 8.0, his words of Nov 14): the line beside a button's Loaded tick from what the Engine last said of it (an item of
   * engineButtonStatus: { kind, label, version, at, words, newer }). It sits beside his tick and never changes it. → { cls: 'ok'|'bad'|'warn',
   * text, tip } or null. */
  function engineButtonLine(x) {
    if (!x || !x.kind) return null;
    var at = str(x.at).slice(0, 16), when = at ? fmtDate(at, { weekday: false }) + ', ' + fmtTime(at) : '';
    if (x.kind === 'prepared') return { cls: 'ok', text: 'Engine ready: ' + str(x.label) + ' (version ' + x.version + ')' + (when ? ' at ' + when : ''),
      tip: 'The Broadcast Engine on the stadium PC has this media ready to play.' + (x.newer ? ' The app has published a newer version since; the Engine says so once it has it.' : '') };
    if (x.kind === 'preparation_failed') return { cls: 'bad', text: 'Couldn’t prepare: ' + str(x.words),
      tip: 'Version ' + x.version + (when ? ', ' + when : '') + '. The Engine keeps playing what it had before.' + (x.newer ? ' The app has published a newer version since; the Engine tries that one next.' : '') };
    if (x.kind === 'update_available') return { cls: 'warn', text: 'Engine has an update to load',
      tip: 'Version ' + x.version + ' is checked and waiting on the stadium PC' + (when ? ' (' + when + ')' : '') + '. Reload the media in the Engine to play it.' };
    return null;
  }
  /* Q-079 (docs/engine/Q-079-engine-updates.md): Engine updates through Drive. His switch on an NDI Playback Engine row, and the row's words. */
  var ENGINE_UPD_PREFIX = 'Engine Updates: ';
  /** His switch for one playback system row: 'safe' only when the setting says Safe; blank (the start) is Fast (testing), his Dec 3 words. */
  function engineUpdMode(S, boardKey, prefix) { return /^\s*safe\s*$/i.test(str((S || {})[(prefix || ENGINE_UPD_PREFIX) + str(boardKey)])) ? 'safe' : 'fast'; }
  /* Q-095 (docs/engine/courier/updates.md): the courier's updates, the Engine's way. His switch on a Daktronics Playback row is its own setting. */
  var COURIER_UPD_PREFIX = 'Courier Updates: ';
  function courierUpdMode(S, boardKey) { return engineUpdMode(S, boardKey, COURIER_UPD_PREFIX); }
  function engineUpdModeValue(mode) { return mode === 'safe' ? 'Safe' : 'Fast'; }
  /** Versions as format 1 writes them (major.minor.patch, optionally -pre): <0, 0, >0. A pre-release is older than its release. */
  function engineVerCmp(a, b) {
    var p = function (v) { var m = /^(\d+)\.(\d+)\.(\d+)(?:-(.+))?$/.exec(str(v)); return m ? { n: [+m[1], +m[2], +m[3]], pre: m[4] || '' } : null; };
    var x = p(a), y = p(b); if (!x || !y) return x ? 1 : y ? -1 : 0;
    for (var i = 0; i < 3; i++) if (x.n[i] !== y.n[i]) return x.n[i] < y.n[i] ? -1 : 1;
    if (x.pre === y.pre) return 0; if (!x.pre) return 1; if (!y.pre) return -1;
    var xa = x.pre.split('.'), ya = y.pre.split('.');  // semver 11: numbers by value, below words; then by length
    for (var j = 0; j < Math.min(xa.length, ya.length); j++) {
      var u = xa[j], w = ya[j], un = /^\d+$/.test(u), wn = /^\d+$/.test(w);
      if (u === w) continue;
      if (un && wn) return +u < +w ? -1 : 1;
      if (un !== wn) return un ? -1 : 1;
      return u < w ? -1 : 1;
    }
    return xa.length === ya.length ? 0 : xa.length < ya.length ? -1 : 1;
  }
  /** Is the running version's build unknown next to the newest's? An Engine that can't name its build reports 1.4.1 alone, which says nothing
   * about 1.4.1-build.535: it is never called up to date, and Update now's mark stays. */
  function engineBuildUnknown(run, newest) {
    var bare = /^\d+\.\d+\.\d+$/, r = str(run), n = str(newest); return bare.test(r) && n.indexOf(r + '-') === 0;
  }
  /** The row's one plain line when a look or a copy failed, per product (Q-095: the courier's download links are checked). */
  function engineUpdErrors(courier) {
    var who = courier ? 'the courier’s' : 'the Engine’s', dir = courier ? 'Courier updates' : 'Engine updates', o = {
      FETCH: 'Couldn’t reach ' + who + ' builds on GitHub. The app tries again on its next look.',
      MANIFEST: 'Couldn’t read the newest ' + (courier ? 'courier' : 'Engine') + ' build’s list of parts. Nothing was copied; the app tries again on its next look.',
      PART: 'Couldn’t use a part of the new ' + (courier ? 'courier' : 'Engine') + ' build: it didn’t match its checksum. The app fetches it again on its next look.',
      DRIVE: 'Couldn’t save the new ' + (courier ? 'courier' : 'Engine') + ' build in PiRaiders Broadcast Exchange › ' + dir + '. The app tries again on its next look.'
    };
    if (courier) {
      o.LINK = 'GitHub sent the new courier build from a place that isn’t one of its own download addresses, so the app didn’t fetch it. Nothing was copied; the app tries again on its next look.';
    }
    return o;
  }
  /** The row's words from the server's facts u: { product ('courier', else the Engine), mode, running (the version its reports carry, or ''),
   * newest ({ version } complete in Drive, or null), fetching ({ version, done, total } or null), error ({ code } or null), now (Update now
   * waiting) }. → { mode: 'Updates: Fast (testing)' | 'Updates: Safe', line, problem ('' or one plain line) }. */
  function engineUpdWords(u) {
    u = u || {};
    var courier = u.product === 'courier', who = courier ? 'Courier' : 'Engine', errs = engineUpdErrors(courier);
    var mode = u.mode === 'safe' ? 'safe' : 'fast', run = str(u.running), nw = u.newest && str(u.newest.version), line;
    if (!run) line = who + ' version not reported yet' + (nw ? ' · ' + nw + ' ready in Drive' : '');
    else if (nw && engineBuildUnknown(run, nw)) line = who + ' ' + run + ' · it doesn’t say which build, so it may be out of date · ' + nw + ' ready in Drive';
    else if (nw && engineVerCmp(nw, run) > 0) line = who + ' ' + run + ' · ' + nw + (mode === 'fast' || u.now ? ' installs in the next few minutes' : ' waiting for tonight');
    else if (!nw || (u.fetching && (engineBuildUnknown(run, u.fetching.version) || engineVerCmp(str(u.fetching.version), run) > 0))) line = who + ' ' + run;
    else line = who + ' ' + run + ' · up to date';
    var f = u.fetching; if (f && str(f.version)) line += ' · getting ' + str(f.version) + (+f.total ? ' (' + (+f.done || 0) + ' of ' + plural(+f.total, 'part') + ')' : '');
    var code = u.error && str(u.error.code);
    return { mode: mode === 'safe' ? 'Updates: Safe' : 'Updates: Fast (testing)', line: line, problem: code && Object.prototype.hasOwnProperty.call(errs, code) ? errs[code] : '' };
  }
  /*SERVER-ONLY: the Broadcast Engine publisher runs in Apps Script (part 1b) and in the build-time fixture generator only, so tools/build.js
   * leaves it out of the page (decision 3464 of R-176). Everything here is pure: no Drive, no clock (every id, sequence and time is passed in),
   * no calendar rules (local time is converted through the caller's o.localOf, contract section 6). The wire format is the contract's
   * selection, current and catalog schemas (docs/roadmap/scopes/r176-schemas/). Part 1a.2 (at the end): the fenced commit model as pure
   * functions over a plain state, and engineValidate (V1–V20; the schemas through the caller, tools/engine_schemas.js at build time). */
  var ENGINE_CONTRACT = { selection: 'piraiders-event-selection/1', current: 'piraiders-event-current/1', catalog: 'piraiders-event-catalog/1', feed: 'piraiders-event-feed/1' };
  var ENGINE_TZ = 'America/Chicago', ENGINE_OFFSETS = ['-05:00', '-06:00'], ENGINE_KEEP_DAYS = 14;
  // Contract 5.6 (the Engine's first profile, exact numbers).
  var ENGINE_LIMITS = { imageBytes: 20971520, side: 8192, pixels: 16777216, occurrences: 500, assets: 500, totalBytes: 536870912, label: 200, name: 255,
    key: 64, manifestBytes: 1048576, catalogBytes: 5242880, events: 800, selectionsPerEvent: 100, catalogSelections: 2048, windowMin: 1440 };  // catalogSelections: the Engine tracks 2,048 per feed (0.3.2, 5.7)
  var ENGINE_DETAILS = {
    UNSUPPORTED_KIND: ['video', 'pdf', 'slides_deck_not_converted', 'link', 'other'],
    UNSUPPORTED_IMAGE: ['apng', 'interlaced_png', 'jpeg_restart_markers', 'not_png_or_jpeg', 'too_large'],
    MISSING_FILE: ['no_drive_id', 'trashed', 'no_access', 'not_found'],
    BOARD_UNRESOLVED: [null],
    LIMIT_EXCEEDED: ['occurrences', 'assets', 'total_bytes', 'dimensions', 'pixels']
  };
  var ENGINE_LINEAGE_KEY = 'piraiders.lineage';

  /* ---- bytes, SHA-256 and JCS (decision 3465: one pure code for Node, Apps Script and the fixtures) ---- */
  /** A string → its UTF-8 bytes (a lone surrogate becomes U+FFFD, as TextEncoder does). */
  function engineUtf8(s) {
    s = String(s); var out = [];
    for (var i = 0; i < s.length; i++) {
      var c = s.charCodeAt(i);
      if (c >= 0xD800 && c <= 0xDBFF && i + 1 < s.length) {
        var d = s.charCodeAt(i + 1);
        if (d >= 0xDC00 && d <= 0xDFFF) { c = 0x10000 + ((c - 0xD800) << 10) + (d - 0xDC00); i++; } else c = 0xFFFD;
      } else if (c >= 0xD800 && c <= 0xDFFF) c = 0xFFFD;
      if (c < 0x80) out.push(c);
      else if (c < 0x800) out.push(0xC0 | (c >> 6), 0x80 | (c & 63));
      else if (c < 0x10000) out.push(0xE0 | (c >> 12), 0x80 | ((c >> 6) & 63), 0x80 | (c & 63));
      else out.push(0xF0 | (c >> 18), 0x80 | ((c >> 12) & 63), 0x80 | ((c >> 6) & 63), 0x80 | (c & 63));
    }
    return out;
  }
  var ENGINE_K = [0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5, 0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3,
    0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174, 0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
    0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967, 0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13,
    0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85, 0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
    0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3, 0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208,
    0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2];
  /** SHA-256 of a string (as UTF-8) or of bytes (an Array or Uint8Array of 0–255), as 64 lowercase hex characters. */
  function engineSha256(input) {
    var b = typeof input === 'string' ? engineUtf8(input) : input, n = b.length;
    var h = [0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a, 0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19], w = new Array(64);
    var blocks = Math.floor((n + 8) / 64) + 1, total = blocks * 64, bits = n * 8;
    var byteAt = function (i) {
      if (i < n) return b[i] & 255;
      if (i === n) return 0x80;
      if (i >= total - 8) { var sh = (total - 1 - i) * 8; return sh >= 32 ? Math.floor(bits / 4294967296) >>> (sh - 32) & 255 : (bits >>> sh) & 255; }
      return 0;
    };
    for (var blk = 0; blk < blocks; blk++) {
      var o = blk * 64, t;
      if (o + 64 <= n) for (t = 0; t < 16; t++) w[t] = ((b[o + 4 * t] & 255) << 24) | ((b[o + 4 * t + 1] & 255) << 16) | ((b[o + 4 * t + 2] & 255) << 8) | (b[o + 4 * t + 3] & 255);
      else for (t = 0; t < 16; t++) w[t] = (byteAt(o + 4 * t) << 24) | (byteAt(o + 4 * t + 1) << 16) | (byteAt(o + 4 * t + 2) << 8) | byteAt(o + 4 * t + 3);
      for (t = 16; t < 64; t++) {
        var x = w[t - 15], y = w[t - 2];
        var s0 = ((x >>> 7) | (x << 25)) ^ ((x >>> 18) | (x << 14)) ^ (x >>> 3), s1 = ((y >>> 17) | (y << 15)) ^ ((y >>> 19) | (y << 13)) ^ (y >>> 10);
        w[t] = (w[t - 16] + s0 + w[t - 7] + s1) | 0;
      }
      var a = h[0], bb = h[1], c = h[2], d = h[3], e = h[4], f = h[5], g = h[6], hh = h[7];
      for (t = 0; t < 64; t++) {
        var S1 = ((e >>> 6) | (e << 26)) ^ ((e >>> 11) | (e << 21)) ^ ((e >>> 25) | (e << 7)), ch = (e & f) ^ (~e & g);
        var t1 = (hh + S1 + ch + ENGINE_K[t] + w[t]) | 0;
        var S0 = ((a >>> 2) | (a << 30)) ^ ((a >>> 13) | (a << 19)) ^ ((a >>> 22) | (a << 10)), mj = (a & bb) ^ (a & c) ^ (bb & c);
        var t2 = (S0 + mj) | 0;
        hh = g; g = f; f = e; e = (d + t1) | 0; d = c; c = bb; bb = a; a = (t1 + t2) | 0;
      }
      h[0] = (h[0] + a) | 0; h[1] = (h[1] + bb) | 0; h[2] = (h[2] + c) | 0; h[3] = (h[3] + d) | 0; h[4] = (h[4] + e) | 0; h[5] = (h[5] + f) | 0; h[6] = (h[6] + g) | 0; h[7] = (h[7] + hh) | 0;
    }
    return h.map(function (v) { return ('0000000' + (v >>> 0).toString(16)).slice(-8); }).join('');
  }
  /** RFC 8785 (JCS) for the contract's values: strings, safe integers, booleans, null, arrays and objects (keys sorted by UTF-16 code units,
   * which is what a plain sort does). Anything else (a fraction, an unsafe integer, undefined, a function) throws: the publisher never
   * fingerprints a value the contract doesn't allow. */
  function engineJcs(v) {
    if (v === null) return 'null';
    if (v === true || v === false) return String(v);
    if (typeof v === 'string') return JSON.stringify(v);
    if (typeof v === 'number') {
      if (!(Math.floor(v) === v && Math.abs(v) <= 9007199254740991)) throw new Error('JCS: not a safe integer: ' + v);
      return v === 0 ? '0' : String(v);
    }
    if (Array.isArray(v)) return '[' + v.map(engineJcs).join(',') + ']';
    if (typeof v === 'object') {
      return '{' + Object.keys(v).sort().map(function (k) {
        if (v[k] === undefined) throw new Error('JCS: undefined at ' + k);
        return JSON.stringify(k) + ':' + engineJcs(v[k]);
      }).join(',') + '}';
    }
    throw new Error('JCS: unsupported value');
  }
  /** The bytes the publisher writes for a JSON document (manifest, current, catalog, feed): UTF-8, no BOM, two-space indent, one newline at
   * the end. manifestSha256 is over exactly this text's UTF-8 (V8). */
  function engineJson(doc) { return JSON.stringify(doc, null, 2) + '\n'; }

  /* ---- identity (contract 2) ---- */
  /** normalizedLabel: trim, every whitespace run → one space, toLowerCase. This is Core.norm (2.2). */
  function engineNormLabel(x) { return norm(x); }
  /** "sel_" + the first 16 bytes (32 hex) of SHA-256 of JSON.stringify of the five-string tuple. */
  function engineSelectionId(tuple) { return 'sel_' + engineSha256(JSON.stringify(tuple)).slice(0, 32); }

  /* ---- time (contract 5.2, 6; decision 3466: local time is the caller's) ---- */
  /** A real calendar date (2026-02-30 is not). */
  function engineRealDate(d) {
    if (!isDate(d)) return false;
    var y = +d.slice(0, 4), m = +d.slice(5, 7), dd = +d.slice(8, 10), t = new Date(Date.UTC(y, m - 1, dd));
    return t.getUTCFullYear() === y && t.getUTCMonth() === m - 1 && t.getUTCDate() === dd;
  }
  /** A local 'YYYY-MM-DDTHH:MM' in America/Chicago → { instant: 'YYYY-MM-DDTHH:MM:00-05:00' } or { reason } (AMBIGUOUS_LOCAL_TIME,
   * NONEXISTENT_LOCAL_TIME, DATE_INVALID). For each of the two offsets the instant is formatted back to local time by localOf(ms) ('YYYY-MM-DDTHH:MM…');
   * one match is the instant, none is the spring gap, two are the fall-back hour. */
  function engineInstant(local, localOf) {
    local = str(local).slice(0, 16);
    if (!isDT(local) || !engineRealDate(local.slice(0, 10))) return { reason: 'DATE_INVALID' };
    var base = Date.UTC(+local.slice(0, 4), +local.slice(5, 7) - 1, +local.slice(8, 10), +local.slice(11, 13), +local.slice(14, 16));
    var hits = ENGINE_OFFSETS.filter(function (off) {
      var ms = base + (off === '-05:00' ? 5 : 6) * 3600000;
      return str(localOf(ms)).slice(0, 16) === local;
    });
    if (hits.length === 1) return { instant: local + ':00' + hits[0] };
    return { reason: hits.length ? 'AMBIGUOUS_LOCAL_TIME' : 'NONEXISTENT_LOCAL_TIME' };
  }
  /** The instant ms as 'YYYY-MM-DDTHH:MM:SS-0N:00', the offset worked out from the instant itself (Q-059: the fall-back hour reads two ways
   * as local time, so engineInstant gives nothing there), or '' when localOf gives no time. */
  function engineInstantAt(ms, localOf) {
    var l = str(localOf(+ms)).slice(0, 19); if (l.length === 16) l += ':00';
    if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}$/.test(l)) return '';
    var off = Math.round((+ms - Date.UTC(+l.slice(0, 4), +l.slice(5, 7) - 1, +l.slice(8, 10), +l.slice(11, 13), +l.slice(14, 16), +l.slice(17, 19))) / 3600000);
    return off === 5 || off === 6 ? l + '-0' + off + ':00' : '';
  }
  /** An instant's milliseconds (for "end after start" and the 24-hour window). */
  function engineInstantMs(s) {
    var m = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2}):(\d{2})-0([56]):00$/.exec(str(s));
    return m ? Date.UTC(+m[1], +m[2] - 1, +m[3], +m[4], +m[5], +m[6]) + (+m[7]) * 3600000 : null;
  }
  /** An instant moved by min elapsed minutes (0.3.2: a lead or tail is applied to the resolved instant), with the right offset there. */
  function engineShift(inst, min, localOf) {
    var ms = engineInstantMs(inst); if (ms === null) return null;
    ms += (+min || 0) * 60000;
    var loc = str(localOf(ms)).slice(0, 16); if (!isDT(loc)) return null;
    var off = Math.round((ms - Date.UTC(+loc.slice(0, 4), +loc.slice(5, 7) - 1, +loc.slice(8, 10), +loc.slice(11, 13), +loc.slice(14, 16))) / 3600000);
    return off === 5 || off === 6 ? loc + ':00-0' + off + ':00' : null;
  }
  /** An event's timing object (selection.schema.json $defs/timing). ev: a buildModel event. Starts: typed or missing. Ends: typed, the sport's
   * Usual Length (sport_length, a proposal) or missing. The broadcast window: Broadcast Start/End Override, else the event type's lead and tail
   * (or its fixed end). Every typed local time through engineInstant; a lead or tail is elapsed minutes from the event's resolved instant, and
   * missing when that instant is (0.3.2, the Engine's proposal 8); an end not after its start, or a window over 24 hours, is left out. */
  function engineTiming(ev, localOf) {
    var row = ev.row || {}, type = ev.typeRule || {}, reasons = [], date = str(ev.date);
    var t = { timeZone: ENGINE_TZ, eventStartsAt: null, startSource: 'missing', eventEndsAt: null, endSource: 'missing',
      broadcastWindow: { startsAt: null, endsAt: null, startSource: 'missing', endSource: 'missing' }, operatingWindow: null, unavailableReasons: reasons };
    var add = function (r) { if (reasons.indexOf(r) < 0) reasons.push(r); };
    if (!engineRealDate(date)) { add('DATE_INVALID'); add('START_NOT_DEFINED'); add('END_NOT_DEFINED'); return t; }
    var conv = function (local) { var r = engineInstant(local, localOf); if (r.reason) add(r.reason); return r.instant || null; };
    var st = str(row['Event Start']), en = str(row['Event End']);
    var startLocal = isTime(st) ? ev.startDT : '', endLocal = '', endSrc = 'missing';
    if (isTime(en) && ev.endDT) { endLocal = ev.endDT; endSrc = 'typed'; }
    else if (startLocal && type.length > 0) { endLocal = addMin(startLocal, type.length); endSrc = 'sport_length'; }
    if (startLocal) { t.eventStartsAt = conv(startLocal); if (t.eventStartsAt) t.startSource = 'typed'; }
    if (!t.eventStartsAt) add('START_NOT_DEFINED');
    if (endLocal) { t.eventEndsAt = conv(endLocal); if (t.eventEndsAt) t.endSource = endSrc; }
    if (t.eventEndsAt && t.eventStartsAt && !(engineInstantMs(t.eventEndsAt) > engineInstantMs(t.eventStartsAt))) { t.eventEndsAt = null; t.endSource = 'missing'; }
    if (!t.eventEndsAt) add('END_NOT_DEFINED');
    // The broadcast window (03-model's rule, with each end's source named).
    var bso = str(row['Broadcast Start Override']), beo = str(row['Broadcast End Override']), w = t.broadcastWindow, bs = '', be = '', bss = 'missing', bes = 'missing';
    if (bso && isTime(normTime(bso)) && isDT(date + 'T' + normTime(bso))) { bs = date + 'T' + normTime(bso); bss = 'override'; }
    else if (startLocal) { bs = addMin(startLocal, -(type.lead || 0)); bss = 'event_type_lead_tail'; }
    if (beo && isTime(normTime(beo)) && isDT(date + 'T' + normTime(beo))) { be = date + 'T' + normTime(beo); if (bs && be < bs) be = addDays(date, 1) + 'T' + normTime(beo); bes = 'override'; }
    else if (type.fixedEnd && isTime(normTime(type.fixedEnd)) && isDT(date + 'T' + normTime(type.fixedEnd))) { be = date + 'T' + normTime(type.fixedEnd); bes = 'event_type_fixed_end'; }
    else if (endLocal && t.eventEndsAt) { be = addMin(endLocal, type.tail || 0); bes = 'event_type_lead_tail'; }
    var at = function (local, src, base, min) { return src === 'event_type_lead_tail' ? (base ? engineShift(base, min, localOf) : null) : local ? conv(local) : null; };
    if (bs) { w.startsAt = at(bs, bss, t.eventStartsAt, -(type.lead || 0)); if (w.startsAt) w.startSource = bss; }
    if (be) { w.endsAt = at(be, bes, t.eventEndsAt, type.tail || 0); if (w.endsAt) w.endSource = bes; }
    if (w.startsAt && w.endsAt) {
      var span = engineInstantMs(w.endsAt) - engineInstantMs(w.startsAt);
      if (!(span > 0) || span > ENGINE_LIMITS.windowMin * 60000) { w.endsAt = null; w.endSource = 'missing'; }
    }
    return t;
  }
  /** When an event is over (03-model's rule: its end, else the next day's midnight), local 'YYYY-MM-DDTHH:MM', or ''. */
  function engineFinish(ev) { return ev.endDT || (isDate(ev.date) ? addDays(ev.date, 1) + 'T00:00' : ''); }
  /** Event-wide eligibility (5.2): CANCELLED and FINISHED block; TENTATIVE informs. */
  function engineEligibility(ev, now) {
    var r = [], fin = engineFinish(ev);
    if (ev.cancelled) r.push('CANCELLED');
    if (fin && str(now).slice(0, 16) >= fin) r.push('FINISHED');
    if (ev.tentative) r.push('TENTATIVE');
    return { eligible: r.indexOf('CANCELLED') < 0 && r.indexOf('FINISHED') < 0, reasonCodes: r };
  }

  /* ---- what a file is (3.5, 5.2, 5.5): for the server (part 1b) and the fixtures; the manifest only reads their answers ---- */
  function engineProblem(code, detail, key) { return { code: code, detail: detail === undefined ? null : detail, occurrenceKey: key === undefined ? null : key }; }
  /** A Drive file that isn't a PNG or JPEG → its problem { code, detail } by MIME type. */
  function engineKindProblem(mimeType) {
    var m = str(mimeType).toLowerCase();
    if (m === 'application/vnd.google-apps.presentation' || m === 'application/vnd.openxmlformats-officedocument.presentationml.presentation') return { code: 'UNSUPPORTED_KIND', detail: 'slides_deck_not_converted' };
    if (/^video\//.test(m)) return { code: 'UNSUPPORTED_KIND', detail: 'video' };
    if (m === 'application/pdf') return { code: 'UNSUPPORTED_KIND', detail: 'pdf' };
    if (/^image\//.test(m)) return { code: 'UNSUPPORTED_IMAGE', detail: 'not_png_or_jpeg' };
    return { code: 'UNSUPPORTED_KIND', detail: 'other' };
  }
  /** The publisher's header check of an image's bytes (3.5; it only screens: the Engine decodes and decides). → { mimeType, width, height,
   * byteLength } or { problem: { code, detail } }. PNG: signature, IHDR, interlace 0, no acTL. JPEG: SOI, a baseline or progressive SOF, no DRI. */
  function engineImageInfo(bytes) {
    var b = bytes || [], n = b.length, u32 = function (i) { return ((b[i] << 24) >>> 0) + (b[i + 1] << 16) + (b[i + 2] << 8) + b[i + 3]; };
    var bad = function (d) { return { problem: { code: 'UNSUPPORTED_IMAGE', detail: d } }; };
    var PNG = [137, 80, 78, 71, 13, 10, 26, 10];
    if (n >= 33 && PNG.every(function (v, i) { return b[i] === v; })) {
      if (String.fromCharCode(b[12], b[13], b[14], b[15]) !== 'IHDR') return bad('not_png_or_jpeg');
      var wd = u32(16), ht = u32(20);
      if (b[28] !== 0) return bad('interlaced_png');
      for (var i = 8; i + 8 <= n;) {
        var len = u32(i), type = String.fromCharCode(b[i + 4], b[i + 5], b[i + 6], b[i + 7]);
        if (type === 'acTL') return bad('apng');
        if (type === 'IDAT' || type === 'IEND') break;
        i += 12 + len;
      }
      return engineSized({ mimeType: 'image/png', width: wd, height: ht, byteLength: n });
    }
    if (n >= 4 && b[0] === 0xFF && b[1] === 0xD8) {
      var sof = null;
      for (var j = 2; j + 4 <= n;) {
        if (b[j] !== 0xFF) return bad('not_png_or_jpeg');
        var mk = b[j + 1];
        if (mk === 0xFF) { j++; continue; }
        if (mk === 0xD8 || (mk >= 0xD0 && mk <= 0xD7) || mk === 0x01) { j += 2; continue; }
        if (mk === 0xDD) return bad('jpeg_restart_markers');
        if (mk === 0xD9 || mk === 0xDA) break;
        var sl = (b[j + 2] << 8) + b[j + 3];
        if ([0xC0, 0xC1, 0xC2].indexOf(mk) >= 0 && j + 9 <= n) sof = { height: (b[j + 5] << 8) + b[j + 6], width: (b[j + 7] << 8) + b[j + 8] };
        else if (mk >= 0xC3 && mk <= 0xCF && mk !== 0xC4 && mk !== 0xC8 && mk !== 0xCC) return bad('not_png_or_jpeg');  // lossless, hierarchical, arithmetic
        j += 2 + sl;
      }
      if (!sof) return bad('not_png_or_jpeg');
      return engineSized({ mimeType: 'image/jpeg', width: sof.width, height: sof.height, byteLength: n });
    }
    return bad('not_png_or_jpeg');
  }
  /** The per-image limits (5.6): bytes, then a side, then the pixel count. Never truncates: the image becomes that occurrence's problem. */
  function engineSized(info) {
    var L = ENGINE_LIMITS;
    if (!(info.byteLength >= 1) || info.byteLength > L.imageBytes) return { problem: { code: 'UNSUPPORTED_IMAGE', detail: 'too_large' } };
    if (!(info.width >= 1 && info.height >= 1)) return { problem: { code: 'UNSUPPORTED_IMAGE', detail: 'not_png_or_jpeg' } };
    if (info.width > L.side || info.height > L.side) return { problem: { code: 'LIMIT_EXCEEDED', detail: 'dimensions' } };
    if (info.width * info.height > L.pixels) return { problem: { code: 'LIMIT_EXCEEDED', detail: 'pixels' } };
    return info;
  }
  /** Event Files.Data's lineage (contract 1, read rule): { deckDriveId, slideObjectId, slide, slides } or null. */
  function engineLineage(data) {
    var s = str(data); if (!s || s.charAt(0) !== '{') return null;
    var o; try { o = JSON.parse(s); } catch (e) { return null; }
    var l = o && typeof o === 'object' && !Array.isArray(o) ? o[ENGINE_LINEAGE_KEY] : null;
    if (!l || typeof l !== 'object' || l.v !== 1) return null;
    var okInt = function (v) { return typeof v === 'number' && Math.floor(v) === v && v >= 1 && v <= 500; };
    if (typeof l.deckDriveId !== 'string' || !l.deckDriveId || l.deckDriveId.length > 128 || !('slideObjectId' in l) || !okInt(l.slide) || !okInt(l.slides)) return null;
    if (l.slideObjectId !== null && (typeof l.slideObjectId !== 'string' || l.slideObjectId.length > 128)) return null;
    return { deckDriveId: l.deckDriveId, slideObjectId: l.slideObjectId, slide: l.slide, slides: l.slides };
  }

  /** R-176 part 3a (contract 10): a converted deck's picture's live key, attachmentKey + ':' + slideObjectId, from the lineage Slides to pictures
   * wrote (slideshowRows), or '' (older pictures, a picture from no deck, a lineage the read rule refuses). */
  function engineLiveKey(data) {
    if (!engineLineage(data)) return '';
    var l = JSON.parse(str(data))[ENGINE_LINEAGE_KEY], a = l.attachmentKey;
    return typeof a === 'string' && /^[A-Za-z0-9_-]{1,64}$/.test(a) && typeof l.slideObjectId === 'string' && l.slideObjectId ? a + ':' + l.slideObjectId : '';
  }

  /* ---- R-176 part 3b (contract 10, his decision 7): a converted deck stays linked. The feed's timed job (gas/Drive.gs deckLiveRun_) checks each
   * linked deck's Drive version, draws it again by itself when it changed, and these rules say what changes on the button: each slide keeps its
   * row by its live key (attachmentKey:slideObjectId), a slide Google draws to the same bytes keeps its picture, and a To-do item says it happened. */
  /** What the timed job does with a group, given the deck's Drive version now: 'same' (every picture was drawn from it), 'baseline' (pictures made
   * before the app kept the version: remember it, draw nothing), or 'draw'. */
  function deckLiveNeeds(g, ver) {
    ver = str(ver); if (!/^[0-9]{1,20}$/.test(ver)) return 'same';
    if (g.rows.every(function (x) { return str(x.lin.ver) === ver; })) return 'same';
    return g.rows.some(function (x) { return !!x.lin.ver; }) ? 'draw' : 'baseline';
  }
  /** The row a slide had (by its object ID), or null. */
  function deckLiveOld(g, obj) { return g.rows.filter(function (x) { return x.lin.slideObjectId === str(obj); })[0] || null; }
  /** Can the timed job keep this slide's picture? Google drew it to the same bytes, and the row still has its file. */
  function deckLiveKeep(g, obj, sha) { var x = deckLiveOld(g, obj); return !!(x && x.lin.sha && x.lin.sha === str(sha) && str(x.row['Drive ID'])); }
  var DECK_CHANGE = function (key, before, after) { return { table: 'Event Files', key: key, before: before, after: after }; };
  /** 'baseline': each row remembers the deck's version, nothing else changes. → changes */
  function deckLiveBaseline(g, ver) {
    return g.rows.map(function (x) {
      var o = JSON.parse(str(x.row.Data)); o[ENGINE_LINEAGE_KEY].ver = str(ver);
      return DECK_CHANGE(x.key, x.row, Object.assign({}, x.row, { Data: JSON.stringify(o) }));
    });
  }
  /** The edits after the deck was drawn again. shots: [{ obj, slide, sha, id, url }] in the deck's new order (id '' = keep the old picture,
   * deckLiveKeep); ctx: { slides (the deck's count), ver, at (local 'YYYY-MM-DDTHH:MM'), name (the deck's name), keys (a new File Key per shot) }.
   * A kept slide keeps its row and tick; a changed slide keeps its row (its key) with the new picture, unticked; a new slide gets a row; a slide
   * gone from the deck loses its row. Every row says what happened (upd { at, n, m }) when anything changed, for the To-do.
   * → { changes, trash: [Drive IDs no longer on the button], rename: [{ id, name }], n, m } */
  function deckLivePlan(g, shots, ctx) {
    ctx = ctx || {}; shots = shots || [];
    var first = g.rows[0].row, seen = {}, m = 0, n = shots.length, ki = 0, changes = [], trash = [], rename = [];
    shots.forEach(function (s) { var x = deckLiveOld(g, s.obj); if (x) seen[x.key] = 1; if (!x || s.id) m++; });
    var gone = g.rows.filter(function (x) { return !seen[x.key]; }); m += gone.length;
    var link = { deck: g.deck, attach: g.attach, slides: +ctx.slides || n, ver: str(ctx.ver) };
    // bug-check: a deck past the lineage's bound (500 slides) is left as it is, never unlinked
    if (!slideLineageData(link, { obj: 'x', slide: 1 })) return { changes: [], trash: [], rename: [], n: n, m: 0, refused: true };
    var prevUpd = null; g.rows.forEach(function (x) { if (x.lin.upd && typeof x.lin.upd === 'object') prevUpd = x.lin.upd; });
    // bug-check: the row's other Data keys (Play as, piraiders.board) stay; a new slide takes the button's first row's, so the button plays as before
    var dataOf = function (s, row) {
      var d = slideLineageData(link, { obj: str(s.obj), slide: s.slide, sha: s.sha }); if (!d) return '';
      var o = boardDataObj(row.Data), l = JSON.parse(d)[ENGINE_LINEAGE_KEY];
      if (m) l.upd = { at: str(ctx.at).slice(0, 16), n: n, m: m }; else if (prevUpd) l.upd = prevUpd;  // bug-check: an update not checked yet stays on the To-do
      o[ENGINE_LINEAGE_KEY] = l; return JSON.stringify(o);
    };
    shots.forEach(function (s) {
      var x = deckLiveOld(g, s.obj), data = dataOf(s, x ? x.row : first), after;
      // bug-check: a picture he renamed keeps his name; only the app's own "<deck> slide 03" follows its slide's new number
      var name = x && !/ slide \d+$/.test(str(x.row.Name)) ? str(x.row.Name) : slidePicName(ctx.name || first.Name, s.slide, link.slides);
      if (x && !s.id) {
        after = Object.assign({}, x.row, { Name: name, Data: data });
        if (str(x.row.Name) !== name) rename.push({ id: str(x.row['Drive ID']), name: name });
      } else if (x) {
        after = Object.assign({}, x.row, { Name: name, Link: str(s.url), 'Drive ID': str(s.id), Data: data, 'On Board': false, 'Picture Info': '' });
        if (str(x.row['Drive ID'])) trash.push(str(x.row['Drive ID']));
      } else {
        after = eventFileRow({ key: (ctx.keys || [])[ki++], year: str(first['School Year']), event: str(first['Event Key']), kind: 'Board', name: name, link: s.url, driveId: s.id, now: ctx.at, button: str(first.Button) });
        after.Data = data;
      }
      if (!x || JSON.stringify(x.row) !== JSON.stringify(after)) changes.push(DECK_CHANGE(str(after['File Key']), x ? x.row : null, after));
    });
    gone.forEach(function (x) { changes.push(DECK_CHANGE(x.key, x.row, null)); if (str(x.row['Drive ID'])) trash.push(str(x.row['Drive ID'])); });
    return { changes: changes, trash: trash, rename: rename, n: n, m: m };
  }
  /** Is the group still as the timed job read it? (Checked again inside the lock before its edits are written.) */
  function deckLiveSame(a, b) { return !!a && !!b && JSON.stringify(a.rows.map(function (x) { return x.row; })) === JSON.stringify(b.rows.map(function (x) { return x.row; })); }

  /* ---- selections (contract 2, 5.1) ---- */
  /** A season button fits for the Engine as seasonButtonFits says, except that a cancelled event keeps its selections: the cancellation travels
   * as eligibility (CANCELLED), not as a removed selection (decision 3470). */
  function engineSeasonFits(M, b, ev) { return seasonButtonFits(M, b, ev.cancelled ? Object.assign({}, ev, { cancelled: false }) : ev); }
  /** The catalog's event block (catalog.schema.json events[]), without its selections. v2 (Q-073 part 7, catalog version 2 section 2.3):
   * with playbackSystems (every playback system at its venue, plus his pick when that is a playback system elsewhere) just before
   * eventBoard, which is then the game's own playback system (his pick when it is one, else the venue's NDI Playback Engine, else its
   * first system; null when it has none). */
  function engineCatalogEvent(M, ev, localOf, v2) {
    var on = eventPlaysOn(M, ev), bd = on && M.boardByKey ? M.boardByKey[on] : null;  // Q-073 part 1: no pick → its venue's board
    var out = { eventKey: ev.key, displayName: ev.name, eventDate: engineRealDate(ev.date) ? ev.date : null, eventType: ev.type, homeSchool: ev.home, venue: ev.venue,
      playbackArea: mediaVenue(ev), boardOnly: !!ev.boardOnly };
    if (v2) {
      var sys = [], had = {};  // bug-check: two Boards rows with one key list it once (the Engine sets aside an event that lists a key twice)
      eventSystems(M, ev).concat(bd && boardIsMachine(bd) ? [bd] : []).forEach(function (b) { if (!had[b.key]) { had[b.key] = 1; sys.push(b); } });
      var own = bd && boardIsMachine(bd) ? bd : sys.filter(function (b) { return boardKindOf(b.kind) === ENGINE_SYSTEM_KIND; })[0] || sys[0] || null;
      out.playbackSystems = sys.map(function (b) { return { boardKey: b.key, displayName: b.name }; });
      out.eventBoard = { boardKey: own ? own.key : null, displayName: own ? own.name : null };
    } else out.eventBoard = { boardKey: on || null, displayName: on ? (bd ? bd.name : null) : null };
    out.eligibility = engineEligibility(ev, M.now); out.timing = engineTiming(ev, localOf);
    return out;
  }
  /* ---- Q-073 part 7 (catalog version 2, agreed with the Engine Dec 4: its docs/design/EVENT_CATALOG_2.md, copied to docs/engine/) ---- */
  /* ---- Q-108 (catalog version 3, docs/engine/EVENT_CATALOG_3.md): version 2 with each selection's output, 1, 2 or 3, on the catalog entry only:
   * never in the identity, the source token, a manifest or a fingerprint, so another output prepares nothing again. ---- */
  function engineCatalogContract(version) { return version === 3 ? ENGINE_CATALOG_3 : version === 2 ? ENGINE_CATALOG_2 : ENGINE_CONTRACT.catalog; }
  /** A catalog entry with its output just after targetBoardKey. */
  function engineEntryOutput(en, n) {
    var o = {}; Object.keys(en).forEach(function (k) { if (k === 'output') return; o[k] = en[k]; if (k === 'targetBoardKey') o.output = n; });
    return o;
  }
  var ENGINE_CAPS_CONTRACT = 'piraiders-engine-capabilities/1';
  /** Section 5: a machine's capabilities file (From Engine/<installationId>/capabilities.json), text or bytes, checked against its pairing.
   * o: { installationId, key: { keyId, secret (bytes) } }. → { ok, catalogs: [contract versions], why }. A file that fails its mac, or is
   * not of the agreed shape, is ignored (ok false): the catalog stays at version 1 for that machine. */
  function engineCapsRead(v, o) {
    o = o || {}; var m; try { m = JSON.parse(engineText(v)); } catch (e) { return { ok: false, catalogs: [], why: 'not JSON' }; }
    var bad = function (why) { return { ok: false, catalogs: [], why: why }; };
    if (!m || typeof m !== 'object' || Array.isArray(m)) return bad('not an object');
    var extra = Object.keys(m).filter(function (k) { return ['contractVersion', 'installationId', 'engineVersion', 'writtenAt', 'catalogs', 'graphics', 'auth'].indexOf(k) < 0; })[0];
    if (extra) return bad('an extra field ' + extra);
    if (m.contractVersion !== ENGINE_CAPS_CONTRACT) return bad('contractVersion');
    if (m.installationId !== str(o.installationId) || !o.installationId) return bad('installationId');
    var c = m.catalogs, seen = {};
    if (!Array.isArray(c) || !c.length || c.length > 8 || !c.every(function (x) { var ok = typeof x === 'string' && /^piraiders-[a-z-]+\/[1-9][0-9]*$/.test(x) && !seen[x]; seen[x] = 1; return ok; })) return bad('catalogs');
    var a = m.auth; if (!a || typeof a !== 'object' || a.alg !== 'HMAC-SHA256' || typeof a.mac !== 'string') return bad('auth');
    if (!o.key || a.keyId !== str(o.key.keyId)) return bad('auth.keyId');
    if (a.mac !== engineReportMac(m, o.key.secret)) return bad('auth.mac');
    var out = { ok: true, catalogs: c.slice(), why: '' }, g = graphicCaps(m.graphics);  // GRAPHICS_1.md section 8: a member not of the agreed shape means no graphics
    if (g) out.graphics = g;
    return out;
  }
  var ENGINE_V2_LIMITS = { systems: 32, installationIds: 8, playbackSystems: 16 };
  /** Which deck each picture was drawn from, by the picture's Drive ID, over every Event Files row: { <picture's Drive ID>: <deck's Drive ID> }. */
  function engineDrawnFrom(rows) {
    var out = Object.create(null);
    (rows || []).forEach(function (r) { var l = r && str(r['Drive ID']) ? engineLineage(r.Data) : null; if (l) out[str(r['Drive ID'])] = l.deckDriveId; });
    return out;
  }
  /** Q-078: a slideshow's own link (or a copy of it) beside the pictures drawn from it is left out, so the set publishes complete. A picture
   * copied to another game has no lineage of its own (byEventCopyData): its deck is the one its file has on another row (drawn: engineDrawnFrom),
   * or the one it is named after ("<deck> slide 03", slidePicName), which also covers pictures made before lineage was kept. */
  function engineNoDecks(files, drawn) {
    var ids = Object.create(null), names = Object.create(null);
    files.forEach(function (f) {
      var l = engineLineage(f.row.Data), d = l ? l.deckDriveId : drawn[str(f.row['Drive ID'])];
      if (d) ids[d] = 1;
      var m = str(f.row['Drive ID']) && !slideDeckLike(f.row) ? /^(.+) slide \d{2,}$/.exec(fileText(f.name)) : null;
      if (m) names[norm(m[1])] = 1;
    });
    return files.filter(function (f) {
      if (engineLineage(f.row.Data)) return true;
      return !ids[str(f.row['Drive ID'])] && !(slideDeckLike(f.row) && names[norm(deckBase(f.name))]);
    });
  }
  /** An event button's rows in play order. A converted deck's picture is keyed by its live key (part 3a, contract 10); the File Key when it has none,
   * or when that key is already taken in the selection (a copied row: V2). */
  function engineEventRows(files) {
    var seen = {};
    return files.map(function (f) {
      var lk = engineLiveKey(f.row.Data), k = lk && !seen[lk] ? lk : f.key;  // at most 64 + 1 + 128 = 193, inside the 200 bound
      seen[k] = 1;
      return { occurrenceKey: k, fileKey: f.key, sourceName: f.name, lineage: engineLineage(f.row.Data), driveId: str(f.row['Drive ID']), link: str(f.row.Link) };
    });
  }
  /** Q-069: the installations that run the Engine: those with an applied Engine heartbeat in the Engine Reports rows (a courier's
   * courier_heartbeat doesn't count; one machine may run both). */
  function engineHeardIds(rows) { return Object.keys(engineReportStatus(rows || [], {}).heard).sort(); }
  /** Every selection of the active school year (2.1–2.3), before any bytes are read. o: { localOf(ms) → local 'YYYY-MM-DDTHH:MM…',
   * boards (Q-069: engineServedBoards'; null or absent = every board) }.
   * → { schoolYear, events: [{ eventKey, event (the catalog block), selections }], omitted: [eventKey] (over 14 days ago: never tombstoned, 5.4),
   *    refused: [{ eventKey, selectionId, why }] (over a label, name or count bound: the publisher logs it and publishes the rest) }.
   * A selection: { selectionId, identityTuple, origin, event, board, button, sourceTicks, rows: [{ occurrenceKey, fileKey, sourceName, lineage,
   * driveId, link }], unresolved, output (Q-108: 1, 2 or 3; only version 3 sends it), labelShared }. Rows are in the order he sees on the Board tab (natural by name, then File Key; decision 3467). */
  function engineSelections(M, o) {
    o = o || {}; var localOf = o.localOf, L = ENGINE_LIMITS, year = M.year, out = { schoolYear: year, events: [], omitted: [], refused: [] }, served = Array.isArray(o.boards) ? o.boards : null;
    // Q-073 part 7: o.plan (engineCatalogPlan's) at version 2 or 3: each media on the Engine systems it plays on, the group rules too; no served filter
    var v2 = !!(o.plan && o.plan.version >= 2), engKeys = v2 ? (o.plan.systems || []).map(function (s) { return s.systemKey; }) : [], rules = v2 ? byEventRuleList(M) : [], drawn = engineDrawnFrom((M.db || {})['Event Files']);
    if (v2) { out.version = o.plan.version; served = null; }
    var all = (M.events || []).concat(M.boardEvents || []).filter(function (ev) { return !ev.old; })
      .sort(function (a, b) { return (a.startDT || a.date).localeCompare(b.startDT || b.date) || a.key.localeCompare(b.key); });
    var now = str(M.now).slice(0, 16);
    all.forEach(function (ev) {
      var fin = engineFinish(ev);
      if (fin && addDays(fin.slice(0, 10), ENGINE_KEEP_DAYS) + fin.slice(10) <= now) { out.omitted.push(ev.key); return; }
      var cat = engineCatalogEvent(M, ev, localOf, v2), evBlock = { eventKey: cat.eventKey, displayName: cat.displayName, eventDate: cat.eventDate, eligibility: cat.eligibility, timing: cat.timing };
      if (!ev.key || ev.key.length > L.key || [cat.displayName, cat.eventType, cat.homeSchool, cat.venue, cat.eventBoard.displayName || ''].some(function (x) { return x.length > L.label; }) || (cat.eventBoard.boardKey || '').length > L.key) { out.refused.push({ eventKey: ev.key, selectionId: null, why: 'event key or name over its bound' }); return; }
      if (v2 && (cat.playbackSystems.length > ENGINE_V2_LIMITS.playbackSystems || cat.playbackSystems.some(function (p) { return p.boardKey.length > L.key || str(p.displayName).length > L.label; }))) { out.refused.push({ eventKey: ev.key, selectionId: null, why: 'over ' + ENGINE_V2_LIMITS.playbackSystems + ' playback systems, or a key or name over its bound' }); return; }
      var sels = [], vids = [], target = eventPlaysOn(M, ev), bd = target && M.boardByKey ? M.boardByKey[target] : null;
      var nameOf = function (k) { var b = k && M.boardByKey ? M.boardByKey[k] : null; return k ? (b ? b.name : null) : null; };
      // v2 (section 2.4): an event's own media goes to each Engine system it plays on (mediaPlaysOn: what he dragged, else the defaults by
      // kind); only an event with no playback system at all keeps version 1's unresolved form (no target).
      var targetsOf = function (files) {
        if (!v2) return [target];
        if (!cat.playbackSystems.length) return [''];  // the identity's target is '' when unresolved (selection.schema.json), the entry's null
        return mediaPlaysOn(M, ev, { files: files }).keys.filter(function (k, i, all) { return engKeys.indexOf(k) >= 0 && all.indexOf(k) === i; });
      };
      // Event buttons: Kind Board rows grouped by normalized label (Button, else the file's Name).
      var groups = [], byLabel = {};
      eventFiles(M, ev).filter(function (f) { return f.kind === 'Board'; }).forEach(function (f) {
        var label = str(f.row.Button) || f.name, k = norm(label);
        if (!k) return;
        var g = byLabel[k]; if (!g) { g = byLabel[k] = { label: label, norm: k, files: [] }; groups.push(g); }
        g.files.push(f);
      });
      // v2: the group rules that reach this game (byEventItems: a piece the game has itself wins), as one more button each
      // Review fix 2 (#8): which rule keeps a name is boardRuleTake's, the one decision the courier and the Board line share; every own
      // name counts here (the Engine groups a game's media by name before it looks where each plays)
      if (v2 && cat.playbackSystems.length) boardRuleTake(M, ev, rules, byLabel).forEach(function (t) {
        var x = t.x, k = t.norm; if (!k) return;
        if (t.why) { out.refused.push({ eventKey: ev.key, selectionId: null, why: t.why === 'own' ? 'a group rule’s media has the name of this game’s own' : 'two group rules’ media have one name on this game' }); return; }
        byLabel[k] = { label: x.label, norm: k, files: x.files.slice(), rule: true }; groups.push(byLabel[k]);
      });
      groups.forEach(function (g) {
        var targets = targetsOf(g.files), all = g.files;
        g.files = engineNoDecks(g.files, drawn);
        g.files.sort(function (x, y) { return x.name.localeCompare(y.name, undefined, { numeric: true }) || x.key.localeCompare(y.key); });
        var movie = v2 && cat.playbackSystems.length && mediaKindIn(M, { files: all }) === 'video' ? videoPlayOf(all) : null;
        targets.forEach(function (tk) {
          var tuple = [year, ev.key, tk, 'event', g.norm];
          if (movie) { vids.push({ videoId: videoId(tuple), systemKey: tk, label: g.label, output: mediaOutput(all, tk), end: movie.end, sound: movie.sound, driveId: str(all[0].row['Drive ID']) }); return; }  // VIDEOS_1.md: in a list of their own
          sels.push({ selectionId: engineSelectionId(tuple), identityTuple: tuple, origin: 'event', event: evBlock,
            board: { boardKey: tk || null, displayName: tk ? (v2 ? nameOf(tk) : bd ? bd.name : null) : null },
            button: { origin: 'event', displayLabel: g.label, normalizedLabel: g.norm, templateButtonKey: null },
            sourceTicks: { onBoardAll: g.files.every(function (f) { return bool(f.row['On Board']); }), eventBoardLoaded: !!ev.boardLoaded, loadedForYear: null },
            unresolved: !tk, output: tk && engKeys.indexOf(tk) >= 0 ? mediaOutput(all, tk) : 1,
            rows: engineEventRows(g.files) });
        });
      });
      // Season buttons: one selection per fitting button on its own board (never Events.Board; 2.3).
      // v2: on each Engine system that is its board or serves it (section 4: a machine keeps only what targets its own systems); none: not sent.
      (M.boardButtons || []).filter(function (b) { return b.board && engineSeasonFits(M, b, ev); }).forEach(function (b) {
        var movie = v2 && mediaKindIn(M, { files: [{ key: b.key, name: b.name || b.label, driveId: b.driveId, row: b.row }] }) === 'video';
        var dak = movie && playbackLoaders(M, b.board).some(function (s) { return boardKindOf(s.kind) === 'Daktronics Playback'; });  // it plays there
        (v2 ? engKeys.filter(function (k) { return k === b.board || !dak && boardServes(M, k).indexOf(b.board) >= 0; }) : [b.board]).forEach(function (tk) {
        if (movie) { vids.push({ videoId: videoId([year, ev.key, tk, 'season', b.key]), systemKey: tk, label: b.label, output: 1, end: 'black', sound: true, driveId: b.driveId }); return; }
        var tuple = [year, ev.key, tk, 'season', b.key], sb = M.boardByKey[tk];
        sels.push({ selectionId: engineSelectionId(tuple), identityTuple: tuple, origin: 'season', event: evBlock,
          board: { boardKey: tk, displayName: sb ? sb.name : null },
          button: { origin: 'season', displayLabel: b.label, normalizedLabel: norm(b.label), templateButtonKey: b.key },
          sourceTicks: { onBoardAll: null, eventBoardLoaded: !!ev.boardLoaded, loadedForYear: b.loadedFor === year },
          unresolved: false, output: 1,
          rows: b.driveId || str(b.row.Link) ? [{ occurrenceKey: b.key, fileKey: null, sourceName: b.name || b.label, lineage: null, driveId: b.driveId, link: str(b.row.Link) }] : [] });
        });
      });
      // Q-069: only the boards a paired Engine machine's row serves (o.boards; null = every board). An event with nothing left for the Engine
      // isn't listed, unless it is on a board the Engine serves (Game day shows the stadium's events). Never by a file's kind.
      if (served) {
        sels = sels.filter(function (s) { return served.indexOf(s.board.boardKey || '') >= 0; });
        if (!sels.length && served.indexOf(target) < 0) return;
      }
      var counts = {}; sels.forEach(function (s) { counts[s.button.normalizedLabel] = (counts[s.button.normalizedLabel] || 0) + 1; });
      var seen = {};
      sels = sels.filter(function (s) {
        s.labelShared = counts[s.button.normalizedLabel] > 1;
        if (seen[s.selectionId] && JSON.stringify(seen[s.selectionId]) !== JSON.stringify(s.identityTuple)) throw new Error('selectionId collision: ' + s.selectionId);  // 2.4
        seen[s.selectionId] = s.identityTuple;
        var tooLong = s.button.displayLabel.length > L.label || s.button.normalizedLabel.length > L.label || s.identityTuple[4].length > L.label || (s.board.boardKey || '').length > L.key || (s.button.templateButtonKey || '').length > L.key ||
          (s.board.displayName || '').length > L.label || s.rows.some(function (r) { return r.sourceName.length > L.name || r.occurrenceKey.length > L.label || (r.fileKey || '').length > L.key; });
        if (tooLong) out.refused.push({ eventKey: ev.key, selectionId: s.selectionId, why: 'a label, key or name over its bound' });
        return !tooLong;
      });
      sels.sort(function (a, b) { return (a.origin === b.origin ? 0 : a.origin === 'event' ? -1 : 1) || str(a.identityTuple[2]).localeCompare(str(b.identityTuple[2])) || a.button.normalizedLabel.localeCompare(b.button.normalizedLabel) || a.selectionId.localeCompare(b.selectionId); });
      if (sels.length > L.selectionsPerEvent) { out.refused.push({ eventKey: ev.key, selectionId: null, why: 'over ' + L.selectionsPerEvent + ' selections' }); return; }
      vids = vids.filter(function (v) { return v.label.length <= L.label && v.systemKey.length <= L.key; });
      out.events.push({ eventKey: ev.key, event: cat, selections: sels, videos: vids });
    });
    if (out.events.length > L.events) throw new Error('over ' + L.events + ' events: the previous catalog stays');
    return out;
  }

  /* ---- manifests, fingerprints, current and catalog (contract 4, 5) ---- */
  /** playbackFingerprint (4.5): what plays, in order. */
  function enginePlaybackFp(m) {
    var sha = {}; (m.assets || []).forEach(function (a) { sha[a.assetKey] = a.sha256; });
    return engineSha256(engineJcs({ state: m.manifestState, occurrences: (m.occurrences || []).map(function (oc) {
      return [oc.occurrenceKey, oc.assetKey ? sha[oc.assetKey] || null : null, oc.problem ? oc.problem.code : null]; }) }));
  }
  /** metadataFingerprint (4.5): the manifest without generation, generationSequence, generatedAt and both fingerprints. */
  function engineMetadataFp(m) {
    var c = {}; Object.keys(m).forEach(function (k) { if (['generation', 'generationSequence', 'generatedAt', 'playbackFingerprint', 'metadataFingerprint'].indexOf(k) < 0) c[k] = m[k]; });
    return engineSha256(engineJcs(c));
  }
  /** The generation name (4.6): e<epoch>-g<10 digits>-<first 12 hex of metadataFingerprint>. */
  function engineGeneration(epoch, seq, metaFp) { return 'e' + epoch + '-g' + pad(seq, 10) + '-' + str(metaFp).slice(0, 12); }
  function engineManifestPath(selectionId, generation) { return 'selections/' + selectionId + '/generations/' + generation + '/manifest.json'; }
  /** One manifest (selection.schema.json). sel: from engineSelections (or a tombstone's previous manifest, with ctx.removed). ctx: { feedId, epoch,
   * generationSequence, generatedAt, assets: { <row Drive ID>: { originalDriveId, viaShortcutId, sourceRevision, mimeType, byteLength, sha256,
   * width, height } or { problem: { code, detail } } } (the server's ledger in part 1b; made-up bytes in the fixtures), removed }. A Drive ID the
   * table doesn't know is MISSING_FILE/not_found; a row with only a link is UNSUPPORTED_KIND/link and is never fetched (5.5). */
  function engineManifest(sel, ctx) {
    ctx = ctx || {}; var L = ENGINE_LIMITS, table = ctx.assets || {}, assets = [], byId = {}, occ = [], probs = [];
    if (!ctx.removed) (sel.rows || []).forEach(function (r, i) {
      var o = { position: i + 1, occurrenceKey: r.occurrenceKey, fileKey: r.fileKey, assetKey: null, problem: null, sourceName: r.sourceName, lineage: r.lineage || null }, p = null;
      if (sel.unresolved) p = { code: 'BOARD_UNRESOLVED', detail: null };
      else if (!r.driveId) p = r.link ? { code: 'UNSUPPORTED_KIND', detail: 'link' } : { code: 'MISSING_FILE', detail: 'no_drive_id' };
      else {
        var info = table[r.driveId];
        if (!info) p = { code: 'MISSING_FILE', detail: 'not_found' };
        else if (info.problem) p = { code: info.problem.code, detail: info.problem.detail === undefined ? null : info.problem.detail };
        else {
          var sized = engineSized({ mimeType: info.mimeType, width: info.width, height: info.height, byteLength: info.byteLength });
          if (sized.problem) p = sized.problem;
          else if (['image/png', 'image/jpeg'].indexOf(info.mimeType) < 0) p = { code: 'UNSUPPORTED_IMAGE', detail: 'not_png_or_jpeg' };
          else {
            var k = str(info.originalDriveId || r.driveId) + '|' + str(info.viaShortcutId);
            if (!byId[k]) {
              byId[k] = 'a' + (assets.length + 1);
              assets.push({ assetKey: byId[k], originalDriveId: str(info.originalDriveId || r.driveId), viaShortcutId: info.viaShortcutId || null,
                sourceRevision: { md5: (info.sourceRevision || {}).md5 || null, size: (info.sourceRevision || {}).size === undefined ? null : info.sourceRevision.size,
                  modifiedTime: (info.sourceRevision || {}).modifiedTime || null, headRevisionId: (info.sourceRevision || {}).headRevisionId || null },
                mimeType: info.mimeType, deliveryPath: 'assets/' + info.sha256 + (info.mimeType === 'image/png' ? '.png' : '.jpg'), byteLength: info.byteLength,
                sha256: info.sha256, width: info.width, height: info.height });
            }
            o.assetKey = byId[k];
          }
        }
      }
      if (p) { o.problem = engineProblem(p.code, p.detail, r.occurrenceKey); if (!sel.unresolved) probs.push(engineProblem(p.code, p.detail, r.occurrenceKey)); }
      occ.push(o);
    });
    var state = ctx.removed ? 'removed' : !occ.length ? 'empty' : occ.some(function (x) { return x.problem; }) ? 'incomplete' : 'complete';
    if (sel.unresolved && occ.length) probs = [engineProblem('BOARD_UNRESOLVED', null, null)];
    // A selection over a limit is the bounded diagnostic (0.3.1): never truncated.
    var bytes = 0, seenSha = {}; assets.forEach(function (a) { if (!seenSha[a.sha256]) { seenSha[a.sha256] = 1; bytes += a.byteLength; } });
    var over = occ.length > L.occurrences ? ['occurrences', occ.length, L.occurrences] : assets.length > L.assets ? ['assets', assets.length, L.assets] : bytes > L.totalBytes ? ['total_bytes', bytes, L.totalBytes] : null;
    if (over) { state = 'incomplete'; occ = []; assets = []; probs = [{ code: 'LIMIT_EXCEEDED', detail: over[0], occurrenceKey: null, observed: over[1], limit: over[2] }]; }
    var m = { contractVersion: ENGINE_CONTRACT.selection, feedId: ctx.feedId, epoch: ctx.epoch, selectionId: sel.selectionId, identityTuple: sel.identityTuple.slice(),
      generation: '', generationSequence: ctx.generationSequence, generatedAt: ctx.generatedAt, manifestState: state, problems: probs, schoolYear: sel.identityTuple[0],
      event: sel.event, board: sel.board, button: sel.button, sourceTicks: sel.sourceTicks, occurrences: occ, assets: assets, playbackFingerprint: '', metadataFingerprint: '' };
    m.playbackFingerprint = enginePlaybackFp(m);
    m.metadataFingerprint = engineMetadataFp(m);
    m.generation = engineGeneration(ctx.epoch, ctx.generationSequence, m.metadataFingerprint);
    return m;
  }
  /** A removed generation (5.4) from the selection's last manifest: the same event, board, button and ticks; nothing to play. */
  function engineTombstone(prev, ctx) {
    var sel = { selectionId: prev.selectionId, identityTuple: prev.identityTuple, event: prev.event, board: prev.board, button: prev.button, sourceTicks: prev.sourceTicks, rows: [] };
    return engineManifest(sel, Object.assign({}, ctx, { removed: true }));
  }
  /** Do two manifests differ enough to publish a new generation (4.5)? Either fingerprint. */
  function engineChanged(prev, next) { return !prev || prev.playbackFingerprint !== next.playbackFingerprint || prev.metadataFingerprint !== next.metadataFingerprint; }
  /** current.json (current.schema.json): the complete pinned descriptor (4.7). manifestSha256: SHA-256 of the manifest's delivered bytes. */
  function engineCurrent(m, manifestSha256) {
    return { contractVersion: ENGINE_CONTRACT.current, feedId: m.feedId, epoch: m.epoch, selectionId: m.selectionId, identityTuple: m.identityTuple, generation: m.generation,
      generationSequence: m.generationSequence, manifestPath: engineManifestPath(m.selectionId, m.generation), manifestSha256: manifestSha256,
      playbackFingerprint: m.playbackFingerprint, metadataFingerprint: m.metadataFingerprint, manifestState: m.manifestState };
  }
  /** A catalog selection entry from a committed manifest (feedId and epoch are the catalog root's, 4.7). */
  function engineCatalogEntry(m, manifestSha256, labelShared) {
    return { selectionId: m.selectionId, identityTuple: m.identityTuple, origin: m.button.origin, targetBoardKey: m.board.boardKey, displayLabel: m.button.displayLabel,
      templateButtonKey: m.button.templateButtonKey, labelShared: !!labelShared, generation: m.generation, generationSequence: m.generationSequence,
      manifestPath: engineManifestPath(m.selectionId, m.generation), manifestSha256: manifestSha256, playbackFingerprint: m.playbackFingerprint,
      occurrenceCount: m.occurrences.length, manifestState: m.manifestState, metadataFingerprint: m.metadataFingerprint };
  }
  /** catalog.json (catalog.schema.json). sels: engineSelections' result. ctx: { feedId, epoch, catalogSequence, generatedAt, sourceVersion,
   * entries: { <selectionId>: a committed entry (engineCatalogEntry) }, tombstones: [{ eventKey, event (catalog block, when the event is gone),
   * entry (its removed generation), removedAt (local 'YYYY-MM-DDTHH:MM') }], now }. A selection with no committed entry yet isn't listed;
   * a tombstone is listed for 14 days, then omitted (5.4); an event-origin entry whose board isn't the event's board now is left out, and
   * ctx.leftOut(n), when given, gets how many (Q-068). Over its bounds it throws, and the previous catalog stays (5.6). */
  function engineCatalog(sels, ctx) {
    ctx = ctx || {}; var entries = ctx.entries || {}, now = str(ctx.now).slice(0, 16), byKey = {}, events = [];
    // Q-073 part 7: ctx.plan at version 2 or 3 (section 2): systems, each event's playbackSystems, and the membership rule of 2.4. The selections
    // must be built for the same version (engineSelections' plan); an event block of the other version (a tombstone's) is brought to this one.
    var version = (ctx.plan && ctx.plan.version) || 1, v2 = version >= 2, engKeys = v2 ? (ctx.plan.systems || []).map(function (s) { return s.systemKey; }) : [];
    if (version !== (sels.version || 1)) throw new Error('the selections are of the other catalog version');
    var entry = function (en, shared, n) { en = Object.assign({}, en, { labelShared: shared }); return version === 3 ? engineEntryOutput(en, n) : en; };
    var block = function (ev) {
      var b = {}; Object.keys(ev).forEach(function (k) {
        if (k === 'playbackSystems') return;
        if (k === 'eventBoard' && v2) b.playbackSystems = Array.isArray(ev.playbackSystems) ? ev.playbackSystems.slice() : ev.eventBoard && ev.eventBoard.boardKey ? [{ boardKey: ev.eventBoard.boardKey, displayName: ev.eventBoard.displayName }] : [];
        b[k] = ev[k];
      });
      return b;
    };
    (sels.events || []).forEach(function (e) {
      var ce = Object.assign(block(e.event), { selections: [] }); byKey[e.eventKey] = ce; events.push(ce);
      e.selections.forEach(function (s) { var en = entries[s.selectionId]; if (en) ce.selections.push(entry(en, !!s.labelShared, s.output || 1)); });
    });
    (ctx.tombstones || []).forEach(function (t) {
      if (!t || !t.entry || addDays(str(t.removedAt).slice(0, 10), ENGINE_KEEP_DAYS) + str(t.removedAt).slice(10, 16) <= now) return;
      if ((sels.omitted || []).indexOf(t.eventKey) >= 0) return;
      var ce = byKey[t.eventKey];
      if (!ce) { if (!t.event) return; ce = byKey[t.eventKey] = Object.assign(block(t.event), { selections: [] }); events.push(ce); }
      if (!ce.selections.some(function (x) { return x.selectionId === t.entry.selectionId; })) ce.selections.push(entry(t.entry, false, 1));
    });
    // Q-068: an event-origin entry is listed only while its board is the event's board now (5.4). One made before the board was set or
    // changed (its tombstone) would fail the Engine's receipt check for the whole catalog. Its manifest and current.json stay on Drive.
    var leftOut = 0;
    events.forEach(function (ce) {
      var bk = (ce.eventBoard && ce.eventBoard.boardKey) || null;
      // v2 (2.4, 3): an event-origin entry on one of its event's playback systems (null only while it has none), a season one on its own
      // system; either way only Engine systems (or null) are sent: a Daktronics system's media goes to the courier's lists.
      var keys = v2 ? ce.playbackSystems.map(function (p) { return p.boardKey; }) : null;
      ce.selections = ce.selections.filter(function (s) {
        var t = s.targetBoardKey || null, ok;
        if (!v2) ok = s.origin !== 'event' || t === bk;
        else ok = (t === null ? s.origin === 'event' && !keys.length : engKeys.indexOf(t) >= 0) && (s.origin !== 'event' || t === null || keys.indexOf(t) >= 0);
        if (!ok) leftOut++; return ok;
      });
    });
    if (typeof ctx.leftOut === 'function') ctx.leftOut(leftOut);
    events.forEach(function (ce) { if (ce.selections.length > ENGINE_LIMITS.selectionsPerEvent) throw new Error('over ' + ENGINE_LIMITS.selectionsPerEvent + ' selections at ' + ce.eventKey); });
    if (events.length > ENGINE_LIMITS.events) throw new Error('over ' + ENGINE_LIMITS.events + ' events');
    var nSel = events.reduce(function (a, ce) { return a + ce.selections.length; }, 0);
    if (nSel > ENGINE_LIMITS.catalogSelections) throw new Error('over ' + ENGINE_LIMITS.catalogSelections + ' selections in one catalog: the previous catalog stays');
    var cat = { contractVersion: engineCatalogContract(version), feedId: ctx.feedId, epoch: ctx.epoch, catalogSequence: ctx.catalogSequence, generatedAt: ctx.generatedAt,
      sourceVersion: ctx.sourceVersion || VERSION, schoolYear: sels.schoolYear, events: events };
    if (v2) {
      var sys = (ctx.plan.systems || []).map(function (s) { return { systemKey: s.systemKey, displayName: s.displayName, installationIds: s.installationIds.slice() }; });
      if (sys.length > ENGINE_V2_LIMITS.systems) throw new Error('over ' + ENGINE_V2_LIMITS.systems + ' NDI Playback Engine systems');
      if (sys.some(function (s) { return s.systemKey.length > ENGINE_LIMITS.key || str(s.displayName).length > ENGINE_LIMITS.label || s.installationIds.length > ENGINE_V2_LIMITS.installationIds; })) throw new Error('an NDI Playback Engine system’s key or name over its bound');
      cat = { contractVersion: cat.contractVersion, feedId: cat.feedId, epoch: cat.epoch, catalogSequence: cat.catalogSequence, generatedAt: cat.generatedAt, sourceVersion: cat.sourceVersion,
        schoolYear: cat.schoolYear, systems: sys, events: events };
    }
    if (engineUtf8(engineJson(cat)).length > ENGINE_LIMITS.catalogBytes) throw new Error('catalog over ' + ENGINE_LIMITS.catalogBytes + ' bytes');
    return cat;
  }
  /** feed.json (feed.schema.json, 4.1). */
  function engineFeed(feedId, epoch, createdAt) { return { contractVersion: ENGINE_CONTRACT.feed, feedId: feedId, epoch: epoch, createdAt: createdAt, publisher: 'PiRaiders Scheduler' }; }

  /* ---- the fenced commit model (contract 4.2, 4.3, 4.6, 4.6a; R-176 part 1a.2) ----
   * Pure functions over a plain publisher state. Part 1b maps it onto Script Properties, the script lock and Drive; the fixture generator (1a.3)
   * plays takeovers, crashes and races on it. A function that changes something returns { ok, st: a new state, … } and never changes the state
   * it was given. Those that 4.2 runs "inside the script lock" assume their caller holds it (decision 3521).
   * st: { lease: { owner, fence, expiresAt (ms) } | null, props: counters (Script Properties), dirty: { <eventKey>: version }, dirtyCounter,
   *   tree: { <path under To Engine>: text or bytes } (the journal is the file .publisher/highwater.json in it), trashed: [path], log: [{ what, … }] }
   * counters: { epoch, fence, catalogSequence, generationSequence: { <selectionId>: n } } */
  var ENGINE_LEASE_MS = 300000, ENGINE_SEQ_MAX = 9999999999, ENGINE_JOURNAL = '.publisher/highwater.json';
  var ENGINE_RE = {
    sel: /^sel_[0-9a-f]{32}$/, gen: /^e([1-9][0-9]*)-g([0-9]{10})-([0-9a-f]{12})$/,
    current: /^selections\/(sel_[0-9a-f]{32})\/current\.json$/,
    manifest: /^selections\/(sel_[0-9a-f]{32})\/generations\/(e[1-9][0-9]*-g[0-9]{10}-[0-9a-f]{12})\/manifest\.json$/,
    genDir: /^selections\/(sel_[0-9a-f]{32})\/generations\/e([1-9][0-9]*)-g([0-9]{10})-[0-9a-f]{12}\//,
    asset: /^assets\/([0-9a-f]{64})\.(png|jpg)$/, dup: /^assets\/([0-9a-f]{64}) \(\d+\)\.(png|jpg)$/
  };
  /** UTF-8 bytes → text (the reverse of engineUtf8; a JSON file may arrive as bytes). */
  function engineText(v) {
    if (typeof v === 'string') return v;
    var s = '', b = v || [], i = 0;
    while (i < b.length) {
      var c = b[i++], cp;
      if (c < 0x80) cp = c;
      else if (c < 0xE0) cp = ((c & 31) << 6) | (b[i++] & 63);
      else if (c < 0xF0) { cp = (c & 15) << 12; cp |= (b[i++] & 63) << 6; cp |= b[i++] & 63; }
      else { cp = (c & 7) << 18; cp |= (b[i++] & 63) << 12; cp |= (b[i++] & 63) << 6; cp |= b[i++] & 63; }
      if (cp > 0xFFFF) { cp -= 0x10000; s += String.fromCharCode(0xD800 + (cp >> 10), 0xDC00 + (cp & 1023)); } else s += String.fromCharCode(cp);
    }
    return s;
  }
  function engineHas(o, k) { return !!o && Object.prototype.hasOwnProperty.call(o, k); }
  function engineCounters(c) {
    c = c || {}; var g = {}, src = c.generationSequence || {};
    Object.keys(src).forEach(function (k) { g[k] = +src[k] || 0; });
    var out = { epoch: +c.epoch || 0, fence: +c.fence || 0, catalogSequence: +c.catalogSequence || 0, generationSequence: g }, x = c.graphicsGeneration || {};
    // GRAPHICS_1.md 5.4 and 6: counted beside the others, only once graphics were published
    if (Object.keys(x).length) { out.graphicsGeneration = {}; Object.keys(x).forEach(function (k) { out.graphicsGeneration[k] = +x[k] || 0; }); }
    if (+c.graphicsCatalogSequence) out.graphicsCatalogSequence = +c.graphicsCatalogSequence;
    if (+c.videosSequence) out.videosSequence = +c.videosSequence;  // VIDEOS_1.md section 3
    return out;
  }
  /** Max-merge (4.6a): a value can go up, never down. */
  function engineMaxMerge(a, b) {
    a = engineCounters(a); b = engineCounters(b); var g = Object.assign({}, a.generationSequence);
    Object.keys(b.generationSequence).forEach(function (k) { g[k] = Math.max(g[k] || 0, b.generationSequence[k]); });
    var x = Object.assign({}, a.graphicsGeneration), y = b.graphicsGeneration || {}; Object.keys(y).forEach(function (k) { x[k] = Math.max(x[k] || 0, y[k]); });
    return engineCounters({ epoch: Math.max(a.epoch, b.epoch), fence: Math.max(a.fence, b.fence), catalogSequence: Math.max(a.catalogSequence, b.catalogSequence), generationSequence: g,
      graphicsGeneration: x, graphicsCatalogSequence: Math.max(a.graphicsCatalogSequence || 0, b.graphicsCatalogSequence || 0), videosSequence: Math.max(a.videosSequence || 0, b.videosSequence || 0) });
  }
  /** A copy of a publisher state, deep enough that changing the copy never changes the original. */
  function engineState(st) {
    st = st || {};
    return { lease: st.lease ? Object.assign({}, st.lease) : null, props: engineCounters(st.props), dirty: Object.assign({}, st.dirty),
      dirtyCounter: +st.dirtyCounter || 0, tree: Object.assign({}, st.tree), trashed: (st.trashed || []).slice(), log: (st.log || []).slice() };
  }
  function engineReadJson(tree, p) {
    if (!engineHas(tree, p)) return null;
    try { var d = JSON.parse(engineText(tree[p])); return d && typeof d === 'object' ? d : null; } catch (e) { return null; }
  }
  function engineJournal(st) { return engineCounters(engineReadJson(st.tree, ENGINE_JOURNAL)); }
  /** Raise the counters in Script Properties and the journal together (journal before use, 4.6). */
  function engineBump(s, up) {
    s.props = engineMaxMerge(s.props, up);
    s.tree[ENGINE_JOURNAL] = engineJson(engineMaxMerge(engineJournal(s), up));
  }
  /** feed.json's epoch now (0 when there is none). */
  function engineFeedEpoch(st) { var f = engineReadJson(st.tree, 'feed.json'); return f ? +f.epoch || 0 : 0; }
  /** 4.6 recovery: each counter is the max of Script Properties, the journal, every generation folder that exists (a manifest written just
   * before a crash still counts), every current.json and catalog.json, and feed.json's epoch. The next number is that + 1. */
  function engineRecover(st) {
    var tree = st.tree || {}, c = engineMaxMerge(st.props, engineJournal(st));
    var up = function (id, x) { var g = c.graphicsGeneration = c.graphicsGeneration || {}; g[id] = Math.max(g[id] || 0, +x.generationSequence || 0); c.epoch = Math.max(c.epoch, +x.epoch || 0); };
    Object.keys(tree).forEach(function (p) {
      var m = ENGINE_RE.genDir.exec(p), d;
      if (m) { c.generationSequence[m[1]] = Math.max(c.generationSequence[m[1]] || 0, +m[3]); c.epoch = Math.max(c.epoch, +m[2]); return; }
      m = ENGINE_RE.current.exec(p);
      if (m) { d = engineReadJson(tree, p); if (d) { c.generationSequence[m[1]] = Math.max(c.generationSequence[m[1]] || 0, +d.generationSequence || 0); c.epoch = Math.max(c.epoch, +d.epoch || 0); } return; }
      if (p === 'catalog.json') {
        d = engineReadJson(tree, p); if (!d) return;
        c.catalogSequence = Math.max(c.catalogSequence, +d.catalogSequence || 0); c.epoch = Math.max(c.epoch, +d.epoch || 0);
        (d.events || []).forEach(function (e) { (e.selections || []).forEach(function (x) {
          if (ENGINE_RE.sel.test(str(x.selectionId))) c.generationSequence[x.selectionId] = Math.max(c.generationSequence[x.selectionId] || 0, +x.generationSequence || 0); }); });
      }
      if (p === 'feed.json') { d = engineReadJson(tree, p); if (d) c.epoch = Math.max(c.epoch, +d.epoch || 0); }
      m = /^graphics\/lineups\/(gfx_[0-9a-f]{32})\/(?:current\.json$|generations\/e([1-9][0-9]*)-g([0-9]{10})-[0-9a-f]{12}\/)/.exec(p);
      if (m) { d = m[3] ? { epoch: +m[2], generationSequence: +m[3] } : engineReadJson(tree, p) || {}; up(m[1], d); }
      if (p === 'graphics/catalog.json' && (d = engineReadJson(tree, p))) {
        c.graphicsCatalogSequence = Math.max(c.graphicsCatalogSequence || 0, +d.graphicsCatalogSequence || 0); c.epoch = Math.max(c.epoch, +d.epoch || 0);
        (d.events || []).forEach(function (e) { (e.lineups || []).forEach(function (x) { if (/^gfx_[0-9a-f]{32}$/.test(str(x.lineupId))) up(x.lineupId, x); }); });
      }
      if (p === 'videos/catalog.json' && (d = engineReadJson(tree, p))) { c.videosSequence = Math.max(c.videosSequence || 0, +d.videosSequence || 0); c.epoch = Math.max(c.epoch, +d.epoch || 0); }
    });
    return engineCounters(c);
  }
  function engineOwns(s, owner, fence) { return !!s.lease && s.lease.owner === owner && +s.lease.fence === +fence; }
  function engineRefuse(s, what, o) { s.log.push({ what: 'refused', step: what, owner: o.owner, fence: o.fence }); return { ok: false, st: s, why: 'not the lease holder' }; }
  /** 4.2 step 1: take the lease if it is free or expired (5 minutes). fence = the highest ever + 1, never reused. o: { owner, now (ms) }. */
  function engineLeaseTake(st, o) {
    var s = engineState(st), now = +o.now, l = s.lease;
    if (l && l.owner !== o.owner && +l.expiresAt > now) return { ok: false, st: s, why: 'held' };
    var fence = Math.max(l ? +l.fence : 0, engineRecover(s).fence) + 1;
    s.lease = { owner: o.owner, fence: fence, expiresAt: now + ENGINE_LEASE_MS };
    engineBump(s, { fence: fence });
    s.log.push({ what: l && l.owner !== o.owner ? 'takeover' : 'lease', owner: o.owner, fence: fence });
    return { ok: true, st: s, lease: Object.assign({}, s.lease) };
  }
  /** Renew (every 60 s) only while owner and fence still match. */
  function engineLeaseRenew(st, o) {
    var s = engineState(st);
    if (!engineOwns(s, o.owner, o.fence)) return engineRefuse(s, 'renew', o);
    s.lease.expiresAt = +o.now + ENGINE_LEASE_MS;
    return { ok: true, st: s, lease: Object.assign({}, s.lease) };
  }
  /** 4.2 step 4 / 4.6a: reserve the next generationSequence of a selection (o.selectionId) or the next catalogSequence (o.catalog),
   * or a graphics lineup's (o.lineupId) or the graphics catalog's (o.graphicsCatalog) or the videos list's (o.videos), after
   * checking the lease's owner and fence; the journal goes up before the number is used. A stale holder reserves nothing. */
  function engineReserve(st, o) {
    var s = engineState(st);
    if (!engineOwns(s, o.owner, o.fence)) return engineRefuse(s, 'reserve', o);
    var c = engineRecover(s), n = (o.catalog ? c.catalogSequence : o.graphicsCatalog ? c.graphicsCatalogSequence || 0 : o.videos ? c.videosSequence || 0 : o.lineupId ? (c.graphicsGeneration || {})[o.lineupId] || 0 : c.generationSequence[o.selectionId] || 0) + 1, up = { generationSequence: {} };
    if (n > ENGINE_SEQ_MAX) return { ok: false, st: s, why: 'sequence exhausted' };
    if (o.catalog) up.catalogSequence = n; else if (o.graphicsCatalog) up.graphicsCatalogSequence = n; else if (o.videos) up.videosSequence = n; else if (o.lineupId) { up.graphicsGeneration = {}; up.graphicsGeneration[o.lineupId] = n; } else up.generationSequence[o.selectionId] = n;
    engineBump(s, up);
    return { ok: true, st: s, n: n };
  }
  /** 4.2 step 4: write the immutable manifest (outside the lock: no lease needed; one that never becomes current is a harmless orphan). A file
   * already at that path stops the run: never overwritten. bytes default to engineJson(m). */
  function engineWriteManifest(st, m, bytes) {
    var s = engineState(st), p = engineManifestPath(m.selectionId, m.generation), b = bytes === undefined ? engineJson(m) : bytes;
    if (engineHas(s.tree, p)) return { ok: false, st: s, why: 'a file is already at ' + p, path: p };
    if ((typeof b === 'string' ? engineUtf8(b) : b).length > ENGINE_LIMITS.manifestBytes) return { ok: false, st: s, why: 'manifest over ' + ENGINE_LIMITS.manifestBytes + ' bytes', path: p };
    s.tree[p] = b;
    return { ok: true, st: s, path: p, sha256: engineSha256(b) };
  }
  /** 3.3: is an asset's file sound? → { ok, missing, bad: [paths to trash: a wrong copy at the name, every "(1)" duplicate] }. */
  function engineAssetCheck(st, a) {
    var tree = st.tree || {}, p = a.deliveryPath, bad = [], have = engineHas(tree, p), m = ENGINE_RE.asset.exec(p || '');
    Object.keys(tree).forEach(function (k) { var d = ENGINE_RE.dup.exec(k); if (d && m && d[1] === m[1] && d[2] === m[2]) bad.push(k); });
    if (have) { var b = tree[p]; if (typeof b === 'string' || b.length !== a.byteLength || engineSha256(b) !== a.sha256) bad.unshift(p); }
    return { ok: have && bad.length === 0, missing: !have, bad: bad };
  }
  /** Write a fresh content-addressed copy (non-destructive: no lock, no lease). Refused if a different file holds the name (repair first). */
  function engineWriteAsset(st, a, bytes) {
    var s = engineState(st), p = a.deliveryPath;
    if (!ENGINE_RE.asset.test(str(p)) || bytes.length !== a.byteLength || engineSha256(bytes) !== a.sha256) return { ok: false, st: s, why: 'bytes or name do not match the asset' };
    if (engineHas(s.tree, p)) return engineAssetCheck(s, a).bad[0] === p ? { ok: false, st: s, why: 'a different file holds ' + p } : { ok: true, st: s, path: p };
    s.tree[p] = bytes;
    return { ok: true, st: s, path: p };
  }
  /** 3.3 / 4.6a: trash ONE bad assets/ file, inside a short script-lock hold, after checking owner and fence. */
  function engineRepairAsset(st, o) {
    var s = engineState(st);
    if (!engineOwns(s, o.owner, o.fence)) return engineRefuse(s, 'trash ' + o.path, o);
    if (!/^assets\//.test(str(o.path)) || !engineHas(s.tree, o.path)) return { ok: false, st: s, why: 'nothing at ' + o.path };
    delete s.tree[o.path]; s.trashed.push(o.path); s.log.push({ what: 'trashed', path: o.path, owner: o.owner, fence: o.fence });
    return { ok: true, st: s };
  }
  /** 4.3: inside the save's lock, each touched event's dirty mark gets version = dirtyCounter + 1. */
  function engineMarkDirty(st, eventKeys) {
    var s = engineState(st);
    (eventKeys || []).forEach(function (k) { if (!k) return; s.dirtyCounter += 1; s.dirty[k] = s.dirtyCounter; });
    return { ok: true, st: s };
  }
  /** 4.3 / 4.2 step 5.5: clear a mark only if its version still equals the captured one (a later save leaves a higher version, which stays). */
  function engineClearDirty(st, captured, keys) {
    var s = engineState(st), cleared = [];
    Object.keys(captured || {}).forEach(function (k) {
      if (keys && keys.indexOf(k) < 0) return;
      if (engineHas(s.dirty, k) && s.dirty[k] === captured[k]) { delete s.dirty[k]; cleared.push(k); }
    });
    return { ok: true, st: s, cleared: cleared };
  }
  /** 4.2 step 2: a selection's source token = SHA-256 of JCS of what it was built from (engineSelections' result holds exactly the source
   * cells it depends on: the event's timing and ticks, the board, the button and every row; decision 3520). */
  function engineSourceToken(sel) {
    return engineSha256(engineJcs({ identityTuple: sel.identityTuple, event: sel.event, board: sel.board, button: sel.button, sourceTicks: sel.sourceTicks,
      unresolved: !!sel.unresolved, rows: (sel.rows || []).map(function (r) { return [r.occurrenceKey, r.fileKey, r.sourceName, r.lineage || null, r.driveId || '', r.link || '']; }) }));
  }
  /** 4.2 step 5, the fenced commit: the only mutable writes, all inside one hold of the script lock.
   * o: { owner, fence, epoch, candidates: [{ selectionId, eventKey, token, manifest }] (their manifests already written; or { …, unchanged: true }
   *   for a selection found the same as its current.json, so its event's mark can still clear),
   *   tokens: { <selectionId>: the token after re-reading the Sheet now (absent: gone) }, captured: { <eventKey>: dirty version from step 2 },
   *   catalog(entries) → the catalog document (engineCatalog with these entries), or none to leave catalog.json alone }.
   * Order: verify owner, fence and epoch; drop changed tokens; drop a sequence not above the current one; write each current.json, then one
   * catalog.json with the next catalogSequence, only for new bytes; compare-and-clear the dirty marks of events with nothing dropped. */
  function engineCommit(st, o) {
    var s = engineState(st), out = { ok: false, st: s, written: [], dropped: [], catalogSequence: null, cleared: [] };
    if (!engineOwns(s, o.owner, o.fence)) { var r = engineRefuse(s, 'commit', o); out.why = r.why; return out; }
    if (engineFeedEpoch(s) !== +o.epoch) { out.why = 'the epoch changed'; return out; }
    var keep = [], hit = {}, settled = {};
    (o.candidates || []).forEach(function (c) {
      var m = c.manifest || {}, why = '', cur = engineReadJson(s.tree, 'selections/' + c.selectionId + '/current.json');
      if (!o.tokens || o.tokens[c.selectionId] !== c.token) why = 'source changed';
      else if (c.unchanged) { settled[c.eventKey] = 1; return; }  // checked, its current.json is already right: nothing to write
      else if (!engineHas(s.tree, engineManifestPath(c.selectionId, m.generation))) why = 'manifest not written';
      else if (+m.epoch !== +o.epoch) why = 'the epoch changed';
      else if (cur && !(+m.generationSequence > +cur.generationSequence)) why = 'not newer than current';
      if (why) { out.dropped.push({ selectionId: c.selectionId, eventKey: c.eventKey, why: why }); hit[c.eventKey] = 1; return; }
      keep.push(c);
    });
    keep.forEach(function (c) {
      var p = engineManifestPath(c.selectionId, c.manifest.generation);
      s.tree['selections/' + c.selectionId + '/current.json'] = engineJson(engineCurrent(c.manifest, engineSha256(s.tree[p])));
      out.written.push(c.selectionId);
    });
    if (typeof o.catalog === 'function') {
      var entries = {};
      Object.keys(s.tree).forEach(function (p) {
        var mm = ENGINE_RE.current.exec(p); if (!mm) return;
        var cur = engineReadJson(s.tree, p), man = cur && engineReadJson(s.tree, cur.manifestPath);
        if (man && +cur.epoch === +o.epoch) entries[mm[1]] = engineCatalogEntry(man, cur.manifestSha256);
      });
      var doc = o.catalog(entries), prev = engineReadJson(s.tree, 'catalog.json');
      var bare = function (d) { var c = Object.assign({}, d); delete c.catalogSequence; delete c.generatedAt; return engineJcs(c); };
      if (doc && (!prev || +prev.epoch !== +o.epoch || bare(prev) !== bare(doc))) {
        var res = engineReserve(s, { owner: o.owner, fence: o.fence, catalog: true });
        if (!res.ok) { out.st = engineState(st); out.written = []; out.why = res.why; return out; }  // nothing written: never wrapped or reused
        s = res.st; doc = Object.assign({}, doc, { catalogSequence: res.n });
        s.tree['catalog.json'] = engineJson(doc); out.catalogSequence = res.n;
      }
    }
    // Only events whose selections were committed here and none dropped (an abandoned selection never reaches the candidates: it stays dirty).
    var done = settled; keep.forEach(function (c) { done[c.eventKey] = 1; });
    var keys = Object.keys(o.captured || {}).filter(function (k) { return done[k] && !hit[k]; }), cl = engineClearDirty(s, o.captured, keys);
    s = cl.st; out.cleared = cl.cleared;
    s.log.push({ what: 'commit', owner: o.owner, fence: o.fence, written: out.written.slice(), dropped: out.dropped.length, catalogSequence: out.catalogSequence });
    out.ok = true; out.st = s;
    return out;
  }
  /** Settings › Event feed › Reset feed… (4.1): epoch + 1 under the lease; sequences go on (never reset), and the epoch in every generation
   * name means no path is reused. A new feed (no feed.json yet) starts at epoch 1. */
  function engineResetEpoch(st, o) {
    var s = engineState(st);
    if (!engineOwns(s, o.owner, o.fence)) return engineRefuse(s, 'reset', o);
    var f = engineReadJson(s.tree, 'feed.json'), epoch = engineRecover(s).epoch + 1;
    s.tree['feed.json'] = engineJson(engineFeed(f ? f.feedId : o.feedId, epoch, f ? f.createdAt : o.createdAt));
    engineBump(s, { epoch: epoch });
    s.log.push({ what: 'epoch', epoch: epoch, owner: o.owner, fence: o.fence });
    return { ok: true, st: s, epoch: epoch };
  }

  /* ---- the validator: the schemas (by the caller) and V1–V20 over a whole To Engine tree (5.3) ---- */
  /** Strict JSON (4.7): no byte order mark, no duplicate key, integers only, none above 2^53−1. → { value } or { error }. */
  function engineParseStrict(text) {
    text = engineText(text);
    if (text.charCodeAt(0) === 0xFEFF) return { error: 'a byte order mark' };
    var i = 0, NUM = /-?(0|[1-9][0-9]*)(\.[0-9]+)?([eE][+-]?[0-9]+)?/y;
    function fail(m) { throw new Error(m + ' at character ' + i); }
    function ws() { while (i < text.length && ' \t\n\r'.indexOf(text.charAt(i)) >= 0) i++; }
    function string() {
      var j = i + 1;
      while (j < text.length && text.charAt(j) !== '"') j += text.charAt(j) === '\\' ? 2 : 1;
      if (j >= text.length) fail('an unfinished string');
      var v; try { v = JSON.parse(text.slice(i, j + 1)); } catch (e) { fail('a bad string'); }
      i = j + 1; return v;
    }
    function value() {
      ws(); var ch = text.charAt(i), out;
      if (ch === '{') {
        i++; out = {}; ws(); if (text.charAt(i) === '}') { i++; return out; }
        for (;;) {
          ws(); if (text.charAt(i) !== '"') fail('a key expected');
          var k = string(); if (engineHas(out, k)) fail('a duplicate key "' + k + '"');
          ws(); if (text.charAt(i) !== ':') fail('":" expected'); i++;
          Object.defineProperty(out, k, { value: value(), enumerable: true, writable: true, configurable: true });  // "__proto__" stays a key
          ws(); ch = text.charAt(i++);
          if (ch === '}') return out; if (ch !== ',') fail('"," or "}" expected');
        }
      }
      if (ch === '[') {
        i++; out = []; ws(); if (text.charAt(i) === ']') { i++; return out; }
        for (;;) { out.push(value()); ws(); ch = text.charAt(i++); if (ch === ']') return out; if (ch !== ',') fail('"," or "]" expected'); }
      }
      if (ch === '"') return string();
      if (text.substr(i, 4) === 'true') { i += 4; return true; }
      if (text.substr(i, 5) === 'false') { i += 5; return false; }
      if (text.substr(i, 4) === 'null') { i += 4; return null; }
      NUM.lastIndex = i; var m = NUM.exec(text);
      if (!m) fail('a value expected');
      if (m[2] || m[3]) fail('a number that is not an integer');
      var n = Number(m[0]); if (!(Math.abs(n) <= 9007199254740991)) fail('an integer above 2^53−1');
      i += m[0].length; return n;
    }
    try { var v = value(); ws(); if (i < text.length) fail('text after the end'); return { value: v }; } catch (e) { return { error: e.message }; }
  }
  /** V19 / V13: one instant → '' or what is wrong. localOf as engineInstant's. */
  function engineInstantProblem(s, localOf) {
    var m = /^(\d{4}-\d{2}-\d{2})T(\d{2}):(\d{2}):(\d{2})-0([56]):00$/.exec(str(s));
    if (!m) return 'not YYYY-MM-DDTHH:MM:SS-05:00 or -06:00';
    if (!engineRealDate(m[1]) || +m[2] > 23 || +m[3] > 59 || +m[4] > 59) return 'not a real date and time';
    if (localOf) {
      var back = str(localOf(engineInstantMs(s))), want = s.slice(0, 19);
      if (back.slice(0, 16) !== want.slice(0, 16) || (back.length >= 19 && back.slice(0, 19) !== want)) return 'the wrong offset for that local time in ' + ENGINE_TZ;
    }
    return '';
  }
  /** V13, V19 over a timing object. */
  function engineTimingProblems(t, localOf) {
    var out = [];
    if (!t) return out;
    var w = t.broadcastWindow || {};
    [['eventStartsAt', t.eventStartsAt], ['eventEndsAt', t.eventEndsAt], ['broadcastWindow.startsAt', w.startsAt], ['broadcastWindow.endsAt', w.endsAt]].forEach(function (x) {
      if (x[1] === null || x[1] === undefined) return; var p = engineInstantProblem(x[1], localOf); if (p) out.push(x[0] + ': ' + p); });
    var span = function (a, b) { var x = engineInstantMs(a), y = engineInstantMs(b); return x === null || y === null ? null : y - x; };
    var e = span(t.eventStartsAt, t.eventEndsAt); if (e !== null && !(e > 0)) out.push('eventEndsAt is not after eventStartsAt');
    var b = span(w.startsAt, w.endsAt);
    if (b !== null && !(b > 0)) out.push('broadcastWindow ends before it starts');
    if (b !== null && b > ENGINE_LIMITS.windowMin * 60000) out.push('broadcastWindow over 24 hours');
    return out;
  }
  /** One manifest's own rules (V1–V7, V18, V19, V20). → [{ rule, msg }]. */
  function engineManifestProblems(m, localOf) {
    var out = [], P = function (rule, msg) { out.push({ rule: rule, msg: msg }); };
    var occ = m.occurrences || [], assets = m.assets || [], probs = m.problems || [], st = m.manifestState;
    occ.forEach(function (o, i) { if (o.position !== i + 1) P('V1', 'position ' + o.position + ' at place ' + (i + 1)); });
    var keys = {}; occ.forEach(function (o) { if (keys[o.occurrenceKey]) P('V2', 'occurrenceKey ' + o.occurrenceKey + ' twice'); keys[o.occurrenceKey] = 1; });
    var akeys = {}, used = {};
    assets.forEach(function (a) { if (akeys[a.assetKey]) P('V3', 'assetKey ' + a.assetKey + ' twice in assets'); akeys[a.assetKey] = 1;
      var want = 'assets/' + a.sha256 + (a.mimeType === 'image/png' ? '.png' : a.mimeType === 'image/jpeg' ? '.jpg' : '.?');
      if (a.deliveryPath !== want) P('V4', a.assetKey + ': deliveryPath is not ' + want); });
    occ.forEach(function (o) {
      if (o.assetKey !== null) { if (!akeys[o.assetKey]) P('V3', o.occurrenceKey + ': assetKey ' + o.assetKey + ' is not in assets'); used[o.assetKey] = 1; }
      if ((o.assetKey === null) === (o.problem === null)) P('V5', o.occurrenceKey + ': an occurrence has an asset or a problem, exactly one');
      if (o.problem && o.problem.occurrenceKey !== o.occurrenceKey) P('V20', o.occurrenceKey + ': its problem names ' + o.problem.occurrenceKey);
    });
    Object.keys(akeys).forEach(function (k) { if (!used[k]) P('V3', 'asset ' + k + ' is not used'); });
    var limit = probs.length === 1 && probs[0].code === 'LIMIT_EXCEEDED' && ['occurrences', 'assets', 'total_bytes'].indexOf(probs[0].detail) >= 0;
    var ok5 = st === 'complete' ? occ.length > 0 && assets.length > 0 && !probs.length && occ.every(function (o) { return o.assetKey !== null; })
      : st === 'incomplete' ? (limit ? !occ.length && !assets.length && +probs[0].observed > +probs[0].limit : occ.length > 0 && probs.length > 0 && occ.some(function (o) { return o.assetKey === null; }))
      : st === 'empty' || st === 'removed' ? !occ.length && !assets.length && !probs.length : false;
    if (!ok5) P('V5', 'manifestState ' + st + ' with ' + occ.length + ' occurrences, ' + assets.length + ' assets and ' + probs.length + ' problems');
    probs.forEach(function (p) {
      if (p.occurrenceKey === null) { if (['BOARD_UNRESOLVED', 'LIMIT_EXCEEDED'].indexOf(p.code) < 0) P('V20', p.code + ' at selection level'); }
      else if (!occ.some(function (o) { return o.occurrenceKey === p.occurrenceKey && o.problem && o.problem.code === p.code; })) P('V20', p.code + ' names ' + p.occurrenceKey + ', which has no such problem');
    });
    occ.forEach(function (o) { if (o.problem && o.problem.code !== 'BOARD_UNRESOLVED' && !probs.some(function (p) { return p.occurrenceKey === o.occurrenceKey && p.code === o.problem.code; }))
      P('V20', o.occurrenceKey + ': ' + o.problem.code + ' is not listed in problems'); });
    var t = m.identityTuple || [], b = m.board || {}, bt = m.button || {}, ev = m.event || {};
    if (!Array.isArray(t) || t.length !== 5 || m.selectionId !== engineSelectionId(t)) P('V6', 'selectionId is not the hash of identityTuple');
    else {
      if (t[0] !== m.schoolYear) P('V6', 'tuple[0] is not schoolYear');
      if (t[1] !== ev.eventKey) P('V6', 'tuple[1] is not event.eventKey');
      if (t[2] !== (b.boardKey === null ? '' : b.boardKey) || (b.boardKey === null && bt.origin !== 'event') || (bt.origin === 'season' && !t[2])) P('V6', 'tuple[2] and board.boardKey disagree');
      if (t[3] !== bt.origin) P('V6', 'tuple[3] is not button.origin');
      if (t[4] !== (bt.origin === 'season' ? bt.templateButtonKey : bt.normalizedLabel)) P('V6', 'tuple[4] is not the button identity');
    }
    try {
      if (m.playbackFingerprint !== enginePlaybackFp(m)) P('V18', 'playbackFingerprint does not recompute');
      if (m.metadataFingerprint !== engineMetadataFp(m)) P('V18', 'metadataFingerprint does not recompute');
    } catch (e) { P('V20', 'not canonical JSON: ' + e.message); }
    var g = ENGINE_RE.gen.exec(str(m.generation));
    if (!g || +g[1] !== +m.epoch || +g[2] !== +m.generationSequence || g[3] !== str(m.metadataFingerprint).slice(0, 12)) P('V17', 'generation ' + m.generation + ' does not match epoch, generationSequence and metadataFingerprint');
    engineTimingProblems((ev || {}).timing, localOf).forEach(function (x) { P('V19', x); });
    return out;
  }
  /** V1–V20 over a whole To Engine tree (5.3), plus the schemas through o.schema(kind, doc) → [message] (kinds feed, catalog, current,
   * selection; build time: tools/engine_schemas.js). tree: { <path>: text or bytes }. o: { schema, localOf, before: an earlier tree of the same
   * feed (for V10/V16 across time), consumer: true (0.3.2: only what a consumer that follows descriptors sees) }.
   * → { valid, ready, errors: [{ rule, path, msg }], notReady: [{ rule, path, msg }], ignored: [path], audit: [{ rule, path, msg }], rebind }.
   * valid = no error; ready = valid and every pinned manifest and asset has arrived with the right bytes (V12; a placeholder never is).
   * audit (0.3.2) = what only the publisher's whole-tree self-check finds: a manifest no descriptor names (its folder, its rules, two
   * generations at one sequence), a catalog entry's occurrenceCount, the catalog's own event timing. Without consumer they are errors too
   * (the publisher's own tests); with consumer they are only in audit, and a consumer never reads them (expected.json's publisherAudit).
   * V7 (repeats are kept) and V14 (absence is never Stop) are the consumer's behaviour: nothing here removes a repeat or treats absence as an error. */
  var ENGINE_DESC = ['selectionId', 'identityTuple', 'generation', 'generationSequence', 'manifestState', 'playbackFingerprint', 'metadataFingerprint', 'manifestPath', 'manifestSha256'];
  function engineValidate(tree, o) {
    o = o || {}; tree = tree || {};
    var errors = [], notReady = [], ignored = [], docs = {}, audit = [];
    var E = function (rule, p, msg) { errors.push({ rule: rule, path: p, msg: msg }); }, A = function (rule, p, msg) { audit.push({ rule: rule, path: p, msg: msg }); if (!o.consumer) E(rule, p, msg); }, N = function (rule, p, msg) { notReady.push({ rule: rule, path: p, msg: msg }); };
    function read(p, kind, X) {
      X = X || E;
      if (engineHas(docs, p)) return docs[p];
      docs[p] = null;
      if (!engineHas(tree, p)) return null;
      var r = engineParseStrict(tree[p]);
      if (r.error) { X('V20', p, r.error); return null; }
      if (o.schema) (o.schema(kind, r.value) || []).forEach(function (msg) { X('schema', p, kind + ': ' + msg); });
      docs[p] = r.value; return r.value;
    }
    var feed = read('feed.json', 'feed');
    if (!engineHas(tree, 'feed.json')) N('V14', 'feed.json', 'no feed.json yet');
    var ctx = function (d, p) { if (feed && d && (d.feedId !== feed.feedId || +d.epoch !== +feed.epoch)) E('V11', p, 'feedId or epoch differs from feed.json'); };
    // The manifests a descriptor names (a current.json's, a catalog entry's): only these are a consumer's to read (4.7, 0.3.2).
    var named = {}, peek = function (p) { var r = engineHas(tree, p) ? engineParseStrict(tree[p]) : {}; return r.value || null; };
    Object.keys(tree).forEach(function (p) { if (ENGINE_RE.current.test(p)) { var d = peek(p); if (d) named[str(d.manifestPath)] = 1; } });
    var pc0 = peek('catalog.json'); ((pc0 || {}).events || []).forEach(function (ev) { (ev.selections || []).forEach(function (en) { named[str(en.manifestPath)] = 1; }); });
    var gens = {};
    Object.keys(tree).sort().forEach(function (p) {
      var m = ENGINE_RE.manifest.exec(p);
      if (m) {
        var pin = engineHas(named, p), X = pin ? E : A;
        // An unpinned manifest is never opened by a consumer, a harmless orphan (4.2): what is wrong with it is the publisher's audit only.
        var d = read(p, 'selection', X); if (!d) return;  // V11 for the manifests a descriptor pins (an older epoch's orphans stay on Drive)
        if (d.selectionId !== m[1] || d.generation !== m[2]) A('V15', p, 'the folder names another selection or generation than the manifest');
        engineManifestProblems(d, o.localOf).forEach(function (x) { X(x.rule, p, x.msg); });
        var gk = m[1] + '|' + d.generationSequence; if (gens[gk] && gens[gk] !== m[2]) A('V10', p, 'two generations with sequence ' + d.generationSequence); gens[gk] = m[2];
        return;
      }
      if (ENGINE_RE.current.test(p) || ENGINE_RE.asset.test(p) || p === 'feed.json' || p === 'catalog.json' || p === ENGINE_JOURNAL) return;
      ignored.push(p);  // a "(1)" copy, the journal's folder, anything else: never read (3.3, V15)
    });
    // V17: a descriptor (current.json's, or a catalog entry with the root's feedId and epoch) against its manifest; V8, V12 for what it pins.
    function pinned(desc, p, viaCatalog) {
      var want = 'selections/' + desc.selectionId + '/generations/' + desc.generation + '/manifest.json';
      if (desc.manifestPath !== want || !ENGINE_RE.manifest.test(str(desc.manifestPath))) { E('V15', p, 'manifestPath is not ' + want); return; }
      if (!ENGINE_RE.sel.test(str(desc.selectionId)) || desc.selectionId !== engineSelectionId(desc.identityTuple || [])) E('V6', p, 'selectionId is not the hash of identityTuple');
      if (!engineHas(tree, want)) { N('V12', p, 'its manifest has not arrived: ' + want); return; }
      var raw = tree[want];
      if (engineSha256(raw) !== desc.manifestSha256) { E(viaCatalog ? 'V9' : 'V8', p, 'manifestSha256 is not the SHA-256 of ' + want); return; }
      var man = read(want, 'selection'); if (!man) return;
      ctx(man, want);
      ['feedId', 'epoch', 'selectionId', 'generation', 'generationSequence', 'manifestState', 'playbackFingerprint', 'metadataFingerprint'].forEach(function (k) {
        if (man[k] !== desc[k]) E('V17', p, k + ' differs from the manifest'); });
      if (JSON.stringify(man.identityTuple) !== JSON.stringify(desc.identityTuple)) E('V17', p, 'identityTuple differs from the manifest');
      if (viaCatalog && desc.occurrenceCount !== (man.occurrences || []).length) A('V17', p, 'occurrenceCount differs from the manifest (informational, 0.3.2)');
      (man.assets || []).forEach(function (a) {
        if (!engineHas(tree, a.deliveryPath)) { N('V12', want, 'asset not arrived: ' + a.deliveryPath); return; }
        var b = tree[a.deliveryPath];
        if (typeof b === 'string' || b.length !== a.byteLength || engineSha256(b) !== a.sha256) N('V12', want, 'asset bytes do not match yet: ' + a.deliveryPath);
      });
    }
    var currents = {};
    Object.keys(tree).sort().forEach(function (p) {
      var m = ENGINE_RE.current.exec(p); if (!m) return;
      var d = read(p, 'current'); if (!d) return; ctx(d, p); currents[m[1]] = d;
      if (d.selectionId !== m[1]) E('V15', p, 'the folder names another selection');
      var g = ENGINE_RE.gen.exec(str(d.generation));
      if (!g || +g[1] !== +d.epoch || +g[2] !== +d.generationSequence) E('V17', p, 'generation does not match epoch and generationSequence');
      pinned(d, p, false);
    });
    var cat = read('catalog.json', 'catalog');
    if (!engineHas(tree, 'catalog.json')) N('V14', 'catalog.json', 'no catalog.json yet');
    if (cat) {
      ctx(cat, 'catalog.json');
      (cat.events || []).forEach(function (ev) {
        engineTimingProblems(ev.timing, o.localOf).forEach(function (x) { A('V19', 'catalog.json', ev.eventKey + ': ' + x + ' (the catalog\'s timing is for listing only, 0.3.2)'); });
        (ev.selections || []).forEach(function (en) {
          var desc = Object.assign({}, en, { feedId: cat.feedId, epoch: cat.epoch }), at = 'catalog.json#' + en.selectionId;
          var g = ENGINE_RE.gen.exec(str(en.generation));
          if (!g || +g[1] !== +cat.epoch || +g[2] !== +en.generationSequence) E('V17', at, 'generation does not match epoch and generationSequence');
          var cur = currents[en.selectionId];
          if (!cur) N('V9', at, 'its current.json has not arrived');
          else if (+en.generationSequence > +cur.generationSequence) N('V9', at, 'newer than current.json: used only after it is verified');
          else if (+en.generationSequence === +cur.generationSequence && ENGINE_DESC.some(function (k) { return JSON.stringify(desc[k]) !== JSON.stringify(cur[k]); }))
            E('V16', at, 'the same sequence as current.json with another descriptor value (0.3.2: any field of 4.7)');
          pinned(desc, at, true);
        });
      });
    }
    if (o.before) {  // V10 / V16 across time: the same sequence with other bytes is a conflict; the newcomer is refused.
      var prev = {}, pc = engineReadJson(o.before, 'catalog.json'), nc = cat;
      Object.keys(o.before).forEach(function (p) { var m = ENGINE_RE.manifest.exec(p); if (!m) return; var d = engineReadJson(o.before, p);
        if (d) prev[d.feedId + '|' + d.epoch + '|' + m[1] + '|' + d.generationSequence] = engineSha256(o.before[p]); });
      Object.keys(tree).forEach(function (p) { var m = ENGINE_RE.manifest.exec(p), d = m && docs[p];
        if (!d) return; var k = d.feedId + '|' + d.epoch + '|' + m[1] + '|' + d.generationSequence;
        if (prev[k] && prev[k] !== engineSha256(tree[p])) (engineHas(named, p) ? E : A)('V10', p, 'the same selection and sequence as before with another digest'); });
      if (pc && nc && pc.feedId === nc.feedId && +pc.epoch === +nc.epoch && +pc.catalogSequence === +nc.catalogSequence && engineSha256(o.before['catalog.json']) !== engineSha256(tree['catalog.json']))
        E('V16', 'catalog.json', 'the same catalogSequence as before with other bytes');
    }
    // 4.1 (0.3.2, the Engine's proposal 10): the same feed at a higher epoch than the tree it is checked against needs the operator's rebind.
    var bf = o.before ? engineReadJson(o.before, 'feed.json') : null, rebind = !!(bf && feed && bf.feedId === feed.feedId && +feed.epoch > +bf.epoch);
    return { valid: !errors.length, ready: !errors.length && !notReady.length, errors: errors, notReady: notReady, ignored: ignored, audit: audit, rebind: rebind };
  }

  /* ---- R-176 part 1b: what the server's publisher (gas/Feed.gs) asks of Core ---- */
  /** His decision 4 (Nov 14): the timed check runs every minute on a day with a Board event, from 6 am (a quarter of an hour early, so the
   * 15-minute check never misses the start) until an hour after the last such event ends, and every 15 minutes otherwise. M: buildModel's;
   * sels: engineSelections' (an event counts only if it has a deck); now: local 'YYYY-MM-DDTHH:MM'. → { every: 1 | 15, until: local or '' }.
   * A cancelled event doesn't count. An event with no end counts until 1 am the next day (engineFinish: midnight, plus the hour). */
  function engineCadence(M, sels, now) {
    now = str(now).slice(0, 16); var until = '';
    ((sels && sels.events) || []).forEach(function (e) {
      if (!(e.selections && e.selections.length) && !(e.videos && e.videos.length)) return;
      var ev = M && M.eventByKey ? M.eventByKey[e.eventKey] : null;
      if (!ev || ev.cancelled || !isDate(ev.date)) return;
      var from = addMin(ev.date + 'T06:00', -15), fin = engineFinish(ev), to = fin ? addMin(fin, 60) : '';
      if (to && now >= from && now <= to && to > until) until = to;
    });
    return { every: until ? 1 : 15, until: until };
  }
  /** A problem code (5.2) in his words, for Settings › General › Event feed. */
  var ENGINE_WORDS = {
    UNSUPPORTED_KIND: { video: 'a video in a slideshow (put it on the game by itself)', pdf: 'a PDF (only pictures play)', slides_deck_not_converted: 'a slide deck not turned into pictures', link: 'a web link, not a file in Drive', other: 'a file that isn’t a picture' },
    UNSUPPORTED_IMAGE: { apng: 'an animated PNG', interlaced_png: 'an interlaced PNG', jpeg_restart_markers: 'a JPEG the Engine can’t read (restart markers)', not_png_or_jpeg: 'a picture that isn’t a PNG or JPG', too_large: 'a picture over 20 MB' },
    MISSING_FILE: { no_drive_id: 'a row with no file', trashed: 'a file in Drive’s trash', no_access: 'a file the app can’t open', not_found: 'a file Drive can’t find' },
    BOARD_UNRESOLVED: { '': 'no display picked for the event' },
    LIMIT_EXCEEDED: { occurrences: 'over 500 pictures', assets: 'over 500 pictures', total_bytes: 'over 512 MB of pictures', dimensions: 'a picture over 8,192 pixels wide or tall', pixels: 'a picture over 16.7 million pixels' }
  };
  function engineProblemWords(code, detail) { var w = ENGINE_WORDS[code]; return (w && w[detail === null || detail === undefined ? '' : detail]) || 'a problem the app doesn’t know (' + str(code) + ')'; }
  /** A manifest's problems, grouped for the status: [{ code, detail, n, words }] (n = how many pictures; a selection-level one counts 1). */
  function engineProblemSummary(m) {
    var out = [], at = {};
    ((m && m.problems) || []).forEach(function (p) {
      var k = p.code + '|' + (p.detail === null ? '' : p.detail);
      if (!at[k]) { at[k] = { code: p.code, detail: p.detail, n: 0, words: engineProblemWords(p.code, p.detail) }; out.push(at[k]); }
      at[k].n += p.code === 'BOARD_UNRESOLVED' ? ((m.occurrences || []).length || 1) : 1;
    });
    return out;
  }
  /** Contract 7, Feed health: the last 7 days, newest first, from the server's per-day counts { 'YYYY-MM-DD': { runs, ms: [run ms], busy,
   * abandoned, assets, slow, lockMax, totalMs, errors } }. → [{ day, runs, p50, p95, busy, abandoned, assets, slow, lockMax, totalMs, errors }]. */
  function engineHealthRows(days, today) {
    var out = [], pct = function (a, q) { if (!a.length) return 0; var s = a.slice().sort(function (x, y) { return x - y; }); return s[Math.min(s.length - 1, Math.max(0, Math.ceil(q * s.length) - 1))]; };
    for (var i = 0; i < 7; i++) {
      var day = addDays(str(today).slice(0, 10), -i), d = (days || {})[day]; if (!d) continue;
      var ms = (d.ms || []).filter(function (x) { return typeof x === 'number' && x >= 0; });
      out.push({ day: day, runs: +d.runs || 0, p50: pct(ms, 0.5), p95: pct(ms, 0.95), busy: +d.busy || 0, abandoned: +d.abandoned || 0, assets: +d.assets || 0,
        slow: +d.slow || 0, lockMax: +d.lockMax || 0, totalMs: +d.totalMs || 0, errors: +d.errors || 0 });
    }
    return out;
  }
  /** Add one run to the per-day counts (kept 8 days). r: { at: local 'YYYY-MM-DDTHH:MM', ms, busy, abandoned, assets, slow, lockMs, loadMs, error }. */
  function engineHealthAdd(days, r) {
    var out = Object.assign({}, days), day = str(r.at).slice(0, 10), d = Object.assign({ runs: 0, ms: [], busy: 0, abandoned: 0, assets: 0, slow: 0, lockMax: 0, totalMs: 0, errors: 0 }, out[day]);
    d.runs += 1; d.ms = (d.ms || []).concat([Math.round(+r.ms || 0)]).slice(-1500);
    if (r.busy) d.busy += 1; d.abandoned += +r.abandoned || 0; d.assets += +r.assets || 0; d.slow += +r.slow || 0; if (r.error) d.errors += 1;
    d.lockMax = Math.max(d.lockMax || 0, +r.lockMs || 0); d.totalMs += Math.round((+r.ms || 0) + (+r.loadMs || 0));
    out[day] = d;
    Object.keys(out).forEach(function (k) { if (k < addDays(day, -7)) delete out[k]; });
    return out;
  }

  /* ---------------------------------------------------------------- R-176 part 2, contract 8.2 and 8.3: the stadium PC's folder */
  var ENGINE_WRITE_ROLES = { writer: 1, fileOrganizer: 1, organizer: 1, owner: 1 };
  /** Mode A's folder checks (8.2) and the upload test's listing (8.3), read only. o: { owner, pc, folders: [{ what: 'leaf' | 'From Engine' |
   * 'exchange', owners: [email], perms: [{ type, role, email }] }], files: [{ name, size, owners: [email], lastBy, revBy }] }. Emails are
   * compared in lower case. → { pass, problems: [words], files: [{ name, size, owner, lastBy, revBy, pcAll }] }: pcAll is true when Drive's
   * owner, last modifier and newest revision's author are all the PC's account (what 8.3 step 3 reads). No file's content is read.
   * Q-020: o.same (the PC signs in with his own account): the leaf is shared with no one, the authority is mode B (signed: Drive can't tell
   * the Engine's files from his), so pcAll is null and no upload test applies. → also { same, mode: 'A' | 'B' }. */
  function engineLeafCheck(o) {
    o = o || {};
    var lc = function (e) { return str(e).toLowerCase(); }, owner = lc(o.owner), same = !!o.same, pc = same ? owner : lc(o.pc), problems = [];
    // His other accounts (Settings › Drive and forms › My other accounts, driveMine) count as his own on all three folders, as in every
    // other private-folder check; a file one of them wrote is still not "All the PC".
    var mineKeys = (o.mine || []).map(driveMailKey), isMine = function (e) { return !!e && (e === owner || mineKeys.indexOf(driveMailKey(e)) >= 0); };
    var say = function (w) { if (problems.indexOf(w) < 0) problems.push(w); };
    var names = { leaf: 'The stadium PC’s folder', 'From Engine': 'From Engine', exchange: 'PiRaiders Broadcast Exchange' };
    (o.folders || []).forEach(function (f) {
      var nm = names[f.what] || str(f.what), own = (f.owners || []).map(lc);
      if (!owner || !own.some(isMine)) say(nm + ' isn’t owned by your account.');
      var pcWrites = false;
      (f.perms || []).forEach(function (p) {
        var t = str(p.type), role = str(p.role), e = lc(p.email);
        if (t === 'anyone' || t === 'domain') { say(nm + ' is shared by link or with the whole district. Turn that off in Drive.'); return; }
        if (isMine(e) && !(f.what === 'leaf' && e === pc && !same)) return;
        if (f.what === 'leaf' && e === pc && role === 'writer') { pcWrites = true; return; }
        if (f.what === 'leaf') { say(nm + ' is also shared with ' + (e || 'a group') + '. Only ' + (same ? 'your' : 'the stadium PC’s') + ' account may have it.'); return; }
        if (ENGINE_WRITE_ROLES[role]) say(nm + ' lets ' + (e || 'a group') + ' change it, so they could reach the stadium PC’s folder. Only you may edit it.');
      });
      if (f.what === 'leaf' && !pcWrites && !same) say('The stadium PC’s account (' + (pc || 'none') + ') can’t add files to its folder.');
    });
    var files = (o.files || []).map(function (f) {
      var own = (f.owners || []).map(lc), first = own[0] || '';
      return { name: str(f.name), size: Math.max(0, Math.round(+f.size || 0)), owner: first, lastBy: lc(f.lastBy), revBy: lc(f.revBy),
        pcAll: same ? null : !!pc && own.length === 1 && first === pc && lc(f.lastBy) === pc && lc(f.revBy) === pc };
    }).sort(function (a, b) { return a.name < b.name ? -1 : a.name > b.name ? 1 : 0; });
    return { pass: problems.length === 0, problems: problems, files: files, same: same, mode: same ? 'B' : 'A' };
  }

  /* ---- R-176 part 2 (row 24p; contract section 8, 1.0, frozen Dec 1): the Engine's reports, read by the app. Pure: the caller (gas/Feed.gs) lists
   * the stadium PC's reports folder, downloads each new file's bytes and passes them in with the clock, the feed, the installation's key and a
   * lookup of the generations this feed published; what comes back is the Engine Reports tab's rows. Nothing here reads Drive or the Sheet. */
  var ENGINE_REPORT = { contract: 'piraiders-engine-report/1', maxBytes: 16384, maxBytes2: 131072, graceMs: 600000, perRun: 500, keepRows: 10000 };
  var ENGINE_REPORT_TABLE = 'Engine Reports';
  var ENGINE_REPORT_SET_ASIDE = ['UNREADABLE', 'UNKNOWN_VERSION', 'SCHEMA_INVALID', 'NAME_MISMATCH', 'FEED_MISMATCH', 'NOT_PUBLISHED', 'NOT_AUTHORIZED', 'MESSAGE_CONFLICT', 'SEQUENCE_CONFLICT'];
  var ENGINE_FAILURE_CODES = ['MANIFEST_MISSING', 'MANIFEST_MISMATCH', 'ASSET_MISSING', 'ASSET_MISMATCH', 'VALIDATION_FAILED', 'DECODE_FAILED', 'LIMIT_EXCEEDED', 'TIMEOUT', 'STORAGE_FULL', 'INTERNAL_ERROR'];
  var ENGINE_LIMIT_DETAILS = ['bytes', 'dimensions', 'pixels', 'occurrences', 'assets', 'total_bytes', 'decode_time', 'prepare_time'];
  var ENGINE_RPT_RE = { uuid: /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/, sel: /^sel_[0-9a-f]{32}$/, gen: /^e[0-9]{1,6}-g[0-9]{10}-[0-9a-f]{12}$/,
    sha: /^[0-9a-f]{64}$/, ver: /^[0-9A-Za-z][0-9A-Za-z.+-]{0,39}$/, key: /^k[0-9]{1,4}$/, rule: /^V([1-9]|1[0-9]|20)$/,
    at: /^([0-9]{4})-([0-9]{2})-([0-9]{2})T([0-9]{2}):([0-9]{2}):([0-9]{2})(\.[0-9]{1,3})?(Z|([+-])([0-9]{2}):([0-9]{2}))$/,
    board: /^BD[0-9]{4,8}$/, file: /^[A-Z]{2}[0-9]{4,8}(?:-[A-Z0-9]{1,8})?$/, button: /^BB[0-9]{4,8}$/, md5: /^[0-9a-f]{32}$/,
    text: /^[^\x00-\x1f\x7f ](?:[^\x00-\x1f\x7f]*[^\x00-\x1f\x7f ])?$/,
    fname: /^(?![Cc][Oo][Nn](?:\.|$)|[Pp][Rr][Nn](?:\.|$)|[Aa][Uu][Xx](?:\.|$)|[Nn][Uu][Ll](?:\.|$)|[Cc][Oo][Mm][1-9](?:\.|$)|[Ll][Pp][Tt][1-9](?:\.|$))[^\\/:*?"<>|\x00-\x1f\x7f ][^\\/:*?"<>|\x00-\x1f\x7f]*$/ };
  /* Q-038 (Courier, part 1): Engine reports version 2 (docs/engine/courier/report-2.md, the courier repository's draft 0.1 mirrored): version 1's
   * four kinds plus five the courier (or the Engine's courier module) writes. Version 1 is still read exactly as before. */
  var ENGINE_REPORT_2 = 'piraiders-engine-report/2';
  var ENGINE_COURIER_KINDS = ['delivered', 'delivery_failed', 'no_space', 'button_map', 'courier_heartbeat', 'button_check'];
  /* Q-057 (contract 1.1, docs/engine/courier/report-3.md): version 3 holds one kind, button_check (a board's Daktronics buttons whose file is
   * missing on the machine), at most 16,384 bytes; version 2's envelope word for word. */
  var ENGINE_REPORT_3 = 'piraiders-engine-report/3';
  var ENGINE_JOBS = ['hype_videos', 'game_night_stills', 'logos', 'school_colours'];
  var ENGINE_JOB_STATES = ['off', 'ok', 'NO_FOLDER', 'FOLDER_MISSING', 'FOLDER_NOT_WRITABLE'];
  var ENGINE_DELIVERY_CODES = ['SYNC_TIMEOUT', 'CHECKSUM_MISMATCH', 'FOLDER_MISSING', 'FOLDER_NOT_WRITABLE', 'FILE_IN_USE', 'NO_SPACE', 'SEVERAL_FILES', 'NOT_TAKEN', 'INTERNAL_ERROR'];
  /** 64 hex characters (or any even count) → bytes. */
  function engineHexBytes(hex) { var out = []; hex = str(hex); for (var i = 0; i + 1 < hex.length; i += 2) out.push(parseInt(hex.substr(i, 2), 16)); return out; }
  /** HMAC-SHA256 (RFC 2104) on the pure SHA-256: key and message as bytes (or a string, as UTF-8) → 64 lowercase hex characters (8.2 mode B). */
  function engineHmac(key, msg) {
    var k = typeof key === 'string' ? engineUtf8(key) : Array.prototype.slice.call(key || []), m = typeof msg === 'string' ? engineUtf8(msg) : Array.prototype.slice.call(msg || []);
    if (k.length > 64) k = engineHexBytes(engineSha256(k));
    var ip = [], op = [];
    for (var i = 0; i < 64; i++) { var b = (k[i] || 0) & 255; ip.push(b ^ 0x36); op.push(b ^ 0x5c); }
    return engineSha256(op.concat(engineHexBytes(engineSha256(ip.concat(m)))));
  }
  var ENGINE_B32 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';
  /** RFC 4648 base32, upper case, no padding: 32 bytes → 52 characters (the pairing secret the owner types into the Engine). */
  function engineBase32(bytes) {
    var out = '', bits = 0, val = 0;
    for (var i = 0; i < bytes.length; i++) { val = (val << 8) | (bytes[i] & 255); bits += 8; while (bits >= 5) { out += ENGINE_B32.charAt((val >>> (bits - 5)) & 31); bits -= 5; } val &= (1 << bits) - 1; }
    if (bits > 0) out += ENGINE_B32.charAt((val << (5 - bits)) & 31);
    return out;
  }
  /** The other way; spaces, dashes and lower case are allowed (as typed). A character outside the alphabet → null. */
  function engineBase32Bytes(s) {
    s = str(s).toUpperCase().replace(/[\s-]/g, ''); var out = [], bits = 0, val = 0;
    for (var i = 0; i < s.length; i++) { var c = ENGINE_B32.indexOf(s.charAt(i)); if (c < 0) return null; val = (val << 5) | c; bits += 5; if (bits >= 8) { out.push((val >>> (bits - 8)) & 255); bits -= 8; } val &= (1 << bits) - 1; }
    return out;
  }
  /** A new pairing secret from random UUIDs the caller makes (Apps Script's Utilities.getUuid): 32 bytes from their random hex digits only
   * (the version digit and the variant's two fixed bits left out: 30 random hex digits per UUID). Throws when fewer than 64 digits are given. */
  function engineSecretFrom(uuids) {
    var hex = (uuids || []).map(function (u) { var h = str(u).toLowerCase().replace(/-/g, ''); return /^[0-9a-f]{32}$/.test(h) ? h.slice(0, 12) + h.slice(13, 16) + h.slice(17) : ''; }).join('');
    if (hex.length < 64) throw new Error('not enough random digits for a pairing secret');
    var bytes = engineHexBytes(hex.slice(0, 64));
    return { bytes: bytes, hex: hex.slice(0, 64), text: engineBase32(bytes).replace(/(.{4})(?=.)/g, '$1 ') };
  }
  /** The one code to enter on a machine (contract 8.2, One code): the secret's 13 groups, then a group that carries the key's number and a
   * check, so nobody sees or types a key number. 20 bits: n of k<n> (14 bits), then the first 6 bits of
   * SHA-256('piraiders-pairing/1:' + the 52 characters + ':' + keyId). An older Engine or courier takes the first 13 groups and k<n>. */
  function enginePairingCode(bytes, keyId) {
    var n = /^k[0-9]{1,4}$/.test(str(keyId)) ? +str(keyId).slice(1) : 0, body = engineBase32(bytes || []), last = '';
    if (n < 1 || body.length !== 52) throw new Error('not a pairing key');
    var bits = n * 64 + (parseInt(engineSha256('piraiders-pairing/1:' + body + ':k' + n).slice(0, 2), 16) >> 2);
    for (var i = 15; i >= 0; i -= 5) last += ENGINE_B32.charAt((bits >> i) & 31);
    return (body + last).replace(/(.{4})(?=.)/g, '$1 ');
  }
  /** Contract 8.2, Which PC a code is for: the file From Engine › paired.json, which lets a PC's Setup name the playback systems and tells which
   * one a typed code belongs to. rows: [{ installationId, boardKey, name, kind, keyId, hex }]. The check is made with the key, which can't be
   * worked out from it. */
  var ENGINE_PAIRED = 'piraiders-paired/1';
  function enginePairedDoc(rows) {
    var list = (rows || []).filter(function (r) { return ENGINE_LEAF_RE.test(str(r.installationId)) && /^k[0-9]{1,4}$/.test(str(r.keyId)) && /^[0-9a-f]{64}$/.test(str(r.hex)) && str(r.name).trim(); }).map(function (r) {
      return { installationId: str(r.installationId), boardKey: str(r.boardKey), name: str(r.name).replace(/[\u0000-\u001f\u007f]+/g, ' ').trim().slice(0, 100), kind: str(r.kind), keyId: str(r.keyId),
        check: engineHmac(engineHexBytes(r.hex), ENGINE_PAIRED + ':' + str(r.installationId) + ':' + str(r.keyId)) };
    }).sort(function (a, b) { return a.boardKey < b.boardKey ? -1 : a.boardKey > b.boardKey ? 1 : 0; });
    return { contractVersion: ENGINE_PAIRED, systems: list };
  }
  /** Strict UTF-8 → a string, or null (a broken sequence, an overlong form, a surrogate, past U+10FFFF). Bytes may be signed (Apps Script). */
  function engineUtf8Strict(bytes) {
    var b = bytes || [], n = b.length, i = 0, s = '';
    while (i < n) {
      var c = b[i++] & 255, need = 0, cp = 0, min = 0;
      if (c < 0x80) { s += String.fromCharCode(c); continue; }
      if (c >= 0xC2 && c <= 0xDF) { need = 1; cp = c & 31; min = 0x80; } else if (c >= 0xE0 && c <= 0xEF) { need = 2; cp = c & 15; min = 0x800; }
      else if (c >= 0xF0 && c <= 0xF4) { need = 3; cp = c & 7; min = 0x10000; } else return null;
      if (i + need > n) return null;
      for (var j = 0; j < need; j++) { var d = b[i++] & 255; if ((d & 0xC0) !== 0x80) return null; cp = (cp << 6) | (d & 63); }
      if (cp < min || cp > 0x10FFFF || (cp >= 0xD800 && cp <= 0xDFFF)) return null;
      if (cp > 0xFFFF) { cp -= 0x10000; s += String.fromCharCode(0xD800 + (cp >> 10), 0xDC00 + (cp & 1023)); } else s += String.fromCharCode(cp);
    }
    return s;
  }
  /** An instant as report.schema.json's observedAt: the pattern and a real calendar time. */
  function engineReportInstant(v) {
    var m = typeof v === 'string' ? ENGINE_RPT_RE.at.exec(v) : null; if (!m) return false;
    var y = +m[1], mo = +m[2], d = +m[3], last = [31, (y % 4 === 0 && y % 100 !== 0) || y % 400 === 0 ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31][mo - 1];
    return mo >= 1 && mo <= 12 && d >= 1 && d <= last && +m[4] <= 23 && +m[5] <= 59 && +m[6] <= 59 && (!m[9] || (+m[10] <= 23 && +m[11] <= 59));
  }
  /** report.schema.json by hand (Apps Script has no Ajv; the core suite checks that this agrees with the vendored Ajv on every probe and
   * fixture). m: a parsed message → '' when it fits, else a short reason. */
  /** Q-038: report-2.schema.json's five new parts by hand (engineReportShape calls it for a version 2 message once the kind and its parts are
   * known to fit). → '' or a short reason. */
  function engineCourierShape(m) {
    var isObj = function (o) { return !!o && typeof o === 'object' && !Array.isArray(o); }, isInt = function (v, lo, hi) { return typeof v === 'number' && Math.floor(v) === v && v >= lo && v <= hi; };
    var only = function (o, keys) { return Object.keys(o).filter(function (k) { return keys.indexOf(k) < 0; })[0]; };
    var has = function (o, keys) { return keys.every(function (k) { return engineHas(o, k); }); };
    var RE = ENGINE_RPT_RE, BIG = 9007199254740991, SEQ = 9999999999, len = function (s) { return Array.from(s).length; };
    var text = function (s) { return typeof s === 'string' && len(s) >= 1 && len(s) <= 64 && RE.text.test(s); };
    var fname = function (s) { return typeof s === 'string' && len(s) >= 1 && len(s) <= 120 && RE.fname.test(s) && !/[. ]$/.test(s); };
    var job = function (j) { return typeof j === 'string' && ENGINE_JOBS.indexOf(j) >= 0; };
    if (engineHas(m, 'deliveryFailure')) {
      var f = m.deliveryFailure; if (!isObj(f)) return 'deliveryFailure is not an object';
      if (only(f, ['code', 'willRetry']) !== undefined || !has(f, ['code', 'willRetry'])) return 'deliveryFailure fields';
      if (typeof f.code !== 'string' || ENGINE_DELIVERY_CODES.indexOf(f.code) < 0) return 'deliveryFailure.code';
      if (f.willRetry !== !/^(SEVERAL_FILES|NOT_TAKEN)$/.test(f.code)) return 'deliveryFailure.willRetry';
    }
    if (engineHas(m, 'delivery')) {
      var d = m.delivery; if (!isObj(d)) return 'delivery is not an object';
      if (only(d, ['boardKey', 'listSequence', 'fileKey', 'version', 'job', 'size', 'md5']) !== undefined || !has(d, ['boardKey', 'listSequence', 'fileKey', 'version', 'job'])) return 'delivery fields';
      if (typeof d.boardKey !== 'string' || !RE.board.test(d.boardKey)) return 'delivery.boardKey';
      if (!isInt(d.listSequence, 1, SEQ)) return 'delivery.listSequence';
      if (typeof d.fileKey !== 'string' || !RE.file.test(d.fileKey)) return 'delivery.fileKey';
      if (!isInt(d.version, 1, SEQ)) return 'delivery.version';
      if (!(d.job === null || job(d.job))) return 'delivery.job';
      if (engineHas(d, 'size') && !isInt(d.size, 1, 1099511627776)) return 'delivery.size';
      if (engineHas(d, 'md5') && !(typeof d.md5 === 'string' && RE.md5.test(d.md5))) return 'delivery.md5';
      var sized = engineHas(d, 'size') || engineHas(d, 'md5');
      if (m.kind === 'delivered' && (!has(d, ['size', 'md5']) || d.job === null)) return 'delivered needs size, md5 and a job';
      if (m.kind === 'delivery_failed') {
        if (sized) return 'delivery_failed carries size or md5';
        if ((d.job === null) !== /^(SEVERAL_FILES|NOT_TAKEN)$/.test(m.deliveryFailure.code)) return 'delivery.job against the code';
      }
    }
    if (engineHas(m, 'space')) {
      var s = m.space; if (!isObj(s)) return 'space is not an object';
      if (only(s, ['job', 'neededBytes', 'freeBytes']) !== undefined || !has(s, ['job', 'neededBytes', 'freeBytes'])) return 'space fields';
      if (!job(s.job)) return 'space.job';
      if (!isInt(s.neededBytes, 0, BIG) || !isInt(s.freeBytes, 0, BIG)) return 'space bytes';
    }
    if (engineHas(m, 'buttonMap')) {
      var b = m.buttonMap; if (!isObj(b)) return 'buttonMap is not an object';
      if (only(b, ['boardKey', 'buttons']) !== undefined || !has(b, ['boardKey', 'buttons'])) return 'buttonMap fields';
      if (typeof b.boardKey !== 'string' || !RE.board.test(b.boardKey)) return 'buttonMap.boardKey';
      if (!Array.isArray(b.buttons) || b.buttons.length > 100) return 'buttonMap.buttons';
      for (var i = 0; i < b.buttons.length; i++) {
        var x = b.buttons[i]; if (!isObj(x) || only(x, ['buttonKey', 'buttonName', 'fileName']) !== undefined || !has(x, ['buttonKey', 'buttonName', 'fileName'])) return 'buttonMap.buttons[' + i + ']';
        if (!(x.buttonKey === null || (typeof x.buttonKey === 'string' && RE.button.test(x.buttonKey)))) return 'buttonMap.buttons[' + i + '].buttonKey';
        if (!text(x.buttonName)) return 'buttonMap.buttons[' + i + '].buttonName';
        if (!fname(x.fileName)) return 'buttonMap.buttons[' + i + '].fileName';
      }
    }
    if (engineHas(m, 'courier')) {
      var c = m.courier; if (!isObj(c)) return 'courier is not an object';
      if (only(c, ['paused', 'boards', 'jobs']) !== undefined || !has(c, ['paused', 'boards', 'jobs'])) return 'courier fields';
      if (typeof c.paused !== 'boolean') return 'courier.paused';
      if (!Array.isArray(c.boards) || c.boards.length > 8) return 'courier.boards';  // empty on a machine with no board set up yet (1.0, E-f)
      if (c.boards.some(function (x) { return !isObj(x) || only(x, ['boardKey', 'listSequence']) !== undefined || !has(x, ['boardKey', 'listSequence']) || typeof x.boardKey !== 'string' || !RE.board.test(x.boardKey) || !(x.listSequence === null || isInt(x.listSequence, 1, SEQ)); })) return 'courier.boards item';
      if (!Array.isArray(c.jobs) || c.jobs.length > 8) return 'courier.jobs';
      if (c.jobs.some(function (x) { return !isObj(x) || only(x, ['job', 'state', 'waitingCount', 'folderFreeBytes']) !== undefined || !has(x, ['job', 'state', 'waitingCount', 'folderFreeBytes']) || !job(x.job) || typeof x.state !== 'string' || ENGINE_JOB_STATES.indexOf(x.state) < 0 || !isInt(x.waitingCount, 0, 2000) || !(x.folderFreeBytes === null || isInt(x.folderFreeBytes, 0, BIG)); })) return 'courier.jobs item';
    }
    if (engineHas(m, 'buttonCheck')) {  // Q-057 (version 3, report-3.schema.json): keys and counts only
      var k = m.buttonCheck; if (!isObj(k)) return 'buttonCheck is not an object';
      if (only(k, ['boardKey', 'buttonCount', 'missingCount', 'uncheckedCount', 'missing']) !== undefined || !has(k, ['boardKey', 'buttonCount', 'missingCount', 'uncheckedCount', 'missing'])) return 'buttonCheck fields';
      if (typeof k.boardKey !== 'string' || !RE.board.test(k.boardKey)) return 'buttonCheck.boardKey';
      if (!isInt(k.buttonCount, 0, 100) || !isInt(k.missingCount, 0, 100) || !isInt(k.uncheckedCount, 0, 100)) return 'buttonCheck counts';
      if (!Array.isArray(k.missing) || k.missing.length > 100 || k.missing.some(function (x) { return typeof x !== 'string' || !RE.button.test(x); })) return 'buttonCheck.missing';
      if (k.missing.some(function (x, i) { return k.missing.indexOf(x) !== i; })) return 'buttonCheck.missing twice';  // uniqueItems
    }
    return '';
  }
  /** Q-057, B1 (report-3.md), the part the schema can't say: missing and unchecked together at most the buttons, and no more keys than missing.
   * → true when broken (SCHEMA_INVALID). */
  function engineButtonCheckOver(m) {
    var k = m && m.buttonCheck; if (!k) return false;
    return k.missingCount + k.uncheckedCount > k.buttonCount || k.missing.length > k.missingCount;
  }
  /** R1 (version 2's amendment, S9): a key or string anywhere in v holding half of a surrogate pair (only reachable escaped, \ud800). */
  function engineLoneSurrogate(v) {
    var bad = function (s) { return /[\ud800-\udbff](?![\udc00-\udfff])|(^|[^\ud800-\udbff])[\udc00-\udfff]/.test(s); };
    if (typeof v === 'string') return bad(v);
    if (!v || typeof v !== 'object') return false;
    if (Array.isArray(v)) return v.some(engineLoneSurrogate);
    return Object.keys(v).some(function (k) { return bad(k) || engineLoneSurrogate(v[k]); });
  }
  /** D6, the part the schema can't say: each board and each job at most once in a courier heartbeat. → true when one repeats. */
  function engineCourierTwice(m) {
    var twice = function (list, k) { var seen = {}; return (list || []).some(function (x) { var v = 'k' + x[k]; if (seen[v]) return true; seen[v] = 1; return false; }); };
    return !!m.courier && (twice(m.courier.boards, 'boardKey') || twice(m.courier.jobs, 'job'));
  }
  function engineReportShape(m) {
    var isObj = function (o) { return !!o && typeof o === 'object' && !Array.isArray(o); }, isInt = function (v, lo, hi) { return typeof v === 'number' && Math.floor(v) === v && v >= lo && v <= hi; };
    var only = function (o, keys) { return Object.keys(o).filter(function (k) { return keys.indexOf(k) < 0; })[0]; };
    var fits = function (re, v) { return typeof v === 'string' && re.test(v); };  // Q-033: RegExp.test() reads ['<uuid>'] as '<uuid>'; the schema says string
    var descriptor = function (d, w) {
      if (!isObj(d)) return w + ' is not an object';
      var x = only(d, ['selectionId', 'generation', 'generationSequence', 'manifestSha256', 'playbackFingerprint']); if (x !== undefined) return w + ' has an extra field ' + x;
      if (!fits(ENGINE_RPT_RE.sel, d.selectionId)) return w + '.selectionId';
      if (!fits(ENGINE_RPT_RE.gen, d.generation)) return w + '.generation';
      if (!isInt(d.generationSequence, 1, 9999999999)) return w + '.generationSequence';
      if (!fits(ENGINE_RPT_RE.sha, d.manifestSha256)) return w + '.manifestSha256';
      if (!fits(ENGINE_RPT_RE.sha, d.playbackFingerprint)) return w + '.playbackFingerprint';
      return '';
    };
    if (!isObj(m)) return 'not an object';
    // Q-038: version 2 (1.0, E-d) carries the five new kinds only; version 1's four stay version 1.
    // Q-057: version 3 (1.1) has version 2's envelope and one kind, button_check.
    var v3 = m.contractVersion === ENGINE_REPORT_3, v2 = m.contractVersion === ENGINE_REPORT_2 || v3, v1parts = ['subject', 'available', 'failure', 'engine'], v2parts = v3 ? ['buttonCheck'] : ['delivery', 'deliveryFailure', 'space', 'buttonMap', 'courier'];
    var extra = only(m, ['contractVersion', 'messageId', 'installationId', 'reportEpoch', 'reportSequence', 'observedAt', 'engineVersion', 'feedId', 'epoch', 'kind', 'auth'].concat(v2 ? v2parts : v1parts));
    if (extra !== undefined) return 'an extra field ' + extra;
    if (m.contractVersion !== ENGINE_REPORT.contract && !v2) return 'contractVersion';
    if (!fits(ENGINE_RPT_RE.uuid, m.messageId)) return 'messageId';
    if (!fits(ENGINE_RPT_RE.uuid, m.installationId)) return 'installationId';
    if (!isInt(m.reportEpoch, 1, 999999)) return 'reportEpoch';
    if (!isInt(m.reportSequence, 1, 9999999999)) return 'reportSequence';
    if (!engineReportInstant(m.observedAt)) return 'observedAt';
    if (typeof m.engineVersion !== 'string' || !ENGINE_RPT_RE.ver.test(m.engineVersion)) return 'engineVersion';
    var needs = v3 ? { button_check: ['buttonCheck'] } : v2 ? { delivered: ['delivery'], delivery_failed: ['delivery', 'deliveryFailure'], no_space: ['space'], button_map: ['buttonMap'], courier_heartbeat: ['courier'] }
      : { prepared: ['subject'], preparation_failed: ['subject', 'failure'], update_available: ['subject', 'available'], heartbeat: ['engine'] };
    if (v2) {  // version 2's envelope: a courier installation is bound to no feed (both null); the Engine's courier module gives its feed
      if (!engineHas(m, 'feedId') || !(m.feedId === null || fits(ENGINE_RPT_RE.uuid, m.feedId))) return 'feedId';
      if (!engineHas(m, 'epoch') || (m.feedId === null ? m.epoch !== null : !isInt(m.epoch, 1, 999999))) return 'epoch';
    } else {
      if (!fits(ENGINE_RPT_RE.uuid, m.feedId)) return 'feedId';
      if (!isInt(m.epoch, 1, 999999)) return 'epoch';
    }
    var need = typeof m.kind === 'string' && engineHas(needs, m.kind) ? needs[m.kind] : null;  // a string only (an array ["heartbeat"] would find the key)
    if (!need) return 'kind';
    var parts = v2 ? v2parts : v1parts;
    for (var i = 0; i < parts.length; i++) { var p = parts[i]; if (engineHas(m, p) !== (need.indexOf(p) >= 0)) return engineHas(m, p) ? m.kind + ' carries ' + p : m.kind + ' without ' + p; }
    var w;
    if (engineHas(m, 'subject') && (w = descriptor(m.subject, 'subject'))) return w;
    if (engineHas(m, 'available') && (w = descriptor(m.available, 'available'))) return w;
    if (engineHas(m, 'failure')) {
      var f = m.failure; if (!isObj(f)) return 'failure is not an object';
      var fx = only(f, ['code', 'detail', 'willRetry']); if (fx !== undefined) return 'failure has an extra field ' + fx;
      if (!engineHas(f, 'code') || !engineHas(f, 'detail') || !engineHas(f, 'willRetry')) return 'failure is missing a field';
      if (ENGINE_FAILURE_CODES.indexOf(f.code) < 0) return 'failure.code';
      if (typeof f.willRetry !== 'boolean') return 'failure.willRetry';
      var dt = f.detail, ok = dt === null || typeof dt === 'string';
      if (ok && f.code === 'VALIDATION_FAILED') ok = dt === null || fits(ENGINE_RPT_RE.rule, dt);
      else if (ok && /^(ASSET_MISSING|ASSET_MISMATCH|DECODE_FAILED)$/.test(f.code)) ok = typeof dt === 'string' && ENGINE_RPT_RE.sha.test(dt);
      else if (ok && f.code === 'LIMIT_EXCEEDED') ok = ENGINE_LIMIT_DETAILS.indexOf(dt) >= 0;
      else if (ok) ok = dt === null;
      if (!ok) return 'failure.detail';
    }
    if (engineHas(m, 'engine')) {
      var e = m.engine; if (!isObj(e)) return 'engine is not an object';
      var ex = only(e, ['catalogSequence', 'rebindRequired', 'waitingCount']); if (ex !== undefined) return 'engine has an extra field ' + ex;
      if (!engineHas(e, 'catalogSequence') || !(e.catalogSequence === null || isInt(e.catalogSequence, 1, 9999999999))) return 'engine.catalogSequence';
      if (typeof e.rebindRequired !== 'boolean') return 'engine.rebindRequired';
      if (!isInt(e.waitingCount, 0, 4096)) return 'engine.waitingCount';
    }
    if (v2 && (w = engineCourierShape(m))) return w;
    if (engineHas(m, 'auth')) {
      var a = m.auth; if (!isObj(a)) return 'auth is not an object';
      var ax = only(a, ['alg', 'keyId', 'mac']); if (ax !== undefined) return 'auth has an extra field ' + ax;
      if (a.alg !== 'HMAC-SHA256') return 'auth.alg';
      if (typeof a.keyId !== 'string' || !ENGINE_RPT_RE.key.test(a.keyId)) return 'auth.keyId';
      if (typeof a.mac !== 'string' || !ENGINE_RPT_RE.sha.test(a.mac)) return 'auth.mac';
    }
    return '';
  }
  /** 8.1: the file name a message must have. */
  function engineReportName(m) { return 'r' + m.reportEpoch + '-s' + pad(m.reportSequence, 10) + '.json'; }
  /** 8.2 mode B: the mac over JCS(the message without auth), with the secret's bytes. */
  function engineReportMac(m, secret) { var c = {}; Object.keys(m).forEach(function (k) { if (k !== 'auth') c[k] = m[k]; }); return engineHmac(secret, engineJcs(c)); }
  /** The Engine's side of mode B, for tests and the fixtures: the message with its auth block. */
  function engineReportSign(m, secret, keyId) { var c = {}; Object.keys(m).forEach(function (k) { if (k !== 'auth') c[k] = m[k]; }); c.auth = { alg: 'HMAC-SHA256', keyId: keyId, mac: engineReportMac(c, secret) }; return c; }
  /** The generation number a generation's name carries (e1-g0000000017-… → 17). */
  function engineGenSeq(g) { var m = /-g([0-9]{10})-/.exec(str(g)); return m ? +m[1] : 0; }
  /** The Engine Reports tab's columns (8.6), in order. */
  var ENGINE_REPORT_COLS = ['Received', 'Installation', 'Report Epoch', 'Report Sequence', 'Message ID', 'Bytes SHA-256', 'Kind', 'Selection ID', 'Generation', 'Failure Code', 'Detail', 'Result', 'Observed At',
    'Board Key', 'File Key', 'Version', 'Job', 'List Sequence'];  // Q-038 (version 2, R12): the new kinds' keys, Sheet layout 2.202.0
  /** A heartbeat's Detail: numbers and fixed words only (8.6: no free text). */
  function engineBeatDetail(e, oldFeed) {
    return 'catalog ' + (e.catalogSequence === null ? 'none' : e.catalogSequence) + '; waiting ' + e.waitingCount + (e.rebindRequired ? '; rebind required' : '') + (oldFeed ? '; old feed' : '');
  }
  /** One file through R1–R9 (8.5), in order; the first rule that fails decides. file: { name, bytes (0–255 or signed), seenAt (ms, when the app
   * first saw this name), authOk (mode A only: Drive's metadata verdict; false = set aside unread), sha (optional: the bytes' SHA-256 when the
   * caller didn't download them, e.g. over 16,384 bytes) }. ctx: { installationId, mode ('A' | 'B'), key ({ keyId, secret (bytes) } or null),
   * feedId, epoch, published (descriptor → true when this feed published that generation), nowMs, rows (the tab's rows so far) }.
   * → { wait: true } (R2: not yet), { ignore: true } (R7: already recorded), or { result, msg, sha, oldFeed }. */
  function engineReportCheck(file, ctx) {
    var bytes = file.bytes || [], sha = file.sha || engineSha256(Array.prototype.map.call(bytes, function (b) { return b & 255; }));
    var rows = ctx.rows || [], out = function (result, msg, extra) { return Object.assign({ result: result, msg: msg || null, sha: sha }, extra || {}); };
    if (rows.some(function (r) { return str(r['Bytes SHA-256']) === sha; })) return { ignore: true, sha: sha };  // 8.1: a file already recorded is not read twice
    if (ctx.mode === 'A' && file.authOk === false) return out('NOT_AUTHORIZED');  // R6, mode A: Drive's metadata first; never parsed
    var late = function (code) { return +ctx.nowMs - +(file.seenAt || ctx.nowMs) < ENGINE_REPORT.graceMs ? { wait: true, sha: sha } : out(code); };  // R2
    if (file.sha || bytes.length > ENGINE_REPORT.maxBytes2) return late('UNREADABLE');  // R1 (version 2, 1.0): at most 131,072 bytes
    var text = engineUtf8Strict(bytes); if (text === null) return late('UNREADABLE');
    var p = engineParseStrict(text); if (p.error) return late('UNREADABLE');
    var m = p.value;
    if (bytes.length > ENGINE_REPORT.maxBytes && !(m && typeof m === 'object' && m.contractVersion === ENGINE_REPORT_2)) return late('UNREADABLE');  // R1: anything but version 2 stays at most 16,384
    if (engineLoneSurrogate(m)) return late('UNREADABLE');  // R1 (1.0, S9): half of a surrogate pair can't be put in JCS, so the mac would be ambiguous
    if (m && typeof m === 'object' && !Array.isArray(m) && engineHas(m, 'contractVersion') && m.contractVersion !== ENGINE_REPORT.contract && m.contractVersion !== ENGINE_REPORT_2 && m.contractVersion !== ENGINE_REPORT_3) return out('UNKNOWN_VERSION');  // R1 (1.1): /1, /2 and /3
    if (engineReportShape(m) || engineCourierTwice(m) || engineButtonCheckOver(m)) return late('SCHEMA_INVALID');  // D6's "at most once" and B1 are SCHEMA_INVALID too
    if (str(file.name) !== engineReportName(m) || m.installationId !== str(ctx.installationId)) return out('NAME_MISMATCH', m);  // R3
    var courierKind = ENGINE_COURIER_KINDS.indexOf(m.kind) >= 0;
    var oldFeed = !courierKind && (m.feedId !== str(ctx.feedId) || +m.epoch !== +ctx.epoch);  // R4, version 1's kinds only (E1: a heartbeat is recorded and shown)
    if (oldFeed && m.kind !== 'heartbeat') return out('FEED_MISMATCH', m);
    var pub = typeof ctx.published === 'function' ? ctx.published : function () { return false; };  // R5
    if (m.subject && !pub(m.subject)) return out('NOT_PUBLISHED', m);
    if (m.available && (!pub(m.available) || m.available.selectionId !== m.subject.selectionId || +m.available.generationSequence <= +m.subject.generationSequence)) return out('NOT_PUBLISHED', m);
    if (courierKind && engineCourierUnpublished(m, ctx)) return out('NOT_PUBLISHED', m);  // D1, D5, D6
    if (ctx.mode !== 'A') {  // R6, mode B: the current key only (re-pairing retires the old one at once)
      var k = ctx.key, a = m.auth;
      if (!k || !k.secret || !a || a.keyId !== k.keyId || a.mac !== engineReportMac(m, k.secret)) return out('NOT_AUTHORIZED', m);
    }
    var same = rows.filter(function (r) { return str(r['Message ID']) === m.messageId && str(r.Installation) === m.installationId; });  // R7
    if (same.length) return same.some(function (r) { return str(r['Bytes SHA-256']) === sha; }) ? { ignore: true, sha: sha } : out('MESSAGE_CONFLICT', m);
    var mine = rows.filter(function (r) { return str(r.Installation) === m.installationId && r.Result !== undefined && ENGINE_REPORT_SET_ASIDE.indexOf(str(r.Result)) < 0; });
    if (mine.some(function (r) { return +r['Report Epoch'] === m.reportEpoch && +r['Report Sequence'] === m.reportSequence; })) return out('SEQUENCE_CONFLICT', m);  // R8
    var high = mine.filter(function (r) { return str(r.Result) === 'applied'; }).reduce(function (h, r) { var e = +r['Report Epoch'], s = +r['Report Sequence']; return !h || e > h[0] || (e === h[0] && s > h[1]) ? [e, s] : h; }, null);
    if (high && (m.reportEpoch < high[0] || (m.reportEpoch === high[0] && m.reportSequence < high[1]))) return out('STALE', m, { oldFeed: oldFeed });  // R9
    return out('applied', m, { oldFeed: oldFeed });
  }
  /** Q-038 (1.0, D1, S8): the journal the Scheduler keeps per board: the highest listSequence published (top) and, per fileKey, its newest 20
   * versions with their size, md5 and the first listSequence that carried each. j: the journal so far (or null); list: { listSequence, files:
   * [{ fileKey, version, size, md5 }] } as published. → a new journal (j is not changed). */
  var ENGINE_JOURNAL_VERSIONS = 20;
  function engineJournalAdd(j, list) {
    var out = { top: Math.max(+(j && j.top) || 0, +list.listSequence || 0), files: {} }, seq = +list.listSequence;
    Object.keys((j && j.files) || {}).forEach(function (k) { out.files[k] = j.files[k].map(function (x) { return Object.assign({}, x); }); });
    (list.files || []).forEach(function (e) {
      var k = str(e.fileKey), vs = out.files[k] || (out.files[k] = []), had = vs.filter(function (x) { return +x.version === +e.version; })[0];
      if (had) { if (seq < +had.first) had.first = seq; return; }
      vs.push({ version: +e.version, size: +e.size, md5: str(e.md5), first: seq });
      vs.sort(function (a, b) { return a.version - b.version; });
      if (vs.length > ENGINE_JOURNAL_VERSIONS) vs.splice(0, vs.length - ENGINE_JOURNAL_VERSIONS);
    });
    return out;
  }
  /** Q-038, D1, D5 and D6 (1.0): a version 2 kind about a board the installation doesn't serve, or a delivery of a version the board's journal
   * doesn't hold first published at or below the delivery's listSequence, or a listSequence above the board's highest (or, for delivered,
   * another size or md5). ctx.serves(installationId) → the board keys that machine serves; ctx.journal(boardKey) → engineJournalAdd's journal,
   * or null. Both absent: nothing is served, so every such report but an empty courier heartbeat is NOT_PUBLISHED. → true when set aside. */
  function engineCourierUnpublished(m, ctx) {
    var served = (typeof ctx.serves === 'function' ? ctx.serves(m.installationId) : null) || [], serves = function (b) { return served.indexOf(b) >= 0; };
    if (m.delivery) {
      var d = m.delivery; if (!serves(d.boardKey)) return true;
      var j = typeof ctx.journal === 'function' ? ctx.journal(d.boardKey) : null;
      if (!j || !(+j.top >= d.listSequence)) return true;
      var e = ((j.files && engineHas(j.files, d.fileKey) ? j.files[d.fileKey] : null) || []).filter(function (x) { return +x.version === d.version && +x.first <= d.listSequence; })[0];
      if (!e) return true;
      if (m.kind === 'delivered' && (+e.size !== d.size || str(e.md5) !== d.md5)) return true;
    }
    if (m.buttonMap && !serves(m.buttonMap.boardKey)) return true;
    if (m.buttonCheck && !serves(m.buttonCheck.boardKey)) return true;  // Q-057, B2: a key in missing the board lacks is never a reason
    if (m.courier && m.courier.boards.some(function (b) { return !serves(b.boardKey); })) return true;
    return false;
  }
  /** Q-038: a version 2 kind's Detail on the tab: numbers and closed codes only (no button or file names, no paths: 8.6, R12). The keys have
   * columns of their own (engineReportRow). */
  function engineCourierDetail(m) {
    var s = m.space, b = m.buttonMap, c = m.courier, k = m.buttonCheck;
    if (s) return 'needed ' + s.neededBytes + '; free ' + s.freeBytes;
    // Q-057 (R12 1.1): the three counts, then the missing buttons' keys (keys, never names: 8.6 allows them)
    if (k) return 'buttons ' + k.buttonCount + '; missing ' + k.missingCount + '; unchecked ' + k.uncheckedCount + '; keys ' + (k.missing.length ? k.missing.join(' ') : 'none');
    if (b) return 'buttons ' + b.buttons.length;
    if (c) return 'boards ' + (c.boards.length ? c.boards.map(function (x) { return x.boardKey + ' ' + (x.listSequence === null ? 'none' : x.listSequence); }).join(', ') : 'none') +
      '; jobs ' + (c.jobs.length ? c.jobs.map(function (j) { return j.job + ' ' + j.state + ' ' + j.waitingCount + ' ' + (j.folderFreeBytes === null ? 'none' : j.folderFreeBytes); }).join(', ') : 'none') + (c.paused ? '; paused' : '');
    return '';
  }
  /** One value of a Detail written by engineCourierDetail ('needed', 'boards', 'jobs', …), or ''. */
  function engineDetailPart(detail, name) { var m = new RegExp('(?:^|; )' + name + ' ([^;]*)').exec(str(detail)); return m ? m[1] : ''; }
  /** The applied rows kept one at a time (E5, R12): a heartbeat and a courier heartbeat per installation (never replacing each other), a
   * no_space per (installation, job). → a key or ''. */
  function engineReportOne(r) {
    var k = str(r.Kind), i = str(r.Installation);
    if (k === 'heartbeat') return 'hb:' + i;
    if (k === 'courier_heartbeat') return 'chb:' + i;
    if (k === 'no_space') return 'ns:' + i + ':' + str(r.Job);
    if (k === 'button_check') return engineReportPin(r);  // Q-057 (R12 1.1): one row per (installation, board), newest wins; an older one isn't recorded
    return '';
  }
  /** R10, R12 (version 2): the rows never trimmed while newest: each installation's latest word on a (board, file), its latest button map per board. */
  function engineReportPin(r) {
    var k = str(r.Kind), i = str(r.Installation);
    if (k === 'delivered' || k === 'delivery_failed') return 'file:' + i + ':' + str(r['Board Key']) + ':' + str(r['File Key']);
    if (k === 'button_map') return 'bm:' + i + ':' + str(r['Board Key']);
    if (k === 'button_check') return 'bc:' + i + ':' + str(r['Board Key']);  // Q-057 (R12 1.1)
    return '';
  }
  /** Q-038 (R10, R12, report-2.md › the new kinds): what the couriers last said, from the tab. → { files: { <boardKey>: { <fileKey>:
   * { <installationId>: { kind, list, version, job, code, willRetry, at } } } }, couriers: { <installationId>: { at, observedAt, paused, boards:
   * { <boardKey>: listSequence or null }, jobs: { <job>: { state, waiting, free } } } }, space: { <installationId>: { <job>: { needed, free, at } } },
   * buttonMaps: { <installationId>: { <boardKey>: { buttons, at } } } }. Within one installation the newest by (reportEpoch, reportSequence). */
  function engineCourierStatus(rows) {
    var files = {}, couriers = {}, space = {}, maps = {}, checks = {}, num =function (v) { return v === 'none' || v === '' || v === undefined || v === null ? null : +v; };
    var later = function (r, q) { if (!q) return true; var a = [+r['Report Epoch'] || 0, +r['Report Sequence'] || 0], b = [+q['Report Epoch'] || 0, +q['Report Sequence'] || 0]; return a[0] > b[0] || (a[0] === b[0] && a[1] > b[1]); };
    var put = function (o, k1, k2, r, v) { var a = o[k1] || (o[k1] = {}); if (!a[k2] || later(r, a[k2]._r)) a[k2] = Object.assign({ _r: r }, v); };
    (rows || []).forEach(function (r) {
      if (str(r.Result) !== 'applied') return;
      var k = str(r.Kind), i = str(r.Installation), d = str(r.Detail), at = str(r.Received), code = str(r['Failure Code']);
      if (k === 'delivered' || k === 'delivery_failed') {
        var b = str(r['Board Key']), byFile = files[b] || (files[b] = {});
        put(byFile, str(r['File Key']), i, r, { kind: k, list: num(r['List Sequence']), version: num(r.Version), job: str(r.Job) || null, code: code,
          willRetry: k === 'delivery_failed' && !/^(SEVERAL_FILES|NOT_TAKEN)$/.test(code), at: at, observedAt: str(r['Observed At']) });
      } else if (k === 'no_space') put(space, i, str(r.Job), r, { needed: num(engineDetailPart(d, 'needed')), free: num(engineDetailPart(d, 'free')), at: at,
        ord: [+r['Report Epoch'] || 0, +r['Report Sequence'] || 0], observedAt: str(r['Observed At']) });  // Q-058: a newer courier heartbeat says whether there's room now
      else if (k === 'button_map') put(maps, i, str(r['Board Key']), r, { buttons: num(engineDetailPart(d, 'buttons')), at: at });
      else if (k === 'button_check') {  // Q-057: the board's pointer checks on that machine (keys only)
        var ks = engineDetailPart(d, 'keys');
        put(checks, i, str(r['Board Key']), r, { buttons: num(engineDetailPart(d, 'buttons')) || 0, missing: num(engineDetailPart(d, 'missing')) || 0, unchecked: num(engineDetailPart(d, 'unchecked')) || 0,
          keys: ks && ks !== 'none' ? ks.split(' ').filter(function (x) { return ENGINE_RPT_RE.button.test(x); }) : [], at: at, observedAt: str(r['Observed At']) });
      }
      else if (k === 'courier_heartbeat' && (!couriers[i] || later(r, couriers[i]._r))) {
        var boards = {}, jobs = {}, bs = engineDetailPart(d, 'boards'), js = engineDetailPart(d, 'jobs');
        if (bs !== 'none') bs.split(', ').forEach(function (x) { var p = x.split(' '); if (p[0]) boards[p[0]] = num(p[1]); });
        if (js !== 'none') js.split(', ').forEach(function (x) { var p = x.split(' '); if (p[0]) jobs[p[0]] = { state: p[1], waiting: num(p[2]), free: num(p[3]) }; });
        couriers[i] = { _r: r, at: at, observedAt: str(r['Observed At']), paused: /; paused$/.test(d), boards: boards, jobs: jobs, ord: [+r['Report Epoch'] || 0, +r['Report Sequence'] || 0] };
      }
    });
    var strip = function (o) { Object.keys(o).forEach(function (a) { if (o[a]._r) delete o[a]._r; else Object.keys(o[a]).forEach(function (b) { delete o[a][b]._r; }); }); };
    [space, maps, couriers, checks].forEach(strip); Object.keys(files).forEach(function (b) { strip(files[b]); });
    return { files: files, couriers: couriers, space: space, buttonMaps: maps, buttonChecks: checks };
  }
  /** Q-057 (decision J): Library › Board › Health check for one machine, from the tab's rows (engineCourierStatus), the board lists' state
   * (feedBoardsStateRead_) and what it copied (courierCopied). Per board it serves: logos n of n (the logo entries in its last list: home teams' and opponents', every school's on a board the Engine serves (Q-083);
   * copied = its newest word is the listed version or newer), colours only where the machine takes them (its school_colours job is on),
   * and its last button check. id: the installation; boards: the board keys it serves. → [{ board, logos: { have, of } or null (no list yet),
   * colours: { got (true when copied) } or null (not taken, or no colours file), check: { buttons, missing, unchecked, keys, at } or null }]. */
  function courierHealth(id, boards, st, copied, status) {
    var c = (status.couriers || {})[id], checks = (status.buttonChecks || {})[id] || {}, job = c && c.jobs ? c.jobs.school_colours : null;
    var takes = !!(job && job.state && job.state !== 'off');
    return (boards || []).map(function (bk) {
      var b = st && st.boards ? st.boards[bk] : null, got = (copied || {})[bk] || {}, v = (b && b.versions) || {};
      var has = function (fk) { var x = got[fk], want = v[fk] ? +v[fk].version : 0; return !!(x && want && +x.got >= want); };
      var logos = b && Array.isArray(b.logos) ? { have: b.logos.filter(has).length, of: b.logos.length } : null;
      var ck = bk + '-COLOURS', colours = takes && b && b.colours && v[ck] ? { got: has(ck) } : null;
      var k = checks[bk];
      return { board: bk, logos: logos, colours: colours, check: k ? { buttons: k.buttons, missing: k.missing, unchecked: k.unchecked, keys: k.keys.slice(), at: k.at } : null };
    });
  }
  /** Q-040 part 3a (decision L, report-2.md D2): Copied to the drive, from the tab's rows and the board lists' state (feedBoardsStateRead_:
   * { boards: { <boardKey>: { versions: { <fileKey>: { version } } } } }). Per board and file, the highest version any machine's newest word
   * says it copied (a newer delivery_failed is that machine's word: nothing copied). → { <boardKey>: { <fileKey>: { version (published now; a file
   * the state names no version for is left out), got, at } } }; a file no machine copied is left out. */
  /*END SERVER-ONLY*/
  /* Q-055: the page reads these too (the To-do's courier button items, Undo of a machine's button changes). */
  /** Q-055 (decision M, report-2.md D5): the Settings line that keeps each board's last button list from a machine: what it changed (for Undo)
   * and where its (reportEpoch, reportSequence) stood, so an older list never undoes a newer one. */
  /** Q-057 (decision J, report-3.md B2): a machine's button check in his names. check: courierHealth's { missing, keys }. A key the board has
   * gives its button's name; a key it doesn't have and a missing button with no key yet are "made on the machine" (counted, never named).
   * → { names: [button names, in the board's order], made: n }. */
  function buttonCheckNames(M, boardKey, check) {
    if (!check) return { names: [], made: 0 };
    var want = {}; (check.keys || []).forEach(function (k) { want[str(k)] = 1; });
    var mine = (M.boardButtons || []).filter(function (b) { return b.board === str(boardKey) && want[b.key]; });
    return { names: mine.map(function (b) { return b.label; }), made: Math.max(0, (+check.missing || 0) - mine.length) };
  }
  /** Q-057: the Health check's chip on Library › Board's list: over every machine's boards, the buttons whose file is missing, the logos not
   * copied, the colours files not copied and the buttons that couldn't be checked. machines: apiMachines' list. */
  function courierHealthSum(machines) {
    var out = { buttons: 0, logos: 0, colours: 0, unchecked: 0, known: 0 };  // known: boards with any word yet (bug-check: no data is never "All there")
    (machines || []).forEach(function (m) {
      (m.health || []).forEach(function (h) {
        if (h.check || h.logos || h.colours) out.known++;
        if (h.check) { out.buttons += +h.check.missing || 0; out.unchecked += +h.check.unchecked || 0; }
        if (h.logos) out.logos += Math.max(0, (+h.logos.of || 0) - (+h.logos.have || 0));
        if (h.colours && !h.colours.got) out.colours++;
      });
    });
    return out;
  }
  function logosHealth(M, machines, err) {
    var n = M.schools.filter(function (s) { return s.active !== false && (schoolLogo(s) || girlsLogo(s)); }).length, use = {}, rows = [];
    var out = function (state, words, title) { return { n: n, state: state, words: words, title: title || '', rows: rows }; };
    if (err || !machines) return out('wait', err ? 'Couldn’t read the machines' : 'Checking the machines…', str(err));
    var name = function (k) { var b = M.boardByKey[k]; return b ? b.name : k; }, line = function (r) { return r.machine + ': ' + r.have + ' of ' + plural(r.of, 'logo') + ' copied for ' + r.board; };
    boardHealthRows(M).forEach(function (b) { use[b.key] = 1; });
    machines.forEach(function (m) { (m.health || []).forEach(function (h) { if (use[h.board] && h.logos && h.logos.of > 0) rows.push({ machine: name(m.board), board: name(h.board), have: +h.logos.have || 0, of: +h.logos.of }); }); });
    var behind = rows.filter(function (r) { return r.have < r.of; }), who = [];
    behind.forEach(function (r) { if (who.indexOf(r.machine) < 0) who.push(r.machine); });
    return !rows.length ? out('wait', 'Not on a machine yet') : !behind.length ? out('ok', 'Synced on every machine', rows.map(line).join('\n'))
      : out('warn', who.length > 1 ? who.length + ' machines are behind' : who[0] + ' is behind', 'Behind: ' + behind.map(line).join('\n'));
  }
  var BUTTON_MAP_KEY = 'Button Map: ';
  function buttonMapRead(v) {
    var o; try { o = JSON.parse(str(v) || 'null'); } catch (e) { return null; }
    if (!o || typeof o !== 'object' || Array.isArray(o)) return null;
    // bug-check: a damaged line never breaks the To-do: its lists are lists of objects, or none
    var list = function (a) { return Array.isArray(a) ? a.filter(function (x) { return x && typeof x === 'object' && !Array.isArray(x); }) : []; };
    o.changed = list(o.changed); o.added = list(o.added);
    return o;
  }
  /** A Board Buttons row's file name as the board list gives it (P7): File It Plays, else a hype video's steady name (board: its Boards row),
   * else Name. */
  function buttonPlays(r, board) {
    if (str(r && r['File It Plays'])) return str(r['File It Plays']);
    return HYPE_VIDEO_RE.test(str(r && r.Name)) && board ? hypeSteadyName({ school: str(board.School), name: str(board.Name) }, { name: str(r.Name), label: str(r.Label) || str(r.Name) }) : str(r && r.Name);
  }
  /** Q-055 (decision M): one applied button_map against the board's buttons. Newest wins: a button he changed in the app after the machine's
   * list was written (Updated At later than its observedAt, both Central time) keeps his; a list older than the board's last one changes
   * nothing. A button the board doesn't have (no key, or another board's) is found by its name or file name, else added (D5): not in use
   * (it plays a game's own file, never a season file), loaded this year, noted as made on the machine. Never removes a button.
   * rows: Board Buttons; map: engineIngest's { installationId, boardKey, buttons, observedAt, epoch, seq }; o: { now (local), year, last (the
   * board's Settings line, read), newKey () → a new Button Key, machine (the Playback machine row's key) }.
   * → { skip (older than the last list), patches: [{ key, fields }], adds: [row], record (the new Settings line, an object) }. */
  function buttonMapApply(rows, map, o) {
    o = o || {}; var last = o.last || null, out = { skip: false, patches: [], adds: [], record: null };
    if (last && (+last.epoch > map.epoch || (+last.epoch === map.epoch && +last.seq >= map.seq))) { out.skip = true; return out; }
    var seen = String(map.observedAt || '').slice(0, 19), mine = (rows || []).filter(function (r) { return str(r['Board Key']) === map.boardKey && str(r['Button Key']); }), changed = [], added = [], used = {};
    (map.buttons || []).forEach(function (x) {
      var name = str(x.buttonName), file = str(x.fileName), r = null;
      if (x.buttonKey) r = mine.filter(function (q) { return str(q['Button Key']) === x.buttonKey; })[0] || null;
      if (!r) r = mine.filter(function (q) { return !used[str(q['Button Key'])] && norm(q.Label) === norm(name); })[0] || mine.filter(function (q) { return !used[str(q['Button Key'])] && str(q['File It Plays']) && str(q['File It Plays']).toLowerCase() === file.toLowerCase(); })[0] || null;
      if (r) {
        var k = str(r['Button Key']); if (used[k]) return; used[k] = 1;
        if (seen && str(r['Updated At']) > seen) return;  // his edit in the app is newer: the next board list takes it to the machine
        var f = {};
        if (str(r.Label) !== name) f.Label = name;
        if (buttonPlays(r, o.board) !== file) f['File It Plays'] = file;
        if (!Object.keys(f).length) return;
        f['Updated At'] = seen || str(o.now);  // bug-check: the list's own time, so the machine's next list is never taken for his newer edit
        out.patches.push({ key: k, fields: f });
        changed.push({ key: k, label: name, plays: file, wasLabel: str(r.Label), wasPlays: str(r['File It Plays']) });
        return;
      }
      var nk = o.newKey(); used[nk] = 1;
      var row = { 'Button Key': nk, 'Board Key': map.boardKey, Label: name, Name: '', 'File It Plays': file, Link: '', 'Drive ID': '', 'Event Types': '', School: '', 'Season From': '', 'Season To': '',
        'Contact Key': '', Active: false, 'Loaded For': str(o.year), Notes: 'Made on the board machine', 'Picture Info': '', 'Updated At': str(o.now) };
      out.adds.push(row); mine.push(row); added.push({ key: nk, label: name, plays: file });
    });
    var rec = { epoch: map.epoch, seq: map.seq, inst: str(map.installationId), machine: str(o.machine || (last && last.machine)) };
    if (changed.length || added.length) Object.assign(rec, { at: str(o.now), changed: changed.slice(0, 100), added: added.slice(0, 100), undone: false });
    else if (last) ['at', 'changed', 'added', 'undone', 'machine'].forEach(function (k) { if (last[k] !== undefined && (k !== 'machine' || !rec.machine)) rec[k] = last[k]; });
    out.record = rec;
    return out;
  }
  /** Q-055: Undo of a board's last button list from a machine (as buttonMapRead gives it): the patches that put each changed button back as it
   * was (a button changed again since is left alone) and the added buttons to remove. db: the page's tables. → { patches: [{ key, fields }], dels: [keys] }. */
  function buttonMapUndo(db, rec) {
    var out = { patches: [], dels: [] }; if (!rec || rec.undone) return out;
    var by = {}, bds = {}; (db['Board Buttons'] || []).forEach(function (r) { by[str(r['Button Key'])] = r; }); (db.Boards || []).forEach(function (r) { bds[str(r['Board Key'])] = r; });
    var plays = function (r) { return buttonPlays(r, bds[str(r['Board Key'])]); };
    (rec.changed || []).forEach(function (c) {
      var r = by[str(c.key)]; if (!r || str(r.Label) !== str(c.label) || plays(r) !== str(c.plays)) return;
      out.patches.push({ key: str(c.key), fields: { Label: str(c.wasLabel), 'File It Plays': str(c.wasPlays) } });
    });
    (rec.added || []).forEach(function (a) { var r = by[str(a.key)]; if (r && str(r.Label) === str(a.label) && plays(r) === str(a.plays)) out.dels.push(str(a.key)); });
    return out;
  }
  /** Q-055: the To-do's courier button items. machines: apiMachines' list (each { board (its Playback machine row), newButtons: [{ board, fileKey,
   * name, fileName, copied }] }); db: for the To-do Log. Decision N: one "Make a Daktronics button on <machine>" per new still or video the
   * machine copied in (one not copied yet waits), gone once a button plays it (the machine's next button list) or ticked. Decision M: one item
   * per board whose last button list from a machine changed or added buttons, with Undo, gone once ticked or undone. */
  function courierButtonTodo(M, machines, today, db) {
    var out = [], S = (M && M.settings) || {}, log = {};
    if (!M || M.readOnly) return out;  // bug-check: a closed year can't tick or undo them (live state, like the App URL item)
    ((db || {})['To-do Log'] || []).forEach(function (r) { if (str(r['School Year']) === M.year) log[str(r.Item)] = str(r.State) === 'Skipped' ? 'skipped' : 'done'; });
    var nameOf = function (key) { var b = M.boardByKey && M.boardByKey[str(key)]; return b ? b.name : 'the machine'; }, the = function (n) { return /^the /i.test(n) ? n : 'the ' + n; };
    (machines || []).forEach(function (m) {
      var seen = {};
      (m.newButtons || []).forEach(function (x) {
        if (!x.copied) return;
        var item = 'DAKBTN-' + hashText(str(m.board) + '|' + str(x.board) + '|' + str(x.fileKey) + '|' + str(x.fileName)).slice(0, 10); if (seen[item]) return; seen[item] = 1;
        out.push({ id: item + '|' + today, item: item, source: 'board', group: 'prep', title: 'Make a Daktronics button on ' + the(nameOf(m.board)), due: today, byItem: true, state: log[item] || '', auto: true,
          autoText: 'a Daktronics button on the machine plays it', note: 'Name: ' + str(x.name) + ' · Plays: ' + str(x.fileName) + ' (already there)', go: 'dakbtn:' + item, key: item, superseded: false,
          dak: { machine: str(m.board), board: str(x.board), name: str(x.name), fileName: str(x.fileName) } });
      });
    });
    Object.keys(S).filter(function (k) { return k.indexOf(BUTTON_MAP_KEY) === 0; }).sort().forEach(function (k) {
      var rec = buttonMapRead(S[k]), board = k.slice(BUTTON_MAP_KEY.length); if (!rec || rec.undone || !rec.at) return;
      var ch = (rec.changed || []).length, ad = (rec.added || []).length; if (!ch && !ad) return;
      var item = 'BTNMAP-' + board + '-' + str(rec.at).replace(/\D/g, '').slice(0, 14);
      var names = (rec.changed || []).concat(rec.added || []).map(function (x) { return str(x.label); });
      out.push({ id: item + '|' + str(rec.at).slice(0, 10), item: item, source: 'board', group: 'prep', title: 'Daktronics buttons changed on ' + the(nameOf(rec.machine)) + ': ' + [ch ? ch + ' changed' : '', ad ? ad + ' new' : ''].filter(Boolean).join(', '),
        due: str(rec.at).slice(0, 10), byItem: true, state: log[item] || '', auto: false, note: names.slice(0, 3).join(', ') + (names.length > 3 ? ' and ' + (names.length - 3) + ' more' : '') + ' · Undo these restores them',
        go: 'btnmap:' + board, key: item, superseded: false });
    });
    return out;
  }
  /** Q-056 (decision G): Today › Needs you, one row per file a board's courier holds until a game ends (apiMachines' machines, each with held:
   * [{ board, fileKey, version, kind, name, eventKey, until }]); two machines serving one board give one row. The page adds Send now and Wait
   * until after. → [{ id, ws, level, title, sub, due, board, fileKey, version }]. Never in a closed year (no press there). */
  function courierHeldRows(M, machines, now) {
    var out = [], seen = {};
    if (!M || M.readOnly) return out;
    (machines || []).forEach(function (m) {
      (m.held || []).forEach(function (h) {
        var id = 'held:' + str(h.board) + ':' + str(h.fileKey) + ':' + (+h.version || 0); if (seen[id]) return; seen[id] = 1;
        var ev = (M.eventByKey && M.eventByKey[str(h.eventKey)]) || ((M.boardEvents || []).filter(function (e) { return e.key === str(h.eventKey); })[0]) || null;
        var bd = M.boardByKey && M.boardByKey[str(h.board)], end = str(h.until).slice(11, 16), game = ev ? str(ev.name) : 'the game';
        out.push({ id: id, ws: 'crew', level: 'warn', board: str(h.board), fileKey: str(h.fileKey), version: +h.version || 0,
          title: 'Waiting until after ' + game + ': ' + (str(h.name) || 'a file'),
          sub: (bd ? bd.name : 'The display') + ' gets it when the game ends' + (/^\d\d:\d\d$/.test(end) ? ' (' + fmtTime(end) + ')' : '') + '. Send now copies it during the game; a file on the display’s screen is never replaced.',
          due: dayOf(now) });
      });
    });
    return out;
  }
  // ADR: docs/adr/engine-send-now.md
  function engineHeldRows(M, held, now) {
    var out = [], seen = {};
    if (!M || M.readOnly) return out;
    (held || []).forEach(function (h) {
      var id = 'eheld:' + str(h.eventKey) + ':' + str(h.selectionId) + ':' + (+h.generationSequence || 0); if (seen[id]) return; seen[id] = 1;
      var ev = M.eventByKey && M.eventByKey[str(h.eventKey)], bd = M.boardByKey && M.boardByKey[str(h.board)], end = str(h.until).slice(11, 16);
      out.push({ id: id, ws: 'crew', level: 'warn', eventKey: str(h.eventKey), selectionId: str(h.selectionId), generationSequence: +h.generationSequence || 0,
        title: 'Waiting until after ' + (ev ? str(ev.name) : str(h.eventName) || 'the game') + ': ' + (str(h.name) || 'media'),
        sub: (bd ? bd.name : str(h.boardName) || 'The playback system') + ' gets it when the game ends' + (/^\d\d:\d\d$/.test(end) ? ' (' + fmtTime(end) + ')' : '') + '. Send now loads it during the game; the Engine never replaces what is on air.',
        due: dayOf(now) });
    });
    return out;
  }
  /** Q-058 (Courier part 3f): the courier's failures on Today › Needs you (apiMachines' machines, each with problems: courierProblems', health:
   * one entry per board its row serves, name: as the page names it). A job's folder missing (or not writable, or none picked), no space for a job,
   * a file not copied 15 minutes after the machine's failure, a file no machine serving that board takes (every one of them said NOT_TAKEN for
   * that version). → [{ id, ws, level, title, sub, due, machine, board }]. Never in a closed year. */
  /** Q-069: Today › Needs you: an Engine machine that is sent nothing. machines: every machine apiMachines lists (as engineServedBoards';
   * name: as the page names it; paired; catalog2: its signed capabilities file says it reads catalog version 2). Pass them all: the catalog
   * version is decided over every paired machine, as the server's feedCatalogPlan_ does. → [{ id, ws, level, machine, board, title, sub, due }], by id.
   * An old Engine beside one that reads version 2 always gets a line: it can't read the catalog that goes out. The others are never held back by it.
   * Q-096: only when that is true (EVENT_CATALOG_2.md section 4). Its row serves no scoreboard and no coming game or recurring media is on the
   * row itself, and either the catalog is version 2, its machine is in a systems entry (every game at its venue, Q-073) but its row belongs to
   * no venue (a machine in no systems entry keeps everything version 2 sends: never a line), or it is version 1 and that whole catalog is
   * empty (every machine keeps all of it: what any Engine row serves reaches every machine). One never heard from gets no line. */
  function engineServesNothingRows(M, machines, now) {
    var out = []; if (!M || M.readOnly) return out;
    var L = (machines || []).filter(Boolean), today = dayOf(now), boards = boardScoreboardsInUse(M).length, at = 'its row in Settings › General › Playback Systems';
    var paired = L.filter(function (m) { return m.paired; });
    var plan = enginePagePlan(M, paired), inPlan = {};
    plan.systems.forEach(function (x) { x.installationIds.forEach(function (id) { inPlan[id] = 1; }); });
    var nameOf = function (m) { var b = M.boardByKey ? M.boardByKey[str(m.board)] : null; return str(m.name) || (b ? b.name : '') || 'its machine'; };
    var v2 = plan.version >= 2;
    var inUse = function (keys) {  // Q-096 review 5: only a scoreboard row in use is sent anything (boardScoreboardsInUse's rule): a stale tick on an unticked row counts for nothing
      return keys.filter(function (k) { var x = M.boardByKey ? M.boardByKey[k] : null; return !!x && x.kind === 'Board' && x.active !== false; });
    };
    var coming = function (key) {  // a coming game or recurring media on that row itself
      return (M.events || []).concat(M.boardEvents || []).some(function (ev) { return ev.boardKey === key && !ev.old && !ev.cancelled && isDate(ev.date) && ev.date >= today; }) ||
        (M.boardButtons || []).some(function (x) { return x.board === key && x.active; });
    };
    if (!v2) {
      // Q-096 review 3 (EVENT_CATALOG_2.md section 4): every machine keeps the whole version 1 catalog, so it is sent nothing only when that
      // catalog is empty: the boards it covers (engineServedBoards over every paired machine, as the server's feedEngineBoards_; null = every
      // board) take in no scoreboard in use ticked under Serves and no coming game or recurring media.
      var served = engineServedBoards(M, paired);
      if (served === null || inUse(served).length || served.some(coming)) return out;
    }
    L.forEach(function (m) {
      var b = M.boardByKey ? M.boardByKey[str(m.board)] : null;
      if (v2 && b && inPlan[str(m.id)] && (m.engine || m.said) && !m.catalog2) {  // an old Engine beside an up-to-date one: whatever its row serves, it can't read the list that goes out
        out.push({ id: 'engine-serves:' + str(m.id), ws: 'crew', level: 'bad', machine: str(m.id), board: b.key, due: today, title: 'Update the Engine on ' + nameOf(m),
          sub: 'Its Engine is too old to read the app’s game list, so it gets no new games or changes. The other Engines still get theirs. Press Update now on ' + at + '.' });
        return;
      }
      if (!m.engine) return;
      if (!b || !boardHasCourier(b) || inUse(boardServes(M, b.key)).length) return;  // Q-073 part 3: no Serves to tick on a Switcher or Replay
      if (coming(b.key)) return;
      if (v2 && !inPlan[str(m.id)]) return;  // Q-096 review 3 (section 4): a machine in no systems entry keeps everything version 2 sends
      var name = nameOf(m), row = { id: 'engine-serves:' + str(m.id), ws: 'crew', level: 'bad', machine: str(m.id), board: b.key, due: today };
      if (v2) {
        // Q-096: it gets every game at its venue with nothing ticked, but only while its row is In use (eventSystems lists In use rows only)
        var venues = systemVenues(M, b).length;
        if (venues && b.active) return;
        out.push(Object.assign(row, venues ? { title: 'Tick In use on ' + name, sub: 'The Engine runs on it, but ' + at + ' has In use unticked, so the Engine is sent no games.' }
          : { title: 'Pick the Venue of ' + name, sub: 'The Engine runs on it, but ' + at + ' has no Venue, so the Engine is sent no games.' }));
      } else if (boards) {
        out.push(Object.assign(row, { title: 'Tick the displays ' + name + ' serves', sub: 'The Engine runs on it, but ' + at + ' has no display ticked under Serves, so the Engine is sent nothing.' }));
      } else if (!inPlan[str(m.id)]) {
        if (boardKindOf(b.kind) === ENGINE_SYSTEM_KIND) return;  // bug-check: not a paired Engine installation the plan knows: nothing he can clear here
        out.push(Object.assign(row, { title: 'Set the Kind of ' + name + ' to NDI Playback Engine', sub: 'The Engine runs on it, but ' + at + ' has Kind ' + boardKindOf(b.kind) + ', so the Engine is sent nothing.' }));
      } else {  // version 1 with this machine in the plan: it doesn’t read version 2
        out.push(Object.assign(row, { title: 'Update the Engine on ' + name, sub: 'Its Engine doesn’t read the app’s new game list yet, so the Engine is sent nothing. Press Update now on ' + at + '.' }));
      }
    });
    return out.sort(function (a, b) { return a.id < b.id ? -1 : a.id > b.id ? 1 : 0; });
  }
  /** Today › Needs you: a paired Daktronics Playback row (In use) with no Venue, and no scoreboard to take one from, gets no media: a game's playback
   * systems come by venue (eventSystems). One line per row (two machines paired on it: one line, every one of them in blocked). machines:
   * apiMachines' list. An Engine heard on the row is engineServesNothingRows' line, not this one. → [{ id, ws, level, machine, board, blocked,
   * title, sub, due }], by id. Never in a closed year. */
  function dakServesNothingRows(M, machines, now) {
    var out = [], rows = {}; if (!M || M.readOnly) return out;
    (machines || []).filter(Boolean).forEach(function (m) {
      var b = M.boardByKey ? M.boardByKey[str(m.board)] : null;
      if (!m.paired || m.engine || !b || b.active === false || systemVenues(M, b).length || !boardDakList(M, b)) return;
      var r = rows[b.key];
      if (!r) {
        r = rows[b.key] = { id: 'dak-serves:' + b.key, ws: 'crew', level: 'bad', machine: str(m.id), board: b.key, blocked: [], due: dayOf(now),
          title: 'Pick the Venue of ' + b.name, sub: 'It gets no media until then: the app sends it what plays at its venue’s games.' };
        out.push(r);
      }
      if (r.blocked.indexOf(str(m.id)) < 0) r.blocked.push(str(m.id));
    });
    out.forEach(function (r) { r.blocked.sort(); });
    return out.sort(function (a, b) { return a.id < b.id ? -1 : a.id > b.id ? 1 : 0; });
  }
  var COURIER_JOB_WORDS = { hype_videos: 'hype videos', game_night_stills: 'game night stills', logos: 'logos', school_colours: 'school colours' };
  var COURIER_FAIL_WORDS = { SYNC_TIMEOUT: 'Drive for desktop on the machine still hasn’t finished downloading it', CHECKSUM_MISMATCH: 'the copy on the drive didn’t match, so it was thrown away',
    FOLDER_MISSING: 'its folder on the machine is missing', FOLDER_NOT_WRITABLE: 'its folder on the machine can’t be written to', FILE_IN_USE: 'the file it replaces is open or playing',
    NO_SPACE: 'there isn’t enough room on the drive', SEVERAL_FILES: 'two files want the same name on the machine', INTERNAL_ERROR: 'something went wrong in the courier' };
  function courierProblemRows(M, machines, now) {
    var out = [], L = machines || [];
    if (!M || M.readOnly) return out;
    var nameOf = function (m) { var b = M.boardByKey && M.boardByKey[str(m.board)]; return str(m.name) || (b ? b.name : 'A paired machine'); };
    var boardName = function (bk) { var b = M.boardByKey && M.boardByKey[str(bk)]; return b ? b.name : 'the display'; };
    var job = function (j) { return COURIER_JOB_WORDS[str(j)] || 'its files'; };
    var when = function (s) { s = str(s); return /^\d{4}-\d\d-\d\dT\d\d:\d\d/.test(s) ? fmtDate(s.slice(0, 10), { weekday: false }) + ', ' + fmtTime(s.slice(11, 16)) : ''; };
    var gb = function (b) { b = +b || 0; return b >= 1e9 ? (Math.round(b / 1e8) / 10) + ' GB' : Math.max(0, Math.round(b / 1e6)) + ' MB'; };
    var row = function (m, id, title, sub, since, board) {
      out.push({ id: 'courier:' + id, ws: 'crew', level: 'bad', machine: str(m.id), board: str(board || m.board), title: title, sub: sub + (when(since) ? ' Since ' + when(since) + '.' : ''), due: dayOf(now) });
    };
    var no = {};  // NOT_TAKEN per board, file and version: the machines that said it
    L.forEach(function (m) {
      var who = nameOf(m);
      (m.problems || []).forEach(function (p) {
        if (p.type === 'folder') row(m, 'folder:' + str(m.id) + ':' + str(p.job), p.code === 'NO_FOLDER' ? 'No folder picked for ' + job(p.job) + ' on ' + who : p.code === 'FOLDER_NOT_WRITABLE' ? who + ' can’t write to its ' + job(p.job) + ' folder' : who + ': the ' + job(p.job) + ' folder is missing',
          p.code === 'NO_FOLDER' ? 'The job is on but has no folder, so nothing is copied for it. Pick its folder in the courier on that machine.' : p.code === 'FOLDER_NOT_WRITABLE' ? 'Nothing new is copied for it until it can. Check the folder’s permissions on that machine.' : 'Nothing is copied for it until the folder is back. Check the drive is plugged in, or pick the folder again in the courier.', p.since);
        else if (p.type === 'space') row(m, 'space:' + str(m.id) + ':' + str(p.job), 'No space on ' + who,
          'Its ' + job(p.job) + ' need ' + gb(p.needed) + ' and the drive has ' + gb(p.free) + ' free. Make room on that drive; the machine copies them once there is.', p.since);
        else if (p.type === 'undelivered') row(m, 'file:' + str(m.id) + ':' + str(p.board) + ':' + str(p.fileKey) + ':' + (+p.version || 0), 'Not copied to ' + who + ': ' + (str(p.name) || 'a file for ' + boardName(p.board)),
          (COURIER_FAIL_WORDS[str(p.code)] || COURIER_FAIL_WORDS.INTERNAL_ERROR).replace(/^./, function (c) { return c.toUpperCase(); }) + '.' + (p.code === 'SEVERAL_FILES' ? ' Give one of them another name.' : ' The machine keeps trying.'), p.since, p.board);
        else if (p.type === 'nottaken') { var k = str(p.board) + ':' + str(p.fileKey) + ':' + (+p.version || 0); (no[k] = no[k] || { p: p, m: m, ids: {} }).ids[str(m.id)] = 1; }
      });
    });
    Object.keys(no).sort().forEach(function (k) {
      var x = no[k], bk = str(x.p.board);
      var serving = L.filter(function (m) { return str(m.board) === bk || (m.health || []).some(function (h) { return h.board === bk; }); });
      if (!serving.length || serving.some(function (m) { return !x.ids[str(m.id)]; })) return;  // report-2.md: only when no machine serving the board takes it
      row(x.m, 'nottaken:' + k, 'No machine at ' + boardName(bk) + ' takes ' + (str(x.p.name) || 'a file'),
        'None of its machines has a job on for this kind of file, so it never reaches the display. Turn the job on in the courier, or take the file off the display.', x.p.since, bk);
    });
    return out;
  }
  /*SERVER-ONLY: the rest of the courier's report reading (Q-038 onwards). */
  function courierCopied(rows, state) {
    var files = engineCourierStatus(rows).files, boards = (state && state.boards) || {}, out = {};
    Object.keys(files).forEach(function (bk) {
      Object.keys(files[bk]).forEach(function (fk) {
        var best = null, by = files[bk][fk];
        Object.keys(by).forEach(function (i) { var x = by[i]; if (x.kind === 'delivered' && x.version !== null && (!best || x.version > best.version)) best = x; });
        var v = boards[bk] && boards[bk].versions && boards[bk].versions[fk];
        if (!best || !(v && +v.version)) return;  // bug-check: the published version unknown (no state file): never a tick (D2)
        (out[bk] = out[bk] || {})[fk] = { version: +v.version, got: best.version, at: best.at };
      });
    });
    return out;
  }
  /** How much of a Switcher's or Replay's own list its courier copied: st: its entry in the board lists' state; got: courierCopied's for it.
   * → { have, of } or null (no list yet). */
  function courierOwnCopied(st, got) {
    if (!st || !st.seq) return null;
    var L = Object.keys(st.names || {});
    return { have: L.filter(function (k) { var v = (st.versions || {})[k], g = (got || {})[k]; return !!v && !!g && +g.got >= +v.version; }).length, of: L.length };
  }
  /** Q-058 (Courier part 3f): one machine's failures for Today › Needs you, from the tab's rows (engineCourierStatus) and the board lists' state
   * (feedBoardsStateRead_). id: the installation; boards: the board keys its row serves. Keys, codes, numbers and his own file names only.
   * - folder: a job on with its folder missing, not writable or not picked (its newest courier heartbeat);
   * - space: its newest no_space for a job, unless a later heartbeat shows the job with nothing waiting or room for what was needed;
   * - undelivered: its newest word on a file of a board's list (the version published now) is a failure, 15 minutes old or more;
   * - nottaken: its newest word on such a file is NOT_TAKEN (the page shows it only when no machine serving the board takes it).
   * localOf: ms → Central 'YYYY-MM-DDTHH:MM:SS' (feedLocalOf_). → [{ type, job?, code?, board?, fileKey?, version?, name?, needed?, free?, since
   * (when the machine said it, Central, or '') }]. */
  function courierProblems(id, boards, st, status, nowMs, localOf) {
    var out = [], c = (status.couriers || {})[str(id)], later = function (a, b) { return a[0] > b[0] || (a[0] === b[0] && a[1] > b[1]); };
    var local = function (iso) { var t = Date.parse(str(iso)); return isNaN(t) || !localOf ? '' : str(localOf(t)); };
    if (c) Object.keys(c.jobs).sort().forEach(function (j) {
      var s = str(c.jobs[j].state); if (/^(FOLDER_MISSING|FOLDER_NOT_WRITABLE|NO_FOLDER)$/.test(s)) out.push({ type: 'folder', job: j, code: s, since: local(c.observedAt) });
    });
    var sp = (status.space || {})[str(id)] || {};
    Object.keys(sp).sort().forEach(function (j) {
      var x = sp[j], h = c && c.jobs[j], newer = !!(h && later(c.ord || [0, 0], x.ord || [0, 0]));
      if (newer && (h.state === 'off' || h.waiting === 0 || (h.free !== null && x.needed !== null && h.free >= x.needed))) return;  // room now, or nothing waits
      out.push({ type: 'space', job: j, needed: x.needed, free: newer && h.free !== null ? h.free : x.free, since: local(x.observedAt) });
    });
    var B = (st && st.boards) || {};
    (boards || []).forEach(function (bk) {
      var b = B[bk], files = (status.files || {})[bk] || {}; if (!b || b.off) return;
      Object.keys(files).sort().forEach(function (fk) {
        var x = files[fk][str(id)], v = b.versions && engineHas(b.versions, fk) ? +b.versions[fk].version : 0;
        if (!x || x.kind !== 'delivery_failed' || !v || x.version !== v) return;  // D2: a failure about an older version says nothing of this one
        if (b.names && !engineHas(b.names, fk)) return;  // no longer on the board's list
        var name = b.names ? str(b.names[fk]) : '', t = Date.parse(x.observedAt);
        if (x.code === 'NOT_TAKEN') { out.push({ type: 'nottaken', board: bk, fileKey: fk, version: v, name: name, since: local(x.observedAt) }); return; }
        if (isNaN(t) || nowMs - t < 15 * 60000) return;  // report-2.md: after 15 minutes undelivered
        out.push({ type: 'undelivered', board: bk, fileKey: fk, version: v, code: x.code, job: x.job, name: name, since: local(x.observedAt) });
      });
    });
    return out;
  }
  /** Q-039 (decisions D, F): what Places › Boards shows of each paired machine: when it was last heard (the newer of the Engine's heartbeat and
   * the courier's) and the least free space among its jobs' folders. → { <installationId>: { heard, free } } (free: bytes or null). */
  function engineMachineFacts(rows) {
    var R = engineReportStatus(rows, {}), Cs = engineCourierStatus(rows).couriers, out = {};
    Object.keys(R.heard).concat(Object.keys(Cs)).forEach(function (id) {
      var a = R.heard[id] ? str(R.heard[id].at) : '', c = Cs[id], b = c ? str(c.at) : '', free = null;
      if (c) Object.keys(c.jobs).forEach(function (j) { var f = c.jobs[j].free; if (f !== null && f !== undefined && !isNaN(+f) && (free === null || +f < free)) free = +f; });
      out[id] = { heard: a > b ? a : b, free: free };
    });
    return out;
  }
  /** A tab row for a checked file. received: local 'YYYY-MM-DDTHH:MM:SS'. Q-038: version 2's keys have columns of their own (R12). */
  function engineReportRow(c, installationId, received) {
    var m = c.msg || {}, d = m.subject || {}, f = m.failure || {}, beat = m.kind === 'heartbeat' && m.engine;
    var detail = beat ? engineBeatDetail(m.engine, c.oldFeed) : f.code ? (f.detail === null || f.detail === undefined ? '' : str(f.detail)) : engineCourierDetail(m);
    if (m.deliveryFailure) f = { code: m.deliveryFailure.code };
    var dl = m.delivery || {}, board = dl.boardKey || (m.buttonMap && m.buttonMap.boardKey) || (m.buttonCheck && m.buttonCheck.boardKey) || '', job = dl.job || (m.space && m.space.job) || '';
    return { Received: received, Installation: str(m.installationId || installationId), 'Report Epoch': m.reportEpoch || '', 'Report Sequence': m.reportSequence || '', 'Message ID': str(m.messageId),
      'Bytes SHA-256': c.sha, Kind: str(m.kind), 'Selection ID': str(d.selectionId), Generation: str(m.kind === 'update_available' ? m.available.generation : d.generation),
      'Failure Code': str(f.code), Detail: detail, Result: c.result, 'Observed At': str(m.observedAt),
      'Board Key': str(board), 'File Key': str(dl.fileKey), Version: dl.version || '', Job: str(job), 'List Sequence': dl.listSequence || '' };
  }
  /** R12: at most keepRows rows. Set-aside rows go first (oldest first), then history (STALE, and applied rows that are not the newest for
   * their selection); the newest applied row per selection and each installation's heartbeat row are never trimmed. */
  function engineReportTrim(rows, keep) {
    keep = keep || ENGINE_REPORT.keepRows; if (rows.length <= keep) return rows;
    var newest = {};
    rows.forEach(function (r, i) { if (str(r.Result) !== 'applied') return; var k = engineReportOne(r) || engineReportPin(r) || 'sel:' + str(r['Selection ID']); newest[k] = i; });
    var pinned = {}; Object.keys(newest).forEach(function (k) { pinned[newest[k]] = 1; });
    var order = function (pred) { return rows.map(function (r, i) { return i; }).filter(function (i) { return !pinned[i] && pred(rows[i]); }); };
    var drop = order(function (r) { return ENGINE_REPORT_SET_ASIDE.indexOf(str(r.Result)) >= 0; }).concat(order(function (r) { return ENGINE_REPORT_SET_ASIDE.indexOf(str(r.Result)) < 0; }));
    var gone = {}; drop.slice(0, rows.length - keep).forEach(function (i) { gone[i] = 1; });
    return rows.filter(function (r, i) { return !gone[i]; });
  }
  /** One reading of one installation's folder (8.5). files: as engineReportCheck's, oldest first (Drive's modified time); ctx: as
   * engineReportCheck's plus received (local time for the rows). At most 500 files are checked (R12); the rest wait for the next read.
   * → { rows (the whole tab after this read), added, applied, waiting: [names still inside R2's 10 minutes], ignored, left }. */
  function engineIngest(files, ctx) {
    var rows = (ctx.rows || []).slice(), added = 0, applied = 0, waiting = [], ignored = 0, list = (files || []).slice(0, ENGINE_REPORT.perRun), results = [], maps = [], version = null;
    list.forEach(function (f) {
      var c = engineReportCheck(f, Object.assign({}, ctx, { rows: rows }));
      results.push([str(f.name), c.wait ? 'wait' : c.ignore ? 'ignored' : c.result]);
      if (c.wait) { waiting.push(str(f.name)); return; }
      if (c.ignore) { ignored++; return; }
      var row = engineReportRow(c, ctx.installationId, ctx.received), one = engineReportOne(row);
      // E5: an older heartbeat (its row already replaced) is never recorded again. Version 2's one-at-a-time kinds are dropped only when a
      // row of their own is kept; else (older than another kind's report) recorded as STALE history.
      // Q-057 (report-3.md R12): an older button_check is not recorded at all, as a heartbeat
      var dropStale = c.msg && (c.msg.kind === 'heartbeat' || c.msg.kind === 'button_check' || (one && rows.some(function (r) { return str(r.Result) === 'applied' && engineReportOne(r) === one; })));
      if (c.result === 'STALE' && dropStale) { ignored++; results[results.length - 1][1] = 'ignored'; return; }
      if (c.result === 'applied' && one) rows = rows.filter(function (r) { return !(str(r.Result) === 'applied' && engineReportOne(r) === one); });  // E5; R12 (version 2): one courier heartbeat per installation, one no_space per (installation, job)
      rows.push(row); added++; if (c.result === 'applied') applied++;
      // Q-079: the newest applied report's engineVersion (every report carries it, section 8), for the row's "Engine 1.4.2 · up to date"
      if (c.result === 'applied' && c.msg && str(c.msg.engineVersion) && (!version || str(c.msg.observedAt) >= version.at)) version = { v: str(c.msg.engineVersion), at: str(c.msg.observedAt) };
      // Q-055 (decision M, D5): an applied button list goes to the board's buttons (buttonMapApply); its names never go in the tab.
      if (c.result === 'applied' && c.msg && c.msg.kind === 'button_map') maps.push({ installationId: str(c.msg.installationId || ctx.installationId), boardKey: c.msg.buttonMap.boardKey,
        buttons: c.msg.buttonMap.buttons, observedAt: str(c.msg.observedAt), epoch: +c.msg.reportEpoch || 0, seq: +c.msg.reportSequence || 0 });
    });
    return { rows: engineReportTrim(rows), added: added, applied: applied, waiting: waiting, ignored: ignored, left: Math.max(0, (files || []).length - list.length), results: results, maps: maps, engineVersion: version };
  }
  /** One read of one installation's folder, the whole of 8.2 and 8.5: the folder checks first (mode A's, which mode B needs too); failing
   * them, nothing is read. o: engineLeafCheck's { owner, pc, same, folders } and engineIngest's ctx, plus files: [{ name, bytes, sha, seenAt,
   * owners, lastBy, revBy }] (Drive's metadata with each file's bytes). Mode A: a file not wholly the PC's (owner, last modifier and newest
   * revision's author) is set aside as NOT_AUTHORIZED unread. → engineIngest's result, or { paused: true, problems, rows (unchanged) }. */
  function engineReportRead(o) {
    var chk = engineLeafCheck({ owner: o.owner, pc: o.pc, same: o.same, mine: o.mine, folders: o.folders || [], files: [] });
    if (!chk.pass) return { paused: true, problems: chk.problems, rows: (o.rows || []).slice(), added: 0, applied: 0, waiting: [], ignored: 0, left: 0, results: [], maps: [] };
    var mode = o.same ? 'B' : o.mode || 'A', files = (o.files || []).map(function (f) {
      if (mode !== 'A') return f;
      var v = engineLeafCheck({ owner: o.owner, pc: o.pc, folders: [], files: [f] }).files[0];
      return Object.assign({}, f, { authOk: !!(v && v.pcAll) });
    });
    return engineIngest(files, Object.assign({}, o, { mode: mode }));
  }
  /** What the app shows from the tab (R10, R11, E1, E5). rows: the tab; catalog: { <selectionId>: its published generationSequence } (the
   * selections in the catalog now). → { sels: { <selectionId>: { kind, generation, version, at, code, detail, willRetry, newer (a later
   * version was published since) } }, heard: { <installationId>: { at, observedAt, catalogSequence, waiting, rebind, oldFeed } }, counts }. */
  function engineReportStatus(rows, catalog) {
    catalog = catalog || {}; var sels = {}, heard = {}, rank = {};
    // R9/R10: within one installation by (reportEpoch, reportSequence), never by the clock (the Nov 1 hour repeats); across installations by Received.
    var after = function (r, q) {
      if (!q) return true;
      if (str(r.Installation) !== str(q.Installation)) return str(r.Received) > str(q.Received);
      var a = [+r['Report Epoch'] || 0, +r['Report Sequence'] || 0], b = [+q['Report Epoch'] || 0, +q['Report Sequence'] || 0];
      return a[0] > b[0] || (a[0] === b[0] && a[1] > b[1]);
    };
    (rows || []).forEach(function (r) {
      if (str(r.Result) !== 'applied') return;
      if (str(r.Kind) === 'heartbeat') {
        var d = str(r.Detail), cs = /catalog ([0-9]+|none)/.exec(d), wt = /waiting ([0-9]+)/.exec(d), inst = str(r.Installation);
        if (!heard[inst] || after(r, heard[inst]._r)) heard[inst] = { at: str(r.Received), observedAt: str(r['Observed At']), catalogSequence: cs && cs[1] !== 'none' ? +cs[1] : null, waiting: wt ? +wt[1] : 0, rebind: /rebind required/.test(d), oldFeed: /old feed/.test(d), _r: r };
        return;
      }
      var id = str(r['Selection ID']); if (!engineHas(catalog, id)) return;  // R11
      if (rank[id] && !after(r, rank[id])) return;
      rank[id] = r;
    });
    var counts = { prepared: 0, preparation_failed: 0, update_available: 0 };
    Object.keys(rank).forEach(function (id) {
      var r = rank[id], v = engineGenSeq(r.Generation), k = str(r.Kind);
      sels[id] = { kind: k, generation: str(r.Generation), version: v, at: str(r.Received), code: str(r['Failure Code']), detail: str(r.Detail), newer: +catalog[id] > v };
      if (engineHas(counts, k)) counts[k]++;
    });
    Object.keys(heard).forEach(function (k) { delete heard[k]._r; });
    return { sels: sels, heard: heard, counts: counts };
  }
  /** The app's words for a failure code (8.4: its own words; the Engine sends none). */
  var ENGINE_FAILURE_WORDS = { MANIFEST_MISSING: 'the deck’s list of pictures is gone from the folder', MANIFEST_MISMATCH: 'the deck’s list of pictures didn’t match what the app published',
    ASSET_MISSING: 'a picture never arrived on the PC', ASSET_MISMATCH: 'a picture on the PC didn’t match the app’s copy', VALIDATION_FAILED: 'the Engine refused the deck',
    DECODE_FAILED: 'a picture wouldn’t open', LIMIT_EXCEEDED: 'the deck is over one of the Engine’s limits', TIMEOUT: 'still waiting for files after 15 minutes',
    STORAGE_FULL: 'the PC’s disk is full', INTERNAL_ERROR: 'the Engine hit an error of its own' };
  function engineFailureWords(code) { return ENGINE_FAILURE_WORDS[code] || 'a reason the app doesn’t know (' + str(code) + ')'; }
  /** R-176 part 2 (8.0): engineReportStatus's sels by event and button, for the Board cards (the page gets this, never the tab). entries: the
   * publisher's { <selectionId>: { eventKey, label, entry: { origin, displayLabel, templateButtonKey } } }. An event button is found by its
   * normalized label (as boardWork groups them), a recurring button by its key. → { <eventKey>: { e: { <norm label>: item }, s: { <button key>:
   * item } } }, item { kind, label, version, at, words (a failure in the app's words), newer }. */
  function engineButtonStatus(R, entries) {
    var out = {}, sels = (R && R.sels) || {};
    Object.keys(sels).forEach(function (id) {
      var e = engineHas(entries, id) ? entries[id] : null, s = sels[id]; if (!e || !e.entry || !str(e.eventKey)) return;
      var en = e.entry, label = str(en.displayLabel || e.label), ev = out[e.eventKey] || (out[e.eventKey] = { e: {}, s: {} });
      var item = { kind: s.kind, label: label, version: s.version, at: s.at, words: s.kind === 'preparation_failed' ? engineFailureWords(s.code) : '', newer: !!s.newer };
      if (en.origin === 'season') { if (str(en.templateButtonKey)) ev.s[str(en.templateButtonKey)] = item; }
      else if (norm(label)) ev.e[norm(label)] = item;
    });
    return out;
  }

  /* ---- Q-044 (Courier, part 1b): the board lists the courier reads (docs/engine/courier/board-list.md, piraiders-board-list/1, 1.0, frozen
   * Dec 2; AGREEMENT.md S1–S11, S-a–S-h, P1–P7). Pure: the server (gas/Feed.gs) gives Drive's facts about each file and writes the result.
   * Every length here counts code points (P1, 1.0 item 3), never UTF-16 units: boardFileSafe is not reused as it is. */
  /*END SERVER-ONLY*/
  /* Q-055: the page checks a typed File it plays by the same rule (courierFileNameOk). */
  var COURIER_LIST = 'piraiders-board-list/1', COURIER_COLOURS = 'piraiders-board-colours/1', COURIER_SCHOOLS = 'piraiders-board-schools/1', COURIER_DATA_NAMES = { COLOURS: 'The colours file', SCHOOLS: 'The school names file' };
  var COURIER_LIMITS = { bytes: 1048576, files: 2000, windows: 50, name: 64, file: 120, path: 400, size: 1099511627776, tags: 8, eventKeys: 50, depth: 32, schools: 200, soon: 7, seq: 9999999999, suggest: 60 };
  var COURIER_DEVICE = /^(?:CON|PRN|AUX|NUL|COM[1-9]|LPT[1-9])(?:\.|$)/i, COURIER_BAD = /[\\\/:*?"<>|\x00-\x1f\x7f]/, COURIER_CTRL = /[\x00-\x1f\x7f]/;
  var COURIER_EXT = { 'video/mp4': '.mp4', 'video/quicktime': '.mov', 'video/x-m4v': '.m4v', 'video/webm': '.webm', 'video/x-msvideo': '.avi', 'video/x-ms-wmv': '.wmv', 'video/x-matroska': '.mkv', 'video/mpeg': '.mpg',
    'image/png': '.png', 'image/jpeg': '.jpg', 'image/gif': '.gif', 'image/bmp': '.bmp' };
  /** Code points in a string (a lone surrogate counts as one, as Ajv counts it). */
  function cpLen(s) { return Array.from(str(s)).length; }
  /** The first n code points (a pair is never cut in half). */
  function cpCut(s, n) { return Array.from(str(s)).slice(0, n).join(''); }
  /** A file name Windows holds as it is (the schema's fileName without its length), for a drivePath segment too. */
  function courierSegOk(s) { return typeof s === 'string' && s.length > 0 && !COURIER_BAD.test(s) && s.charAt(0) !== ' ' && !/[. ]$/.test(s) && !COURIER_DEVICE.test(s); }
  function courierFileNameOk(s) { return courierSegOk(s) && cpLen(s) <= COURIER_LIMITS.file; }
  /** A name he typed (boardName, buttonName): 1 to 64 code points, no control character, no leading or trailing space. */
  function courierNameOk(s) { return typeof s === 'string' && s.length > 0 && cpLen(s) <= COURIER_LIMITS.name && !COURIER_CTRL.test(s) && s.charAt(0) !== ' ' && s.charAt(s.length - 1) !== ' ' && !engineLoneSurrogate(s); }  // a lone surrogate: L1 refuses the whole list
  function courierPathOk(s) { return typeof s === 'string' && s.length > 0 && cpLen(s) <= COURIER_LIMITS.path && s.split('/').every(courierSegOk); }
  /*SERVER-ONLY: the board-list publisher (Q-044 onwards). */
  function courierTeamOk(s) { return typeof s === 'string' && /^[A-Z0-9]{1,12}$/.test(s) && !/^(?:CON|PRN|AUX|NUL|COM[1-9]|LPT[1-9])$/.test(s); }
  function courierInstantOk(s) {
    var m = /^(\d{4})-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])T([01]\d|2[0-3]):[0-5]\d:[0-5]\d-0[56]:00$/.exec(typeof s === 'string' ? s : '');
    return !!m && engineRealDate(s.slice(0, 10));
  }
  function courierInt(v, min, max) { return typeof v === 'number' && Math.floor(v) === v && v >= min && v <= max; }
  function courierKeys(o, want) { var ks = Object.keys(o); return ks.length === want.length && want.every(function (k) { return engineHas(o, k); }); }
  var COURIER_ENTRY_KEYS = ['fileKey', 'version', 'kind', 'tags', 'button', 'suggestedFileName', 'teamCode', 'drivePath', 'size', 'md5', 'sha256', 'eventKeys', 'sendNow'];
  var COURIER_LIST_KEYS = ['contractVersion', 'boardKey', 'boardName', 'schoolYear', 'listSequence', 'publishedAt', 'windows', 'files'];
  /** One entry against board-list.schema.json's entry (written by hand; tests/core check it agrees with the vendored Ajv). → '' or what is wrong. */
  function courierEntryShape(e) {
    if (!e || typeof e !== 'object' || Array.isArray(e) || !courierKeys(e, COURIER_ENTRY_KEYS)) return 'the entry’s fields';
    if (typeof e.fileKey !== 'string' || !/^[A-Z]{2}[0-9]{4,8}(?:-[A-Z0-9]{1,8})?$/.test(e.fileKey)) return 'fileKey';
    if (!courierInt(e.version, 1, COURIER_LIMITS.seq)) return 'version';
    if (['video', 'picture', 'logo', 'data'].indexOf(e.kind) < 0) return 'kind';
    if (!Array.isArray(e.tags) || e.tags.length > COURIER_LIMITS.tags || e.tags.some(function (t, i) { return typeof t !== 'string' || !/^[a-z][a-z0-9-]{0,23}$/.test(t) || e.tags.indexOf(t) !== i; })) return 'tags';
    var b = e.button;
    if (b !== null && (!b || typeof b !== 'object' || Array.isArray(b) || !courierKeys(b, ['buttonKey', 'buttonName', 'fileName']) || typeof b.buttonKey !== 'string' || !/^BB[0-9]{4,8}$/.test(b.buttonKey) ||
      !courierNameOk(b.buttonName) || !courierFileNameOk(b.fileName))) return 'button';
    if (e.suggestedFileName !== null && !courierFileNameOk(e.suggestedFileName)) return 'suggestedFileName';
    if (e.teamCode !== null && !courierTeamOk(e.teamCode)) return 'teamCode';
    if (!courierPathOk(e.drivePath)) return 'drivePath';
    if (!courierInt(e.size, 1, COURIER_LIMITS.size)) return 'size';
    if (typeof e.md5 !== 'string' || !/^[0-9a-f]{32}$/.test(e.md5)) return 'md5';
    if (e.sha256 !== null && (typeof e.sha256 !== 'string' || !/^[0-9a-f]{64}$/.test(e.sha256))) return 'sha256';
    if (!Array.isArray(e.eventKeys) || e.eventKeys.length > COURIER_LIMITS.eventKeys || e.eventKeys.some(function (k, i) { return typeof k !== 'string' || !/^EV[0-9]{4,8}$/.test(k) || e.eventKeys.indexOf(k) !== i; })) return 'eventKeys';
    if (e.sendNow !== null && !courierInstantOk(e.sendNow)) return 'sendNow';
    if (e.kind === 'logo') { if (e.teamCode === null || b !== null || e.suggestedFileName !== null || !/\.png$/i.test(e.drivePath)) return 'a logo’s fields'; }
    else if (e.teamCode !== null) return 'teamCode on a ' + e.kind;
    if (e.kind === 'data' && (b !== null || e.suggestedFileName === null)) return 'a data file’s fields';
    if ((e.kind === 'video' || e.kind === 'picture') && (b === null) === (e.suggestedFileName === null)) return 'a Daktronics button or a suggested name';
    return '';
  }
  /** A whole list against board-list.schema.json. → '' or what is wrong. */
  function courierListShape(d) {
    if (!d || typeof d !== 'object' || Array.isArray(d) || !courierKeys(d, COURIER_LIST_KEYS)) return 'the list’s fields';
    if (d.contractVersion !== COURIER_LIST) return 'contractVersion';
    if (typeof d.boardKey !== 'string' || !/^BD[0-9]{4,8}$/.test(d.boardKey)) return 'boardKey';
    if (!courierNameOk(d.boardName)) return 'boardName';
    if (typeof d.schoolYear !== 'string' || !/^[0-9]{4}-[0-9]{4}$/.test(d.schoolYear)) return 'schoolYear';
    if (!courierInt(d.listSequence, 1, COURIER_LIMITS.seq)) return 'listSequence';
    if (!courierInstantOk(d.publishedAt)) return 'publishedAt';
    if (!Array.isArray(d.windows) || d.windows.length > COURIER_LIMITS.windows) return 'windows';
    for (var i = 0; i < d.windows.length; i++) {
      var w = d.windows[i];
      if (!w || typeof w !== 'object' || Array.isArray(w) || !courierKeys(w, ['eventKey', 'start', 'end']) || typeof w.eventKey !== 'string' || !/^EV[0-9]{4,8}$/.test(w.eventKey) || !courierInstantOk(w.start) || !courierInstantOk(w.end)) return 'windows/' + i;
    }
    if (!Array.isArray(d.files) || d.files.length > COURIER_LIMITS.files) return 'files';
    for (var j = 0; j < d.files.length; j++) { var p = courierEntryShape(d.files[j]); if (p) return 'files/' + j + ' ' + p; }
    return '';
  }
  /** The colours file against colours.schema.json. → '' or what is wrong. */
  function courierColoursShape(d) {
    if (!d || typeof d !== 'object' || Array.isArray(d) || !courierKeys(d, ['contractVersion', 'boardKey', 'schoolYear', 'schools'])) return 'the file’s fields';
    if (d.contractVersion !== COURIER_COLOURS) return 'contractVersion';
    if (typeof d.boardKey !== 'string' || !/^BD[0-9]{4,8}$/.test(d.boardKey)) return 'boardKey';
    if (typeof d.schoolYear !== 'string' || !/^[0-9]{4}-[0-9]{4}$/.test(d.schoolYear)) return 'schoolYear';
    var s = d.schools; if (!s || typeof s !== 'object' || Array.isArray(s) || Object.keys(s).length > COURIER_LIMITS.schools) return 'schools';
    var hex = function (v) { return v === null || (typeof v === 'string' && /^#[0-9A-F]{6}$/.test(v)); };
    var bad = Object.keys(s).filter(function (k) { var c = s[k]; return !courierTeamOk(k) || !c || typeof c !== 'object' || Array.isArray(c) || !courierKeys(c, ['primary', 'secondary']) || !hex(c.primary) || !hex(c.secondary); });
    return bad.length ? 'schools/' + bad[0] : '';
  }
  /** The school names file against school-names.schema.json. → '' or what is wrong. */
  function courierSchoolNamesShape(d) {
    if (!d || typeof d !== 'object' || Array.isArray(d) || !courierKeys(d, ['contractVersion', 'boardKey', 'schoolYear', 'schools'])) return 'the file’s fields';
    if (d.contractVersion !== COURIER_SCHOOLS) return 'contractVersion';
    if (typeof d.boardKey !== 'string' || !/^BD[0-9]{4,8}$/.test(d.boardKey)) return 'boardKey';
    if (typeof d.schoolYear !== 'string' || !/^[0-9]{4}-[0-9]{4}$/.test(d.schoolYear)) return 'schoolYear';
    var s = d.schools; if (!s || typeof s !== 'object' || Array.isArray(s) || Object.keys(s).length > COURIER_LIMITS.schools) return 'schools';
    var words = function (v) { return typeof v === 'string' && v.length > 0 && cpLen(v) <= 100 && !COURIER_CTRL.test(v) && v === v.trim() && !engineLoneSurrogate(v); };
    var bad = Object.keys(s).filter(function (k) { var c = s[k]; return !courierTeamOk(k) || !c || typeof c !== 'object' || Array.isArray(c) || !courierKeys(c, ['name', 'mascot']) || !words(c.name) || !(c.mascot === null || words(c.mascot)); });
    return bad.length ? 'schools/' + bad[0] : '';
  }
  /** What he knows a list's data file as (its key is <boardKey>-COLOURS or <boardKey>-SCHOOLS). → '' for any other file. */
  function courierDataName(fileKey) { return COURIER_DATA_NAMES[str(fileKey).split('-')[1]] || ''; }
  /** Nesting depth as the Engine's bounded JSON counts it (the top value 0, each value inside an object or array one more). */
  function courierDepth(v) {
    if (!v || typeof v !== 'object') return 0;
    var kids = Array.isArray(v) ? v : Object.keys(v).map(function (k) { return v[k]; }), m = 0;
    kids.forEach(function (x) { var d = 1 + courierDepth(x); if (d > m) m = d; });
    return m;
  }
  /** The name an entry is saved under: button.fileName, else suggestedFileName, else (a logo) <teamCode>.png. */
  function courierSavedAs(e) { return e.button ? e.button.fileName : e.suggestedFileName !== null ? e.suggestedFileName : e.teamCode + '.png'; }
  /** L10: the entries that are a several-file button (two entries of one kind saved under one name, case aside, or naming one buttonKey, that
   * are not the same file: name, kind, size, md5 and sha256). → { <fileKey>: true }. */
  function courierSeveral(files) {
    var parent = files.map(function (x, i) { return i; }), top = function (i) { while (parent[i] !== i) i = parent[i] = parent[parent[i]]; return i; };
    var seen = {};
    files.forEach(function (e, i) {
      [e.kind + '|' + courierSavedAs(e).toLowerCase()].concat(e.button ? ['b|' + e.button.buttonKey] : []).forEach(function (k) {
        if (engineHas(seen, k)) parent[top(i)] = top(seen[k]); else seen[k] = i;
      });
    });
    var groups = {}; files.forEach(function (e, i) { (groups[top(i)] = groups[top(i)] || []).push(e); });
    var out = {};
    Object.keys(groups).forEach(function (g) {
      var list = groups[g]; if (list.length < 2) return;
      var id = function (e) { return [courierSavedAs(e).toLowerCase(), e.kind, e.size, e.md5, e.sha256].join('|'); };
      if (list.some(function (e) { return id(e) !== id(list[0]); })) list.forEach(function (e) { out[e.fileKey] = true; });
    });
    return out;
  }
  /** The Scheduler's own reader of a board list (L1–L3, L5–L8, L10; L4, L9, L11 and L12 are the courier's, at run time), so its lists pass the
   * courier's fixtures. bytes: the file (0–255 or signed). ctx: { folder: the To Boards folder's name, prior: { listSequence, schoolYear, bytes }
   * of the last list applied, or null }. → { result } with, when applied, clearsPrevious and entries { <fileKey>: { savedAs } | { refused } }.
   * The same bytes again: result 'SAME' (ignored). */
  function courierListRead(bytes, ctx) {
    ctx = ctx || {}; bytes = Array.prototype.map.call(bytes || [], function (b) { return b & 255; });
    if (bytes.length > COURIER_LIMITS.bytes) return { result: 'UNREADABLE' };
    var text = engineUtf8Strict(bytes); if (text === null) return { result: 'UNREADABLE' };
    var p = engineParseStrict(text); if (p.error) return { result: 'UNREADABLE' };
    var d = p.value;
    if (engineLoneSurrogate(d) || courierDepth(d) > COURIER_LIMITS.depth) return { result: 'UNREADABLE' };
    if (d && typeof d === 'object' && !Array.isArray(d) && engineHas(d, 'contractVersion') && d.contractVersion !== COURIER_LIST) return { result: 'UNKNOWN_VERSION' };
    if (courierListShape(d)) return { result: 'SCHEMA_INVALID' };
    if (d.boardKey !== str(ctx.folder)) return { result: 'NAME_MISMATCH' };
    var prior = ctx.prior || null;
    if (prior) {
      var pb = Array.prototype.map.call(prior.bytes || [], function (b) { return b & 255; });
      if (pb.length === bytes.length && pb.every(function (b, i) { return b === bytes[i]; })) return { result: 'SAME' };
      if (d.listSequence < +prior.listSequence) return { result: 'STALE' };
      if (d.listSequence === +prior.listSequence) return { result: 'LIST_CONFLICT' };
    }
    var keys = {};
    if (d.files.some(function (e) { if (keys[e.fileKey]) return true; keys[e.fileKey] = 1; return false; })) return { result: 'DUPLICATE_FILE_KEY' };
    var wins = {}, ok = true;
    d.windows.forEach(function (w, i) {
      var s = engineInstantMs(w.start), e = engineInstantMs(w.end);
      if (!(e > s) || (i && s < engineInstantMs(d.windows[i - 1].start))) ok = false;
      wins[w.eventKey] = 1;
    });
    if (!ok || d.files.some(function (e) { return e.eventKeys.some(function (k) { return !wins[k]; }); })) return { result: 'WINDOW_INVALID' };
    var several = courierSeveral(d.files), entries = {};
    d.files.forEach(function (e) { entries[e.fileKey] = several[e.fileKey] ? { refused: 'SEVERAL_FILES' } : { savedAs: courierSavedAs(e) }; });
    return { result: 'applied', clearsPrevious: !!prior && str(prior.schoolYear) !== d.schoolYear, entries: entries };
  }
  /** A label made file-safe by boardFileSafe's rules, measured and cut by code points (P1, P7): no \ / : * ? " < > | or control character,
   * spaces closed up, at most max code points, no trailing dot or space. */
  function courierFileSafe(s, max) {
    var t = str(s).replace(/[\x00-\x1f\x7f]+/g, ' ').replace(/[\\\/:*?"<>|]+/g, ' ').replace(/\s+/g, ' ').trim();
    return cpCut(t, max).replace(/[. ]+$/, '').replace(/^ +/, '') || 'Display file';  // a label with nothing usable ("///") still gets a name
  }
  /** The extension of a file's real type (its MIME type; else its own name's), lower case. */
  function courierExt(mime, name) { return COURIER_EXT[str(mime).toLowerCase()] || ((/\.[A-Za-z0-9]{1,5}$/.exec(str(name)) || [''])[0]).toLowerCase(); }
  /** The schools a board's colours and logos are for (S-a, P5): our two and this school year's opponents at that board (its sport games, and the
   * events on it or that its season buttons fit). → [school] in a steady order, those with a usable Shorthand only. */
  function courierSchools(M, bd) {
    if (boardLogoList(bd)) {  // an Engine's own list: ours, its games' opponents, then every other school (the first holder of a Shorthand keeps it)
      var mine = [], got = {}, codes = {}, put = function (s) { var c = s && str(s.code).toUpperCase(); if (s && !got[s.key] && !codes[c] && courierTeamOk(c)) { got[s.key] = codes[c] = 1; mine.push(s); } };
      (M.schools || []).forEach(function (s) { if (s.active && schoolIsOurs(M, s.name)) put(s); });
      (M.events || []).concat(M.boardEvents || []).forEach(function (ev) {
        if (ev.old || ev.cancelled || !eventSystems(M, ev).some(function (x) { return x.key === bd.key; })) return;
        var t = eventSchools(M, ev); put(t.home); put(t.away);
      });
      (M.schools || []).forEach(function (s) { if (s.active) put(s); });
      return mine.slice(0, COURIER_LIMITS.schools);
    }
    var out = [], have = {}, add = function (s) { if (s && !have[s.key]) { have[s.key] = 1; out.push(s); } }, dak = courierDakKeys(M, bd.key);
    (M.schools || []).forEach(function (s) { if (s.active && schoolIsOurs(M, s.name)) add(s); });
    if (bd.kind === 'Board') boardLogos(M, bd.key).rows.forEach(function (r) { add(r.school); });  // a Daktronics gets its games' schools below, in an order that stays as games pass
    (M.events || []).concat(M.boardEvents || []).forEach(function (ev) {
      if (ev.old || ev.cancelled || !(courierEventHere(M, bd.key, dak, ev) || seasonButtonsFor(M, ev).some(function (b) { return b.board === bd.key; }))) return;
      var t = eventSchools(M, ev); add(t.home); add(t.away);
    });
    return out.filter(function (s) { return courierTeamOk(str(s.code).toUpperCase()); }).slice(0, COURIER_LIMITS.schools);
  }
  /** Q-083 (his Dec 4 words): a scoreboard an active NDI Playback Engine row serves: its list carries the logos the playback PC keeps. */
  function courierEngineBoard(M, boardKey) {
    return (M.boards || []).some(function (b) { return b.active !== false && b.kind === 'NDI Playback Engine' && boardServes(M, b.key).concat(boardEngineOld(M, b)).indexOf(str(boardKey)) >= 0; });
  }
  /** Q-083 (his Dec 4 words: "I want all logos to live on the SPX engines machine"): the schools a board list's logos are for. A scoreboard the
   * Engine serves: every active school with a usable Shorthand, so the playback PC keeps one <Shorthand>.png per school and a game sends codes,
   * never files (a school that never plays there, an opponent added mid-season); the frozen piraiders-board-list/1 allows any number of logo
   * entries. Any other scoreboard: courierSchools, as before. → [school]. */
  function courierLogoSchools(M, boardKey) {
    var bd = M.boardByKey && M.boardByKey[boardKey]; if (!bd) return [];
    if (!courierEngineBoard(M, bd.key)) return courierSchools(M, bd);
    var out = courierSchools(M, bd), have = {}, used = {};
    out.forEach(function (s) { have[s.key] = 1; used[str(s.code).toUpperCase()] = 1; });
    // Bug-check: a school added here never takes a code one of those already has (two files under one name would drop both, L10), so a
    // Shorthand shared with a school that never plays here can't knock tonight's opponent's logo out. Library › Schools names the clash.
    (M.schools || []).forEach(function (s) {
      var c = str(s.code).toUpperCase();
      if (s.active && !have[s.key] && !used[c] && courierTeamOk(c)) { have[s.key] = 1; out.push(s); }
    });
    return out;
  }
  /** The board's colours.json (S-a, colours.schema.json): team code → Primary and Secondary Colour, #RRGGBB, null when not set. */
  function courierColours(M, boardKey) {
    var bd = M.boardByKey && M.boardByKey[boardKey], schools = {};
    if (bd) courierSchools(M, bd).forEach(function (s) { var c = str(s.code).toUpperCase(); if (!engineHas(schools, c)) schools[c] = { primary: colourHex(s.primary) || null, secondary: colourHex(s.secondary) || null }; });
    return { contractVersion: COURIER_COLOURS, boardKey: str(boardKey), schoolYear: str(M.year), schools: schools };
  }
  /** The names an Engine shows (docs/engine/courier/school-names.md): team code → the school's name and mascot from Library › Schools (null when not
   * set), for the same schools as the logos. null for a list no Engine reads. */
  function courierSchoolNames(M, boardKey) {
    var bd = M.boardByKey && M.boardByKey[boardKey], schools = {};
    if (!bd || !(boardLogoList(bd) || courierEngineBoard(M, bd.key))) return null;
    courierLogoSchools(M, bd.key).slice(0, COURIER_LIMITS.schools).forEach(function (s) {
      var c = str(s.code).toUpperCase(), name = engineShort(s.name, 100);
      if (name && !engineHas(schools, c)) schools[c] = { name: name, mascot: engineShort(s.mascot, 100) || null };
    });
    return { contractVersion: COURIER_SCHOOLS, boardKey: str(boardKey), schoolYear: str(M.year), schools: schools };
  }
  /** The end of an event's local day, 23:59:59 with its offset. */
  function courierDayEnd(date, localOf) { var r = engineInstant(date + 'T23:59', localOf); return r.instant ? r.instant.replace(/:00(-0[56]:00)$/, ':59$1') : null; }
  /** P6 (S7): an event's window: its start and end as the Engine's timing works them out; no end: the end of its local day; no single start: its
   * whole local day. → { eventKey, start, end } or null. */
  function courierWindow(ev, localOf) {
    var t = engineTiming(ev, localOf), s = t.eventStartsAt, e = t.eventEndsAt, dayEnd = courierDayEnd(ev.date, localOf);
    if (!s) { var r = engineInstant(ev.date + 'T00:00', localOf); s = r.instant || null; e = dayEnd; }
    if (!e) e = dayEnd;
    if (!s || !e || !(engineInstantMs(e) > engineInstantMs(s))) return null;
    return { eventKey: ev.key, start: s, end: e };
  }
  /** What a Switcher or Replay plays at a game: the pieces he put on it (byEventItems), and on a game pinned to it those with nothing picked. The
   * game's own piece keeps its name from a group's. → [byEventItems' items]. */
  function courierMachineItems(M, key, ev) {
    if (ev.boardKey !== key && !eventSystems(M, ev).some(function (s) { return s.key === key; })) return [];
    var P = byEventItemPlays(M, ev), mine = {}, L = P.items.filter(function (it) { return P.on(it).indexOf(key) >= 0 || (ev.boardKey === key && !it.picked); });
    L.forEach(function (it) { if (!it.rule) mine[norm(it.label)] = 1; });
    var keep = {}, rules = byEventRuleOrder(byEventRuleList(M));  // of two groups' media with one name, the narrower group's (as boardRuleTake)
    rules.forEach(function (x) { var it = L.filter(function (i) { return i.rule && i.rule.id === x.id; })[0], n = it && norm(it.label); if (it && !mine[n]) { mine[n] = 1; keep[x.id] = 1; } });
    return L.filter(function (it) { return !it.rule || keep[it.rule.id]; });
  }
  /** N5: different media under one name at a Switcher's or Replay's games, told apart by name so the whole season fits in one folder: the media
   * added first keeps the plain name, another game's gets its first game's day ("Runout Oct 14"), another group's its group's name. Worked out
   * over the whole season, games over included, so a name never changes because a game went by. → fn(item) → '' or the words to add. */
  function courierApart(M, key) {
    var by = {}, fileOf = {}; (M.db['Event Files'] || []).forEach(function (r) { fileOf[str(r['File Key'])] = str(r['Drive ID']) || str(r.Link); });
    var older = function (a, b) { return a.length - b.length || (a < b ? -1 : a > b ? 1 : 0); };  // EF9999 before EF10000
    var sig = function (it) { return it.keys.map(function (k) { return fileOf[k]; }).sort().join('|'); };
    (M.events || []).concat(M.boardEvents || []).filter(function (ev) { return !ev.old && !ev.cancelled && isDate(ev.date); }).sort(function (a, b) { return a.date < b.date ? -1 : a.date > b.date ? 1 : 0; }).forEach(function (ev) {
      courierMachineItems(M, key, ev).forEach(function (it) {
        var n = norm(it.label), g = by[n] = by[n] || {}, s = sig(it), first = it.keys.slice().sort(older)[0], x = g[s];
        if (!x) x = g[s] = { first: first, rule: !!it.rule, at: it.rule ? '' : str(ev.start), words: it.rule ? courierFileSafe(it.rule.name, 24) : MON[+ev.date.slice(5, 7) - 1] + ' ' + +ev.date.slice(8, 10) };
        if (older(first, x.first) < 0) x.first = first;
      });
    });
    Object.keys(by).forEach(function (n) {
      var g = by[n], ks = Object.keys(g).sort(function (a, b) { return (g[b].rule - g[a].rule) || older(g[a].first, g[b].first); });
      g[ks[0]].words = '';
      var used = {};  // two games on one day: the media added later has its game's time too, or a number
      ks.slice(1).forEach(function (k) {
        var x = g[k], t = /^(\d\d):(\d\d)$/.exec(x.at), w = x.words, i = 2;
        if (used[norm(w)] && t) w = x.words + ' ' + ((+t[1] + 11) % 12 + 1) + (t[2] === '00' ? '' : '.' + t[2]) + (+t[1] < 12 ? 'am' : 'pm');
        while (used[norm(w)]) w = x.words + ' no ' + i++;
        used[norm(w)] = 1; x.words = w;
      });
    });
    return function (it) { var g = by[norm(it.label)], x = g && g[sig(it)]; return x && x.words ? ' ' + x.words : ''; };
  }
  /** Publish one board's list (P1–P7). o: { localOf, nowMs, listSequence, drive(driveId, later) → { size, md5, sha256, mime, name, path (under
   * PiRaiders, '/'-separated) } or { why } (left out: elsewhere, a shortcut, a Google file, a name twice in its folder, trashed…),
   * colours: { size, md5, sha256, version, drivePath } (the colours.json just written), schools: the same for schools.json, versions: { <fileKey>: { version, md5, size } } (what
   * was published before), journal (engineJournalAdd's, for 4.6's recovery of versions), sendNow (Q-056: his Send now presses, { <fileKey>: { at, version, until } }: an
   * entry carries `at` only while it is the version he pressed it for and its game (until) isn't over) }.
   * → { list (null when even the board can't be listed), why, left: [{ fileKey, why }], versions (the new map), fresh (Q-055: [{ fileKey, version,
   * kind, name, fileName }], the stills and videos with no button yet; absent when nothing was listed), holds (Q-056: [{ fileKey, version, kind,
   * name, eventKeys }], each listed file the courier holds while one of its games is on; absent when nothing was listed) }. */
  function courierBoardList(M, boardKey, o) {
    var bd = M.boardByKey && M.boardByKey[boardKey], left = [], versions = {}, nowMs = +o.nowMs, localOf = o.localOf, eng = boardLogoList(bd) || (!!o.logosOnly && boardDakList(M, bd)), own1 = eng || boardOwnList(bd);  // eng: an Engine's own list, or the old key it reads whose Daktronics isn't paired (o.logosOnly): logos and colours only (its media comes in its catalog); own1: a Switcher's or Replay's own list (docs/engine/courier/machine-list.md)
    if (!bd || (bd.kind !== 'Board' && !own1 && !boardDakList(M, bd) && !o.last)) return { list: null, why: 'not a display', left: left, versions: Object.assign({}, o.versions || {}) };
    var name = str(bd.name);
    if (!courierNameOk(name)) return { list: null, why: 'the display’s name', left: left, versions: Object.assign({}, o.versions || {}) };
    var today = str(localOf(nowMs)).slice(0, 10), soonDay = addDays(today, COURIER_LIMITS.soon);
    // The whole season (docs/engine/courier/season-list.md): every game from today on. soon: a game in the next 7 days, whose files are looked at
    // in Drive on every run and whose small print (what is left out, buttons to make) he is told; a later game's is told once it is near.
    var soon = function (k) { return !!evOf[k] && evOf[k].date <= soonDay; }, tell = function (evKey, key, why) { if (soon(evKey)) left.push({ fileKey: key, why: why }); };
    // Q-056 (decision G, the courier's review Dec 2): a press travels only with the version he pressed it for, and only until its game ends.
    var sendNowOf = function (key, version) {
      var x = o.sendNow && engineHas(o.sendNow, key) ? o.sendNow[key] : null;
      return x && courierInstantOk(x.at) && +x.version === +version && engineInstantMs(x.until) > nowMs ? x.at : null;
    };
    var list = { contractVersion: COURIER_LIST, boardKey: bd.key, boardName: name, schoolYear: str(M.year), listSequence: +o.listSequence,
      publishedAt: engineInstantAt(nowMs, localOf), windows: [], files: [] };
    if (!bd.active || o.last) return { list: list, why: '', left: left, versions: Object.assign({}, o.versions || {}) };  // S-h: its last list, nothing in it
    var onBoard = own1 ? [] : (M.boardButtons || []).filter(function (b) { return b.board === bd.key; }), buttons = onBoard.filter(function (b) { return b.active; });
    var fitsHere = function (ev) { return seasonButtonsFor(M, ev).filter(function (b) { return b.board === bd.key; }); };
    // Q-073 part 8: the Daktronics systems that read this list (on); no Daktronics row serving it at all, on or off (an older setup): its own
    // games' media, as before (dakAny). Only turned-off rows serve it: its own games, by what he dragged (review fix 2); no rule reaches it.
    var dak = courierDakKeys(M, bd.key), dakAny = dak.length > 0 || courierDakAny(M, bd.key), rules = dak.length ? byEventRuleList(M) : [];
    var evs = (M.events || []).concat(M.boardEvents || []).filter(function (ev) {
      return !ev.old && !ev.cancelled && isDate(ev.date) && ev.date >= today && (own1 ? eventSystems(M, ev).some(function (s) { return s.key === bd.key; }) || !eng && courierMachineItems(M, bd.key, ev).length : courierEventHere(M, bd.key, dak, ev) || fitsHere(ev).length);
    });
    var wins = [], winOf = {}, evOf = {};
    evs.forEach(function (ev) { var w = courierWindow(ev, localOf); if (w) { wins.push(w); evOf[ev.key] = ev; } });
    wins.sort(function (a, b) { return engineInstantMs(a.start) - engineInstantMs(b.start) || (a.eventKey < b.eventKey ? -1 : 1); });
    wins.forEach(function (w, i) { winOf[w.eventKey] = i; });
    var ended = function (k) { return engineInstantMs(wins[winOf[k]].end) <= nowMs; };
    // N2: a list names at most 50 games (the couriers installed today refuse more), the soonest; a later game's files are listed with no game yet.
    list.windows = wins.slice(0, COURIER_LIMITS.windows);
    var named = function (keys) { return keys.filter(function (k) { return winOf[k] < COURIER_LIMITS.windows; }); };
    var prevV = o.versions || {}, jFiles = (o.journal && o.journal.files) || {};
    var versionOf = function (key, size, md5) {
      var p = prevV[key]; if (p && p.md5 === md5 && +p.size === +size) return +p.version;
      var top = Math.max(p ? +p.version : 0, (jFiles[key] || []).reduce(function (m, x) { return Math.max(m, +x.version || 0); }, 0));
      return top + 1;
    };
    var cand = [];  // { fileKey, kind, tags, button, suggest, meta, eventKeys, order, buttonKey }
    var kindOf = function (meta) { var m = str(meta.mime).toLowerCase(); return /^video\//.test(m) ? 'video' : /^image\/(png|jpeg|gif|bmp)$/.test(m) ? 'picture' : ''; };
    // evKey: the first game that uses it (none: a season button's file or a logo). A file only a later game uses may wait its turn to be looked at
    // in Drive (N4: { why, later }): not listed yet, and nothing for him to fix.
    var meta = function (key, id, evKey) {
      if (!id) { left.push({ fileKey: key, why: 'not a Drive file' }); return null; }
      var m = o.drive(id, !!evKey && !soon(evKey)) || { why: 'not found' }; if (m.later) return null; if (m.why) { left.push({ fileKey: key, why: m.why }); return null; }
      return m;
    };
    var hypeOf = function (b) { return HYPE_VIDEO_RE.test(str(b.name)); };
    // P7 (Q-055, decision M): the file name the Daktronics button plays as he or the courier typed it, else a hype video's steady name, else Name.
    var fileNameOf = function (b) { return str(b.plays) || (hypeOf(b) ? hypeSteadyName(bd, b) : str(b.name)); };
    // P2: an event's Board files, grouped by label (courierOwnGroups); a label with two or more files is a slideshow (decision K), never sent.
    // here: the game's Daktronics systems reading this list for it (courierDakHere), never one that reads another scoreboard's list for it.
    // P7: the Daktronics button a piece of media plays on (by its label, else a button playing its suggested file name), or null.
    var buttonFor = function (label, suggest, type) {
      var same = buttons.filter(function (b) { return norm(b.label) === norm(label); });
      // Q-055 (decision N): a button he made on the machine under another name still counts when it plays the suggested file name.
      // A button made there is kept not in use (buttonMapApply: it plays games' own files, never a season file), so all of the board's count here.
      if (!same.length) same = onBoard.filter(function (b) { return norm(b.label) === norm(label); });
      if (!same.length) same = onBoard.filter(function (b) { return str(b.plays) && str(b.plays).toLowerCase() === suggest.toLowerCase(); });
      if (same.length > 1) { var fit = same.filter(function (b) { return !b.types.length || b.types.some(function (t) { return norm(t) === norm(type); }); }); if (fit.length) same = fit; }
      same.sort(function (a, b) { return a.key < b.key ? -1 : 1; });
      return same[0] || null;
    };
    var ruleCand = {}, clashNamed = {};  // Q-073 part 8: a group rule's media is one entry for every game it reaches, by rule; a name clash named once
    var fileOf = {}; if (own1) (M.db['Event Files'] || []).forEach(function (r) { fileOf[str(r['File Key'])] = byEventRowFile(r); });
    var apart = own1 ? courierApart(M, bd.key) : null;
    if (eng) cand = [];
    else if (own1) wins.forEach(function (w) {
      var ev = evOf[w.eventKey]; if (ended(ev.key)) return;
      courierMachineItems(M, bd.key, ev).forEach(function (it) {
        it.keys.slice().sort(function (a, b) { return fileOf[a].name.localeCompare(fileOf[b].name, 'en', { numeric: true }) || (a < b ? -1 : 1); }).forEach(function (key, i) {
          var c = ruleCand[key]; if (c === false) return;
          if (c) { if (c.eventKeys.indexOf(ev.key) < 0) c.eventKeys.push(ev.key); return; }
          var id = fileOf[key].driveId, m = meta(key, id, ev.key), kind = m ? kindOf(m) : ''; if (m && !kind) left.push({ fileKey: key, why: 'not a picture or a video' });
          if (!kind) { ruleCand[key] = false; return; }
          var player = bd.kind === 'Switcher' ? mediaPlayer(M, it.keys.map(function (k) { return fileOf[k]; }), bd.key, kind) : '';  // O7: the TriCaster's player
          var a = apart(it), n = a + (it.keys.length > 1 ? ' ' + (i + 1) : '');  // several pictures on one piece: each its own file, numbered in their order
          c = ruleCand[key] = { fileKey: key, kind: kind, tags: (kind === 'picture' ? ['still'] : []).concat(player || []), button: null, suggest: courierFileSafe(it.label, COURIER_LIMITS.suggest - n.length) + n + courierExt(m.mime, m.name),
            label: it.label + n, piece: it.key, name: norm(it.label + a), meta: m, eventKeys: [ev.key], order: winOf[ev.key], driveId: id };
          cand.push(c);
        });
      });
    });
    else wins.forEach(function (w) {
      var ev = evOf[w.eventKey], here = courierDakHere(M, bd.key, dak, ev);
      // Q-073 part 1: no pick → its venue's board. Part 8 bug-check: a game here only for a season button brings none of its own media
      if (eventPlaysOn(M, ev) !== bd.key && !here.length) return;
      var own = courierOwnGroups(M, ev, bd.key, dakAny, here), groups = own.groups;
      own.order.forEach(function (k) {
        var g = groups[k];
        if (g.slideshow === 'several') { g.files.forEach(function (f) { tell(ev.key, f.key, 'a slideshow (media with several files)'); }); return; }
        // Q-070: a slide deck, or a picture drawn from one, is a slideshow too: the Engine plays it, never a Daktronics machine
        if (g.slideshow) { tell(ev.key, g.files[0].key, 'a slideshow (a slide deck or its pictures)'); return; }
        if (!g.here) return;  // Q-073 part 8: he put it on other systems only: not this list's, and no problem
        var f = g.files[0], m = meta(f.key, f.driveId, ev.key); if (!m) return;
        var kind = kindOf(m); if (!kind) { left.push({ fileKey: f.key, why: 'not a picture or a video' }); return; }
        var suggest = courierFileSafe(g.label, COURIER_LIMITS.suggest) + courierExt(m.mime, m.name);
        var b = buttonFor(g.label, suggest, ev.type), button = b ? { buttonKey: b.key, buttonName: str(b.label), fileName: str(b.plays) || str(b.name) } : null;
        cand.push({ fileKey: f.key, kind: kind, tags: kind === 'picture' ? ['still'] : [], button: button, suggest: b ? null : suggest, label: g.label,
          meta: m, eventKeys: [ev.key], order: winOf[ev.key], driveId: f.driveId });
      });
      // Q-073 part 8: the group rules that reach this game (byEventItems: a piece the game has itself wins), on a Daktronics system reading this list
      // Review fix 2 (#8): which rule keeps a name on this game is boardRuleTake's, the one decision the Engine and the Board line share
      if (here.length && rules.length) boardRuleTake(M, ev, rules, courierOwnNames(own)).forEach(function (t) {
        var x = t.x; if (ruleCand[x.id] === false) return;
        var f = x.files[0];
        if (x.files.length !== 1 || boardSlideshow({ files: x.files })) { tell(ev.key, f.key, 'a slideshow (media with several files)'); ruleCand[x.id] = false; return; }  // bug-check: named once
        if (!mediaPlaysOn(M, ev, { files: x.files }).keys.some(function (k) { return here.indexOf(k) >= 0; })) return;
        if (t.why) { if (!clashNamed[x.id]) tell(ev.key, f.key, t.why === 'own' ? 'this game has its own media with the name of a group rule’s' : 'another group rule’s media with this name reaches the game first'); clashNamed[x.id] = 1; return; }
        if (ended(ev.key)) return;  // a rule's entry carries the games not over yet; a game over is skipped silently (no entry, nothing in left)
        var c = ruleCand[x.id];
        if (c) { if (c.eventKeys.indexOf(ev.key) < 0) c.eventKeys.push(ev.key); return; }
        var m = meta(f.key, f.driveId, ev.key); if (!m) { ruleCand[x.id] = { skip: true, eventKeys: [] }; return; }
        var kind = kindOf(m); if (!kind) { left.push({ fileKey: f.key, why: 'not a picture or a video' }); ruleCand[x.id] = { skip: true, eventKeys: [] }; return; }
        var suggest = courierFileSafe(x.label, COURIER_LIMITS.suggest) + courierExt(m.mime, m.name);
        var b = buttonFor(x.label, suggest, ev.type), button = b ? { buttonKey: b.key, buttonName: str(b.label), fileName: str(b.plays) || str(b.name) } : null;
        c = ruleCand[x.id] = { fileKey: f.key, kind: kind, tags: kind === 'picture' ? ['still'] : [], button: button, suggest: b ? null : suggest, label: x.label,
          meta: m, eventKeys: [ev.key], order: winOf[ev.key], driveId: f.driveId };
        cand.push(c);
      });
    });
    // S1: a season button's own file (a hype video sits there), with the events among the windows it fits.
    buttons.forEach(function (b) {
      if (!b.driveId) return;
      var m = meta(b.key, b.driveId); if (!m) return;
      var kind = kindOf(m); if (!kind) { left.push({ fileKey: b.key, why: 'not a picture or a video' }); return; }
      var keys = wins.filter(function (w) { return fitsHere(evOf[w.eventKey]).some(function (x) { return x.key === b.key; }); }).map(function (w) { return w.eventKey; });
      cand.push({ fileKey: b.key, kind: kind, tags: kind === 'video' && hypeOf(b) ? ['hype'] : kind === 'picture' ? ['still'] : [], button: { buttonKey: b.key, buttonName: str(b.label), fileName: fileNameOf(b) },
        suggest: null, meta: m, eventKeys: keys, order: Infinity, season: true, driveId: b.driveId });
    });
    // P3 (S3): one file per button (or per suggested name): the earliest window not yet over, else the season file; the same file on two
    // events stays (L10 copies it once).
    var by = {}, slot = function (c) { return own1 ? 'p|' + c.kind + '|' + c.name : c.button ? 'b|' + c.button.buttonKey : 'n|' + c.kind + '|' + str(c.suggest).toLowerCase(); };
    cand.forEach(function (c) { (by[slot(c)] = by[slot(c)] || []).push(c); });
    var chosen = [];
    Object.keys(by).forEach(function (k) {
      var list2 = by[k].filter(function (c) { return c.season || !ended(c.eventKeys[0]); }).sort(function (a, b) { return a.order - b.order || (a.fileKey < b.fileKey ? -1 : 1); });
      by[k].filter(function (c) { return list2.indexOf(c) < 0; }).forEach(function (c) { left.push({ fileKey: c.fileKey, why: 'its game is over' }); });
      if (!list2.length) return;
      var first = list2[0];
      list2.forEach(function (c) {
        // own1: one piece (a set of pictures too) holds its name, never a mix of two games' sets; the same file under the same name stays
        if (own1 ? list2.some(function (f) { return f.piece === first.piece && f.suggest === c.suggest && f.driveId === c.driveId; }) : c === first || (c.driveId === first.driveId && !c.season && !first.season)) chosen.push(c);
        else if (c.season || soon(c.eventKeys[0])) left.push({ fileKey: c.fileKey, why: c.season ? 'an event’s own file plays on its Daktronics button first' : own1 ? 'another game’s file has this name and goes first' : 'another event’s file plays on that Daktronics button first' });
      });
    });
    var files = [], labelOf = {}, nameOf = {};
    chosen.forEach(function (c) {
      if (!c.button) labelOf[c.fileKey] = str(c.label);
      nameOf[c.fileKey] = c.button ? c.button.buttonName : str(c.label);
      var v = versionOf(c.fileKey, c.meta.size, c.meta.md5);
      files.push({ fileKey: c.fileKey, version: v, kind: c.kind, tags: c.tags, button: c.button, suggestedFileName: c.button ? null : c.suggest, teamCode: null,
        drivePath: str(c.meta.path), size: +c.meta.size, md5: str(c.meta.md5), sha256: c.meta.sha256 || null, eventKeys: named(c.eventKeys), sendNow: sendNowOf(c.fileKey, v), _order: c.order });
    });
    // P5 (S2, S11): each school's main logo, a PNG, saved as <Shorthand>.png; the events whose home school or opponent it is.
    (own1 && !eng ? [] : courierLogoSchools(M, bd.key)).forEach(function (s) {  // Q-083: every school's on a board the Engine serves
      if (!s.logoId) return;
      var m = meta(s.key, s.logoId); if (!m) return;
      if (str(m.mime).toLowerCase() !== 'image/png' || !/\.png$/i.test(str(m.path))) { left.push({ fileKey: s.key, why: 'the logo isn’t a PNG' }); return; }
      var keys = wins.filter(function (w) { var t = eventSchools(M, evOf[w.eventKey]); return (t.home && t.home.key === s.key) || (t.away && t.away.key === s.key); }).map(function (w) { return w.eventKey; });
      var v = versionOf(s.key, m.size, m.md5); nameOf[s.key] = str(s.name) + ' logo';
      files.push({ fileKey: s.key, version: v, kind: 'logo', tags: [], button: null, suggestedFileName: null, teamCode: str(s.code).toUpperCase(),
        drivePath: str(m.path), size: +m.size, md5: str(m.md5), sha256: m.sha256 || null, eventKeys: named(keys), sendNow: sendNowOf(s.key, v), _order: Infinity });
    });
    // S-a: the colours file and the school names, written before this list.
    var dataFile = function (part, saved, tags, f) {
      if (!f || (own1 && !eng)) return;
      var key = bd.key + '-' + part;
      files.push({ fileKey: key, version: +f.version, kind: 'data', tags: tags, button: null, suggestedFileName: saved, teamCode: null,
        drivePath: str(f.drivePath), size: +f.size, md5: str(f.md5), sha256: f.sha256 || null, eventKeys: list.windows.map(function (w) { return w.eventKey; }), sendNow: sendNowOf(key, +f.version), _order: Infinity });
    };
    dataFile('COLOURS', 'colours.json', ['colours'], o.colours);
    // The school names travel with the colours' tag, so the job that brings the colours brings them too, on every Engine. Saved under its
    // list's own name: an Engine that reads two lists keeps both in one folder.
    dataFile('SCHOOLS', 'schools-' + bd.key + '.json', ['colours', 'schools'], o.schools);
    // P1: every entry checked before it is written; one that would fail is left out, never the whole list.
    files = files.filter(function (e) {
      var tmp = Object.assign({}, e); delete tmp._order;
      var p = courierEntryShape(tmp) || (engineLoneSurrogate(tmp) ? 'a broken character' : '');
      if (p) left.push({ fileKey: e.fileKey, why: courierLeftWords(p) });
      return !p;
    });
    var several = courierSeveral(files);
    files = files.filter(function (e) { if (several[e.fileKey]) left.push({ fileKey: e.fileKey, why: 'two different files would be saved under one name' }); return !several[e.fileKey]; });
    files.sort(function (a, b) { return a._order - b._order || (a.fileKey < b.fileKey ? -1 : a.fileKey > b.fileKey ? 1 : 0); });
    // N3: a list holds 2,000 files and 1 MiB. Over that, the latest games' files wait; the season's own files, the logos and the colours never do.
    var room = COURIER_LIMITS.bytes - 4096 - engineUtf8(engineJson(list)).length, over = {}, count = 0;
    files.slice().sort(function (a, b) { return (isFinite(a._order) ? a._order : -1) - (isFinite(b._order) ? b._order : -1); }).forEach(function (e) {
      room -= engineUtf8(engineJson({ files: [e] })).length;  // indented as it is in the list
      if (room < 0 || ++count > COURIER_LIMITS.files) over[e.fileKey] = 1;
    });
    list.files = files.filter(function (e) { return !over[e.fileKey]; }).map(function (e) { delete e._order; versions[e.fileKey] = { version: e.version, md5: e.md5, size: e.size }; return e; });
    Object.keys(over).forEach(function (k) { left.push({ fileKey: k, why: 'the list is full: it goes once earlier games are over' }); });
    Object.keys(prevV).forEach(function (k) { if (!versions[k]) versions[k] = prevV[k]; });  // a file out of this list keeps its version, so its bytes coming back reuse it
    // Q-055 (decision N): each still or video in the list with no Daktronics button yet: the name to give the new button and the file it plays.
    var fresh = own1 ? [] : list.files.filter(function (e) { return !e.button && (e.kind === 'video' || e.kind === 'picture') && engineHas(labelOf, e.fileKey) && e.eventKeys.some(soon); })
      .map(function (e) { return { fileKey: e.fileKey, version: e.version, kind: e.kind, name: labelOf[e.fileKey], fileName: e.suggestedFileName }; });
    // Q-056 (decision G): what the courier holds while a game is on (L12): each listed file with games, named as he knows it.
    var holds = list.files.filter(function (e) { return e.eventKeys.length; }).map(function (e) {
      return { fileKey: e.fileKey, version: e.version, kind: e.kind, name: e.kind === 'data' ? courierDataName(e.fileKey) : str(nameOf[e.fileKey]) || e.fileKey, eventKeys: e.eventKeys.slice() };
    });
    // Q-058: every listed file's name as he knows it, so Needs you can name a file a machine couldn't copy.
    var names = {}; list.files.forEach(function (e) { names[e.fileKey] = e.kind === 'data' ? courierDataName(e.fileKey) : str(nameOf[e.fileKey]) || e.fileKey; });
    return { list: list, why: '', left: left, versions: versions, fresh: fresh, holds: holds, names: names };
  }
  /** P1: the plain words for an entry left out by the check. */
  function courierLeftWords(p) {
    return /^button/.test(p) ? 'its Daktronics button’s name or file name can’t be used on the playback computer' : /^suggestedFileName/.test(p) ? 'its name can’t be a file name on the playback computer'
      : /^drivePath/.test(p) ? 'a folder or file name on its way in Drive can’t be used on the playback computer' : /^teamCode|logo/.test(p) ? 'the school’s Shorthand can’t be a logo’s name'
      : /^size/.test(p) ? 'Drive gives it no size (empty, or over 1 TiB)' : /^md5/.test(p) ? 'Drive gives it no checksum' : 'it doesn’t fit the display list (' + p + ')';
  }
  /** What makes a list new (S-f): everything but its listSequence and publishedAt. */
  function courierListBare(list) { var c = Object.assign({}, list); delete c.listSequence; delete c.publishedAt; return engineSha256(engineJcs(c)); }
  /** Q-056 (decision G): his presses on one board ({ <fileKey>: { at, version, until, send } }, send: Send now true, Wait until after false) that
   * still count: the version published now (versions: courierBoardList's) and a game not over at nowMs. A newer version or the game's end clears
   * it, so an old press never travels with a new file and a new file waiting raises its row again. */
  function courierHoldKeep(presses, versions, nowMs) {
    var out = {};
    Object.keys(presses || {}).forEach(function (k) {
      var x = presses[k], v = versions && engineHas(versions, k) ? versions[k] : null;
      if (x && v && +v.version === +x.version && engineInstantMs(x.until) > +nowMs) out[k] = x;
    });
    return out;
  }
  /** Q-056 (decision G, L12): the files one board's courier holds right now: a file of its last list (state: Board lists state.json's board, with
   * holds and windows) inside one of its games' windows, no machine has copied that version yet (copied: courierCopied's for this board), and he
   * hasn't pressed Send now or Wait until after for it (presses: courierHoldKeep's). → [{ fileKey, version, kind, name, eventKey, until }]. */
  function courierHeld(state, copied, presses, nowMs) {
    var b = state || {}, win = {}, out = [];
    if (b.off) return out;
    (b.windows || []).forEach(function (w) { if (w && w.eventKey) win[w.eventKey] = w; });
    (b.holds || []).forEach(function (h) {
      var c = copied && engineHas(copied, h.fileKey) ? copied[h.fileKey] : null, p = presses && engineHas(presses, h.fileKey) ? presses[h.fileKey] : null;
      if ((c && +c.got >= +h.version) || (p && +p.version === +h.version && engineInstantMs(p.until) > +nowMs)) return;
      // bug-check: two games on at once: the later end, so a press lasts while either still holds the file
      var on = (h.eventKeys || []).map(function (k) { return win[k]; }).filter(function (w) { return w && engineInstantMs(w.start) <= +nowMs && engineInstantMs(w.end) > +nowMs; })
        .sort(function (a, b) { return engineInstantMs(b.end) - engineInstantMs(a.end); })[0];
      if (on) out.push({ fileKey: str(h.fileKey), version: +h.version, kind: str(h.kind), name: str(h.name), eventKey: str(on.eventKey), until: str(on.end) });
    });
    return out;
  }
  // ADR: docs/adr/engine-send-now.md
  var ENGINE_SEND_NOW = 'piraiders-send-now/1', ENGINE_SEND_NOW_FILE = 'send-now.json', ENGINE_SEND_NOW_MAX = 500, ENGINE_SEND_NOW_PRESS_MAX = 40, ENGINE_WARM_MS = 15 * 60000;
  function engineHoldWindow(ce) {
    var w = ce && ce.timing && ce.timing.broadcastWindow, s = w ? engineInstantMs(w.startsAt) : null, e = w ? engineInstantMs(w.endsAt) : null;
    return s === null || e === null ? null : { from: s - ENGINE_WARM_MS, to: e, until: str(w.endsAt) };
  }
  function engineHoldOn(w, ms) { return !!w && w.from <= +ms && +ms < w.to; }
  function engineHeld(catalog, since, presses, nowMs) {
    var out = [], sys = {};
    ((catalog && catalog.systems) || []).forEach(function (s) { sys[s.systemKey] = s.displayName; });
    ((catalog && catalog.events) || []).forEach(function (ce) {
      var w = engineHoldWindow(ce); if (!engineHoldOn(w, nowMs)) return;
      (ce.selections || []).forEach(function (s) {
        var k = ce.eventKey + '|' + s.selectionId, g = since && engineHas(since, s.selectionId) ? since[s.selectionId] : null, p = presses && engineHas(presses, k) ? presses[k] : null;
        if (s.manifestState === 'removed' || !g || +g.generationSequence !== +s.generationSequence || !(+g.at >= w.from)) return;
        if (p && +p.generationSequence === +s.generationSequence) return;
        var eb = ce.eventBoard || {}, bk = str(s.targetBoardKey || eb.boardKey);
        out.push({ eventKey: str(ce.eventKey), eventName: str(ce.displayName), selectionId: str(s.selectionId), generationSequence: +s.generationSequence, board: bk,
          boardName: str(engineHas(sys, bk) ? sys[bk] : eb.boardKey === bk ? eb.displayName : ''), name: str(s.displayLabel), until: w.until });
      });
    });
    return out;
  }
  function engineSendNowKeep(presses, catalog, nowMs) {
    var listed = {}, out = {};
    ((catalog && catalog.events) || []).forEach(function (ce) { (ce.selections || []).forEach(function (s) { listed[ce.eventKey + '|' + s.selectionId] = +s.generationSequence; }); });
    Object.keys(presses || {}).forEach(function (k) { var p = presses[k], u = p ? engineInstantMs(p.until) : null; if (p && (!catalog || (engineHas(listed, k) && listed[k] === +p.generationSequence)) && u !== null && u > +nowMs) out[k] = p; });
    return out;
  }
  function engineHeldUntil(entries) {
    var out = 0;
    Object.keys(entries || {}).forEach(function (id) {
      var e = entries[id], g = e && e.since, w = e && e.state !== 'removed' ? engineHoldWindow(e.catalogEvent) : null;
      if (g && w && +g.at >= w.from && +g.at < w.to && w.to > out) out = w.to;
    });
    return out;
  }
  function engineSendNow(catalog, presses, generatedAt, nowMs) {
    var marks = [];
    ((catalog && catalog.events) || []).forEach(function (ce) {
      var w = engineHoldWindow(ce); if (!engineHoldOn(w, nowMs)) return;
      (ce.selections || []).forEach(function (s) {
        var k = ce.eventKey + '|' + s.selectionId, p = presses && engineHas(presses, k) ? presses[k] : null, at = p ? engineInstantMs(p.at) : null;
        if (!p || p.send !== true || s.manifestState === 'removed' || +p.generationSequence !== +s.generationSequence || !engineHoldOn(w, at === null ? NaN : at)) return;
        marks.push({ eventKey: str(ce.eventKey), selectionId: str(s.selectionId), generationSequence: +s.generationSequence, sendNow: str(p.at), until: w.until });
      });
    });
    marks.sort(function (a, b) { return a.eventKey < b.eventKey ? -1 : a.eventKey > b.eventKey ? 1 : a.selectionId < b.selectionId ? -1 : a.selectionId > b.selectionId ? 1 : 0; });
    return { contractVersion: ENGINE_SEND_NOW, feedId: catalog.feedId, epoch: catalog.epoch, catalogSequence: catalog.catalogSequence, generatedAt: str(generatedAt), marks: marks.slice(0, ENGINE_SEND_NOW_MAX) };
  }
  /* Q-079 (docs/engine/Q-079-engine-updates.md): the Engine's builds copied into Drive. Format 1 is the Engine's (its RELEASE_PARTS.md, agreed
   * as written); the note piraiders-engine-update/1 is the Scheduler's, signed with each machine's pairing key like its reports (8.2 mode B). */
  var ENGINE_UPD = { format: 'piraiders-engine-release', note: 'piraiders-engine-update', partMax: 40000000, partsMax: 99, manifestMax: 65536,
    fastMs: 600000, nightFrom: 1, nightTo: 5, manifest: 'release-manifest.json', notePrefix: 'complete-' };
  var ENGINE_UPD_VER = /^\d{1,6}\.\d{1,6}\.\d{1,6}(?:-[0-9A-Za-z]+(?:\.[0-9A-Za-z]+)*)?$/;
  function engineUpdName(n) {
    return typeof n === 'string' && /^[A-Za-z0-9][A-Za-z0-9._-]{0,127}$/.test(n) && !/^(?:con|prn|aux|nul|com[0-9]|lpt[0-9])(?:\..*)?$/i.test(n) && !/[. ]$/.test(n) &&
      n.toLowerCase() !== ENGINE_UPD.manifest && n.toLowerCase().indexOf(ENGINE_UPD.notePrefix) !== 0;
  }
  /* Q-095 (docs/engine/courier/updates.md): the courier's builds, the same format 1 shape under its own names (its row C-037), read from its
   * public repository's releases. */
  var COURIER_UPD = { format: 'piraiders-courier-release', note: 'piraiders-courier-update', repo: 'tris10rouse/piraiders-courier-public' };
  /* docs/engine/courier/updates.md (format 1, agreed): the courier's manifest is the Engine's format 1 plus M2's version (always
   * X.Y.Z-build.N, no leading zeros), M4 (the build's name differs from every part's and the pack's, ignoring case) and M5 (no pack for its own
   * version), read strictly (M1). */
  var COURIER_UPD_VER = /^(0|[1-9][0-9]{0,5})\.(0|[1-9][0-9]{0,5})\.(0|[1-9][0-9]{0,5})-build\.[1-9][0-9]{0,8}$/;
  function courierReleaseOk(m) {
    if (!engineReleaseOk(m, COURIER_UPD.format) || !COURIER_UPD_VER.test(m.version)) return false;
    var b = str(m.build.name).toLowerCase();
    if (!engineUpdName(m.build.name) || m.parts.some(function (q) { return q.name.toLowerCase() === b; })) return false;
    if (m.pack === undefined) return true;
    return COURIER_UPD_VER.test(m.pack.appliesTo) && m.pack.appliesTo !== m.version && m.pack.name.toLowerCase() !== b;
  }
  /** M1 then M2-M5: the manifest's bytes → the manifest, or null. At most 65,536 bytes; strict UTF-8, no byte order mark, no key twice,
   * safe integers only, no lone surrogate, depth at most 32. */
  function courierReleaseRead(bytes) {
    bytes = Array.prototype.map.call(bytes || [], function (x) { return x & 255; });
    if (bytes.length > ENGINE_UPD.manifestMax) return null;
    var text = engineUtf8Strict(bytes); if (text === null) return null;
    var p = engineParseStrict(text); if (p.error) return null;
    if (engineLoneSurrogate(p.value) || courierDepth(p.value) > 32) return null;
    return courierReleaseOk(p.value) ? p.value : null;
  }
  /** Release manifest format 1, the Engine's validManifest rule for rule (a note's name is never a file of the build here either). format:
   * the product's format name (Q-095: COURIER_UPD.format), the Engine's when left out. */
  function engineReleaseOk(m, format) {
    var plain = function (v) { return v !== null && typeof v === 'object' && !Array.isArray(v); };
    var keysAre = function (v, ks) { return plain(v) && Object.keys(v).sort().join() === ks.slice().sort().join(); };
    var count = function (v, lo, hi) { return typeof v === 'number' && Math.floor(v) === v && v >= lo && v <= hi && v <= 9007199254740991; };
    var sha = function (v) { return typeof v === 'string' && /^[a-f0-9]{64}$/.test(v); };
    var rec = function (v) { return keysAre(v, ['name', 'bytes', 'sha256']) && engineUpdName(v.name) && count(v.bytes, 1, 9007199254740991) && sha(v.sha256); };
    var keys = ['format', 'formatVersion', 'version', 'commit', 'build', 'partBytesMax', 'parts'];
    if (!plain(m) || !(keysAre(m, keys) || keysAre(m, keys.concat(['pack'])))) return false;
    if (m.format !== (format || ENGINE_UPD.format) || m.formatVersion !== 1 || typeof m.version !== 'string' || !ENGINE_UPD_VER.test(m.version)) return false;
    if (typeof m.commit !== 'string' || !/^[a-f0-9]{40}$/.test(m.commit) || !rec(m.build) || !count(m.partBytesMax, 1, ENGINE_UPD.partMax)) return false;
    if (!Array.isArray(m.parts) || m.parts.length < 1 || m.parts.length > ENGINE_UPD.partsMax) return false;
    var seen = {}, sum = 0;
    for (var i = 0; i < m.parts.length; i++) {
      var q = m.parts[i]; if (!rec(q) || q.bytes > m.partBytesMax || engineHas(seen, q.name.toLowerCase())) return false;
      seen[q.name.toLowerCase()] = 1; sum += q.bytes;
    }
    if (sum !== m.build.bytes) return false;
    if (m.pack === undefined) return true;
    var k = m.pack;
    return keysAre(k, ['name', 'bytes', 'sha256', 'appliesTo', 'appliesToBuildSha256']) && engineUpdName(k.name) && !engineHas(seen, k.name.toLowerCase()) &&
      count(k.bytes, 1, ENGINE_UPD.partMax) && sha(k.sha256) && typeof k.appliesTo === 'string' && ENGINE_UPD_VER.test(k.appliesTo) && sha(k.appliesToBuildSha256);
  }
  /** What to copy of a checked manifest m, given the versions already complete in Drive (held: [{ version, kind, buildSha256 }]): the pack when
   * it applies to a version held (same build SHA-256), else the full parts. → { version, kind, appliesTo, files: [{ name, bytes, sha256 }] }. */
  function engineUpdPick(m, held) {
    var k = m.pack, base = k ? (held || []).filter(function (h) { return h && h.version === k.appliesTo && h.buildSha256 === k.appliesToBuildSha256; })[0] : null;
    if (base) return { version: m.version, kind: 'pack', appliesTo: k.appliesTo, files: [{ name: k.name, bytes: k.bytes, sha256: k.sha256 }] };
    return { version: m.version, kind: 'full', appliesTo: null, files: m.parts.map(function (q) { return { name: q.name, bytes: q.bytes, sha256: q.sha256 }; }) };
  }
  /** Which complete versions stay in Drive: the newest full build and every pack newer than it (a chain from that build). held: [{ version,
   * kind }]. → { keep: [versions], move: [versions] } (move: to Old exchange files). */
  function engineUpdKeep(held) {
    var L = (held || []).slice().sort(function (a, b) { return engineVerCmp(a.version, b.version); }), full = null;
    L.forEach(function (h) { if (h.kind === 'full') full = h.version; });
    var keep = [], move = [];
    L.forEach(function (h) { if (full !== null && (engineVerCmp(h.version, full) > 0 || (h.version === full && h.kind === 'full')) || (full === null && h.kind === 'pack')) keep.push(h.version); else move.push(h.version); });
    return { keep: keep, move: move };
  }
  /** Is it time to look for a new release? st: { lookedAt (ms), nightOf ('YYYY-MM-DD'), retry }. Fast: 10 minutes after the last look;
   * Safe: once a night between 1:00 and 5:00 Central (nowLocal: 'YYYY-MM-DDTHH:MM…'). force: Update now. retry: a copy went wrong, look again. */
  function engineUpdDue(st, mode, nowMs, nowLocal, force) {
    st = st || {}; if (force || st.retry) return true;
    if (mode !== 'safe') return !st.lookedAt || +nowMs - +st.lookedAt >= ENGINE_UPD.fastMs;
    var h = +str(nowLocal).slice(11, 13), day = str(nowLocal).slice(0, 10);
    return h >= ENGINE_UPD.nightFrom && h < ENGINE_UPD.nightTo && st.nightOf !== day;
  }
  /** The note that marks a version complete for one machine (section 3), signed with its key. o: { installationId, manifest, manifestSha256,
   * kind, appliesTo, mode, now, completedAt }. note: the note's format name (Q-095: COURIER_UPD.note), the Engine's when left out. */
  function engineUpdNote(o, secret, keyId, note) {
    var m = o.manifest || {}, n = { format: note || ENGINE_UPD.note, formatVersion: 1, installationId: str(o.installationId), version: str(m.version), commit: str(m.commit),
      kind: o.kind === 'pack' ? 'pack' : 'full', buildSha256: str((m.build || {}).sha256), manifestSha256: str(o.manifestSha256), appliesTo: o.kind === 'pack' ? str(o.appliesTo) : null,
      mode: o.mode === 'fast' ? 'fast' : 'safe', now: !!o.now, completedAt: str(o.completedAt) };
    n.auth = { alg: 'HMAC-SHA256', keyId: str(keyId), mac: engineHmac(secret, engineJcs(n)) };
    return n;
  }
  /** The note's name in its version folder. */
  function engineUpdNoteName(installationId) { return ENGINE_UPD.notePrefix + str(installationId) + '.json'; }
  /** Two notes say the same (all but completedAt and the mac, which change with each write). */
  function engineUpdNoteSame(a, b) {
    var bare = function (x) { var c = {}; Object.keys(x || {}).forEach(function (k) { if (k !== 'completedAt' && k !== 'auth') c[k] = x[k]; }); c.keyId = x && x.auth ? x.auth.keyId : ''; return engineJcs(c); };
    try { return !!a && !!b && bare(a) === bare(b); } catch (e) { return false; }
  }

  /* ---------------------------------------------------------------- Q-072: the exchange cleans itself (contract 3.4, garbage collection)
   * Mark-and-sweep under the publication lease: each selection keeps its current generation and the 3 before it; any other generation moves
   * once it has been out of those four for the grace (7 days in the app since Q-091, the Engine's yes in its row Q-088; 30 is this default); an asset moves once no
   * generation left in To Engine names it and it is older than the grace. Only selections/<sel>/generations/<gen> folders and assets/<sha>
   * files with the contract's exact names ever move; feed.json, catalog.json, .publisher, current.json and every other name stay. Moving is
   * to PiRaiders › Old exchange files (safe to delete); nothing is deleted. */
  var ENGINE_SWEEP = { keep: 3, graceDays: 30, fromDays: 14, nightFrom: 1, nightTo: 5, old: 'Old exchange files (safe to delete)' };
  var ENGINE_GEN_RE = /^e([1-9][0-9]*)-g([0-9]{10})-[0-9a-f]{12}$/, ENGINE_ASSET_RE = /^[0-9a-f]{64}\.(png|jpg|ograf\.zip)$/;  // and a graphic's package (graphics/packages/)
  /** Is a sweep due? st: { done (a sweep has finished once), day ('YYYY-MM-DD' of the last finished or failed one), error (the last one
   * failed) }. The first one runs at once (right after the update installs); then at most once a night, between 1:00 and 5:00 Central. One
   * that failed waits for the next day (bug-check: never again on every run while Drive keeps refusing). One cut short (no error) goes on. */
  function engineSweepDue(st, nowLocal) {
    st = st || {};
    var h = +str(nowLocal).slice(11, 13), day = str(nowLocal).slice(0, 10);
    if (st.error && st.day === day) return false;
    if (!st.done) return true;
    return h >= ENGINE_SWEEP.nightFrom && h < ENGINE_SWEEP.nightTo && st.day !== day;
  }
  /** What may move out of To Engine. o: { sels: { <selectionId>: { current: its current.json's generationSequence, or null when it has none,
   * gens: [{ name, created (ms) }] } }, refs: { '<selectionId>/<generation>': [asset file names its manifest names] } (missing: not read yet),
   * assets: [{ name, created (ms) }], now (ms), graceDays, catalog: engineSweepCatalog's answer (undefined: no catalog.json; null: one that
   * couldn't be read) }.
   * → { gens: [{ sel, name }], assets: [names], unread: ['<sel>/<gen>' whose manifest isn't read yet: no asset moves until every one is] }.
   * A generation's last retained reference is when the generation four above it (or the current one, for the fourth) was made: until then it
   * was the current one or one of the 3 before it. One above current.json's (never committed) counts from when it was made. A selection with
   * no current.json keeps every generation (bug-check: a current.json deleted by hand must not cost the Engine its deck). A name outside the
   * grammar, or a time that isn't known, never moves.
   * Q-091 (the Engine's one condition, its row Q-088): a generation catalog.json names never moves, even above current.json's (a commit that
   * failed: the Engine reads the newer of the two), so the assets its manifest names stay too. A catalog.json that can't be read: no
   * generation moves until it can (so every asset a generation names stays). */
  function engineSweepPlan(o) {
    o = o || {};
    var now = +o.now, grace = (+o.graceDays || ENGINE_SWEEP.graceDays) * 86400000, refs = o.refs || {}, out = { gens: [], assets: [], unread: [] }, stay = [];
    var cat = o.catalog === undefined ? {} : o.catalog;
    var old = function (t) { return isFinite(+t) && +t > 0 && +t + grace <= now; };
    Object.keys(o.sels || {}).sort().forEach(function (sel) {
      var x = o.sels[sel] || {}, cur = x.current === null || x.current === undefined ? null : +x.current, L = [];
      (x.gens || []).forEach(function (g) {
        var m = ENGINE_GEN_RE.exec(str(g.name));
        if (!m || (cur !== null && !isFinite(cur))) { stay.push(sel + '/' + str(g.name)); return; }
        L.push({ name: str(g.name), seq: +m[2], created: g.created });
      });
      L.sort(function (a, b) { return b.seq - a.seq || (a.name < b.name ? -1 : a.name > b.name ? 1 : 0); });
      var top = cur === null ? null : L.filter(function (g) { return g.seq === cur; })[0] || null, below = cur === null ? [] : L.filter(function (g) { return g.seq < cur; });
      L.forEach(function (g) {
        var when = null;
        if (cur === null) when = null;  // no current.json: nothing to measure from, so all stay
        else if (g.seq > cur) when = g.created;  // never current: from when it was made
        else if (g.seq < cur) { var i = below.indexOf(g); if (i >= ENGINE_SWEEP.keep) { var by = i === ENGINE_SWEEP.keep ? top : below[i - ENGINE_SWEEP.keep - 1]; when = by ? by.created : null; } }
        if (cat === null || (cat[sel] || []).indexOf(g.seq) >= 0) when = null;  // Q-091: the catalog names it (or can't be read): it stays
        if (when !== null && old(when)) out.gens.push({ sel: sel, name: g.name }); else stay.push(sel + '/' + g.name);
      });
    });
    var named = {};
    stay.forEach(function (k) { var r = refs[k]; if (!r) { out.unread.push(k); return; } r.forEach(function (n) { named[str(n)] = 1; }); });
    if (!out.unread.length) (o.assets || []).forEach(function (a) { var n = str(a.name); if (ENGINE_ASSET_RE.test(n) && !named[n] && old(a.created) && out.assets.indexOf(n) < 0) out.assets.push(n); });  // two files of one name: once
    return out;
  }
  /** Q-091: the generation sequence catalog.json names for each selection (events[].selections[]: selectionId, generationSequence).
   * → { <selectionId>: [sequence] }; text that isn't a catalog → null (the sweep then moves no generation). */
  function engineSweepCatalog(text) {
    var c; try { c = JSON.parse(text); } catch (e) { return null; }
    if (!c || typeof c !== 'object' || !Array.isArray(c.events)) return null;
    var out = {};
    c.events.forEach(function (e) {
      ((e && (e.selections || e.lineups)) || []).forEach(function (s) {
        var id = str(s && (s.selectionId || s.lineupId)), n = +(s && s.generationSequence);
        if (!id || !(n > 0)) return;
        out[id] = out[id] || []; if (out[id].indexOf(n) < 0) out[id].push(n);
      });
    });
    return out;
  }
  /** The asset file names a manifest names (its assets' deliveryPath, without assets/). Unreadable text → null. */
  function engineSweepRefs(text) {
    var m; try { m = JSON.parse(text); } catch (e) { return null; }
    var L = m && typeof m === 'object' ? m.assets || m.packages : null; if (!Array.isArray(L)) return null;  // a selection's pictures, or a graphics lineup's packages
    return L.map(function (a) { return str(a && a.deliveryPath).replace(/^(assets|graphics\/packages)\//, ''); }).filter(Boolean);
  }
  /** Q-072, part two (on since Q-091: the Engine agreed, its row Q-088): which From Engine › <installationId> folders may move. o: { leaves:
   * [{ name, created (ms), last (ms of its newest file, 0 for none) }], pointed: [installation ids a playback system row points to], now,
   * days }. A folder moves only when no row points to it, and it was made and last written to at least 14 days ago; a name outside the
   * installation id grammar never moves. → [names]. */
  function engineSweepFrom(o) {
    o = o || {};
    var now = +o.now, gap = (+o.days || ENGINE_SWEEP.fromDays) * 86400000, pointed = (o.pointed || []).map(str);
    return (o.leaves || []).filter(function (l) {
      var n = str(l.name), last = l.last === undefined || l.last === null ? 0 : +l.last;  // NaN (couldn't tell): it stays
      return ENGINE_LEAF_RE.test(n) && pointed.indexOf(n) < 0 && isFinite(+l.created) && +l.created > 0 && +l.created + gap <= now && isFinite(last) && last + gap <= now;
    }).map(function (l) { return str(l.name); });
  }
  /*END SERVER-ONLY*/
