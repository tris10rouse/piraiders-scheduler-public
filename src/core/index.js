/* Node entry for the Core module (2.63.0): require('../src/core') gives Core, glued from src/core/NN-*.js by glue.js.
 * The text is the same as dist/core.js, and a stack trace's line numbers are dist/core.js's. Node only. */
'use strict';
const vm = require('vm');
const glue = require('./glue.js');
const src = glue.source();
// Wrapped on the same line as the first statement, so line numbers stay those of the glued text (dist/core.js).
const m = { exports: {} };
vm.runInThisContext('(function (module, exports) {' + src + '\n})', { filename: 'dist/core.js' })(m, m.exports);
module.exports = m.exports;
