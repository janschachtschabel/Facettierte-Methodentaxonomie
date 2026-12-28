import { describe, it, expect, afterEach, vi } from 'vitest';
import { cleanup, render, screen, waitFor } from '@testing-library/react';
import { kiSchaetzungMs, merkeKiDauer, usePhasentextModell, vergissPhasentextModell } from '../src/lib/phasentextModell.js';

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  vergissPhasentextModell();
  localStorage.clear();
});

function Probe() {
  const m = usePhasentextModell();
  return <div data-testid="m">{m.bereit ? `bereit ${m.schaetzungMs(3)}` : 'aus'}</div>;
}

describe('usePhasentextModell', () => {
  it('liest aus /api/meta, ob das Modell bereit ist, und schätzt die Zeit je Phase', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => ({ ok: true, json: async () => ({ phasentextModell: { bereit: true, modell: 'x', msJePhase: 1700 } }) })));
    render(<Probe />);
    await waitFor(() => expect(screen.getByTestId('m').textContent).toBe('bereit 5100'));
  });

  it('ohne Antwort oder ohne Modell: aus', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => { throw new Error('offline'); }));
    render(<Probe />);
    await new Promise((r) => setTimeout(r, 10));
    expect(screen.getByTestId('m').textContent).toBe('aus');
  });
});

describe('Dauer der KI', () => {
  it('beginnt bei 25 s und folgt den gemessenen Läufen', () => {
    expect(kiSchaetzungMs()).toBe(25000);
    merkeKiDauer(10000);
    expect(kiSchaetzungMs()).toBeLessThan(25000);
    expect(kiSchaetzungMs()).toBeGreaterThan(10000);
  });
});
