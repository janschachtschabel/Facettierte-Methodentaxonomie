import fs from 'node:fs';
import path from 'node:path';
import { describe, it, expect } from 'vitest';
import { istHilfe, type CatalogBundle, type fmt4 } from '@fmt/core';
import { katalogArten, type KatalogArt } from '../src/data/katalogArten.js';
import { belegZahlen } from '../src/data/belege.js';
import { kennzahlen } from '../src/components/ArtKopf.js';
import { PROFILE, ROOT, SUCHKERN } from './suchkern-hilfe.js';

const lies = <T>(datei: string) => JSON.parse(fs.readFileSync(path.join(ROOT, 'dist-data', datei), 'utf8')) as T;
const BUNDLE = lies<CatalogBundle>('catalog.bundle.json');
const MUSTER = lies<fmt4.MusterAnsicht>('muster.data.json');
// Wie der Katalog: Großform = Typisierung klasse.geruest aus dem Suchkern.
const istGeruest = (k: string) => SUCHKERN.typisierung?.methoden[k]?.klasse === 'klasse.geruest';

const arten = katalogArten({ bundle: BUNDLE, muster: MUSTER, profile: PROFILE, istGeruest });
const art = (id: string): KatalogArt => arten.find((a) => a.id === id)!;
const methoden = BUNDLE.bausteine.filter((b) => !istHilfe(b));

