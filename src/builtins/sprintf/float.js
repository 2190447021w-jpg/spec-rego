// The unsigned part of Go's float64 formats. Keep the significand exact so a
// precision can round even halfway cases and the low digits of huge numbers.
const HIDDEN_BIT = 1n << 52n;

// x = mantissa * 2^exp. Subnormals (and zero) have no implicit leading bit.
function binary(x) {
  const view = new DataView(new ArrayBuffer(8));
  view.setFloat64(0, x);
  const bits = view.getBigUint64(0);
  const biased = Number(bits >> 52n);
  const fraction = bits & (HIDDEN_BIT - 1n);
  if (biased === 0) return { mantissa: fraction, exp: -1074 };
  return { mantissa: HIDDEN_BIT + fraction, exp: biased - 1075 };
}

function nearestEven(n, unit) {
  const q = n / unit;
  const twice = (n % unit) * 2n;
  if (twice > unit || (twice === unit && q % 2n === 1n)) return q + 1n;
  return q;
}

const ZERO = { digits: '0', point: 1 };

// A decimal point at position k means the value is 0.digits * 10^k.
// Multiplying by 5^n converts division by 2^n to this decimal form exactly.
function rounded(x, mode, precision) {
  if (x === 0) return ZERO;
  const { mantissa, exp } = binary(x);
  const n = exp < 0 ? mantissa * 5n ** BigInt(-exp) : mantissa << BigInt(exp);
  const digits = String(n);
  const point = digits.length + Math.min(0, exp);
  const keep = mode === 'f' ? point + precision : mode === 'e' ? 1 + precision : Math.max(1, precision);
  if (keep < 0) return ZERO;
  if (keep >= digits.length) return { digits, point };
  const result = nearestEven(n, 10n ** BigInt(digits.length - keep));
  if (result === 0n) return ZERO;
  const text = String(result);
  // A carry out of the leading digit shifts the point, even for 0.999 -> 1.
  return { digits: text, point: point + text.length - keep };
}

// Without an explicit precision %g uses the shortest round-tripping digits.
function shortest(x) {
  const [digits, exponent] = x.toExponential().split('e');
  return { digits: digits.replace('.', ''), point: Number(exponent) + 1 };
}

function exponent(n) {
  return (n < 0 ? '-' : '+') + String(Math.abs(n)).padStart(2, '0');
}

function decimal(x, verb, precision, sharp) {
  const mode = verb === 'v' ? 'g' : verb.toLowerCase();
  const general = mode === 'g';
  const p = precision ?? 6;
  let { digits, point } = general && precision === undefined ? shortest(x) : rounded(x, mode, p);
  if (general) {
    digits = digits.replace(/0+$/, '') || '0';
    if (sharp) digits = digits.padEnd(p, '0');
  }
  let suffix = '';
  if (mode === 'e' || (general && (point <= -4 || point > Math.max(1, p)))) {
    suffix = (verb === 'E' || verb === 'G' ? 'E' : 'e') + exponent(point - 1);
    point = 1;
  }
  const whole = point > 0 ? digits.slice(0, point).padEnd(point, '0') : '0';
  let fraction = point > 0 ? digits.slice(point) : '0'.repeat(-point) + digits;
  if (!general) fraction = fraction.slice(0, p).padEnd(p, '0');
  return whole + (fraction || sharp ? '.' : '') + fraction + suffix;
}

// Normalize even subnormals to one leading bit. Each fractional hex digit
// keeps four of the next 52 bits. Rounding up to 2 requires renormalization.
function hexadecimal(mantissa, exp, verb, precision, sharp) {
  const shift = 53 - mantissa.toString(2).length;
  let significand = mantissa << BigInt(shift);
  let power = mantissa === 0n ? 0 : exp + 52 - shift;
  if (precision < 13) {
    const unit = 1n << BigInt(52 - precision * 4);
    significand = nearestEven(significand, unit) * unit;
    if (significand === 2n * HIDDEN_BIT) {
      significand = HIDDEN_BIT;
      power++;
    }
  }
  const digits = significand.toString(16).padStart(14, '0');
  // Go's %#x pads the shortest form to four fractional digits, %#X only adds the point.
  const places = precision ?? (sharp && verb === 'x' ? 4 : 0);
  const fraction = digits.slice(1).replace(/0+$/, '').padEnd(places, '0');
  const text = '0x' + digits[0] + (fraction || sharp ? '.' : '') + fraction + 'p' + exponent(power);
  return verb === 'X' ? text.toUpperCase() : text;
}

export function floatDigits(x, verb, precision, sharp) {
  if (verb !== 'b' && verb !== 'x' && verb !== 'X') return decimal(x, verb, precision, sharp);
  const { mantissa, exp } = binary(x);
  if (verb === 'b') return `${mantissa}p${exp >= 0 ? '+' : ''}${exp}`;
  return hexadecimal(mantissa, exp, verb, precision, sharp);
}
