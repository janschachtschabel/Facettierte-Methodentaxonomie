import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, it, expect, afterEach, vi } from 'vitest';
import { cleanup, render, screen, within } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { createSearch, createValidator, type CatalogBundle, type FmtData } from '@fmt/core';
import { MethodDetailPage } from '../src/pages/MethodDetailPage.js';
import { CatalogPage } from '../src/pages/CatalogPage.js';
import { SuchdatenProvider } from '../src/data/SuchdatenContext.js';
import { SUCHKERN } from './katalogMock.js';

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
  it('Methodenseite zeigt Art, Einsatzzwecke mit Hauptzweck, Ebene und den Hinweis zum Prüfstand (freigegeben)', () => {
    render(
      <SuchdatenProvider initial={SUCHKERN}>
        <MemoryRouter initialEntries={['/methoden/flipped']}>
          <Routes>
            <Route path="/methoden/:kennung" element={<MethodDetailPage />} />
          </Routes>
        </MemoryRouter>
      </SuchdatenProvider>
    );
    const t = screen.getByTestId('typisierung');
    expect(within(t).getByText('Ablaufgerüst')).toBeTruthy();
    expect(t.textContent).toMatch(/Ansatz: Zeitlich und örtlich flexibel/);
    expect(t.textContent).toMatch(/Hauptzweck/);
    expect(t.textContent).toMatch(/Vorschlag einer KI, in der Datenpflege an der Entscheidungsregel und der Beschreibung geprüft und am 11.12.2026 freigegeben; nicht von Fachpersonen kodiert/);
    expect(within(t).getByText('Ablaufgerüst').closest('a')?.getAttribute('href')).toBe('/katalog/methoden?klasse=klasse.geruest');
  });

  it('Katalog filtert nach Art: nur die sechs Ablaufgerüste', () => {
    render(
      <SuchdatenProvider initial={SUCHKERN}>
        <MemoryRouter initialEntries={['/?klasse=klasse.geruest']}>
          <CatalogPage />
        </MemoryRouter>
      </SuchdatenProvider>
    );
    expect(screen.getByTestId('typ-filter')).toBeTruthy();
    expect(document.body.textContent).toMatch(/Art \(KI-Vorschlag\): Ablaufgerüst/);
    for (const name of ['Flipped Classroom', 'Productive Failure']) expect(screen.getAllByText(new RegExp(name)).length).toBeGreaterThan(0);
    expect(screen.queryByText(/^Advance Organizer$/)).toBeNull();
  }, 60_000);

  it('ein unbekannter Wert im Link wirkt nicht und der Chip sagt es', () => {
    render(
      <SuchdatenProvider initial={SUCHKERN}>
        <MemoryRouter initialEntries={['/?ebene=ebene.jahr']}>
          <CatalogPage />
        </MemoryRouter>
      </SuchdatenProvider>
    );
    expect(document.body.textContent).toMatch(/Handlungsebene: ebene\.jahr \(unbekannt, ohne Wirkung\)/);
    expect(screen.getAllByText(/^Advance Organizer$/).length).toBeGreaterThan(0);
  }, 60_000);
});
