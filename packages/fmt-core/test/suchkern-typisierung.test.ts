import { describe, it, expect } from 'vitest';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { baueSuchkernBundle, loadSuchkernData } from '../src/suchkern/laden.js';
import { passtZuTypFilter, typAnzahlen, typLabel, typWerte } from '../src/suchkern/typisierung.js';
import { KATALOG } from './neuaufnahmen.js';

/** Typisierung der Planungsinstrumente 3.2.9 (Paket 3.2.9, doku/Typisierung_3.2.9.md). */
const DATA = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..', '..', 'data');
const F3 = loadSuchkernData(DATA);
const T = F3.typisierung!;

describe('Typisierung 3.2.9: Daten', () => {
  it('lädt fünf Vokabulare und alle 345 Methoden der Profile, ungeprüft oder freigegeben', () => {
    expect(T.version).toBe('3.2.9');
    expect(T.vokabulare.map((v) => [v.id, v.terms.length])).toEqual([
      ['instrument_classes', 3],
      ['instrument_purposes', 65],
      ['action_levels', 6],
      ['sequence_approaches', 11],
      ['design_problems', 47]
    ]);
    expect(Object.keys(T.methoden)).toHaveLength(KATALOG);
    expect(F3.methoden.every((m) => T.methoden[m.kennung])).toBe(true);
    expect(Object.values(T.methoden).every((t) => (t.review === 'unreviewed' || t.review === 'freigegeben') && t.zwecke.length >= 1 && t.zwecke.length <= 3)).toBe(true);
  });
  it('Ablaufgerüste mit Ansatz (die sechs des Pakets und die der Nachprüfung), sonst Methoden ohne Ansatz', () => {
    const geruest = Object.values(T.methoden).filter((t) => t.klasse === 'klasse.geruest');
    const kennungen = geruest.map((t) => t.kennung);
    for (const k of ['direkte-instruktion', 'flipped', 'fuenf-e-zyklus', 'productive-failure', 'projektmethode', 'stationenlernen']) expect(kennungen).toContain(k);
    expect(kennungen).toContain('wochenplanarbeit');
    expect(geruest.every((t) => t.ansatz)).toBe(true);
    expect(Object.values(T.methoden).filter((t) => t.klasse === 'klasse.methode').every((t) => t.ansatz === null)).toBe(true);
  });
  it('die Nachprüfung (2026-12-04) nennt Grund und den Stand davor; geänderte Zwecke heißen nachgeprüft', () => {
    const np = Object.values(T.methoden).filter((t) => t.nachpruefung);
    expect(np.length).toBeGreaterThan(100);
    for (const t of np) {
      expect(t.nachpruefung!.grund.length, t.kennung).toBeGreaterThan(0);
      const vorher = t.nachpruefung!.vorher;
      expect([vorher.klasse, vorher.zwecke.join(), vorher.ebene, vorher.ansatz], t.kennung).not.toEqual([t.klasse, t.zwecke.join(), t.ebene, t.ansatz]);
      expect(t.zweck_quelle === 'nachgeprueft', t.kennung).toBe(vorher.zwecke.join() !== t.zwecke.join());
    }
  });
  it('das Bündel trägt die Typisierung nur der angezeigten Methoden und ohne Punkte', () => {
    const b = baueSuchkernBundle(F3);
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
    const alle = Object.values(T.methoden);
    expect(typAnzahlen(alle, 'zweck').get('zweck.erarbeitung')).toBe(alle.filter((t) => t.zwecke.includes('zweck.erarbeitung')).length);
  });
});
