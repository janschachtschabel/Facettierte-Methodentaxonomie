import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterEach, describe, expect, it } from 'vitest';
import { createMatcher, schrittwahl } from '../src/zuordnung.js';
import { createValidator } from '../src/validate.js';
import { loadFmtData } from '../src/load-data.js';
import type { AblaufMatchResult, MatchRequest } from '../src/types.js';

const data = loadFmtData(path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../../data'));
const m = createMatcher(data, createValidator(data));
const byId = new Map(data.bausteine.map((b) => [b.kennung, b]));
const plan = (a: MatchRequest) => m.zuordnen({ modus: 'ablauf', ...a }) as AblaufMatchResult;
const texte = [
  'Politik, Klasse 9, 90 Minuten: Die Lernenden beurteilen, ob ein Tempolimit sinnvoll ist.',
  'Mathematik, Klasse 7, 45 Minuten: Die Lernenden üben das Lösen linearer Gleichungen.',
  'Biologie, Klasse 8, 45 Minuten: Die Lernenden untersuchen, wie Hefe Zucker vergärt.',
  'Deutsch, Klasse 6, 45 Minuten: Die Lernenden schreiben eine Bildergeschichte.',
  'Informatik, Klasse 10, 90 Minuten: Die Lernenden entwerfen einen Algorithmus zum Sortieren.',
  'Geschichte, Klasse 9, 45 Minuten: Die Lernenden werten Quellen zur Novemberrevolution aus.'
];
const merkmale = { ausgangspunkt: 'sachfrage', arbeitsgegenstand: 'positionen', hauptarbeitsform: 'diskutieren-abwaegen' };
/** Die Texte mit denselben Merkmalen, dazu eine Stunde mit Versuch: Dort wählt „erste“ eine andere Hauptmethode. */
const stunden: MatchRequest[] = [
  ...texte.map((text) => ({ text, ...merkmale }) as MatchRequest),
  { text: texte[1], ausgangspunkt: 'sachfrage', arbeitsgegenstand: 'versuch', hauptarbeitsform: 'experimentieren' } as MatchRequest
];
const schluessel = (r: AblaufMatchResult) => r.schritte!.map((s) => s.baustein).join(',');
const standard = schrittwahl.leitmethode;
afterEach(() => {
  schrittwahl.leitmethode = standard;
});

describe('Leitmethode: die Hauptmethode der Stunde zuerst, ihre Zeit reserviert', () => {
  for (const art of ['erste', 'summe', 'minuten'] as const) {
    it(`„${art}“ ändert Pläne, bleibt in der Zeit und kürzt keine Methode unter ihre Mindestdauer`, () => {
      let anders = 0;
      for (const a of stunden) {
        const text = a.text!;
        schrittwahl.leitmethode = 'aus';
        const ohne = plan(a);
        schrittwahl.leitmethode = art;
        const mit = plan(a);
        if (schluessel(ohne) !== schluessel(mit)) anders++;
        expect(mit.pruefung!.dauerMin, text).toBeLessThanOrEqual(Number(/(\d+) Minuten/.exec(text)![1]));
        expect(mit.pruefung!.gueltig || !ohne.pruefung!.gueltig, text).toBe(true);
        expect(mit.offen!.length, text).toBeLessThanOrEqual(ohne.offen!.length);
        for (const t of mit.arrangement!.ablauf.teile as Array<{ baustein?: string; dauerMin?: number; typ: string }>)
          if (t.typ === 'Einsatz') expect(t.dauerMin, `${text} ${t.baustein}`).toBeGreaterThanOrEqual(byId.get(t.baustein!)!.dauerMin);
      }
      expect(anders).toBeGreaterThan(0);
    });
  }

  it('eine von der Lehrkraft genannte Methode im Hauptteil bleibt die Leitmethode', () => {
    const a = { text: 'Politik, Klasse 9, 90 Minuten: Die Lernenden erarbeiten die Gewaltenteilung im Gruppenpuzzle.', ...merkmale } as MatchRequest;
    schrittwahl.leitmethode = 'aus';
    const ohne = schluessel(plan(a));
    expect(ohne).toContain('gruppenpuzzle');
    schrittwahl.leitmethode = 'summe';
    expect(schluessel(plan(a))).toBe(ohne);
  });

  it('ohne Stundenmerkmale bleibt der Plan gleich', () => {
    const a = { zielart: 'konzepte', zeitMin: 45, bildungsstufe: 'sek1' } as unknown as MatchRequest;
    schrittwahl.leitmethode = 'aus';
    const ohne = schluessel(plan(a));
    schrittwahl.leitmethode = 'summe';
    expect(schluessel(plan(a))).toBe(ohne);
  });
});
