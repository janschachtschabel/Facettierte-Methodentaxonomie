import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import Fastify, { type FastifyInstance } from 'fastify';
import { loadCatalogStore } from '../src/catalog-store.js';
import { registriereElementmerkmale } from '../src/elementmerkmale.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..', '..');

describe('GET /api/systematik/merkmale', () => {
  let app: FastifyInstance;
  beforeAll(async () => {
    app = Fastify();
    registriereElementmerkmale(app, loadCatalogStore(path.join(ROOT, 'dist-data')));
  });
  afterAll(async () => {
    await app.close();
  });

  it('nennt alle Merkmale mit Belegung, Wirkung und gemessenem Einfluss', async () => {
    const r = await app.inject('/api/systematik/merkmale');
    expect(r.statusCode).toBe(200);
    const d = r.json();
    expect(d.merkmale.length).toBeGreaterThan(120);
    expect(d.elemente.methode).toBeGreaterThan(400);
    expect(d.einfluss.faelle.kette).toBeGreaterThan(0);
    const sozial = d.merkmale.find((m: { id: string }) => m.id === 'sozialform');
    expect(sozial).toMatchObject({ stunde: true, wirkt: { methode: ['tabelle', 'element'] } });
    expect(sozial.einfluss.einzel).toBeGreaterThan(0);
    expect(d.merkmale.find((m: { id: string }) => m.id === 'fach')).toMatchObject({ name: 'Fach', gruppe: 'Rahmen der Anfrage' });
  });
});
