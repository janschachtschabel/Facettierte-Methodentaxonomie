import { describe, it, expect } from 'vitest';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadFmtData } from '../src/load-data.js';
import { createMatcher, createValidator, kettenMerkmale, kettenWahrscheinlichkeiten, modellDarf, modellKette } from '../src/index.js';
import type { Kettenmodell, MatchResult } from '../src/index.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..', '..');
const D = loadFmtData(path.join(ROOT, 'data'));
const V = createValidator(D);
const M = createMatcher(D, V);
const OHNE = createMatcher({ ...D, kettenmodell: undefined }, V);
const kette = (r: MatchResult) => (r.modus === 'ablauf' ? r.kette?.id : undefined);
const grund = (r: MatchResult) => (r.modus === 'ablauf' ? r.kettenGrund : undefined);

/** Kleines Modell: das Wort „spiel“ zieht zur Kette b. */
const klein: Kettenmodell = {
  version: 1,
  merkmale: ['regel=a', 'w:spielen'],
  klassen: ['a', 'b'],
  gewichte: [
    [1, 0],
    [0, 3]
  ],
  achsen: [0, 0],
  delta: 0.1,
  schwach: ['standard'],
  leserSchwach: ['produktion'],
  geschuetzt: ['ansatz:a']
};

describe('Gelernte Kettenwahl: Bausteine', () => {
  it('Merkmale: Regelkette, gelesene Werte wie Python, Zeitstufe, Wortanfänge', () => {
    const f = kettenMerkmale('Wir spielen Fußball', { fachbereich: 'sport', ohneInternet: true, zeitMin: 45, thema: 'x' }, undefined);
    expect([...f].sort()).toEqual(['fachbereich=sport', 'ohneInternet=True', 'regel=None', 'w:fußball', 'w:spielen', 'zeit=<=50'].sort());
  });

  it('Wahrscheinlichkeiten summieren sich zu 1', () => {
    const p = kettenWahrscheinlichkeiten(klein, new Set(['regel=a', 'w:spielen']));
    expect([...p.values()].reduce((a, b) => a + b, 0)).toBeCloseTo(1, 10);
    expect(p.get('b')!).toBeGreaterThan(p.get('a')!);
  });

  it('das Modell wählt nur mit Vorsprung delta und nie die Regelkette selbst', () => {
    expect(modellKette(klein, 'wir spielen', {}, 'a')?.kette).toBe('b');
    expect(modellKette(klein, 'wir rechnen', {}, 'a')).toBeNull();
    expect(modellKette({ ...klein, delta: 0.99 }, 'wir spielen', {}, 'a')).toBeNull();
  });

  it('modellDarf: schwache Gründe ja, Leser nur bei leserSchwach, geschützte Paare nie', () => {
    expect(modellDarf(klein, 'standard', 'a')).toBe(true);
    expect(modellDarf(klein, 'verb', 'a')).toBe(false);
    expect(modellDarf(klein, 'zielart-leser', 'produktion')).toBe(true);
    expect(modellDarf(klein, 'zielart-leser', 'konzeptaufbau')).toBe(false);
    expect(modellDarf({ ...klein, schwach: ['ansatz'] }, 'ansatz', 'a')).toBe(false);
  });
});

describe('Gelernte Kettenwahl im Matcher', () => {
  it('das Modell liegt im Datenstand und kennt alle Ketten, die es wählt', () => {
    expect(D.kettenmodell).toBeDefined();
    const ids = new Set(D.ketten.map((k) => k.id));
    for (const k of D.kettenmodell!.klassen) expect(ids.has(k), k).toBe(true);
    expect(D.kettenmodell!.gewichte.length).toBe(D.kettenmodell!.klassen.length);
    for (const z of D.kettenmodell!.gewichte) expect(z.length).toBe(D.kettenmodell!.merkmale.length);
  });

  it('eine überstimmte Kette nennt den Grund und schreibt eine Annahme', () => {
    const r = M.zuordnen({ text: 'Kunst Klasse 8: Perspektive zeichnen, 45 Minuten' });
    expect(grund(OHNE.zuordnen({ text: 'Kunst Klasse 8: Perspektive zeichnen, 45 Minuten' }))).toBe('zielart-leser');
    expect(grund(r)).toBe('modell:zielart-leser');
    expect(JSON.stringify(r.modus === 'ablauf' && r.pflichtangaben)).toContain('gelernte Kettenwahl');
  });

  it('ausdrückliche Zielart und ausdrücklicher Zieltyp bleiben', () => {
    const text = 'Informatik Klasse 10: Schleifen in Python programmieren, 90 Minuten';
    expect(kette(M.zuordnen({ text, zieltyp: 'produktion' }))).toBe('produktion');
    const z = M.zuordnen({ text, zielart: 'gestalten' });
    expect(grund(z)?.startsWith('modell:')).toBe(false);
  });

  it('ein genannter Lehrervortrag bleibt direkte Instruktion', () => {
    const text = 'Geschichte Klasse 9, Weimarer Republik, 90 Minuten, Lehrervortrag';
    expect(kette(M.zuordnen({ text }))).toBe('direkte-instruktion');
  });

  it('Sport und genannte Kettenwörter überstimmt das Modell nicht', () => {
    for (const text of ['Sport Klasse 8: Weitsprung, 45 Minuten', 'Physik Klasse 8: Experiment zum Ohmschen Gesetz, 90 Minuten']) {
      const r = M.zuordnen({ text });
      expect(grund(r)?.startsWith('modell:'), text).toBe(false);
    }
  });
});
