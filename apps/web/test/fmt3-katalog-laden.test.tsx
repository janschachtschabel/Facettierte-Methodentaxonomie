/**
 * Das 3.0-Bündel (/api/v3/katalog, gut 2 MB) lädt die App mit ?v=<Prüfsumme> aus /api/v3/version, damit der Browser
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
  it('holt erst /api/v3/version, dann /api/v3/katalog?v=<Hash>', async () => {
    const { urls, fetcher } = abruf({
      '/api/v3/version': { ok: true, status: 200, body: { version: '3.0.0', versionHash: HASH, katalog: `/api/v3/katalog?v=${HASH}` } },
      [`/api/v3/katalog?v=${HASH}`]: { ok: true, status: 200, body: BUENDEL }
    });
    render(
      <Fmt3Provider fetcher={fetcher}>
        <Anzeige />
      </Fmt3Provider>
    );
    await waitFor(() => expect(screen.getByTestId('geladen').textContent).toBe('3.0.0'));
    expect(urls).toEqual(['/api/v3/version', `/api/v3/katalog?v=${HASH}`]);
  });

  it('nimmt nur eine Prüfsumme aus Hex-Ziffern an und setzt sie kodiert ein (nie einen fremden Pfad)', async () => {
    const { urls, fetcher } = abruf({
      '/api/v3/version': { ok: true, status: 200, body: { versionHash: '../x?y', katalog: 'https://example.org/boese' } },
      '/api/v3/katalog': { ok: true, status: 200, body: BUENDEL }
    });
    render(
      <Fmt3Provider fetcher={fetcher}>
        <Anzeige />
      </Fmt3Provider>
    );
    await waitFor(() => expect(screen.getByTestId('geladen')).toBeTruthy());
    expect(urls).toEqual(['/api/v3/version', '/api/v3/katalog']);
  });

  it('ohne Version (Fehler oder Netz) lädt es das Bündel ohne v wie bisher', async () => {
    const { urls, fetcher } = abruf({
      '/api/v3/version': { ok: false, status: 503, body: {} },
      '/api/v3/katalog': { ok: true, status: 200, body: BUENDEL }
    });
    render(
      <Fmt3Provider fetcher={fetcher}>
        <Anzeige />
      </Fmt3Provider>
    );
    await waitFor(() => expect(screen.getByTestId('geladen').textContent).toBe('3.0.0'));
    expect(urls).toEqual(['/api/v3/version', '/api/v3/katalog']);

    cleanup();
    const geworfen: string[] = [];
    const wirft: Fmt3Fetch = async (url) => {
      geworfen.push(url);
      if (url === '/api/v3/version') throw new Error('offline');
      return { ok: true, status: 200, json: async () => BUENDEL };
    };
    render(
      <Fmt3Provider fetcher={wirft}>
        <Anzeige />
      </Fmt3Provider>
    );
    await waitFor(() => expect(screen.getByTestId('geladen')).toBeTruthy());
    expect(geworfen).toEqual(['/api/v3/version', '/api/v3/katalog']);
  });

  it('ein Fehler beim Bündel bleibt eine Meldung mit dem HTTP-Status', async () => {
    const { fetcher } = abruf({
      '/api/v3/version': { ok: true, status: 200, body: { versionHash: HASH } },
      [`/api/v3/katalog?v=${HASH}`]: { ok: false, status: 500, body: {} }
    });
    render(
      <Fmt3Provider fetcher={fetcher}>
        <Anzeige />
      </Fmt3Provider>
    );
    await waitFor(() => expect(screen.getByRole('alert').textContent).toMatch(/HTTP 500/));
  });
});
