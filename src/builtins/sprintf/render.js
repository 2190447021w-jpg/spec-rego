// OPA converts the arguments before fmt sees the verbs. Number spelling
// matters here: 1 is int64, 1.0 and 1e0 are float64, even for %d.

import { toFloat } from '../../core/number.js';
import { textOf } from '../../core/text.js';
import { isNumber } from '../../core/value.js';
import { floatDigits } from './float.js';
import { pad, runeField, stringField } from './string.js';

export function argument(v) {
  if (isNumber(v)) {
    if (/^-?\d+$/.test(v.text)) {
      const value = BigInt(v.text);
      return { value, type: BigInt.asIntN(64, value) === value ? 'int64' : '*big.Int' };
    }
    const value = toFloat(v);
    if (Number.isFinite(value)) return { value, type: 'float64' };
  }
  return { value: typeof v === 'string' ? v : textOf(v), type: 'string' };
}

function sign(value, spec, plus) {
  if (value < 0 || Object.is(value, -0)) return '-';
  if (plus && spec.plus) return '+';
  return spec.space ? ' ' : '';
}

function floatField(value, verb, spec) {
  const prefix = sign(value, spec, verb !== 'v');
  const digits = floatDigits(Math.abs(value), verb, spec.precision, verb !== 'v' && spec.sharp);
  if (spec.zero) return prefix + digits.padStart(spec.width - prefix.length, '0');
  return pad(prefix + digits, spec);
}

const BASE = { v: 10, d: 10, s: 10, b: 2, o: 8, O: 8, x: 16, X: 16 };

function basePrefix(verb, sharp, big) {
  if (verb === 'O') return '0o';
  if (!sharp) return '';
  if (verb === 'o' && big) return '0';
  return 'bxX'.includes(verb) ? '0' + verb : '';
}

// fmt pads int64 digits before adding a radix prefix. big.Int implements
// its own formatter and includes the prefix when measuring zero padding.
function integerField(value, verb, spec, big = false) {
  if (value === 0n && spec.precision === 0) return pad('', spec, false);
  const lead = sign(value, spec, big || verb !== 'v');
  const prefix = basePrefix(verb, spec.sharp, big);
  const width = spec.width - lead.length - (big ? prefix.length : 0);
  const places = spec.precision ?? (spec.zero ? width : 0);
  let digits = (value < 0n ? -value : value).toString(BASE[verb]).padStart(places, '0');
  if (!big && spec.sharp && BASE[verb] === 8 && digits[0] !== '0') digits = '0' + digits;
  if (verb === 'X') digits = digits.toUpperCase();
  return pad(lead + prefix + digits, spec, false);
}

// %w in Sprintf diagnoses the underlying value without calling its
// formatter. For a big.Int these are the sign and little-endian words.
function bigIntStruct(value, spec) {
  const neg = pad(String(value < 0n), spec);
  const words = [];
  const wordSpec = { ...spec, plus: false };
  for (let n = value < 0n ? -value : value; n; n >>= 64n) {
    words.push(integerField(BigInt.asUintN(64, n), spec.sharp ? 'x' : 'd', wordSpec));
  }
  if (spec.sharp) return `&big.Int{neg:${neg}, abs:big.nat{${words.join(', ')}}}`;
  const abs = `[${words.join(' ')}]`;
  return spec.plus ? `&{neg:${neg} abs:${abs}}` : `&{${neg} ${abs}}`;
}

function badVerb(arg, verb, spec) {
  const { type, value } = arg;
  if (verb === 'w') {
    const text = type === '*big.Int' ? bigIntStruct(value, spec) : render(arg, 'v', spec);
    return `%!w(${type}=${text})`;
  }
  if (type === '*big.Int') return `%!${verb}(big.Int=${value})`;
  // A diagnostic keeps the flags and dimensions of the invalid verb.
  const fallback = type === 'string' ? 's' : type === 'int64' ? 'd' : 'g';
  return `%!${verb}(${type}=${render(arg, fallback, spec)})`;
}

export function render(arg, verb, spec) {
  const { type, value } = arg;
  if (verb === 'T') return stringField(type, 's', spec);
  if (type === 'string') {
    if ('vsqxX'.includes(verb)) return stringField(value, verb, spec);
  } else if (type === 'float64') {
    if ('vbfeEgGFxX'.includes(verb)) return floatField(value, verb, spec);
  } else {
    const big = type === '*big.Int';
    if (!big && 'cqU'.includes(verb)) return runeField(value, verb, spec);
    if ('vdboOxX'.includes(verb) || (big && verb === 's')) return integerField(value, verb, spec, big);
  }
  return badVerb(arg, verb, spec);
}
