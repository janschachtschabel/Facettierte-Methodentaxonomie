import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, it, expect, afterEach, vi } from 'vitest';
import { cleanup, render, screen, within } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { createSearch, createValidator, type CatalogBundle, type FmtData } from '@fmt/core';
import { MethodDetailPage } from '../src/pages/MethodDetailPage.js';
import { MaterialEntwurfAbschnitt } from '../src/components/systematik/MaterialEntwurf.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..', '..');
const BUNDLE = JSON.parse(fs.readFileSync(path.join(ROOT, 'dist-data', 'catalog.bundle.json'), 'utf8')) as CatalogBundle;
const DATA = { ...BUNDLE, VERSION: BUNDLE.version } as unknown as FmtData;

const katalog = (bundle: CatalogBundle) => ({
  bundle,
  loading: false,
  error: null,
  blocksById: new Map(bundle.bausteine.map((b) => [b.kennung, b])),
  search: createSearch(DATA, createValidator(DATA)),
  comparePair: [null, null],
  setComparePair: () => {},
  queueBlockForPlanner: () => {},
  labelOf: (_s: string, code: string) => code,
  valuesOf: () => []
});
let CATALOG = katalog(BUNDLE);
vi.mock('../src/data/CatalogContext.js', () => ({ useCatalog: () => CATALOG }));

afterEach(() => {
  cleanup();
  CATALOG = katalog(BUNDLE);
});

const methode = (k: string) =>
  render(
    <MemoryRouter initialEntries={[`/methoden/${k}`]}>
      <Routes>
        <Route path="/methoden/:kennung" element={<MethodDetailPage />} />
      </Routes>
    </MemoryRouter>
  );

describe('Materialanbindung (Entwurf) in der App', () => {
  it('Bündel bringt den Materialentwurf und die SKOS-Dateien mit', () => {
    expect(BUNDLE.materialEntwurf?.vokabulare.vokabulare.map((v) => v.id)).toEqual([
      'materialbedarf',
      'materialfunktion',
      'materialherkunft',
      'materialanforderung'
    ]);
    expect(BUNDLE.skosDateien).toContain('entwurf/materialfunktion');
    expect(BUNDLE.skosDateien).toContain('actions');
  });

  it('Systematik-Abschnitt kennzeichnet die vier Vokabulare als Entwurf', () => {
    render(<MaterialEntwurfAbschnitt bundle={BUNDLE} />);
    expect(screen.getAllByText(/Entwurf/).length).toBeGreaterThan(0);
    for (const t of ['Materialbedarf einer Methode', 'Funktion des Materials im Lernschritt', 'Herkunft des Materials', 'Anforderung an das Material']) {
      expect(screen.getByText(t)).toBeTruthy();
    }
    const link = screen.getByRole('link', { name: /materialfunktion\.ttl/ });
    expect(link.getAttribute('href')).toBe('/vocabs/entwurf/materialfunktion.ttl');
  });

  it('Methodenseite zeigt Bedarf und Plätze je Schritt im Block „Material (Entwurf)“', () => {
    methode('rollenspiel');
    const block = screen.getByText('Material (Entwurf)').closest('details')!;
    expect(block.open).toBe(false);
    const text = block.textContent ?? '';
    expect(text).toContain('Vorzubereitendes Material');
    expect(text).toContain('Schritt 1');
    expect(text).toContain('Fall- und Rollenmaterial');
    expect(text).toContain('Methodenvorlage');
    expect(within(block).getByText(/Mehrperspektivisch/)).toBeTruthy();
  });

  it('Methode ohne Plätze zeigt nur den Bedarf; ohne Entwurf im Bündel fehlt der Block', () => {
    methode('chorsprechen');
    const block = screen.getByText('Material (Entwurf)').closest('details')!;
    expect(block.textContent).toContain('Kein Material');
    expect(block.textContent).not.toContain('Schritt 1');
    cleanup();
    CATALOG = katalog({ ...BUNDLE, materialEntwurf: undefined });
    methode('rollenspiel');
    expect(screen.queryByText('Material (Entwurf)')).toBeNull();
    expect(screen.getByText('Durchführung & Praxis')).toBeTruthy();
  });
});
