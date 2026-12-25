/**
 * Ablaufmuster und didaktische Ansätze über REST (GET /api/ablaufmuster, /api/ablaufmuster/:id, /api/ansaetze) und MCP
 * (fmt://sequence-patterns, fmt://approaches).
 */
import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { InMemoryTransport } from '@modelcontextprotocol/sdk/inMemory.js';
import type { FastifyInstance } from 'fastify';
import { buildApp } from '../src/app.js';
import { loadCatalogStore } from '../src/catalog-store.js';
import { createFmtMcpServer } from '../src/mcp/server.js';
import { loadConfig } from '../src/config.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..', '..');
const DIST_DATA = path.join(ROOT, 'dist-data');

let app: FastifyInstance;
let client: Client;
beforeAll(async () => {
  app = await buildApp({
    distDataDir: DIST_DATA,
    textmodell: null,
    config: { ...loadConfig({}), host: '127.0.0.1', llmBaseUrl: '', llmApiKey: '', llmRateLimitPerMin: 1000, apiRateLimitPerMin: 100000 }
  });
  await app.ready();
  const server = createFmtMcpServer(loadCatalogStore(DIST_DATA), { ...loadConfig({}), llmApiKey: '' });
  const [a, b] = InMemoryTransport.createLinkedPair();
  client = new Client({ name: 'ablaufmuster', version: '1.0.0' });
  await Promise.all([server.connect(a), client.connect(b)]);
});
afterAll(async () => {
  await app.close();
});

describe('Ablaufmuster und Ansätze über REST und MCP', () => {
  it('GET /api/ablaufmuster: 41 Muster mit Schritten, Regeln, Klartext aus den Vokabularen und Methodennamen', async () => {
    const r = await app.inject({ method: 'GET', url: '/api/ablaufmuster' });
    expect(r.statusCode).toBe(200);
    const j = r.json();
    expect(j.muster).toHaveLength(41);
    expect(j.muster.filter((m: { imBaukasten: boolean }) => m.imBaukasten)).toHaveLength(37);
    expect(j.regeln.length).toBe(3);
    const fuenfE = j.muster.find((m: { id: string }) => m.id === 'sequence.inquiry_5e');
    expect(fuenfE.schritte[0].funktionen[0].label).not.toBe(fuenfE.schritte[0].funktionen[0].id);
    const x = j.muster.find((m: { id: string }) => m.id === 'sequence.scientific_inquiry');
    expect(x.schritte.flatMap((s: { beispielmethoden: unknown[] }) => s.beispielmethoden)[0]).toEqual({ kennung: 'freihandexperiment', name: expect.any(String) });
  });

  it('GET /api/ablaufmuster/:id: ein Muster; unbekannt → 404 mit Fehlertext', async () => {
    const r = await app.inject({ method: 'GET', url: '/api/ablaufmuster/sequence.inquiry_5e' });
    expect(r.statusCode).toBe(200);
    expect(r.json().label).toBe('Forschend-entdeckend (5E)');
    const n = await app.inject({ method: 'GET', url: '/api/ablaufmuster/gibt-es-nicht' });
    expect(n.statusCode).toBe(404);
    expect(n.json()).toEqual({ fehler: 'Unbekanntes Ablaufmuster „gibt-es-nicht“.' });
  });

  it('GET /api/ansaetze: 78 Ansätze mit Art, Mustern und Methoden; Arten in fester Reihenfolge', async () => {
    const j = (await app.inject({ method: 'GET', url: '/api/ansaetze' })).json();
    expect(j.ansaetze).toHaveLength(78);
    expect(j.arten.map((a: { label: string }) => a.label)).toEqual(['Ansatzfamilie', 'Querschnittsprinzip', 'Bildungsaufgabe', 'Rahmen']);
    expect(j.ansaetze.find((a: { id: string }) => a.id === 'approach.spielbasiert').muster[0]).toEqual({ id: 'sequence.play_based', label: 'Spielbasiert lernen', imBaukasten: true });
  });

  it('OpenAPI beschreibt die drei Pfade', async () => {
    const o = (await app.inject({ method: 'GET', url: '/api/openapi' })).json();
    expect(Object.keys(o.paths)).toEqual(expect.arrayContaining(['/api/ablaufmuster', '/api/ablaufmuster/{id}', '/api/ansaetze']));
  });

  it('MCP: Ressourcen fmt://sequence-patterns und fmt://approaches', async () => {
    const { resources } = await client.listResources();
    expect(resources.map((r) => r.uri)).toEqual(expect.arrayContaining(['fmt://sequence-patterns', 'fmt://approaches']));
    const m = JSON.parse(((await client.readResource({ uri: 'fmt://sequence-patterns' })).contents[0] as { text: string }).text);
    expect(m.muster).toHaveLength(41);
    const a = JSON.parse(((await client.readResource({ uri: 'fmt://approaches' })).contents[0] as { text: string }).text);
    expect(a.ansaetze).toHaveLength(78);
  });
});
