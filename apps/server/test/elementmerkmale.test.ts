import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { InMemoryTransport } from '@modelcontextprotocol/sdk/inMemory.js';
import type { FastifyInstance } from 'fastify';
import Fastify from 'fastify';
import type { Elementmerkmale } from '@fmt/core';
import { loadCatalogStore, type CatalogStore } from '../src/catalog-store.js';
import { loadConfig } from '../src/config.js';
import { registriereElementmerkmale } from '../src/elementmerkmale.js';
import { createFmtMcpServer } from '../src/mcp/server.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..', '..');

const DATEN: Elementmerkmale = {
  hinweis: 'Von Sprachmodellen bestimmt, nicht von Menschen geprüft.',
  merkmale: [{ id: 'beteiligung', name: 'Beteiligung', frage: 'Wie kommen alle zu Wort?', gruppe: 'Zusammenarbeit', werte: { reihum: 'nacheinander', alle: 'alle zugleich' } }],
  elemente: { 'methode:blitzlicht': { beteiligung: ['reihum', '-alle'] }, 'ansatz:spielbasiert': { beteiligung: ['+alle'] } }
};

describe('Merkmale der Elemente', () => {
  let store: CatalogStore;
  let app: FastifyInstance;
  let client: Client;
  const rufe = async (name: string, args: Record<string, unknown>) => {
    const r = (await client.callTool({ name, arguments: args })) as { isError?: boolean; content: Array<{ text: string }> };
    return { fehler: r.isError === true, json: JSON.parse(r.content[0].text) };
  };
  beforeAll(async () => {
    store = loadCatalogStore(path.join(ROOT, 'dist-data'));
    store.elementmerkmale = DATEN;
    app = Fastify();
    registriereElementmerkmale(app, store);
    const server = createFmtMcpServer(store, { ...loadConfig({}), llmApiKey: '' });
    const [a, b] = InMemoryTransport.createLinkedPair();
    client = new Client({ name: 'elementmerkmale-test', version: '1.0.0' });
    await Promise.all([server.connect(a), client.connect(b)]);
  });
  afterAll(async () => {
    await client.close();
    await app.close();
  });

  it('REST: Merkmale mit Werten und Angaben je Element, auch ohne Vorsilbe', async () => {
    expect((await app.inject('/api/elementmerkmale')).json()).toEqual({ hinweis: DATEN.hinweis, merkmale: DATEN.merkmale, elemente: Object.keys(DATEN.elemente) });
    const r = (await app.inject('/api/elementmerkmale/blitzlicht')).json();
    expect(r).toMatchObject({ element: 'methode:blitzlicht', hinweis: DATEN.hinweis });
    expect(r.merkmale[0]).toMatchObject({ id: 'beteiligung', kern: [{ code: 'reihum', label: 'nacheinander' }], nicht: [{ code: 'alle', label: 'alle zugleich' }] });
    expect((await app.inject('/api/elementmerkmale/ansatz%3Aspielbasiert')).json().element).toBe('ansatz:spielbasiert');
  });

  it('REST: unbekanntes Element und fehlende Datei geben 404 mit Grund', async () => {
    const r = await app.inject('/api/elementmerkmale/gibt-es-nicht');
    expect([r.statusCode, r.json().fehler]).toEqual([404, 'Zu „gibt-es-nicht“ gibt es keine Merkmale.']);
    store.elementmerkmale = undefined;
    try {
      expect((await app.inject('/api/elementmerkmale/blitzlicht')).statusCode).toBe(404);
      expect((await app.inject('/api/elementmerkmale')).statusCode).toBe(404);
    } finally {
      store.elementmerkmale = DATEN;
    }
  });

  it('MCP: get_methods mit umfang merkmale, auch für Ansätze; describe_vocabulary nennt Fragen und Werte', async () => {
    const r = (await rufe('get_methods', { kennungen: ['blitzlicht', 'ansatz:spielbasiert'], umfang: 'merkmale' })).json;
    expect(r).toEqual({
      hinweis: DATEN.hinweis,
      elemente: [
        { element: 'methode:blitzlicht', merkmale: [{ id: 'beteiligung', name: 'Beteiligung', kern: ['nacheinander'], nicht: ['alle zugleich'] }] },
        { element: 'ansatz:spielbasiert', merkmale: [{ id: 'beteiligung', name: 'Beteiligung', moeglich: ['alle zugleich'] }] }
      ]
    });
    const f = await rufe('get_methods', { kennungen: ['gibt-es-nicht'], umfang: 'merkmale' });
    expect([f.fehler, f.json.eingabe]).toEqual([true, 'gibt-es-nicht']);
    const v = (await rufe('describe_vocabulary', { feld: 'elementmerkmale' })).json;
    expect(v.merkmale).toEqual([{ id: 'beteiligung', name: 'Beteiligung', frage: 'Wie kommen alle zu Wort?' }]);
    expect((await rufe('describe_vocabulary', { feld: 'elementmerkmale', suche: 'zu wort' })).json.merkmale[0].werte).toEqual({ reihum: 'nacheinander', alle: 'alle zugleich' });
  });
});
