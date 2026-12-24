import { describe, it, expect, afterEach, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { FacettenDetails } from '../src/components/profil/FacettenKacheln.js';
import { FacettenTabelle } from '../src/components/profil/FacettenTabelle.js';
import { vergissVokabulare } from '../src/data/vokabulare.js';
import { PROFILE } from './suchkern-hilfe.js';

const KANAL = {
  id: 'kanal',
  label: 'Kanal',
  werte: [
    { code: 'visuell', label: 'Visuell', definition: 'Information überwiegend über das Sehen.', altLabels: [], verweise: [] },
    { code: 'auditiv', label: 'Auditiv', definition: 'Information überwiegend über das Hören.', altLabels: [], verweise: [] }
  ],
  gesamt: 2
};

function mitApi() {
  const f = vi.fn(async (url: string) => {
    if (url === '/api/vocabularies')
      return { ok: true, status: 200, json: async () => ({ anfragefelder: [], facetten: [{ id: 'representation.channel', vokabular: 'kanal', werte: 2 }] }) } as Response;
    if (url.startsWith('/api/vocabularies/representation.channel')) return { ok: true, status: 200, json: async () => KANAL } as Response;
    return { ok: false, status: 404, json: async () => ({}) } as Response;
  });
  vi.stubGlobal('fetch', f);
  return f;
}

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  vergissVokabulare();
});

vi.mock('../src/data/CatalogContext.js', async () => {
  const { CATALOG: C } = await import('./katalogMock.js');
  return { useCatalog: () => C };
});

describe('Facetten: Vokabular beim Wählen einer Facette', () => {
  const zeige = (id: string) =>
    render(
      <MemoryRouter>
        <FacettenDetails buendel={PROFILE} f={PROFILE.facetten.find((x) => x.id === id)!} />
      </MemoryRouter>
    );

  it('das Panel einer Facette mit Vokabular lädt und zeigt die Werte mit Definition und verlinkt sie als JSON', async () => {
    const f = mitApi();
    zeige('representation.channel');
    const liste = await screen.findByRole('list', { name: 'Werte: Kanal' });
    expect(within(liste).getAllByRole('listitem').length).toBe(2);
    expect(liste.textContent).toContain('Visuell');
    expect(liste.textContent).toContain('Information überwiegend über das Sehen.');
    expect(screen.getByRole('button', { name: 'Werte von Kanal (2)' }).getAttribute('aria-expanded')).toBe('true');
    expect(f.mock.calls.some(([u]) => String(u).startsWith('/api/vocabularies/representation.channel'))).toBe(true);
    // Maschinenlesbar: Link auf das Vokabular in der API
    expect(screen.getByRole('link', { name: /Vokabular Kanal als JSON/ }).getAttribute('href')).toBe('/api/vocabularies/representation.channel');
  });

  it('eine Facette ohne Vokabular bekommt keinen Abschnitt „Werte“', async () => {
    const f = mitApi();
    const ohne = PROFILE.facetten.find((x) => x.id !== 'representation.channel')!;
    zeige(ohne.id);
    await vi.waitFor(() => expect(f).toHaveBeenCalled());
    expect(screen.queryByRole('heading', { name: 'Werte' })).toBeNull();
  });

  it('in der Tabelle öffnet der Facettenname die Details', () => {
    mitApi();
    const onFacette = vi.fn();
    render(<FacettenTabelle buendel={PROFILE} onFacette={onFacette} />);
    fireEvent.click(within(screen.getByTestId('facette-representation.channel')).getByRole('button', { name: 'Kanal' }));
    expect(onFacette).toHaveBeenCalledWith('representation.channel');
  });
});
