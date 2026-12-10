import fs from 'node:fs';
import path from 'node:path';
import { describe, it, expect, afterEach, vi } from 'vitest';
import { cleanup, render, screen, within } from '@testing-library/react';
import type { CatalogBundle, fmt4 } from '@fmt/core';
import { MitSuchdaten, ROOT } from './suchkern-hilfe.js';

const lies = <T,>(datei: string) => JSON.parse(fs.readFileSync(path.join(ROOT, 'dist-data', datei), 'utf8')) as T;
const BUNDLE = lies<CatalogBundle>('catalog.bundle.json');
const MUSTER = lies<fmt4.MusterAnsicht>('muster.data.json');

const zustand = vi.hoisted(() => ({ geladen: true }));
vi.mock('../src/data/CatalogContext.js', () => ({
  useCatalog: () => ({ bundle: zustand.geladen ? BUNDLE : null })
}));
vi.mock('../src/data/musterDaten.js', () => ({
  useMusterDaten: () => ({ daten: zustand.geladen ? MUSTER : null, fehler: null })
}));

import { KatalogUebersicht } from '../src/pages/KatalogUebersicht.js';

afterEach(() => {
  cleanup();
  zustand.geladen = true;
});

const zeige = () =>
  render(
    <MitSuchdaten>
      <KatalogUebersicht />
    </MitSuchdaten>
  );

describe('Katalog-Übersicht', () => {
  it('zeigt je Art eine Kachel als Link mit Zahl', () => {
    zeige();
    const methoden = screen.getByRole('link', { name: /Methoden/ });
    expect(methoden.getAttribute('href')).toBe('/katalog/methoden');
    for (const titel of ['Großformen', 'Hilfen', 'Ablaufmuster', 'Ansätze', 'Teilgruppen', 'Facetten']) {
      expect(screen.getByRole('link', { name: new RegExp(titel) })).toBeTruthy();
    }
    expect(within(methoden).getByText(/^\d+$/)).toBeTruthy();
  });

  it('zeigt „…“, solange die Daten laden', () => {
    zustand.geladen = false;
    zeige();
    expect(within(screen.getByRole('link', { name: /Methoden/ })).getByText('…')).toBeTruthy();
  });

  it('hat eine nicht verlinkte Kachel „Quellen & Belege“', () => {
    zeige();
    expect(screen.getByText('Quellen & Belege')).toBeTruthy();
    expect(screen.getByText(/Folgt: Quellen, Evidenzaussagen und Vertrauensstufen/)).toBeTruthy();
    expect(screen.queryByRole('link', { name: /Quellen & Belege/ })).toBeNull();
  });

  it('verlinkt unter den Kacheln die Systematik', () => {
    zeige();
    expect(screen.getByRole('link', { name: /Systematik/ }).getAttribute('href')).toBe('/systematik');
  });
});
