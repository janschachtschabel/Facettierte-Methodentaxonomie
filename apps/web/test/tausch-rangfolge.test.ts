import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createMatcher, createValidator, planeAblauf, planungsDaten, type AblaufMatchResult, type CatalogBundle } from '@fmt/core';
import { rangfolgeFuer, sozialformenFuer } from '../src/planner/tauschKandidaten.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..', '..');
const BUNDLE = JSON.parse(fs.readFileSync(path.join(ROOT, 'dist-data', 'catalog.bundle.json'), 'utf8')) as CatalogBundle;
const DATA = planungsDaten(BUNDLE);
const matcher = createMatcher(DATA, createValidator(DATA));

describe('„Methode tauschen“ liest die Rangfolge des Plans (31.12.)', () => {
  const plan = planeAblauf(matcher, { text: 'Politik, Klasse 9, 90 Minuten: Die Lernenden beurteilen, ob ein Tempolimit sinnvoll ist.' })
    .ergebnis as AblaufMatchResult;

  it('gibt die Rangfolge der Phase, solange der Ablauf so viele Phasen hat wie der Vorschlag', () => {
    const n = plan.schritte!.length;
    const r = rangfolgeFuer(plan, 0, n);
    expect(r.length).toBeGreaterThan(0);
    expect(r).toEqual(plan.schritte![0].rangfolge);
    expect(rangfolgeFuer(plan, 0, n + 1)).toEqual([]);
    expect(rangfolgeFuer(null, 0, n)).toEqual([]);
  });
});

describe('Sozialform dieser Phase sperrt, was Anzahl und Raum nicht zulassen (31.12.)', () => {
  it('liest die möglichen Formen der Phase; ohne passenden Vorschlag ist nichts gesperrt', () => {
    const plan = planeAblauf(matcher, { text: 'Politik, Klasse 9, 2 Lernende, 90 Minuten: Die Lernenden beurteilen, ob ein Tempolimit sinnvoll ist.' })
      .ergebnis as AblaufMatchResult;
    const n = plan.schritte!.length;
    expect(sozialformenFuer(plan, 0, n)).toEqual(plan.schritte![0].sozialformen);
    expect(sozialformenFuer(plan, 0, n)).not.toContain('gruppen-gleich');
    expect(sozialformenFuer(plan, 0, n + 1)).toBeUndefined();
    expect(sozialformenFuer(null, 0, n)).toBeUndefined();
  });

  it('nur bei selbst eingegebener Anzahl oder selbst gewähltem Raum, nicht bei aus dem Text gelesenen', () => {
    const plan = planeAblauf(matcher, { text: 'Politik, Klasse 9, 2 Lernende, 90 Minuten: Die Lernenden beurteilen, ob ein Tempolimit sinnvoll ist.' })
      .ergebnis as AblaufMatchResult;
    const n = plan.schritte!.length;
    expect(sozialformenFuer(plan, 0, n, { eingegeben: false })).toBeUndefined();
    expect(sozialformenFuer(plan, 0, n, { eingegeben: true })).toEqual(plan.schritte![0].sozialformen);
  });
});
