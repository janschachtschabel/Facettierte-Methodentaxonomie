import { describe, it, expect, vi, afterEach } from 'vitest';
import { render, screen, waitFor, cleanup, fireEvent } from '@testing-library/react';
import { AutoErgebnis, useAutoMaterial } from '../src/components/baukasten/autoMaterial.js';
import type { OerResource, ScenarioPhaseRow } from '../src/planner/scenarioModel.js';

/** „Automatisch zuordnen“ im Schritt Material (früher der Knopf „Material für alle Phasen vorschlagen“ in der WLO-Suche). */
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

const zeile = (key: string, methodId: string) => ({ key, methodId, methodName: methodId, orderLabel: key, oerResources: [] }) as unknown as ScenarioPhaseRow;
const m = (id: string) => ({ id, title: id, wwwurl: `https://example.org/${id}` });

function Harness(props: { rows: ScenarioPhaseRow[]; oerByStep?: Record<string, OerResource[]>; onChange: (n: Record<string, OerResource[]>) => void; thema?: string }) {
  const oer = props.oerByStep ?? {};
  const auto = useAutoMaterial({ scenarioRows: props.rows, thema: props.thema ?? 'Photosynthese', fach: '', bildungsstufe: 'sek1', oerByStep: oer, onOerByStepChange: props.onChange });
  return (
    <>
      <button type="button" onClick={() => void auto.starte()}>
        Automatisch zuordnen
      </button>
      <AutoErgebnis ergebnis={auto.ergebnis} fehler={auto.fehler} oerByStep={oer} onUebernehmen={(k, item) => props.onChange({ ...oer, [k]: [item] })} />
    </>
  );
}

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
const knopf = () => screen.getByRole('button', { name: 'Automatisch zuordnen' });

describe('Automatisch zuordnen', () => {
  it('hängt die Auswahl des Servers an leere Phasen und nennt Phasen ohne Vorschlag', async () => {
    const bodies = vorschlaege({
      ok: true,
      body: { phasen: [{ key: 's0', material: [m('video')] }, { key: 's1', material: [], grund: 'Die Methode braucht kein eigenes Material zum Thema.' }, { key: 's2', material: [m('a'), m('b')] }] }
    });
    const onChange = vi.fn();
    const rows = [zeile('s0', 'erklaervideo'), zeile('s1', 'blitzlicht'), zeile('s2', 'stationenlernen'), zeile('s3', 'gruppenpuzzle')];
    render(<Harness rows={rows} oerByStep={{ s3: [m('schon')] } as never} onChange={onChange} />);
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
    await screen.findByText(/2 von 3 Phasen haben Material bekommen, je Phase höchstens zwei/);
    expect(screen.getByText('Eine Phase ohne Vorschlag')).toBeTruthy();
    expect(screen.getByText(/s1 · blitzlicht: Die Methode braucht kein eigenes Material/)).toBeTruthy();
  });

  it('bietet unsichere Treffer nur zum Übernehmen an und hängt sie nicht von selbst an', async () => {
    vorschlaege({ ok: true, body: { phasen: [{ key: 's0', material: [], alternativen: [m('b'), m('c')], grund: 'Kein Material gefunden, das sicher zum Thema gehört.' }] } });
    const onChange = vi.fn();
    render(<Harness rows={[zeile('s0', 'erklaervideo')]} onChange={onChange} />);
    fireEvent.click(knopf());
    await screen.findByText(/teils mit möglichem Material/);
    expect(onChange).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole('button', { name: 'c übernehmen', hidden: true }));
    expect(onChange.mock.calls[0][0].s0.map((x: { id: string }) => x.id)).toEqual(['c']);
  });

  it('verwirft eine Antwort, wenn der Schritt inzwischen geschlossen oder der Plan geändert ist', async () => {
    for (const aendern of ['zu', 'plan'] as const) {
      let antworte = () => {};
      vi.stubGlobal('fetch', vi.fn(async () => {
        await new Promise<void>((r) => (antworte = r));
        return { ok: true, json: async () => ({ phasen: [{ key: 's0', material: [m('spaet')] }] }) };
      }));
      const onChange = vi.fn();
      const { unmount, rerender } = render(<Harness rows={[zeile('s0', 'erklaervideo')]} onChange={onChange} />);
      fireEvent.click(knopf());
      if (aendern === 'zu') unmount();
      else rerender(<Harness rows={[zeile('s0', 'gruppenpuzzle')]} onChange={onChange} />);
      antworte();
      await new Promise((r) => setTimeout(r, 20));
      expect(onChange, aendern).not.toHaveBeenCalled();
      cleanup();
    }
  });

  it('zeigt den Fehler des Servers und ändert nichts', async () => {
    vorschlaege({ ok: false, body: { fehler: 'WirLernenOnline ist gerade nicht erreichbar.' } });
    const onChange = vi.fn();
    render(<Harness rows={[zeile('s0', 'erklaervideo')]} onChange={onChange} />);
    fireEvent.click(knopf());
    await screen.findByText(/gerade nicht erreichbar/);
    expect(onChange).not.toHaveBeenCalled();
  });

  it('sind alle Phasen schon belegt oder fehlt das Thema, fragt es den Server nicht und sagt es', async () => {
    const bodies = vorschlaege({ ok: true, body: { phasen: [] } });
    render(<Harness rows={[zeile('s0', 'erklaervideo')]} oerByStep={{ s0: [m('x')] } as never} onChange={() => {}} />);
    fireEvent.click(knopf());
    await screen.findByText(/Alle Phasen haben schon Material/);
    cleanup();
    render(<Harness rows={[zeile('s0', 'erklaervideo')]} thema="" onChange={() => {}} />);
    fireEvent.click(knopf());
    await screen.findByText(/Trage zuerst im Schritt Vorhaben ein Thema ein/);
    expect(bodies).toHaveLength(0);
  });
});
