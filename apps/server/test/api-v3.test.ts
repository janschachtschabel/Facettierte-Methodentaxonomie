import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import type { FastifyInstance } from 'fastify';
import { buildApp } from '../src/app.js';
import { KATALOG } from '../../../packages/fmt-core/test/neuaufnahmen.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..', '..');
const DIST_DATA = path.join(ROOT, 'dist-data');
describe('REST: Katalogbündel der Such- und Prüfschicht (/api/bundle)', () => {
  let app: FastifyInstance;
  const get = (url: string, headers: Record<string, string> = {}) => app.inject({ method: 'GET', url, headers });

  beforeAll(async () => {
    app = await buildApp({
      distDataDir: DIST_DATA,
      config: {
        port: 0,
        host: '127.0.0.1',
        corsOrigin: '*',
        llmBaseUrl: '',
        llmModel: '',
        llmApiKey: '',
        llmAllowByok: false,
        llmRateLimitPerMin: 1000,
        llmTimeoutMs: 5000,
        llmCacheMax: 100,
        llmCacheTtlMs: 60000
      }
    });
    await app.ready();
  });
  afterAll(async () => {
    await app.close();
  });

  it('GET /api/bundle: Bündel ohne operativ, mit ETag und Cache-Headern wie /api/v1/catalog', async () => {
    const r = await get('/api/bundle');
    expect(r.statusCode).toBe(200);
    expect(r.headers['content-type']).toMatch(/application\/json/);
    expect(r.headers['cache-control']).toBe('public, no-cache');
    const etag = r.headers.etag as string;
    expect(etag).toMatch(/^"[0-9a-f]{64}"$/);
    const b = r.json();
    expect(b.version).toBe('3.2.9');
    // 314 gelieferte Methoden, davon 4 aufgegangen (Z1–Z3 und die Simulations-Dublette), und 35 Ergänzungen der App.
    // Seit 2026-12-11 dazu Neuaufnahmen (test/neuaufnahmen.ts im Kern).
    expect(b.methoden.length).toBe(KATALOG);
    expect(b.methoden.some((m: object) => 'operativ' in m)).toBe(false);
    expect(b.merkmale.length).toBe(55);
    expect(b.vokabulare.length).toBe(54);

    const nicht = await get('/api/bundle', { 'if-none-match': etag });
    expect(nicht.statusCode).toBe(304);
    const fest = await get(`/api/bundle?v=${etag.slice(1, -1)}`);
    expect(fest.headers['cache-control']).toBe('public, max-age=31536000, immutable');
  });

  it('GET /api/bundle/version: Version und Prüfsumme des Bündels (wie ETag), immer nachfragen; damit lädt die App ?v=<Hash>', async () => {
    const r = await get('/api/bundle/version');
    expect(r.statusCode).toBe(200);
    expect(r.headers['cache-control']).toBe('no-cache');
    const v = r.json();
    const etag = (await get('/api/bundle')).headers.etag as string;
    expect(v).toEqual({ version: '3.2.9', versionHash: etag.slice(1, -1), katalog: `/api/bundle?v=${etag.slice(1, -1)}` });
    expect(r.body.length).toBeLessThan(300);
    const fest = await get(v.katalog);
    expect(fest.statusCode).toBe(200);
    expect(fest.headers['cache-control']).toBe('public, max-age=31536000, immutable');
  });
});
