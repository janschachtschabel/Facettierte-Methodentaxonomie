import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import type { FastifyInstance } from 'fastify';
import { buildApp } from '../src/app.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..', '..');
const DIST_DATA = path.join(ROOT, 'dist-data');

describe('REST: gruppeMax null heißt keine Obergrenze (ki-tutor)', () => {
  let app: FastifyInstance;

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

  it('GET /api/v1/methods/ki-tutor: gruppeMax null und die Gruppengröße im Klartext', async () => {
    const r = await app.inject({ method: 'GET', url: '/api/v1/methods/ki-tutor' });
    expect(r.statusCode).toBe(200);
    const b = r.json();
    expect(b.gruppeMin).toBe(1);
    expect(b.gruppeMax).toBeNull();
    expect(b.gruppengroesse).toBe('ab 1 Person, ohne Obergrenze');
  });

  it('GET /api/v1/methods?gruppe=500 findet ki-tutor, der Treffer nennt die Gruppengröße im Klartext', async () => {
    const r = await app.inject({ method: 'GET', url: '/api/v1/methods?gruppe=500&limit=400' });
    expect(r.statusCode).toBe(200);
    const t = r.json().treffer.find((x: { kennung: string }) => x.kennung === 'ki-tutor');
    expect(t).toBeTruthy();
    expect(t.gruppeMax).toBeNull();
    expect(t.gruppengroesse).toBe('ab 1 Person, ohne Obergrenze');
    expect(r.json().treffer.some((x: { kennung: string }) => x.kennung === 'productive-failure')).toBe(false);
  });
});
