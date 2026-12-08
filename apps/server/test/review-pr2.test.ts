import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { InMemoryTransport } from '@modelcontextprotocol/sdk/inMemory.js';
import { MCP_HINWEISE } from '@fmt/core';
import { loadCatalogStore, type CatalogStore } from '../src/catalog-store.js';
import { createFmtMcpServer } from '../src/mcp/server.js';
import { loadConfig } from '../src/config.js';

// Befunde des Reviews zu PR 2 (MCP-Zuschnitt und neutrale REST-Pfade).

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..', '..');
type Ergebnis = { isError?: boolean; content: Array<{ type: string; text: string }> };

let store: CatalogStore;
let client: Client;
let tools: Awaited<ReturnType<Client['listTools']>>['tools'];
const rufe = async (name: string, args: Record<string, unknown>) => {
  const r = (await client.callTool({ name, arguments: args })) as Ergebnis;
  let json: any;
  try {
    json = JSON.parse(r.content[0].text);
  } catch {
    json = r.content[0].text;
  }
  return { fehler: r.isError === true, json, text: r.content[0].text };
};
const schemaVon = (name: string) => tools.find((t) => t.name === name)!.inputSchema as { properties: Record<string, { description?: string }> };

beforeAll(async () => {
  store = loadCatalogStore(path.join(ROOT, 'dist-data'));
  const server = createFmtMcpServer(store, { ...loadConfig({}), llmApiKey: '' });
  const [a, b] = InMemoryTransport.createLinkedPair();
  client = new Client({ name: 'review-pr2', version: '1.0.0' });
  await Promise.all([server.connect(a), client.connect(b)]);
  tools = (await client.listTools()).tools;
});
afterAll(async () => {
  await client.close();
});

describe('Befund 1: Pflichtargumente der Modi stehen im Schema', () => {
  it.each([
    ['check_plan', ['pfad', 'bausteine']],
    ['differentiate_plan', ['anfrage', 'variante', 'anpassungen', 'quickProfileId', 'personaId', 'selectedValues']],
    ['search_methods', ['angaben']]
  ])('%s listet %j mit kurzer Beschreibung', (name, felder) => {
    const p = schemaVon(name).properties;
    for (const f of felder) {
      expect(p[f], `${name}.${f}`).toBeDefined();
      expect(p[f].description?.length ?? 0, `${name}.${f}`).toBeGreaterThan(0);
    }
  });

  it.each([
    ['check_plan', ['pfad', 'bausteine']],
    ['differentiate_plan', ['quickProfileId', 'anpassungen']],
    ['search_methods', ['angaben']]
  ])('die Beschreibung von %s nennt, welcher Modus welche Argumente braucht', (name, woerter) => {
    const d = tools.find((t) => t.name === name)!.description!;
    for (const w of woerter) expect(d).toContain(w);
  });

  it('die Server-Hinweise verweisen auf describe_vocabulary für weitere Argumente', () => {
    expect(MCP_HINWEISE).toContain('describe_vocabulary feld:<Werkzeug>');
  });

  it('die Werkzeugliste bleibt unter 35.000 Zeichen', () => {
    expect(JSON.stringify(tools).length).toBeLessThan(35000);
  });

  it('die Modi laufen mit den Argumenten aus dem Schema', async () => {
    const m = await rufe('differentiate_plan', { art: 'matrix', quickProfileId: 'daz' });
    expect(m.fehler, m.text.slice(0, 300)).toBe(false);
    const s = await rufe('search_methods', { modus: 'lernhandlung', angaben: { handlung: 'act.explain', anzahl: 20 } });
    expect(s.fehler, s.text.slice(0, 300)).toBe(false);
    const p = await rufe('differentiate_plan', { art: 'pruefen', anfrage: {}, variante: {}, anpassungen: [] });
    expect(p.text).not.toMatch(/Unbekanntes Feld/);
  });
});
