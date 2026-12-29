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

  it('rechnet einen Zusatz je Kette mit (Elementteil aus den Merkmalen der Ketten) und nennt ihn als Grund', () => {
    const angaben = { stundenfunktion: 'diagnose', ausgangspunkt: 'lernstand', sozialform: 'einzeln' };
    const zusatz = (k: string) => (k === 'a' ? { wert: 4, gruende: [{ feld: 'material', wert: 'text', beitrag: 4 }] } : { wert: 0, gruende: [] });
    const r = werteKette(klein, angaben, () => true, {}, zusatz);
    expect(r?.kette).toBe('a');
    expect(r!.gruende[0]).toMatchObject({ feld: 'material', beitrag: 4 });
  });

  it('Zielart und Lernhandlung zählen mit, aber nicht zur Schwelle von drei Stundenmerkmalen', () => {
    expect(werteKette(klein, { hauptarbeitsform: 'trainieren', sozialform: 'einzeln', zielart: 'kondition', handlung: 'act.perform_movement' })).toBeNull();
    expect(werteKette(klein, { hauptarbeitsform: 'trainieren', sozialform: 'einzeln', vorlauf: 'keiner', zielart: 'kondition' })?.kette).toBe('k');
  });

  it('der didaktische Ansatz zählt mit, sobald die Tabelle ihn kennt: jeder Wert, gewählt oder mit Wahrscheinlichkeit gelesen', () => {
    const mitAnsatz: Kettenwerte = { ...klein, gewichte: { ...klein.gewichte, 'ansatz=diagnose-feedback': [0, 3, 0], 'ansatz=uebung': [0, 0, 3] } };
    const drei = { hauptarbeitsform: 'gibt-es-nicht', sozialform: 'einzeln', vorlauf: 'keiner' };
    expect(werteKette(mitAnsatz, drei)?.kette).toBe('a');
    expect(werteKette(mitAnsatz, { ...drei, ansatz: 'diagnose-feedback' })?.kette).toBe('d');
    expect(werteKette(mitAnsatz, { ...drei, ansatz: ['forschend', 'uebung'] })).toMatchObject({ kette: 'k', gruende: [{ feld: 'ansatz', wert: 'uebung', beitrag: 3 }] });
    expect(werteKette(mitAnsatz, drei, undefined, { ansatz: { uebung: 0.9, 'diagnose-feedback': 0.1 } })?.kette).toBe('k');
    // Der Ansatz ist kein Stundenmerkmal und hilft nicht über die Schwelle.
    expect(werteKette(mitAnsatz, { sozialform: 'einzeln', vorlauf: 'keiner', ansatz: 'uebung' })).toBeNull();
    expect(werteKette(klein, { ...drei, ansatz: 'uebung' })?.p).toBe(werteKette(klein, drei)?.p);
  });

  it('überspringt Ketten, die nicht erlaubt sind (z. B. nicht mehr im Katalog)', () => {
    const r = werteKette(klein, { stundenfunktion: 'diagnose', ausgangspunkt: 'lernstand', sozialform: 'einzeln' }, (id) => id !== 'd');
    expect(r?.kette).toBe('a');
  });

  it('gelesene Merkmale zählen mit ihrer Wahrscheinlichkeit, nicht nur der stärkste Wert', () => {
    const v = { stundenfunktion: { diagnose: 0.5, ueben: 0.5 }, ausgangspunkt: { lernstand: 1 }, sozialform: { einzeln: 1 } };
    const hart = { stundenfunktion: 'diagnose', ausgangspunkt: 'lernstand', sozialform: 'einzeln' };
    const beitrag = (r: ReturnType<typeof werteKette>) => r?.gruende.find((g) => g.feld === 'stundenfunktion')?.beitrag ?? 0;
    const weich = werteKette(klein, {}, undefined, v);
    expect(weich?.kette).toBe('d');
    expect(beitrag(weich)).toBeCloseTo(beitrag(werteKette(klein, hart)) / 2);
  });

  it('eine Verteilung ersetzt den einzelnen Wert desselben Merkmals und nennt jedes Merkmal nur einmal als Grund', () => {
    const v = { stundenfunktion: { diagnose: 0.9, neu: 0.1 }, ausgangspunkt: { lernstand: 0.6, neu: 0.4 }, sozialform: { einzeln: 1 } };
    const r = werteKette(klein, { stundenfunktion: 'neu' }, undefined, v);
    expect(r?.kette).toBe('d');
    const felder = r?.gruende.map((g) => g.feld) ?? [];
    expect(new Set(felder).size).toBe(felder.length);
  });

  it('nennt die nächstbesten Ketten mit ihren Gründen und ob die Wahl knapp war', () => {
    const klar = werteKette(klein, { stundenfunktion: 'diagnose', ausgangspunkt: 'lernstand', sozialform: 'einzeln' })!;
    expect(klar.weitere.map((w) => w.kette)).toEqual(['a', 'k']);
    expect(klar.knapp).toBe(false); // 3 gegen 0,7
    const knapp = werteKette(klein, { stundenfunktion: 'diagnose', hauptarbeitsform: 'trainieren', sozialform: 'einzeln' }, (id) => id !== 'a')!;
    expect(knapp.kette).toBe('d');
    expect(knapp.knapp).toBe(true); // 2 gegen 2
    expect(knapp.weitere).toHaveLength(1);
    expect(knapp.weitere[0]).toMatchObject({ kette: 'k', gruende: [{ feld: 'hauptarbeitsform', wert: 'trainieren', beitrag: 2 }] });
    expect(knapp.weitere[0].p).toBeCloseTo(knapp.p);
  });

  it('unbekannte Werte tragen nichts bei und werfen nicht', () => {
    const r = werteKette(klein, { stundenfunktion: 'diagnose', ausgangspunkt: 'neu', sozialform: 'neu' });
    expect(r?.kette).toBe('d');
  });
  it('übrige gelesene Merkmale zählen mit, sobald die Tabelle sie kennt', () => {
    const t: Kettenwerte = { ...klein, gewichte: { ...klein.gewichte, 'interaktion=klasse': [0, 0, 5] } };
    const drei = { stundenfunktion: 'diagnose', ausgangspunkt: 'lernstand', sozialform: 'einzeln' };
    expect(werteKette(t, drei)?.kette).toBe('d');
    const r = werteKette(t, drei, () => true, { interaktion: { klasse: 0.9, paar: 0.1 } });
    expect(r?.kette).toBe('k');
    expect(r!.gruende[0]).toMatchObject({ feld: 'interaktion', wert: 'klasse' });
  });

  it('genannte Merkmale (Feld merkmale) zählen mit, auch unter dem Namen und Wert am Element', () => {
    const t: Kettenwerte = {
      ...klein,
      gewichte: { ...klein.gewichte, 'interaktion=klasse': [0, 0, 5], 'selbststaendigkeit=mittel': [0, 0, 4], 'selbststaendigkeit=hoch': [0, 0, 4] }
    };
    const drei = { stundenfunktion: 'diagnose', ausgangspunkt: 'lernstand', sozialform: 'einzeln' };
    expect(werteKette(t, { ...drei, merkmale: { 'wer-mit-wem': 'klasse' } })?.kette).toBe('k');
    expect(werteKette(t, { ...drei, merkmale: { interaktion: ['klasse'] } })?.kette).toBe('k');
    // „geuebt“ am Element steht für „mittel“ und „hoch“ der Stunde: je zur Hälfte.
    const r = werteKette(t, { ...drei, merkmale: { selbststaendigkeit: 'geuebt' } });
    expect(r?.kette).toBe('k');
    expect(r!.gruende[0]).toMatchObject({ feld: 'selbststaendigkeit', beitrag: 2 });
    // Ein gelesener Wert desselben Merkmals tritt hinter dem genannten zurück.
    expect(werteKette(t, { ...drei, merkmale: { interaktion: 'paar' } }, () => true, { interaktion: { klasse: 1 } })?.kette).toBe('d');
  });
});
