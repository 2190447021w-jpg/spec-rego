// Go reports an offending rune for syntax errors, but a byte prefix for a
// malformed escape. A prefix can stop inside the UTF-8 encoding of a rune.
import { quote } from '../../core/text.js';

export function invalidCharacter(text, pos, context) {
  if (pos >= text.length) return 'unexpected EOF';
  const ch = String.fromCodePoint(text.codePointAt(pos));
  const rune = ch === "'" ? "\\'" : ch === '"' ? ch : quote(ch).slice(1, -1);
  return `invalid character '${rune}' ${context}`;
}

function quoteEscape(prefix, remaining) {
  let whole = '';
  for (const ch of prefix) {
    if (remaining === 0) break;
    // Each non-ASCII byte becomes one %HH triplet.
    const encoded = ch.codePointAt(0) < 128 ? '' : encodeURIComponent(ch);
    const bytes = encoded ? encoded.length / 3 : 1;
    if (bytes > remaining) {
      const partial = encoded.slice(0, 3 * remaining).toLowerCase().replaceAll('%', '\\x');
      return quote(whole).slice(0, -1) + partial + '"';
    }
    whole += ch;
    remaining -= bytes;
  }
  if (/^[\p{L}\p{M}\p{N}\p{P}\p{S}]+$/u.test(whole) && !/[`\ufffd]/.test(whole)) {
    return '`' + whole + '`';
  }
  return quote(whole);
}

export function invalidEscape(text, pos) {
  const size = text[pos + 1] === 'u' ? 6 : 2;
  // Include the low surrogate if the last code unit begins a pair.
  const prefix = text.slice(pos, pos + size + 1);
  if (prefix.length < size && /^[a-fA-F0-9]*$/.test(prefix.slice(2))) return 'unexpected EOF';
  return `invalid escape sequence ${quoteEscape(prefix, size)} in string`;
}
