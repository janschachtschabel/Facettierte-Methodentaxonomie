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

const kachel = (titel: string) => screen.getByRole('heading', { name: titel }).closest('a')!;

describe('Katalog-Übersicht', () => {
  it('zeigt je Art eine Kachel als Link mit Zahl', () => {
    zeige();
    const methoden = kachel('Methoden');
    expect(methoden.getAttribute('href')).toBe('/katalog/methoden');
    for (const titel of ['Großformen', 'Hilfen', 'Ablaufmuster', 'Ansätze', 'Binnendifferenzierung', 'Facetten']) {
      expect(kachel(titel)).toBeTruthy();
    }
    expect(within(methoden).getByText(/^\d+$/)).toBeTruthy();
  });

  it('Belege und Facetten zeigen einen beschrifteten Anteilsbalken', () => {
    zeige();
    const belege = within(kachel('Quellen & Belege')).getByRole('img');
    expect(belege.getAttribute('aria-label')).toMatch(/^\d+ A, \d+ B, \d+ C$/);
    const facetten = within(kachel('Facetten')).getByRole('img');
    expect(facetten.getAttribute('aria-label')).toMatch(/an allen Methoden/);
    expect(within(kachel('Methoden')).queryByRole('img')).toBeNull();
  });

  it('Regeln-Kachel wiederholt den Titel nicht als Einheit', () => {
    zeige();
    expect(kachel('Regeln').textContent).toMatch(/Planungsregeln, \d+ Ablaufprüfungen/);
    expect(kachel('Regeln').textContent).not.toContain('Regeln · ');
  });

  it('zeigt „…“, solange die Daten laden', () => {
    zustand.geladen = false;
    zeige();
    expect(within(kachel('Methoden')).getByText('…')).toBeTruthy();
  });

  it('verlinkt Quellen & Belege und Regeln; kein Platzhalter mehr', () => {
    const { container } = zeige();
    expect(screen.getByRole('link', { name: /Quellen & Belege/ }).getAttribute('href')).toBe('/katalog/belege');
    expect(screen.getByRole('heading', { name: 'Regeln' }).closest('a')!.getAttribute('href')).toBe('/katalog/regeln');
    expect(container.querySelector('.kachel-leer')).toBeNull();
    expect(screen.queryByText(/Folgt:/)).toBeNull();
  });

  it('verlinkt unter den Kacheln die Systematik', () => {
    zeige();
    expect(screen.getByRole('link', { name: /Systematik/ }).getAttribute('href')).toBe('/systematik');
  });
});
