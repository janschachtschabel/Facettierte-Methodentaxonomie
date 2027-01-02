import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { scoreDifferentiationMatrix } from '@fmt/core';
import { loadCatalogStore, type CatalogStore } from '../src/catalog-store.js';
import { teilgruppenAlternativen } from '../src/kandidaten.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..', '..');

describe('Mindestdauer je Bildungsstufe in API und MCP', () => {
  it('schlägt einer Teilgruppe in der Kita auch Methoden mit den kürzeren Zeiten der Stufe vor', () => {
    const geladen = loadCatalogStore(path.join(ROOT, 'dist-data'));
    const store = { ...geladen, bundle: { ...geladen.bundle, stufendauern: undefined } } as CatalogStore;
    const kita = {
      ...store,
      bundle: { ...store.bundle, stufendauern: { stufen: { elementar: { methoden: {}, verhaeltnis: 0.4, mindestens: 2 } } } }
    } as CatalogStore;
    const matrix = scoreDifferentiationMatrix({ personaId: 'average', gesperrt: store.bundle.teilgruppen.gesperrt });
    const zahl = (s: CatalogStore, bildungsstufe: string) =>
      teilgruppenAlternativen(s, { matrix, baustein: 'lernspiel', personaId: 'average', situation: { bildungsstufe }, dauerMin: 5, limit: 50 }).alternativen.map((a) => [a.kennung, a.dauerMin]);
    expect(zahl(kita, 'elementar').length).toBeGreaterThan(zahl(store, 'elementar').length);
    expect(zahl(kita, 'primar')).toEqual(zahl(store, 'primar'));
  });
});
