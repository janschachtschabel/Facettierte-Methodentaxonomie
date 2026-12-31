import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { createMatcher, passtSozialform, SOZIALFORMEN_SCHRITT } from '../src/zuordnung.js';
import { createValidator } from '../src/validate.js';
import { loadFmtData } from '../src/load-data.js';
import type { AblaufMatchResult, Baustein, MatchRequest } from '../src/types.js';

const data = loadFmtData(path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../../data'));
const m = createMatcher(data, createValidator(data));
const plan = (a: MatchRequest) => m.zuordnen({ modus: 'ablauf', ...a }) as AblaufMatchResult;
const byId = new Map(data.bausteine.map((b) => [b.kennung, b]));
const text = 'Politik, Klasse 9, 90 Minuten: Die Lernenden beurteilen, ob ein Tempolimit sinnvoll ist.';
const merkmale = { ausgangspunkt: 'streitfrage', arbeitsgegenstand: 'positionen', hauptarbeitsform: 'diskutieren-abwaegen' };

describe('Sozialform je Schritt (freiwillige Wahl im Baukasten, 31.12.)', () => {
  it('ordnet die sechs Formen den Interaktionen der Methoden zu', () => {
    expect(SOZIALFORMEN_SCHRITT).toEqual(['einzeln', 'partner', 'gruppen-gleich', 'gruppen-arbeitsteilig', 'stationen', 'plenum']);
    const mit = (interaktion: string[]) => ({ kennung: 'x', interaktion }) as unknown as Baustein;
    expect(passtSozialform(mit(['einzel']), 'einzeln')).toBe(true);
    expect(passtSozialform(mit(['partner']), 'gruppen-gleich')).toBe(false);
    expect(passtSozialform(mit(['kleingruppe-kooperativ']), 'gruppen-arbeitsteilig')).toBe(true);
    expect(passtSozialform(mit(['plenum-lernendengeleitet']), 'plenum')).toBe(true);
    expect(passtSozialform(mit(['plenum-lehrergeleitet']), 'stationen')).toBe(false);
  });

  it('eine gewählte Sozialform bestimmt die Methode des Schritts, die Schritte bleiben', () => {
    for (const a of [{ text, ...merkmale }, { text }] as MatchRequest[]) {
      const vorher = plan(a);
      const schritte = vorher.schritte!;
      const i = schritte.findIndex((s) => s.baustein && !passtSozialform(byId.get(s.baustein)!, 'partner'));
      expect(i).toBeGreaterThanOrEqual(0);
      const id = schritte[i].schritt;
      const r = plan({ ...a, sozialformSchritt: { [id]: 'partner' } });
      expect(r.schritte!.map((s) => s.schritt)).toEqual(schritte.map((s) => s.schritt));
      expect(passtSozialform(byId.get(r.schritte![i].baustein!)!, 'partner')).toBe(true);
    }
  });

  it('ein unbekannter Wert ist ein Fehler, ein Schritt außerhalb der Kette ändert nichts', () => {
    const vorher = plan({ text, ...merkmale }).schritte!.map((s) => s.baustein);
    const id = plan({ text, ...merkmale }).schritte![0].schritt;
    expect(() => plan({ text, ...merkmale, sozialformSchritt: { [id]: 'tanzen' } })).toThrow(/sozialformSchritt/);
    expect(() => plan({ text, ...merkmale, sozialformSchritt: 'partner' } as unknown as MatchRequest)).toThrow(/sozialformSchritt/);
    expect(plan({ text, ...merkmale, sozialformSchritt: { gibtsnicht: 'partner' } }).schritte!.map((s) => s.baustein)).toEqual(vorher);
  });
});
