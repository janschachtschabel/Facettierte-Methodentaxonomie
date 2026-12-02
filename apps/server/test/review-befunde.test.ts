import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import type { FastifyInstance } from 'fastify';
import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { InMemoryTransport } from '@modelcontextprotocol/sdk/inMemory.js';
import { buildApp } from '../src/app.js';
import type { CatalogStore } from '../src/catalog-store.js';
import { loadConfig } from '../src/config.js';
import { createFmtMcpServer } from '../src/mcp/server.js';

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

type Ergebnis = { isError?: boolean; content: Array<{ type: string; text: string }> };

describe('MCP fmt3_* wie REST /api/v3 (K1, K2)', () => {
  let app: FastifyInstance & { fmtStore: CatalogStore };
  let client: Client;
  const rufe = async (name: string, args: Record<string, unknown>) => {
    const r = (await client.callTool({ name, arguments: args })) as Ergebnis;
    let json: unknown;
    try {
      json = JSON.parse(r.content[0].text);
    } catch {
      json = undefined;
    }
    return { fehler: r.isError === true, json: json as Record<string, unknown>, text: r.content[0].text };
  };
  const rest = (payload: unknown, query = '') => app.inject({ method: 'POST', url: `/api/v3/suche${query}`, payload: payload as object });

  beforeAll(async () => {
    app = (await baue(100000)) as FastifyInstance & { fmtStore: CatalogStore };
    await app.ready();
    const server = createFmtMcpServer(app.fmtStore);
    const [a, b] = InMemoryTransport.createLinkedPair();
    client = new Client({ name: 'review', version: '1.0.0' });
    await Promise.all([server.connect(a), client.connect(b)]);
  });
  afterAll(async () => {
    await client.close();
    await app.close();
  });

  const EIN = { id: 'K1', absicht: 'suche', angaben: { handlung: 'act.explain' } };

  it('K1: umfang voll mit limit kürzt liste wie REST ?limit= und nennt liste_gesamt', async () => {
    const { fehler, json } = await rufe('fmt3_search', { ...EIN, umfang: 'voll', limit: 5 });
    expect(fehler).toBe(false);
    const r = (await rest(EIN, '?limit=5')).json();
    expect(json).toEqual(r);
    expect((json.liste as unknown[]).length).toBe(5);
    expect(json.liste_gesamt).toBeGreaterThan(5);
  });

  it('K1: umfang voll ohne limit bleibt die ungekürzte Rohantwort wie REST ohne limit', async () => {
    const { json } = await rufe('fmt3_search', { ...EIN, umfang: 'voll' });
    expect(json).toEqual((await rest(EIN)).json());
    expect(json).not.toHaveProperty('liste_gesamt');
  });

  it('K2: ungültige absicht ergibt dasselbe Fehlerobjekt wie REST (isError, kein zod-Text)', async () => {
    const ein = { ...EIN, absicht: 'planung' };
    const r = await rest(ein);
    expect(r.statusCode).toBe(422);
    const { fehler, json } = await rufe('fmt3_search', ein);
    expect(fehler).toBe(true);
    expect(json).toEqual(r.json());
    expect(json.fehler).toBe('EingabeFehler');
  });

  it('K2: unbekanntes Argument ergibt dasselbe Fehlerobjekt wie REST, statt still verworfen zu werden', async () => {
    const ein = { ...EIN, gruppe: 'x' };
    const r = await rest(ein);
    expect(r.statusCode).toBe(422);
    const { fehler, json } = await rufe('fmt3_search', ein);
    expect(fehler).toBe(true);
    expect(json).toEqual(r.json());
  });

  it('K2: absicht ohne Zeichenkette (Zahl) ebenso', async () => {
    const ein = { ...EIN, absicht: 5 };
    const r = await rest(ein);
    const { fehler, json } = await rufe('fmt3_search', ein);
    expect(fehler).toBe(true);
    expect(json).toEqual(r.json());
  });

  it('K3: angaben in Paarform: REST 422, MCP dasselbe Fehlerobjekt (nur die Objektform nach Schema)', async () => {
    const ein = { id: 'K3', angaben: [['handlung', 'act.explain']] };
    const r = await rest(ein);
    expect(r.statusCode).toBe(422);
    expect(r.json()).toEqual({ fehler: 'EingabeFehler', meldung: 'K3: angaben muss ein Objekt sein' });
    const { fehler, json } = await rufe('fmt3_search', ein);
    expect(fehler).toBe(true);
    expect(json).toEqual(r.json());
  });

  it('K2: die Werkzeugbeschreibung nennt die zulässigen Absichten weiterhin', async () => {
    const { tools } = await client.listTools();
    const t = tools.find((x) => x.name === 'fmt3_search')!;
    const props = t.inputSchema.properties as Record<string, { description?: string; enum?: string[] }>;
    expect(JSON.stringify(props.absicht)).toMatch(/zielpassung/);
    expect(JSON.stringify(props.absicht)).toMatch(/suche/);
  });
});

