import { describe, it, expect } from 'vitest';
import { werteKette, STUNDENMERKMALE } from '../src/index.js';
import type { Kettenwerte } from '../src/index.js';

/** Kleine Tabelle: Diagnose und Lernstand ziehen zu „d“, Training zu „k“. */
const klein: Kettenwerte = {
  version: 1,
  ketten: ['a', 'd', 'k'],
  achsen: [0.5, 0, 0],
  gewichte: {
    'stundenfunktion=diagnose': [0, 2, 0],
    'ausgangspunkt=lernstand': [0, 1, 0],
    'hauptarbeitsform=trainieren': [0, 0, 2],
    'sozialform=einzeln': [0.2, 0, 0],
    'zielart=kondition': [0, 0, 1]
  }
};

describe('Wertebasierte Kettenwahl', () => {
  it('nennt die sieben Stundenmerkmale', () => {
    expect(STUNDENMERKMALE).toEqual(['ausgangspunkt', 'arbeitsgegenstand', 'hauptarbeitsform', 'stundenprodukt', 'stundenfunktion', 'sozialform', 'vorlauf']);
  });

  it('wählt die Kette mit der höchsten Summe und nennt die tragenden Werte nach Beitrag', () => {
    const r = werteKette(klein, { stundenfunktion: 'diagnose', ausgangspunkt: 'lernstand', sozialform: 'einzeln' });
    expect(r?.kette).toBe('d');
    expect(r!.p).toBeGreaterThan(0.5);
    expect(r!.p).toBeLessThan(1);
    expect(r!.gruende.map((g) => g.feld)).toEqual(['stundenfunktion', 'ausgangspunkt']);
    expect(r!.gruende[0]).toMatchObject({ wert: 'diagnose', beitrag: 2 });
  });

  it('Zielart und Lernhandlung zählen mit, aber nicht zur Schwelle von drei Stundenmerkmalen', () => {
    expect(werteKette(klein, { hauptarbeitsform: 'trainieren', sozialform: 'einzeln', zielart: 'kondition', handlung: 'act.perform_movement' })).toBeNull();
    expect(werteKette(klein, { hauptarbeitsform: 'trainieren', sozialform: 'einzeln', vorlauf: 'keiner', zielart: 'kondition' })?.kette).toBe('k');
  });

  it('überspringt Ketten, die nicht erlaubt sind (z. B. nicht mehr im Katalog)', () => {
    const r = werteKette(klein, { stundenfunktion: 'diagnose', ausgangspunkt: 'lernstand', sozialform: 'einzeln' }, (id) => id !== 'd');
    expect(r?.kette).toBe('a');
  });

  it('verrechnet die Kettenschätzung des Lesers gleichgewichtig mit den Werten', () => {
    const werte = { stundenfunktion: 'diagnose', ausgangspunkt: 'lernstand', sozialform: 'einzeln' };
    // Einig oder unentschieden: die Werte entscheiden. Klar dagegen: die Schätzung überstimmt.
    expect(werteKette(klein, werte, undefined, { a: 0.4, d: 0.3, k: 0.3 })?.kette).toBe('d');
    const r = werteKette(klein, werte, undefined, { a: 0.02, d: 0.02, k: 0.96 });
    expect(r?.kette).toBe('k');
    expect(r?.mitLeser).toBe(true);
    expect(werteKette(klein, werte)?.mitLeser).toBeUndefined();
  });

  it('eine Kette, die nur der Leser kennt, ist wählbar; eine nicht erlaubte nicht', () => {
    const werte = { stundenfunktion: 'neu', ausgangspunkt: 'neu', sozialform: 'neu' };
    expect(werteKette(klein, werte, undefined, { a: 0.0005, neu: 0.9995 })?.kette).toBe('neu');
    expect(werteKette(klein, werte, (id) => id !== 'neu', { a: 0.0005, neu: 0.9995 })?.kette).not.toBe('neu');
  });

  it('ohne drei Stundenmerkmale zählt nur eine sichere Kettenschätzung', () => {
    expect(werteKette(klein, {}, undefined, { a: 0.1, d: 0.1, k: 0.8 })?.kette).toBe('k');
    expect(werteKette(klein, {}, undefined, { a: 0.35, d: 0.25, k: 0.4 })).toBeNull();
  });

  it('unbekannte Werte tragen nichts bei und werfen nicht', () => {
    const r = werteKette(klein, { stundenfunktion: 'diagnose', ausgangspunkt: 'neu', sozialform: 'neu' });
    expect(r?.kette).toBe('d');
  });
});
