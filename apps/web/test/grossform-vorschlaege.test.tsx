import { cleanup, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, describe, expect, it } from 'vitest';
import { GrossformVorschlaege } from '../src/components/baukasten/GrossformVorschlaege.js';

const G = (rest = {}) => ({ baustein: 'planspiel', name: 'Planspiel', dauerMin: 90, dauerMax: 270, gruende: ['Sozialform „Gruppen“'], ...rest });
const zeige = (v: ReturnType<typeof G>[]) => render(<MemoryRouter><GrossformVorschlaege vorschlaege={v} /></MemoryRouter>);

describe('Großformen für dieses Vorhaben', () => {
  afterEach(cleanup);

  it('ist zugeklappt und nennt Zeitbedarf, Gründe und den Weg zur Methode', () => {
    zeige([G(), G({ baustein: 'webquest', name: 'WebQuest', dauerMin: 45, dauerMax: 120, gruende: [] })]);
    expect(screen.getByText('Großformen für dieses Vorhaben').closest('details')!.open).toBe(false);
    expect(screen.getByRole('link', { name: 'Planspiel', hidden: true }).getAttribute('href')).toBe('/methoden/planspiel');
    expect(screen.getByText(/1,5 bis 4,5 Zeitstunden/)).toBeTruthy();
    expect(screen.getByText(/45 bis 120 min/)).toBeTruthy();
    expect(screen.getAllByText(/Dafür sprechen/)).toHaveLength(1);
  });

  it('fehlt ohne Vorschläge', () => {
    expect(zeige([]).container.innerHTML).toBe('');
  });
});
