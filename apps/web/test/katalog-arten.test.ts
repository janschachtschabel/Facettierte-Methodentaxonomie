import fs from 'node:fs';
import path from 'node:path';
import { describe, it, expect } from 'vitest';
import { istHilfe, type CatalogBundle, type fmt4 } from '@fmt/core';
import { katalogArten, type KatalogArt } from '../src/data/katalogArten.js';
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
    expect(arten.map((a) => a.id)).toEqual(['methoden', 'grossformen', 'hilfen', 'ablaufmuster', 'ansaetze', 'teilgruppen', 'facetten']);
    for (const a of arten) expect(a.pfad).toBe(`/katalog/${a.id}`);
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
      expect(a.beispiele.length).toBeGreaterThan(0);
      expect(a.beispiele.length).toBeLessThanOrEqual(3);
      if (a.id !== 'teilgruppen') for (const b of a.beispiele) expect(namen.has(b)).toBe(true);
    }
    for (const b of art('grossformen').beispiele) expect(istGeruest(BUNDLE.bausteine.find((x) => x.name === b)!.kennung)).toBe(true);
  });
});
