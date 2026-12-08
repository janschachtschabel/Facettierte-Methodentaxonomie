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
import { suchkern } from '@fmt/core';
import { openapiBeschreibung } from '../src/routes/openapi.js';

// Befunde aus dem Review von /api/v3 und den fmt3_*-Werkzeugen (W5, K1–K8): je Befund ein Block.

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..', '..');
const DIST_DATA = path.join(ROOT, 'dist-data');

const baue = (apiRateLimitPerMin: number) =>
  buildApp({
    distDataDir: DIST_DATA,
    config: { ...loadConfig({}), host: '127.0.0.1', llmBaseUrl: '', llmApiKey: '', llmRateLimitPerMin: 1000, apiRateLimitPerMin }
  });

describe('W5: Ratenlimit auf den Such- und Prüfpfaden antwortet 429 (nicht 422)', () => {
  let app: FastifyInstance;
  beforeAll(async () => {
    app = await baue(3);
    await app.ready();
  });
  afterAll(async () => {
    await app.close();
  });

  const faelle: Array<[string, unknown]> = [
    ['/api/search', { id: 'R1', angaben: { handlung: 'act.explain' } }],
    [
      '/api/checks/differentiation',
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
    const o = (await app.inject({ method: 'GET', url: '/api/openapi' })).json();
    for (const p of ['/api/search', '/api/checks/differentiation']) {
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
  const rest = (payload: unknown, query = '') => app.inject({ method: 'POST', url: `/api/search${query}`, payload: payload as object });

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
    const { fehler, json } = await rufe('search_methods', { modus: 'lernhandlung', ...EIN, umfang: 'voll', limit: 5 });
    expect(fehler).toBe(false);
    const r = (await rest(EIN, '?limit=5')).json();
    expect(json).toEqual(r);
    expect((json.liste as unknown[]).length).toBe(5);
    expect(json.liste_gesamt).toBeGreaterThan(5);
  });

  it('K1: umfang voll ohne limit bleibt die ungekürzte Rohantwort wie REST ohne limit', async () => {
    const { json } = await rufe('search_methods', { modus: 'lernhandlung', ...EIN, umfang: 'voll' });
    expect(json).toEqual((await rest(EIN)).json());
    expect(json).not.toHaveProperty('liste_gesamt');
  });

  it('K2: ungültige absicht ergibt dasselbe Fehlerobjekt wie REST (isError, kein zod-Text)', async () => {
    const ein = { ...EIN, absicht: 'planung' };
    const r = await rest(ein);
    expect(r.statusCode).toBe(422);
    const { fehler, json } = await rufe('search_methods', { modus: 'lernhandlung', ...ein });
    expect(fehler).toBe(true);
    expect(json).toEqual(r.json());
    expect(json.fehler).toBe('EingabeFehler');
  });

  it('K2: unbekanntes Argument ergibt dasselbe Fehlerobjekt wie REST, statt still verworfen zu werden', async () => {
    const ein = { ...EIN, farbe: 'x' };
    const r = await rest(ein);
    expect(r.statusCode).toBe(422);
    const { fehler, json } = await rufe('search_methods', { modus: 'lernhandlung', ...ein });
    expect(fehler).toBe(true);
    expect(json).toEqual(r.json());
  });

  it('K2: absicht ohne Zeichenkette (Zahl) ebenso', async () => {
    const ein = { ...EIN, absicht: 5 };
    const r = await rest(ein);
    const { fehler, json } = await rufe('search_methods', { modus: 'lernhandlung', ...ein });
    expect(fehler).toBe(true);
    expect(json).toEqual(r.json());
  });

  it('K3: angaben in Paarform: REST 422, MCP dasselbe Fehlerobjekt (nur die Objektform nach Schema)', async () => {
    const ein = { id: 'K3', angaben: [['handlung', 'act.explain']] };
    const r = await rest(ein);
    expect(r.statusCode).toBe(422);
    expect(r.json()).toEqual({ fehler: 'EingabeFehler', meldung: 'K3: angaben muss ein Objekt sein' });
    const { fehler, json } = await rufe('search_methods', { modus: 'lernhandlung', ...ein });
    expect(fehler).toBe(true);
    expect(json).toEqual(r.json());
  });

  it('K2: describe_vocabulary nennt die zulässigen Absichten weiterhin', async () => {
    const r = await client.callTool({ name: 'describe_vocabulary', arguments: { feld: 'search_methods' } });
    const props = JSON.parse((r.content as Array<{ text: string }>)[0].text).argumente.properties;
    expect(JSON.stringify(props.absicht)).toMatch(/zielpassung/);
    expect(JSON.stringify(props.absicht)).toMatch(/suche/);
  });
});

describe('REST: Beispiele, limit, ETag (K4, K5; K8 entfällt mit /api/v3)', () => {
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
    const o = (await get('/api/openapi')).json();
    const b = o.paths['/api/search/examples'].get;
    const text = `${b.summary} ${b.description ?? ''}`;
    expect(text).toMatch(/Referenzantwort des Pakets/);
    expect(text).toMatch(/Pilotkatalog mit 23 Varianten/);
    expect(text).toMatch(/Antwort dieses Servers auf dieselbe Eingabe kann abweichen/);
  });

  it('K4: jedes Beispiel trägt ein kurzes Hinweisfeld; die Liste bleibt eine Liste mit id, name, eingabe, antwort', async () => {
    const b = (await get('/api/search/examples')).json() as Array<Record<string, unknown>>;
    expect(Array.isArray(b)).toBe(true);
    for (const x of b) {
      expect(Object.keys(x)).toEqual(expect.arrayContaining(['id', 'name', 'eingabe', 'antwort', 'hinweis']));
      expect(x.hinweis).toMatch(/Referenzantwort des Pakets.*kann abweichen/);
    }
  });

  it('K5: schwaches ETag in If-None-Match (W/"…", auch in einer Liste oder *) ergibt 304 auf /katalog', async () => {
    const etag = (await get('/api/bundle')).headers.etag as string;
    expect((await get('/api/bundle', { 'if-none-match': `W/${etag}` })).statusCode).toBe(304);
    expect((await get('/api/bundle', { 'if-none-match': `"anders", W/${etag}` })).statusCode).toBe(304);
    expect((await get('/api/bundle', { 'if-none-match': '*' })).statusCode).toBe(304);
    expect((await get('/api/bundle', { 'if-none-match': 'W/"anders"' })).statusCode).toBe(200);
    expect((await get('/api/bundle', { 'if-none-match': etag.slice(1, -1) })).statusCode).toBe(200);
  });

  it('K4: limit nur als kanonische ganze Zahl (01, +1, 1.0 sind 422; 1 und 400 gehen)', async () => {
    const ein = { id: 'L1', absicht: 'suche', angaben: { handlung: 'act.explain' } };
    for (const l of ['01', '+1', '1.0', '0400', '00']) {
      const r = await app.inject({ method: 'POST', url: `/api/search?limit=${encodeURIComponent(l)}`, payload: ein });
      expect(r.statusCode, l).toBe(422);
      expect(r.json().kategorie).toBe('limit');
    }
    for (const l of ['1', '400']) {
      const r = await app.inject({ method: 'POST', url: `/api/search?limit=${l}`, payload: ein });
      expect(r.statusCode, l).toBe(200);
    }
  });
});