describe('REST /api/v3: Beispiele, limit, Methoden, ETag (K4, K5, K8)', () => {
  let app: FastifyInstance;
  beforeAll(async () => {
    app = await baue(100000);
    await app.ready();
  });
  afterAll(async () => {
    await app.close();
  });
  const get = (url: string, headers: Record<string, string> = {}) => app.inject({ method: 'GET', url, headers });

  it('K4: /beispiele ist in OpenAPI als Referenzantwort des Pakets (Pilotkatalog, 23 Varianten) beschrieben', async () => {
    const o = (await get('/api/v3/openapi')).json();
    const b = o.paths['/api/v3/beispiele'].get;
    const text = `${b.summary} ${b.description ?? ''}`;
    expect(text).toMatch(/Referenzantwort des Pakets/);
    expect(text).toMatch(/Pilotkatalog mit 23 Varianten/);
    expect(text).toMatch(/Antwort dieses Servers auf dieselbe Eingabe kann abweichen/);
  });

  it('K4: jedes Beispiel trägt ein kurzes Hinweisfeld; die Liste bleibt eine Liste mit id, name, eingabe, antwort', async () => {
    const b = (await get('/api/v3/beispiele')).json() as Array<Record<string, unknown>>;
    expect(Array.isArray(b)).toBe(true);
    for (const x of b) {
      expect(Object.keys(x)).toEqual(expect.arrayContaining(['id', 'name', 'eingabe', 'antwort', 'hinweis']));
      expect(x.hinweis).toMatch(/Referenzantwort des Pakets.*kann abweichen/);
    }
  });

  it('K8: GET /methoden/<aufgegangene Kennung> liefert die Zielmethode mit angefragt und hinweis_kennung wie fmt3_method', async () => {
    const r = await get('/api/v3/methoden/kopfstandmethode');
    expect(r.statusCode).toBe(200);
    const m = r.json();
    expect(m.kennung).not.toBe('kopfstandmethode');
    expect(m.angefragt).toBe('kopfstandmethode');
    expect(m.hinweis_kennung).toBe(`„kopfstandmethode“ ist in „${m.kennung}“ aufgegangen oder umbenannt.`);
    const direkt = (await get(`/api/v3/methoden/${m.kennung}`)).json();
    expect(direkt).not.toHaveProperty('hinweis_kennung');
    expect(direkt).not.toHaveProperty('angefragt');
    const { angefragt: _a, hinweis_kennung: _h, ...rest } = m;
    expect(rest).toEqual(direkt);
    const o = (await get('/api/v3/openapi')).json();
    expect(JSON.stringify(o.paths['/api/v3/methoden/{kennung}'])).toMatch(/hinweis_kennung/);
  });

  it('K5: schwaches ETag in If-None-Match (W/"…", auch in einer Liste oder *) ergibt 304 auf /katalog', async () => {
    const etag = (await get('/api/v3/katalog')).headers.etag as string;
    expect((await get('/api/v3/katalog', { 'if-none-match': `W/${etag}` })).statusCode).toBe(304);
    expect((await get('/api/v3/katalog', { 'if-none-match': `"anders", W/${etag}` })).statusCode).toBe(304);
    expect((await get('/api/v3/katalog', { 'if-none-match': '*' })).statusCode).toBe(304);
    expect((await get('/api/v3/katalog', { 'if-none-match': 'W/"anders"' })).statusCode).toBe(200);
    expect((await get('/api/v3/katalog', { 'if-none-match': etag.slice(1, -1) })).statusCode).toBe(200);
  });

  it('K4: limit nur als kanonische ganze Zahl (01, +1, 1.0 sind 422; 1 und 400 gehen)', async () => {
    const ein = { id: 'L1', absicht: 'suche', angaben: { handlung: 'act.explain' } };
    for (const l of ['01', '+1', '1.0', '0400', '00']) {
      const r = await app.inject({ method: 'POST', url: `/api/v3/suche?limit=${encodeURIComponent(l)}`, payload: ein });
      expect(r.statusCode, l).toBe(422);
      expect(r.json().kategorie).toBe('limit');
    }
    for (const l of ['1', '400']) {
      const r = await app.inject({ method: 'POST', url: `/api/v3/suche?limit=${l}`, payload: ein });
      expect(r.statusCode, l).toBe(200);
    }
  });
});
