import { describe, it, expect } from 'vitest';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { baueFmt3Bundle, loadFmt3Data } from '../src/fmt3/laden.js';
import { passtZuTypFilter, typAnzahlen, typLabel, typWerte } from '../src/fmt3/typisierung.js';

/** Typisierung der Planungsinstrumente 3.2.9 (Paket 3.2.9, doku/Typisierung_3.2.9.md). */
const DATA = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..', '..', 'data');
const F3 = loadFmt3Data(DATA);
const T = F3.typisierung!;

describe('Typisierung 3.2.9: Daten', () => {
  it('lädt fünf Vokabulare und alle 314 Methoden, alles unreviewed', () => {
    expect(T.version).toBe('3.2.9');
    expect(T.vokabulare.map((v) => [v.id, v.terms.length])).toEqual([
      ['instrument_classes', 3],
      ['instrument_purposes', 65],
      ['action_levels', 6],
      ['sequence_approaches', 11],
      ['design_problems', 47]
    ]);
    expect(Object.keys(T.methoden)).toHaveLength(314);
    expect(F3.methoden.every((m) => T.methoden[m.kennung])).toBe(true);
    expect(Object.values(T.methoden).every((t) => t.review === 'unreviewed' && t.zwecke.length >= 1 && t.zwecke.length <= 3)).toBe(true);
  });
  it('sechs Ablaufgerüste mit Ansatz, sonst Methoden ohne Ansatz', () => {
    const geruest = Object.values(T.methoden).filter((t) => t.klasse === 'klasse.geruest');
    expect(geruest.map((t) => t.kennung).sort()).toEqual(['direkte-instruktion', 'flipped', 'fuenf-e-zyklus', 'productive-failure', 'projektmethode', 'stationenlernen']);
    expect(geruest.every((t) => t.ansatz)).toBe(true);
    expect(Object.values(T.methoden).filter((t) => t.klasse === 'klasse.methode').every((t) => t.ansatz === null)).toBe(true);
  });
  it('das Bündel trägt die Typisierung nur der angezeigten Methoden und ohne Punkte', () => {
    const b = baueFmt3Bundle(F3);
    expect(Object.keys(b.typisierung!.methoden).sort()).toEqual(b.methoden.map((m) => m.kennung).sort());
    expect(Object.values(b.typisierung!.methoden).some((t) => 'punkte' in t)).toBe(false);
  });
});

describe('Typisierung 3.2.9: Filter', () => {
  it('ein Zweck trifft in jeder Position, nicht nur als Hauptzweck', () => {
    const brain = T.methoden.brainstorming;
    expect(brain.zwecke).toEqual(['zweck.gestaltung', 'zweck.einstieg']);
    expect(passtZuTypFilter(brain, { zweck: 'zweck.einstieg' })).toBe(true);
    expect(passtZuTypFilter(brain, { zweck: 'zweck.uebung' })).toBe(false);
    expect(passtZuTypFilter(brain, { klasse: 'klasse.methode', ebene: brain.ebene })).toBe(true);
    expect(passtZuTypFilter(undefined, {})).toBe(true);
    expect(passtZuTypFilter(undefined, { klasse: 'klasse.methode' })).toBe(false);
  });
  it('Filterwerte: 13 Oberzwecke, 3 Klassen, 6 Ebenen; Bezeichnungen aus dem Vokabular', () => {
    expect(typWerte(T, 'zweck')).toHaveLength(13);
    expect(typWerte(T, 'klasse')).toHaveLength(3);
    expect(typWerte(T, 'ebene')).toHaveLength(6);
    expect(typLabel(T, 'klasse.geruest')).toBe('Ablaufgerüst');
    expect(typAnzahlen(Object.values(T.methoden), 'zweck').get('zweck.erarbeitung')).toBe(109);
  });
});
