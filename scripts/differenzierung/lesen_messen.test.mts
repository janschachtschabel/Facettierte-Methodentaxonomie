import assert from 'node:assert/strict';
import { test } from 'node:test';
import { alsAppWerte, zaehle } from './lesen_messen.mts';

test('Etiketten des Stundenlesers in Werten der App', () => {
  assert.deepEqual(alsAppWerte({ differenzierungsart: [['niveaus', 'produkt']], zuweisung: ['lernende'], unterschied: [['grundlagen']] }), {
    formen: ['niveaus'], spannweite: ['verschieden'], dimensionen: ['vorwissen'], steuerung: ['lernende'], ziel: [], grundlage: []
  });
});

test('zählt behauptete, bestätigte und gefundene Werte je Feld', () => {
  const z = zaehle([
    { gold: { formen: ['niveaus'] }, lesung: { formen: ['niveaus', 'zeit'] } },
    { gold: { formen: ['hilfen'] }, lesung: { formen: [] } }
  ]);
  assert.deepEqual(z.formen, { behauptet: 2, bestaetigt: 1, etiketten: 2, gefunden: 1 });
});
