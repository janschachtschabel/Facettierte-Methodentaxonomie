import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { createMatcher, createValidator } from '../src/index.js';
import { loadFmtData } from '../src/load-data.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..', '..');
const D = loadFmtData(path.join(ROOT, 'data'));
const M = createMatcher(D, createValidator(D));
const KETTE = 'angebot-unter-drei';

/** Entscheidung Jan 2026-12-25: eigener Ablauf für Kinder unter drei, aber keine Bildungsstufe Elementarbereich. */
describe('Kette „Angebot für Kinder unter drei“', () => {
  it('gibt dem Erkunden die meiste Zeit', () => {
    const kette = D.ketten.find((k) => k.id === KETTE)!;
    expect(kette.schritte.map((s) => s.zeitanteil).reduce((a, b) => a! + b!, 0)).toBe(100);
    const laengster = [...kette.schritte].sort((a, b) => b.zeitanteil! - a.zeitanteil!)[0];
    expect(laengster.handlung).toContain('act.explore');
  });

  it('plant Ritual, Zeigen, Erkunden und Bewegungslied statt Schulformen wie Abrufquiz', () => {
    const r = M.zuordnen({ zieltyp: KETTE, zeitMin: 30, gruppe: 8, bildungsstufe: 'primar' });
    if (r.modus !== 'ablauf') throw new Error(r.modus);
    const teile = (r.arrangement!.ablauf as { teile: Array<{ baustein?: string }> }).teile.map((n) => n.baustein);
    expect(teile).toEqual(['anfangs-abschlussritual', 'stummer-impuls', 'sinneserkundung', 'bewegungslied-geschichte', 'anfangs-abschlussritual']);
    expect(r.pruefung?.gueltig).toBe(true);
  });

  it('kommt bei Anfragen für die Schule nie von selbst', () => {
    for (const text of [
      'Klasse 1, 20 Minuten, ein Lied mit Bewegungen singen',
      'Grundschule, 30 Minuten, die Kinder erkunden Herbstblätter mit den Sinnen',
      'Klasse 2, 45 Minuten, Kinder erkunden Magnete und wiederholen den Reim'
    ])
    {
      const r = M.zuordnen({ text });
      expect(r.modus === 'ablauf' ? r.kette?.id : r.modus, text).not.toBe(KETTE);
    }
  });
});
