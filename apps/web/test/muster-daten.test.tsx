import { describe, it, expect, afterEach, vi } from 'vitest';
import { act, cleanup, render, screen } from '@testing-library/react';
import { ladeMuster, useMusterDaten, vergissMuster } from '../src/data/musterDaten.js';

function Anzeige() {
  const { daten, fehler } = useMusterDaten();
  return <p data-testid="a">{daten ? `da:${daten.muster.length}` : fehler ? `fehler:${fehler}` : 'lädt'}</p>;
}

afterEach(() => {
  cleanup();
  vergissMuster();
  vi.unstubAllGlobals();
});

describe('useMusterDaten', () => {
  it('ein späterer erfolgreicher Abruf erreicht auch einen Hook, der zuvor einen Fehler sah', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => ({ ok: false, status: 503, json: async () => ({}) })));
    render(<Anzeige />);
    await act(async () => {});
    expect(screen.getByTestId('a').textContent).toBe('fehler:HTTP 503');

    vi.stubGlobal(
      'fetch',
      vi.fn(async (url: string) => ({
        ok: true,
        status: 200,
        json: async () => (url.includes('ablaufmuster') ? { regeln: [], muster: [{ id: 'm1' }] } : { ansaetze: [], arten: [] })
      }))
    );
    await act(async () => {
      await ladeMuster();
    });
    expect(screen.getByTestId('a').textContent).toBe('da:1');
  });
});
