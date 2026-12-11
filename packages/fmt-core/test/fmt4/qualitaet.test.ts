/**
 * Qualitätshinweise nach Basisdimensionen (Literaturprüfung 11.12.2026, P20).
 */
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, it, expect } from 'vitest';
import { loadFmtData } from '../../src/load-data.js';
import { qualitaetsDimension, qualitaetsHinweise } from '../../src/fmt4/qualitaet.js';

const DATA = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..', '..', '..', 'data');
const D = loadFmtData(DATA);

describe('Qualitätshinweise', () => {
  it('jeder Risikotext des Katalogs hat eine Zuordnung im Entwurf', () => {
    const z = D.qualitaetEntwurf!.zuordnung;
    const texte = D.bausteine.flatMap((b) => b.qualitaetsrisiko ?? []);
    expect(texte.filter((t) => !z[t])).toEqual([]);
  });

  it('Zuordnung geht vor Wortmuster; neue Texte über Wortmuster, sonst Weitere', () => {
    expect(qualitaetsDimension('Notendruck', { Notendruck: 'unterstuetzung' })).toBe('unterstuetzung');
    expect(qualitaetsDimension('Oberflächliches Raten')).toBe('aktivierung');
    expect(qualitaetsDimension('Zeitverlust beim Umbau')).toBe('klassenfuehrung');
    expect(qualitaetsDimension('xyz')).toBe('sonstiges');
  });

  it('gruppiert in fester Reihenfolge; leer bleibt leer', () => {
    expect(qualitaetsHinweise(['Notendruck', 'Oberflächliches Raten'], { Notendruck: 'unterstuetzung' })).toEqual([
      { dimension: 'aktivierung', texte: ['Oberflächliches Raten'] },
      { dimension: 'unterstuetzung', texte: ['Notendruck'] }
    ]);
    expect(qualitaetsHinweise(undefined)).toEqual([]);
  });
});
