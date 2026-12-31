import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createMatcher, createValidator, planeAblauf, planungsDaten, type AblaufMatchResult, type CatalogBundle } from '@fmt/core';
import { rangfolgeFuer } from '../src/planner/tauschKandidaten.js';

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