describe('katalogArten', () => {
  it('hat die feste Reihenfolge und Pfade', () => {
    expect(arten.map((a) => a.id)).toEqual(['methoden', 'belege', 'grossformen', 'hilfen', 'ablaufmuster', 'ansaetze', 'teilgruppen', 'facetten', 'regeln']);
    // Teilgruppen-Regeln stehen unter „Differenzierung“ (Jan, 2026-12-11); die Kennung der Art bleibt.
    for (const a of arten) expect(a.pfad).toBe(a.id === 'teilgruppen' ? '/katalog/differenzierung' : `/katalog/${a.id}`);
    expect(art('teilgruppen').titel).toBe('Binnendifferenzierung');
  });

  it('zählt Methoden und Hilfen aus dem Bündel', () => {
    expect(art('methoden').anzahl).toBe(methoden.length);
    expect(art('hilfen').anzahl).toBe(5);
    expect(art('methoden').anzahl! + art('hilfen').anzahl!).toBe(BUNDLE.bausteine.length);
  });

  it('nennt den Prüfstand der Methoden', () => {
    const n = methoden.filter((b) => b.status === 'kuratiert').length;
    const g = art('methoden').geprueft!;
    expect(g.anzahl).toBe(n);
    expect(g.von).toBe(art('methoden').anzahl);
    expect(g.text).toBe(`${n} von ${methoden.length} kuratiert`);
  });

  it('Großformen sind eine echte Teilmenge der Methoden', () => {
    const n = methoden.filter((b) => istGeruest(b.kennung)).length;
    expect(n).toBeGreaterThan(0);
    expect(art('grossformen').anzahl).toBe(n);
    expect(art('grossformen').anzahl!).toBeLessThan(art('methoden').anzahl!);
  });

  it('zählt Muster, Ansätze, Teilgruppen und Facetten aus den Daten', () => {
    expect(art('ablaufmuster').anzahl).toBe(MUSTER.muster.length);
    expect(art('ablaufmuster').zusatz).toMatch(/^\d+ aktiv, \d+ Entwurf$/);
    expect(art('ansaetze').anzahl).toBe(MUSTER.ansaetze.length);
    expect(art('ansaetze').zusatz).toBe(`${MUSTER.arten.length} Arten`);
    expect(art('teilgruppen').anzahl).toBe(BUNDLE.teilgruppen.merkmale.length);
    expect(art('facetten').anzahl).toBe(PROFILE.facetten.length);
    expect(art('facetten').zusatz).toBe(`in ${PROFILE.wFelder.length} W-Feldern`);
  });

  it('Quellen & Belege: Zahl der Evidenzaussagen und Gradzeile', () => {
    const b = art('belege');
    expect(b.titel).toBe('Quellen & Belege');
    expect(b.anzahl).toBe(belegZahlen(BUNDLE).aussagen);
    expect(b.zusatz).toMatch(/^\d+ A · \d+ B · \d+ C$/);
    expect(b.einheit).toBe('Evidenzaussagen');
    expect(b.beispiele).toEqual([]);
    expect(kennzahlen(b)).toBe(`${b.anzahl} Evidenzaussagen · ${b.zusatz}`);
  });

  it('Quellen & Belege: Anteilsbalken A/B/C summiert sich zu den Evidenzaussagen mit Grad', () => {
    const z = belegZahlen(BUNDLE);
    const balken = art('belege').balken!;
    expect(balken.teile.map((t) => t.label)).toEqual(['A', 'B', 'C']);
    expect(balken.teile.map((t) => t.anzahl)).toEqual([z.jeGrad.A, z.jeGrad.B, z.jeGrad.C]);
  });

  it('Facetten: Anteilsbalken teilt alle Facetten nach Belegung an den Methoden', () => {
    const balken = art('facetten').balken!;
    expect(balken.teile.map((t) => t.label)).toEqual(['an allen Methoden', 'an einem Teil', 'noch ohne Aussage']);
    expect(balken.teile.reduce((s, t) => s + t.anzahl, 0)).toBe(PROFILE.facetten.length);
    // Facetten mit Pflichtangabe an jeder Methode, etwa die Lernfunktion, stehen bei „an allen Methoden“
    const i = PROFILE.facetten.findIndex((f) => f.id === 'method.function');
    const kennungen = new Set(methoden.map((b) => b.kennung));
    const nurMethoden = PROFILE.methoden.filter((m) => kennungen.has(m.kennung));
    const belegt = nurMethoden.filter((m) => m.a.some((x) => x[0] === i && !(x[2] && 'v' in x[2]))).length;
    expect(belegt).toBe(methoden.length);
    // Hilfen zählen nicht mit: unabhängig nachgezählt (Stand 2026-12-10 laut docs/datenpflege/facetten-abdeckung.md: 15)
    const anAllen = PROFILE.facetten.filter((_, fi) =>
      nurMethoden.every((m) => m.a.some((x) => x[0] === fi && !(x[2] && 'v' in x[2])))
    ).length;
    expect(balken.teile[0].anzahl).toBe(anAllen);
    expect(anAllen).toBeGreaterThan(0);
  });

  it('Regeln: Planungsregeln und Ablaufprüfungen', () => {
    const r = art('regeln');
    expect(r.anzahl).toBe(BUNDLE.regeln.length + BUNDLE.rules.length);
    expect(r.zusatz).toBe(`${BUNDLE.regeln.length} Planungsregeln, ${BUNDLE.rules.length} Ablaufprüfungen`);
    expect(r.beispiele).toEqual(BUNDLE.regeln.slice(0, 3).map((x) => x.name));
  });

  it('ein älteres Bündel ohne rules und regeln rechnet mit leeren Listen', () => {
    const alt = katalogArten({ bundle: { ...BUNDLE, rules: undefined, regeln: undefined } as unknown as CatalogBundle, muster: MUSTER, profile: PROFILE, istGeruest });
    expect(alt.find((a) => a.id === 'regeln')!.anzahl).toBe(0);
  });

  it('Teilgruppen: Kennzahlen mit Lernvoraussetzungen', () => {
    const t = katalogArten({ bundle: BUNDLE, muster: MUSTER, profile: PROFILE, istGeruest, lernvoraussetzungen: 35 }).find((a) => a.id === 'teilgruppen')!;
    expect(kennzahlen(t)).toBe(`${BUNDLE.teilgruppen.merkmale.length} Teilgruppen-Regeln · 35 Lernvoraussetzungen`);
  });

  it('Methoden: Kennzahlen bleiben „<n> · <k> kuratiert“', () => {
    const m = art('methoden');
    expect(kennzahlen(m)).toBe(`${m.anzahl} · ${m.geprueft!.anzahl} kuratiert`);
  });

  it('ohne Bündel ist jede Zahl null', () => {
    for (const a of katalogArten({ bundle: null, muster: null, profile: null, istGeruest })) {
      expect(a.anzahl).toBeNull();
      expect(a.beispiele).toEqual([]);
    }
  });

  it('ohne Typisierung keine Zahl bei den Großformen, die übrigen bleiben', () => {
    const ohne = katalogArten({ bundle: BUNDLE, muster: MUSTER, profile: PROFILE, istGeruest: null });
    expect(ohne.find((a) => a.id === 'grossformen')!.anzahl).toBeNull();
    expect(ohne.find((a) => a.id === 'grossformen')!.beispiele).toEqual([]);
    expect(ohne.find((a) => a.id === 'methoden')!.anzahl).toBe(methoden.length);
  });

  it('nennt höchstens drei Beispiele, alle aus den Daten', () => {
    const namen = new Set<string>([
      ...BUNDLE.bausteine.map((b) => b.name),
      ...MUSTER.muster.map((m) => m.label),
      ...MUSTER.ansaetze.map((a) => a.name),
      ...PROFILE.facetten.map((f) => f.label)
    ]);
    for (const a of arten) {
      if (a.id === 'belege') continue;
      expect(a.beispiele.length).toBeGreaterThan(0);
      expect(a.beispiele.length).toBeLessThanOrEqual(3);
      if (a.id !== 'teilgruppen' && a.id !== 'regeln') for (const b of a.beispiele) expect(namen.has(b)).toBe(true);
    }
    for (const b of art('grossformen').beispiele) expect(istGeruest(BUNDLE.bausteine.find((x) => x.name === b)!.kennung)).toBe(true);
  });
});
