import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { createMatcher } from '../src/zuordnung.js';
import { createValidator } from '../src/validate.js';
import { loadFmtData } from '../src/load-data.js';
import type { AblaufMatchResult, MatchRequest } from '../src/types.js';

const data = loadFmtData(path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../../data'));
const m = createMatcher(data, createValidator(data));
const plan = (a: MatchRequest) => m.zuordnen({ modus: 'ablauf', ...a }) as AblaufMatchResult;
const name = new Map(data.bausteine.map((b) => [b.kennung, b.name]));
const faelle: MatchRequest[] = [
  {
    text: 'Politik, Klasse 9, 90 Minuten: Die Lernenden beurteilen, ob ein Tempolimit sinnvoll ist.',
    ausgangspunkt: 'streitfrage',
    arbeitsgegenstand: 'positionen',
    hauptarbeitsform: 'diskutieren-abwaegen'
  } as MatchRequest,
  { text: 'Mathematik, Klasse 7, 45 Minuten: Brüche addieren üben.' }
];

describe('Alternativen je Schritt folgen der Ordnung der Wahl (31.12.)', () => {
  it('die Rangfolge beginnt mit den Kandidaten nach der gewählten Methode, die Alternativen sind ihre ersten drei', () => {
    for (const a of faelle) {
      for (const s of plan(a).schritte!) {
        if (!s.begruendung) continue;
        expect(s.rangfolge, s.schritt).toBeDefined();
        expect(s.rangfolge!).not.toContain(s.baustein);
        expect(s.rangfolge!.length).toBeLessThanOrEqual(10);
        expect(s.rangfolge!.slice(0, s.begruendung.danach.length).map((k) => name.get(k))).toEqual(s.begruendung.danach);
        expect(s.alternativen).toEqual(s.rangfolge!.slice(0, 3).map((k) => name.get(k)));
      }
    }
  });
});
