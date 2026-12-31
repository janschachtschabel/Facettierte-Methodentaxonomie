import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { InMemoryTransport } from '@modelcontextprotocol/sdk/inMemory.js';
import { passtSozialform } from '@fmt/core';
import { buildApp } from '../src/app.js';
import { loadCatalogStore } from '../src/catalog-store.js';
import { createFmtMcpServer } from '../src/mcp/server.js';
import { loadConfig } from '../src/config.js';

// Freiwillige Sozialform je Schritt (31.12.2026): gleich in REST und MCP.
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..', '..');
const TEXT = 'Politik, Klasse 9, 90 Minuten: Die Lernenden beurteilen, ob ein Tempolimit sinnvoll ist.';

describe('Sozialform je Schritt über REST und MCP', () => {
  const store = loadCatalogStore(path.join(ROOT, 'dist-data'));
  const byId = new Map(store.bundle.bausteine.map((b) => [b.kennung, b]));
  let app: Awaited<ReturnType<typeof buildApp>>;
  let client: Client;
  beforeAll(async () => {
    app = await buildApp({ distDataDir: path.join(ROOT, 'dist-data'), textmodell: null });
    const server = createFmtMcpServer(store, { ...loadConfig({}), llmApiKey: '' });
    const [a, b] = InMemoryTransport.createLinkedPair();
    client = new Client({ name: 'sozialform-test', version: '1.0.0' });
    await Promise.all([server.connect(a), client.connect(b)]);
  });
  afterAll(async () => {
    await client.close();
    await app.close();
  });
  const post = (payload: object) => app.inject({ method: 'POST', url: '/api/match', payload: { modus: 'ablauf', ...payload } });

  it('REST nimmt die Wahl an und weist einen unbekannten Wert ab', async () => {
    const vorher = (await post({ text: TEXT })).json();
    const i = vorher.schritte.findIndex((s: { baustein: string }) => !passtSozialform(byId.get(s.baustein)!, 'einzeln'));
    const id = vorher.schritte[i].schritt;
    const r = await post({ text: TEXT, sozialformSchritt: { [id]: 'einzeln' } });
    expect(r.statusCode).toBe(200);
    expect(passtSozialform(byId.get(r.json().schritte[i].baustein)!, 'einzeln')).toBe(true);
    const falsch = await post({ text: TEXT, sozialformSchritt: { [id]: 'tanzen' } });
    expect(falsch.statusCode).toBe(400);
    expect(falsch.json().error ?? falsch.json().fehler ?? JSON.stringify(falsch.json())).toMatch(/sozialformSchritt/);
  });

  it('MCP plan_scenario nimmt das Feld ebenso', async () => {
    const r = (await client.callTool({ name: 'plan_scenario', arguments: { text: TEXT, sozialformSchritt: { gibtsnicht: 'partner' } } })) as {
      isError?: boolean;
      content: Array<{ text: string }>;
    };
    expect(r.isError, r.content[0].text).not.toBe(true);
    const f = (await client.callTool({ name: 'plan_scenario', arguments: { text: TEXT, sozialformSchritt: { x: 'tanzen' } } })) as { isError?: boolean };
    expect(f.isError).toBe(true);
  });
});
