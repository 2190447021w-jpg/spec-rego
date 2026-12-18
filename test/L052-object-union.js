// OPA v1.23.0 results. Compare the exact text to preserve numeric spellings.
import { rego } from '../src/index.js';
import { errorRecordText, parseExact, resultRecordText, resultSetText } from '../tools/canon.mjs';
import { runCase } from '../tools/run.mjs';

const cases = [
  {
    "id": "merge only object pairs",
    "query": "object.union({\"a\":{\"b\":1}, \"x\":[1], \"s\":{1,2}}, {\"a\":{\"c\":2}, \"x\":[], \"s\":{3}})",
    "value": "{\"a\":{\"b\":1,\"c\":2},\"s\":[3],\"x\":[]}"
  },
  {
    "id": "equal binary operands keep the left value",
    "query": "object.union({1.0: 2.0}, {1: 2})",
    "value": "{\"1.0\":2.0}"
  },
  {
    "id": "nested equality keeps the left key and takes the right value",
    "query": "object.union({1: {2: 3}, 0: true}, {1.0: {2.0: 3.0}})",
    "value": "{\"0\":true,\"1\":{\"2\":3.0}}"
  },
  {
    "id": "union_n keeps the last equivalent key at each level",
    "query": "object.union_n([{1: {[2.0]: 3}}, {1.0: {[2]: 3.0}}, {}])",
    "value": "{\"1.0\":{\"[2]\":3.0}}"
  },
  {
    "id": "an intervening null discards the earlier subtree",
    "query": "object.union_n(input)",
    "input": "[{\"a\":{\"x\":1}}, {\"a\":null}, {\"a\":{\"y\":2}}, {\"a\":{\"z\":3}}]",
    "value": "{\"a\":{\"y\":2,\"z\":3}}"
  },
  {"id": "empty array", "query": "object.union_n([])", "value": "{}"},
  {
    "id": "first invalid binary operand",
    "query": "object.union(input[0], input[1])",
    "input": "[null,false]",
    "strict": true,
    "error": "object.union: operand 1 must be object but got null"
  },
  {
    "id": "first invalid array element",
    "query": "object.union_n(input)",
    "input": "[{},false,null]",
    "strict": true,
    "error": "object.union_n: operand 1 must be array of objects but got array containing boolean"
  }
];

for (const c of cases) {
  const expected = c.error
    ? errorRecordText('eval_type_error', c.error)
    : resultRecordText(resultSetText([{ expressions: [{ text: c.query, value: parseExact(c.value) }] }]));
  const actual = runCase(rego, c);
  if (actual !== expected) throw new Error(`${c.id} expected ${expected}, got ${actual}`);
}
