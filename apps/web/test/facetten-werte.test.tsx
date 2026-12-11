import { describe, it, expect, afterEach, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { WFelderUebersicht } from '../src/components/profil/WFelderUebersicht.js';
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

const wFeldVon = (id: string) => PROFILE.facetten.find((f) => f.id === id)!.w_felder[0];

describe('Facetten: Vokabular beim Wählen einer Facette', () => {
  it('eine Facette mit Vokabular zeigt einen Knopf mit der Zahl der Werte; Klick lädt und zeigt die Werte mit Definition', async () => {
    const f = mitApi();
    render(<WFelderUebersicht buendel={PROFILE} ausgewaehlt={wFeldVon('representation.channel')} onWaehle={() => {}} />);
    const knopf = await screen.findByRole('button', { name: 'Werte von Kanal (2)' });
    expect(knopf.getAttribute('aria-expanded')).toBe('false');
    fireEvent.click(knopf);
    const liste = await screen.findByRole('list', { name: 'Werte: Kanal' });
    expect(within(liste).getAllByRole('listitem').length).toBe(2);
    expect(liste.textContent).toContain('Visuell');
    expect(liste.textContent).toContain('Information überwiegend über das Sehen.');
    expect(knopf.getAttribute('aria-expanded')).toBe('true');
    expect(f.mock.calls.some(([u]) => String(u).startsWith('/api/vocabularies/representation.channel'))).toBe(true);
    // Maschinenlesbar: Link auf das Vokabular in der API
    expect(screen.getByRole('link', { name: /Vokabular Kanal als JSON/ }).getAttribute('href')).toBe('/api/vocabularies/representation.channel');
  });

  it('eine Facette ohne Vokabular bekommt keinen Werte-Knopf', async () => {
    mitApi();
    const ohne = PROFILE.facetten.find((x) => x.id !== 'representation.channel' && x.w_felder.includes(wFeldVon('representation.channel')))!;
    render(<WFelderUebersicht buendel={PROFILE} ausgewaehlt={wFeldVon('representation.channel')} onWaehle={() => {}} />);
    await screen.findByRole('button', { name: 'Werte von Kanal (2)' });
    expect(screen.queryByRole('button', { name: new RegExp(`^Werte von ${ohne.label}`) })).toBeNull();
  });

  it('eine in der Adresse gewählte Facette ist geöffnet', async () => {
    mitApi();
    render(<WFelderUebersicht buendel={PROFILE} ausgewaehlt={wFeldVon('representation.channel')} onWaehle={() => {}} facette="representation.channel" />);
    expect(await screen.findByRole('list', { name: 'Werte: Kanal' })).toBeTruthy();
  });

  it('in der Tabelle wählt der Facettenname die Facette (W-Feld und Werte oben)', () => {
    mitApi();
    const onFacette = vi.fn();
    render(<FacettenTabelle buendel={PROFILE} onFacette={onFacette} />);
    fireEvent.click(within(screen.getByTestId('facette-representation.channel')).getByRole('button', { name: 'Kanal' }));
    expect(onFacette).toHaveBeenCalledWith('representation.channel');
  });
});
