// L068-walk: every value in a document, including the root, in depth-first order.

import { mapChildren } from '../core/ast.js';
import { walk as visitTerms } from '../core/ast-walk.js';
import { afterStages } from '../core/compile.js';
import { CODES, regoError } from '../core/errors.js';
import { evaluate, first, intercept, match } from '../core/eval.js';
import { isReady } from '../core/iteration.js';
import { defineBuiltin } from '../core/registry.js';
import { argumentValues, entriesOf, isDynamic, matchAll } from '../core/rule-values.js';
import { arrayOf, holds, isArray } from '../core/value.js';
import { valueStep } from '../eval/eval/lookup.js';

// A fixed key in an explicit path is a lookup. This matters for array indices
// written with an exponent and for sets, which return the requested key itself.
function children(value, key) {
  if (key === undefined) return entriesOf(value);
  const child = valueStep(value, key);
  return child === undefined ? [] : [[key, child]];
}

// Each result keeps its own path while the traversal reuses the stack for siblings.
// entriesOf gives array indices, object keys and set members (each its own key).
function* visit(value, path, pattern) {
  if (pattern === undefined || path.length === pattern.length) {
    yield arrayOf([arrayOf(path), value]);
    if (pattern !== undefined) return;
  }
  for (const [key, child] of children(value, pattern?.[path.length])) {
    path.push(key);
    yield* visit(child, path, pattern);
    path.pop();
  }
}

defineBuiltin('walk', { relation: ([root]) => visit(root, []) });

// Evaluate independent refs and calls in the output before iterating. An
// expression like i - 1 in [[i - 1], i] needs a binding from the pattern
// itself. Match its position to a fresh local and check it afterwards.
function* outputs(output, env) {
  if (!isDynamic(output)) {
    yield { pattern: output, env, checks: [], names: [] };
    return;
  }
  const parts = [];
  const checks = [];
  const names = [];
  const locals = new Map();
  let index = 0;
  visitTerms([output], (term) => {
    if (term.kind.endsWith('Term')) return true;
    if (!isDynamic(term)) return false;
    if (isReady([term], env)) parts.push(term);
    else {
      while (env.isBound(`$walk${index}`)) index += 1;
      const name = `$walk${index++}`;
      names.push(name);
      checks.push(term);
      locals.set(term, { kind: 'Var', name, text: term.text });
    }
    return false;
  });
  const plug = (term) => locals.get(term) ?? mapChildren(term, plug);
  for (const [values, bound] of argumentValues(parts, env)) {
    parts.forEach((part, i) => locals.set(part, { kind: 'Scalar', value: values[i], text: part.text }));
    yield { pattern: plug(output), env: bound, checks, names };
  }
}

// An unbound key in an array pattern leaves that level open for enumeration.
function pathOf(output, env) {
  const known = (term) => first(term, env)?.[0];
  if (output.kind !== 'ArrayTerm') {
    const pair = known(output);
    return isArray(pair) && isArray(pair[0]) ? pair[0] : undefined;
  }
  const path = output.items[0];
  if (path?.kind === 'ArrayTerm') return path.items.map(known);
  const value = path && known(path);
  return isArray(value) ? value : undefined;
}

function* matchPairs(root, { pattern, env, checks, names }) {
  for (const pair of visit(root, [], pathOf(pattern, env))) {
    for (const bound of match(pattern, pair, env)) {
      const values = names.map((name) => bound.lookup(name));
      for (const result of matchAll(checks, values, 0, bound)) yield [true, result];
    }
  }
}

function* walkPattern([input, output], env) {
  for (const [root, start] of evaluate(input, env)) {
    for (const plan of outputs(output, start)) yield* matchPairs(root, plan);
  }
}

const isWalk = (term) => term.kind === 'Call' && term.target?.kind === 'builtin' && term.target.name === 'walk';

// The relation receives input values only. Keep the explicit output term
// available for path lookups, leaving a free path to the regular evaluator.
intercept('node', 'Call', (call, env, next) => {
  if (!isWalk(call) || call.args.length !== 2) return next();
  const output = call.args[1];
  const path = output.kind === 'ArrayTerm' ? output.items[0] : output;
  if (path?.kind === 'Var' && !env.isBound(path.name) && !isDynamic(output)) return next();
  return walkPattern(call.args, env);
});

// A set literal cannot be a path, even when the type checker treats an
// empty set nested in an open pattern as compatible with any type. OPA
// skips type checks inside the body of every.
function checkPath(term) {
  if (term.kind === 'Every') return false;
  if (!isWalk(term)) return true;
  const output = term.args[1];
  if (output?.kind === 'ArrayTerm' && output.items[0]?.kind === 'SetTerm') {
    throw regoError(CODES.type, 'walk: invalid argument(s)');
  }
  return true;
}

// A query that directly iterates a relation drops false results. A walk
// inside a comprehension iterates only within the comprehension.
const iterating = new WeakSet();
afterStages(({ modules, query }) => {
  visitTerms([...modules.flatMap((mod) => mod.rules), ...query], checkPath);
  const top = query[0]?.term;
  if (query.length !== 1 || !top || query[0].negated || isWalk(top)) return;
  visitTerms(query, (term) => {
    if (isWalk(term)) iterating.add(top);
    return !term.kind.endsWith('Compr');
  });
});

function* successful(results) {
  for (const result of results) if (holds(result[0])) yield result;
}

for (const kind of ['Call', 'Ref', 'Scalar']) {
  intercept('node', kind, (term, env, next) => iterating.has(term) ? successful(next()) : next());
}
