// String precision and field width count Unicode code points. The hex
// verbs operate on a prefix of the UTF-8 bytes, even inside a code point.

import { quote } from '../../core/text.js';

// Stop at the requested number of runes without expanding the entire
// argument into an array, e.g. when a long string has precision one.
function prefix(text, limit) {
  let count = 0;
  let end = 0;
  for (const ch of text) {
    if (count === limit) break;
    count++;
    end += ch.length;
  }
  return { count, end };
}

export function pad(text, spec, zero = spec.zero) {
  if (!spec.width) return text;
  const count = spec.width - prefix(text, spec.width).count;
  if (count <= 0) return text;
  if (spec.left) return text + ' '.repeat(count);
  return (zero ? '0' : ' ').repeat(count) + text;
}

function* utf8(text) {
  for (const ch of text) {
    const c = ch.codePointAt(0);
    if (c < 128) {
      yield c;
      continue;
    }
    if (c < 0x800) yield 0xc0 | (c >> 6);
    else {
      if (c < 0x10000) yield 0xe0 | (c >> 12);
      else {
        yield 0xf0 | (c >> 18);
        yield 0x80 | ((c >> 12) & 63);
      }
      yield 0x80 | ((c >> 6) & 63);
    }
    yield 0x80 | (c & 63);
  }
}

function hexBytes(text, upper, { precision, sharp, space }) {
  let out = '';
  let count = 0;
  for (const byte of utf8(text)) {
    if (count === precision) break;
    if (space && count > 0) out += ' ';
    if (sharp && (space || count === 0)) out += '0x';
    out += byte.toString(16).padStart(2, '0');
    count++;
  }
  return upper ? out.toUpperCase() : out;
}

function escapeUnicode(ch) {
  const cp = ch.codePointAt(0);
  return cp <= 0xffff
    ? '\\u' + cp.toString(16).padStart(4, '0')
    : '\\U' + cp.toString(16).padStart(8, '0');
}

function quoted(text, ascii) {
  const escaped = quote(text);
  return ascii ? escaped.replace(/[^\x00-\x7f]/gu, escapeUnicode) : escaped;
}

// strconv.CanBackquote permits tabs and excludes the byte order mark.
const NO_BACKQUOTE = /[\x00-\x08\x0a-\x1f\x60\x7f\ufeff]/u;

export function stringField(value, verb, spec) {
  if (verb === 'x' || verb === 'X') return pad(hexBytes(value, verb === 'X', spec), spec);
  const { precision, sharp, plus } = spec;
  let text = precision < value.length ? value.slice(0, prefix(value, precision).end) : value;
  if (verb === 'v' && sharp) text = quote(text);
  if (verb === 'q') {
    text = sharp && !NO_BACKQUOTE.test(text) ? '`' + text + '`' : quoted(text, plus);
  }
  return pad(text, spec);
}

function singleQuoted(ch, ascii) {
  if (ch === '"') return "'\"'";
  if (ch === "'") return "'\\''";
  return "'" + quoted(ch, ascii).slice(1, -1) + "'";
}

export function runeField(value, verb, spec) {
  const valid = value >= 0n && value <= 0x10ffffn && (value < 0xd800n || value > 0xdfffn);
  const ch = valid ? String.fromCodePoint(Number(value)) : '\ufffd';
  if (verb === 'c') return pad(ch, spec);
  if (verb === 'q') return pad(singleQuoted(ch, spec.plus), spec);
  const digits = BigInt.asUintN(64, value).toString(16).toUpperCase();
  const width = Math.max(4, spec.precision ?? 0);
  let text = 'U+' + digits.padStart(width, '0');
  if (spec.sharp && valid && /^[ \p{L}\p{M}\p{N}\p{P}\p{S}]$/u.test(ch)) text += " '" + ch + "'";
  return pad(text, spec, false);
}
