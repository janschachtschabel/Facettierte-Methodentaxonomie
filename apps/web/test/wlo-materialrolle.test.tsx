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

  it('Vorschläge für alle Phasen: eine Suche je Materialrolle, Methoden ohne Rolle teilen sich eine', async () => {
    const bodies = attrappe();
    const onChange = vi.fn();
    const rows = [zeile('s0', 'erklaervideo'), zeile('s1', 'blitzlicht'), zeile('s2', 'stationenlernen'), zeile('s3', 'murmelgruppe')];
    render(<WloOerCards {...basis} scenarioRows={rows} initialStepKey="s0" onOerByStepChange={onChange} />);
    await waitFor(() => expect(bodies.length).toBe(1));
    fireEvent.click(screen.getByText(/OER automatisch für alle Phasen vorschlagen/));
    await waitFor(() => expect(onChange).toHaveBeenCalled());
    const auto = bodies.slice(1).map((b) => b.methode ?? null);
    expect([...auto].sort()).toEqual(['erklaervideo', 'stationenlernen', null].sort());
    const next = onChange.mock.calls[0][0] as Record<string, Array<{ id: string }>>;
    expect(next.s0[0].id).toBe('erklaervideo-1');
    expect(next.s2[0].id).toBe('stationenlernen-1');
    expect([next.s1[0].id, next.s3[0].id]).toEqual(['ohne-1', 'ohne-2']);
  });

  it('sind alle Phasen schon belegt, sucht der Knopf nicht und sagt es', async () => {
    const bodies = attrappe();
    const belegt = { s0: [{ id: 'x', title: 'x', wwwurl: 'https://example.org/x' }] } as never;
    render(<WloOerCards {...basis} oerByStep={belegt} scenarioRows={[zeile('s0', 'erklaervideo')]} initialStepKey="s0" onOerByStepChange={() => {}} />);
    await waitFor(() => expect(bodies.length).toBe(1));
    fireEvent.click(screen.getByText(/OER automatisch für alle Phasen vorschlagen/));
    await screen.findByText(/Alle Phasen haben bereits/);
    expect(bodies.length).toBe(1);
  });
});
