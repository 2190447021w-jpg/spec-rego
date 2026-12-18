// L061-sprintf. Go fmt keeps two cursors: the next character of the format
// and the next argument. An explicit [n] moves the latter, including for '*'.

import { operandOf } from '../core/operands.js';
import { defineBuiltin } from '../core/registry.js';
import { argument, render } from './sprintf/render.js';

const LIMIT = 1_000_000;

function flags(state) {
  const start = state.pos;
  while (state.pos < state.format.length && '#0-+ '.includes(state.format[state.pos])) state.pos++;
  const s = state.format.slice(start, state.pos);
  const left = s.includes('-');
  return {
    left, zero: !left && s.includes('0'), sharp: s.includes('#'),
    plus: s.includes('+'), space: s.includes(' '),
    width: 0, precision: undefined, badIndex: false, errors: '',
  };
}

// fmt checks the accumulated number before each digit. On overflow it
// abandons the rest of the field (the whole format for width/precision).
function digits(state, end = state.format.length) {
  const start = state.pos;
  let n = 0;
  while (state.pos < end) {
    const d = state.format.charCodeAt(state.pos) - 48;
    if (d < 0 || d > 9) break;
    if (n > LIMIT) {
      state.pos = end;
      return undefined;
    }
    n = n * 10 + d;
    state.pos++;
  }
  return state.pos === start ? undefined : n;
}

// Whether a numeric index was present is distinct from whether it was
// in range. A bad index leaves the next argument in place.
function readIndex(state, spec) {
  const { format, pos } = state;
  if (format[pos] !== '[') return false;
  state.reordered = true;
  state.pos++;
  const end = format.length - pos < 3 ? -1 : format.indexOf(']', state.pos);
  if (end < 0) {
    spec.badIndex = true;
    return false;
  }
  const n = digits(state, end);
  const numeric = n !== undefined && state.pos === end;
  state.pos = end + 1;
  if (numeric && n > 0 && n <= state.args.length) state.next = n - 1;
  else spec.badIndex = true;
  return numeric;
}

function star(state, spec, precision) {
  state.pos++;
  const arg = state.args[state.next];
  if (arg) state.next++;
  const n = arg?.type === 'int64' ? Number(arg.value) : undefined;
  if (n === undefined || Math.abs(n) > LIMIT || (precision && n < 0)) {
    spec.errors += precision ? '%!(BADPREC)' : '%!(BADWIDTH)';
    return undefined;
  }
  if (n < 0) {
    spec.left = true;
    spec.zero = false;
  }
  return Math.abs(n);
}

function options(state) {
  const spec = flags(state);
  const { format } = state;
  let indexed = readIndex(state, spec);
  if (format[state.pos] === '*') {
    spec.width = star(state, spec, false) ?? 0;
    indexed = false;
  } else {
    const width = digits(state);
    if (indexed && width !== undefined) spec.badIndex = true;
    spec.width = width ?? 0;
  }
  if (format[state.pos] === '.' && state.pos + 1 < format.length) {
    if (indexed) spec.badIndex = true;
    state.pos++;
    indexed = readIndex(state, spec);
    if (format[state.pos] === '*') {
      spec.precision = star(state, spec, true);
      indexed = false;
    } else spec.precision = digits(state) ?? 0;
  }
  if (!indexed) readIndex(state, spec);
  return spec;
}

function field(state, spec) {
  if (state.pos === state.format.length) return '%!(NOVERB)';
  const verb = String.fromCodePoint(state.format.codePointAt(state.pos));
  state.pos += verb.length;
  if (verb === '%') return '%';
  if (spec.badIndex) return `%!${verb}(BADINDEX)`;
  if (state.next >= state.args.length) return `%!${verb}(MISSING)`;
  return render(state.args[state.next++], verb, spec);
}

function sprintf([format, values]) {
  operandOf('sprintf', 1, format, 'string');
  operandOf('sprintf', 2, values, 'array');
  const args = values.map(argument);
  const state = { format, args, pos: 0, next: 0, reordered: false };
  let out = '';
  for (;;) {
    const start = format.indexOf('%', state.pos);
    if (start < 0) break;
    out += format.slice(state.pos, start);
    state.pos = start + 1;
    const spec = options(state);
    out += spec.errors + field(state, spec);
  }
  out += format.slice(state.pos);
  if (!state.reordered && state.next < args.length) {
    const extra = args.slice(state.next).map((arg) => `${arg.type}=${render(arg, 'v', {})}`);
    out += `%!(EXTRA ${extra.join(', ')})`;
  }
  return out;
}

defineBuiltin('sprintf', { fn: sprintf });
