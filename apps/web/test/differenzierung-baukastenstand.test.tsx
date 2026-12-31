import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, it, expect, afterEach, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import type { CatalogBundle } from '@fmt/core';
import { DifferentiationPage } from '../src/pages/DifferentiationPage.js';
import { DIFF_HANDOFF_KEY } from '../src/planner/scenarioStorage.js';

/** Die Neuerungen der Binnendifferenzierung aus dem Baukasten auch auf der Katalogseite (Jan, 31.12.2026). */
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..', '..');
const BUNDLE = JSON.parse(fs.readFileSync(path.join(ROOT, 'dist-data', 'catalog.bundle.json'), 'utf8')) as CatalogBundle;

vi.mock('../src/data/CatalogContext.js', () => ({
  useCatalog: () => ({ bundle: BUNDLE, meta: null, labelOf: (_f: string, id: string) => id, byok: { enabled: false }, setLlmSettingsOpen: () => {}, setByok: () => {} })
}));

afterEach(() => {
  cleanup();
  window.sessionStorage.clear();
  vi.unstubAllGlobals();
});

const zeige = () =>
  render(
    <MemoryRouter initialEntries={['/differenzierung']}>
      <Routes>
        <Route path="/differenzierung" element={<DifferentiationPage />} />
        <Route path="/" element={<p>Baukasten</p>} />
      </Routes>
    </MemoryRouter>
  );
const beschreibe = (text: string) => fireEvent.change(screen.getByLabelText('Deine Klasse in eigenen Worten'), { target: { value: text } });

describe('Klasse beschreiben: Teilgruppen aus dem Text wie im Baukasten', () => {
  it('liest Teilgruppen mit Textstelle; ein Klick setzt ihre Lernvoraussetzungen als Auswahl', () => {
    zeige();
    beschreibe('Klasse 7, 26 Lernende, davon 4 mit Deutsch als Zweitsprache.');
    const bereich = screen.getByRole('region', { name: 'Aus deinem Text' });
    const knopf = within(bereich).getAllByRole('button', { name: /ansehen$/ })[0];
    expect(bereich.textContent).toMatch(/Zweitsprache/);
    fireEvent.click(knopf);
    expect(screen.getByRole('list', { name: 'Gereihte Maßnahmen' })).toBeTruthy();
  });

  it('fragt bei „heterogen“ ohne nähere Angabe nach, was sich unterscheidet', () => {
    zeige();
    beschreibe('Die Klasse ist sehr heterogen.');
    const bereich = screen.getByRole('region', { name: 'Aus deinem Text' });
    expect(bereich.textContent).toContain('Worin unterscheiden sich die Lernenden');
    expect(within(within(bereich).getByRole('group', { name: 'Unterschiede in der Klasse' })).getAllByRole('button').length).toBeGreaterThan(1);
  });

  it('nennt gewünschte und ausgeschlossene Hilfen', () => {
    zeige();
    beschreibe('Bitte ohne Tippkarten, aber mit Zusatzaufgaben für Schnelle.');
    expect(screen.getByRole('region', { name: 'Aus deinem Text' }).textContent).toMatch(/Das möchtest du nicht: Tipp- oder Hilfekarten/);
  });

  it('übernimmt die erkannten Teilgruppen in den Baukasten', () => {
    zeige();
    beschreibe('26 Lernende, davon 4 mit Deutsch als Zweitsprache.');
    fireEvent.click(screen.getByRole('button', { name: 'Erkannte Teilgruppen in den Baukasten übernehmen' }));
    const uebergabe = JSON.parse(window.sessionStorage.getItem(DIFF_HANDOFF_KEY) || '{}');
    expect(uebergabe.groups.length).toBeGreaterThan(1);
    expect(uebergabe.groups.some((g: { beleg?: string }) => /Zweitsprache/.test(g.beleg || ''))).toBe(true);
    expect(screen.getByText('Baukasten')).toBeTruthy();
  });
});

describe('Hilfen in einer Methode', () => {
  it('zeigt für die Auswahl die Hilfen, die genau zu einer gewählten Methode passen', () => {
    zeige();
    fireEvent.click(screen.getAllByRole('button', { name: /Sprachproblemen/ })[0]);
    fireEvent.click(screen.getByRole('tab', { name: 'In einer Methode' }));
    const tafel = screen.getByRole('tabpanel', { name: 'In einer Methode' });
    const methode = BUNDLE.bausteine.find((b) => b.kennung === 'tps')!;
    fireEvent.change(within(tafel).getByLabelText('Methode'), { target: { value: methode.name } });
    const hilfen = within(tafel).getAllByRole('listitem');
    expect(hilfen.length).toBeGreaterThan(0);
    expect(tafel.textContent).toContain('Entfällt');
  });
});
