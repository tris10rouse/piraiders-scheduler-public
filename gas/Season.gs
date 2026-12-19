/* R-22 part 1 (lane C; decision 3473): Extras › Season in review loads only when opened. Its screen, rules and look are one file,
 * SeasonReview.html, in the update zip's apps-script/ folder (the starter loads only .gs files and Index.html, so it skips it). The first
 * open reads it from the installed zip in Drive (or, with pasted files, from the project) and keeps it 6 hours in the script cache,
 * in pieces under 100 KB. Nothing about students is in it: the page draws from the data it already holds. */
var SEASON_FILE_ = 'SeasonReview.html', SEASON_CACHE_SECS_ = 21600, SEASON_CHUNK_ = 90000;

/** The Season in review file for the page (owner only). */
function apiSeasonAssets() {
  ownerOnly_();
  var cache = null, key = 'SR:' + APP_VERSION + ':';
  try { cache = CacheService.getScriptCache(); } catch (e) { cache = null; }
  if (cache) {
    try {
      var n = +(cache.get(key + 'n') || 0), parts = [];
      for (var i = 0; i < n; i++) { var p = cache.get(key + i); if (p === null || p === undefined) { parts = null; break; } parts.push(p); }
      if (n && parts) return parts.join('');
    } catch (e) { /* read it again below */ }
  }
  var text = seasonAssetsRead_();
  if (cache) {
    try {
      var at = 0, k = 0;
      while (at < text.length) { var end = Math.min(text.length, at + SEASON_CHUNK_), c = text.charCodeAt(end - 1); if (end < text.length && c >= 0xD800 && c <= 0xDBFF) end--; cache.put(key + k++, text.slice(at, end), SEASON_CACHE_SECS_); at = end; }
      cache.put(key + 'n', String(k), SEASON_CACHE_SECS_);
    } catch (e) { /* it still opens; the next open reads it again */ }
  }
  return text;
}

/** SeasonReview.html from the installed zip (the starter's record of it), else from the project's own files. */
function seasonAssetsRead_() {
  var act = null;
  try { act = JSON.parse(PropertiesService.getScriptProperties().getProperty('PR_UPD_ACTIVE') || 'null'); } catch (e) { act = null; }
  if (act && act.id) {
    var found = '';
    Utilities.unzip(DriveApp.getFileById(act.id).getBlob()).forEach(function (b) {
      var full = String(b.getName()).replace(/\\/g, '/');
      if (!found && /(?:^|\/)apps-script\/SeasonReview\.html$/.test(full) && !/(^|\/)__MACOSX\//.test(full)) found = b.getDataAsString('UTF-8');
    });
    if (found) return found;
  }
  try { var own = HtmlService.createHtmlOutputFromFile('SeasonReview').getContent(); if (own) return own; } catch (e) { /* not pasted either */ }
  throw new Error('Season in review’s file (' + SEASON_FILE_ + ') isn’t in the installed update. Install the newest zip again (Settings › General › Updates)');
}
