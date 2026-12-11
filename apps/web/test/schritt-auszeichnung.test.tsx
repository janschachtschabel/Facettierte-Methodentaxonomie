/**
 * Methodenseite nach der Literaturprüfung (11.12.2026): Modus je Schritt, Ziel/Tun/Nachweis, Qualitätshinweise nach Dimension.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, it, expect, afterEach, vi } from 'vitest';
import { cleanup, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { createSearch, createValidator, type CatalogBundle, type FmtData } from '@fmt/core';
import { MethodDetailPage } from '../src/pages/MethodDetailPage.js';
import { vergissMethodenProfile } from '../src/data/methodenProfil.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..', '..');
const BUNDLE = JSON.parse(fs.readFileSync(path.join(ROOT, 'dist-data', 'catalog.bundle.json'), 'utf8')) as CatalogBundle;
const DATA = { ...BUNDLE, VERSION: BUNDLE.version } as unknown as FmtData;
const profil = (k: string) => JSON.parse(fs.readFileSync(path.join(ROOT, 'data', 'fmt4', 'methoden', `${k}.json`), 'utf8'));

const CATALOG = {
  bundle: BUNDLE,
  loading: false,
  error: null,
  blocksById: new Map(BUNDLE.bausteine.map((b) => [b.kennung, b])),
  search: createSearch(DATA, createValidator(DATA)),
  comparePair: [null, null],
  setComparePair: () => {},
  queueBlockForPlanner: () => {},
  labelOf: (_s: string, code: string) => code,
  valuesOf: () => []
};
vi.mock('../src/data/CatalogContext.js', () => ({ useCatalog: () => CATALOG }));

afterEach(() => {
  cleanup();
  vergissMethodenProfile();
  vi.unstubAllGlobals();
});

function zeige(k: string) {
  vi.stubGlobal(
    'fetch',
    vi.fn(async (url: string) => {
      if (url.startsWith('/api/profiles/')) return { ok: true, status: 200, json: async () => profil(k) } as Response;
      return { ok: true, status: 200, json: async () => ({ regeln: [], muster: [], arten: [], ansaetze: [] }) } as Response;
    })
  );
  render(
    <MemoryRouter initialEntries={[`/methoden/${k}`]}>
      <Routes>
        <Route path="/methoden/:kennung" element={<MethodDetailPage />} />
      </Routes>
    </MemoryRouter>
  );
}

describe('Methodenseite: Schritte, Alignment, Qualität', () => {
  it('zeigt je Schritt, was er braucht und erzeugt', async () => {
    zeige('galeriemethode');
    await screen.findByText('Was die Schritte anregen können');
    const zeilen = (await screen.findAllByTestId('schrittfluss')).map((z) => z.textContent);
    expect(zeilen.some((t) => t?.includes('erzeugt ein Arbeitsergebnis'))).toBe(true);
    expect(zeilen.some((t) => t?.includes('braucht Ergebnis aus Schritt 1'))).toBe(true);
  });
  it('zeigt die Ablaufform mit Zuteilung, als abgeleitet gekennzeichnet', async () => {
    zeige('stationenlernen');
    await screen.findByText('Was die Schritte anregen können');
    const zeile = await screen.findByTestId('ablaufform');
    expect(zeile.textContent).toContain('Teile in freier Reihenfolge');
    expect(zeile.textContent).toContain('ungeprüft');
  });

  it('zeigt je Schritt, was er anregen kann, als Potenzial gekennzeichnet', async () => {
    zeige('gruppenpuzzle');
    const block = (await screen.findByText('Was die Schritte anregen können')).closest('details')!;
    expect(block.textContent).toContain('Potenzial');
    expect(block.textContent).toContain('kann anregen:');
    expect(block.textContent).toContain('Hauptfunktion:');
    expect(block.textContent).toContain('Ziel, Tun und Nachweis');
  });

  it('gliedert Qualitätsrisiken nach Basisdimension', async () => {
    zeige('gruppenpuzzle');
    await waitFor(() => expect(screen.getByRole('list', { name: 'Qualitätsrisiken nach Dimension' })).toBeTruthy());
    const t = screen.getByRole('list', { name: 'Qualitätsrisiken nach Dimension' }).textContent!;
    expect(t).toMatch(/Kognitive Aktivierung|Konstruktive Unterstützung|Klassenführung|Weitere Hinweise/);
  });
});
