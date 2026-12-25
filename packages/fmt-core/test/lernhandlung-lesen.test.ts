import { describe, it, expect } from 'vitest';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadFmtData } from '../src/load-data.js';
import { createMatcher, createValidator } from '../src/index.js';

/**
 * Lernhandlung aus dem Freitext (Lesetest 2026-12-04). Die Sätze sind eigene, nicht aus dem Goldsatz.
 */
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..', '..');
const D = loadFmtData(path.join(ROOT, 'data'));
const M = createMatcher(D, createValidator(D));
const h = (t: string) => {
  const k = M.lesen(t).kriterien;
  return [k.handlung, k.handlung2].filter(Boolean);
};

describe('Lernhandlung aus dem Text', () => {
  it('liest das Verb der Lernenden', () => {
    expect(h('Klasse 8, 45 Minuten, die Lernenden untersuchen den pH-Wert von Haushaltsmitteln')).toEqual(['act.investigate']);
    expect(h('Geschichte Klasse 9, zwei Quellen zur Reichsgründung vergleichen, 45 Minuten')).toEqual(['act.compare']);
    expect(h('Kunst Klasse 6, ein Plakat gestalten, 90 Minuten')).toEqual(['act.create']);
    expect(h('Ethik Klasse 10, die Schülerinnen beurteilen einen Fall aus der Medizin')).toEqual(['act.judge']);
  });

  it('liest höchstens zwei Handlungen in der Reihenfolge des Texts', () => {
    expect(h('Physik Klasse 9, Messwerte beschreiben und erklären, 45 Minuten')).toEqual(['act.describe', 'act.explain']);
    expect(h('Klasse 7, beobachten, beschreiben, vergleichen und erklären, 45 Minuten')).toHaveLength(2);
  });

  it('Lesen und Planen führen zur eigentlichen Arbeit hin und stehen an zweiter Stelle', () => {
    expect(h('Deutsch Klasse 8, eine Kurzgeschichte lesen und interpretieren, 45 Minuten')).toEqual(['act.analyse', 'act.read']);
    expect(h('Technik Klasse 9, die Gruppen planen und bauen eine Brücke aus Papier')).toEqual(['act.create', 'act.plan']);
  });

  it('eine erklärende Lehrkraft heißt für die Lernenden: eine Darbietung aufnehmen', () => {
    expect(h('Hochschule, 90 Minuten, die Dozentin erklärt das Modell')).toEqual(['act.listen_watch']);
    expect(h('Klasse 5, ich erkläre die Aufgabe, dann rechnen die Kinder')).toEqual(['act.execute_procedure', 'act.listen_watch']);
  });

  it('eine Fähigkeit oder eine Bitte an die App ist keine Lernhandlung', () => {
    expect(h('Klasse 1, die Kinder lesen noch nicht, Zahlen bis 10, 20 Minuten')).not.toContain('act.read');
    expect(h('Biologie Klasse 8, 45 Minuten, bitte einen Ablauf planen')).not.toContain('act.plan');
  });

  it('Vermuten und Vorhersagen: allein die Handlung, vor einer Prüfung an zweiter Stelle', () => {
    expect(h('Physik Klasse 7, 45 Minuten, die Lernenden sagen voraus, welcher Körper schwimmt')).toEqual(['act.predict']);
    expect(h('Biologie Klasse 6, 45 Minuten, die Kinder sammeln Vermutungen zur Keimung')).toEqual(['act.predict']);
    expect(h('Chemie Klasse 9, 45 Minuten, Hypothesen aufstellen und mit einem Versuch untersuchen')).toEqual(['act.investigate', 'act.predict']);
  });

  it('eine Vermutung der Lehrkraft über die Klasse ist keine Lernhandlung', () => {
    expect(h('Mathe Klasse 8, 45 Minuten, ich vermute, dass viele Lücken haben')).not.toContain('act.predict');
    expect(h('Mathe Klasse 8, 45 Minuten, vermutlich ist die Klasse unruhig')).not.toContain('act.predict');
  });

  it('Verneintes zählt nicht', () => {
    expect(h('Klasse 9, 45 Minuten, nicht präsentieren, Daten auswerten und vergleichen')).not.toContain('act.present');
  });

  it('eine Bewegung schlägt das allgemeine Üben', () => {
    expect(h('Sport Klasse 6, Handstand üben, 45 Minuten')).toEqual(['act.perform_movement']);
  });

  it('ohne Zielart wählt die gelesene Handlung die Kette und sagt es', () => {
    const r = M.zuordnen({ text: 'Klasse 8, 28 Lernende, 45 Minuten, die Lernenden gestalten ein Erklärvideo' });
    const a = r.pflichtangaben?.angenommen.find((x) => x.feld === 'zielart');
    expect(a?.wert).toBe('gestalten');
    expect(a?.grund).toMatch(/laut Text/);
  });
});
