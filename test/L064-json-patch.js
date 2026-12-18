// L064 regression cases checked against OPA v1.23.0. Each query is a single
// expression. Expected values are canonical JSON text so numeric spelling matters.
import { rego, RegoError } from '../src/index.js';

const cases = [
  {
    "id": "L064.focused.array-lookup",
    "query": "json.patch([1,2,3], [{\"op\":\"remove\",\"path\":\"0\"},{\"op\":\"copy\",\"from\":\"0\",\"path\":\"-\"}])",
    "strict": true,
    "expect": {"value":"[1,3,1]"}
  },
  {
    "id": "L064.focused.copy-snapshot",
    "query": "json.patch({\"a\":[1]}, [{\"op\":\"copy\",\"from\":\"a\",\"path\":\"b\"},{\"op\":\"add\",\"path\":\"a/-\",\"value\":2}])",
    "strict": true,
    "expect": {"value":"{\"a\":[1,2],\"b\":[1]}"}
  },
  {
    "id": "L064.focused.deleted-composite",
    "query": "json.patch({\"a\":{}}, [{\"op\":\"move\",\"from\":\"/a\",\"path\":\"/a/b\"}])",
    "strict": true,
    "expect": {"error":{"code":"eval_builtin_error","message":"json.patch: cannot unfold the already deleted composite node for key \"a\""}}
  },
  {
    "id": "L064.focused.escape-type",
    "query": "json.pointer_escape(input)",
    "input": "[]",
    "strict": true,
    "expect": {"error":{"code":"eval_type_error","message":"json.pointer_escape: operand 1 must be string but got array"}}
  },
  {
    "id": "L064.focused.index-format",
    "query": "json.patch([0,1], [{\"op\":\"remove\",\"path\":\"/01\"}])",
    "strict": true,
    "expect": {"error":{"code":"eval_builtin_error","message":"json.patch: leading zeros are not allowed in JSON paths"}}
  },
  {
    "id": "L064.focused.index-range",
    "query": "json.patch([0], [{\"op\":\"test\",\"path\":\"/9223372036854775807\",\"value\":0}])",
    "strict": true,
    "expect": {"error":{"code":"eval_builtin_error","message":"json.patch: path 9223372036854775807 does not exist in array term [0]"}}
  },
  {
    "id": "L064.focused.mixed-shift",
    "query": "json.patch([0,1], [{\"op\":\"add\",\"path\":\"1\",\"value\":[7]},{\"op\":\"add\",\"path\":\"2\",\"value\":8},{\"op\":\"remove\",\"path\":\"0\"},{\"op\":\"test\",\"path\":\"1\",\"value\":1}])",
    "strict": true,
    "expect": {"value":"[[7],1,1]"}
  },
  {
    "id": "L064.focused.move-index",
    "query": "json.patch([\"a\",\"b\",\"c\"], [{\"op\":\"move\",\"from\":[0],\"path\":\"/2\"}])",
    "strict": true,
    "expect": {"value":"[\"b\",\"c\",\"a\"]"}
  },
  {
    "id": "L064.focused.non-strict-test",
    "query": "json.patch({}, [{\"op\":\"add\",\"path\":\"k\",\"value\":1},{\"op\":\"test\",\"path\":\"k\",\"value\":3}])",
    "strict": false,
    "expect": {"result":[]}
  },
  {
    "id": "L064.focused.operation-type",
    "query": "json.patch({}, input)",
    "input": "[{\"path\":\"\",\"op\":1}]",
    "strict": true,
    "expect": {"error":{"code":"eval_builtin_error","message":"json.patch: attribute 'op' must be a string but found: number"}}
  },
  {
    "id": "L064.focused.patch-type",
    "query": "json.patch({}, input)",
    "input": "{}",
    "strict": true,
    "expect": {"error":{"code":"eval_type_error","message":"json.patch: operand 2 must be array but got object"}}
  },
  {
    "id": "L064.focused.path-type",
    "query": "json.patch({}, [{\"op\":\"move\",\"from\":false,\"path\":\"a\"}])",
    "strict": true,
    "expect": {"error":{"code":"eval_type_error","message":"json.patch: operand 2 must be one of {set, array} containing string paths or array of path segments but got boolean"}}
  },
  {
    "id": "L064.focused.pointer-escape",
    "query": "json.pointer_escape(\"雪/🐘~~1\")",
    "strict": true,
    "expect": {"value":"\"雪~1🐘~0~01\""}
  },
  {
    "id": "L064.focused.pointer-order",
    "query": "json.patch({}, [{\"op\":\"add\",\"path\":\"///a~1b~01\",\"value\":1},{\"op\":\"add\",\"path\":[\"~1\"],\"value\":2}])",
    "strict": true,
    "expect": {"value":"{\"a/b~1\":1,\"~1\":2}"}
  },
  {
    "id": "L064.focused.replace",
    "query": "json.patch(null, [{\"op\":\"replace\",\"path\":\"\",\"value\":[2,3]}])",
    "strict": true,
    "expect": {"value":"[2,3]"}
  },
  {
    "id": "L064.focused.replace-missing",
    "query": "json.patch({}, [{\"op\":\"replace\",\"path\":\"/a\"}])",
    "strict": true,
    "expect": {"error":{"code":"eval_builtin_error","message":"json.patch: cannot delete child key \"a\" that does not exist"}}
  },
  {
    "id": "L064.focused.root",
    "query": "json.patch({}, [{\"op\":\"add\",\"path\":[],\"value\":{}},{\"op\":\"add\",\"path\":\"/\",\"value\":false}])",
    "strict": true,
    "expect": {"value":"{\"\":false}"}
  },
  {
    "id": "L064.focused.set-member",
    "query": "json.patch({[1],[1,2]}, [{\"op\":\"add\",\"path\":[[1],1],\"value\":2},{\"op\":\"add\",\"path\":[[1,2],\"-\"],\"value\":3}])",
    "strict": true,
    "expect": {"value":"[[1,2,3]]"}
  },
  {
    "id": "L064.focused.set-mismatch",
    "query": "json.patch({\"a\"}, [{\"op\":\"add\",\"path\":\"/x\",\"value\":\"y\"}])",
    "strict": true,
    "expect": {"error":{"code":"eval_builtin_error","message":"json.patch: set key \"x\" does not equal value to be inserted \"y\""}}
  },
  {
    "id": "L064.focused.set-move",
    "query": "json.patch({\"a\":{\"x\"},\"b\":set()}, [{\"op\":\"move\",\"from\":\"a/x\",\"path\":\"b/x\"}])",
    "strict": true,
    "expect": {"value":"{\"a\":[],\"b\":[\"x\"]}"}
  },
  {
    "id": "L064.focused.strict-test",
    "query": "json.patch({1,2}, [{\"op\":\"test\",\"path\":\"\",\"value\":[1,2]}])",
    "strict": true,
    "expect": {"error":{"code":"eval_builtin_error","message":"json.patch: value from EditTree != patch value.\n\nExpected: [1, 2]\n\nFound: {1, 2}"}}
  },
  {
    "id": "L064.focused.typed-key",
    "query": "json.patch({1.0:null}, [{\"op\":\"test\",\"path\":[1],\"value\":null},{\"op\":\"add\",\"path\":[false],\"value\":1.00}])",
    "strict": true,
    "expect": {"value":"{\"1\":null,\"false\":1.00}"}
  }
];

function check(c) {
  let result;
  try {
    result = rego(c);
  } catch (err) {
    const expected = c.expect.error;
    if (err instanceof RegoError && err.code === expected?.code && err.message === expected.message) return;
    throw err;
  }
  if (c.expect.error) throw new Error(`${c.id} expected ${c.expect.error.message}, got ${result}`);
  const expected = c.expect.result
    ? JSON.stringify(c.expect.result)
    : `[{"expressions":[{"text":${JSON.stringify(c.query)},"value":${c.expect.value}}]}]`;
  if (result !== expected) throw new Error(`${c.id} expected ${expected}, got ${result}`);
}

for (const c of cases) check(c);
