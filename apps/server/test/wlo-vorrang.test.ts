import { describe, it, expect, beforeAll, afterAll, afterEach, vi } from 'vitest';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import type { FastifyInstance } from 'fastify';
import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { InMemoryTransport } from '@modelcontextprotocol/sdk/inMemory.js';
import { buildApp } from '../src/app.js';
import { loadConfig, type ServerConfig } from '../src/config.js';
import type { CatalogStore } from '../src/catalog-store.js';
import { createFmtMcpServer } from '../src/mcp/server.js';
import { WLO_INHALTSTYPEN, WLO_INHALTSTYP_URI, leereWloCaches, normalizeWloNodes, searchWloOer, sortiereWloTreffer, type WloKachel } from '../src/routes/oer.js';
import { wloTrefferFuerPlan } from '../src/wlo-plan.js';

/**
 * Weicher Inhaltstyp-Vorrang für die WLO-Suche (Test mit 15 Szenarien am 2026-12-10): Treffer, deren Inhaltstyp zur
 * Materialrolle der Methode passt, stehen vorn; andere bleiben in der Liste. Treffer mit dem Thema im Titel oder in den
 * Schlagworten gehen solchen vor, die es nur in der Beschreibung tragen. Kein echter Netzaufruf: fetch ist ersetzt.
 */

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..', '..');
const DIST_DATA = path.join(ROOT, 'dist-data');
const baseConfig = (): ServerConfig => ({
  ...loadConfig({}),
  host: '127.0.0.1',
  llmBaseUrl: '',
  llmApiKey: '',
  llmRateLimitPerMin: 1000,
  apiRateLimitPerMin: 100000
});

type Kriterium = { property: string; values: string[] };
const kriterien = (body: string) => JSON.parse(body).criteria as Kriterium[];
const lrtWerte = (body: string) => kriterien(body).find((c) => c.property === 'ccm:oeh_lrt_aggregated')?.values || [];

const knoten = (id: string, titel: string, extra: Record<string, string[]> = {}) => ({
  ref: { id },
  properties: { 'cclom:title': [titel], 'ccm:wwwurl': [`https://example.org/${id}`], ...extra }
});

/** fetch-Ersatz: Anfragen mit Inhaltstyp-Kriterium bekommen `getypt`, die übrigen `offen`. */
function attrappe(offen: unknown[], getypt: unknown[] | 'fehler') {
  const aufrufe: string[] = [];
  const fn = vi.fn(async (_url: string, init: { body: string }) => {
    aufrufe.push(init.body);
    if (lrtWerte(init.body).length) {
      if (getypt === 'fehler') return { ok: false, status: 500, json: async () => ({}) };
      return { ok: true, status: 200, json: async () => ({ nodes: getypt }) };
    }
    return { ok: true, status: 200, json: async () => ({ nodes: offen }) };
  });
  return { fn, aufrufe };
}

afterEach(() => {
  vi.unstubAllGlobals();
  leereWloCaches();
});

