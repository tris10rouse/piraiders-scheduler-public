/* R-120 part 2d-2 (row 5c, decision 3930): the page's scripts ship without comments and indentation, nothing renamed.
 * A small JavaScript reader (strings, template literals with ${…}, regular expressions, comments) so nothing inside a
 * string, a template or a regular expression is ever touched. Line breaks are kept (one per line of code), so a line
 * that ends without a semicolon still ends there, and an error's function name is the one in src/.
 * Build time only (tools/build.js). The server's files lose their comments the same way, with every line kept where it was (stripKeepLines),
 * so an error's Core.gs line number still finds its source (tools/find.cjs); dist/core.js keeps its comments. */
'use strict';

const KW_BEFORE_REGEX = new Set(['return', 'typeof', 'instanceof', 'in', 'of', 'new', 'delete', 'void', 'throw', 'case', 'do', 'else', 'yield', 'await']);
const LS = String.fromCharCode(0x2028), PS = String.fromCharCode(0x2029), NBSP = String.fromCharCode(0xa0), BOM = String.fromCharCode(0xfeff);
const CTL_HEAD = new Set(['if', 'for', 'while', 'with']);
const isWs =c => c === ' ' || c === '\t' || c === '\n' || c === '\r' || c === '\v' || c === '\f' || c === NBSP || c === BOM || c === LS || c === PS;
const isNl = c => c === '\n' || c === '\r' || c === LS || c === PS;
const isNameStart = c => /[A-Za-z_$]/.test(c) || c > '\u007f';
const isNamePart = c => /[\w$]/.test(c) || c > '\u007f';

function fail(msg, s, i) {
  const line = s.slice(0, i).split('\n').length;
  throw new Error('strip_js: ' + msg + ' at line ' + line);
}

// Build one output per scan. The page build never needs the separate token array.
function scan(s, tokensOnly, keepLines) {
  const out = [], braces = [], parens = [];  // braces: one counter per open ${ … } of a template; parens: is this ( an if/for/while/with head
  let i = 0, pend = '', prev = null;        // pend: '' | ' ' | '\n' (what whitespace stood between two tokens)
  let lines = 0;  // keepLines: line breaks since the last token, all of them put back
  const regexOk = () => {
    if (!prev) return true;
    if (prev.t === 'name') return KW_BEFORE_REGEX.has(prev.v);
    if (prev.t !== 'punct') return false;
    if (prev.v === ')') return !!prev.ctl;
    return !(prev.v === ']' || prev.v === '++' || prev.v === '--');
  };
  const emit = (t, v) => {
    if (keepLines && lines) out.push('\n'.repeat(lines));
    else if (!tokensOnly && out.length && pend) out.push(pend);
    pend = ''; lines = 0;
    out.push(v); prev = { t: t, v: v };
  };
  // A template's text from i (just after ` or after the } closing a ${…}); returns the index after it, pushing a ${ when one opens.
  const templ = (start) => {
    let j = start;
    for (;;) {
      if (j >= s.length) fail('unclosed template literal', s, start);
      const c = s[j];
      if (c === '\\') { j += 2; continue; }
      if (c === '`') return { end: j + 1, open: false };
      if (c === '$' && s[j + 1] === '{') return { end: j + 2, open: true };
      j++;
    }
  };
  while (i < s.length) {
    const c = s[i], d = s[i + 1];
    if (isWs(c)) { if (isNl(c)) { pend = '\n'; if (!(c === '\r' && d === '\n')) lines++; } else if (!pend) pend = ' '; i++; continue; }
    if (c === '/' && d === '/') {
      let j = i; while (j < s.length && !isNl(s[j])) j++;
      if (!pend) pend = ' ';
      i = j; continue;
    }
    if (c === '/' && d === '*') {
      const j = s.indexOf('*/', i + 2); if (j < 0) fail('unclosed comment', s, i);
      const body = s.slice(i, j + 2);
      if (/[\n\r\u2028\u2029]/.test(body)) { pend = '\n'; lines += body.split(/\r\n|[\n\r\u2028\u2029]/).length - 1; } else if (!pend) pend = ' ';
      i = j + 2; continue;
    }
    if (c === '"' || c === "'") {
      let j = i + 1;
      while (j < s.length && s[j] !== c) { if (s[j] === '\\') j++; else if (s[j] === '\n') fail('line break in a string', s, i); j++; }
      if (j >= s.length) fail('unclosed string', s, i);
      emit('str', s.slice(i, j + 1)); i = j + 1; continue;
    }
    if (c === '`') {
      const r = templ(i + 1); emit('tpl', s.slice(i, r.end)); i = r.end;
      if (r.open) { braces.push(0); prev = { t: 'punct', v: '${' }; }
      continue;
    }
    if (c === '}' && braces.length && braces[braces.length - 1] === 0) {
      braces.pop();
      const r = templ(i + 1); emit('tpl', s.slice(i, r.end)); i = r.end;
      if (r.open) { braces.push(0); prev = { t: 'punct', v: '${' }; }
      continue;
    }
    if (c === '/' && regexOk()) {
      let j = i + 1, cls = false;
      for (;;) {
        if (j >= s.length || isNl(s[j])) fail('unclosed regular expression', s, i);
        const e = s[j];
        if (e === '\\') { j += 2; continue; }
        if (e === '[') cls = true; else if (e === ']') cls = false; else if (e === '/' && !cls) break;
        j++;
      }
      j++; while (j < s.length && /[a-z]/i.test(s[j])) j++;
      emit('regex', s.slice(i, j)); i = j; continue;
    }
    if (isNameStart(c) || (c === '\\' && d === 'u')) {
      let j = i + 1; while (j < s.length && (isNamePart(s[j]) || s[j] === '\\')) j++;
      emit('name', s.slice(i, j)); i = j; continue;
    }
    if (/[0-9]/.test(c) || (c === '.' && /[0-9]/.test(d))) {
      let j = i + 1;
      while (j < s.length && (/[\w.]/.test(s[j]) || ((s[j] === '+' || s[j] === '-') && /[eE]/.test(s[j - 1]) && !/^0[xX]/.test(s.slice(i, j))))) j++;
      emit('num', s.slice(i, j)); i = j; continue;
    }
    // punctuators: only the ones that decide what a following / means need their full length
    if ((c === '+' || c === '-') && d === c) { emit('punct', c + c); i += 2; continue; }
    if (c === '{' && braces.length) braces[braces.length - 1]++;
    else if (c === '}' && braces.length) braces[braces.length - 1]--;
    // The ) closing if (…), for (…), while (…) or with (…) is followed by a statement, so a / after it starts a regular expression.
    if (c === '(') parens.push(!!prev && prev.t === 'name' && CTL_HEAD.has(prev.v));
    const ctl = c === ')' && parens.length ? parens.pop() : false;
    emit('punct', c); i++;
    if (ctl) prev.ctl = true;
  }
  if (braces.length) fail('unclosed ${ in a template literal', s, s.length);
  // Whitespace between two tokens became one space, or one line break when it held one (so a b, a + +b and ASI stay as they were).
  return tokensOnly ? out : out.join('');
}

module.exports = { strip: s => scan(s, false), stripKeepLines: s => scan(s, false, true), tokens: s => scan(s, true) };
