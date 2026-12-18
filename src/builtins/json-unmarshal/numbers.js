// OPA bounds the binary exponent of numbers written with e/E. Its range
// check uses math/big.Float, but the resulting Rego value keeps the JSON text.
import { builtinError } from '../../core/operands.js';
import { isNumber, isObject } from '../../core/value.js';
import { bitLen, fromParts, mul, parseFloat } from '../arith/bigfloat.js';

const MAX_EXP = 100000;
const MIN_INT32 = -(2 ** 31);
const MAX_INT32 = 2 ** 31 - 1;
const MAX_INT64 = 2n ** 63n - 1n;

// At the minimum exponent, rounding to 64 bits can carry an underflow up
// to the smallest representable value. Go checks the unrounded quotient.
// Compare the digits to 2^(MinExp-1) * 10^scale, using Float.pow5's exact
// first 27 places and its 128-bit accumulator with 64 extra working bits.
function belowMinimum(digits, scale) {
  let limit = fromParts(10n ** 27n, MIN_INT32 - 1, 128);
  let power = fromParts(10n, 0, 192);
  for (let n = scale - 27; n > 0; n = Math.floor(n / 2)) {
    if (n % 2) limit = mul(limit, power, 128);
    power = mul(power, power);
  }
  if (limit.e < 0) return (digits << BigInt(-limit.e)) < limit.m;
  return digits < (limit.m << BigInt(limit.e));
}

function checkNumber(name, text) {
  const marker = text.search(/[eE]/);
  if (marker < 0) return;
  const exp = BigInt(text.slice(marker + 1));
  if (exp < -MAX_INT64 - 1n || exp > MAX_INT64) throw builtinError(name, 'invalid number: invalid float');

  // Four bits per decimal place is a safe upper bound. OPA adds the
  // significand length and exponent magnitude in a signed machine integer.
  const places = BigInt.asIntN(64, BigInt(marker) + (exp < 0n ? -exp : exp));
  if (places * 4n < MAX_EXP) return;

  // Float.SetString first scales the integer mantissa by a power of two.
  // This exponent has to fit int32 before the power of five is applied.
  const mantissa = text.slice(0, marker);
  const digits = BigInt(mantissa.replace(/[-.]/g, ''));
  if (digits === 0n) return;
  const dot = mantissa.indexOf('.');
  const fraction = dot < 0 ? 0 : marker - dot - 1;
  const scale = fraction - Number(exp);
  const initial = bitLen(digits) - scale;
  if (initial < MIN_INT32 || initial > MAX_INT32) throw builtinError(name, 'invalid number: invalid float');

  const { m, e } = parseFloat(text);
  const binary = e + bitLen(m);
  // A final underflow produces zero, whose exponent passes OPA's check.
  if (binary < MIN_INT32 || (binary === MIN_INT32 && belowMinimum(digits, scale))) return;
  if (Math.abs(binary) > MAX_EXP) throw builtinError(name, 'invalid number: number too big');
}

// Decode completely before checking numbers. An overwritten key cannot
// contribute an error, and a syntax error anywhere takes precedence.
export function checkNumbers(name, value) {
  const pending = [value];
  while (pending.length) {
    const item = pending.pop();
    if (isNumber(item)) checkNumber(name, item.text);
    else if (Array.isArray(item)) {
      for (let i = item.length - 1; i >= 0; i--) pending.push(item[i]);
    } else if (isObject(item)) {
      const pairs = item.entries();
      for (let i = pairs.length - 1; i >= 0; i--) pending.push(pairs[i][1]);
    }
  }
}
