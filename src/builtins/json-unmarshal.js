// L067-json-unmarshal. Go's decoder reads one value and then asks for one more
// token. json.is_valid instead requires the entire text to be one JSON value.

import { RegoError } from '../core/errors.js';
import { parseJSON } from '../core/json.js';
import { num } from '../core/number.js';
import { builtinError, operandOf } from '../core/operands.js';
import { defineBuiltin } from '../core/registry.js';
import { arrayOf, isNumber, isString, objectOf } from '../core/value.js';
import { invalidCharacter, invalidEscape } from './json-unmarshal/errors.js';
import { checkNumbers } from './json-unmarshal/numbers.js';

const MAX_DEPTH = 10000;
const LITERALS = { t: 'true', f: 'false', n: 'null' };

class Decoder {
  constructor(name, text) {
    this.name = name;
    this.text = text;
    this.pos = 0;
  }

  peek() {
    while (/[ \t\n\r]/.test(this.text[this.pos])) this.pos++;
    return this.text[this.pos];
  }

  invalid(context) {
    throw builtinError(this.name, invalidCharacter(this.text, this.pos, context));
  }

  // Keep the escape's start for Go's diagnostic. The core JSON reader handles
  // decoding, including replacement of unpaired UTF-16 surrogate escapes.
  string() {
    const start = this.pos++;
    const special = /\\(?:["\\/bfnrt]|u[\da-fA-F]{4})?|["\x00-\x1f]/g;
    special.lastIndex = this.pos;
    let escaped = false;
    for (;;) {
      const match = special.exec(this.text);
      if (!match) throw builtinError(this.name, 'unexpected EOF');
      if (match[0].length > 1) {
        escaped = true;
        continue;
      }
      this.pos = match.index;
      if (match[0] === '\\') throw builtinError(this.name, invalidEscape(this.text, this.pos));
      if (match[0] !== '"') this.invalid('in string');
      this.pos++;
      if (escaped) return parseJSON(this.text.slice(start, this.pos));
      return this.text.slice(start + 1, match.index).toWellFormed();
    }
  }

  digits() {
    const start = this.pos;
    while (/\d/.test(this.text[this.pos])) this.pos++;
    if (this.pos === start) this.invalid('in numeric literal');
  }

  number() {
    const start = this.pos;
    if (this.text[this.pos] === '-') this.pos++;
    if (this.text[this.pos] === '0') this.pos++;
    else this.digits();
    if (this.text[this.pos] === '.') {
      this.pos++;
      this.digits();
    }
    const ch = this.text[this.pos];
    if (ch === 'e' || ch === 'E') {
      this.pos++;
      if (/[+-]/.test(this.text[this.pos])) this.pos++;
      this.digits();
    }
    return num(this.text.slice(start, this.pos));
  }

  scalar(ch) {
    if (ch === '"') return this.string();
    if (/[-0-9]/.test(ch)) return this.number();
    const word = LITERALS[ch];
    if (!word) this.invalid('looking for beginning of value');
    for (const letter of word) {
      if (this.text[this.pos] !== letter) this.invalid(`in literal ${word} (expecting '${letter}')`);
      this.pos++;
    }
    return word === 'null' ? null : word === 'true';
  }

  key() {
    if (this.peek() !== '"') this.invalid('looking for beginning of object key string');
    const key = this.string();
    if (this.peek() !== ':') this.invalid('after object key');
    this.pos++;
    return key;
  }

  // Return a complete value or push a frame for a nonempty container.
  startValue(stack) {
    const ch = this.peek();
    if (ch !== '[' && ch !== '{') return this.scalar(ch);
    if (stack.length === MAX_DEPTH) throw builtinError(this.name, 'exceeded max depth');
    this.pos++;
    const array = ch === '[';
    if (this.peek() === (array ? ']' : '}')) {
      this.pos++;
      return array ? arrayOf() : objectOf();
    }
    stack.push({ array, items: [], key: array ? undefined : this.key() });
    return undefined;
  }

  value() {
    const stack = [];
    if (this.peek() === undefined) throw builtinError(this.name, 'EOF');
    let value;
    for (;;) {
      if (value === undefined) value = this.startValue(stack);
      if (value === undefined) continue;
      if (!stack.length) return value;
      const frame = stack.at(-1);
      const { array, items, key } = frame;
      items.push(array ? value : [key, value]);
      const sep = this.peek();
      if (sep === (array ? ']' : '}')) {
        this.pos++;
        stack.pop();
        value = array ? arrayOf(items) : objectOf(items);
      } else {
        if (sep !== ',') this.invalid(array ? 'after array element' : 'after object key:value pair');
        this.pos++;
        if (!array) frame.key = this.key();
        value = undefined;
      }
    }
  }

  // Decoder.Token returns a delimiter immediately, a decoded scalar, or nil
  // for null. OPA treats that nil exactly like the absence of a second token.
  checkTrailing() {
    const ch = this.peek();
    if (ch === undefined) return;
    const token = ch === '[' || ch === '{' ? ch : this.scalar(ch);
    if (token === null) return;
    const text = isNumber(token) ? token.text : typeof token === 'boolean' ? `%!s(bool=${token})` : token;
    throw builtinError(this.name, `error: invalid character '${text}' after top-level value`);
  }
}

/** Decode JSON for the named builtin, preserving the spelling of each number. */
export function unmarshal(name, text) {
  const decoder = new Decoder(name, text);
  const value = decoder.value();
  decoder.checkTrailing();
  checkNumbers(name, value);
  return value;
}

function isValid([text], { name }) {
  if (!isString(text)) return false;
  const decoder = new Decoder(name, text);
  try {
    decoder.value();
    return decoder.peek() === undefined;
  } catch (err) {
    if (err instanceof RegoError) return false;
    throw err;
  }
}

defineBuiltin('json.unmarshal', { fn: ([arg], { name }) => unmarshal(name, operandOf(name, 1, arg, 'string')) });
defineBuiltin('json.is_valid', { fn: isValid });
