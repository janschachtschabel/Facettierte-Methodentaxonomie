import assert from 'node:assert/strict';
import { test } from 'node:test';
import { holm, mcnemar } from './statistik.mts';

test('McNemar exakt: ohne Abweichung p = 1', () => {
  assert.equal(mcnemar(0, 0), 1);
});

test('McNemar exakt: 10 gegen 0 ergibt zweiseitig 2 · 0,5^10', () => {
  assert.ok(Math.abs(mcnemar(10, 0) - 2 / 1024) < 1e-12);
  assert.equal(mcnemar(3, 7), mcnemar(7, 3));
});

test('McNemar exakt: 5 gegen 5 ergibt 1', () => {
  assert.equal(mcnemar(5, 5), 1);
});

test('Holm: sortiert, multipliziert, hält die Reihenfolge ein und kappt bei 1', () => {
  assert.deepEqual(holm({ a: 0.01, b: 0.04, c: 0.03 }), { a: 0.03, b: 0.06, c: 0.06 });
  assert.deepEqual(holm({ a: 0.9, b: 0.8 }), { a: 1, b: 1 });
});