describe('K6: „alles ungeprüft“ nur, solange es stimmt (aus den Daten abgeleitet)', () => {
  let app: FastifyInstance & { fmtStore: CatalogStore };
  beforeAll(async () => {
    app = (await baue(100000)) as FastifyInstance & { fmtStore: CatalogStore };
    await app.ready();
  });
  afterAll(async () => {
    await app.close();
  });

  const verbinde = async (store: CatalogStore) => {
    const server = createFmtMcpServer(store);
    const [a, b] = InMemoryTransport.createLinkedPair();
    const c = new Client({ name: 'k6', version: '1.0.0' });
    await Promise.all([server.connect(a), c.connect(b)]);
    return c;
  };
  const text = (r: unknown) => JSON.parse((r as Ergebnis).content[0].text);

  /** Store, in dem eine Aussage von abc-liste geprüft ist. */
  const teilsGeprueft = (): CatalogStore => {
    const store = app.fmtStore;
    const m0 = store.suchkern.methodenById.get('abc-liste')!;
    const geprueft = { ...m0, merkmale: m0.merkmale.map((a, i) => (i === 0 ? { ...a, review: 'reviewed' as const } : a)) };
    const methoden = store.suchkern.data.methoden.map((m) => (m.kennung === 'abc-liste' ? geprueft : m));
    return {
      ...store,
      suchkern: {
        ...store.suchkern,
        data: { ...store.suchkern.data, methoden },
        alleUngeprueft: suchkern.katalogAlleUngeprueft({ methoden }),
        methodenById: new Map([['abc-liste', geprueft]])
      }
    } as CatalogStore;
  };

  it('heute (keine geprüfte Aussage): der Satz steht in den hinweise der Suche nach Lernhandlung, in get_methods und OpenAPI', async () => {
    expect(app.fmtStore.suchkern.alleUngeprueft).toBe(true);
    const c = await verbinde(app.fmtStore);
    const s = text(await c.callTool({ name: 'search_methods', arguments: { modus: 'lernhandlung', id: 'U1', angaben: { handlung: 'act.explain' } } }));
    expect(s.hinweise).toEqual(suchkern.suchkernKiHinweise(true));
    expect(text(await c.callTool({ name: 'get_methods', arguments: { kennungen: ['abc-liste'] } })).methoden[0].pruefstand.hinweis).toMatch(/Alle Aussagen sind ungeprüft/);
    const o = (await app.inject({ method: 'GET', url: '/api/openapi' })).json();
    expect(o.info.description).toMatch(/alle Katalogangaben sind derzeit ungeprüft/);
    await c.close();
  });

  it('mit einer geprüften Aussage: kein „alles ungeprüft“ mehr, statt dessen der Hinweis auf den Prüfstand je Angabe', async () => {
    const store = teilsGeprueft();
    expect(store.suchkern.alleUngeprueft).toBe(false);
    const c = await verbinde(store);
    // Die Beschreibungen sagen nie „alles ungeprüft“; das steht nur in den Antworten, abgeleitet aus den Daten.
    const { tools } = await c.listTools();
    expect(JSON.stringify(tools)).not.toContain(suchkern.SUCHKERN_KI_UNGEPRUEFT);
    const s = text(await c.callTool({ name: 'search_methods', arguments: { modus: 'lernhandlung', id: 'U2', angaben: { handlung: 'act.explain' } } }));
    expect(s.hinweise).toEqual(suchkern.suchkernKiHinweise(false));
    const m = text(await c.callTool({ name: 'get_methods', arguments: { kennungen: ['abc-liste'] } })).methoden[0].pruefstand;
    expect(m.hinweis).not.toMatch(/Alle Aussagen sind ungeprüft/);
    expect(m.hinweis).toMatch(/Prüfstand/);
    const o = openapiBeschreibung({ schemas: store.suchkern.data.schemas, alleUngeprueft: false, version: store.fmt4.version });
    expect(o.info.description).not.toMatch(/ungeprüft/);
    await c.close();
  });
});
