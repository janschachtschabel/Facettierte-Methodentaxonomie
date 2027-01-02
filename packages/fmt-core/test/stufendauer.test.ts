import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { createMatcher, createValidator, datenFuerStufe, methodenJeStufe, methodenmerkmaleFuerWerte, planeAblauf, planungsDaten, pruefeAblauf, type FmtData } from '../src/index.js';
import { loadFmtData } from '../src/load-data.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..', '..');
const D = loadFmtData(path.join(ROOT, 'data'));
const ohne: FmtData = { ...D, stufendauern: undefined };
/** Gemessene Minuten für zwei Methoden, alle übrigen nach dem Verhältnis. */
const mit: FmtData = { ...D, stufendauern: { stufen: { elementar: { verhaeltnis: 0.4, mindestens: 2, methoden: { storytelling: 3, 'daumen-feedback-primar': 2 } } } } };
const block = (d: FmtData, k: string) => d.bausteine.find((b) => b.kennung === k)!;

describe('Mindestdauer je Bildungsstufe (data/stufendauern.json)', () => {
  it('nimmt die gemessene Dauer, sonst das Verhältnis, nie mehr als der Katalog', () => {
    const e = datenFuerStufe(mit, 'elementar');
    expect(block(e, 'storytelling').dauerMin).toBe(3);
    const k = block(D, 'lehrgespraech').dauerMin;
    expect(block(e, 'lehrgespraech').dauerMin).toBe(Math.round(k * 0.4));
    for (const b of e.bausteine) expect(b.dauerMin).toBeLessThanOrEqual(block(D, b.kennung).dauerMin);
  });

  it('die Tafel der App nennt nur Methoden des Katalogs und verkürzt sie', () => {
    const stufen = Object.entries(D.stufendauern!.stufen);
    expect(stufen.map(([s]) => s)).toContain('elementar');
    for (const [stufe, s] of stufen) for (const [k, min] of Object.entries(s!.methoden)) {
      expect(min, `${stufe}/${k}`).toBeGreaterThan(0);
      expect(min, `${stufe}/${k}`).toBeLessThanOrEqual(block(D, k).dauerMin);
    }
  });

  it('lässt andere Stufen und Daten ohne Tafel unverändert', () => {
    expect(datenFuerStufe(mit, 'primar')).toBe(mit);
    expect(datenFuerStufe(mit, undefined)).toBe(mit);
    expect(datenFuerStufe(ohne, 'elementar')).toBe(ohne);
  });

  it('die gelernten Werte sehen weiter die Katalogdauer', () => {
    const e = datenFuerStufe(mit, 'elementar');
    for (const b of D.bausteine) expect(methodenmerkmaleFuerWerte(block(e, b.kennung))).toEqual(methodenmerkmaleFuerWerte(b));
  });

  const M0 = createMatcher(ohne, createValidator(ohne));
  const V1 = createValidator(mit);
  const M1 = createMatcher(mit, V1);

  it('plant in der Kita einen Ablauf, wo die Schulzeiten nur eine einzelne Phase zulassen', () => {
    const themen = ['Farben mischen', 'Laternenlied singen', 'Zählen bis zehn mit Kastanien', 'Obstsalat zubereiten', 'Reime und Silben', 'Formen entdecken: Kreis und Dreieck'];
    const modi = (m: typeof M0) =>
      themen.flatMap((t) => [10, 15].map((zeitMin) => planeAblauf(m, { text: `${t}, Angebot in der Kita mit Kindern von 4 bis 6 Jahren`, zeitMin }).ergebnis.modus));
    const phasen = (x: string[]) => x.filter((y) => y === 'phase').length;
    expect(phasen(modi(M1))).toBeLessThan(phasen(modi(M0)) / 2);
  });

  it('der Plan hält die Zeit und die Prüfung mahnt die kurzen Minuten nicht an', () => {
    const r = planeAblauf(M1, { text: 'Reime und Silben, Angebot in der Kita', zeitMin: 15 }).ergebnis;
    if (r.modus !== 'ablauf' || !r.arrangement) throw new Error(r.modus);
    const p = V1.validate(r.arrangement);
    expect(p.dauerMin).toBeLessThanOrEqual(15);
    expect(p.meldungen.filter((m) => m.regel === 'R-09')).toEqual([]);
    const zuKurz = (d: FmtData) => pruefeAblauf(r.arrangement!, d).filter((b) => /braucht laut Methode/.test(b.text)).length;
    expect(zuKurz(ohne)).toBeGreaterThan(0);
    expect(zuKurz(mit)).toBe(0);
  });

  it('liefert der App die Methoden der Stufe, auch unter früheren Kennungen', () => {
    expect(methodenJeStufe(mit, 'elementar').get('storytelling')?.dauerMin).toBe(3);
    expect(methodenJeStufe(mit, 'sek1').get('storytelling')?.dauerMin).toBe(block(D, 'storytelling').dauerMin);
    const [alt, neu] = Object.entries(D.weiterleitungen!)[0];
    expect(methodenJeStufe(mit, 'elementar').get(alt)?.kennung).toBe(neu);
  });

  it('das Datenpaket der App behält die Tafel', () => {
    expect(planungsDaten({ ...mit } as never).stufendauern).toEqual(mit.stufendauern);
  });

  it('plant die übrigen Stufen wie bisher', () => {
    for (const bildungsstufe of ['primar', 'sek1', 'sek2', 'berufsbildung', 'hochschule', 'erwachsenenbildung']) {
      const a = { text: 'Wasserkreislauf verstehen', bildungsstufe };
      expect(planeAblauf(M1, a)).toEqual(planeAblauf(M0, a));
    }
  });
});
