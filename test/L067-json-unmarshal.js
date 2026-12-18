// L067 regression cases checked with OPA v1.23.0. Keep the expected value as
// JSON text so that comparing it also checks the exact spellings of numbers.
import { rego, RegoError } from '../src/index.js';
import { unmarshal } from '../src/builtins/json-unmarshal.js';

const decoded = [
  ['[1.2300,-0,2E+003,9007199254740993]', '[1.2300,-0,2E+003,9007199254740993]'],
  [' {"a":1e40000,"\\u0061":[null,{},false]} ', '{"a":[null,{},false]}'],
  ['{"\\ud800":"\\ud800\\ud83d\\ude00"}', '{"�":"�😀"}'],
  ['{"a":1} null garbage', '{"a":1}'],
  ['1e30102', '1e30102'],
  ['1e-30103', '1e-30103'],
  ['-0E+40000', '-0E+40000'],
  ['2.8383077630018656719079e-646456994', '2.8383077630018656719079e-646456994'],
];

const errors = [
  ['\n\t', 'EOF'],
  ['[{"x":', 'unexpected EOF'],
  ['[truX]', "invalid character 'X' in literal true (expecting 'e')"],
  ['1e+ ', "invalid character ' ' in numeric literal"],
  ['[0,]', "invalid character ']' looking for beginning of value"],
  ['[01]', "invalid character '1' after array element"],
  ['{"x":1,}', "invalid character '}' looking for beginning of object key string"],
  ['{"x" 1}', "invalid character '1' after object key"],
  ['{"x":1]', "invalid character ']' after object key:value pair"],
  ['"a\n"', "invalid character '\\n' in string"],
  ['"\\u0zz12"', 'invalid escape sequence `\\u0zz1` in string'],
  ['"\\🚀"', 'invalid escape sequence "\\\\\\xf0" in string'],
  ['1e40000 [', "error: invalid character '[' after top-level value"],
  ['0 true', "error: invalid character '%!s(bool=true)' after top-level value"],
  ['0 1.0e2', "error: invalid character '1.0e2' after top-level value"],
  ['[1e30103]', 'invalid number: number too big'],
  ['1e-30104', 'invalid number: number too big'],
  ['1e2147483648', 'invalid number: invalid float'],
  ['0e9223372036854775808', 'invalid number: invalid float'],
];

const validation = [
  [null, false], [3, false], ['[] null', false], ['[1,]', false],
  ['1e40000', true], ['1e2147483648', true], ['"\\ud800"', true],
];

const decode = 'json.unmarshal(input)';
export const cases = [
  ...decoded.map(([text, value]) => ({ query: decode, input: JSON.stringify(text), value })),
  ...errors.map(([text, message]) => ({ query: decode, input: JSON.stringify(text), message })),
  ...validation.map(([text, valid]) => ({ query: 'json.is_valid(input)', input: JSON.stringify(text), value: String(valid) })),
  { query: decode, input: '42', code: 'eval_type_error', message: 'operand 1 must be string but got number' },
  { query: decode, input: '"["', strict: false },
].map((c, i) => ({ id: 'L067-json-unmarshal.regression' + i, modules: [], strict: true, ...c }));

function check(c) {
  let result;
  try {
    result = rego(c);
  } catch (e) {
    if (c.message && e instanceof RegoError && e.code === (c.code ?? 'eval_builtin_error')
      && e.message === 'json.unmarshal: ' + c.message) return;
    throw e;
  }
  const expected = c.value === undefined ? '[]' : `[{"expressions":[{"text":"${c.query}","value":${c.value}}]}]`;
  if (c.message || result !== expected) throw new Error(`${c.id} got ${result}, expected ${c.message ?? expected}`);
}

for (const c of cases) check(c);

// Callers of the shared decoder supply the builtin name for the error.
try {
  unmarshal('caller', '[');
  throw new Error('expected a decoding error');
} catch (e) {
  if (!(e instanceof RegoError) || e.message !== 'caller: unexpected EOF') throw e;
}
