/* R-176 part 1a.2 (build time only; never run by the owner): the Broadcast Engine exchange's four JSON Schemas (draft 2020-12,
 * docs/engine/r176-schemas/) checked with Ajv 8, vendored in tools/vendor/ajv2020.min.js (MIT, tools/vendor/ajv.LICENSE; decision 3469),
 * plus our own date-time, date and uuid formats (the same rules as ajv-formats' "full" mode). Nothing is installed from the network.
 *   const S = require('./engine_schemas.js'); S.check('selection', doc) → [] or ['/path message', …]
 *   S.formats(ajv) adds the formats to another Ajv (tests/core use it to run probes.js unchanged through a shim). */
'use strict';
const path = require('path');
const Ajv2020 = require('./vendor/ajv2020.min.js');
const DIR = path.join(__dirname, '..', 'docs', 'engine', 'r176-schemas');
const BASE = 'https://schemas.piraiders.invalid/exchange/';
const KINDS = ['selection', 'current', 'feed', 'catalog', 'report', 'catalog-2', 'send-now'];  // report: R-176 part 2 (piraiders-engine-report/1); catalog-2: Q-073 part 7 (the Engine's, byte for byte)
// Q-038: the courier's contract (docs/engine/courier/, a mirror of the courier repository's docs/contract/): board lists and reports version 2.
const COURIER_DIR = path.join(__dirname, '..', 'docs', 'engine', 'courier');
const COURIER_KINDS = ['board-list', 'report-2', 'colours', 'report-3', 'school-names'];  // Q-057: report-3 (contract 1.1, button_check)
// Graphics (docs/engine/GRAPHICS_1.md, and GRAPHICS_2.md's one lineup schema): written here, copied by the Engine byte for byte.
const GRAPHICS_DIR = path.join(__dirname, '..', 'docs', 'engine', 'graphics-1');
const GRAPHICS_KINDS = ['graphics-lineup', 'graphics-current', 'graphics-catalog', 'engine-capabilities-1', 'graphics-package'];
const VIDEOS_DIR = path.join(__dirname, '..', 'docs', 'engine', 'videos-1');  // docs/engine/VIDEOS_1.md
const GRAPHICS_2_DIR = path.join(__dirname, '..', 'docs', 'engine', 'graphics-2');

function realDate(y, m, d) { const t = new Date(Date.UTC(y, m - 1, d)); return t.getUTCFullYear() === y && t.getUTCMonth() === m - 1 && t.getUTCDate() === d; }
const DATE = /^(\d{4})-(\d{2})-(\d{2})$/;
const DATE_TIME = /^(\d{4})-(\d{2})-(\d{2})[Tt ](\d{2}):(\d{2}):(\d{2})(\.\d+)?([Zz]|[+-](\d{2}):(\d{2}))$/;
const UUID = /^(?:urn:uuid:)?[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i;
const fmt = {
  date: s => { const m = DATE.exec(s); return !!m && realDate(+m[1], +m[2], +m[3]); },
  'date-time': s => {
    const m = DATE_TIME.exec(s); if (!m || !realDate(+m[1], +m[2], +m[3])) return false;
    if (+m[4] > 23 || +m[5] > 59 || +m[6] > 59) return false;
    return !m[9] || (+m[9] <= 23 && +m[10] <= 59);
  },
  uuid: s => UUID.test(s)
};
function formats(ajv) { Object.keys(fmt).forEach(k => ajv.addFormat(k, { type: 'string', validate: fmt[k] })); return ajv; }

/** Ajv 8 (8.17.1 and 8.20.0 both) gets "contains" wrong inside "if" when the schema is applied to several array items: an EMPTY array after an
 * item whose array matched keeps the earlier answer (catalog events after a finished one were read as finished). "contains: X" (with no
 * minContains or maxContains) means exactly "not every item is not X", so the schemas are read with that rewrite, in memory only; the files
 * stay as the PM and the Engine agreed them (decision 3522). */
function noContains(s) {
  if (Array.isArray(s)) return s.map(noContains);
  if (!s || typeof s !== 'object') return s;
  const out = {};
  Object.keys(s).forEach(k => { if (k !== 'contains') out[k] = noContains(s[k]); });
  if ('contains' in s) {
    if ('minContains' in s || 'maxContains' in s) throw new Error('minContains/maxContains: rewrite not exact');
    out.allOf = (out.allOf || []).concat([{ not: { type: 'array', items: { not: noContains(s.contains) } } }]);
  }
  return out;
}
let ajv = null;
function load() {
  if (ajv) return ajv;
  const A = Ajv2020.default || Ajv2020;
  ajv = formats(new A({ strict: false, allErrors: true }));
  KINDS.forEach(k => ajv.addSchema(noContains(require(path.join(DIR, k + '.schema.json')))));
  COURIER_KINDS.forEach(k => ajv.addSchema(noContains(require(path.join(COURIER_DIR, k + '.schema.json')))));
  GRAPHICS_KINDS.forEach(k => ajv.addSchema(noContains(require(path.join(GRAPHICS_DIR, k + '.schema.json')))));
  ajv.addSchema(noContains(require(path.join(GRAPHICS_2_DIR, 'graphics-lineup-2.schema.json'))));
  ajv.addSchema(noContains(require(path.join(VIDEOS_DIR, 'videos-catalog.schema.json'))));
  return ajv;
}
/** Schema messages for one document of kind selection, current, feed, catalog or report; [] when it fits. */
function check(kind, doc) {
  const v = load().getSchema(BASE + kind + '.schema.json');
  if (!v) throw new Error('no schema ' + kind);
  return v(doc) ? [] : v.errors.map(e => (e.instancePath || '/') + ' ' + e.message);
}
module.exports = { check, formats, noContains, KINDS, DIR, COURIER_DIR, COURIER_KINDS, GRAPHICS_DIR, GRAPHICS_KINDS, Ajv: Ajv2020 };
