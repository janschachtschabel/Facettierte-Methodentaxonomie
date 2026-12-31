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

describe('Mögliche Sozialformen je Schritt (Rahmen aus Anzahl und Raum, 31.12.)', () => {
  it('jeder Schritt nennt die Formen, für die eine Methode unter seinen Kandidaten da ist', () => {
    for (const s of plan({ text, ...merkmale }).schritte!) {
      expect(s.sozialformen, s.schritt).toBeDefined();
      for (const f of s.sozialformen!) expect(SOZIALFORMEN_SCHRITT).toContain(f);
      expect(s.sozialformen!.some((f) => passtSozialform(byId.get(s.baustein)!, f))).toBe(true);
    }
  });

  it('bei zwei Lernenden gibt es keine Gruppenformen, und eine gewählte Form nimmt eine Methode, die zur Größe passt', () => {
    const r = plan({ text, ...merkmale, gruppe: 2 } as MatchRequest);
    for (const s of r.schritte!) {
      expect(s.sozialformen).not.toContain('gruppen-arbeitsteilig');
      expect(s.sozialformen).not.toContain('gruppen-gleich');
    }
    const id = r.schritte![0].schritt;
    const mit = plan({ text, ...merkmale, gruppe: 2, sozialformSchritt: { [id]: 'partner' } } as MatchRequest);
    const b = byId.get(mit.schritte![0].baustein)!;
    expect((b.gruppeMin ?? 1) <= 2 && (b.gruppeMax == null || b.gruppeMax >= 2)).toBe(true);
  });
});
