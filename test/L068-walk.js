// Single-expression queries checked against OPA v1.23.0. Keep the expected
// JSON as text so the spelling of a set member survives comparison.
import { RegoError, rego } from '../src/index.js';

const cases = [
  { query: 'walk(false)', value: '[[],false]' },
  { query: 'walk(set())', value: '[[],[]]' },
  {
    query: '[pair | walk({"z": [false, null], "a": {}}, pair)]',
    value: '[[[],{"a":{},"z":[false,null]}],[["a"],{}],[["z"],[false,null]],[["z",0],false],[["z",1],null]]',
  },
  {
    query: '[p | walk({[4], {2,1}}, [p,_])]',
    value: '[[],[[4]],[[4],0],[[1,2]],[[1,2],1],[[1,2],2]]',
  },
  { query: '[p | walk({[1,2]: 3, null: false}, [p,_])]', value: '[[],[null],[[1,2]]]' },
  { query: '[v | walk([0,0], [_,v])]', value: '[[0,0],0,0]' },
  { query: '[v | walk([{"a":1},{"a":2}], [[_, "a"], v])]', value: '[1,2]' },
  { query: '[v | walk([1,2], [[1e0],v])]', value: '[]' },
  { query: '[v | [[1e0],v] = walk([1,2])]', value: '[2]' },
  { query: '[v | walk({1.0}, [[1e0],v])]', value: '[1e0]' },
  { query: '[v | walk({1.0}, [[_],v])]', value: '[1.0]' },
  { query: '[v | walk([1,2], [[[1,0][_]],v])]', value: '[2,1]' },
  { query: '[i | walk([1,2], [[i-1],i])]', value: '[1,2]' },
  { query: 'walk(false)[1]' },
  { query: 'walk([false])[1] == false', value: 'true' },
  { query: 'walk(input.missing)' },
  { query: '[v | walk([false], [_,v])] == []', value: 'false' },
];

for (const { query, value } of cases) {
  const expected = value === undefined ? '[]' : `[{"expressions":[{"text":${JSON.stringify(query)},"value":${value}}]}]`;
  const actual = rego({ query });
  if (actual !== expected) throw new Error(`${query} expected ${expected}, got ${actual}`);
}

const errors = [
  ['walk()', 'rego_type_error', 'walk: arity mismatch'],
  ['walk([], [set(), x])', 'rego_type_error', 'walk: invalid argument(s)'],
  ['walk([1], [[2], 1/0])', 'eval_builtin_error', 'div: divide by zero'],
];

for (const [query, code, message] of errors) {
  try {
    rego({ query, strict: true });
    throw new Error(`${query} expected ${code} ${message}`);
  } catch (err) {
    if (!(err instanceof RegoError) || err.code !== code || err.message !== message) throw err;
  }
}
