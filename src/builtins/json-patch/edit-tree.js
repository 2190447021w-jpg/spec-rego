// Per-call edits over immutable Rego values. Keep the original term at each
// node for path lookups and diagnostics. Only touched children get a subtree.

import { builtinError } from '../../core/operands.js';
import { textOf } from '../../core/text.js';
import {
  arrayOf, equal, isArray, isNumber, isScalar, isSet, isString, keyOf, objectOf, setOf, typeName,
} from '../../core/value.js';

const failure = (message) => builtinError('json.patch', message);

// OPA reads a signed int64 with up to 19 characters after the sign and
// allows a decimal point followed by zeros. Keep large indices exact in errors.
function indexOf(key, length) {
  if (key === '-') return BigInt(length);
  if (!isString(key) && !isNumber(key)) throw failure('invalid type for indexing');
  const text = isString(key) ? key : key.text;
  const digits = text.replace(/^[+-]/, '');
  const invalid = isString(key) ? 'invalid string for indexing' : 'invalid number type for indexing';
  if (!digits || digits.length > 19 || !/^\d*(?:\.0*)?$/.test(digits)) throw failure(invalid);
  const n = BigInt(digits.split('.')[0]) * (text[0] === '-' ? -1n : 1n);
  if (BigInt.asIntN(64, n) !== n) throw failure(invalid);
  if (isString(key) && key.length > 1 && key[0] === '0') {
    throw failure('leading zeros are not allowed in JSON paths');
  }
  return n;
}

function scalarError(value, key) {
  const path = key === undefined ? '' : ` for path ${textOf(key)}`;
  const type = typeName(value);
  const name = type[0].toUpperCase() + type.slice(1);
  return failure(`expected composite type${path}, found value: ${textOf(value)} (type: ast.${name})`);
}

function missing(value, key) {
  const path = isSet(value) && isString(key) ? key : textOf(key);
  return failure(`path ${path} does not exist in ${typeName(value)} term ${textOf(value)}`);
}

const deleteBounds = () => failure('index for array delete out of bounds');

export class EditTree {
  #base;
  #deleted = false;
  #displaced = false;
  #children;
  #slots;

  constructor(value) {
    this.#base = value;
  }

  render() {
    if (this.#deleted) return undefined;
    if (this.#slots) {
      return arrayOf(this.#slots.map((slot) => typeof slot === 'number' ? this.#base[slot] : slot.render()));
    }
    if (!this.#children) return this.#base;
    const set = isSet(this.#base);
    const items = [];
    for (const item of this.#base) {
      if (!this.#children.has(keyOf(set ? item : item[0]))) items.push(item);
    }
    for (const [key, child] of this.#children.values()) {
      if (!child.#deleted) items.push(set ? child.render() : [key, child.render()]);
    }
    return set ? setOf(items) : objectOf(items);
  }

  // A composite member of a set can itself have changed through a deeper
  // edit. OPA re-forms the set before using a composite key to address it.
  #prepareKey(key) {
    if (isSet(this.#base) && !isScalar(key)) {
      this.#base = this.render();
      this.#children = undefined;
    }
    this.#children ??= new Map();
    return keyOf(key);
  }

  #child(key, action) {
    const id = this.#prepareKey(key);
    const entry = this.#children.get(id);
    if (entry) {
      const child = entry[1];
      if (child.#deleted) {
        const kind = isScalar(child.#base) ? 'scalar' : 'composite';
        throw failure(`cannot ${action} the already deleted ${kind} node for key ${textOf(key)}`);
      }
      return child;
    }
    if (!this.#base.has(key)) {
      if (action === 'delete') throw failure(`cannot delete child key ${textOf(key)} that does not exist`);
      throw missing(this.#base, key);
    }
    const child = new EditTree(isSet(this.#base) ? key : this.#base.get(key));
    this.#children.set(id, [key, child]);
    return child;
  }

  // Positions shift with insertions and deletions. Untouched slots retain
  // their original positions for rendering, but OPA's first traversal of a
  // slot looks up the requested index in the original array.
  #arrayIndex(key) {
    this.#slots ??= this.#base.map((_, i) => i);
    return indexOf(key, this.#slots.length);
  }

  // When a scalar edit shifts into a composite edit's old position, OPA
  // drops its lookup entry. Preserve the value for rendering, but a later
  // read of that slot has to look it up in the original array again.
  #markDisplaced(index, direction) {
    for (let i = index + 1; i < this.#slots.length; i++) {
      const moved = this.#slots[i];
      const previous = this.#slots[i + direction];
      if (moved instanceof EditTree && isScalar(moved.#base) &&
          previous instanceof EditTree && !isScalar(previous.#base)) {
        moved.#displaced = true;
      }
    }
  }

  #arrayChild(key) {
    const i = this.#arrayIndex(key);
    const slot = this.#slots[i];
    if (slot instanceof EditTree && !slot.#displaced) return slot;
    if (i < 0 || i >= this.#base.length) {
      throw failure(`path ${i} does not exist in array term ${textOf(this.#base)}`);
    }
    if (i >= this.#slots.length) throw deleteBounds();
    const child = new EditTree(this.#base[i]);
    this.#slots[i] = child;
    // Unfolding an untouched slot is itself a delete followed by an insert.
    this.#markDisplaced(Number(i), 1);
    return child;
  }

  #walk(path) {
    let node = this;
    for (const key of path) {
      if (node.#deleted) throw failure('nil value encountered where composite value was expected');
      if (isScalar(node.#base)) throw scalarError(node.#base, key);
      node = isArray(node.#base) ? node.#arrayChild(key) : node.#child(key, 'unfold');
    }
    return node;
  }

  read(path) {
    return this.#walk(path).render();
  }

  remove(path) {
    const parent = this.#walk(path.slice(0, -1));
    if (parent.#deleted) throw failure('deleted node encountered during delete operation');
    if (!path.length) {
      this.#deleted = true;
      return;
    }
    const key = path.at(-1);
    if (isScalar(parent.#base)) throw scalarError(parent.#base);
    if (isArray(parent.#base)) {
      const i = parent.#arrayIndex(key);
      if (i < 0 || i >= parent.#slots.length) throw deleteBounds();
      parent.#slots.splice(Number(i), 1);
      parent.#markDisplaced(Number(i), -1);
    } else {
      parent.#child(key, 'delete').#deleted = true;
    }
  }

  insert(path, value) {
    if (value === undefined) throw failure('cannot insert nil value into EditTree');
    if (!path.length) {
      this.#base = value;
      this.#deleted = false;
      this.#children = undefined;
      this.#slots = undefined;
      return;
    }
    const parent = this.#walk(path.slice(0, -1));
    const key = path.at(-1);
    if (parent.#deleted) throw failure('deleted node encountered during insert operation');
    if (isScalar(parent.#base)) throw scalarError(parent.#base);
    if (isArray(parent.#base)) {
      const i = parent.#arrayIndex(key);
      if (i < 0 || i > parent.#slots.length) throw failure('index for array insertion out of bounds');
      parent.#slots.splice(Number(i), 0, new EditTree(value));
      parent.#markDisplaced(Number(i), 1);
    } else {
      if (isSet(parent.#base) && !equal(key, value)) {
        throw failure(`set key ${textOf(key)} does not equal value to be inserted ${textOf(value)}`);
      }
      const id = parent.#prepareKey(key);
      parent.#children.set(id, [key, new EditTree(value)]);
    }
  }
}
