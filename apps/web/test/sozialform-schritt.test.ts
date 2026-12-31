import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createMatcher, createValidator, passtSozialform, planeAblauf, planungsDaten, type AblaufMatchResult, type CatalogBundle } from '@fmt/core';
import { methodeFuerSozialform, schrittIdFuer } from '../src/planner/sozialformSchritt.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..', '..');
const BUNDLE = JSON.parse(fs.readFileSync(path.join(ROOT, 'dist-data', 'catalog.bundle.json'), 'utf8')) as CatalogBundle;
const DATA = planungsDaten(BUNDLE);
const matcher = createMatcher(DATA, createValidator(DATA));
const byId = new Map(BUNDLE.bausteine.map((b) => [b.kennung, b]));
const REQ = { text: 'Politik, Klasse 9, 90 Minuten: Die Lernenden beurteilen, ob ein Tempolimit sinnvoll ist.' };

describe('Sozialform je Phase im Baukasten', () => {
  const plan = planeAblauf(matcher, REQ).ergebnis as AblaufMatchResult;

  it('kennt den Kettenschritt einer Phase nur, solange der Ablauf so viele Phasen hat wie der Vorschlag', () => {
    const n = plan.schritte!.length;
    expect(schrittIdFuer(plan, 0, n)).toBe(plan.schritte![0].schritt);
    expect(schrittIdFuer(plan, 0, n + 1)).toBeNull();
    expect(schrittIdFuer(null, 0, n)).toBeNull();
  });

  it('nimmt die Methode, die der Kern für die gewählte Form vorschlägt', () => {
    const i = plan.schritte!.findIndex((s) => !passtSozialform(byId.get(s.baustein)!, 'einzeln'));
    const id = plan.schritte![i].schritt;
    const r = methodeFuerSozialform(matcher, REQ, { [id]: 'einzeln' }, id, byId);
    expect(r && passtSozialform(r, 'einzeln')).toBe(true);
  });

  it('ohne passende Methode bleibt es bei null', () => {
    expect(methodeFuerSozialform(matcher, REQ, { gibtsnicht: 'einzeln' }, 'gibtsnicht', byId)).toBeNull();
  });
});
