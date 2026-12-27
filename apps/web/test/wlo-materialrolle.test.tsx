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
  const knopf = () => screen.getByRole('button', { name: 'Material für alle Phasen vorschlagen' });
  const m = (id: string) => ({ id, title: id, wwwurl: `https://example.org/${id}` });

  it('Vorschläge für alle Phasen: hängt die Auswahl des Servers an leere Phasen und nennt Phasen ohne Vorschlag', async () => {
    const bodies = vorschlaege({
      ok: true,
      body: { phasen: [{ key: 's0', material: [m('video')] }, { key: 's1', material: [], luecke: 'kein-bedarf', grund: 'Die Methode braucht kein eigenes Material zum Thema.' }, { key: 's2', material: [m('a'), m('b')] }] }
    });
    const onChange = vi.fn();
    const rows = [zeile('s0', 'erklaervideo'), zeile('s1', 'blitzlicht'), zeile('s2', 'stationenlernen'), zeile('s3', 'gruppenpuzzle')];
    const belegt = { s3: [m('schon')] } as never;
    render(<WloOerCards {...basis} oerByStep={belegt} scenarioRows={rows} initialStepKey="s0" onOerByStepChange={onChange} />);
    fireEvent.click(knopf());
    await waitFor(() => expect(onChange).toHaveBeenCalledTimes(1));
    expect(bodies[0]).toMatchObject({
      thema: 'Photosynthese',
      bildungsstufe: 'sek1',
      phasen: [{ key: 's0', methode: 'erklaervideo' }, { key: 's1', methode: 'blitzlicht' }, { key: 's2', methode: 'stationenlernen' }],
      vergeben: ['https://example.org/schon']
    });
    const next = onChange.mock.calls[0][0] as Record<string, Array<{ id: string }>>;
    expect(Object.fromEntries(Object.entries(next).map(([k, v]) => [k, v.map((x) => x.id)]))).toEqual({ s0: ['video'], s2: ['a', 'b'], s3: ['schon'] });
    await screen.findByText(/2 von 3 Phasen haben einen Vorschlag bekommen/);
    expect(screen.getByText('Eine Phase ohne Vorschlag')).toBeTruthy();
    expect(screen.getByText(/blitzlicht: Die Methode braucht kein eigenes Material/)).toBeTruthy();
  });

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

  it('bietet unsichere Treffer nur zum Übernehmen an und hängt sie nicht von selbst an', async () => {
    vorschlaege({ ok: true, body: { phasen: [{ key: 's0', material: [], alternativen: [m('b'), m('c')], luecke: 'unsicher', grund: 'Kein Material gefunden, das sicher zum Thema gehört.' }] } });
    const onChange = vi.fn();
    render(<WloOerCards {...basis} scenarioRows={[zeile('s0', 'erklaervideo')]} initialStepKey="s0" onOerByStepChange={onChange} />);
    fireEvent.click(knopf());
    await screen.findByText(/teils mit möglichem Material/);
    expect(onChange).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole('button', { name: 'c übernehmen', hidden: true }));
    expect(onChange.mock.calls[0][0].s0.map((x: { id: string }) => x.id)).toEqual(['c']);
  });

  it('verwirft eine Antwort, wenn der Baustein inzwischen geschlossen oder der Plan geändert ist', async () => {
    for (const aendern of ['zu', 'plan'] as const) {
      let antworte = () => {};
      vi.stubGlobal('fetch', vi.fn(async (url: string) => {
        if (url !== '/api/oer/phasenmaterial') return { ok: true, json: async () => ({ ergebnisse: [] }) };
        await new Promise<void>((r) => (antworte = r));
        return { ok: true, json: async () => ({ phasen: [{ key: 's0', material: [m('spaet')] }] }) };
      }));
      const onChange = vi.fn();
      const props = { ...basis, initialStepKey: 's0', onOerByStepChange: onChange };
      const { unmount, rerender } = render(<WloOerCards {...props} scenarioRows={[zeile('s0', 'erklaervideo')]} />);
      fireEvent.click(knopf());
      if (aendern === 'zu') unmount();
      else rerender(<WloOerCards {...props} scenarioRows={[zeile('s0', 'gruppenpuzzle')]} />);
      antworte();
      await new Promise((r) => setTimeout(r, 20));
      expect(onChange, aendern).not.toHaveBeenCalled();
      cleanup();
    }
  });

  it('zeigt den Fehler des Servers und ändert nichts', async () => {
    vorschlaege({ ok: false, body: { fehler: 'WirLernenOnline ist gerade nicht erreichbar.' } });
    const onChange = vi.fn();
    render(<WloOerCards {...basis} scenarioRows={[zeile('s0', 'erklaervideo')]} initialStepKey="s0" onOerByStepChange={onChange} />);
    fireEvent.click(knopf());
    await screen.findByText(/gerade nicht erreichbar/);
    expect(onChange).not.toHaveBeenCalled();
  });

  it('sind alle Phasen schon belegt, sucht der Knopf nicht und sagt es', async () => {
    const bodies = vorschlaege({ ok: true, body: { phasen: [] } });
    render(<WloOerCards {...basis} oerByStep={{ s0: [m('x')] } as never} scenarioRows={[zeile('s0', 'erklaervideo')]} initialStepKey="s0" onOerByStepChange={() => {}} />);
    fireEvent.click(knopf());
    await screen.findByText(/Alle Phasen haben schon Material/);
    expect(bodies).toHaveLength(0);
  });
});
