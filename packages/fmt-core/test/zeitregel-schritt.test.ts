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
const fest = { faktor: schrittwahl.schrittFaktor, spezial: schrittwahl.spezialRegel };
afterEach(() => {
  schrittwahl.schrittFaktor = fest.faktor;
  schrittwahl.spezialRegel = fest.spezial;
});

describe('Zeitregel je Schritt (Messung 31.12., schrittwahl/ERGEBNIS.md Abschnitt 1b)', () => {
  it('lässt Methoden bis zum 1,5-Fachen der Schrittzeit zu, ohne die Spezialregel', () => {
    expect(schrittwahl.schrittFaktor).toBe(1.5);
    // Gegenprobe 31.12.: neu gewählte spezialisierte Methoden „passt gut“ nicht seltener als die übrigen (+9,8 Punkte).
    // Eng: Die Regel bleibt nur für Methoden, die in der Gegenprobe oft danebenlagen.
    expect(schrittwahl.spezialRegel).toBe('eng');
    expect([...SPEZIAL_NUR_MIT_ANLASS].sort()).toEqual(['ablaufkarten', 'input-anwendungs-wechsel', 'referenz-selbstabgleich', 'soll-ist-folgerung']);
  });

  it('die Lockerung wirkt, und keine Methode läuft unter ihrer Mindestdauer oder über die Stunde', () => {
    const schluessel = (r: AblaufMatchResult) => r.schritte!.map((s) => s.baustein).join(',');
    let anders = 0;
    for (const text of texte) {
      const a = { text, ...merkmale } as MatchRequest;
      schrittwahl.schrittFaktor = 1;
      const streng = plan(a);
      schrittwahl.schrittFaktor = 1.5;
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
