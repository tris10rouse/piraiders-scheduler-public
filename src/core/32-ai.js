/* PiRaiders Core, part 32: the app calls Claude (R-55); the window and sound while it works (R-91, 2.66.0). One piece of the Core module: tools/build.js glues src/core/NN-*.js in name order into dist/core.js and Core.gs (see src/core/README.md). */
  /* 2.81.0: the Production timeline kind (1971, 1972); the check-in summary How often and new or changed answers only (R-111). */
  /* ---- 2.60.0 (R-55, decisions 1680–1723): the app calls Claude itself for the rundown.
   * The key lives in Script Properties only (gas/Ai.gs); these rules are pure so the page, the server and the tests share them.
   * The rules sent to Claude are the PiRaiders run of show skill's (skills/piraiders-run-of-show/SKILL.md), asked for as rows (a JSON schema)
   * instead of a CSV; aiRundownCsv turns the rows into the same rundown file the skill writes, so Rundown file…'s check screen reads it. */
  var AI_SET_KEY = 'AI Settings';  // JSON { on, models: { feature: model }, effort: { feature: effort } } (part prefs)
  var AI_LOG_TABLE = 'AI Log';
  var AI_MODELS = [  // [id, label, price per 1M tokens: input, output, cache read] (Anthropic's pricing page, Nov 2026)
    ['claude-sonnet-5-5', 'Sonnet 5.5', 2, 10, 0.10],
    ['claude-haiku-5-5', 'Haiku 5.5', 0.10, 0.50, 0.01]
  ];
  var AI_EFFORTS = [['high', 'High (reads most carefully)'], ['medium', 'Medium (faster, a little less careful)'], ['low', 'Low (fastest)']];
  var AI_FEATURES = [  // [id, label, what it does, default model, default effort] (1709: each feature names its model)
    ['rundown', 'Rundown from the event’s files', 'Reads the files on an event (the script, a packet or a timeline) and writes its rundown (Files › Make rundown with AI…).', 'claude-sonnet-5-5', 'high'],
    // 2.79.0 (R-103, R-102, decisions 2037–2050, 2048): the "Claude reads it" features
    ['schedule', 'Schedules from a PDF or picture', 'Copies the games on a schedule PDF, photo or screenshot into Import events… (Import games… in Independent). The app’s own rules decide what comes in.', 'claude-sonnet-5-5', 'medium'],
    ['adcopy', 'Ad copy from an email', 'Takes the PA read out of a sponsor’s email for Ad copy…, word for word; makes a :15 cut when you ask.', 'claude-sonnet-5-5', 'medium'],
    // 2.80.0 (R-104, R-105, R-107; decisions 2044–2048)
    ['gear', 'Inventory from photos', 'Lists the gear it can see in your photos (name, make and model, serial number) for Inventory › Items › Add from photos….', 'claude-sonnet-5-5', 'medium'],
    ['receipt', 'Receipts', 'Reads a receipt or invoice (what, how many, the price, the date) for Inventory › Items › Add a receipt….', 'claude-sonnet-5-5', 'medium'],
    ['checkin', 'Check-in summary', 'Sums up the new or changed “Anything else?” answers on the check-in since the last summary, without names, as often as you pick below (Crews › Skills › Check-in). Off until you switch it on below.', 'claude-haiku-5-5', 'low'],  // 2.81.0 (R-111, your Change on 2065–2067)
    ['assist', 'Run of show assistant', 'Ask Claude in Edit rows: tell it in plain words what to change; each change is a card you Apply or Skip, and Save is still yours. About 2 to 4 cents a message (R-147).', 'claude-sonnet-5-5', 'low'],
    // R-166 part 3 (2945, 2948): training
    ['trainDeck', 'Training decks', 'Draft with Claude in Extras › Training: writes a session’s slides from its agenda (never who leads), its materials and its notes (never a note on a student). Opens in Edit slides; nothing is saved until you press Save. About 10¢.', 'claude-sonnet-5-5', 'medium'],
    ['trainYear', 'Next year’s training', 'Draft next year’s training (after the roll-over): reads next year’s copy of the plan and this year’s training notes and proposes what to add, cut, move or give more or less time, each with its reason. Every change is a card you Apply or Skip. About $1.', 'claude-sonnet-5-5', 'high'],
    ['schoolNames', 'School names', 'Clean up names with Claude… (Library › Schools): reads your schools’ names, other spellings, mascots, codes and the sports that play them (never a student or a game) and suggests fixes you tick. About 2¢ (R-158).', 'claude-sonnet-5-5', 'low'],
    ['logo', 'Logo finder', 'Finds a school’s logo online where the app’s own rules can’t (Library › Schools › Find logos online…): the Texas HS Logo Project first, then the school’s own sites; it then looks at the picture. Only the school’s name and mascot go to Claude. At most about 30¢ a school (R-172).', 'claude-sonnet-5-5', 'low'],  // R-172 (3130)
    ['copyDates', 'Roll-over dates', 'Ask Claude about the copies left in Find dates for last year’s copies (after the roll-over): reads each copy’s name and the events around it last year and this year (names, types, dates and notes; never a crew or a student) and suggests a date you tick. About 1¢ a copy (R-109).', 'claude-sonnet-5-5', 'low'],  // R-109 part 2 (3050, 3059)
    ['boardLook', 'Display pictures', 'Check with Claude… on recurring media or a sponsor’s ad (never an event’s own pictures, never a video): Claude looks at the picture at the display’s size and lists small print, low contrast, anything cut off and misspellings. It never changes the picture. About 1¢ a picture (R-94).', 'claude-haiku-5-5', 'low'],  // R-94 part 3 (3497, 3498)
    ['send', 'Import with Claude', 'Send to PiRaiders (⇪ Send, or a file dropped on the app): when the app’s own rules can’t tell what a file is, Claude looks (a PDF’s first page, a photo, a Doc’s first 2,000 characters or a sheet’s first rows; names, emails, phones and links out first) and picks where it goes from the app’s own list. Never a roster or a file with phones or IDs. About 1¢ a file (R-114).', 'claude-haiku-5-5', 'low'],  // R-114 part 1 (3239, 3240, 3249)
    ['season', 'Season in review words', 'Polish the words with Claude in Extras › Season in review › Edit the words…: reads the show’s lines (numbers and the app’s words; students’ names taken out first) and suggests livelier ones you Use one by one. Under 1¢ (R-22).', 'claude-sonnet-5-5', 'low']
  ];
  /** The AI settings with their defaults. A key is never here: it lives in Script Properties. */
  function aiOptions(S) {
    var raw = {}; try { raw = JSON.parse(str((S || {})[AI_SET_KEY]) || '{}') || {}; } catch (e) { raw = {}; }
    var out = { on: raw.on !== false, checkin: raw.checkin === true, checkinEvery: CHECKIN_EVERY.some(function (x) { return x[0] === raw.checkinEvery; }) ? raw.checkinEvery : 'year', models: {}, effort: {}, assistCap: assistCapOk(raw.assistCap) || ASSIST_CAP, logoBudget: assistCapOk(raw.logoBudget) || LOGO_FIND_BUDGET, boardLook: raw.boardLook !== false };  // R-94 part 3 (3497): Check with Claude on board pictures, its own switch (on: it only runs when you press it)  // R-172 part 3 (3300): the logo finder's budget for the school year (an old monthly logoCap is ignored)  // R-147 (2902): the assistant's monthly cap in dollars. 2.80.0 (2047): the check-in summary is off until you switch it on. 2.81.0 (R-111): how often, once a year unless you pick
    AI_FEATURES.forEach(function (f) {
      var m = raw.models && raw.models[f[0]], e = raw.effort && raw.effort[f[0]];
      out.models[f[0]] = AI_MODELS.some(function (x) { return x[0] === m; }) ? m : f[3];
      out.effort[f[0]] = AI_EFFORTS.some(function (x) { return x[0] === e; }) ? e : f[4];
    });
    return out;
  }
  /** Settings › AI Settings for a change ({ on } or { model: [feature, id] } or { effort: [feature, id] }). */
  function aiSettingsValue(S, change) {
    var o = aiOptions(S), out = { on: o.on, checkin: o.checkin, checkinEvery: o.checkinEvery, models: o.models, effort: o.effort, assistCap: o.assistCap, logoBudget: o.logoBudget, boardLook: o.boardLook };
    if (change && change.boardLook !== undefined) out.boardLook = !!change.boardLook;  // R-94 part 3 (3497)
    if (change && change.logoBudget !== undefined && assistCapOk(change.logoBudget)) out.logoBudget = assistCapOk(change.logoBudget);  // R-172 part 3 (3300)
    if (change && change.assistCap !== undefined && assistCapOk(change.assistCap)) out.assistCap = assistCapOk(change.assistCap);  // R-147 (2902)
    if (change && change.on !== undefined) out.on = !!change.on;
    if (change && change.checkin !== undefined) out.checkin = !!change.checkin;
    if (change && change.checkinEvery && CHECKIN_EVERY.some(function (x) { return x[0] === change.checkinEvery; })) out.checkinEvery = change.checkinEvery;
    if (change && change.model) out.models[change.model[0]] = change.model[1];
    if (change && change.effort) out.effort[change.effort[0]] = change.effort[1];
    return JSON.stringify(out);
  }
  /** R-147 (2902): a cap in dollars, to the cent, more than 0 and at most 1000; else 0. */
  function assistCapOk(v) { v = Math.round(+v * 100) / 100; return v > 0 && v <= 1000 ? v : 0; }
  function aiModelLabel(id) { var m = AI_MODELS.filter(function (x) { return x[0] === id; })[0]; return m ? m[1] : str(id); }
  /** What a call cost in dollars, from the usage Claude reports (cache writes at 1.25 times the input price). */
  function aiCost(u, model) {
    u = u || {}; var m = AI_MODELS.filter(function (x) { return x[0] === model; })[0]; if (!m) return 0;
    var t = (+u.input_tokens || 0) * m[2] + (+u.cache_creation_input_tokens || 0) * m[2] * 1.25 + (+u.cache_read_input_tokens || 0) * m[4] + (+u.output_tokens || 0) * m[3];
    t += (+(u.server_tool_use || {}).web_search_requests || 0) * 10000;  // R-172: web search, $10 per 1,000 searches
    return Math.round(t) / 1e6;
  }
  /** One AI Log row (no content, ever: decision 1688). */
  function aiLogRow(o) {
    var u = o.usage || {};
    return { 'Call ID': str(o.id), When: str(o.now).slice(0, 19), Feature: str(o.feature), Model: str(o.model), 'Event Key': str(o.event), Seconds: Math.round((+o.seconds || 0) * 10) / 10,
      'Input Tokens': +u.input_tokens || 0, 'Output Tokens': +u.output_tokens || 0, 'Cache Read Tokens': +u.cache_read_input_tokens || 0, 'Cache Write Tokens': +u.cache_creation_input_tokens || 0,
      Cost: aiCost(u, o.model), Result: str(o.result) || 'ok', Note: fileText(o.note).slice(0, 300) };
  }
  /** This month's calls from AI Log rows: { month, calls, cost, input, output, cached, failed }. */
  function aiMonth(rows, now) {
    var mo = str(now).slice(0, 7), out = { month: mo, calls: 0, cost: 0, input: 0, output: 0, cached: 0, failed: 0 };
    (rows || []).forEach(function (r) {
      if (str(r.When).slice(0, 7) !== mo) return;
      out.calls++; out.cost += +r.Cost || 0; out.input += +r['Input Tokens'] || 0; out.output += +r['Output Tokens'] || 0; out.cached += +r['Cache Read Tokens'] || 0;
      if (str(r.Result) !== 'ok') out.failed++;
    });
    out.cost = Math.round(out.cost * 10000) / 10000;
    return out;
  }
  /** R-173 part 3 (3274): Claude in a school year (Aug 1 to Jul 31; o.until cuts it at a date), from AI Log rows: by month and by
   * feature (biggest cost first). have: the year has any call at all (false: Starts this year). Numbers and feature names only. */
  function aiYear(rows, year, o) {
    o = o || {}; var y = +str(year).slice(0, 4), until = isDate(o.until) ? o.until : '', from = y ? y + '-08-01' : '', to = y ? (y + 1) + '-07-31' : '';
    var out = { year: str(year), calls: 0, cost: 0, have: false, byMonth: YEAR_MM.map(function (mm) { return { mm: mm, label: MON[+mm - 1], calls: 0, cost: 0 }; }), byFeature: [] }, feat = {};
    var mi = {}; out.byMonth.forEach(function (x) { mi[x.mm] = x; });
    (rows || []).forEach(function (r) {
      var d = str(r.When).slice(0, 10); if (!from || !isDate(d) || d < from || d > to) return;
      out.have = true; if (until && d > until) return;
      var c = +r.Cost || 0, f = str(r.Feature) || 'other';
      out.calls++; out.cost += c; mi[d.slice(5, 7)].calls++; mi[d.slice(5, 7)].cost += c;
      var x = feat[f] || (feat[f] = { feature: f, label: (AI_FEATURES.filter(function (a) { return a[0] === f; })[0] || [0, f === 'test' ? 'Testing the key' : f])[1], calls: 0, cost: 0 }); x.calls++; x.cost += c;
    });
    var r4 = function (v) { return Math.round(v * 10000) / 10000; };
    out.cost = r4(out.cost); out.byMonth.forEach(function (x) { x.cost = r4(x.cost); });
    out.byFeature = Object.keys(feat).map(function (k) { feat[k].cost = r4(feat[k].cost); return feat[k]; }).sort(function (a, b) { return b.cost - a.cost || b.calls - a.calls || a.label.localeCompare(b.label); });
    return out;
  }
  function aiMoney(v) { v = +v || 0; return v === 0 ? '$0' : v < 0.01 ? 'under 1¢' : '$' + v.toFixed(2); }

  var ROS_AI_RULES = [
    'You are the PiRaiders run of show skill inside the PiRaiders Scheduler app. Turn one football game\'s AV sheet and announcer script into the rows of one rundown file. The app adds the crew, the key times (Call, On air, Kickoff, Wrap) and the media files, and draws the run of show in its fixed look. You only write the rows.',
    '',
    'PRIVACY (always): no names of people anywhere: not students, drum majors, cadets, coaches, advisors or announcers. Write "PA read", "Student speaker", "ROTC colors", "Future Raider players". Business names stay (sponsors and ads) because the crew needs them.',
    '',
    'THE INPUT: the AV sheet (both schools use the same layout: Clock time = the countdown, Time = time of day, Event, Display, Audio, Segment = length, Notes; yellow rows are what the PiRaiders crew plays from the TriCaster; in a sheet given as text, a row marked [YELLOW] is yellow; an all-caps row like PREGAME, 1ST QUARTER or HALFTIME is a section heading) and the script (Wylie High\'s is one page of times and segment names; Wylie East\'s is several pages of announcer reads that say when to play each video and how long it is). Either may be a photo, a PDF or text.',
    '',
    'THE ROWS, one per segment in running order, each with:',
    '- section: Info for the one source row (below); otherwise Pregame, 1st Quarter, 2nd Quarter, Halftime, 3rd Quarter, 4th Quarter or Postgame.',
    '- clock: the countdown clock as the sheet writes it (60:00, 4:45, 0:00). For a quarter\'s ad, End (the sheet\'s 0:00 under a quarter means the end of the quarter). Blank for halftime rows timed by what happens.',
    '- time: the time of day (6:52 PM) from the sheet; work it out from the kickoff and the clock when only one is given. Blank when there is no time.',
    '- segment: the segment\'s short name ("Cheerleader video", "Coin toss", "National anthem", or the ad\'s name: "Lazy Dog").',
    '- display: Logo, Live, Video or Graphic (the sheet\'s "WEHS Logo" is Logo). Blank only on the Info row.',
    '- audio: as the sheet says: Music, PA, PA read, Live, Video, PA / Live.',
    '- length: the segment length for what we play (1:03, :30). Blank otherwise.',
    '- media: for a row we play (Video or Graphic): the name of the file to load, short and the same every time it plays ("Lazy Dog", "Pride of the East video"). Blank otherwise.',
    '- notes: the cue, in a few words: camera cues ("Cam 5, on field"), what happens before or after ("Right after the Sachse band"). Never the announcer\'s words, never a person\'s name.',
    '- check: one sentence when the sheet and the script disagree, or something is unclear, saying what each says and what you wrote. Blank otherwise. Compare every time the script gives with the sheet\'s time for the same segment.',
    'The first row is the Info row: section Info, and in segment where it came from, like "East AV sheet (updated 10/28) and pre-game script". Its other cells are blank.',
    '',
    'RULES:',
    '- The AV sheet wins when it and the script disagree (it is the newer, AV-specific document). Write the sheet\'s version and add a check. One exception: when the sheet gives a video length and the script says to play the video, but the sheet says Live or PA, write it as Video (display and audio) and add a check.',
    '- Keep every sheet row, in the sheet\'s order. Add a row from the script only when it is something we play or a cue the crew needs; say so in check.',
    '- Empty quarters: leave them out.',
    '- Same ad twice: two rows, the same media name.',
    '- No announcer copy. Ad copy never goes in the rows.',
    '- Times: 12-hour with AM/PM (6:55 PM); a time with seconds becomes the minute.',
    '- No cell starts with =, +, - or @.',
    '- Don\'t ask questions. When something is unclear, write your best reading and say so in check.',
    '- summary: a short line: how many segments, how many things to play (with their names), and how many checks.',
    '',
    'EXAMPLE rows (Wylie East vs Sachse), as section | clock | time | segment | display | audio | length | media | notes | check:',
    'Info | | | East AV sheet (updated 10/28) and pre-game script | | | | | |',
    'Pregame | 60:00 | 6:00 PM | Clock starts | Logo | Music | | | WEHS logo up |',
    'Pregame | 25:00 | 6:35 PM | Welcome announcement | Logo | PA | | | PA read; thanks tonight\'s sponsor (Turk Backyard) |',
    'Pregame | 8:00 | 6:52 PM | Cheerleader video | Video | Video | 1:03 | Cheerleader video | Then PA welcomes the cheerleaders | East\'s sheet says Live / PA, the script says play the hype video (1:03). Drafted as Video.',
    'Pregame | 4:45 | 6:55 PM | WEHS takes the field | Live | Live | | | Flags run, team runs out on the fight song | The sheet says 6:55:15, the script runs the team out at 6:57. Drafted as the sheet.',
    'Pregame | 0:00 | 7:00 PM | Kickoff | Live | Live | | | |',
    '1st Quarter | End | | Lazy Dog | Graphic | PA read | :30 | Lazy Dog | At the end of the quarter |',
    'Halftime | | | Pride of the East video | Video | Video | 1:00 | Pride of the East video | Right after the Sachse band |'
  ].join('\n');
  /** 2.73.0 (R-92, 1955): Adjust with Claude… on a football game: the game's run of show (its own, or its school's usual one) and the script. Claude keeps
   * every row and writes each change the script makes as a check. The row definitions and the example are the rundown rules' own. */
  var ROS_AI_ADJUST_RULES = [
    'You are the PiRaiders run of show skill inside the PiRaiders Scheduler app. The app sends one football game\'s current run of show (its rows, in order) and the game\'s announcer script. Return the run of show adjusted to the script: the same rows, changed or added only where the script says so. The app adds the crew, the key times and the media files, and draws the page in its fixed look. You only write the rows.',
    '',
    'PRIVACY (always): no names of people anywhere: not students, drum majors, cadets, coaches, advisors or announcers. Write "PA read", "Student speaker", "ROTC colors", "Future Raider players", "Senior recognition". Business names stay (sponsors and ads) because the crew needs them.',
    '',
    'THE INPUT: THE CURRENT RUN OF SHOW, one row per line as section | clock | time | segment | display | audio | length | media | notes | check, and the script (Wylie High\'s is one page of times and segment names; Wylie East\'s is several pages of announcer reads that say when to play each video and how long it is). There is no AV sheet: the run of show stands in for it.',
    '',
    ROS_AI_RULES.slice(ROS_AI_RULES.indexOf('THE ROWS'), ROS_AI_RULES.indexOf('The first row is the Info row')).trim(),
    'The first row is the Info row: section Info, and in segment the current Info followed by "adjusted to the script" (for example "High\'s run of show template adjusted to the script"). Its other cells are blank.',
    '',
    'RULES:',
    '- Return every row of the current run of show, in its order. Keep a row exactly as it is (its check blank) unless the script changes it.',
    '- Change a row only where the script gives a different time, order, or segment; add a row only for a segment the script adds that the crew needs (something we play, a live moment for the cameras, a PA moment such as a recognition). Put an added row where the script puts it in the night.',
    '- Every row you change or add gets a check, one sentence saying what the script says and what you did, like "Script adds Senior recognition at 20:00: added." or "Script moves the coin toss to 6:56 PM: moved."',
    '- Never drop a row because the script doesn\'t mention it: scripts leave out most of what the crew plays. If the script says a segment isn\'t happening tonight, keep the row and say so in check.',
    '- Keep every media name exactly as given, so the app can match its file.',
    '- Empty quarters: leave them out.',
    '- No announcer copy. Ad copy never goes in the rows.',
    '- Times: 12-hour with AM/PM (6:55 PM); a time with seconds becomes the minute.',
    '- No cell starts with =, +, - or @.',
    '- Don\'t ask questions. When something is unclear, write your best reading and say so in check.',
    '- summary: a short line: how many rows you changed or added, and how many checks.',
    '',
    ROS_AI_RULES.slice(ROS_AI_RULES.indexOf('EXAMPLE rows'))
  ].join('\n');
  /* 2.74.0 (R-92 part 2, 1957): the events that aren't football go to Claude with rules for their kind. A band contest (WMI): only the performance
   * schedule; an event script (MTP, Meet the Raider): the script's own parts and each music cue. Their sections are the event's own, so their schema
   * takes any section; a music cue's display is Audio. The row definitions and the privacy rule are the rundown rules' own. */
  var ROS_AI_KINDS = [['football', 'Football game: the AV sheet and the script'], ['contest', 'Band contest: the packet (WMI)'], ['timeline', 'Production timeline (Band Night): a sheet, Doc or PDF'], ['script', 'Event script (MTP, Meet the Raider, a ceremony)']];  // 2.81.0 (your Change on 1971): timeline
  var ROS_AI_ROWS = ROS_AI_RULES.slice(ROS_AI_RULES.indexOf('THE ROWS'), ROS_AI_RULES.indexOf('The first row is the Info row')).trim()
    .replace(/- section: [^\n]*/, '- section: Info for the one source row (below); otherwise the event\'s own part of the night, as the document names it, short (Arrival, Prelims, Awards, Opening, Introductions), in the order they happen.')
    .replace(/- clock: [^\n]*/, '- clock: blank (these events have no countdown clock), unless the document gives one.')
    .replace(/- display: [^\n]*/, '- display: Logo, Live, Video, Graphic or Audio (a music cue or sound file we play). Blank only on the Info row.');
  var ROS_AI_EVENT_RULES = {
    contest: [
      'You are the PiRaiders run of show skill inside the PiRaiders Scheduler app. Turn one band contest\'s packet (the Wylie Marching Invitational, WMI) into the rows of one rundown file. The app adds the crew, the key times and the media files, and draws the run of show in its fixed look. You only write the rows.',
      '',
      'PRIVACY (always): no names of people anywhere: not students, drum majors, directors, judges, announcers or volunteers. School and band names stay (they are organizations, and the crew needs them), and so do sponsors\' names.',
      '',
      'THE INPUT: the contest packet (often a PDF of many pages) and, when the app sends it, a list of THE EVENT\'S MEDIA FILES by name. Only the performance schedule matters to the crew: each band\'s performance time in order, breaks, the exhibition performance, the awards ceremony and any finals. Leave out everything else: parking, directions, warm-up sites and times, judges\' panels, rules, fees, concessions, maps.',
      '',
      ROS_AI_ROWS,
      'The first row is the Info row: section Info, and in segment where it came from, like "WMI 2026 packet, performance schedule". Its other cells are blank.',
      '',
      'RULES:',
      '- One row per performance, in performance order: segment = the band (school name and band name as the packet writes them), time = its performance time, display Live, notes = its class or division if the packet gives one.',
      '- Breaks, the exhibition, the national anthem and the awards are rows of their own where the packet puts them.',
      '- Sections are the packet\'s own parts (Prelims, Finals, Awards), in order. One part only: section "Performances".',
      '- A media file from the list goes on a row only where the packet says it plays (an opening video, a sponsor read); use its name exactly in media. Leave the rest out: the app lists them in their number order.',
      '- No announcer copy. Times: 12-hour with AM/PM. No cell starts with =, +, - or @.',
      '- Don\'t ask questions. When something is unclear (two times for one band, a band missing from one list), write your best reading and say so in check.',
      '- summary: a short line: how many performances and how many checks.'
    ].join('\n'),
    // 2.81.0 (your Change on 1971, with 1972's rules): a production timeline goes to Claude, whatever its shape (a Sheet, an Excel file, a table in a Doc, a PDF).
    timeline: [
      'You are the PiRaiders run of show skill inside the PiRaiders Scheduler app. Turn one event\'s production timeline (Band Night, a concert, a show: the minute-by-minute plan the event\'s staff wrote) into the rows of one rundown file. The app adds the crew, the key times and the media files, and draws the run of show in its fixed look. You only write the rows.',
      '',
      'PRIVACY (always): no names of people anywhere: not students, soloists, directors, teachers or announcers. Write "Soloist", "Student speaker", "Director", "PA read". School, band and ensemble names stay, and so do sponsors\' names.',
      '',
      'THE INPUT: the timeline as a sheet (as text, tab by tab), a document or a PDF, and, when the app sends it, a list of THE EVENT\'S MEDIA FILES by name. It may have a cover page or tab, notes or a contact list before the timeline: find the timeline itself (a list of times or running times with what happens; columns like Clock, Time, Action, Segment, TRT, PA script, DJ/Audio, Video screen) and use only it.',
      '',
      ROS_AI_ROWS,
      'The first row is the Info row: section Info, and in segment where it came from, like "Band Night 2026 production timeline". Its other cells are blank.',
      '',
      'RULES:',
      '- One row per line of the timeline that the crew covers, in the timeline\'s order. A line that names a part of the night with no time (Pre-show, Act 1, Intermission) starts a section; no parts: one section, "Show".',
      '- Nothing is dropped silently: a line with a time you can\'t read keeps its row, with the time as written in notes and a check; a line with no time is still a row (time blank).',
      '- time: the clock time, 12-hour with AM/PM. length: the running time (TRT) as m:ss when given.',
      '- display from the video screen column: live or a camera is Live, the logo is Logo, a video or clip is Video (its name in media when a file in the list matches, else the name as written and a check), anything else shown is Graphic. A music cue or sound file we play is Audio.',
      '- audio: what the DJ or sound plays, short; a line with announcer words is "PA read" (with the DJ part first when there is one). Never copy the announcer\'s words: the timeline stays its own file on the event.',
      '- A crew call or call time line keeps its own time: it is never the event\'s start.',
      '- No cell starts with =, +, - or @. Don\'t ask questions: write your best reading and say so in check.',
      '- summary: a short line: how many rows, how many things to play, and how many checks.'
    ].join('\n'),
    script: [
      'You are the PiRaiders run of show skill inside the PiRaiders Scheduler app. Turn one event\'s script (Meet the Pirates, Meet the Raider, a ceremony or a show) into the rows of one rundown file. The app adds the crew, the key times and the media files, and draws the run of show in its fixed look. You only write the rows.',
      '',
      'PRIVACY (always): no names of people anywhere: not students, coaches, teachers, speakers or announcers. Write "Student speaker", "Senior players", "Head coach", "PA read". Business, school and team names stay.',
      '',
      'THE INPUT: the event\'s script (the announcer\'s words with cues: music, videos, walk-ons, introductions) and, when the app sends it, a list of THE EVENT\'S MEDIA FILES by name (videos, graphics and sound files).',
      '',
      ROS_AI_ROWS,
      'The first row is the Info row: section Info, and in segment where it came from, like "MTP 2026 script". Its other cells are blank.',
      '',
      'RULES:',
      '- Sections are the script\'s own parts, in order (Opening, Introductions, Team by team, Closing). No parts in the script: one section, "Program".',
      '- One row per moment the crew covers: an introduction or walk-on (display Live), a video or graphic we play, a music cue (display Audio), a PA moment (audio PA read). Not one row per sentence the announcer reads.',
      '- A music cue or a video that matches a file in the list: put that file\'s name exactly in media. One the list doesn\'t have: its name as the script gives it, and a check saying no file has that name yet.',
      '- Times only when the script gives them, 12-hour with AM/PM. Lengths when the script or the file name gives them.',
      '- No announcer copy: the run of show says "PA read"; the script stays its own file on the event. Never a person\'s name.',
      '- No cell starts with =, +, - or @. Don\'t ask questions: write your best reading and say so in check.',
      '- summary: a short line: how many rows, how many things to play, and how many checks.'
    ].join('\n')
  };
  /** The schema for an event's rows: any section, and Audio for a music cue. */
  function rosAiEventSchema() {  // made when asked: ROS_AI_SCHEMA is set further down this part
    var sc = JSON.parse(JSON.stringify(ROS_AI_SCHEMA));
    sc.properties.rows.items.properties.section = { type: 'string' };
    sc.properties.rows.items.properties.display = { type: 'string', enum: ['', 'Logo', 'Live', 'Video', 'Graphic', 'Audio'] };
    return sc;
  }
  /** Which rules an event takes (1957): a football game's AV sheet; a band contest's packet (WMI: Marching, Invitational, Contest); else an event script. */
  function rosAiKind(ev) {
    if (!ev) return 'script';
    if (/football/i.test(str(ev.type))) return 'football';
    var t = [ev.name, ev.description, ev.type].map(str).join(' ');
    if (/\bwmi\b|marching|invitational|band (contest|competition)|\bcontest\b/i.test(t)) return 'contest';
    if (/band night|production timeline|\btimeline\b|concert/i.test(t)) return 'timeline';  // 2.81.0 (your Change on 1971)
    return 'script';
  }
  /** The rules and schema for a kind (football: the AV sheet rules). */
  function rosAiRules(kind) { return ROS_AI_EVENT_RULES[kind] || ROS_AI_RULES; }
  function rosAiSchema(kind) { return ROS_AI_EVENT_RULES[kind] ? rosAiEventSchema() : ROS_AI_SCHEMA; }
  /** The game's run of show as Claude reads it (1955): one line per row, | between cells (a | in a cell becomes /). At most 120 rows. */
  function rosAiBaseText(rows, info) {
    var cell = function (v) { return fileText(v).replace(/\|/g, '/').replace(/[\r\n]+/g, ' ').trim(); };
    return ['Info | | | ' + cell(info) + ' | | | | | |'].concat((rows || []).slice(0, 120).map(function (r) {
      return [r.section, r.clock, r.time, r.seg, r.display, r.audio, r.len, r.media, r.notes, r.check].map(cell).join(' | ');
    })).join('\n');
  }
  var ROS_AI_SCHEMA = {
    type: 'object', additionalProperties: false, required: ['rows', 'summary'],
    properties: {
      rows: { type: 'array', items: {
        type: 'object', additionalProperties: false,
        required: ['section', 'clock', 'time', 'segment', 'display', 'audio', 'length', 'media', 'notes', 'check'],
        properties: {
          section: { type: 'string', enum: ['Info'].concat(ROS_SECTIONS) },
          clock: { type: 'string' }, time: { type: 'string' }, segment: { type: 'string' },
          display: { type: 'string', enum: ['', 'Logo', 'Live', 'Video', 'Graphic'] },
          audio: { type: 'string' }, length: { type: 'string' }, media: { type: 'string' }, notes: { type: 'string' }, check: { type: 'string' } } } },
      summary: { type: 'string' } } };

  var AI_SCRUB_SKIP = { the: 1, and: 1, for: 1, high: 1, east: 1, wylie: 1, band: 1, team: 1, video: 1, coach: 1 };
  /** Takes students' names out of the rows Claude wrote (a second guard behind the rules: decision 1687). names = [{ first, last }], keep = business names left as they are.
   * A full name becomes "Student"; a last name of 4+ letters on its own does too. Returns { rows, hits }.
   * 2.74.0 bug-check (1977): opts.sections also scrubs the section (a timeline's or an event script's parts of the night are free text). */
  function aiScrubNames(rows, names, keep, opts) {
    var scrubSection = !!(opts && opts.sections), strict = !!(opts && opts.strict);  // 2.80.0 bug-check: strict (students' own writing): first names and short or lowercase last names too
    var full = [], last = [], hits = 0;
    var esc = function (x) { return x.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); };
    // 2.60.0 bug-check: word edges that know accented letters (Álvarez), not \b
    var edge = function (body, flags) { return new RegExp('(?<![\\p{L}\\p{N}])' + body + '(?![\\p{L}\\p{N}])', flags + 'u'); };
    // 2.61.1 (bug-check, siblings): each letter matches itself with or without an accent, both ways (Jose finds José, José finds Jose)
    var ACC = { a: 'aàáâãäå', e: 'eèéêë', i: 'iìíîï', o: 'oòóôõöø', u: 'uùúûü', n: 'nñ', c: 'cç', y: 'yýÿ' };
    var rx = function (x) {
      x = x.normalize ? x.normalize('NFD').replace(/[\u0300-\u036f]/g, '') : x;  // verification: José typed as e + a separate accent mark
      return Array.from(x).map(function (ch) {
        var lo = ch.toLowerCase(), base = lo.normalize ? lo.normalize('NFD').replace(/[\u0300-\u036f]/g, '') : lo, up = ch !== lo;
        if (ch === "'" || ch === '’' || ch === '‘') return "['’‘]";
        if (ACC[base]) { var set = up ? ACC[base].toUpperCase() : ACC[base]; return '[' + set + ']'; }
        return esc(ch);
      }).join('');
    };
    (names || []).forEach(function (n) {
      var f = str(n.first), l = str(n.last);
      if (strict) {
        if (f && l) full.push({ len: (f + l).length, re: edge(rx(f) + '\\s+' + rx(l), 'gi') });
        [f, l].concat(str(n.nick) ? [str(n.nick)] : []).forEach(function (w) { if (w.length >= 2) last.push({ len: w.length, re: edge(rx(w), 'gi') }); });
        return;
      }
      if (!l || l.length < 3) return;
      if (f) full.push({ len: (f + l).length, re: edge(rx(f) + '\\s+' + rx(l), 'gi') });
      // a last name alone: as written or in capitals (SMITH in a script), never lowercase, so "the field" stays when a student is Field
      var lb = fold(l);
      if (l.length >= 4 && !AI_SCRUB_SKIP[lb]) [l, l.toUpperCase()].forEach(function (w, j) { if (!j || w !== l) last.push({ len: w.length, re: edge(rx(w), 'g') }); });
    });
    var byLen = function (a, b) { return b.len - a.len; };
    var pats = full.sort(byLen).concat(last.sort(byLen)).map(function (x) { return x.re; });  // full names first, longest first (Zoe Smith-Jones before Smith)
    // 2.60.0 bug-check: business names stay (keep = the sponsors and the event's media files): "Brooks Brothers" isn't a student Brooks
    var kept = (keep || []).map(str).filter(function (x) { return x.length >= 3; }).sort(function (a, b) { return b.length - a.length; });
    var out = (rows || []).map(function (r) {
      var o = {}; Object.keys(r).forEach(function (k) {
        var v = str(r[k]), held = [];
        if ((scrubSection || k !== 'section') && k !== 'display' && v) {
          if (v.normalize) v = v.normalize('NFC');  // verification: the text's accents as single letters, like the pattern
          kept.forEach(function (x) { var re = new RegExp(esc(x), 'gi'); v = v.replace(re, function (mm) { held.push(mm); return '\u0001' + (held.length - 1) + '\u0001'; }); });
          pats.forEach(function (p) { p.lastIndex = 0; if (p.test(v)) { hits++; p.lastIndex = 0; v = v.replace(p, 'Student'); } });
          v = v.replace(/\u0001(\d+)\u0001/g, function (mm, i) { return held[+i]; });
        }
        o[k] = v;
      });
      return o;
    });
    return { rows: out, hits: hits };
  }
  var AI_TIME_STOP = { play: 1, video: 1, here: 1, your: 1, please: 1, welcome: 1, tonight: 1, raiders: 1, raider: 1, with: 1, from: 1, this: 1, that: 1, then: 1, field: 1, game: 1, music: 1, live: 1, logo: 1, read: 1, rise: 1, come: 1, comes: 1, after: 1, before: 1, take: 1, takes: 1 };
  function aiWords(s) { var o = {}; norm(s).replace(/[^a-z0-9 ]/g, ' ').split(' ').forEach(function (w) { if (w.length >= 4 && !AI_TIME_STOP[w]) o[w.replace(/s$/, '')] = 1; }); return o; }
  /** The app's own check behind Claude's (2.60.0): a script given as text names a time for a segment, and the rundown's time for it differs
   * by 2–20 minutes with no check saying so → a check is added. Returns { rows, added }. Only Pregame rows with a time are compared,
   * to the script line sharing the most words with the segment's name (at least two, or its one word). */
  function aiScriptTimeChecks(rows, scriptText, ours) {
    ours = ours || 'the sheet';  // 2.73.0 (1955): "the run of show" when Claude adjusted the game's run of show
    var lines = [];
    str(scriptText).split(/\r?\n/).forEach(function (ln) {
      // 2.60.0 bug-check: every time on the line (a range "6:30-6:35" gives both ends); a length in brackets "(1:03)" is no time
      // B-06: only a bracketed length is skipped: "(6:30 PM)" has AM or PM, so it is a time (was: any time beside a bracket); and a range
      // "6:30-6:35 PM" is kept as a range, so a sheet time inside it adds no check (the start takes the end's AM or PM when it has none)
      var re = /(^|[^\d:])(\d{1,2}):(\d{2})(?::\d{2})?\s*(AM|PM|am|pm|a\.m\.|p\.m\.)?/g, m, ts = [], rest = ln, ranges = [], prev = null;
      while ((m = re.exec(ln))) {
        var after = ln.slice(m.index + m[0].length);
        if (!m[4] && (/\(\s*$/.test(ln.slice(0, m.index + m[1].length)) || /^\s*\)/.test(after))) { prev = null; continue; }
        var ap = m[4] ? ' ' + m[4].replace(/\./g, '') : '', t = parseTimeText(m[2] + ':' + m[3] + ap, true);
        if (t) {
          ts.push(t);
          if (prev && /^\s*(?:-|–|—|to)\s*$/i.test(ln.slice(prev.end, m.index) + m[1])) {
            var a = !prev.ap && ap ? parseTimeText(prev.raw + ap, true) || prev.t : prev.t;
            if (!prev.ap && ap && timeMin(a) > timeMin(t)) a = parseTimeText(prev.raw + (/p/i.test(ap) ? ' AM' : ' PM'), true) || a;  // bug-check: "11:55-12:05 PM" crosses noon
            if (timeMin(a) <= timeMin(t)) ranges.push([a, t]);
          }
          prev = { t: t, ap: ap, raw: m[2] + ':' + m[3], end: m.index + m[0].length };
        } else prev = null;
        rest = rest.replace(m[0], ' ');
      }
      if (ts.length) lines.push({ ts: ts, ranges: ranges, words: aiWords(rest), text: ln });
    });
    var added = 0;
    var out = (rows || []).map(function (r) {
      var o = {}; Object.keys(r).forEach(function (k) { o[k] = r[k]; });
      var rt = parseTimeText(o.time, true); if (!rt || o.section !== 'Pregame') return o;
      var w = aiWords(o.segment), best = null, score = 0;
      lines.forEach(function (L) { var s = 0; Object.keys(w).forEach(function (x) { if (L.words[x]) s++; }); if (s > score) { score = s; best = L; } });
      if (!best || score < Math.min(2, Object.keys(w).length)) return o;  // two shared words (one when the segment has one), so a loose match adds nothing
      if (best.ranges.some(function (g) { return timeMin(g[0]) <= timeMin(rt) && timeMin(rt) <= timeMin(g[1]); })) return o;  // B-06: inside the script's range
      var near = best.ts.slice().sort(function (x, y) { return Math.abs(timeMin(x) - timeMin(rt)) - Math.abs(timeMin(y) - timeMin(rt)); })[0];
      var diff = Math.abs(timeMin(near) - timeMin(rt));
      if (diff < 2 || diff > 20) return o;  // under 2 minutes is the sheet's seconds (6:55:15) against the script's minute
      best = { t: near };
      var said = fmtTime(best.t);
      if (str(o.check).indexOf(said.replace(/ (AM|PM)$/, '')) >= 0) return o;
      o.check = (str(o.check) ? str(o.check) + ' ' : '') + 'The script says ' + said + ' for ' + str(o.segment) + '; ' + ours + ' says ' + fmtTime(rt) + '. Drafted as ' + ours + '.';
      added++;
      return o;
    });
    return { rows: out, added: added };
  }
  /** Claude's rows → the rundown file's text (the same columns as the skill's CSV: RUNDOWN_HEADERS). */
  function aiRundownCsv(rows) {
    var cell = function (v) { v = str(v).replace(/^[\s=+\-@]+/, ''); return '"' + v.replace(/\r?\n/g, ' ').replace(/"/g, '""') + '"'; };  // 2.101.2 (B-02): a leading tab or space goes too (Excel showed it as a space)
    return [RUNDOWN_HEADERS.join(',')].concat((rows || []).map(function (r) {
      return [r.section, r.clock, r.time, r.segment, r.display, r.audio, r.length, r.media, r.notes, r.check].map(cell).join(',');
    })).join('\r\n') + '\r\n';
  }
  /** Which of an event's files go to Claude (the Make rundown with AI… list). Media, rundowns and the app's own PDFs never do.
   * how: 'text' (a Google Doc, Word or text file), 'sheet' (a Google Sheet), 'pdf', 'image', or '' with why it can't be read. */
  function aiFileKind(f) {
    var name = norm(f.name), mime = norm(f.mime);
    if (f.kind === 'Media' || f.kind === 'Rundown' || f.made) return { how: '', why: f.kind === 'Media' ? 'a media file' : f.kind === 'Rundown' ? 'a rundown' : 'made by the app' };
    if (!f.driveId) return { how: '', why: 'a web link (only Drive files can be read)' };
    var office = officeKind(mime, name);  // 2.77.0 (R-90, 2005): Excel and old Word files are read through a temporary Google copy
    if (office === 'sheet') return { how: 'auto', convert: 'sheet', note: 'an Excel file: read through a Google copy' };
    if (office === 'doc') return { how: 'auto', convert: 'doc', note: 'a Word file: read through a Google copy' };
    if (/\.(pptx?|mp4|mov)$/.test(name)) return { how: '', why: 'not a document Claude reads' };
    if (/\.pdf$/.test(name) || mime === 'application/pdf') return { how: 'pdf' };
    if (/\.(jpe?g|png|heic|heif|webp|gif)$/.test(name) || /^image\//.test(mime)) return { how: 'image' };
    return { how: 'auto' };  // the server decides from Drive (Doc, Sheet, Word, text)
  }
  /* ---- 2.66.0 (R-91, decisions 1853–): the window while Claude works, and a soft sound when it's done.
   * The page draws the window and plays the sound (view-ai.js, AIWAIT); these rules are pure so the tests read them. */
  /** Is the sound on, on this computer? stored = This computer's choice ('on' / 'off', unset = never chosen). Unset: on, except on a phone. */
  function aiSoundOn(stored, phone) {
    if (stored === 'on' || stored === true) return true;
    if (stored === 'off' || stored === false) return false;
    return !phone;
  }
  /** Seconds → the window's clock ("0:07", "1:42", "12:05"). */
  function aiClock(sec) { sec = Math.max(0, Math.floor(+sec || 0)); return Math.floor(sec / 60) + ':' + pad(sec % 60); }
  /** The line under the clock: what's usual at this effort, then plain words when it runs long. Apps Script stops any job at 6 minutes. */
  function aiWaitLine(sec, effort) {
    sec = +sec || 0;
    if (sec >= 240) return 'Taking much longer than usual. Google stops any job at 6 minutes; if that happens the app says so and nothing is added.';
    if (sec >= 120) return 'Taking a little longer than usual. A long script can take up to 3 minutes.';
    return effort === 'high' ? 'Usually about a minute at High effort.' : 'Usually under a minute.';
  }
  /** The sound: two soft sine notes, rising when the work is done, falling when it failed. at and len in seconds; volume 0–1 for the whole sound. */
  function aiChime(kind) {
    return kind === 'fail' ? { volume: 0.12, notes: [{ hz: 523.25, at: 0, len: 0.5 }, { hz: 392, at: 0.16, len: 0.8 }] }   // C5 → G4
      : { volume: 0.12, notes: [{ hz: 659.25, at: 0, len: 0.5 }, { hz: 987.77, at: 0.14, len: 0.9 }] };                    // E5 → B5
  }
  /* ---- 2.79.0 (R-103, R-102; decisions 2037–2050): "Claude reads it". Claude only reads and copies (2039); these rules turn its answer into what
   * the app already checks: a schedule into the Import events… rows (IMPORT_HEADERS, the schedule skill's columns) and a sponsor's email into Ad copy. */
  var AI_UNSURE = 'Claude wasn’t sure: ';
  var AI_SCHED_RULES = [
    'You are the schedule reader inside the PiRaiders Scheduler, the crew scheduler of a high school broadcast program. The app sends one sports schedule (a PDF, a photo or a screenshot) and you copy every game on it into rows. You copy; you never decide. The app keeps or leaves out each row by its own rules (it never films JV, freshman, away or neutral-site games), and the teacher checks every row before anything is added.',
    '',
    'PRIVACY (always): no names of people in any field: not coaches, players, students or trainers. A team or school name is fine.',
    '',
    'THE ROWS, one per game line on the schedule, in the order shown. Copy every line: home and away games, JV, freshman, scrimmages, tournaments, district games, cancelled games. Never drop a line because it looks unimportant.',
    'When one line lists several levels with their own times (JV 5:30, V 7:00), write one row per level.',
    'Each row has:',
    '- date: YYYY-MM-DD. The app gives the school year: August to December are in its first year, January to July in its second, unless the schedule prints a year.',
    '- time: the start time as written ("7:00 PM", "5:30"), or "" when the line has none or says TBA. Never a bus, dismissal, report or arrival time.',
    '- opponent: the other team or school as written, without "vs", "vs.", "@" or "at". For a tournament with no single opponent, the tournament\'s name.',
    '- home_away: "home", "away" or "neutral", read from the schedule\'s own marks (vs or @, an H/A column, bold or capitals, a legend); "" when the schedule doesn\'t say.',
    '- venue: the place as written (a gym, a stadium, a school), or "".',
    '- level: as written: "Varsity", "JV", "JV2", "Freshman", "9th", "Sub-varsity"; "" when the line and the page don\'t say.',
    '- note: what the line adds, as written: Senior Night, Homecoming, District, Scrimmage, a tournament\'s name, Cancelled, Postponed; "" when none. Never a score or a result.',
    '- unsure: "" when you read the whole line clearly. Otherwise a few words on what you couldn\'t read or had to guess ("date smudged", "time cut off", "opponent hard to read", "home or away not marked"). Never invent a value to fill a blank: leave it "" and say so here.',
    'Also return title: the schedule\'s own heading as written (the school, the sport, the season), or "".',
    '',
    'RULES:',
    '- Copy names exactly as printed; don\'t expand or fix abbreviations.',
    '- Ignore results, scores, records, bus and dismissal times, and the page\'s headers and footers.',
    '- A line that is only a heading (a month, "District games") is not a game.',
    '- No cell starts with =, +, - or @.',
    '- Don\'t ask questions.'
  ].join('\n');
  var AI_SCHED_SCHEMA = { type: 'object', additionalProperties: false, required: ['title', 'games'], properties: {
    title: { type: 'string' },
    games: { type: 'array', items: { type: 'object', additionalProperties: false, required: ['date', 'time', 'opponent', 'home_away', 'venue', 'level', 'note', 'unsure'], properties: {
      date: { type: 'string' }, time: { type: 'string' }, opponent: { type: 'string' }, home_away: { type: 'string' }, venue: { type: 'string' }, level: { type: 'string' }, note: { type: 'string' }, unsure: { type: 'string' } } } } } };
  /** The school year as Claude needs it: "2026-27 (August 2026 to July 2027)". */
  function aiYearText(year) {
    var y = /^(\d{4})/.exec(str(year)); if (!y) return str(year);
    return str(year) + ' (August ' + y[1] + ' to July ' + (+y[1] + 1) + ')';
  }
  /** 2041: the sport (one of your types) and the home school from a file's title, or '' when it doesn't say. A type matches when every one of
   * its sport words (girls/boys included) is in the title; two types that match equally = '' (the check screen asks). */
  function aiTitleGuess(M, title) {
    var t = str(title).replace(/\.[A-Za-z0-9]{2,4}$/, '').replace(/[_]+/g, ' '), tw = typeWords(t), out = { type: '', home: '' };
    var SEASON = /^(fall|spring|winter|summer|season|varsity|team|schedule|v)$/;
    var best = 0, tie = false;
    Object.keys(M.types || {}).forEach(function (ty) {
      var need = typeWords(ty).filter(function (w) { return !SEASON.test(w); }); if (!need.length) return;
      if (!need.every(function (w) { return tw.indexOf(w) >= 0; })) return;
      if (need.length > best) { best = need.length; out.type = ty; tie = false; } else if (need.length === best && ty !== out.type) tie = true;
    });
    if (tie) out.type = '';
    var memo = importMemo(M.settings), whole = importMatch(M, 'school', t, memo);
    if (whole.value) out.home = whole.value;
    else str(t).split(/[\s\-–—,]+/).some(function (w) { var m = /^[A-Za-z]{2,5}$/.test(w) ? importMatch(M, 'school', w, memo) : { value: '' }; if (m.value) out.home = m.value; return !!m.value; });
    return out;
  }
  /** Claude's schedule answer → the rows Import events… reads (IMPORT_HEADERS), header first. opts = { type, home } (from aiTitleGuess). A line Claude
   * wasn't sure of carries "Claude wasn’t sure: …" in Check (it starts unticked, 2039); a missing value is never made up. Nothing starts with = + - @. */
  function aiScheduleRows(data, opts) {
    opts = opts || {};
    var games = data && Array.isArray(data.games) ? data.games : [], safe = function (v) { return cleanText(fileText(v)).slice(0, 160); };
    var rows = [IMPORT_HEADERS.slice()];
    games.slice(0, 400).forEach(function (g) {
      if (!g || typeof g !== 'object') return;
      var d = str(g.date), date = /^\d{4}-\d{2}-\d{2}$/.test(d) ? d : safe(d);
      var ha = norm(g.home_away), hw = ha === 'home' || ha === 'away' || ha === 'neutral' ? ha : '';
      var unsure = safe(g.unsure), note = safe(g.note);
      var r = {}; IMPORT_HEADERS.forEach(function (h) { r[h] = ''; });
      r.Date = date; r.Type = str(opts.type); r.Level = safe(g.level); r.Opponent = safe(g.opponent); r['Home school'] = str(opts.home);
      r['Home or away'] = hw; r.Venue = safe(g.venue); r.Starts = safe(g.time); r.Notes = note; r.Check = unsure ? AI_UNSURE + unsure : '';
      if (!r.Date && !r.Opponent && !r.Starts) return;
      rows.push(IMPORT_HEADERS.map(function (h) { return r[h]; }));
    });
    return rows;
  }
  /** 2041: the sport and the home school guessed from the title, put on every row that has none (header row first, IMPORT_HEADERS).
   * A copy: the rows handed in are not changed. */
  function aiApplyGuess(rows, guess) {
    rows = (rows || []).map(function (r) { return (r || []).slice(); }); guess = guess || {};
    var head = rows[0] || [], ti = head.indexOf('Type'), hi = head.indexOf('Home school');
    rows.slice(1).forEach(function (r) { if (ti >= 0 && !str(r[ti]) && guess.type) r[ti] = guess.type; if (hi >= 0 && !str(r[hi]) && guess.home) r[hi] = guess.home; });
    return rows;
  }
  /** The file name first, then the schedule's own heading (what Claude read at its top). */
  function aiScheduleGuess(M, fileName, title) {
    var a = aiTitleGuess(M, fileName), b = (!a.type || !a.home) && str(title) ? aiTitleGuess(M, title) : { type: '', home: '' };
    return { type: a.type || b.type, home: a.home || b.home };
  }
  /** Bug-check (2056): a file in PiRaiders Imports whose name says it holds people's details (a roster, a student list, contacts, an export or a backup)
   * is never sent to Claude as a schedule, even as a PDF or a photo. '' = fine, else the reason. */
  function aiSchedRefuse(name) {
    var n = str(name).replace(/\.[A-Za-z0-9]{2,4}$/, '').replace(/[_\-.]+/g, ' ');
    // verification: "Student Section Football", "Student Council", "Application Night" and "Email from coach" are schedules: only list-of-people words
    return /\b(rosters?|students? (lists?|ids?|info|emails?|phones?|directory|data)|students? \d{4}|contacts?|phone (lists?|numbers?)|e-?mail (lists?|addresses)|ids?|backups?|exports?|pcfs?|agreements?|applicants?|employees?|skyward|timesheets?)\b/i.test(n)
      ? str(name) + ' looks like a list of people (a roster, contacts, an export…), not a schedule. Claude only reads schedules here: rename the file if it really is one.' : '';
  }
  /** Is this check screen row one Claude wasn't sure of? (It starts unticked, 2039.) */
  function aiUnsure(check) { return str(check).indexOf(AI_UNSURE) === 0; }

  var AI_ADCOPY_RULES = [
    'You are the ad copy reader inside the PiRaiders Scheduler, the crew scheduler of a high school broadcast program. The app sends an email (or its attachment) from a sponsor or an organizer. You take out the words the PA announcer reads aloud at a game, word for word.',
    '',
    'RULES:',
    '- read: the read itself, exactly as the sponsor wrote it: their wording, spelling, capitals, numbers, prices, phone numbers and web addresses. Never rewrite, shorten, fix or add words.',
    '- Leave out only what isn\'t read aloud: greetings ("Hi Coach,"), sign-offs ("Thanks!", "Best,"), signatures, instructions to the announcer ("Please read this at halftime"), forwarding headers, reply quotes and legal footers.',
    '- Keep the read\'s own paragraph breaks.',
    '- When the email holds more than one read (a :30 and a :15), put the longest in read and say so in note.',
    '- When there is no read in it, read is "" and note says why in a few words.',
    '- Students\' names may show as "Student"; keep them so.',
    '- sponsor: the business or organization the read is for, as written, or "".',
    '- note: one short sentence for the teacher, or "".',
    '- No line starts with =, +, - or @.'
  ].join('\n');
  var AI_ADCUT_RULES = [
    'You are the ad copy reader inside the PiRaiders Scheduler. The app sends one PA read for a sponsor and how long the cut should run. Return a shorter read that a PA announcer can read aloud in that time at 150 words a minute.',
    '',
    'RULES:',
    '- Use only the sponsor\'s own words and their order: drop sentences or phrases; never add, reword or invent anything.',
    '- Keep the sponsor\'s name, the offer and how to reach them (a web address, a phone number, a place) exactly as written.',
    '- Stay at or under the word count the app gives.',
    '- Students\' names may show as "Student"; keep them so.',
    '- sponsor: the sponsor\'s name as written, or "". note: one short sentence on what you left out, or "".',
    '- No line starts with =, +, - or @.'
  ].join('\n');
  var AI_ADCOPY_SCHEMA = { type: 'object', additionalProperties: false, required: ['read', 'sponsor', 'note'], properties: { read: { type: 'string' }, sponsor: { type: 'string' }, note: { type: 'string' } } };
  var AD_WPM = 150;  // 2043: how fast a PA read is timed (words a minute)
  /** About how long a read runs aloud, in seconds (2043: the app times it, not Claude). */
  function adReadSeconds(text) { var w = str(text).split(/\s+/).filter(function (x) { return /[A-Za-z0-9]/.test(x); }).length; return Math.round(w * 60 / AD_WPM); }
  /** The words for it: "about :28", "about 1:05", '' for no words. */
  function adReadLength(text) { var s = adReadSeconds(text); return s ? 'about ' + (s >= 60 ? Math.floor(s / 60) : '') + ':' + pad(s % 60) + ' read aloud' : ''; }
  /** How many words a cut of sec seconds holds (a :15 is 37). */
  function adCutWords(sec) { return Math.floor((+sec || 15) * AD_WPM / 60); }
  /** Claude's ad copy answer → the box's text: control characters out, at most 4000 characters (the box's limit), as Save keeps typed text
   * ("- 30% off" stays: the Sheet writes it as text through sheetCell, never a formula). */
  function aiAdCopyText(data) {
    return str(data && data.read).replace(/\r\n?/g, '\n').replace(/[\u0000-\u0008\u000b-\u001f\u007f]/g, '').replace(/[ \t]+\n/g, '\n').replace(/\n{3,}/g, '\n\n').trim().slice(0, 4000);
  }
  /* ---- 2.80.0 (R-104 gear photos, R-105 receipts, R-107 the monthly check-in summary; decisions 2044–2049). Claude only reads; Inventory's own
   * Import items rules (invFilePlan: a match by tag, serial number, or name in the same kit fills blanks only) decide what a photo adds. */
  var AI_GEAR_RULES = [
    'You are the gear reader inside the PiRaiders Scheduler, the crew scheduler of a high school broadcast program. The app sends up to 10 photos of video gear (a shelf, an open kit, close-ups of labels) and you list each piece of gear you can see, for the teacher to check before anything is added to Inventory.',
    '',
    'PRIVACY (always): never describe or name a person. If a photo shows a person, ignore them and list only the gear.',
    '',
    'ONE ROW PER ITEM you can see, with:',
    '- photo: the number of the photo it is in (1 for the first photo). An item in two photos is one row (the clearer photo).',
    '- name: a short name the crew would use ("Camera", "Tripod", "Wireless mic receiver", "SD card 64 GB"), without the brand.',
    '- type: one of ' + INV_TYPES.join(', ') + ' (a mic is Audio, a memory card is SD card, a case is Bag).',
    '- make_model: the brand and model as printed ("Sony PXW-Z190"), or "" when you can\'t read it. Never guess a model from how it looks.',
    '- serial: the serial number exactly as printed on a label (S/N, Serial), or "" when there is no readable one. Never guess a digit: if one is unclear, leave the whole serial "" and say so in unsure.',
    '- count: how many of the same item you see together (5 identical cables = one row with count 5); 1 otherwise.',
    '- unsure: "" when you read it clearly; otherwise a few words on what you couldn\'t read or guessed ("serial too blurry", "may be the same camera as photo 1").',
    '',
    'RULES:',
    '- List gear only: no furniture, walls, people, bags with nothing visible in them.',
    '- Copy printed text exactly; don\'t expand abbreviations.',
    '- No field starts with =, +, - or @.',
    '- Don\'t ask questions.'
  ].join('\n');
  var AI_GEAR_SCHEMA = { type: 'object', additionalProperties: false, required: ['items'], properties: { items: { type: 'array', items: { type: 'object', additionalProperties: false,
    required: ['photo', 'name', 'type', 'make_model', 'serial', 'count', 'unsure'], properties: { photo: { type: 'integer' }, name: { type: 'string' }, type: { type: 'string' }, make_model: { type: 'string' }, serial: { type: 'string' }, count: { type: 'integer' }, unsure: { type: 'string' } } } } } };
  /** Claude's gear list → rows for invFilePlan (the Import items check screen), and which photo each came from. o = { use, kit, where, photos (how many were sent) }.
   * A serial or model Claude wasn't sure of is kept blank by its rules; its doubt goes in Notes as "Claude wasn’t sure: …" (the row starts unticked). */
  function aiGearRows(data, o) {
    o = o || {}; var list = data && Array.isArray(data.items) ? data.items : [], safe = function (v, n) { return cleanText(fileText(v)).slice(0, n || 80); };
    var rows = [], photo = [], unsure = [];
    list.slice(0, 200).forEach(function (g) {
      if (!g || typeof g !== 'object') return;
      var name = safe(g.name); if (!name) return;
      var u = safe(g.unsure, 160), n = Math.round(+g.count || 1), ph = Math.round(+g.photo || 0);
      rows.push({ Name: name, Type: safe(g.type, 40), Use: str(o.use) || 'Crew', Kit: str(o.use) === 'Crew' ? '' : str(o.kit), 'Make and Model': safe(g.make_model), 'Serial Number': safe(g.serial, 60).replace(/\s+/g, ''),
        Where: str(o.where), Count: n > 1 && n < 1000 ? n : '', Notes: u ? AI_UNSURE + u : '' });
      photo.push(ph >= 1 && ph <= (+o.photos || 10) ? ph : 0); unsure.push(!!u);
    });
    // 2.80.0 bug-check: the same piece in two photos (the same serial, or the same name and make and model) starts unticked, saying which line it may be
    rows.forEach(function (r, i) {
      for (var j = 0; j < i; j++) {
        var q = rows[j], same = r['Serial Number'] ? norm(r['Serial Number']) === norm(q['Serial Number']) : norm(r.Name) === norm(q.Name) && norm(r['Make and Model']) === norm(q['Make and Model']) && photo[i] !== photo[j];
        if (same) { r.Notes = AI_UNSURE + 'may be the same ' + q.Name + (photo[j] ? ' as in photo ' + photo[j] : ' as the line above'); unsure[i] = true; break; }
      }
    });
    return { rows: rows, photo: photo, unsure: unsure };
  }

  var AI_RECEIPT_RULES = [
    'You are the receipt reader inside the PiRaiders Scheduler, the crew scheduler of a high school broadcast program. The app sends one receipt or invoice for gear (a PDF or a photo). Copy what was bought, for the teacher to put on the matching Inventory items.',
    '',
    'RETURN:',
    '- store: the seller as printed ("B&H Photo"), or "".',
    '- date: the purchase or invoice date as YYYY-MM-DD, or "" when there is none.',
    '- lines: one per item line on the receipt, with what (the item as printed, brand and model included), qty (a whole number, 1 when not shown) and each (the price of ONE item in dollars as a number, before tax; when only a line total is printed, divide it by qty). Leave out tax, shipping, fees, discounts, totals, gift cards and warranties.',
    '- unsure: "" when you read the whole receipt clearly; otherwise a few words on what you couldn\'t read.',
    '',
    'RULES:',
    '- Copy names exactly; never guess a price: if a price is unreadable, use 0 and say so in unsure.',
    '- Never copy card numbers, names of people, addresses, phone numbers or emails.',
    '- No field starts with =, +, - or @.'
  ].join('\n');
  var AI_RECEIPT_SCHEMA = { type: 'object', additionalProperties: false, required: ['store', 'date', 'lines', 'unsure'], properties: { store: { type: 'string' }, date: { type: 'string' }, unsure: { type: 'string' },
    lines: { type: 'array', items: { type: 'object', additionalProperties: false, required: ['what', 'qty', 'each'], properties: { what: { type: 'string' }, qty: { type: 'integer' }, each: { type: 'number' } } } } } };
  /** The words of a gear name that say which item it is (model numbers and brands; not "the", "pack", sizes alone). */
  function rcptWords(t) {
    return norm(t).replace(/[^a-z0-9 ]+/g, ' ').split(' ').filter(function (w) { return w.length >= 2 && !/^(the|and|for|with|pack|kit|set|new|black|pro|of|in|a|an|ea|each|pc|pcs)$/.test(w); });
  }
  /** 2045: Claude's receipt → one row per item bought (a line of 2 is two rows), each matched to the Inventory item that shares the most words with
   * its make and model or name, the model number among them (an item already matched by an earlier row isn't picked twice; no model number in
   * common = New item, and you pick). Cost is one item's price. */
  function aiReceiptPlan(M, data) {
    data = data || {}; var items = invItems(M).filter(function (it) { return it.status !== 'Retired'; }), used = {}, rows = [];
    var d = str(data.date), date = isDate(d) ? d : '';
    (Array.isArray(data.lines) ? data.lines : []).slice(0, 60).forEach(function (l, li) {
      if (!l || typeof l !== 'object') return;
      var what = cleanText(fileText(l.what)).slice(0, 120); if (!what) return;
      var q = Math.max(1, Math.min(10, Math.round(+l.qty || 1))), each = Math.round((+l.each || 0) * 100) / 100, lw = rcptWords(what);
      for (var k = 0; k < q; k++) {
        var best = null, bestN = 0;
        items.forEach(function (it) {
          if (used[it.key]) return;
          var iw = rcptWords([it.row['Make and Model'], it.name].join(' ')), n = lw.filter(function (w) { return iw.indexOf(w) >= 0; }).length;
          var model = lw.some(function (w) { return /\d/.test(w) && iw.indexOf(w) >= 0; });  // a match needs the model number in common ("Sony battery charger" is not the Sony battery)
          if (model && n >= 2 && n > bestN) { best = it; bestN = n; }
        });
        if (best && bestN >= 2) used[best.key] = 1; else best = null;
        rows.push({ i: rows.length, line: li, what: what, each: each > 0 ? each : 0, noPrice: !(each > 0), item: best ? best.key : '', was: best ? { cost: str(best.row.Cost), bought: str(best.row.Bought) } : null });  // 2.80.0 bug-check: no price read = Cost left as it is
      }
    });
    return { store: cleanText(fileText(data.store)).slice(0, 80), date: date, unsure: cleanText(fileText(data.unsure)).slice(0, 200), rows: rows };
  }
  /** The Item Log text of a receipt on an item (the history shows "Receipt: " before it): "B&H Photo, Nov 3, 2026, $89.00". */
  function rcptLogText(store, date, each) {
    return [store, date ? fmtDate(date, { year: true, weekday: false }) : '', each ? '$' + (+each).toFixed(2) : ''].filter(Boolean).join(', ');
  }

  var CHECKIN_SUM_KEY = 'Check-in Summaries';  // Settings: { "2026-10": { at, n, points: [..], sent: [fingerprints] } or { at, n, few: true } }, the last 12, keyed by the last month they cover
  var CHECKIN_SUM_MIN = 3;
  /** 2.81.0 (R-111, your Change on 2065–2067): how often the summary is made (Home › Settings › AI (Claude)); each one sums up only the answers that are new
   * or changed since the last one (students fill the check-in once and edit it month to month). */
  var CHECKIN_EVERY = [['year', 'Once a year (in June)'], ['semester', 'Twice a year (January and June)'], ['month', 'Each month']];
  var AI_CHECKIN_RULES = [
    'You are the check-in reader inside the PiRaiders Scheduler, the crew scheduler of a high school broadcast program. From time to time the app sends the free answers students gave or changed since the last summary on the crew\'s skills check-in ("Anything else? Positions you want to shadow, days that are hard, etc."), with no names. Write a short summary for the teacher.',
    '',
    'RETURN points: 3 to 6 short sentences, most common first, each saying how many students said it when more than one did ("Four want to shadow Replay." "Two say Thursdays are hard (practice)."). Positions as students wrote them.',
    '',
    'RULES:',
    '- Never quote a student, never include a name (any "Student" in an answer is a name already taken out), never guess who wrote what.',
    '- Nothing that could identify a student: no home, health or family details. Say "One mentions a family matter" at most.',
    '- No advice to the teacher; just what students said.',
    '- No sentence starts with =, +, - or @.'
  ].join('\n');
  var AI_CHECKIN_SCHEMA = { type: 'object', additionalProperties: false, required: ['points'], properties: { points: { type: 'array', items: { type: 'string' } } } };
  /** 2.81.0 (R-111): what the next summary sums up: each student's latest "Anything else?" answer this school year (through month), only when it is new
   * or changed since the summaries already made (their fingerprints; skip = the one being made again), and the "want more" counts (each student's latest
   * answer per position, counted here, never sent). { answers, hashes, wants, students }. */
  function checkinHash(student, answer) { return hashText(str(student) + '|' + checkinClean(answer).toLowerCase()).slice(0, 10); }
  function checkinNew(db, year, S, month, skip) {
    var end = str(month) + '-31', sent = {}, all = checkinSummaries(S), last = {}, wl = {};
    // Bug-check (2089): only this school year's summaries count as sent (Aug to Jul): the same answer next year is summed up again.
    var y1 = +str(year).slice(0, 4), lo = y1 + '-08', hi = (y1 + 1) + '-07';
    Object.keys(all).forEach(function (k) { if (k !== skip && k >= lo && k <= hi && all[k] && Array.isArray(all[k].sent)) all[k].sent.forEach(function (h) { sent[str(h)] = 1; }); });
    (db['Self Reports'] || []).forEach(function (r) {
      var at = str(r['Response At']).slice(0, 10); if (str(r['School Year']) !== str(year) || (month && at > end)) return;
      var k = str(r['Student Key']) + '|' + str(r.Topic), m = str(r.Topic) === 'Notes' ? last : wl;
      if (!m[k] || str(m[k]['Response At']) <= str(r['Response At'])) m[k] = r;
    });
    var answers = [], hashes = [], wants = {}, who = {};
    Object.keys(last).forEach(function (k) {
      var r = last[k], a = checkinClean(r.Answer), h = checkinHash(r['Student Key'], r.Answer); if (!a || sent[h]) return;
      answers.push(a); hashes.push(h); who[str(r['Student Key'])] = 1;
    });
    Object.keys(wl).forEach(function (k) { var r = wl[k]; if (str(r.Interest) === SELF_INTEREST[0]) wants[str(r.Topic)] = (wants[str(r.Topic)] || 0) + 1; });
    return { answers: answers, hashes: hashes, wants: wants, students: Object.keys(who).length };
  }
  /** 2.80.0: the check-in answers of one month (Self Reports › Topic Notes, answered that month), and the "want more" counts by position (counted here, never sent). */
  function checkinMonth(db, year, month) {
    var answers = [], wants = {}, who = {};
    (db['Self Reports'] || []).forEach(function (r) {
      if (str(r['School Year']) !== str(year) || str(r['Response At']).slice(0, 7) !== str(month)) return;
      var t = str(r.Topic);
      if (t === 'Notes') { var a = checkinClean(r.Answer); if (a) { answers.push(a); who[str(r['Student Key'])] = 1; } }
      else if (str(r.Interest) === SELF_INTEREST[0]) wants[t] = (wants[t] || 0) + 1;
    });
    return { answers: answers, wants: wants, students: Object.keys(who).length };
  }
  /** An answer as it may leave the app: one line, emails, phone numbers and links out (names are the server's aiScrubNames). */
  function checkinClean(t) {
    return str(t).replace(/[A-Za-z0-9._%+\-]+@[A-Za-z0-9.\-]+\.[A-Za-z]{2,}/g, '[email]').replace(/(https?:\/\/|www\.)\S+/gi, '[link]')
      .replace(/(\+?1[\s.\-]?)?\(?\d{3}\)?[\s.\-]?\d{3}[\s.\-]?\d{4}\b/g, '[phone]').replace(/\b\d{3}[\s.\-]\d{4}\b/g, '[phone]')  // 2.80.0 bug-check: a 7-digit number too
      .replace(/(^|[^\w@])@[A-Za-z0-9_.]{2,}/g, '$1[handle]').replace(/\s+/g, ' ').trim().slice(0, 1000);  // and an @handle
  }
  function checkinSummaries(S) { try { var o = JSON.parse(str((S || {})[CHECKIN_SUM_KEY]) || '{}'); return o && typeof o === 'object' && !Array.isArray(o) ? o : {}; } catch (e) { return {}; } }
  /** Settings › Check-in Summaries with month's entry put in, the last 12 months kept. */
  function checkinSummaryValue(S, month, entry) {
    var o = checkinSummaries(S); o[str(month)] = entry;
    var keep = Object.keys(o).filter(function (k) { return /^\d{4}-\d{2}$/.test(k); }).sort().slice(-12), out = {};
    keep.forEach(function (k) { out[k] = o[k]; });
    return JSON.stringify(out);
  }
  /** The summary due now ('' = none), keyed by the last month it covers: on the first weekday of a month it runs in, or after (2046: a weekend
   * waits for Monday), the summary on, none made yet. 2.81.0 (R-111): Each month (last month), Twice a year (in January: through December;
   * in June: through May) or Once a year (in June: through May). */
  function checkinSummaryDue(S, now) {
    var O = aiOptions(S); if (!O.on || !O.checkin) return '';
    var mo = str(now).slice(0, 7); if (!/^\d{4}-\d{2}$/.test(mo) || !isDate(str(now).slice(0, 10))) return '';
    var wd = weekday(str(now).slice(0, 10)); if (wd === 0 || wd === 6) return '';
    var y = +mo.slice(0, 4), cm = +mo.slice(5, 7), m = cm - 1; if (!m) { y--; m = 12; }
    if (O.checkinEvery === 'year' && cm !== 6) return '';
    if (O.checkinEvery === 'semester' && cm !== 6 && cm !== 1) return '';
    var last = y + '-' + pad(m);
    return checkinSummaries(S)[last] ? '' : last;
  }
  /** Where the next one comes (the panel's words): "in June", "in January or June", "at the start of next month". */
  function checkinNextWords(S) { var e = aiOptions(S).checkinEvery; return e === 'month' ? 'at the start of next month' : e === 'semester' ? 'in January and June' : 'in June'; }
  /** Claude's points → what the page shows: names out is the server's job; here, text only, at most 6, no formula start. */
  function aiCheckinPoints(data) {
    return (data && Array.isArray(data.points) ? data.points : []).map(function (p) { return cleanText(fileText(p)).slice(0, 240); }).filter(Boolean).slice(0, 6);
  }

  /* ---- R-147 part 1 (decisions 2892–2907): Ask Claude in Edit rows. Borrowed patterns, nothing installed: CopilotKit's readable state (Claude is told
   * what is on screen: assistState) and fixed actions (ASSIST_TOOLS: the app's own row actions and nothing else), assistant-ui's tool cards (each tool
   * use is a card: assistCards; it changes the draft only when he presses Apply: assistApply, and Undo takes it back: assistUndo). The server never
   * runs a tool and never saves; Save and Cancel stay his (2895). Students, the crew, cues, Notes and the inside of files never go (2900). */
  var ASSIST_CAP = 10;  // dollars a month for the assistant (2902)
  var ASSIST_TURNS = 20;  // at most the last 20 turns go with a message
  var ASSIST_FIELDS = { segment: 'seg', section: 'section', clock: 'clock', time: 'time', display: 'display', audio: 'audio', length: 'len' };
  var ASSIST_WORDS = { seg: 'Segment', section: 'Part', clock: 'Clock', time: 'Time', display: 'Display', audio: 'Audio', len: 'Length', media: 'File' };
  var ASSIST_KINDS = { add_row: 'Add a row', change_row: 'Change a row', move_row: 'Move a row', remove_row: 'Remove a row', set_row_file: 'Put a file on a row', shorten_name: 'Shorten a name' };
  function assistProps() { var o = {}; Object.keys(ASSIST_FIELDS).forEach(function (k) { o[k] = { type: 'string', description: k === 'clock' ? 'game clock like 38:00 (time before kickoff in Pregame, or the clock in a quarter)' : k === 'time' ? 'time of day like 6:55 PM; "" works it out from the kickoff' : k === 'section' ? 'part of the night: ' + ROS_SECTIONS.slice(0, 8).join(', ') : k === 'display' ? 'Logo, Live, Video, Graphic or ""' : k }; }); return o; }
  var ASSIST_TOOLS = [
    { name: 'add_row', description: 'Add a new row to the run of show right after row `after` (0 = before the first row of the part named in `section`). Name it in `segment`.',
      input_schema: { type: 'object', properties: Object.assign({ after: { type: 'integer', description: 'row number it comes after; 0 = first in its part' } }, assistProps()), required: ['after', 'section', 'segment'], additionalProperties: false } },
    { name: 'change_row', description: 'Change some boxes of one row. Only the boxes you name change; "" empties a box.',
      input_schema: { type: 'object', properties: { row: { type: 'integer' }, changes: { type: 'object', properties: assistProps(), additionalProperties: false } }, required: ['row', 'changes'], additionalProperties: false } },
    { name: 'move_row', description: 'Move a row so it comes right after row `after` (0 = to the very top). It takes the part of the night of the row it follows.',
      input_schema: { type: 'object', properties: { row: { type: 'integer' }, after: { type: 'integer' } }, required: ['row', 'after'], additionalProperties: false } },
    { name: 'remove_row', description: 'Take a row off the run of show.',
      input_schema: { type: 'object', properties: { row: { type: 'integer' } }, required: ['row'], additionalProperties: false } },
    { name: 'set_row_file', description: 'Put one of the game\'s files on a row, so that file plays there. `file` is a name from FILES, exactly as written; "" takes the file off the row.',
      input_schema: { type: 'object', properties: { row: { type: 'integer' }, file: { type: 'string' } }, required: ['row', 'file'], additionalProperties: false } },
    { name: 'shorten_name', description: 'Give a row a shorter Segment name for the printed page (at most ' + ROS_LONG + ' characters; keep sponsor and school names).',
      input_schema: { type: 'object', properties: { row: { type: 'integer' }, name: { type: 'string' } }, required: ['row', 'name'], additionalProperties: false } }
  ];
  var ASSIST_RULES = [
    'You are the run of show assistant inside the PiRaiders Scheduler, an app a high-school broadcast teacher uses to run his student crew at football games and other events.',
    'He is looking at Edit rows: the run of show (rundown) of one game, or a school\'s run of show template, as a table of rows. Each message he sends comes with WHAT IS ON SCREEN NOW: the event, the rows (numbered for that message only), the game\'s media files and the checks the app shows.',
    '',
    'WHAT YOU CAN DO: only through the tools (add_row, change_row, move_row, remove_row, set_row_file, shorten_name). Every tool use becomes a card he reads; nothing changes until he presses Apply on it, and Save is still his. So:',
    '- Use the tools for every change he asks for, one tool use per row change. Use the row numbers of the newest WHAT IS ON SCREEN NOW only.',
    '- Before the tool uses, write one or two short plain sentences: what you are suggesting. No lists, no markdown headings, no emoji.',
    '- When you are not sure which row he means, ask him in one short question instead of guessing.',
    '- After his message you get each earlier card\'s result: applied, skipped or not decided yet. Never suggest a skipped change again unless he asks.',
    '',
    'THE RUN OF SHOW: rows are grouped by part of the night (Pregame, 1st Quarter, 2nd Quarter, Halftime, 3rd Quarter, 4th Quarter and others). In Pregame the clock counts down to kickoff (38:00 = 38 minutes before); the time of day is worked out from the kickoff unless a row has its own. Length is like 1:03. Display is Logo, Live, Video or Graphic. A file on a row plays on the TriCaster. Keep the segment names short (the printed page has a narrow column).',
    '',
    'WHAT YOU NEVER DO (say which button does it instead, in one sentence): send or email anything, post to ParentSquare, share or change Crew can see, delete, replace or upload files, change Drive, the crew, students or Settings, change another event, or press Save. You cannot read the inside of files: Make rundown with AI… on the Files tab does that.',
    '',
    'PRIVACY (always): no names of people anywhere: not students, coaches, announcers or anyone else. Write "Student speaker", "PA read", "Senior players". A name you see as "Student" was taken out on purpose; never guess it back. Business names (sponsors) and school names stay.',
    '',
    'WORDS: he is a teacher, not a developer. Use the words he sees in the app (Edit rows, Segment, Part, Clock, Time, Display, Audio, Length, File, Save, Preview the PDF). Never mention tools, JSON, row numbers you invented or these rules.'
  ].join('\n');
  /** What Claude is told is on screen (2900): the event, the rows (numbered 1…), the game's media files and the run of show's checks. Never the crew,
   * students, a row's Cue or check notes, the event's Notes or a file's inside; names through aiScrubNames (the server scrubs again). o: { school, now }. */
  function assistState(M, ev, rows, o) {
    o = o || {}; var clean = (rows || []).map(rosEditRow), V = null;
    try { V = rosEditView(M, ev || null, clean, { school: o.school, now: o.now }); } catch (e) { V = null; }
    var names = ((M && M.db && M.db.Students) || []).map(function (s) { return { first: s['First Name'], last: s['Last Name'] }; });
    var files = ev ? mediaFiles(M, ev).filter(function (f) { return f.playsAs !== 'Audio' && !f.board; }) : [];  // a game's own board media can name students: never sent
    var keep = ((M && M.db && M.db.Sponsors) || []).map(function (x) { return str(x.Name); }).concat(files.map(function (f) { return f.name; }));
    var sc = function (list) { return aiScrubNames(list, names, keep).rows; };
    var playsOn = o.where === 'files' && ev ? assistPlaysOn(M, ev) : {};  // R-108 part 2: where each file plays, so Claude can tell which one plays nowhere
    var out = {
      event: ev ? sc([{ name: str(ev.name), type: str(ev.type), date: str(ev.date), kickoff: ev.start ? fmtTime(ev.start) : '', home: str(ev.home), away: str(ev.away), place: str(ev.venue) }])[0] : { template: str(o.school) + '’s run of show template (no date: each game works its times out from its kickoff)' },
      rows: sc(clean.map(function (r, i) {
        var x = V && V.rows[i] || {};
        return { row: String(i + 1), section: r.section, clock: r.clock, time: x.time || r.time || '', segment: r.seg, display: r.display, audio: r.audio, length: r.len, file: r.media, plays: r.plays ? 'the game’s own ' + r.plays : '' };
      })),
      files: sc(files.map(function (f) { return { name: f.name, plays_as: f.playsAs, length: f.len, when: f.when, sponsor: f.sponsor, plays_on: playsOn[f.key] || '' }; })),
      checks: ev && V && V.D ? sc((V.D.checks || []).map(function (c) { return { text: str(c.text).slice(0, 200) }; })).map(function (c) { return c.text; }) : []
    };
    // R-147 part 2: on the Files tab, what the game still needs (2896) goes too, from the same checks
    if (o.where === 'files' && ev) out.needs = sc(assistNeeds(M, ev, { now: o.now }).map(function (x) { return { text: str(x.text).slice(0, 160) + (x.why && x.why !== x.text ? ' (' + str(x.why).slice(0, 200) + ')' : '') }; })).map(function (x) { return x.text; });
    return out;
  }
  /** The state as the text block that goes with his newest message. */
  function assistStateText(st) {
    st = st && typeof st === 'object' ? st : {};
    var line = function (o, keys) { return keys.filter(function (k) { return str(o[k]); }).map(function (k) { return k + ' ' + fileText(o[k]).slice(0, 160); }).join(' · '); };
    var ev = st.event && typeof st.event === 'object' ? st.event : {}, rows = Array.isArray(st.rows) ? st.rows.slice(0, 120) : [], files = Array.isArray(st.files) ? st.files.slice(0, 80) : [];
    return ['WHAT IS ON SCREEN NOW (row numbers are for this message only)',
      'EVENT: ' + (line(ev, ['template', 'name', 'type', 'date', 'kickoff', 'home', 'away', 'place']) || 'unknown'),
      'ROWS:'].concat(rows.map(function (r, i) { return 'Row ' + (i + 1) + ': ' + line(r || {}, ['section', 'clock', 'time', 'segment', 'display', 'audio', 'length', 'file', 'plays']); }))
      .concat(['FILES: ' + (files.length ? '' : 'none')]).concat(files.map(function (f) { return '- ' + line(f || {}, ['name', 'plays_as', 'length', 'when', 'sponsor', 'plays_on']); }))
      .concat(['CHECKS: ' + ((Array.isArray(st.checks) && st.checks.length) ? '' : 'none')]).concat((Array.isArray(st.checks) ? st.checks.slice(0, 30) : []).map(function (c) { return '- ' + fileText(c).slice(0, 200); }))
      .concat(Array.isArray(st.needs) ? ['STILL NEEDS:' + (st.needs.length ? '' : ' nothing: the game is ready')].concat(st.needs.slice(0, 30).map(function (c) { return '- ' + fileText(c).slice(0, 400); })) : []).join('\n');  // R-147 part 2
  }
  /** The conversation as it may go to Claude: user and assistant turns in turn, text, tool uses and tool results only (sizes capped), the last `max`
   * turns, starting with his message, every tool use answered in the next turn (a missing answer = "not decided yet"). The last turn is his. */
  function assistHistory(messages, max, tools) {  // R-147 part 2: tools = the list this place offers (Edit rows: ASSIST_TOOLS); a tool use of another is left out
    var names = {}; (tools || ASSIST_FILE_TOOLS).forEach(function (x) { names[x.name] = 1; }); var has = function (n) { return typeof n === 'string' && Object.prototype.hasOwnProperty.call(names, n); };  // bug-check: never toString
    var okId = function (x) { return /^[A-Za-z0-9_-]{1,80}$/.test(str(x)); };
    var out = [];
    (Array.isArray(messages) ? messages : []).forEach(function (m) {
      if (!m || (m.role !== 'user' && m.role !== 'assistant')) return;
      var c = typeof m.content === 'string' ? [{ type: 'text', text: m.content }] : Array.isArray(m.content) ? m.content : [];
      var blocks = c.map(function (b) {
        if (!b || typeof b !== 'object') return null;
        if (b.type === 'text' && str(b.text).trim()) return { type: 'text', text: str(b.text).slice(0, 4000) };
        if (m.role === 'assistant' && b.type === 'tool_use' && okId(b.id) && has(b.name)) return { type: 'tool_use', id: str(b.id), name: str(b.name), input: b.input && typeof b.input === 'object' && !Array.isArray(b.input) ? b.input : {} };
        if (m.role === 'user' && b.type === 'tool_result' && okId(b.tool_use_id)) return { type: 'tool_result', tool_use_id: str(b.tool_use_id), content: fileText(b.content).slice(0, 500) };
        return null;
      }).filter(Boolean);
      if (!blocks.length) return;
      if (out.length && out[out.length - 1].role === m.role) out[out.length - 1].content = out[out.length - 1].content.concat(blocks);
      else out.push({ role: m.role, content: blocks });
    });
    out = out.slice(-(max || ASSIST_TURNS));
    // bug-check: a turn left empty can leave two turns of one side together or an answer first, so this runs until nothing changes
    for (var pass = 0; pass < 6; pass++) {
      var before = JSON.stringify(out);
      while (out.length && out[0].role !== 'user') out.shift();
      for (var i = 0; i < out.length; i++) {  // every tool use answered by the next turn, and no answer without its tool use
        if (out[i].role !== 'user') continue;
        var asked = out[i - 1] && out[i - 1].role === 'assistant' ? out[i - 1].content.filter(function (b) { return b.type === 'tool_use'; }).map(function (b) { return b.id; }) : [];
        var c2 = out[i].content.filter(function (b) { return b.type !== 'tool_result' || asked.indexOf(b.tool_use_id) >= 0; });
        var have = c2.filter(function (b) { return b.type === 'tool_result'; }).map(function (b) { return b.tool_use_id; });
        var add = asked.filter(function (id) { return have.indexOf(id) < 0; }).map(function (id) { return { type: 'tool_result', tool_use_id: id, content: 'not decided yet' }; });
        out[i].content = add.concat(c2.filter(function (b) { return b.type === 'tool_result'; }), c2.filter(function (b) { return b.type !== 'tool_result'; }));
      }
      var merged = [];
      out.forEach(function (m) {
        if (!m.content.length) return;
        if (merged.length && merged[merged.length - 1].role === m.role) merged[merged.length - 1] = { role: m.role, content: merged[merged.length - 1].content.concat(m.content) };
        else merged.push(m);
      });
      out = merged;
      if (out.length && out[out.length - 1].role !== 'user') out.pop();
      if (JSON.stringify(out) === before) break;
    }
    return out;
  }
  function assistNum(v, n) { v = Math.floor(+v); return isFinite(v) && v >= 0 && v <= n ? v : -1; }
  function assistLabel(r) { return str(r && r.seg) || 'a row with no segment'; }
  /** Claude's tool uses → cards { id, kind, label, words, before, after, valid } against the rows as they were sent (rowsAtSend, the draft's own row
   * objects), and `lines`: one plain line for each tool use that names a row or file that doesn't exist, or a box outside the list (no card). */
  function assistCards(toolUses, rowsAtSend, o) {
    o = o || {}; var rows = rowsAtSend || [], files = (o.files || []).map(str), cards = [], lines = [];
    var fileName = function (v) { v = str(v).trim(); if (!v) return ''; var lo = v.toLowerCase(); return files.filter(function (f) { return f.toLowerCase() === lo; })[0] || null; };
    (toolUses || []).forEach(function (t) {
      var name = str(t && t.name), inp = t && t.input && typeof t.input === 'object' ? t.input : {}, id = str(t && t.id);
      var label = ASSIST_KINDS[name]; if (!label || !ASSIST_TOOLS.some(function (x) { return x.name === name; })) { lines.push('Claude asked for something Ask Claude can’t do here.'); return; }  // R-147 part 2: the Files tab's own kinds aren't Edit rows'
      var rn = assistNum(inp.row, rows.length), row = rn > 0 ? rows[rn - 1] : null;
      var card = { id: id, kind: name, label: label, row: row, valid: true };
      if (name !== 'add_row' && !row) { lines.push(label + ': Claude named a row that isn’t there.'); return; }
      if (name === 'change_row') {
        var ch = inp.changes && typeof inp.changes === 'object' ? inp.changes : {}, keys = Object.keys(ch);
        if (!keys.length || keys.some(function (k) { return !ASSIST_FIELDS[k]; })) { lines.push(label + ': Claude named a box Ask Claude can’t change.'); return; }
        var after = Object.assign({}, row); keys.forEach(function (k) { after[ASSIST_FIELDS[k]] = str(ch[k]); }); after = rosEditRow(after);
        var diff = keys.map(function (k) { return ASSIST_FIELDS[k]; }).filter(function (f) { return str(after[f]) !== str(row[f]); });
        if (keys.some(function (k) { return str(ch[k]).trim() && !str(after[ASSIST_FIELDS[k]]); })) { lines.push(label + ': ' + assistLabel(row) + ' — a box Claude filled isn’t in a form the page takes (a clock is like 38:00, a time like 6:55 PM).'); return; }
        if (!diff.length) { lines.push(label + ': ' + assistLabel(row) + ' already says that.'); return; }
        card.set = {}; diff.forEach(function (f) { card.set[f] = after[f]; });
        card.words = assistLabel(row) + ' · ' + diff.map(function (f) { return ASSIST_WORDS[f] + ' ' + (str(row[f]) || (f === 'time' ? 'from the kickoff' : '—')) + ' → ' + (str(after[f]) || '—'); }).join(' · ');
      } else if (name === 'shorten_name') {
        var nm = fileText(inp.name).trim().slice(0, 120);
        if (!nm || nm.length >= str(row.seg).length) { lines.push(label + ': Claude’s name for ' + assistLabel(row) + ' isn’t shorter.'); return; }
        card.set = { seg: nm }; card.words = str(row.seg) + ' → ' + nm;
      } else if (name === 'set_row_file') {
        var fl = fileName(inp.file); if (fl === null) { lines.push(label + ': ' + (files.length ? 'Claude named a file this game doesn’t have.' : 'a template has no files: each game puts its own on.')); return; }
        if (fl === str(row.media)) { lines.push(label + ': ' + assistLabel(row) + ' already plays that.'); return; }
        card.set = { media: fl }; if (fl) card.set.plays = '';
        card.words = assistLabel(row) + ' · ' + (fl ? (str(row.media) ? str(row.media) + ' → ' : '') + fl : 'take ' + str(row.media) + ' off');
      } else if (name === 'remove_row') {
        card.words = assistLabel(row) + (row.section ? ' · ' + row.section : '');
      } else if (name === 'move_row') {
        var an = assistNum(inp.after, rows.length), ar = an > 0 ? rows[an - 1] : null;
        if (an < 0 || ar === row) { lines.push(label + ': Claude named a place that isn’t there.'); return; }
        card.afterRow = ar; card.words = assistLabel(row) + ' · ' + (ar ? 'after ' + assistLabel(ar) : 'to the top');
      } else if (name === 'add_row') {
        var bn = assistNum(inp.after, rows.length), br = bn > 0 ? rows[bn - 1] : null, nr = {};
        Object.keys(ASSIST_FIELDS).forEach(function (k) { if (inp[k] !== undefined) nr[ASSIST_FIELDS[k]] = str(inp[k]); });
        nr = rosEditRow(nr);
        if (bn < 0 || !nr.seg) { lines.push(label + ': Claude’s new row has no name or no place.'); return; }
        card.add = nr; card.afterRow = br; card.row = null;
        card.words = nr.seg + ' · ' + (br ? 'after ' + assistLabel(br) : 'first in ' + nr.section) + (nr.len ? ' · ' + nr.len : '');
      }
      cards.push(card);
    });
    return { cards: cards, lines: lines };
  }
  /** Apply one card to the draft's rows: returns { rows, undo } (a new list; a changed row keeps being the same object, so the page can mark it), or
   * null when the card's row is no longer in the draft. undo is what assistUndo needs. */
  function assistApply(rows, card) {
    rows = (rows || []).slice(); if (!card) return null;
    var at = card.row ? rows.indexOf(card.row) : -1, undo = { kind: card.kind };
    if (card.kind !== 'add_row' && at < 0) return null;
    if (card.set) { undo.row = card.row; undo.was = {}; Object.keys(card.set).forEach(function (f) { undo.was[f] = card.row[f]; card.row[f] = card.set[f]; }); return { rows: rows, undo: undo }; }
    if (card.kind === 'remove_row') { rows.splice(at, 1); undo.row = card.row; undo.at = at; return { rows: rows, undo: undo }; }
    var place = function (obj, after, sec) {
      if (after) { var k = rows.indexOf(after); if (k < 0) return false; rows.splice(k + 1, 0, obj); return true; }
      var first = -1; rows.forEach(function (r, i) { if (first < 0 && sec && r.section === sec) first = i; });
      rows.splice(first < 0 ? (sec ? rows.length : 0) : first, 0, obj); return true;
    };
    if (card.kind === 'move_row') {
      if (card.afterRow && rows.indexOf(card.afterRow) < 0) return null;
      rows.splice(at, 1); undo.row = card.row; undo.at = at; undo.section = card.row.section;
      if (card.afterRow) card.row.section = card.afterRow.section;
      place(card.row, card.afterRow, ''); return { rows: rows, undo: undo };
    }
    if (card.kind === 'add_row') {
      if (card.afterRow && rows.indexOf(card.afterRow) < 0) return null;
      var nr = Object.assign({}, card.add); if (card.afterRow && !card.add.section) nr.section = card.afterRow.section;
      place(nr, card.afterRow, nr.section); undo.row = nr; return { rows: rows, undo: undo };
    }
    return null;
  }
  /** Undo one applied card: the rows as they were for that card (other cards stay as they are). */
  function assistUndo(rows, undo) {
    rows = (rows || []).slice(); if (!undo || !undo.row) return rows;
    var at = rows.indexOf(undo.row);
    if (undo.was) { Object.keys(undo.was).forEach(function (f) { undo.row[f] = undo.was[f]; }); return rows; }
    if (undo.kind === 'add_row') { if (at >= 0) rows.splice(at, 1); return rows; }
    if (undo.kind === 'remove_row') { if (at < 0) rows.splice(Math.min(undo.at, rows.length), 0, undo.row); return rows; }
    if (undo.kind === 'move_row') { if (at >= 0) rows.splice(at, 1); undo.row.section = undo.section; rows.splice(Math.min(undo.at, rows.length), 0, undo.row); return rows; }
    return rows;
  }
  /** The assistant's money this month (2902): { cap, used, left } from AI Log rows of feature `assist` only. */
  function assistCapLeft(logRows, S, now) {
    var cap = aiOptions(S).assistCap, mo = str(now).slice(0, 7), used = 0;
    (logRows || []).forEach(function (r) { if (str(r.Feature) === 'assist' && str(r.When).slice(0, 7) === mo) used += +r.Cost || 0; });
    used = Math.round(used * 10000) / 10000;
    return { cap: cap, used: used, left: Math.max(0, Math.round((cap - used) * 10000) / 10000) };
  }
  /* ---- R-147 part 2 (2893, 2896–2898): Ask Claude on the game's Files and run of show tab. Four more of the app's own actions (ASSIST_FILE_TOOLS):
   * open a window he already uses (Import media and scripts…, Ad copy…, Make rundown with AI…: an Open it card), set when a file plays, check the
   * script's times, make the PDF. Still needs (assistNeeds) comes from the app's own checks and is worked out again on every draw, so an item
   * ticks when its check clears (assistNeedsView), never on Claude's say-so; an Open it card says what changed when its window closes
   * (assistChanged, from Still needs before and after). Row changes on this tab open Edit rows with the change in its draft (rowIdx). */
  var ASSIST_WINDOWS = { import_media: 'Import media and scripts…', ad_copy: 'Ad copy…', rundown_ai: 'Make rundown with AI…' };
  var ASSIST_EMPTY = { type: 'object', properties: {}, additionalProperties: false };
  var ASSIST_FILE_TOOLS = ASSIST_TOOLS.concat([
    { name: 'open_window', description: 'Prompt him to open one of the app\'s own windows, where he does the work himself: import_media (bring in the script, videos and ads from Drive or his computer), ad_copy (the words the PA reads for one ad: name the file in `file`, exactly as in FILES), rundown_ai (Claude reads the script and writes the rundown). It shows as an Open it card.',
      input_schema: { type: 'object', properties: { window: { type: 'string', enum: Object.keys(ASSIST_WINDOWS) }, file: { type: 'string', description: 'ad_copy only: the ad\'s file name from FILES' } }, required: ['window'], additionalProperties: false } },
    { name: 'set_when', description: 'Set when one of the game\'s media files plays in the night (its When): a row\'s segment, a quarter end like "End of Q1", "Halftime", or a clock like "Q2 5:00"; "" clears it. `file` is a name from FILES, exactly as written.',
      input_schema: { type: 'object', properties: { file: { type: 'string' }, when: { type: 'string' } }, required: ['file', 'when'], additionalProperties: false } },
    { name: 'check_script_times', description: 'The app reads the game\'s script (no AI) and checks each time it gives against the run of show; the differences show in the run of show\'s checks.', input_schema: ASSIST_EMPTY },
    { name: 'make_pdf', description: 'Save the run of show and make its PDF (and the ad copy) in Drive, as the Make PDF button does. Suggest it only when he asks for the PDF, or when STILL NEEDS has nothing left but the final PDF.', input_schema: ASSIST_EMPTY }
  ]);
  ASSIST_KINDS.open_window = 'Open it'; ASSIST_KINDS.set_when = 'When a file plays'; ASSIST_KINDS.check_script_times = 'Check the script’s times'; ASSIST_KINDS.make_pdf = 'Make the PDF';
  /* R-108 part 2 (3024; scope R-108 › Part 2): Claude names which fixed video a file is, as a card he applies: the same save as a Media check's Yes
   * (Video aliases, for every game, counted). Files tab only (Edit rows has set_row_file for this game). Never placed by itself (3020). */
  var ALIAS_KIND_WORDS = { band: 'band', cheer: 'cheer', team: 'team', none: 'none' };
  ASSIST_FILE_TOOLS.push({ name: 'remember_video', description: 'Teach the app which fixed video or graphic a game file is, for every game from now on (Video aliases): either `row`, the name of the run of show row it plays on (a segment from ROWS, exactly as written), or `kind`: band (the home band or walk-on video), cheer (the cheer video), team (the team, hype or intro video) or none (not one of these). Give `row` or `kind`, never both. `file` is a name from FILES, exactly as written.',
    input_schema: { type: 'object', properties: { file: { type: 'string' }, row: { type: 'string' }, kind: { type: 'string', enum: Object.keys(ALIAS_KIND_WORDS) } }, required: ['file'], additionalProperties: false } });
  ASSIST_KINDS.remember_video = 'Remember a video';
  var ASSIST_RULES_FILES = ASSIST_RULES
    .replace('He is looking at Edit rows: the run of show (rundown) of one game, or a school\'s run of show template, as a table of rows.', 'He is looking at one game\'s Files and run of show tab: its files, its Media checks and its run of show (rundown) as a list of rows.')
    .replace('only through the tools (add_row, change_row, move_row, remove_row, set_row_file, shorten_name).', 'only through the tools (add_row, change_row, move_row, remove_row, set_row_file, shorten_name, open_window, set_when, check_script_times, make_pdf, remember_video).') +
    '\n\nVIDEO ALIASES: each file in FILES says what it plays_on. When a video or graphic plays on "no row yet" and he asks where it goes or what it is, suggest remember_video with the row of ROWS it plays on, or its kind (band, cheer, team, none), only when its name, Plays as and length make it clear; otherwise ask him which row in one short question. It teaches the app for every game after this one, so the same file is found again by its words. You never see the video itself.' +
    '\n\nON THE FILES TAB: WHAT IS ON SCREEN NOW also lists STILL NEEDS: what the app\'s own checks say the game still needs. When he asks what is left, or how to get ready, say what STILL NEEDS lists and prompt him with open_window: import_media for the script, videos and ads; ad_copy (with the ad\'s file) for the words the PA reads; rundown_ai to have the rundown made from the script. He does that work in the window; the app ticks a need when its check clears, so never say something is done because you suggested it: only STILL NEEDS says what is done. Row changes open Edit rows with the change in it, where he saves. set_when changes when a media file plays. check_script_times needs a script on the game. make_pdf only when he asks for the PDF or STILL NEEDS has nothing left but the final PDF.';
  /** What the game still needs before the night (2896), from the app's own checks only: the script (no Script file and no rundown made from one),
   * each Media check that warns (not marked It's fine), the run of show's open checks, and the final PDF (none made of this version). Each with the
   * fix the panel offers: import_media, ad_copy (key), ros_checks, make_pdf, or the check's own (aliasRow / aliasFile, from its check). o: { now }. */
  /** R-108 part 2: where each of the game's files plays, as Claude reads it: { fileKey: 'Runout video, Halftime show' | 'a usual slot' | 'no row yet' }
   * (videos and graphics only; the play order the run of show prints, rosPlayOrder). */
  function assistPlaysOn(M, ev) {
    var R = gameRundown(M, ev), rd = R ? R.rd : { rows: [] }, po = rosPlayOrder(M, ev, rd), out = {};
    po.list.forEach(function (f) {
      if (f.playsAs && f.playsAs !== 'Video' && f.playsAs !== 'Graphic') return;
      var segs = []; (f.rows || []).forEach(function (i) { var n = str((rd.rows[i] || {}).seg).trim().slice(0, 120); if (n && segs.indexOf(n) < 0) segs.push(n); });  // bug-check: 120, as aliasGameRows keeps it, so Claude's row matches
      out[f.key] = segs.length ? segs.slice(0, 4).join(', ') : f.usual ? 'a usual slot' : 'no row yet';
    });
    return out;
  }
  function assistNeeds(M, ev, o) {
    o = o || {}; var out = [], now = str(o.now || M.now).slice(0, 16);
    if (!ev || ev.cancelled || ev.old || ev.independent || !isDate(ev.date) || eventOverAt(ev) <= now) return out;
    var R = gameRundown(M, ev), media = mediaFiles(M, ev), school = usualRosSchool(M, ev);
    if (!R && !media.length && !school) return out;  // the run of show strip isn't there either
    var files = eventFiles(M, ev), hidden = ev.hidden || [];
    var own = R && !R.usual ? R : null, fromScript = !!(own && !rundownFromUsual(own));
    if (!fromScript && !files.some(function (f) { return f.kind === 'Script'; })) out.push({ id: 'script', text: 'The script', why: 'No script on this game yet: Import media and scripts… brings it in.', fix: 'import_media' });
    mediaChecks(M, ev, { now: now }).forEach(function (c) {
      if (c.level !== 'warn' || hidden.indexOf('media:' + c.id) >= 0) return;
      out.push({ id: 'media:' + c.id, text: c.n === 1 ? (c.name || 'A file') + ': no file yet' : c.n === 2 ? 'Ad copy for ' + (c.name || 'a read') : c.text, why: c.text, fix: c.n === 1 ? 'import_media' : c.n === 2 && c.fileKey ? 'ad_copy' : '', key: c.fileKey || '', check: c });
    });
    if (R) {
      var D = runOfShow(M, ev, { now: now }), open = (D.checks || []).length;
      if (open) out.push({ id: 'ros-checks', text: plural(open, 'run of show check') + ' to look at', why: 'Places where the script and the run of show disagree, or a file is missing.', fix: 'ros_checks' });
      var made = files.filter(function (f) { return f.made && f.kind === 'Run of show'; });
      if (rosPdfLabel(made, D.version) !== 'Make PDF again') out.push({ id: 'pdf', text: 'The final PDF', why: made.length ? 'The run of show changed since its PDF was made.' : 'No PDF of the run of show yet.', fix: 'make_pdf' });
    }
    return out;
  }
  /** Still needs as the panel shows it: what is open now, then what was open earlier in this conversation and has cleared since (done: true, ticked).
   * seen: { id: text } of everything shown before (the page keeps it). */
  function assistNeedsView(seen, items) {
    var open = {}; (items || []).forEach(function (x) { open[x.id] = 1; });
    return (items || []).map(function (x) { return Object.assign({ done: false }, x); })
      .concat(Object.keys(seen || {}).filter(function (id) { return !open[id]; }).map(function (id) { return { id: id, text: str(seen[id]), done: true, fix: '' }; }));
  }
  /** What an Open it card says when its window closes (2897): from Still needs before and after (the app's checks, never Claude). */
  function assistChanged(before, after) {
    var b = {}, a = {}; (before || []).forEach(function (x) { b[x.id] = x.text; }); (after || []).forEach(function (x) { a[x.id] = x.text; });
    var cleared = Object.keys(b).filter(function (id) { return !a[id]; }).map(function (id) { return b[id]; });
    var added = Object.keys(a).filter(function (id) { return !b[id]; }).map(function (id) { return a[id]; });
    var moved = Object.keys(a).filter(function (id) { return b[id] && b[id] !== a[id]; }).map(function (id) { return a[id] + ' (was ' + b[id] + ')'; });  // bug-check: 3 checks → 1 is a change
    if (!cleared.length && !added.length && !moved.length) return 'You closed it without changing anything on the Still needs list. Its items are still open above.';
    return [cleared.length ? 'Done: ' + cleared.join('; ') + '.' : '', moved.length ? 'Now: ' + moved.join('; ') + '.' : '', added.length ? 'New in Still needs: ' + added.join('; ') + '.' : ''].filter(Boolean).join(' ');
  }
  /** R-147 part 3 (decision 2904): talk instead of typing. Chrome's own speech-to-text turns his voice into words (the audio goes to Google);
   * the words land in Ask Claude's box like typed text and he presses Send. voiceJoin: what he said goes after what is already in the box,
   * one space between, never past the box's 1000 characters. */
  var VOICE_BOX_MAX = 1000;
  function voiceJoin(box, said) {
    var a = str(box).replace(/\s+$/, ''), b = str(said).replace(/\s+/g, ' ').trim();
    return (b ? (a ? a + ' ' : '') + b : a).slice(0, VOICE_BOX_MAX);
  }
  /** What a speech error means for the mic button: hide = Chrome or the district blocked it (the button goes away until the app is opened
   * again); text = the message (empty: say nothing, e.g. he pressed the mic again to stop). */
  function voiceError(code) {
    code = str(code);
    if (code === 'not-allowed' || code === 'service-not-allowed') return { hide: true, text: 'Chrome or the district blocked the microphone here, so the mic button is hidden. Typing works as before.' };
    if (code === 'aborted') return { hide: false, text: '' };
    if (code === 'no-speech') return { hide: false, text: 'Didn’t hear anything. Press the mic and speak, or type it.' };
    if (code === 'audio-capture') return { hide: false, text: 'No microphone found on this computer. Type it instead.' };
    if (code === 'network') return { hide: false, text: 'Chrome couldn’t reach Google to turn your voice into words. Try again, or type it.' };
    return { hide: false, text: 'The mic stopped' + (code ? ' (' + code + ')' : '') + '. Try again, or type it.' };
  }
  /** The Files tab's cards (part 2): the row cards as in Edit rows, with each row's place (rowIdx, afterIdx) so Apply can open Edit rows with the
   * change in its own draft; and the four new kinds. o: { files: media file names, media: [{ key, name, when }], scripts, rundown, version,
   * videos: aliasGameFiles, aliasRows: aliasGameRows, aliases: videoNames (R-108 part 2's remember_video) }. */
  function assistFileCards(toolUses, rowsAtSend, o) {
    o = o || {}; var rows = rowsAtSend || [], media = o.media || [], cards = [], lines = [];
    var byName = function (v) { v = str(v).trim().toLowerCase(); return v ? media.filter(function (f) { return str(f.name).toLowerCase() === v; })[0] || null : null; };
    var rowUses = [], rowAt = {};
    (toolUses || []).forEach(function (t, i) { var nm = str(t && t.name); if (!ASSIST_KINDS[nm] || ASSIST_TOOLS.some(function (x) { return x.name === nm; })) { rowAt[i] = rowUses.length; rowUses.push(t); } });
    var R = assistCards(rowUses, rows, { files: o.files }), ri = 0;
    (toolUses || []).forEach(function (t, i) {
      var name = str(t && t.name), inp = t && t.input && typeof t.input === 'object' ? t.input : {}, id = str(t && t.id), label = ASSIST_KINDS[name];
      if (rowAt[i] !== undefined) {
        var k = R.cards.filter(function (c) { return c.id === id; })[0];
        if (k) { k.rowIdx = k.row ? rows.indexOf(k.row) : -1; k.afterIdx = k.afterRow ? rows.indexOf(k.afterRow) : -1; k.inRows = true; cards.push(k); }
        else lines.push(R.lines[ri++] || 'Claude asked for something Ask Claude can’t do here.');
        return;
      }
      var card = { id: id, kind: name, label: label, valid: true };
      if (name === 'open_window') {
        var w = str(inp.window); if (!ASSIST_WINDOWS[w]) { lines.push('Claude asked for a window the app doesn’t have.'); return; }
        var f = w === 'ad_copy' ? byName(inp.file) : null;
        if (w === 'ad_copy' && !f) { lines.push('Ad copy…: Claude named a file this game doesn’t have.'); return; }
        card.open = { window: w, key: f ? f.key : '' }; card.words = ASSIST_WINDOWS[w] + (f ? ' · ' + f.name : '');
      } else if (name === 'set_when') {
        var g = byName(inp.file); if (!g) { lines.push(label + ': Claude named a file this game doesn’t have.'); return; }
        if (typeof inp.when !== 'string') { lines.push(label + ': Claude’s time for ' + g.name + ' isn’t words.'); return; }  // bug-check: never "[object Object]"
        var wv = fileText(inp.when).trim().slice(0, 80);
        if (wv === str(g.when).trim()) { lines.push(label + ': ' + g.name + ' already plays ' + (wv || 'with no time') + '.'); return; }
        card.setWhen = { key: g.key, name: g.name, when: wv, was: str(g.when) }; card.words = g.name + ' · Plays ' + (str(g.when) || 'when?') + ' → ' + (wv || 'no time');
      } else if (name === 'check_script_times') {
        if (!o.scripts) { lines.push(label + ': this game has no script for the app to read.'); return; }
        card.words = 'The app reads the script (no AI) and checks each time against the run of show.';
      } else if (name === 'make_pdf') {
        if (!o.rundown) { lines.push(label + ': this game has no run of show to make a PDF of yet.'); return; }
        card.words = 'Saves the run of show' + (o.version ? ' (' + o.version + ')' : '') + ' and makes its PDF in Drive, as Make PDF does.';
      } else if (name === 'remember_video') {  // R-108 part 2: the same entry a Media check's Yes saves (aliasPut), for every game
        var vf = (o.videos || []).filter(function (x) { return str(x.name).toLowerCase() === str(inp.file).trim().toLowerCase(); })[0];
        if (!vf) { lines.push(label + ': Claude named a file that isn’t one of this game’s videos or graphics.'); return; }
        var given = function (v) { return v !== undefined && v !== null && !(typeof v === 'string' && !v.trim()); };  // bug-check: a non-string row beside a kind is still both
        var hasRow = given(inp.row), hasKind = given(inp.kind);
        if (hasRow === hasKind || (hasRow && typeof inp.row !== 'string') || (hasKind && typeof inp.kind !== 'string')) { lines.push(label + ': Claude has to say either the row ' + vf.name + ' plays on or what it is. Ask again.'); return; }
        var entry = { words: aliasWordsFor(vf.name) };
        if (hasRow) {
          var rk = aliasRowKey(inp.row), rn = (o.aliasRows || []).filter(function (n) { return aliasRowKey(n) === rk; })[0];
          if (!rn) { lines.push(label + ': Claude named a row that isn’t on this game’s run of show.'); return; }
          entry.row = rn;
        } else {
          var kk = str(inp.kind).trim(), kl = VIDEO_NAME_KINDS.filter(function (x) { return x[0] === kk; })[0];
          if (!kl) { lines.push(label + ': Claude gave a kind of video the app doesn’t have.'); return; }
          entry.kind = kk;
        }
        var ww = importText(entry.words).trim();
        var known = (o.aliases || []).some(function (y) { return importText(y.words).trim() === ww && (entry.row ? !!y.row && aliasRowKey(y.row) === aliasRowKey(entry.row) : !y.row && y.kind === entry.kind); });
        if (known) { lines.push('Video aliases already ' + (entry.row ? 'plays “' + entry.words + '” on ' + entry.row : 'knows “' + entry.words + '”') + '.'); return; }
        var kindWord = entry.kind ? (VIDEO_NAME_KINDS.filter(function (x) { return x[0] === entry.kind; })[0] || ['', entry.kind])[1] : '';
        card.remember = { key: vf.key, name: vf.name, words: entry.words, row: entry.row || '', kind: entry.kind || '', pick: entry.row ? 'row:' + entry.row : 'kind:' + entry.kind };
        card.words = vf.name + ' · ' + (entry.row ? 'plays on ' + entry.row : (entry.kind === 'none' ? 'is ' + kindWord.toLowerCase() : 'is the ' + kindWord)) + ' on every game (Video aliases remembers “' + entry.words + '”)';
      } else { lines.push('Claude asked for something Ask Claude can’t do here.'); return; }
      cards.push(card);
    });
    return { cards: cards, lines: lines };
  }

  /* ------------------------------------------------------------------ R-166 part 3 (decisions 2944–2948; docs/roadmap/scopes/R-166.md): Claude and training.
   * Draft the deck: one structured call (trainDeck) from a session's agenda (never Leads), its materials' text and its notes (never a note on
   * a student); the answer becomes Edit slides' draft (trainDeckDraft), nothing saved until Save. Draft next year's training: after the
   * roll-over (Settings › Training Draft: <year> = due) Claude reads next year's copy of the plan and this year's notes and proposes changes
   * through tools (TRAIN_YEAR_TOOLS), at most TRAIN_YEAR_STEPS calls a press; the server answers each tool use from a copy it keeps
   * (trainYearStep) and never saves; every change is a card he applies (trainYearApply: one change, one Undo) or skips. */
  var TRAIN_DRAFT_PREFIX = 'Training Draft: ', TRAIN_YEAR_STEPS = 8, TRAIN_ASK_OVER = 3, TRAIN_DECK_MAX = 30, TRAIN_NOTES_MAX = 60;
  var TRAIN_GROUPS = ['Add', 'Cut', 'Move', 'More time', 'Less time', 'Change'];
  var TRAIN_DECK_SCHEMA = { type: 'object', additionalProperties: false, required: ['slides', 'note'], properties: {
    slides: { type: 'array', items: { type: 'object', additionalProperties: false, required: ['layout', 'title', 'points', 'notes'], properties: {
      layout: { type: 'string', enum: ['Title', 'Points', 'Picture'] }, title: { type: 'string' }, points: { type: 'array', items: { type: 'string' } }, notes: { type: 'string' } } } },
    note: { type: 'string' } } };
  var TRAIN_DECK_RULES = [
    'You write the slides a high-school broadcast teacher presents while training his student film crew (the PiRaiders: football, marching contests, track meets and other events, filmed and streamed by students).',
    'You get one training session: its name, its agenda (times, minutes, what is taught), the text of its materials and his notes from earlier sessions. Write the deck he presents for that session.',
    'Rules:',
    '- The first slide is a Title slide: the session\'s name as the heading and at most one short line under it.',
    '- Then one slide per idea, in the order the agenda teaches it. Points slides have 2 to 6 points; a Picture slide has at most 3 points and stands for a photo or diagram he adds himself.',
    '- Use a Picture slide where a photo of the gear, a screen or the venue would teach better than words; its notes say what picture to add ("Photo: the tripod plate, top view").',
    '- A point is a short phrase a student reads in two seconds: at most 10 words, no full stop at the end, no numbering.',
    '- Speaker notes are for him: what to say, demonstrate or ask, two to four short sentences. Never a student\'s name.',
    '- Use only what the agenda, the materials and the notes say. Do not invent rules, numbers, gear models or times.',
    '- Write "Student" wherever a person\'s name would go. Never include a phone number, an email address or a link.',
    '- At most 30 slides. Keep the words plain: they are teenagers on their first crew.',
    '- note: one sentence for him on what you left out or could not read (empty when nothing).'
  ].join('\n');
  /** A plan's session as Claude reads it (deck or year): its agenda without Leads (2938), its materials' titles, its slides' headings, its
   * notes without a note on a student, emails, phones or links (checkinClean). Keys in brackets only when keys is true (the year's tools). */
  function trainSendText(s, notes, keys) {
    if (!s) return '';
    var k = function (x) { return keys ? '[' + x.key + '] ' : ''; }, out = [];
    out.push('SESSION ' + k(s) + (s.n ? s.n + ' · ' : '') + str(s.name) + (s.tags && s.tags.length ? ' (tags: ' + s.tags.map(function (g) { return '#' + g; }).join(' ') + ')' : '') + (s.minutes ? ' — ' + s.minutes + ' min' : ''));
    out.push('  Agenda:' + (s.agenda && s.agenda.length ? '' : ' none'));
    (s.agenda || []).forEach(function (x) {
      out.push('   ' + k(x) + [x.time, x.minutes ? x.minutes + ' min' : '', x.title].filter(Boolean).join(' · ') + (x.body ? ' — ' + checkinClean(x.body).replace(/\s+/g, ' ') : '') + (x.notes ? ' (' + checkinClean(x.notes).replace(/\s+/g, ' ') + ')' : ''));
    });
    if (s.materials && s.materials.length) out.push('  Materials: ' + s.materials.map(function (x) { return k(x) + (x.title || 'a file'); }).join('; '));
    if (keys && s.slides && s.slides.length) {
      out.push('  Slides:');
      s.slides.forEach(function (x) { var v = trainingSlide(x); out.push('   ' + k(x) + v.layout + ': ' + (v.title || 'Untitled') + (v.points.length ? ' — ' + v.points.join(' / ') : '')); });
    }
    var ns = (notes || []).filter(function (n) { return !n.studentKey && str(n.text).trim(); }).slice(0, TRAIN_NOTES_MAX);
    if (ns.length) { out.push('  His notes (newest first):'); ns.forEach(function (n) { out.push('   - ' + checkinClean(n.text).replace(/\s+/g, ' ').slice(0, 600)); }); }
    return trainClean(out.join('\n'));
  }
  /** Emails, phone numbers, links and @handles out of every line (checkinClean's rule), the lines and their indent kept: everything the
   * training features send to Claude or take back from it (bug-check: a material's text, a title, Claude's answer). */
  function trainClean(t) {
    return str(t).replace(/\r\n?/g, '\n').split('\n').map(function (l) { var m = /^\s*/.exec(l)[0]; return l.trim() ? m + checkinClean(l) : ''; }).join('\n');
  }
  /** What a deck draft sends, in counts (the window says what goes): agenda rows, materials, notes (on a student: never sent). */
  function trainSendCounts(s, notes) {
    var ns = (notes || []).filter(function (n) { return !n.studentKey && str(n.text).trim(); });
    return { agenda: s ? s.agenda.length : 0, materials: s ? s.materials.length : 0, notes: Math.min(ns.length, TRAIN_NOTES_MAX), studentNotes: (notes || []).length - ns.length };
  }
  /** Claude's deck → Edit slides' draft: [{ key, layout, title, body, picture, notes }]. Points are cut to the layout's most (trainingSlide);
   * keys of the session's saved slides are reused in order (Save patches them, removes the rest); a Picture slide keeps a saved picture,
   * in order, or none (2944: pictures never go to Claude, so a drafted Picture slide waits for his). */
  function trainDeckDraft(data, old) {
    old = old || [];
    var pics = old.map(function (x) { return str(x.picture).trim(); }).filter(Boolean), keys = old.map(function (x) { return x.key; });
    var list = data && Array.isArray(data.slides) ? data.slides : [];
    return list.filter(function (x) { return x && typeof x === 'object'; }).slice(0, TRAIN_DECK_MAX).map(function (x) {
      var lay = SLIDE_LAYOUTS.indexOf(str(x.layout)) >= 0 ? str(x.layout) : 'Points';
      var pts = (Array.isArray(x.points) ? x.points : []).map(function (p) { return str(p).replace(/\s+/g, ' ').trim().slice(0, 200); }).filter(Boolean).slice(0, SLIDE_MAX[lay]);
      return { key: keys.shift() || '', layout: lay, title: str(x.title).replace(/\s+/g, ' ').trim().slice(0, 200), body: pts.join('\n'), picture: lay === 'Picture' ? (pics.shift() || '') : '', notes: str(x.notes).replace(/\r\n?/g, '\n').trim().slice(0, 2000) };
    }).filter(function (x) { return x.title || x.body; });
  }

  /* ---- Draft next year's training (2946–2948) */
  var TY_REASON = { type: 'string', description: 'Why, in one short sentence he reads on the card (from his notes or the plan).' };
  var TY_KEY = function (what) { return { type: 'string', description: what }; };
  var TRAIN_YEAR_TOOLS = [
    { name: 'add_session', description: 'Add a session (a topic he teaches) to next year\'s plan.', input_schema: { type: 'object', additionalProperties: false, required: ['name', 'after', 'reason'], properties: {
      name: { type: 'string' }, after: TY_KEY('The key of the session it comes after; empty for first.'), reason: TY_REASON } } },
    { name: 'change_session', description: 'Rename a session.', input_schema: { type: 'object', additionalProperties: false, required: ['session', 'name', 'reason'], properties: {
      session: TY_KEY('The session\'s key.'), name: { type: 'string' }, reason: TY_REASON } } },
    { name: 'move_session', description: 'Move a session to another place in the plan.', input_schema: { type: 'object', additionalProperties: false, required: ['session', 'after', 'reason'], properties: {
      session: TY_KEY('The session\'s key.'), after: TY_KEY('The key of the session it goes after; empty for first.'), reason: TY_REASON } } },
    { name: 'remove_session', description: 'Cut a session, with its agenda, materials and slides.', input_schema: { type: 'object', additionalProperties: false, required: ['session', 'reason'], properties: {
      session: TY_KEY('The session\'s key.'), reason: TY_REASON } } },
    { name: 'add_item', description: 'Add an agenda row or a slide to a session.', input_schema: { type: 'object', additionalProperties: false, required: ['session', 'kind', 'title', 'after', 'reason'], properties: {
      session: TY_KEY('The session\'s key (or the NEW key add_session gave).'), kind: { type: 'string', enum: ['Agenda', 'Slide'] }, title: { type: 'string' },
      minutes: { type: 'integer', description: 'Agenda rows: how long.' }, time: { type: 'string', description: 'Agenda rows: when it starts, like 9:30.' },
      body: { type: 'string', description: 'Agenda rows: a short description. Slides: the points, one per line.' }, after: TY_KEY('The key of the row of the same kind it comes after; empty for first.'), reason: TY_REASON } } },
    { name: 'change_item', description: 'Change an agenda row (what, minutes, time, description).', input_schema: { type: 'object', additionalProperties: false, required: ['item', 'reason'], properties: {
      item: TY_KEY('The row\'s key.'), title: { type: 'string' }, minutes: { type: 'integer' }, time: { type: 'string' }, body: { type: 'string' }, reason: TY_REASON } } },
    { name: 'move_item', description: 'Move an agenda row, material or slide within its session.', input_schema: { type: 'object', additionalProperties: false, required: ['item', 'after', 'reason'], properties: {
      item: TY_KEY('The row\'s key.'), after: TY_KEY('The key of the row of the same kind it goes after; empty for first.'), reason: TY_REASON } } },
    { name: 'remove_item', description: 'Cut an agenda row, a material or a slide.', input_schema: { type: 'object', additionalProperties: false, required: ['item', 'reason'], properties: {
      item: TY_KEY('The row\'s key.'), reason: TY_REASON } } },
    { name: 'redraft_slide', description: 'Rewrite a slide\'s heading, points and speaker notes.', input_schema: { type: 'object', additionalProperties: false, required: ['item', 'title', 'points', 'reason'], properties: {
      item: TY_KEY('The slide\'s key.'), title: { type: 'string' }, points: { type: 'array', items: { type: 'string' } }, notes: { type: 'string' }, reason: TY_REASON } } }
  ];
  var TRAIN_YEAR_KINDS = {}; TRAIN_YEAR_TOOLS.forEach(function (t) { TRAIN_YEAR_KINDS[t.name] = 1; });
  var TRAIN_YEAR_RULES = [
    'You help a high-school broadcast teacher plan next school year\'s training for his student film crew (the PiRaiders: football, marching contests, track meets and other events, filmed and streamed by students).',
    'You get next year\'s training plan (a copy of this year\'s: sessions, their agenda rows, materials and slides, each with its key in [brackets]) and the notes he wrote during this year\'s training.',
    'Propose changes for next year with the tools: add, cut or move a session; add, change, move or cut an agenda row or a slide; give a row more or less time; rewrite a slide.',
    'Rules:',
    '- Every change needs a reason he can check: point to what his notes say ("Notes: students ran out of time on replay") or to the plan itself. No reason, no change.',
    '- Change only what his notes or the plan give a reason for. A plan that worked stays as it is: an empty answer is fine.',
    '- Use the keys exactly as written. A session you add gets a NEW key in the tool result: use it to add rows to that session.',
    '- Make all your changes with tools in as few turns as you can (several tool calls in one turn are fine), then stop with a short summary of what you proposed.',
    '- Never a student\'s name (write "Student"), a phone number, an email address or a link. Do not invent gear models, rules or dates.',
    '- Minutes are whole minutes, 5 to 240 for an agenda row. Slides have at most 6 points of at most 10 words.',
    '- He applies or skips each change himself; nothing changes until he does.'
  ].join('\n');
  /** The plan Claude reads, as a plain copy it can change: [{ key, n, name, tags, agenda, materials, slides }] (trainingPlan's fields). */
  function trainYearCopy(plan) {
    return (plan || []).map(function (s) {
      var c = function (l) { return (l || []).map(function (x) { return Object.assign({}, x); }); };
      return { key: s.key, n: s.n, name: s.name, tags: (s.tags || []).slice(), agenda: c(s.agenda), materials: c(s.materials), slides: c(s.slides), minutes: s.minutes };
    });
  }
  function tyFind(V, key) {
    for (var i = 0; i < V.length; i++) {
      var s = V[i]; if (s.key === key) return { s: s, i: i };
      var lists = [['Agenda', s.agenda], ['Material', s.materials], ['Slide', s.slides]];
      for (var j = 0; j < lists.length; j++) for (var k = 0; k < lists[j][1].length; k++) if (lists[j][1][k].key === key) return { s: s, i: i, kind: lists[j][0], list: lists[j][1], x: lists[j][1][k], at: k };
    }
    return null;
  }
  var tyList = function (s, kind) { return kind === 'Slide' ? s.slides : kind === 'Material' ? s.materials : s.agenda; };
  var tyMin = function (v) { var m = Math.round(num(v) || 0); return m > 0 ? Math.min(m, 600) : 0; };
  var tyTxt = function (v, n) { return str(v).replace(/\s+/g, ' ').trim().slice(0, n || 200); };
  /** One tool use on the copy V (changed in place, so the next step sees it). n = how many sessions were added so far (NEW1, NEW2…).
   * → { result: the tool_result text, card: { id, tool, group, what, why, input } or null when it can't be done }. */
  function trainYearStep(V, use, n) {
    use = use || {}; var t = str(use.name), p = use.input && typeof use.input === 'object' && !Array.isArray(use.input) ? use.input : {};
    var why = tyTxt(p.reason, 300), card = function (group, what, input) { return { id: str(use.id), tool: t, group: group, what: what, why: why, input: input }; };
    var bad = function (msg) { return { result: 'Not done: ' + msg, card: null }; };
    var after = function (list, key) { if (!str(key)) return 0; for (var i = 0; i < list.length; i++) if (list[i].key === str(key)) return i + 1; return -1; };
    var place = function (list, x, key) { var a = after(list, key); if (a < 0) return false; list.splice(a, 0, x); return true; };
    var prevName = function (list, key) { var a = after(list, key); return a > 0 ? list[a - 1] : null; };
    if (t === 'add_session') {
      var name = tyTxt(p.name, 120); if (!name) return bad('a session needs a name.');
      var ns = { key: 'NEW' + (n + 1), name: name, tags: [], agenda: [], materials: [], slides: [], minutes: 0, made: true }, pv = prevName(V, p.after);
      if (!place(V, ns, p.after)) return bad('there is no session ' + str(p.after) + '.');
      return { result: 'Added as ' + ns.key + '.', card: card('Add', 'Add a session: ' + name + (pv ? ', after ' + pv.name : ', first'), { name: name, after: str(p.after) }), made: ns.key };
    }
    var f = tyFind(V, str(p.session || p.item));
    if (!f) return bad('there is no ' + (p.session !== undefined ? 'session ' : 'row ') + str(p.session || p.item) + '.');
    if (t === 'change_session' || t === 'move_session' || t === 'remove_session') {
      if (f.x) return bad(str(p.session) + ' is a row, not a session.');
      var s = f.s;
      if (t === 'change_session') { var nm = tyTxt(p.name, 120); if (!nm || nm === s.name) return bad('no new name.'); var was = s.name; s.name = nm; return { result: 'Renamed.', card: card('Change', 'Rename the session ' + was + ' to ' + nm, { session: s.key, name: nm }) }; }
      if (t === 'remove_session') { V.splice(f.i, 1); return { result: 'Cut.', card: card('Cut', 'Cut the session ' + s.name + ' (' + [s.agenda.length ? plural(s.agenda.length, 'agenda row') : '', s.materials.length ? plural(s.materials.length, 'material') : '', s.slides.length ? plural(s.slides.length, 'slide') : ''].filter(Boolean).join(', ') + ')', { session: s.key }) }; }
      V.splice(f.i, 1); var pm = prevName(V, p.after);
      if (str(p.after) === s.key || !place(V, s, p.after)) { V.splice(f.i, 0, s); return bad('there is no session ' + str(p.after) + ' to move it after.'); }
      return { result: 'Moved.', card: card('Move', 'Move the session ' + s.name + (pm ? ' after ' + pm.name : ' to the start'), { session: s.key, after: str(p.after) }) };
    }
    if (t === 'add_item') {
      if (f.x) return bad(str(p.session) + ' is a row, not a session.');
      var kind = str(p.kind) === 'Slide' ? 'Slide' : 'Agenda', title = tyTxt(p.title, 200); if (!title) return bad('a row needs a title.');
      var x = { key: 'NEWROW', kind: kind, title: title, minutes: kind === 'Agenda' ? tyMin(p.minutes) : 0, time: kind === 'Agenda' ? trainingTime(p.time) : '', body: str(p.body).replace(/\r\n?/g, '\n').trim().slice(0, 2000), made: true }, l = tyList(f.s, kind), pa = prevName(l, p.after);
      if (!place(l, x, p.after)) return bad('there is no row ' + str(p.after) + ' of that kind in ' + f.s.name + '.');
      return { result: 'Added.', card: card('Add', (kind === 'Slide' ? 'Add a slide to ' : 'Add an agenda row to ') + f.s.name + ': ' + title + (x.minutes ? ' (' + x.minutes + ' min)' : '') + (pa ? ', after ' + (pa.title || 'Untitled') : ', first'),
        { session: f.s.key, kind: kind, title: title, minutes: x.minutes, time: x.time, body: x.body, after: str(p.after) }) };
    }
    if (!f.x) return bad(str(p.item) + ' is a session, not a row.');
    var it = f.x, label = (it.title || 'Untitled') + ' in ' + f.s.name;
    if (t === 'remove_item') { f.list.splice(f.at, 1); return { result: 'Cut.', card: card('Cut', 'Cut ' + (f.kind === 'Slide' ? 'the slide ' : f.kind === 'Material' ? 'the material ' : 'the agenda row ') + label, { item: it.key }) }; }
    if (t === 'move_item') {
      f.list.splice(f.at, 1); var pi = prevName(f.list, p.after);
      if (str(p.after) === it.key || !place(f.list, it, p.after)) { f.list.splice(f.at, 0, it); return bad('there is no row ' + str(p.after) + ' of that kind in ' + f.s.name + ' to move it after.'); }
      return { result: 'Moved.', card: card('Move', 'Move ' + label + (pi ? ' after ' + (pi.title || 'Untitled') : ' to the start'), { item: it.key, after: str(p.after) }) };
    }
    if (t === 'redraft_slide') {
      if (f.kind !== 'Slide') return bad(str(p.item) + ' is not a slide.');
      var pts = (Array.isArray(p.points) ? p.points : []).map(function (q) { return tyTxt(q, 200); }).filter(Boolean).slice(0, 6), st = tyTxt(p.title, 200) || it.title;
      it.title = st; it.body = pts.join('\n'); if (p.notes !== undefined) it.notes = str(p.notes).trim().slice(0, 2000);
      return { result: 'Rewritten.', card: card('Change', 'Rewrite the slide ' + label + ': ' + st + (pts.length ? ' — ' + pts.join(' / ') : ''), { item: it.key, title: st, body: it.body, notes: p.notes === undefined ? null : it.notes }) };
    }
    if (t === 'change_item') {
      if (f.kind !== 'Agenda') return bad(str(p.item) + ' is not an agenda row.');
      var ch = {}, said = [];
      if (p.title !== undefined && tyTxt(p.title) && tyTxt(p.title) !== it.title) { ch.title = tyTxt(p.title); said.push('“' + ch.title + '”'); }
      if (p.minutes !== undefined && tyMin(p.minutes) && tyMin(p.minutes) !== it.minutes) { ch.minutes = tyMin(p.minutes); said.push((it.minutes ? it.minutes + ' → ' : '') + ch.minutes + ' min'); }
      if (p.time !== undefined && str(p.time).trim() && trainingTime(p.time) !== it.time) { ch.time = trainingTime(p.time); said.push('at ' + ch.time); }
      if (p.body !== undefined && str(p.body).trim() !== str(it.body)) { ch.body = str(p.body).replace(/\r\n?/g, '\n').trim().slice(0, 2000); said.push('a new description'); }
      if (!said.length) return bad('nothing to change.');
      var grp = ch.minutes && Object.keys(ch).length === 1 ? (ch.minutes > it.minutes ? 'More time' : 'Less time') : ch.minutes && ch.minutes > it.minutes ? 'More time' : ch.minutes ? 'Less time' : 'Change';
      Object.keys(ch).forEach(function (k) { it[k] = ch[k]; });
      return { result: 'Changed.', card: card(grp, 'Change the agenda row ' + label + ': ' + said.join(', '), Object.assign({ item: it.key }, ch)) };
    }
    return bad('unknown tool.');
  }
  /** A card applied to the real plan (this year's trainingPlan, as Store holds it now). made = { NEW1: real key } of sessions already added;
   * newKey(table) gives a fresh key. → { ops: [{ op: 'put' | 'patch' | 'del', table, key, row | patch }], made: the new session's key or '', err }. */
  function trainYearApply(plan, card, o) {
    o = o || {}; var made = o.made || {}, ops = [], S = 'Training Sessions', I = 'Training Items', p = card && card.input || {}, now = str(o.now).slice(0, 16), year = str(o.year);
    var real = function (k) { k = str(k); return /^NEW\d+$/.test(k) ? made[k] || '' : k; };
    var ses = function (k) { k = real(k); return plan.filter(function (s) { return s.key === k; })[0] || null; };
    var itemOf = function (k) { for (var i = 0; i < plan.length; i++) { var s = plan[i], l = s.agenda.concat(s.materials, s.slides); for (var j = 0; j < l.length; j++) if (l[j].key === k) return { s: s, x: l[j], list: tyList(s, l[j].kind) }; } return null; };
    var reorder = function (table, list, x, afterKey) {  // list without x, x put after afterKey ('' = first): Order patches for what changed (x's own too)
      var l = list.filter(function (y) { return y.key !== x.key; }), a = 0;
      if (str(afterKey)) { a = -1; l.forEach(function (y, i) { if (y.key === real(afterKey)) a = i + 1; }); if (a < 0) a = l.length; }
      l.splice(a, 0, x);
      l.forEach(function (y, i) { if (y.order !== i + 1) { if (y === x && x.fresh) x.row.Order = i + 1; else ops.push({ op: 'patch', table: table, key: y.key, patch: { Order: i + 1 } }); } });
    };
    var t = card && card.tool, missing = function (what) { return { ops: [], made: '', err: what }; };
    if (t === 'add_session') {
      var key = o.newKey(S), row = trainingSessionRow({ key: key, year: year, order: 1, name: p.name, eventKeys: [], tags: '', now: now }), x = { key: key, fresh: true, row: row };
      if (str(p.after) && !ses(p.after)) return missing(/^NEW/.test(str(p.after)) ? 'Apply the session it comes after first.' : 'The session it comes after is gone.');
      reorder(S, plan, x, p.after); ops.unshift({ op: 'put', table: S, key: key, row: row });
      return { ops: ops, made: key, err: '' };
    }
    if (t === 'change_session' || t === 'move_session' || t === 'remove_session') {
      var s = ses(p.session); if (!s) return missing(/^NEW/.test(str(p.session)) ? 'Apply “Add a session” first.' : 'That session is gone from the plan.');
      if (t === 'change_session') return { ops: [{ op: 'patch', table: S, key: s.key, patch: { Name: tyTxt(p.name, 120), 'Changed At': now } }], made: '', err: '' };
      if (t === 'remove_session') { s.agenda.concat(s.materials, s.slides).forEach(function (y) { ops.push({ op: 'del', table: I, key: y.key }); }); ops.push({ op: 'del', table: S, key: s.key }); return { ops: ops, made: '', err: '' }; }
      if (str(p.after) && !ses(p.after)) return missing('The session it goes after is gone.');
      reorder(S, plan, s, p.after); return { ops: ops, made: '', err: ops.length ? '' : 'It is already there.' };
    }
    if (t === 'add_item') {
      var ss = ses(p.session); if (!ss) return missing(/^NEW/.test(str(p.session)) ? 'Apply “Add a session” for it first.' : 'That session is gone from the plan.');
      var kind = p.kind === 'Slide' ? 'Slide' : 'Agenda', l = tyList(ss, kind);
      if (str(p.after) && !l.some(function (y) { return y.key === str(p.after); })) return missing('The row it comes after is gone. Add it yourself if you still want it.');  // bug-check: never a silent move to the end
      var ik = o.newKey(I);
      var irow = trainingItemRow({ key: ik, session: ss.key, kind: kind, order: 1, time: p.time, minutes: p.minutes, title: p.title, body: p.body, layout: kind === 'Slide' ? '' : '' }), xi = { key: ik, fresh: true, row: irow };
      reorder(I, l, xi, p.after);
      ops.unshift({ op: 'put', table: I, key: ik, row: irow });
      return { ops: ops, made: '', err: '' };
    }
    var f = itemOf(str(p.item)); if (!f) return missing('That row is gone from the plan.');
    if (t === 'remove_item') return { ops: [{ op: 'del', table: I, key: f.x.key }], made: '', err: '' };
    if (t === 'move_item') {
      if (str(p.after) && !f.list.some(function (y) { return y.key === str(p.after); })) return missing('The row it goes after is gone.');  // bug-check: never a silent move to the start
      reorder(I, f.list, f.x, p.after); return { ops: ops, made: '', err: ops.length ? '' : 'It is already there.' }; }
    var patch = {};
    if (t === 'redraft_slide') { patch.Title = tyTxt(p.title, 200); patch.Body = str(p.body).slice(0, 2000); if (p.notes !== null && p.notes !== undefined) patch.Notes = str(p.notes).slice(0, 2000); }
    if (t === 'change_item') {
      if (p.title !== undefined) patch.Title = tyTxt(p.title, 200);
      if (p.minutes !== undefined) patch.Minutes = tyMin(p.minutes) || '';
      if (p.time !== undefined) patch.Time = trainingTime(p.time);
      if (p.body !== undefined) patch.Body = str(p.body).slice(0, 2000);
    }
    if (!Object.keys(patch).length) return missing('Nothing to change.');
    return { ops: [{ op: 'patch', table: I, key: f.x.key, patch: patch }], made: '', err: '' };
  }
  /** The draft's state for a year (Settings › Training Draft: <year>): null (none), { state: 'due' }, { state: 'review', cards, done: { id: 'applied' | 'skipped' }, made, at, cost }
   * or { state: 'done' }. The roll-over writes "due"; the page writes the rest (a normal save, so Undo takes a card back with its change). */
  function trainDraftState(S, year) {
    var v = str((S || {})[TRAIN_DRAFT_PREFIX + year]).trim();
    if (!v) return null;
    if (v === 'due' || v === 'done') return { state: v };
    try { var o = JSON.parse(v); if (o && Array.isArray(o.cards)) return { state: 'review', cards: o.cards, done: o.done && typeof o.done === 'object' ? o.done : {}, made: o.made && typeof o.made === 'object' ? o.made : {}, at: str(o.at), cost: +o.cost || 0, summary: str(o.summary) }; } catch (e) { /* unreadable: start again */ }
    return { state: 'due' };
  }
  /** The setting's value for a review in progress (cards and what was done with them). */
  function trainDraftValue(st) { return JSON.stringify({ cards: st.cards || [], done: st.done || {}, made: st.made || {}, at: str(st.at), cost: +st.cost || 0, summary: str(st.summary).slice(0, 1500) }); }
  /** The cards in the review's groups, in TRAIN_GROUPS order: [{ group, cards }] (empty groups left out). */
  function trainDraftGroups(cards) {
    return TRAIN_GROUPS.map(function (g) { return { group: g, cards: (cards || []).filter(function (c) { return c.group === g; }) }; }).filter(function (g) { return g.cards.length; });
  }
  /** About what a press of Draft next year's training costs (the most it can: TRAIN_YEAR_STEPS calls, each re-reading the plan; the rules
   * cached). chars = the plan and notes text sent. → { dollars, ask } (ask: over TRAIN_ASK_OVER, 2948). */
  function trainYearEstimate(chars, model) {
    var m = AI_MODELS.filter(function (x) { return x[0] === model; })[0] || AI_MODELS[0], tin = Math.ceil((+chars || 0) / 4) + 3000, tout = 1500, steps = TRAIN_YEAR_STEPS;
    var d = steps * (tin * m[2] + tout * m[3]) / 1e6 + steps * (steps - 1) / 2 * tout * m[2] / 1e6;  // each step re-reads the earlier steps' tool uses
    d = Math.round(d * 100) / 100;
    return { dollars: d, ask: d > TRAIN_ASK_OVER };
  }

  /* ---- R-175 part 1 (row 24o, decisions 3369–3373; the proposal's 3280–3291): Report a bug. The page sends what he typed and what it saw;
   * the server cleans it with bugReportText before anything is saved (3285): emails, phones, numbers of 6+ digits and every student's or
   * applicant's name on file come out, so a report in PiRaiders › Bug reports carries no student's details. No Claude, no screenshot (3286). */
  var BUG_FOLDER = 'Bug reports', BUG_ERRORS = 5, BUG_LOG_MAX = 20, BUG_WHAT_MAX = 4000, BUG_EXPECT_MAX = 2000, BUG_ERR_MAX = 300;
  var BUG_RULE = '------------------------------------------------';
  /** Emails, phones and long numbers out of one text (lines kept). */
  function bugCleanBasic(t) {
    return str(t).replace(/\r\n?/g, '\n').replace(/[\u200B-\u200D\u2060\uFEFF\u00AD]/g, '')  // bug-check: no hidden characters splitting a name or a number
      .replace(/[A-Za-z0-9._%+\-]+@[A-Za-z0-9.\-]+\.[A-Za-z]{2,}/g, '[email]')
      .replace(/(\+?1[\s.\-]?)?\(?\d{3}\)?[\s.\-]?\d{3}[\s.\-]?\d{4}(?!\d)/g, '[phone]').replace(/(?<!\d)\d{3}[\s.\-]\d{4}(?!\d)/g, '[phone]')
      .replace(/(?<!\d)\d(?:[ ,]?\d){5,}(?!\d)/g, '[number]');  // bug-check: an ID typed with spaces or commas (1234 567, 1,234,567)
  }
  /** One name as a pattern: any case, an accent or none on each letter, an apostrophe of either kind, words split by spaces or a hyphen. */
  function bugNameRx(x) {
    var ACC = { a: 'aàáâãäå', e: 'eèéêë', i: 'iìíîï', o: 'oòóôõöø', u: 'uùúûü', n: 'nñ', c: 'cç', y: 'yýÿ' };
    x = x.normalize ? x.normalize('NFD').replace(/[\u0300-\u036f]/g, '') : x;
    return Array.from(x).map(function (ch) {
      var lo = ch.toLowerCase();
      if (ch === "'" || ch === '’' || ch === '‘') return "['’‘]";
      if (/[\s\-\u2010-\u2015]/.test(ch)) return '[\\s\\-\\u2010-\\u2015]+';  // bug-check: a space, a hyphen or a dash, either way round
      if (ACC[lo]) return '[' + ACC[lo] + ACC[lo].toUpperCase() + ']';
      return lo.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    }).join('');
  }
  /** Every student's name in texts → "Student n", the same student keeping the same number across all the texts (first seen = 1).
   * names = [{ first, last, nick }]: a full name (first or nick + last), or first + last initial ("Alex R." / "Alex R"), is a name;
   * a first name alone is not (it's too often a word). Returns the texts in the same order. */
  function bugCleanNames(texts, names) {
    var pats = [];
    (names || []).forEach(function (n, i) {
      var uniq = function (f, j, a) { return f.length >= 2 && a.indexOf(f) === j; };
      var firsts = [str(n.first), str(n.nick)].concat((n.nicks || []).map(str)).filter(uniq);
      var lasts = [str(n.last)].concat((n.lasts || []).map(str)).filter(function (x, j, a) { return x && a.indexOf(x) === j; });  // hunt Nov 15: n.nicks, n.lasts (bugNames)
      lasts.forEach(function (l) { firsts.forEach(function (f) {
        pats.push({ who: i, len: f.length + l.length + 1, re: new RegExp('(?<![\\p{L}\\p{N}])' + bugNameRx(f) + '\\s+' + bugNameRx(l) + '(?![\\p{L}\\p{N}])', 'giu') });
        pats.push({ who: i, len: f.length + l.length + 2, re: new RegExp('(?<![\\p{L}\\p{N}])' + bugNameRx(l) + ',?[\\s\\-\\u2010-\\u2015]+' + bugNameRx(f) + '(?![\\p{L}\\p{N}])', 'giu') });  // bug-check: "Rivera, Alex"
        pats.push({ who: i, len: f.length + 2, re: new RegExp('(?<![\\p{L}\\p{N}])' + bugNameRx(f) + '\\s+' + bugNameRx(l.charAt(0)) + '(?:\\.|(?![\\p{L}\\p{N}]))', 'giu') });
      }); });
    });
    var nums = {}, next = 1;
    return (texts || []).map(function (t) {
      t = str(t); if (t.normalize) t = t.normalize('NFC');
      if (!pats.length || !t) return t;
      var hits = [];
      pats.forEach(function (p) { p.re.lastIndex = 0; var m; while ((m = p.re.exec(t))) { if (!m[0]) { p.re.lastIndex++; continue; } hits.push({ at: m.index, end: m.index + m[0].length, who: p.who }); } });
      hits.sort(function (a, b) { return a.at - b.at || (b.end - b.at) - (a.end - a.at); });
      var out = '', pos = 0;
      hits.forEach(function (h) {
        if (h.at < pos) return;  // inside a longer name already taken
        if (!nums[h.who]) nums[h.who] = next++;
        out += t.slice(pos, h.at) + 'Student ' + nums[h.who]; pos = h.end;
      });
      return out + t.slice(pos);
    });
  }
  /** Hunt Nov 15 (URGENT): the names to clean, from the Students and Applicants tabs, the one list the server and the preview both use.
   * A student is found by the legal First Name and by the Scheduling Name's first part (its trailing last initial or last name taken off:
   * "Alex R." → "Alex", "Mia Torres" → "Mia"), because First Name (legal) is blank for most students (blank = use the Scheduling Name).
   * An applicant by First Name and Preferred Name. → [{ first, last, nick }] */
  function bugNames(db) {
    db = db || {};
    // bug-check: several forms each, so an odd Scheduling Name or a long last name still hides the full name ("Alex C" / "De La Cruz",
    // "Alex Rivera Jr", "Rivera-Gomez"); cleaning too much is the safe direction.
    var SUFFIX = /^(jr|sr|ii|iii|iv|v)\.?$/i;
    var nicksOf = function (s) {
      var sn = str(s['Scheduling Name']).trim(), l = str(s['Last Name']).trim(), out = [];
      if (!sn || sn === str(s['Student Key'])) return out;
      out.push(sn.split(/\s+/)[0]);  // the first word: "Alex (Al) R" → "Alex"
      var m = /^(.*\S)\s+[A-Za-zÀ-ɏ]\.?$/.exec(sn); if (m) out.push(m[1]);  // "Mary Kate R." → "Mary Kate"
      var k = sn.length - l.length; if (l && k > 1 && fold(sn.slice(k)) === fold(l) && /\s/.test(sn.charAt(k - 1))) out.push(sn.slice(0, k).trim());  // "Mary Kate Smith-Jones"
      out.push(sn);
      return out;
    };
    var lastsOf = function (l) {
      l = str(l).trim(); if (!l) return [];
      var words = l.split(/[\s\-‐-―]+/).filter(function (w) { return w && !SUFFIX.test(w); });
      return [l, words.join(' ')].concat(words.filter(function (w) { return w.length >= 3; }));  // "Rivera Jr." → "Rivera"; "De La Cruz" → "Cruz"
    };
    return (db.Students || []).filter(Boolean).map(function (s) { return { first: str(s['First Name']), last: str(s['Last Name']), nicks: nicksOf(s), lasts: lastsOf(s['Last Name']) }; })
      .concat((db.Applicants || []).filter(Boolean).map(function (a) { return { first: str(a['First Name']), last: str(a['Last Name']), nick: str(a['Preferred Name']), lasts: lastsOf(a['Last Name']) }; }));
  }
  /** "Chrome 157 on Windows" from a browser's user agent ('' when it can't tell). */
  function bugBrowser(ua) {
    ua = str(ua); if (!ua) return '';
    var b = /Edg\/(\d+)/.exec(ua) ? 'Edge ' + /Edg\/(\d+)/.exec(ua)[1] : /Firefox\/(\d+)/.exec(ua) ? 'Firefox ' + /Firefox\/(\d+)/.exec(ua)[1] :
      /Chrome\/(\d+)/.exec(ua) ? 'Chrome ' + /Chrome\/(\d+)/.exec(ua)[1] : /Version\/(\d+)[\d.]* .*Safari\//.exec(ua) ? 'Safari ' + /Version\/(\d+)/.exec(ua)[1] : '';
    var os = /CrOS/.test(ua) ? 'ChromeOS' : /Windows/.test(ua) ? 'Windows' : /iPhone|iPad/.test(ua) ? 'iOS' : /Android/.test(ua) ? 'Android' : /Mac OS X/.test(ua) ? 'Mac' : /Linux/.test(ua) ? 'Linux' : '';
    return b ? b + (os ? ' on ' + os : '') : os;
  }
  /** One line, no characters a file name can't hold. */
  function bugLine(t, max) { return str(t).replace(/[\r\n\t]+/g, ' ').replace(/[\\/:*?"<>|]/g, '-').replace(/\s+/g, ' ').trim().slice(0, max || 80); }
  /** The report's file name (3287): date, time and screen only, never an event or a student. when = 'YYYY-MM-DDTHH:MM…'. */
  function bugReportName(when, screen) {
    var w = str(when), d = w.slice(0, 10), hm = w.slice(11, 16).replace(':', '');
    return 'Bug report ' + d + ' ' + hm + (bugLine(screen) ? ' · ' + bugLine(screen) : '') + '.txt';
  }
  /** The report's text, cleaned (3285). r = { what, expected, urgent, screen, tab, version, layout, year, when, browser, errors: [{ at, kind, msg, fn }] },
   * names = the students' and applicants' names on file ([{ first, last, nick }]). → { name, text, what } (name = the file's, from the cleaned screen) (what = the cleaned What happened, for Copy). */
  function bugReportText(r, names) {
    r = r || {};
    var errs = (Array.isArray(r.errors) ? r.errors : []).slice(-BUG_ERRORS).reverse();
    var raw = [str(r.what).slice(0, BUG_WHAT_MAX), str(r.expected).slice(0, BUG_EXPECT_MAX), bugLine(r.screen), str(r.browser).slice(0, 60)].concat(errs.map(function (e) { return str(e && e.msg).replace(/\s+/g, ' ').slice(0, BUG_ERR_MAX); }));
    var clean = bugCleanNames(raw.map(bugCleanBasic), names);
    // bug-check: every field the page sends is cleaned or held to its shape (a changed page can't put a name in the file or its name)
    var screen = bugLine(clean[2]), tab = /^[a-z][a-z0-9:\-]{0,29}$/.test(str(r.tab)) ? str(r.tab) : '', ver = function (v) { v = str(v); return /^[0-9][0-9.\-]{0,19}$/.test(v) ? v : ''; };
    var one = function (t) { return t.replace(/\n/g, '\n  '); };
    var lines = ['Status: Sent', 'Urgent: ' + (r.urgent ? 'yes' : 'no'), 'What happened: ' + one(clean[0]), 'Expected: ' + (clean[1] ? one(clean[1]) : '(not given)'),
      'Screen: ' + (screen || '(not known)') + (tab ? ' (tab ' + tab + ')' : ''),
      'Version: ' + (ver(r.version) || '?') + (ver(r.layout) ? ' · Sheet layout ' + ver(r.layout) : '') + (ver(r.year) ? ' · school year ' + ver(r.year) : ''),
      'When: ' + str(r.when).slice(0, 16).replace('T', ' ') + ' Central', 'Browser: ' + (bugLine(clean[3], 60) || '(not known)'),
      'Recent errors (newest first, last ' + BUG_ERRORS + '):' + (errs.length ? '' : ' none')];
    errs.forEach(function (e, i) {
      var at = /T(\d\d:\d\d)/.exec(str(e && e.at)), fn = /^api[A-Za-z0-9]{1,40}$|^[a-z][A-Za-z0-9]{0,40}$/.test(str(e && e.fn)) ? str(e.fn) : '', kind = str(e && e.kind) === 'server' ? 'server call' + (fn ? ' ' + fn : '') : 'page';
      lines.push('  ' + (at ? at[1] + '  ' : '') + kind + ': ' + clean[4 + i]);
    });
    lines.push(BUG_RULE, '(Lane B writes below this line: "Queued as … on …", then "Fixed in x.y.z".)');
    return { name: bugReportName(r.when, screen), text: [bugReportName(r.when, screen).replace(/\.txt$/, ''), BUG_RULE].concat(lines).join('\n') + '\n', what: clean[0] };
  }
  /** The page's error log (3284): one more { at, kind, msg, fn } kept, the newest BUG_LOG_MAX only (in memory; never the browser's storage). */
  function bugLogPush(log, e) {
    var out = (Array.isArray(log) ? log : []).concat([{ at: str(e && e.at), kind: str(e && e.kind) === 'server' ? 'server' : 'page', msg: str(e && e.msg).slice(0, 500), fn: str(e && e.fn).slice(0, 60) }]);
    return out.length > BUG_LOG_MAX ? out.slice(out.length - BUG_LOG_MAX) : out;
  }

  /* ---- R-175 part 2 (row 24o; the proposal's 3290): Your reports. The loop writes one line under the report's last rule
   * ("Queued as serious on Nov 14", "Couldn't repeat it on Nov 15: …", "Fixed in 2.146.0"); the newest of them is the report's status. */
  var BUG_LIST_MAX = 20, BUG_SUMMARY_MAX = 60;
  /** One line of at most max characters, punctuation kept, "…" when cut (bugLine is for file names). */
  function bugShort(t, max) { t = str(t).replace(/\s+/g, ' ').trim(); return t.length > max ? t.slice(0, max - 1).trim() + '…' : t; }
  /** The report's status from its text: { kind: 'sent'|'queued'|'norepeat'|'fixed', label } (label = the loop's line, held to one short line). */
  function bugStatus(text) {
    var lines = str(text).replace(/\r\n?/g, '\n').split('\n'), cut = -1, i;
    for (i = 0; i < lines.length; i++) if (/^\(Lane B writes below this line/.test(lines[i].trim())) cut = i;  // only what the loop wrote counts
    var found = null; if (cut < 0) return { kind: 'sent', label: 'Sent' };  // bug-check: no loop line in the file, nothing the loop wrote
    for (i = cut + 1; i < lines.length; i++) {
      var t = lines[i].replace(/^[\s\-–•*]+/, '').trim(), m;
      if ((m = /^Fixed in\s+v?(\d+\.\d+\.\d+)\b/i.exec(t))) found = { kind: 'fixed', label: 'Fixed in ' + m[1] };
      else if (/^Couldn[’']?t repeat/i.test(t)) found = { kind: 'norepeat', label: bugShort(t, 2000) };
      else if (/^Queued as\b/i.test(t)) found = { kind: 'queued', label: bugShort(t, 2000) };
    }
    return found || { kind: 'sent', label: 'Sent' };
  }
  /** One row of Your reports from a report file: { when: 'YYYY-MM-DDTHH:MM', screen, what (its first 60 characters), urgent, status: bugStatus }.
   * The text is cleaned again (names = the students' and applicants' names on file), so a hand-edited file can't put a student's details on the page. */
  function bugReportRow(name, text, names) {
    var nm = /^Bug report (\d{4}-\d\d-\d\d) (\d\d)(\d\d)(?: · (.*?))?(?:\.txt)?$/.exec(str(name).trim()), t = str(text);
    var what = /^What happened: (.*)$/m.exec(t), urgent = /^Urgent: yes$/m.test(t);
    var st = bugStatus(t);
    // bug-check: clean the whole line first, then shorten (a name or an email cut in half would slip past the cleaning)
    var cleaned = bugCleanNames([bugCleanBasic(bugShort(what ? what[1] : '', 4000)), bugCleanBasic(nm && nm[4] || ''), bugCleanBasic(st.label)], names);
    return { when: nm ? nm[1] + 'T' + nm[2] + ':' + nm[3] : '', screen: bugShort(cleaned[1], 60), what: bugShort(cleaned[0], BUG_SUMMARY_MAX), urgent: urgent, status: { kind: st.kind, label: bugShort(cleaned[2], 120) } };
  }
  /** Your reports: newest first (by the date and time in the file's name), at most 20. rows = [{ name, text }]. */
  function bugReportRows(rows, names) {
    return (rows || []).filter(function (r) { return /^Bug report \d{4}-\d\d-\d\d \d{4}/.test(str(r && r.name)); })
      .map(function (r) { return bugReportRow(r.name, r.text, names); })
      .sort(function (a, b) { return a.when < b.when ? 1 : a.when > b.when ? -1 : 0; }).slice(0, BUG_LIST_MAX);
  }
  /* ---- R-94 part 3 (decisions 3497, 3498): Check with Claude on a board picture. On his press, Claude (Haiku, low) looks at ONE picture, drawn
   * at the board's size on the page, and lists small print, low contrast, something cut off and misspellings; it never changes the picture and
   * nothing is saved (one AI Log row, no content). Only a recurring button's picture or a sponsor's ad goes: never an event's own pictures (a senior
   * night holds students' faces and names) and never a video. boardLookRefuse is the one rule; the server checks it before anything is fetched. */
  var BOARD_LOOK_KINDS = [['small', 'Small print', 'no small print'], ['contrast', 'Low contrast', 'no low contrast'], ['cut', 'Cut off', 'nothing cut off'], ['spelling', 'Spelling', 'no spelling mistakes']];
  var BOARD_LOOK_RULES = [
    'You check one graphic before it is loaded on a high school\'s Daktronics video scoreboard (a stadium or gym board seen from the stands, often 30 to 100 metres away).',
    'You are told the board\'s size in pixels. The picture you see may be scaled down from that size: judge every size in the board\'s pixels.',
    'Report only these four kinds of problem, and only when you are fairly sure:',
    '1. small: words too small to read from the stands. As a rule of thumb, text whose capital letters are under about 4% of the board\'s height (about 43 pixels on a 1080-pixel-tall board) is hard to read; under 2.5% is unreadable. Name the words and say about how tall they are in the board\'s pixels.',
    '2. contrast: words or a logo that blend into what is behind them (grey on light grey, dark blue on black, thin letters over a busy photo). Name the words and the two colours.',
    '3. cut: something cut off at an edge of the picture: words, a logo, a face, a phone number or a web address that runs off the edge or touches it. Black bars at the sides or top are NOT a problem: the app adds them so the picture fits the board.',
    '4. spelling: a misspelled word, a doubled word or an obvious typo in the words you can read. Sponsor names, brand names and made-up words are not misspellings. Quote the word as it is and say what it should be.',
    'For each problem give: kind (small, contrast, cut or spelling), words (one plain sentence a teacher understands, no jargon), and where (top, bottom, left, right, centre, or a short phrase like "under the logo").',
    'If you find nothing of a kind, leave it out. If the picture has no problems, return an empty list. At most 8 problems, most important first.',
    'Never describe the people in the picture and never name anyone. Never suggest new wording for an ad beyond fixing a misspelling. Do not comment on taste, design style or colours you like.',
    'Write in plain American English. Keep each sentence under 30 words.'
  ].join('\n');
  var BOARD_LOOK_SCHEMA = { type: 'object', additionalProperties: false, required: ['findings'], properties: { findings: { type: 'array', items: { type: 'object', additionalProperties: false,
    required: ['kind', 'words', 'where'], properties: { kind: { type: 'string', enum: ['small', 'contrast', 'cut', 'spelling'] }, words: { type: 'string' }, where: { type: 'string' } } } } } };
  var BOARD_LOOK_MAX = 8;
  /** '' when this button's picture may go to Claude, else why not, in his words. from: 'season' (rows = the recurring button's Board Buttons row)
   * or 'event' (rows = the button's Event Files rows: each must carry the Sponsor Key of a sponsor on file). sponsors: the Sponsors' keys. */
  function boardLookRefuse(from, rows, sponsors) {
    rows = (rows || []).filter(function (r) { return r && typeof r === 'object'; });
    if (from !== 'season' && from !== 'event') return 'Only a sponsor’s ad or recurring media goes to Claude.';
    if (!rows.length) return 'There’s no picture on that media.';
    if (from === 'event') {
      var known = {}; (sponsors || []).forEach(function (k) { if (str(k)) known[str(k)] = 1; });
      if (rows.some(function (r) { return !known[str(r['Sponsor Key'])]; })) return 'Only a sponsor’s ad or recurring media goes to Claude: an event’s own pictures can show students.';
    }
    if (rows.length > 1) return 'Claude looks at one picture at a time, and this media has ' + rows.length + '.';
    var r = rows[0], info = picInfo(r), mime = info ? info.mime : '', name = str(r.Name);
    if (!str(r['Drive ID'])) return 'That media’s picture is a link, not a file in Google Drive.';
    if (/^video\//.test(mime) || /\.(mp4|mov|m4v|avi|webm|mkv)$/i.test(name)) return 'Claude doesn’t look at videos.';
    if (/presentation|slides|pdf/.test(mime) || /\.(pptx?|key|pdf)$/i.test(name)) return 'That’s a slide deck: make it pictures first (Slides to pictures…).';
    if (mime && BOARD_FIT_DRAWS.indexOf(mime) < 0) return 'That isn’t a picture Claude can read (JPG, PNG, GIF, WebP or BMP).';
    if (!mime && !/\.(jpe?g|png|gif|webp|bmp)$/i.test(name)) return 'The app doesn’t know yet that it’s a picture: open the display once so Google Drive says what it is, then try again.';
    return '';
  }
  /** The text that goes with the picture: the board's size and the button's name (names already scrubbed by the server). */
  function boardLookAsk(label, size) {
    return 'The board is ' + (size && size.w ? size.w + ' × ' + size.h + ' pixels' : 'of unknown size (judge by the picture itself)') + '. The button: ' + fileText(label).slice(0, 80) + '. Check this graphic.';
  }
  /** Claude's answer as the window shows it: { items: [{ kind, label, words, where }], clear (the kinds with nothing, as one sentence), text (Copy the notes) }. */
  function boardLookView(data, label) {
    var items = [], kinds = {};
    ((data && Array.isArray(data.findings)) ? data.findings : []).forEach(function (f) {
      var k = BOARD_LOOK_KINDS.filter(function (x) { return f && x[0] === f.kind; })[0], w = cleanText(fileText(f && f.words)).slice(0, 300);
      if (!k || !w || items.length >= BOARD_LOOK_MAX) return;
      kinds[k[0]] = 1; items.push({ kind: k[0], label: k[1], words: w, where: cleanText(fileText(f.where)).slice(0, 80) });
    });
    var none = BOARD_LOOK_KINDS.filter(function (x) { return !kinds[x[0]]; }).map(function (x) { return x[2]; });
    var clear = !none.length ? '' : !items.length ? 'Claude found nothing to fix: ' + none.join(', ') + '.' : 'Also checked: ' + none.join(', ') + '.';  // 5-second test: not "Nothing cut off found."
    var text = ['Claude’s look: ' + fileText(label)].concat(items.map(function (i) { return '- ' + i.label + ': ' + i.words + (i.where ? ' (' + i.where + ')' : ''); }), clear ? [clear] : []).join('\n');
    return { items: items, clear: clear, text: text };
  }
  /* R-22 part 3b (3479): Polish the words with Claude (Extras › Season in review › Edit the words…). Only the show's lines go, each
   * with its slide's id; the lines are numbers and the app's words (never a name the app put there), and every student's name is taken
   * out on the server before and after (aiScrubNames). Claude suggests; nothing changes until you press Use and Save the words. */
  var AI_SR_RULES = [
    'You polish the one-line captions of a high school broadcast crew\'s end-of-year awards show (slides read aloud at a banquet).',
    '- Each line goes under a big number or an award. Keep every number and fact exactly as given; never invent a number, a fact, a name or a quote.',
    '- Warm, proud and short: at most 140 characters, one sentence or two short ones, plain words a teacher would say. No hashtags, no emoji.',
    '- Students\' names may show as "Student"; keep "Student" as it is and never add a person\'s name.',
    '- Answer for each id you were given, with the same id. No line starts with =, +, - or @. Answer only in the form asked.'
  ].join('\n');
  var AI_SR_SCHEMA = { type: 'object', additionalProperties: false, required: ['lines'], properties: { lines: { type: 'array', items: { type: 'object', additionalProperties: false, required: ['id', 'line'], properties: { id: { type: 'string' }, line: { type: 'string' } } } } } };
  var AI_SR_MAX = 40;
  function srLineClean(t, n) { return fileText(str(t)).replace(/[\r\n\t]+/g, ' ').replace(/\s+/g, ' ').replace(/^[=+\-@\s]+/, '').trim().slice(0, n || 300); }
  /** What the page sends: [{ id, line }] → the same, cleaned (ids a slide's own, lines up to 300 characters, empty ones out, at most 40). */
  function seasonPolishAsk(lines) {
    var seen = {};
    return (Array.isArray(lines) ? lines : []).filter(function (x) { return x && typeof x === 'object'; }).map(function (x) { return { id: str(x.id).replace(/[^A-Za-z0-9_-]/g, '').slice(0, 40), line: srLineClean(x.line) }; })
      .filter(function (x) { if (!x.id || !x.line || seen[x.id]) return false; seen[x.id] = 1; return true; }).slice(0, AI_SR_MAX);
  }
  /** Claude's answer → { id: line } for the ids that were asked only; a line that comes back the same, empty or longer than 200 is left out. */
  function seasonPolishBack(data, asked) {
    var want = {}, out = {}; (asked || []).forEach(function (x) { want[x.id] = x.line; });
    ((data && Array.isArray(data.lines)) ? data.lines : []).forEach(function (x) {
      var id = str(x && x.id), t = srLineClean(x && x.line, 400);
      if (!Object.prototype.hasOwnProperty.call(want, id) || out[id] || !t || t.length > 200 || t === want[id]) return;
      out[id] = t;
    });
    return out;
  }
  /** Part 3b bug-proofing (students are minors): the show's lines can carry a first name you typed ("Abu never missed one"), which
   * aiScrubNames leaves (it takes full names and last names). Here every student's first name (as written, capitalised, 3 letters or
   * more) and short name ("Abu G.") becomes "Student" too: a word like "Hope" may go with it, which only costs a suggestion. */
  function seasonScrubFirst(rows, firsts) {
    var esc = function (s) { return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); }, hits = 0;
    var words = {}; (firsts || []).forEach(function (f) { f = str(f).trim().split(/\s+/)[0] || ''; if (f.length >= 3 && /^[A-ZÀ-Þ]/.test(f)) words[f] = 1; });
    var list = Object.keys(words).sort(function (a, b) { return b.length - a.length; });
    var res = list.map(function (w) { return new RegExp('(^|[^A-Za-zÀ-ÿ])' + esc(w) + '(\\s+[A-Z]\\.)?(?![A-Za-zÀ-ÿ])', 'g'); });
    return { rows: (rows || []).map(function (r) { var t = str(r.t); res.forEach(function (re) { re.lastIndex = 0; t = t.replace(re, function (m, pre) { hits++; return pre + 'Student'; }); }); return { id: r.id, t: t }; }), hits: hits };
  }
