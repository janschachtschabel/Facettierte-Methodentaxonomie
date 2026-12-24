import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, it, expect, afterEach, vi } from 'vitest';
import { fireEvent, cleanup, render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { createSearch, createValidator, type CatalogBundle, type FmtData } from '@fmt/core';
import { MethodDetailPage } from '../src/pages/MethodDetailPage.js';
import { ComparePage } from '../src/pages/ComparePage.js';
import { CatalogPage } from '../src/pages/CatalogPage.js';
import { bedarfNachWFeld } from '../src/planner/bedarfAnzeige.js';
import { SuchdatenProvider } from '../src/data/SuchdatenContext.js';
import { SUCHKERN } from './katalogMock.js';
import { ProfileProvider } from '../src/data/ProfileContext.js';
import { PROFILE } from './suchkern-hilfe.js';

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

const KI = BUNDLE.bausteine.find((b) => b.kennung === 'ki-tutor')!;

describe('Web: gruppeMax null heißt „ohne Obergrenze“', () => {
  it('ki-tutor kommt im Bündel ohne Obergrenze an', () => {
    expect(KI.gruppeMax).toBeNull();
  });

  it('Bedarfsanzeige: „Gruppengröße: ab 1 Person, ohne Obergrenze“', () => {
    const zeilen = bedarfNachWFeld(KI, BUNDLE, labelOf).flatMap((r) => r.zeilen);
    expect(zeilen).toContain('Gruppengröße: ab 1 Person, ohne Obergrenze');
    expect(zeilen.join(' ')).not.toMatch(/null|undefined/);
  });

  it('Methodendetail zeigt „ab 1 Pers., ohne Obergrenze“', () => {
    render(
      <MemoryRouter initialEntries={['/methoden/ki-tutor']}>
        <Routes>
          <Route path="/methoden/:kennung" element={<MethodDetailPage />} />
        </Routes>
      </MemoryRouter>
    );
    expect(screen.getByText('ab 1 Pers., ohne Obergrenze')).toBeTruthy();
    expect(document.body.textContent).not.toMatch(/1–\s*Pers\./);
  });

  it('Vergleich zeigt die Lerngruppe ohne Obergrenze (Zeile Gruppengröße)', () => {
    render(
      <SuchdatenProvider initial={SUCHKERN}>
        <ProfileProvider initial={PROFILE}>
          <MemoryRouter>
            <ComparePage />
          </MemoryRouter>
        </ProfileProvider>
      </SuchdatenProvider>
    );
    expect(screen.getByTestId('vergleich-gruppengroesse').textContent).toContain('ab 1 Person, ohne Obergrenze');
    expect(screen.getByTestId('vergleich-gruppengroesse').textContent).not.toMatch(/null|undefined/);
  });

  it('Katalogkarte zeigt „ab 1“, nie eine leere Obergrenze', () => {
    render(
      <MemoryRouter>
        <CatalogPage />
      </MemoryRouter>
    );
    // Lange Listen zeigen zuerst einen Teil der Kacheln.
    fireEvent.click(screen.getByRole('button', { name: /^Alle \d+ anzeigen$/ }));
    expect(screen.getAllByText((_, e) => /^ab \d+$/.test(e?.textContent ?? '')).length).toBeGreaterThan(0);
    expect(document.body.textContent).not.toMatch(/\d–(?!\d)/);
  }, 60_000);
});
