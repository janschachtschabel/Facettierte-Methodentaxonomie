import { describe, it, expect, vi, afterEach } from 'vitest';
import { render, screen, waitFor, cleanup, fireEvent } from '@testing-library/react';
import { WloOerCards } from '../src/components/WloOerCards.js';
import type { ScenarioPhaseRow } from '../src/planner/scenarioModel.js';

/** WLO-Suche im Baukasten: Materialart der Methode als Vorrang (Thread „WLO-Materialsuche didaktisch vorfiltern“). */
vi.mock('../src/data/CatalogContext.js', () => ({
  useCatalog: () => ({
    labelOf: (_f: string, id: string) => id,
    bundle: {
      faecher: { schulfaecher: [], hochschulfaecher: [] },
      wloMaterialrollen: { methoden: { erklaervideo: ['video', 'interaktiv'], stationenlernen: ['arbeitsblatt', 'uebung'] } }
    }
  })
}));

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

const zeile = (key: string, methodId: string) => ({ key, methodId, methodName: methodId, oerResources: [] }) as unknown as ScenarioPhaseRow;

function attrappe() {
  const bodies: Array<Record<string, unknown>> = [];
  vi.stubGlobal(
    'fetch',
    vi.fn(async (_url: string, init: { body: string }) => {
      const body = JSON.parse(init.body);
      bodies.push(body);
      const m = String(body.methode || 'ohne');
      return {
        ok: true,
        json: async () => ({ ergebnisse: [1, 2].map((n) => ({ id: `${m}-${n}`, title: `${m} ${n}`, wwwurl: `https://example.org/${m}-${n}` })) })
      };
    })
  );
  return bodies;
}

const basis = {
  fach: '',
  thema: 'Photosynthese',
  bildungsstufe: 'sek1',
  oerByStep: {}
};

describe('WLO-Suche mit Materialrolle der Methode', () => {
  it('schickt die Methode der gewählten Phase mit', async () => {
    const bodies = attrappe();
    render(<WloOerCards {...basis} scenarioRows={[zeile('s0', 'erklaervideo')]} initialStepKey="s0" onOerByStepChange={() => {}} />);
    await waitFor(() => expect(bodies.length).toBe(1));
    expect(bodies[0].methode).toBe('erklaervideo');
  });

  /** Antwort des Servers auf /api/oer/phasenmaterial; die Suche beim Öffnen bleibt leer. */
  function vorschlaege(antwort: { ok: boolean; body: unknown }) {
    const bodies: Array<Record<string, unknown>> = [];
    vi.stubGlobal(
      'fetch',
      vi.fn(async (url: string, init: { body: string }) => {
        if (url !== '/api/oer/phasenmaterial') return { ok: true, json: async () => ({ ergebnisse: [] }) };
        bodies.push(JSON.parse(init.body));
        return { ok: antwort.ok, json: async () => antwort.body };
      })
    );
    return bodies;
  }
  const m = (id: string) => ({ id, title: id, wwwurl: `https://example.org/${id}` });

  it('tauscht ein Material gegen eine Alternative; ohne Vorschlag fragt es den Server einmal', async () => {
    const bodies = vorschlaege({ ok: true, body: { phasen: [{ key: 's0', material: [m('neu')], alternativen: [m('b'), m('c'), m('d')] }] } });
    const onChange = vi.fn();
    const rows = [{ ...zeile('s0', 'erklaervideo'), orderLabel: '1', oerResources: [m('alt')] } as unknown as ScenarioPhaseRow];
    render(<WloOerCards {...basis} oerByStep={{ s0: [m('alt')] } as never} scenarioRows={rows} initialStepKey="s0" onOerByStepChange={onChange} />);
    const details = screen.getByText('Anderes Material wählen').closest('details')!;
    details.open = true;
    fireEvent(details, new Event('toggle'));
    await screen.findByRole('button', { name: 'Tauschen gegen neu' });
    expect(screen.getAllByRole('button', { name: /^Tauschen gegen/ })).toHaveLength(3);
    expect(bodies).toHaveLength(1);
    expect(bodies[0].vergeben).toEqual(['https://example.org/alt']);
    fireEvent.click(screen.getByRole('button', { name: 'Tauschen gegen neu' }));
    expect(onChange.mock.calls[0][0].s0.map((x: { id: string }) => x.id)).toEqual(['neu']);
  });
});
