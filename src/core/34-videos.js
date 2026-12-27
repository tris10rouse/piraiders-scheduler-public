/* PiRaiders Core, part 34: videos for the Broadcast Engine (docs/engine/VIDEOS_1.md, frozen). One piece of the Core module: tools/build.js glues src/core/NN-*.js in name order into dist/core.js and Core.gs (see src/core/README.md). */
  /* How a video plays on an NDI Playback Engine, kept in its rows' Data under VIDEO_KEY ({ end: 'hold' or 'loop', sound: false }). Nothing kept:
   * the output goes to black at the end, and the sound is on. */
  var VIDEO_KEY = 'piraiders.video', VIDEO_CONTRACT = 'piraiders-videos/1', VIDEO_ENDS = [['black', 'Go to black'], ['hold', 'Stay on the last frame'], ['loop', 'Start again']];
  /** → { end: 'black', 'hold' or 'loop', sound: true or false } for one video's rows. */
  function videoPlayOf(files) {
    var out = { end: 'black', sound: true };
    (files || []).some(function (f) {
      var v = boardDataObj(f.row && f.row.Data)[VIDEO_KEY]; if (!v || typeof v !== 'object') return false;
      if (v.end === 'hold' || v.end === 'loop') out.end = v.end; if (v.sound === false) out.sound = false; return true;
    });
    return out;
  }
  /** A row's Data with one of the two choices changed (every other key kept). What is as usual is not kept. */
  function videoPlayData(data, set) {
    var o = boardDataObj(data), v = Object.assign(videoPlayOf([{ row: { Data: data } }]), set), keep = {};
    if (v.end === 'hold' || v.end === 'loop') keep.end = v.end; if (v.sound === false) keep.sound = false;
    if (Object.keys(keep).length) o[VIDEO_KEY] = keep; else delete o[VIDEO_KEY];
    return Object.keys(o).length ? JSON.stringify(o) : '';
  }
  /** Does the playback PC of this system say it plays videos? machines: apiMachines' (videos: its signed file says so). One is enough: a second
   * one that doesn't never opens the list. */
  function videoAble(system, machines) { return (machines || []).some(function (m) { return !!m && str(m.board) === str(system) && !!m.videos; }); }
  var VIDEO_WORDS = { copying: 'still being copied for the playback PC', type: 'not an MP4 or MOV: save it as an MP4', too_large: 'over 4 GB', total_bytes: 'left out: the videos for these games are over 50 GB together',
    no_drive_id: 'a row with no file', trashed: 'in Drive’s trash', no_access: 'a file the app can’t open', not_found: 'a file Drive can’t find' };
  /*SERVER-ONLY: the list the Engine reads (gas/Videos.gs). Pure, as 34-engine.js is: no Drive and no clock. */
  var VIDEO_LIMITS = { bytes: 4294967296, total: 53687091200, videosPerEvent: 100, files: 1000, doc: 5242880 };
  /** "vid_" + the hash part of the id the same button would have as a selection (R-176 2.4). */
  function videoId(tuple) { return 'vid_' + engineSelectionId(tuple).slice(4); }
  /** What Drive calls a file → 'mp4', 'mov' or ''. */
  function videoType(mime) { var m = str(mime).toLowerCase(); return m === 'video/mp4' || m === 'video/x-m4v' ? 'mp4' : m === 'video/quicktime' ? 'mov' : ''; }
  function videoPath(f) { return 'videos/files/' + f.sha256 + '.' + f.type; }
  /** The videos of the systems that can play them, in the event catalog's order. sels: engineSelections'. able: { <systemKey>: 1 }.
   * → [{ event (the catalog's block), videos }]. */
  function videoEvents(sels, able) {
    return (sels.events || []).map(function (e) { return { event: e.event, videos: (e.videos || []).filter(function (v) { return !!able[v.systemKey]; }).slice(0, VIDEO_LIMITS.videosPerEvent) }; }).filter(function (e) { return e.videos.length; });
  }
  /** videos/catalog.json (section 3). o: { feedId, epoch, generatedAt, schoolYear, systems, events (videoEvents'), files: { <Drive ID>: { sha256, byteLength, type }
   * once it is copied, or { problem: { code, detail } } } }. Over a bound it throws, and the list before stays. */
  function videoCatalog(o) {
    var files = [], keyOf = {}, bytes = 0;
    var events = o.events.map(function (e) {
      return { eventKey: e.event.eventKey, displayName: e.event.displayName, eventDate: e.event.eventDate, eligibility: e.event.eligibility, timing: e.event.timing, videos: e.videos.map(function (v, i) {
        var f = v.driveId ? o.files[v.driveId] || { problem: { code: 'WAITING', detail: 'copying' } } : { problem: { code: 'MISSING_FILE', detail: 'no_drive_id' } }, p = f.problem || null, key = null;
        if (!p) {
          key = keyOf[f.sha256 + f.type] || null;
          if (!key && (bytes + f.byteLength > VIDEO_LIMITS.total || files.length >= VIDEO_LIMITS.files)) p = { code: 'LIMIT_EXCEEDED', detail: 'total_bytes' };
          else if (!key) { key = keyOf[f.sha256 + f.type] = 'f' + (files.length + 1); bytes += f.byteLength; files.push({ fileKey: key, type: f.type, byteLength: f.byteLength, sha256: f.sha256, deliveryPath: videoPath(f) }); }
        }
        return { position: i + 1, videoId: v.videoId, systemKey: v.systemKey, displayLabel: v.label, output: v.output, atEnd: v.end, sound: v.sound, fileKey: key, problem: p ? { code: p.code, detail: p.detail } : null };
      }) };
    });
    var d = { contractVersion: 'piraiders-videos-catalog/1', feedId: o.feedId, epoch: o.epoch, videosSequence: 1, generatedAt: o.generatedAt, schoolYear: o.schoolYear,
      systems: o.systems.map(function (s) { return { systemKey: s.systemKey, displayName: str(s.displayName).slice(0, 200), installationIds: s.installationIds.slice() }; }), events: events, files: files };
    if (engineUtf8(engineJson(d)).length > VIDEO_LIMITS.doc) throw new Error('the list of videos is over ' + VIDEO_LIMITS.doc + ' bytes: the previous list stays');
    return d;
  }
  /** Is this the list already on Drive, apart from its number and time? */
  function videoCatalogSame(prev, doc) {
    var bare = function (d) { var c = Object.assign({}, d); delete c.videosSequence; delete c.generatedAt; return engineJcs(c); };
    try { return !!prev && bare(prev) === bare(doc); } catch (e) { return false; }
  }
  /** The coming videos that can't play yet, for Settings › General › Playback Systems: [{ event, eventName, date, label, board, words: [words] }]. */
  function videoProblems(doc, today) {
    var names = {}, out = []; ((doc && doc.systems) || []).forEach(function (s) { names[s.systemKey] = s.displayName; });
    ((doc && doc.events) || []).forEach(function (e) {
      if (str(e.eventDate) < str(today)) return;
      e.videos.forEach(function (v) { if (v.problem) out.push({ event: e.eventKey, eventName: e.displayName, date: e.eventDate, label: v.displayLabel, board: names[v.systemKey] || '', words: [VIDEO_WORDS[v.problem.detail] || 'a problem the app doesn’t know'] }); });
    });
    return out;
  }
  /** The names of the files a published list names, for the clean-up; null when it can't be read (then none is moved). */
  function videoFileNames(text) {
    var d; try { d = JSON.parse(text); } catch (e) { return null; }
    if (!d || !Array.isArray(d.files)) return null;
    var out = {}; d.files.forEach(function (f) { out[str(f && f.deliveryPath).slice('videos/files/'.length)] = 1; }); return out;
  }
  /*END SERVER-ONLY*/
