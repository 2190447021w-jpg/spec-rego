// L052-object-union: recursive, right-biased object merges.

import { operandElementError, operandOf } from '../core/operands.js';
import { defineBuiltin } from '../core/registry.js';
import { equal, isObject, keyOf, objectOf } from '../core/value.js';

// Group by Rego key so each merged object is built once. A non-object at a key
// replaces all earlier values there, even if another object follows it.
function merge(objects, keySpelling) {
  const fields = new Map();
  for (const obj of objects) {
    for (const [key, value] of obj) {
      const id = keyOf(key);
      const field = fields.get(id);
      if (!field) {
        fields.set(id, { key, values: [value] });
        continue;
      }
      if (keySpelling === 'last') field.key = key;
      if (isObject(field.values[0]) && isObject(value)) field.values.push(value);
      else field.values = [value];
    }
  }

  const pairs = [];
  for (const { key, values } of fields.values()) {
    pairs.push([key, values.length === 1 ? values[0] : merge(values, keySpelling)]);
  }
  return objectOf(pairs);
}

function union([left, right], { name }) {
  operandOf(name, 1, left, 'object');
  operandOf(name, 2, right, 'object');
  if (left.size === 0) return right;
  // Only the binary call checks whole-object equality. This preserves the
  // left operand's number spellings even in values such as 1.0 versus 1.
  if (right.size === 0 || (left.size === right.size && equal(left, right))) return left;
  return merge([left, right], 'first');
}

function unionN([objects], { name }) {
  operandOf(name, 1, objects, 'array');
  for (const obj of objects) {
    if (!isObject(obj)) throw operandElementError(name, 1, objects, obj, 'object');
  }
  return objects.length === 1 ? objects[0] : merge(objects, 'last');
}

defineBuiltin('object.union', { fn: union });
defineBuiltin('object.union_n', { fn: unionN });
