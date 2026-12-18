// L064-json-patch: RFC 6902 operations on Rego values and RFC 6901 token escaping.

import { builtinError, operandError, operandOf } from '../core/operands.js';
import { defineBuiltin } from '../core/registry.js';
import { textOf } from '../core/text.js';
import { equal, isArray, isObject, isString, typeName } from '../core/value.js';
import { EditTree } from './json-patch/edit-tree.js';

const PATCH = 'json.patch';

function pointerEscape([value]) {
  return operandOf('json.pointer_escape', 1, value, 'string').replaceAll('~', '~0').replaceAll('/', '~1');
}

// Array paths contain literal Rego keys. Only the empty string denotes the root
// among string paths. A nonempty run of slashes alone addresses the empty key.
function pathOf(value) {
  if (isArray(value)) return value;
  if (!isString(value)) {
    throw operandError(PATCH, 2,
      `must be one of {set, array} containing string paths or array of path segments but got ${typeName(value)}`);
  }
  if (value === '') return [];
  return value.replace(/^\/+/, '').split('/').map((s) => s.replaceAll('~1', '/').replaceAll('~0', '~'));
}

function required(patch, name) {
  const value = patch.get(name);
  if (value === undefined) throw builtinError(PATCH, `missing required attribute '${name}'`);
  return value;
}

function testValue(found, expected) {
  if (found !== undefined && equal(found, expected)) return;
  const actual = found === undefined ? '<nil>' : textOf(found);
  throw builtinError(PATCH, `value from EditTree != patch value.\n\nExpected: ${textOf(expected)}\n\nFound: ${actual}`);
}

// Resolve each attribute when the operation needs it. In particular, replace
// deletes before checking value, and move resolves its destination after deletion.
function apply(tree, patch) {
  if (!isObject(patch)) {
    throw builtinError(PATCH, 'must be an array of JSON-Patch objects, but at least one element is not an object');
  }
  const target = required(patch, 'path');
  const op = required(patch, 'op');
  if (!isString(op)) throw builtinError(PATCH, `attribute 'op' must be a string but found: ${typeName(op)}`);
  const path = pathOf(target);
  switch (op) {
    case 'add':
    case 'replace':
      if (op === 'replace') tree.remove(path);
      return tree.insert(path, required(patch, 'value'));
    case 'remove':
      return tree.remove(path);
    case 'copy':
    case 'move': {
      const from = pathOf(required(patch, 'from'));
      const value = tree.read(from);
      if (op === 'move') tree.remove(from);
      return tree.insert(path, value);
    }
    case 'test':
      return testValue(tree.read(path), required(patch, 'value'));
    default:
      throw builtinError(PATCH, `unrecognized op: '${op}'`);
  }
}

function jsonPatch([document, patches]) {
  const tree = new EditTree(document);
  for (const patch of operandOf(PATCH, 2, patches, 'array')) apply(tree, patch);
  return tree.render();
}

defineBuiltin(PATCH, { fn: jsonPatch });
defineBuiltin('json.pointer_escape', { fn: pointerEscape });
