import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { createMatcher, createValidator, planeAblauf } from '../src/index.js';
import { loadFmtData } from '../src/load-data.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..', '..');
const D = loadFmtData(path.join(ROOT, 'data'));
const M = createMatcher(D, createValidator(D));

/** Nachbildungstest 2026-12-26: Bei 280 von 497 kurzen Kita-Angeboten kam nur eine Phase, obwohl ein Ablauf hineinpasst. */
describe('kurze Zeit', () => {
  // Ohne Bildungsstufe; „im Vorschulalter“ macht daraus den Elementarbereich (eigener Fall unten).
  it.each(['konzeptaufbau', 'erfahrung', 'spielbasiert'])('plant in 20 Minuten einen ganzen Ablauf, wenn passende Methoden da sind (%s)', (zieltyp) => {
    const g = planeAblauf(M, { text: 'Kinder erkunden Herbstblätter', zieltyp, zeitMin: 20 });
    if (g.ergebnis.modus !== 'ablauf') throw new Error(g.ergebnis.modus);
    expect(g.phase).toBeUndefined();
    expect(g.ergebnis.offen).toEqual([]);
    expect(g.ergebnis.pruefung?.gueltig).toBe(true);
    expect(g.ergebnis.pruefung!.dauerMin).toBeLessThanOrEqual(20);
  });

  it.each([15, 20, 30])('plant im Elementarbereich ohne Zielangabe in %i Minuten ein ganzes Angebot', (zeitMin) => {
    const g = planeAblauf(M, { text: 'Kinder im Vorschulalter erkunden Herbstblätter', zeitMin });
    if (g.ergebnis.modus !== 'ablauf') throw new Error(g.ergebnis.modus);
    expect(g.ergebnis.kriterien.bildungsstufe).toBe('elementar');
    expect(g.phase).toBeUndefined();
    expect(g.ergebnis.pruefung?.gueltig).toBe(true);
    expect(g.ergebnis.pruefung!.dauerMin).toBeLessThanOrEqual(zeitMin);
  });

  it('schlägt weiter eine einzelne Phase vor, wenn auch die kürzesten Methoden nicht passen', () => {
    const g = planeAblauf(M, { text: 'Kinder im Vorschulalter erkunden Herbstblätter', zieltyp: 'konzeptaufbau', zeitMin: 8 });
    expect(g.phase?.grund).toBe('zeit');
  });
});