describe('Inhaltstypen', () => {
  it('jeder Schlüssel hat eine URI aus new_lrt_aggregated, und die Materialrollen nutzen nur diese Schlüssel', async () => {
    const app = await buildApp({ distDataDir: DIST_DATA, config: baseConfig() });
    const rollen = app.fmtStore.bundle.wloMaterialrollen!;
    for (const t of WLO_INHALTSTYPEN) expect(WLO_INHALTSTYP_URI[t]).toMatch(/^http:\/\/w3id\.org\/openeduhub\/vocabs\/new_lrt_aggregated\//);
    for (const [key, t] of Object.entries(rollen.inhaltstypen)) {
      expect(WLO_INHALTSTYPEN as readonly string[], key).toContain(key);
      expect(WLO_INHALTSTYP_URI[key as (typeof WLO_INHALTSTYPEN)[number]], key).toBe(t.uri);
    }
    await app.close();
  });
});

describe('sortiereWloTreffer', () => {
  const items = normalizeWloNodes([
    knoten('a', 'Gebirgsbildung einfach erklärt', { 'cclom:general_description': ['… auch der Klimawandel spielt eine Rolle'] }),
    knoten('b', 'Klimawandel vs. Gesundheit'),
    knoten('c', 'Treibhauseffekt', { 'cclom:general_keyword': ['Klimawandel', 'CO2'] }),
    knoten('d', 'Wie Fotosynthese funktioniert')
  ]);

  it('Thema im Titel oder in den Schlagworten geht vor; sonst bleibt die Reihenfolge von WLO', () => {
    expect(sortiereWloTreffer(items, 'Klimawandel').map((i) => i.id)).toEqual(['b', 'c', 'a', 'd']);
  });

  it('bei gleicher Themennähe gehen Treffer des passenden Inhaltstyps vor', () => {
    expect(sortiereWloTreffer(items, 'Klimawandel', new Set(['c'])).map((i) => i.id)).toEqual(['c', 'b', 'a', 'd']);
    // Ein passender Typ ohne Thema im Titel überholt keinen Treffer mit Thema im Titel.
    expect(sortiereWloTreffer(items, 'Klimawandel', new Set(['a'])).map((i) => i.id)).toEqual(['b', 'c', 'a', 'd']);
  });

  it('erkennt Schreibvarianten (Photo/Foto, Umlaute) und mehrere Suchwörter', () => {
    expect(sortiereWloTreffer(items, 'Photosynthese')[0].id).toBe('d');
    expect(sortiereWloTreffer(items, 'Gesundheit Klimawandel')[0].id).toBe('b');
  });
});

describe('searchWloOer mit Inhaltstyp-Vorrang', () => {
  it('fragt einmal ohne und einmal mit allen Typen der Rolle (ODER) und stellt passende Treffer vor, ohne andere zu verlieren', async () => {
    const offen = [knoten('o1', 'Vorrangthema eins Sammlung'), knoten('o2', 'Vorrangthema eins Übersicht'), knoten('o3', 'Anderes'), knoten('o4', 'Noch was')];
    const getypt = [knoten('t1', 'Vorrangthema eins Video', { 'ccm:oeh_lrt_aggregated_DISPLAYNAME': ['Video'] }), knoten('o2', 'Vorrangthema eins Übersicht')];
    const { fn, aufrufe } = attrappe(offen, getypt);
    vi.stubGlobal('fetch', fn);
    const r = await searchWloOer({ query: 'Vorrangthema eins', inhaltstypen: ['video', 'interaktiv'], maxItems: 8 });
    const mitTyp = aufrufe.filter((b) => lrtWerte(b).length);
    expect(mitTyp).toHaveLength(1);
    expect([...lrtWerte(mitTyp[0])].sort()).toEqual([WLO_INHALTSTYP_URI.video, WLO_INHALTSTYP_URI.interaktiv].sort());
    expect(r.ergebnisse.map((i) => i.id)).toEqual(['t1', 'o2', 'o1', 'o3', 'o4']);
    expect(r.vorrang).toEqual({ inhaltstypen: ['Video', 'Interaktives Medium'], treffer: 2, ids: ['t1', 'o2'] });
    expect(r.hinweis).toMatch(/Materialart/);
  });

  it('fällt die Anfrage mit Typen aus, kommen die offenen Treffer trotzdem', async () => {
    vi.stubGlobal('fetch', attrappe([knoten('x1', 'Ausfallthema'), knoten('x2', 'Ausfallthema 2'), knoten('x3', 'c'), knoten('x4', 'd')], 'fehler').fn);
    const r = await searchWloOer({ query: 'Ausfallthema', inhaltstypen: ['arbeitsblatt'] });
    expect(r.ergebnisse.map((i) => i.id)).toEqual(['x1', 'x2', 'x3', 'x4']);
    expect(r.vorrang).toEqual({ inhaltstypen: ['Arbeitsblatt'], treffer: 0, ids: [] });
    expect(r.hinweis).toMatch(/nicht möglich/);
  });

  it('unbekannte Typen werden übergangen; ohne bekannte Typen keine zweite Anfrage', async () => {
    const { fn, aufrufe } = attrappe([knoten('y1', 'Typlosthema')], []);
    vi.stubGlobal('fetch', fn);
    const r = await searchWloOer({ query: 'Typlosthema', inhaltstypen: ['gibtsnicht', 'constructor'] });
    expect(aufrufe.every((b) => lrtWerte(b).length === 0)).toBe(true);
    expect(r).not.toHaveProperty('vorrang');
  });

  it('ein Ausfall der Anfrage mit Typen wird nicht gespeichert: die nächste gleiche Suche fragt neu', async () => {
    const offen = [knoten('c1', 'Cachethema'), knoten('c2', 'Cachethema 2')];
    vi.stubGlobal('fetch', attrappe(offen, 'fehler').fn);
    const erst = await searchWloOer({ query: 'Cachethema', inhaltstypen: ['video'] });
    expect(erst.vorrang?.treffer).toBe(0);
    vi.stubGlobal('fetch', attrappe(offen, [knoten('c3', 'Cachethema Video')]).fn);
    const dann = await searchWloOer({ query: 'Cachethema', inhaltstypen: ['video'] });
    expect(dann.vorrang).toEqual({ inhaltstypen: ['Video'], treffer: 1, ids: ['c3'] });
    expect(dann.ergebnisse[0].id).toBe('c3');
  });

  it('eine gespeicherte Antwort trägt den Vorrang weiter; maxItems kürzt nach dem Sortieren', async () => {
    const offen = [knoten('m1', 'Anderes'), knoten('m2', 'Kürzthema'), knoten('m3', 'Kürzthema 3')];
    const { fn, aufrufe } = attrappe(offen, [knoten('m4', 'Kürzthema Video')]);
    vi.stubGlobal('fetch', fn);
    const erst = await searchWloOer({ query: 'Kürzthema', inhaltstypen: ['video'], maxItems: 2 });
    expect(erst.ergebnisse.map((i) => i.id)).toEqual(['m4', 'm2']);
    const anzahl = aufrufe.length;
    const dann = await searchWloOer({ query: 'Kürzthema', inhaltstypen: ['video'], maxItems: 2 });
    expect(aufrufe.length).toBe(anzahl);
    expect(dann.vorrang).toEqual(erst.vorrang);
    expect(dann.ergebnisse.map((i) => i.id)).toEqual(['m4', 'm2']);
  });

  it('ein ausdrücklich gewählter Inhaltstyp bleibt ein Filter wie bisher', async () => {
    const { fn, aufrufe } = attrappe([], [knoten('z1', 'Filterthema'), knoten('z2', 'Filterthema 2'), knoten('z3', 'Filterthema 3'), knoten('z4', 'Filterthema 4')]);
    vi.stubGlobal('fetch', fn);
    const r = await searchWloOer({ query: 'Filterthema', inhaltstyp: 'quiz', inhaltstypen: ['video'] });
    expect(lrtWerte(aufrufe[0])).toEqual([WLO_INHALTSTYP_URI.quiz]);
    expect(aufrufe).toHaveLength(1);
    expect(r.ergebnisse).toHaveLength(4);
  });
});

describe('WLO je Phase: Materialrolle der Methode vor der Phasenregel', () => {
  const kachel = (id: string) => ({ id, titel: id, beschreibung: null, vorschaubild: null, schlagworte: [], inhaltstyp: null, fach: [], bildungsstufe: [], lizenz: null, wwwurl: `https://example.org/${id}`, quelle: 'WirLernenOnline' as const });

  it('sucht mit den Typen der Methode als Vorrang, ohne Rolle mit dem Typ der Phase, nie mit einem harten Filter', async () => {
    const anfragen: Array<{ inhaltstyp?: string; inhaltstypen?: string[] }> = [];
    const suche = vi.fn(async (p: { inhaltstyp?: string; inhaltstypen?: string[] }) => {
      anfragen.push(p);
      return { ergebnisse: Array.from({ length: 6 }, (_, i) => kachel(`${(p.inhaltstypen || []).join('+')}-${i}`)) };
    });
    const r = await wloTrefferFuerPlan(
      [
        { key: 's0', phaseLabel: 'Erarbeitung', inhaltstypen: ['video', 'interaktiv'] },
        { key: 's1', phaseLabel: 'Lernstand prüfen' },
        { key: 's2', phaseLabel: 'Reflexion' }
      ],
      { thema: 'Photosynthese' },
      { proPhase: 2 },
      { suche }
    );
    expect(anfragen.every((p) => p.inhaltstyp === undefined)).toBe(true);
    expect(anfragen.map((p) => p.inhaltstypen || [])).toEqual([['video', 'interaktiv'], ['quiz'], []]);
    expect(r.suchangaben.phasen).toEqual([
      { phase: 'Erarbeitung', inhaltstyp: 'video', inhaltstypen: ['video', 'interaktiv'], herkunft: 'methode' },
      { phase: 'Lernstand prüfen', inhaltstyp: 'quiz', inhaltstypen: ['quiz'], herkunft: 'phase' },
      { phase: 'Reflexion', inhaltstyp: null, inhaltstypen: [], herkunft: null }
    ]);
  });
});

describe('WLO je Phase: Vergabe der Treffer', () => {
  const kachel = (id: string) => ({ id, wwwurl: `https://example.org/${id}`, titel: id }) as unknown as WloKachel;

  it('jede Phase bekommt zuerst Treffer ihrer eigenen Materialart, auch wenn eine frühere Phase sie auch hätte nehmen können', async () => {
    // Beide Phasen sehen dieselbe offene Liste; nur für die zweite sind v1 und v2 Vorrangtreffer.
    const suche = vi.fn(async (p: { inhaltstypen?: string[] }) =>
      p.inhaltstypen?.includes('video')
        ? { ergebnisse: ['v1', 'v2', 'a1', 'a2'].map(kachel), vorrang: { ids: ['v1', 'v2'] } }
        : { ergebnisse: ['v1', 'v2', 'a1', 'a2'].map(kachel), vorrang: { ids: [] } }
    );
    const r = await wloTrefferFuerPlan(
      [
        { key: 's0', phaseLabel: 'Reflexion' },
        { key: 's1', phaseLabel: 'Erarbeitung', inhaltstypen: ['video'] }
      ],
      { thema: 'Vergabethema' },
      { proPhase: 2 },
      { suche }
    );
    expect(r.jePhase.map((ph) => ph.treffer.map((k) => k.id))).toEqual([['a1', 'a2'], ['v1', 'v2']]);
  });

  it('unbekannte Typen einer Methode fallen weg; bleibt keiner, gilt die Phasenregel', async () => {
    const anfragen: Array<{ inhaltstypen?: string[] }> = [];
    const suche = vi.fn(async (p: { inhaltstypen?: string[] }) => {
      anfragen.push(p);
      return { ergebnisse: [] };
    });
    const r = await wloTrefferFuerPlan(
      [
        { key: 's0', phaseLabel: 'Erarbeitung', inhaltstypen: ['gibtsnicht', 'video'] },
        { key: 's1', phaseLabel: 'Lernstand prüfen', inhaltstypen: ['constructor'] }
      ],
      { thema: 'Typthema' },
      { proPhase: 1 },
      { suche }
    );
    expect(r.suchangaben.phasen.map((ph) => [ph.inhaltstypen, ph.herkunft])).toEqual([
      [['video'], 'methode'],
      [['quiz'], 'phase']
    ]);
  });
});

describe('REST und MCP: Parameter methode', () => {
  let app: FastifyInstance & { fmtStore: CatalogStore };
  let client: Client;
  beforeAll(async () => {
    app = await buildApp({ distDataDir: DIST_DATA, config: baseConfig() });
    await app.ready();
    const server = createFmtMcpServer(app.fmtStore, baseConfig());
    const [a, b] = InMemoryTransport.createLinkedPair();
    client = new Client({ name: 'wlo-vorrang-test', version: '1.0.0' });
    await Promise.all([server.connect(a), client.connect(b)]);
  });
  afterAll(async () => {
    await client.close();
    await app.close();
  });

  it('REST: methode setzt die Materialrolle der Methode als Vorrang', async () => {
    const { fn, aufrufe } = attrappe([knoten('r1', 'Methodenthema REST')], [knoten('r2', 'Methodenthema REST Video')]);
    vi.stubGlobal('fetch', fn);
    const res = await app.inject({ method: 'POST', url: '/api/v1/oer/wlo-search', payload: { query: 'Methodenthema REST', methode: 'erklaervideo' } });
    expect(res.statusCode).toBe(200);
    expect(aufrufe.some((b) => lrtWerte(b).includes(WLO_INHALTSTYP_URI.video))).toBe(true);
    expect(res.json().vorrang.inhaltstypen.slice(0, 2)).toEqual(['Video', 'Interaktives Medium']);
    expect(res.json().vorrang.inhaltstypen).toContain('Arbeitsblatt');
  });

  it('REST: Methode ohne Rolle oder unbekannt – Suche ohne Vorrang, kein Fehler', async () => {
    for (const methode of ['blitzlicht', 'gibt-es-nicht']) {
      const { fn, aufrufe } = attrappe([knoten('n1', `Ohne Rolle ${methode}`)], []);
      vi.stubGlobal('fetch', fn);
      const res = await app.inject({ method: 'POST', url: '/api/v1/oer/wlo-search', payload: { query: `Ohne Rolle ${methode}`, methode } });
      expect(res.statusCode).toBe(200);
      expect(aufrufe.every((b) => lrtWerte(b).length === 0)).toBe(true);
      expect(res.json()).not.toHaveProperty('vorrang');
    }
  });

  it('MCP search_oer: methode wirkt genauso', async () => {
    const { fn, aufrufe } = attrappe([knoten('m1', 'Methodenthema MCP')], [knoten('m2', 'Methodenthema MCP Test')]);
    vi.stubGlobal('fetch', fn);
    const r = (await client.callTool({ name: 'search_oer', arguments: { query: 'Methodenthema MCP', methode: 'abrufquiz' } })) as { content: Array<{ text: string }> };
    const json = JSON.parse(r.content[0].text);
    expect(aufrufe.some((b) => lrtWerte(b).includes(WLO_INHALTSTYP_URI.quiz))).toBe(true);
    expect(json.ergebnisse[0].id).toBe('m2');
  });
});
