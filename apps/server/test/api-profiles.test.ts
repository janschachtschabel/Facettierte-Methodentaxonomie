import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import type { FastifyInstance } from 'fastify';
import { buildApp } from '../src/app.js';
import { fmt4 } from '@fmt/core';
import { KATALOG } from '../../../packages/fmt-core/test/neuaufnahmen.js';

/** Profilbündel nach W-Feldern für die Web-App (Methodenseite, Vergleich, Katalog). */
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..', '..');

describe('REST /api/profiles', () => {
  let app: FastifyInstance;
  const get = (url: string) => app.inject({ method: 'GET', url });
  beforeAll(async () => {
    app = await buildApp({
      distDataDir: path.join(ROOT, 'dist-data'),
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
  afterAll(async () => app.close());

  it('liefert W-Felder, Facetten und alle Profile nach W-Feldern', async () => {
    const r = await get('/api/profiles');
    expect(r.statusCode).toBe(200);
    expect(r.body.length).toBeLessThan(1_000_000);
    const b = r.json();
    expect(b.wFelder.map((w: { id: string }) => w.id)).toContain('lernbegleitung');
    expect(b.facetten.length).toBe(65);
    expect(b.methoden.length).toBe(KATALOG);
    const tps = fmt4.profilAusBuendel(b, 'tps')!;
    expect(tps.felder.some((f) => f.wFeld === 'methode')).toBe(true);
    expect(JSON.stringify(b)).not.toMatch(/"legacy"|suchkern|fmt2\.1/);
  });

  it('Version: gleicher Hash bei zwei Aufrufen; ?v=<Hash> unveränderlich cachebar', async () => {
    const v1 = (await get('/api/profiles/version')).json().versionHash;
    const v2 = (await get('/api/profiles/version')).json().versionHash;
    expect(v1).toMatch(/^[0-9a-f]{64}$/);
    expect(v1).toBe(v2);
    const r = await get(`/api/profiles?v=${v1}`);
    expect(r.headers['cache-control']).toMatch(/immutable/);
    expect(r.json().versionHash).toBe(v1);
  });

  it('einzelnes Profil weiter unter /api/profiles/:kennung', async () => {
    expect((await get('/api/profiles/tps')).statusCode).toBe(200);
  });
});
