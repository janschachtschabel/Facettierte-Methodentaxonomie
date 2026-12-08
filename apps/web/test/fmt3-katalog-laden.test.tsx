/**
 * Das 3.0-Bündel (/api/bundle, gut 2 MB) lädt die App mit ?v=<Prüfsumme> aus /api/bundle/version, damit der Browser
 * es unveränderlich zwischenspeichern kann (Cache-Control immutable). Ohne Version lädt sie es wie bisher ohne v.
 */
import { describe, it, expect, afterEach } from 'vitest';
import { cleanup, render, screen, waitFor } from '@testing-library/react';
import { Fmt3Provider, useFmt3, type Fmt3Fetch } from '../src/data/Fmt3Context.js';

afterEach(cleanup);

const HASH = 'a'.repeat(64);
const BUENDEL = { version: '3.0.0', methoden: [{ kennung: 'tps' }], merkmale: [], vokabulare: [] };

function Anzeige() {
  const { fmt3, loading, error } = useFmt3();
  if (loading) return <p>lädt</p>;
  if (error) return <p role="alert">{error}</p>;
  return <p data-testid="geladen">{fmt3?.version}</p>;
}

function abruf(antworten: Record<string, { ok: boolean; status: number; body: unknown }>) {
  const urls: string[] = [];
  const fetcher: Fmt3Fetch = async (url) => {
    urls.push(url);
    const a = antworten[url];
    if (!a) return { ok: false, status: 404, json: async () => ({}) };
    return { ok: a.ok, status: a.status, json: async () => a.body };
  };
  return { urls, fetcher };
}

describe('Fmt3Provider lädt das Bündel mit Versionsparameter', () => {
  it('holt erst /api/bundle/version, dann /api/bundle?v=<Hash>', async () => {
    const { urls, fetcher } = abruf({
      '/api/bundle/version': { ok: true, status: 200, body: { version: '3.0.0', versionHash: HASH, katalog: `/api/bundle?v=${HASH}` } },
      [`/api/bundle?v=${HASH}`]: { ok: true, status: 200, body: BUENDEL }
    });
    render(
      <Fmt3Provider fetcher={fetcher}>
        <Anzeige />
      </Fmt3Provider>
    );
    await waitFor(() => expect(screen.getByTestId('geladen').textContent).toBe('3.0.0'));
    expect(urls).toEqual(['/api/bundle/version', `/api/bundle?v=${HASH}`]);
  });

  it('nimmt nur eine Prüfsumme aus Hex-Ziffern an und setzt sie kodiert ein (nie einen fremden Pfad)', async () => {
    const { urls, fetcher } = abruf({
      '/api/bundle/version': { ok: true, status: 200, body: { versionHash: '../x?y', katalog: 'https://example.org/boese' } },
      '/api/bundle': { ok: true, status: 200, body: BUENDEL }
    });
    render(
      <Fmt3Provider fetcher={fetcher}>
        <Anzeige />
      </Fmt3Provider>
    );
    await waitFor(() => expect(screen.getByTestId('geladen')).toBeTruthy());
    expect(urls).toEqual(['/api/bundle/version', '/api/bundle']);
  });

  it('ohne Version (Fehler oder Netz) lädt es das Bündel ohne v wie bisher', async () => {
    const { urls, fetcher } = abruf({
      '/api/bundle/version': { ok: false, status: 503, body: {} },
      '/api/bundle': { ok: true, status: 200, body: BUENDEL }
    });
    render(
      <Fmt3Provider fetcher={fetcher}>
        <Anzeige />
      </Fmt3Provider>
    );
    await waitFor(() => expect(screen.getByTestId('geladen').textContent).toBe('3.0.0'));
    expect(urls).toEqual(['/api/bundle/version', '/api/bundle']);

    cleanup();
    const geworfen: string[] = [];
    const wirft: Fmt3Fetch = async (url) => {
      geworfen.push(url);
      if (url === '/api/bundle/version') throw new Error('offline');
      return { ok: true, status: 200, json: async () => BUENDEL };
    };
    render(
      <Fmt3Provider fetcher={wirft}>
        <Anzeige />
      </Fmt3Provider>
    );
    await waitFor(() => expect(screen.getByTestId('geladen')).toBeTruthy());
    expect(geworfen).toEqual(['/api/bundle/version', '/api/bundle']);
  });

  it('ein Fehler beim Bündel bleibt eine Meldung mit dem HTTP-Status', async () => {
    const { fetcher } = abruf({
      '/api/bundle/version': { ok: true, status: 200, body: { versionHash: HASH } },
      [`/api/bundle?v=${HASH}`]: { ok: false, status: 500, body: {} }
    });
    render(
      <Fmt3Provider fetcher={fetcher}>
        <Anzeige />
      </Fmt3Provider>
    );
    await waitFor(() => expect(screen.getByRole('alert').textContent).toMatch(/HTTP 500/));
  });
});
