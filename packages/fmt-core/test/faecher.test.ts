/**
 * Test 300 (Jan, 2026-12-05): Fachgebundene Methoden nennen ihre Schulfächer (`faecher`, OEH-Kennungen). Ein anderes
 * erkanntes Fach desselben Fachbereichs zählt wie ein fremder Fachbereich (Klanggeschichte im Werkunterricht).
 */
import { describe, it, expect } from 'vitest';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadFmtData } from '../src/load-data.js';
import { createMatcher, createValidator } from '../src/index.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..', '..');
const D = loadFmtData(path.join(ROOT, 'data'));
const M = createMatcher(D, createValidator(D));
const schulfach = new Map((D.faecher?.schulfaecher || []).map((f) => [f.id, f]));
/** Methods of the planned sequence (mode ablauf). */
const methoden = (text: string) => {
  const r = M.zuordnen({ text });
  expect(r.modus).toBe('ablauf');
  return (r.arrangement!.ablauf as { teile: Array<{ baustein?: string }> }).teile.map((n) => n.baustein);
};

describe('Fächer an Methoden', () => {
  const gebunden = D.bausteine.filter((b) => b.faecher?.length);
  it('nur wenige Methoden sind gebunden', () => {
    expect(gebunden.length).toBeGreaterThan(0);
    expect(gebunden.length).toBeLessThan(30);
  });
  it.each(gebunden.map((b) => [b.kennung, b] as const))('%s nennt Schulfächer seiner Fachbereiche', (_k, b) => {
    for (const f of b.faecher!) {
      const s = schulfach.get(f);
      expect(s, `${b.kennung}: ${f}`).toBeDefined();
      expect(b.fachbereich, `${b.kennung}: ${f}`).toContain(s!.fachbereich);
    }
  });
});

describe('Ein anderes Fach desselben Bereichs ist fremd', () => {
  it('Werken plant keine Klanggeschichte (Fall 19)', () => {
    expect(methoden('Werken / Textil Klasse 3, 90 Minuten, Werkraum: Einfache Handpuppen aus Socken gestalten, 14 Kinder (Halbgruppe).')).not.toContain('klanggeschichte');
  });
  it('Kunst plant kein Abschnittsweises Üben (Fall 66)', () => {
    expect(methoden('Kunst 7. Klasse: Zentralperspektive zeichnen (Straße mit Häusern), 90 Minuten, 27 SuS im Kunstraum.')).not.toContain('teil-ganz-ueben');
  });
  it('in Musik bleibt die Klanggeschichte möglich', () => {
    expect(methoden('Musik Klasse 2, 45 Minuten: Wir vertonen eine Klanggeschichte zum Herbst mit Orff-Instrumenten.')).toContain('klanggeschichte');
  });
});
