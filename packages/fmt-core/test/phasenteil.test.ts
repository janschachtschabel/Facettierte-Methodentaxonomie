import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { phasenteilWert, stelleImPlan, wertMitPhase, type Phasenteil } from '../src/phasenteil.js';
import { nachMethodenwert, type Methodenwerte } from '../src/methodenwerte.js';
import type { Baustein } from '../src/types.js';

const dataDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../../data');
const pt = JSON.parse(fs.readFileSync(path.join(dataDir, 'phasenteil.json'), 'utf8')) as Phasenteil;
const b = (kennung: string, rest: Partial<Baustein> = {}) =>
  ({ kennung, name: kennung, reichweite: 'r2', dauerMin: 10, dauerMax: 20, interaktion: ['partner'], ...rest }) as unknown as Baustein;

describe('Phasenteil (Merkmale je Phase, B-ohne, 31.12.)', () => {
  it('Stelle des Schritts im Plan', () => {
    expect(stelleImPlan(0, 1)).toBe('erste');
    expect(stelleImPlan(0, 4)).toBe('erste');
    expect(stelleImPlan(2, 4)).toBe('mitte');
    expect(stelleImPlan(3, 4)).toBe('letzte');
  });

  // Prüfwerte aus evaluation/methodenwahl/verbesserung/PHASENTEIL.md (L frei gesetzt, PW aus data/methodenwerte.json).
  it.each([
    ['blitzlicht', 'orientierung', 'erste', 6.2, -0.704843, 4.942075],
    ['gruppenpuzzle', 'erwerb', 'mitte', 5.0, 1.176777, 1.561356],
    ['partnerarbeit', 'anwendung', 'mitte', 7.5, 0.858906, 2.995899],
    ['stummer-impuls', 'orientierung', 'erste', 4.1, 1.244423, 5.572377],
    ['lerntagebuch', 'metakognition', 'letzte', 3.3, 3.117548, 6.044388]
  ] as const)('rechnet wie die Messung: %s', (kennung, funktion, stelle, L, PW, erwartet) => {
    expect(wertMitPhase(pt, L, PW, [funktion], stelle, b(kennung))).toBeCloseTo(erwartet, 5);
  });

  it('mehrere Lernfunktionen zählen je mit 1/n, unbekannte tragen nichts', () => {
    const e = phasenteilWert(pt, ['erwerb'], 'mitte', b('gruppenpuzzle'));
    const v = phasenteilWert(pt, ['verstehen'], 'mitte', b('gruppenpuzzle'));
    const s = phasenteilWert(pt, [], 'mitte', b('gruppenpuzzle'));
    expect(phasenteilWert(pt, ['erwerb', 'verstehen'], 'mitte', b('gruppenpuzzle'))).toBeCloseTo((e + v) / 2, 9);
    expect(phasenteilWert(pt, ['gibtsnicht'], 'mitte', b('gruppenpuzzle'))).toBeCloseTo(s, 9);
  });

  it('weitere Angaben des Schritts (gewählte Sozialform) zählen mit Gewicht 1', () => {
    const sf = JSON.parse(fs.readFileSync(path.join(dataDir, 'entwurf/phasenteil-sf.json'), 'utf8')) as Phasenteil;
    expect(sf.variante).toBe('b-sf-regel');
    const ohne = phasenteilWert(sf, ['erwerb'], 'mitte', b('gruppenpuzzle'));
    const zeile = sf.angaben['sf=gruppen-arbeitsteilig'];
    const extra = sf.methodenmerkmale.gruppenpuzzle.reduce((s, m) => s + (zeile[m] ?? 0), 0);
    expect(extra).not.toBe(0);
    expect(phasenteilWert(sf, ['erwerb'], 'mitte', b('gruppenpuzzle'), ['sf=gruppen-arbeitsteilig'])).toBeCloseTo(ohne + extra, 9);
  });

  it('eine Methode ohne Eintrag nimmt ihre Merkmale für die Werte', () => {
    expect(phasenteilWert(pt, ['erwerb'], 'mitte', b('ganz-neu'))).not.toBe(0);
  });

  it('ordnet die Kandidaten eines Schritts mit dem Phasenteil', () => {
    const T: Methodenwerte = { version: 1, grund: {}, grundNeu: 0, gewichte: {}, phasen: { basis: {}, methoden: {} } };
    const teil: Phasenteil = {
      ...pt,
      beta_stundenwert: 1,
      gamma_phasenwert: 1,
      angaben: { 'stelle=erste': { 'interaktion=einzel': 2 } },
      methodenmerkmale: { a: ['interaktion=partner'], c: ['interaktion=einzel'] }
    };
    const k = [b('a'), b('c')];
    expect(nachMethodenwert(T, [], [], k, new Set(), () => 0, 'wert').map((x) => x.kennung)).toEqual(['a', 'c']);
    expect(nachMethodenwert(T, [], [], k, new Set(), () => 0, 'wert', { teil, stelle: 'erste' }).map((x) => x.kennung)).toEqual(['c', 'a']);
  });
});
