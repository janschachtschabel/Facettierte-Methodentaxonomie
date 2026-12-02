import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import type { FastifyInstance } from 'fastify';
import { buildApp } from '../src/app.js';
import { loadConfig } from '../src/config.js';

// Befunde aus dem Review von /api/v3 und den fmt3_*-Werkzeugen (W5, K1–K8): je Befund ein Block.

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..', '..');
const DIST_DATA = path.join(ROOT, 'dist-data');

const baue = (apiRateLimitPerMin: number) =>
  buildApp({
    distDataDir: DIST_DATA,
    config: { ...loadConfig({}), host: '127.0.0.1', llmBaseUrl: '', llmApiKey: '', llmRateLimitPerMin: 1000, apiRateLimitPerMin }
  });

describe('W5: Ratenlimit auf POST /api/v3/* antwortet 429 (nicht 422)', () => {
  let app: FastifyInstance;
  beforeAll(async () => {
    app = await baue(3);
    await app.ready();
  });
  afterAll(async () => {
    await app.close();
  });

  const faelle: Array<[string, unknown]> = [
    ['/api/v3/suche', { id: 'R1', angaben: { handlung: 'act.explain' } }],
    [
      '/api/v3/differenzierung/pruefen',
      { anfrage: { anzahl: 20, handlungen: ['act.explain'] }, variante: { variant_id: 'x', handlungen: ['act.explain'] }, anpassungen: [] }
    ]
  ];
  for (const [url, payload] of faelle) {
    it(`${url}: der vierte POST in der Minute ergibt 429 mit Fehlerobjekt und retry-after`, async () => {
      for (let i = 0; i < 3; i++) {
        const r = await app.inject({ method: 'POST', url, payload });
        expect(r.statusCode).not.toBe(429);
      }
      const r = await app.inject({ method: 'POST', url, payload });
      expect(r.statusCode).toBe(429);
      expect(r.headers['retry-after']).toBeDefined();
      const b = r.json();
      expect(typeof b.fehler).toBe('string');
      expect(b.meldung).toMatch(/Zu viele Anfragen/);
      expect(b.meldung).not.toMatch(/JSON/);
    });
  }

  it('OpenAPI beschreibt 429 und 415 für die POST-Endpunkte mit Körper', async () => {
    const o = (await app.inject({ method: 'GET', url: '/api/v3/openapi' })).json();
    for (const p of ['/api/v3/suche', '/api/v3/differenzierung/pruefen']) {
      expect(Object.keys(o.paths[p].post.responses)).toEqual(expect.arrayContaining(['413', '415', '422', '429']));
    }
  });
});
