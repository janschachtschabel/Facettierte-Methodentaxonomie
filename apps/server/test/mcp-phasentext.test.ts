/** MCP elaborate_plan mit phasentextModell: die Phasentexte schreibt das kleine Modell des Servers, ohne Sprachmodell. */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { InMemoryTransport } from '@modelcontextprotocol/sdk/inMemory.js';
import { beforeAll, describe, expect, it } from 'vitest';
import { loadCatalogStore, type CatalogStore } from '../src/catalog-store.js';
import { loadConfig } from '../src/config.js';
import { Warteschlange } from '../src/embeddings/phasentextmodell.js';
import { createFmtMcpServer } from '../src/mcp/server.js';

const DIST = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..', '..', 'dist-data');

describe('MCP elaborate_plan mit dem Phasentext-Modell', () => {
  let store: CatalogStore;
  let client: Client;
  let plan: unknown;
  const rufe = async (args: Record<string, unknown>) => {
    const r = (await client.callTool({ name: 'elaborate_plan', arguments: args })) as { isError?: boolean; content: Array<{ text: string }> };
    return { fehler: r.isError === true, json: JSON.parse(r.content[0].text) };
  };
  beforeAll(async () => {
    store = loadCatalogStore(DIST);
    store.textmodell = null;
    const server = createFmtMcpServer(store, { ...loadConfig({}), llmApiKey: '' });
    const [a, b] = InMemoryTransport.createLinkedPair();
    client = new Client({ name: 'phasentext-test', version: '1.0.0' });
    await Promise.all([server.connect(a), client.connect(b)]);
    plan = JSON.parse(fs.readFileSync(path.join(DIST, 'beispiele', 'dichte-reihe.jsonld'), 'utf8'));
  });

  it('ohne geladenes Modell: Sofort-Fassung mit Hinweis', async () => {
    store.phasentextModell = null;
    const { fehler, json } = await rufe({ plan, thema: 'Weimarer Republik', phasentextModell: true });
    expect(fehler).toBe(false);
    expect(json.quelle).toBe('deterministisch');
    expect(json.hinweis).toMatch(/Phasentext-Modell/);
  });

  it('mit Modell: Ablauf je Phase vom Modell, llmBriefing bleibt dabei', async () => {
    const w = new Warteschlange(1000);
    store.phasentextModell = { modelId: 'probe', warteschlange: w, schreibe: (e) => w.einreihen(async () => `Modelltext ${/Phase (\d+) von/.exec(e)?.[1]}`) };
    const { fehler, json } = await rufe({ plan, thema: 'Weimarer Republik', phasentextModell: true });
    expect(fehler).toBe(false);
    expect(json.quelle).toBe('modell');
    expect(json.ausarbeitung).toContain('Modelltext 1');
    expect(json.llmBriefing).toBeDefined();
  });
});
