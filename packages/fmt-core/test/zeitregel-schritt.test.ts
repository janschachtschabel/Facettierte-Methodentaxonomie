import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterEach, describe, expect, it } from 'vitest';
import { createMatcher, schrittwahl, SPEZIAL_NUR_MIT_ANLASS } from '../src/zuordnung.js';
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
// Mindestens drei gesetzte Stundenmerkmale: erst dann ordnen die Methodenwerte, und die Zeitregel hält Methoden fest.
const merkmale = { ausgangspunkt: 'sachfrage', arbeitsgegenstand: 'positionen', hauptarbeitsform: 'diskutieren-abwaegen' };
const faelle: MatchRequest[] = [
  ...texte.map((text) => ({ text, ...merkmale }) as MatchRequest),
  // Kurze Stunde mit Versuch: Der erste Hauptschritt bekommt nur 6 Minuten, hier wirkt die Freigabe des Hauptschritts.
  { text: 'Klasse 8, 45 Minuten: Hefe vergärt Zucker', ausgangspunkt: 'vorhaben', arbeitsgegenstand: 'versuch', hauptarbeitsform: 'experimentieren' } as MatchRequest
];
const fest = { faktor: schrittwahl.schrittFaktor, frei: schrittwahl.hauptschrittFrei, spezial: schrittwahl.spezialRegel };
afterEach(() => {
  schrittwahl.schrittFaktor = fest.faktor;
  schrittwahl.hauptschrittFrei = fest.frei;
  schrittwahl.spezialRegel = fest.spezial;
});

describe('Zeitregel je Schritt (Messungen 31.12. und 1.1., schrittwahl/ERGEBNIS.md Abschnitt 1b und gewichte/)', () => {
  it('lässt Methoden bis zum Doppelten der Schrittzeit zu, im Hauptschritt alles, was in die Stunde passt, ohne die Spezialregel', () => {
    expect(schrittwahl.schrittFaktor).toBe(2);
    expect(schrittwahl.hauptschrittFrei).toBe(true);
    // Gegenprobe 31.12.: neu gewählte spezialisierte Methoden „passt gut“ nicht seltener als die übrigen (+9,8 Punkte).
    // Eng: Die Regel bleibt nur für Methoden, die in der Gegenprobe oft danebenlagen.
    expect(schrittwahl.spezialRegel).toBe('eng');
    expect([...SPEZIAL_NUR_MIT_ANLASS].sort()).toEqual(['ablaufkarten', 'input-anwendungs-wechsel', 'referenz-selbstabgleich', 'soll-ist-folgerung']);
  });

  it.each([
    ['Schrittzeit', { faktor: 1, frei: false }, { faktor: 2, frei: false }],
    ['Hauptschritt', { faktor: 2, frei: false }, { faktor: 2, frei: true }]
  ])('%s: die Lockerung wirkt, und keine Methode läuft unter ihrer Mindestdauer oder über die Stunde', (_name, vorher, nachher) => {
    const schluessel = (r: AblaufMatchResult) => r.schritte!.map((s) => s.baustein).join(',');
    let anders = 0;
    for (const a of faelle) {
      const text = a.text!;
      schrittwahl.schrittFaktor = vorher.faktor;
      schrittwahl.hauptschrittFrei = vorher.frei;
      const streng = plan(a);
      schrittwahl.schrittFaktor = nachher.faktor;
      schrittwahl.hauptschrittFrei = nachher.frei;
      const locker = plan(a);
      if (schluessel(streng) !== schluessel(locker)) anders++;
      const minuten = Number(/(\d+) Minuten/.exec(text)![1]);
      expect(locker.pruefung!.dauerMin, text).toBeLessThanOrEqual(minuten);
      const blaetter: Array<{ baustein: string; dauerMin: number }> = [];
      const gehe = (n: unknown): void => {
        if (!n || typeof n !== 'object') return;
        const o = n as Record<string, unknown>;
        if (typeof o.baustein === 'string' && typeof o.dauerMin === 'number') blaetter.push(o as { baustein: string; dauerMin: number });
        for (const v of Object.values(o)) gehe(v);
      };
      gehe(locker.arrangement);
      expect(blaetter.length).toBeGreaterThan(0);
      for (const x of blaetter) expect(x.dauerMin, `${text} ${x.baustein}`).toBeGreaterThanOrEqual(byId.get(x.baustein)?.dauerMin ?? 0);
    }
    expect(anders).toBeGreaterThan(0);
  });
});
