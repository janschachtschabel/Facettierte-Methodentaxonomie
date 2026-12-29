import assert from 'node:assert/strict';
import { test } from 'node:test';
import { mitZuerst, verschieden } from './hilfen_paare.mts';

test('gleiche erste Hilfen in anderer Reihenfolge sind nicht verschieden', () => {
  assert.equal(verschieden(['a', 'b', 'c', 'd'], ['c', 'a', 'b', 'x']), false);
  assert.equal(verschieden(['a', 'b', 'c'], ['a', 'b', 'd']), true);
});

test('die Reihenfolge im Paar hängt nur an der Kennung', () => {
  assert.equal(mitZuerst('BE-0001'), mitZuerst('BE-0001'));
  const n = Array.from({ length: 200 }, (_, i) => mitZuerst(`BE-${i}`)).filter(Boolean).length;
  assert.ok(n > 70 && n < 130);
});
