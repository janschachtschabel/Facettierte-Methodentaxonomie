import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { InMemoryTransport } from '@modelcontextprotocol/sdk/inMemory.js';
import { MCP_HINWEISE } from '@fmt/core';
import type { FastifyInstance } from 'fastify';
import { buildApp } from '../src/app.js';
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
let app: FastifyInstance;
beforeAll(async () => {
  app = await buildApp({ distDataDir: path.join(ROOT, 'dist-data'), config: { ...loadConfig({}), llmBaseUrl: '', llmApiKey: '', apiRateLimitPerMin: 100000 } });
  await app.ready();
});
afterAll(async () => {
  await client.close();
  await app.close();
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

describe('Befund 2: Typprüfung der freien Zusatzfelder', () => {
  const T = 'Mathe Klasse 7, Brüche addieren, 45 Minuten, 26 Lernende';
  const sauber = (r: { fehler: boolean; json: any }, feld: string) => {
    expect(r.fehler).toBe(true);
    expect(r.json.feld).toBe(feld);
    expect(typeof r.json.fehler).toBe('string');
    expect(r.json.fehler).toContain(feld);
  };

  it.each([
    ['fach', 5],
    ['fach', {}],
    ['fach', ['Mathe']],
    ['thema', {}],
    ['einheit', 7]
  ])('plan_scenario mit %s = %j ist ein Eingabefehler, kein interner', async (feld, wert) => {
    sauber(await rufe('plan_scenario', { text: T, [feld]: wert }), feld);
  });

  it('search_methods: maxDauer muss eine Zahl sein; "30" zählt als Zahl', async () => {
    sauber(await rufe('search_methods', { maxDauer: 'abc', limit: 1 }), 'maxDauer');
    sauber(await rufe('search_methods', { maxDauer: { a: 1 }, limit: 1 }), 'maxDauer');
    sauber(await rufe('search_methods', { maxDauer: -1, limit: 1 }), 'maxDauer');
    sauber(await rufe('search_methods', { fach: 5, limit: 1 }), 'fach');
    sauber(await rufe('search_methods', { kettenschritt: {}, zieltyp: 'konzeptaufbau', limit: 1 }), 'kettenschritt');
    const ok = await rufe('search_methods', { maxDauer: '30', limit: 50 });
    expect(ok.fehler).toBe(false);
    const zahl = await rufe('search_methods', { maxDauer: 30, limit: 50 });
    expect(zahl.json.anzahl).toBe(ok.json.anzahl);
    expect(zahl.json.anzahl).toBeLessThan(zahl.json.gesamt);
  });

  it.each(['constructor', 'toString', 'hasOwnProperty', '__defineGetter__'])('Schlüssel %s trifft nicht die Prototypkette', async (k) => {
    for (const [name, args] of [
      ['plan_scenario', { text: T, [k]: 'x' }],
      ['plan_scenario', { text: T, facetten: { [k]: 'x' } }],
      ['search_methods', { [k]: 'x', limit: 1 }],
      ['search_methods', { facetten: { [k]: 'x' }, limit: 1 }],
      ['check_plan', { plan: {}, [k]: 'x' }],
      ['differentiate_plan', { text: T, [k]: 'x' }]
    ] as const) {
      const r = await rufe(name, args as Record<string, unknown>);
      expect(r.fehler, `${name} ${k}`).toBe(true);
      expect(r.json.feld, `${name} ${k}: ${r.text.slice(0, 200)}`).toBe(k);
    }
    const lern = await rufe('search_methods', { modus: 'lernhandlung', [k]: 'x' });
    expect(lern.fehler).toBe(true);
    expect(lern.text).not.toMatch(/is not a function|Cannot read/);
    const v = await rufe('describe_vocabulary', { feld: k });
    expect(v.fehler).toBe(true);
    expect(v.json.feld).toBe('feld');
  });

  it('Listen sind begrenzt: phasen ≤ 100, anpassungen ≤ 500, ebenen ≤ 3, ohneSchrift ≤ 2', async () => {
    sauber(await rufe('differentiate_plan', { text: T, phasen: Array.from({ length: 101 }, () => ({ phaseLabel: 'x' })) }), 'phasen');
    const a = await rufe('differentiate_plan', { art: 'pruefen', anpassungen: Array.from({ length: 501 }, () => ({})) });
    expect(a.fehler).toBe(true);
    expect(a.text).toContain('anpassungen');
    sauber(await rufe('differentiate_plan', { art: 'matrix', quickProfileId: 'daz', ebenen: Array(4).fill('unterricht-sofort') }), 'ebenen');
    const g = await rufe('plan_scenario', { text: T, teilgruppen: [{ id: 'a', label: 'A', ohneSchrift: ['lesen', 'lesen', 'lesen'] }] });
    expect(g.fehler).toBe(true);
  });
});

describe('Befund 3: unbekannte Werte mit Vorschlag', () => {
  it.each([
    ['zieltyp', 'konzept', 'konzeptaufbau'],
    ['dqr', 4, 'dqr-4'],
    ['vorhanden', 'aktiviert', 'vorwissen-aktiviert'],
    ['raum', 'Klassenzimer', 'klassenraum'],
    ['zielart', 'Wissen', 'fakten']
  ])('%s = %j: Fehler mit Vorschlag %s', async (feld, wert, code) => {
    const r = await rufe('plan_scenario', { umfang: 'kandidaten', [feld]: wert });
    expect(r.fehler).toBe(true);
    expect(r.json.feld).toBe(feld);
    expect(r.json.vorschlaege.map((v: { code: string }) => v.code)).toContain(code);
  });

  it('auch ganz Fremdes bekommt bis zu drei Vorschläge', async () => {
    const r = await rufe('plan_scenario', { umfang: 'kandidaten', bildungsstufe: 'xyzxyzxyz' });
    expect(r.json.vorschlaege).toHaveLength(3);
  });

  it('REST: unbekanntes Vokabular 404 mit vorschlaege', async () => {
    const r = await app.inject({ url: '/api/vocabularies/bildungstufe' });
    expect(r.statusCode).toBe(404);
    expect(r.json().vorschlaege[0].code).toBe('bildungsstufe');
    const fremd = await app.inject({ url: '/api/vocabularies/qqqqqq' });
    expect(fremd.json().vorschlaege.length).toBeGreaterThan(0);
  });
});
