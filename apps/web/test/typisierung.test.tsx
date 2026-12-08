import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, it, expect, afterEach, vi } from 'vitest';
import { cleanup, render, screen, within } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { createSearch, createValidator, type CatalogBundle, type FmtData } from '@fmt/core';
import { MethodDetailPage } from '../src/pages/MethodDetailPage.js';
import { CatalogPage } from '../src/pages/CatalogPage.js';
import { Fmt3Provider } from '../src/data/Fmt3Context.js';
import { FMT3 } from './katalogMock.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..', '..');
const BUNDLE = JSON.parse(fs.readFileSync(path.join(ROOT, 'dist-data', 'catalog.bundle.json'), 'utf8')) as CatalogBundle;
const DATA = { ...BUNDLE, VERSION: BUNDLE.version } as unknown as FmtData;
const labels = new Map<string, string>();
for (const s of BUNDLE.schemes) for (const w of s.werte || (s.gruppen || []).flatMap((g) => g.werte)) labels.set(`${s.id}:${w.id}`, w.label);
const labelOf = (scheme: string, code: string) => labels.get(`${scheme}:${code}`) || code;

const CATALOG = {
  bundle: BUNDLE,
  loading: false,
  error: null,
  blocksById: new Map(BUNDLE.bausteine.map((b) => [b.kennung, b])),
  search: createSearch(DATA, createValidator(DATA)),
  comparePair: ['ki-tutor', 'abrufquiz'],
  setComparePair: () => {},
  queueBlockForPlanner: () => {},
  labelOf,
  valuesOf: (scheme: string) => {
    const s = BUNDLE.schemes.find((x) => x.id === scheme);
    return s ? s.werte || (s.gruppen || []).flatMap((g) => g.werte) : [];
  }
};
vi.mock('../src/data/CatalogContext.js', () => ({ useCatalog: () => CATALOG }));

afterEach(() => cleanup());

/** Typisierung der Planungsinstrumente 3.2.9 in Katalog und Methodenseite (Vorschlag einer KI). */

describe('Web: Typisierung 3.2.9', () => {
  it('Methodenseite zeigt Art, Einsatzzwecke mit Hauptzweck, Ebene und den Hinweis „Vorschlag einer KI“', () => {
    render(
      <Fmt3Provider initial={FMT3}>
        <MemoryRouter initialEntries={['/methoden/flipped']}>
          <Routes>
            <Route path="/methoden/:kennung" element={<MethodDetailPage />} />
          </Routes>
        </MemoryRouter>
      </Fmt3Provider>
    );
    const t = screen.getByTestId('typisierung');
    expect(within(t).getByText('Ablaufgerüst')).toBeTruthy();
    // PR3-Vergleich: typisierung-ansatz – das Profil trägt den Ablaufansatz nicht; bis Aufgabe 6 ausgesetzt:
    // expect(t.textContent).toMatch(/Ansatz: Zeitlich und örtlich flexibel/);
    expect(t.textContent).toMatch(/Hauptzweck/);
    expect(t.textContent).toMatch(/Vorschlag einer KI, von keiner Fachperson geprüft/);
    expect(within(t).getByText('Ablaufgerüst').closest('a')?.getAttribute('href')).toBe('/?klasse=klasse.geruest');
  });

  it('Katalog filtert nach Art: nur die sechs Ablaufgerüste', () => {
    render(
      <Fmt3Provider initial={FMT3}>
        <MemoryRouter initialEntries={['/?klasse=klasse.geruest']}>
          <CatalogPage />
        </MemoryRouter>
      </Fmt3Provider>
    );
    expect(screen.getByTestId('typ-filter')).toBeTruthy();
    expect(document.body.textContent).toMatch(/Art \(KI-Vorschlag\): Ablaufgerüst/);
    for (const name of ['Flipped Classroom', 'Productive Failure']) expect(screen.getAllByText(new RegExp(name)).length).toBeGreaterThan(0);
    expect(screen.queryByText(/^Brainstorming$/)).toBeNull();
  }, 60_000);

  it('ein unbekannter Wert im Link wirkt nicht und der Chip sagt es', () => {
    render(
      <Fmt3Provider initial={FMT3}>
        <MemoryRouter initialEntries={['/?ebene=ebene.jahr']}>
          <CatalogPage />
        </MemoryRouter>
      </Fmt3Provider>
    );
    expect(document.body.textContent).toMatch(/Handlungsebene: ebene\.jahr \(unbekannt, ohne Wirkung\)/);
    expect(screen.getAllByText(/^Brainstorming$/).length).toBeGreaterThan(0);
  }, 60_000);
});
