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
import { KACHEL_FELDER, WLO_INHALTSTYP_URI, leereWloCaches } from '../src/routes/oer.js';
import { WLO_PARALLEL, wloMaterialFuerPhasen } from '../src/wlo-plan.js';

/** Automatische Materialvorschläge für alle Phasen (Jan, 27.12.2026). Kein echter Netzaufruf: fetch ist ersetzt. */
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..', '..');
const baseConfig = (): ServerConfig => ({
  ...loadConfig({}),
  host: '127.0.0.1',
  llmBaseUrl: '',
  llmApiKey: '',
  llmRateLimitPerMin: 1000,
  apiRateLimitPerMin: 100000
});

type Kriterium = { property: string; values: string[] };
const typen = (body: string) => (JSON.parse(body).criteria as Kriterium[]).find((c) => c.property === 'ccm:oeh_lrt_aggregated')?.values ?? [];

/** fetch-Ersatz: 12 Treffer mit dem Suchwort im Titel; typisierte Anfragen bekommen eigene. */
function wlo(titel = (wort: string, n: number) => `${wort} Material ${n}`) {
  const aufrufe: string[] = [];
  const fn = vi.fn(async (_url: string, init: { body: string }) => {
    aufrufe.push(init.body);
    const wort = (JSON.parse(init.body).criteria as Kriterium[]).find((c) => c.property === 'ngsearchword')!.values[0];
    const art = typen(init.body).length ? 'typ' : 'offen';
    const nodes = Array.from({ length: 12 }, (_, n) => ({
      ref: { id: `${art}-${typen(init.body).join().length}-${n}` },
      properties: { 'cclom:title': [`${titel(wort, n)} ${art}`], 'ccm:wwwurl': [`https://example.org/${art}-${typen(init.body).join().length}-${n}`] }
    }));
    return { ok: true, status: 200, json: async () => ({ nodes }) };
  });
  vi.stubGlobal('fetch', fn);
  return aufrufe;
}

let app: FastifyInstance & { fmtStore: CatalogStore };
let client: Client;
beforeAll(async () => {
  app = await buildApp({ distDataDir: path.join(ROOT, 'dist-data'), config: baseConfig() });
  await app.ready();
  const [a, b] = InMemoryTransport.createLinkedPair();
  client = new Client({ name: 'phasenmaterial-test', version: '1.0.0' });
  await Promise.all([createFmtMcpServer(app.fmtStore, baseConfig()).connect(a), client.connect(b)]);
});
afterAll(async () => {
  await client.close();
  await app.close();
});
afterEach(() => {
  vi.unstubAllGlobals();
  leereWloCaches();
});

const post = (payload: Record<string, unknown>) => app.inject({ method: 'POST', url: '/api/oer/phasenmaterial', payload });
const PHASEN = [
  { key: 'a', methode: 'blitzlicht' },
  { key: 'b', methode: 'erklaervideo' },
  { key: 'c', methode: 'stationenlernen' }
];

describe('POST /api/oer/phasenmaterial', () => {
  it('lässt Phasen ohne Bedarf aus, gibt sonst eines und beim Stationenlernen zwei, keines doppelt', async () => {
    const aufrufe = wlo();
    const res = await post({ phasen: PHASEN, thema: 'Vulkanismus', fach: 'Geografie', bildungsstufe: 'sek1' });
    expect(res.statusCode).toBe(200);
    const { phasen, suchbegriff } = res.json();
    expect(suchbegriff).toBe('Vulkanismus');
    expect(phasen.map((p: { key: string; material: unknown[] }) => [p.key, p.material.length])).toEqual([['a', 0], ['b', 1], ['c', 2]]);
    expect(phasen[0]).toMatchObject({ luecke: 'kein-bedarf', grund: expect.stringMatching(/braucht kein/) });
    const links = phasen.flatMap((p: { material: Array<{ wwwurl: string }> }) => p.material.map((m) => m.wwwurl));
    expect(new Set(links).size).toBe(3);
    // Eine Suche je Materialrolle, für das Blitzlicht keine; die Anfrage ohne Typ teilen sich beide.
    expect(aufrufe.filter((b) => typen(b).length)).toHaveLength(2);
    expect(aufrufe.some((b) => typen(b).includes(WLO_INHALTSTYP_URI.video))).toBe(true);
    expect(phasen.map((p: { alternativen: unknown[] }) => p.alternativen.length)).toEqual([0, 3, 3]);
    // Die Web-App liest die bisherigen Felder mit.
    expect(phasen[1].material[0]).toHaveProperty('title');
  });

  it('hängt Treffer ohne Bezug zum Thema nicht an', async () => {
    wlo((_w, n) => `Ganz anderes ${n}`);
    const { phasen } = (await post({ phasen: PHASEN, thema: 'Vulkanismus' })).json();
    expect(phasen.every((p: { material: unknown[] }) => p.material.length === 0)).toBe(true);
    expect(phasen[1].luecke).toBe('kein-treffer');
  });

  it('braucht keine Phase Material, fragt es WLO nicht', async () => {
    const aufrufe = wlo();
    const res = await post({ phasen: [PHASEN[0]], thema: 'Vulkanismus' });
    expect(res.statusCode).toBe(200);
    expect(aufrufe).toHaveLength(0);
  });

  it('schlägt schon Zugeordnetes nicht noch einmal vor', async () => {
    wlo();
    const erst = (await post({ phasen: [PHASEN[1]], thema: 'Vulkanismus' })).json().phasen[0].material[0].wwwurl;
    const dann = (await post({ phasen: [PHASEN[1]], thema: 'Vulkanismus', vergeben: [erst] })).json().phasen[0].material[0].wwwurl;
    expect(dann).not.toBe(erst);
  });

  it('unlesbare Anfragen ergeben 400, ein Ausfall von WLO 502', async () => {
    for (const payload of [{}, { phasen: [], thema: 'x' }, { phasen: [{ key: 'a' }], thema: 'x' }, { phasen: PHASEN }, { phasen: Array(41).fill(PHASEN[0]), thema: 'x' }])
      expect((await post(payload)).statusCode).toBe(400);
    vi.stubGlobal('fetch', vi.fn(async () => ({ ok: false, status: 500, json: async () => ({}) })));
    const res = await post({ phasen: PHASEN, thema: 'Vulkanismus Ausfall' });
    expect(res.statusCode).toBe(502);
    expect(res.json().fehler).toMatch(/WirLernenOnline/);
  });
});

describe('wloMaterialFuerPhasen', () => {
  it('scheitert nur eine Suche, trägt nur ihre Phase einen Fehler; höchstens WLO_PARALLEL Suchen laufen gleichzeitig', async () => {
    let laufend = 0;
    let hoechstens = 0;
    const suche = vi.fn(async (p: { inhaltstypen?: string[] }) => {
      hoechstens = Math.max(hoechstens, ++laufend);
      await new Promise((r) => setTimeout(r, 5));
      laufend--;
      if (p.inhaltstypen?.[0] === 'video') throw new Error('kaputt');
      const id = (p.inhaltstypen ?? []).join('-');
      return { ergebnisse: [{ id, titel: `Vulkanismus ${id}`, beschreibung: null, vorschaubild: null, schlagworte: [], inhaltstyp: null, fach: [], bildungsstufe: [], lizenz: null, wwwurl: `https://example.org/${id}`, quelle: 'WirLernenOnline' as const }] };
    });
    const methoden = Object.keys(app.fmtStore.bundle.wloMaterialrollen!.methoden).slice(0, 40);
    const r = await wloMaterialFuerPhasen(app.fmtStore.bundle, [...methoden, 'erklaervideo'].map((methodId, i) => ({ key: String(i), methodId })), { thema: 'Vulkanismus' }, {}, { suche });
    expect(r.fehler).toBeUndefined();
    expect(r.phasen.at(-1)!.fehler).toMatch(/kaputt/);
    expect(r.phasen.some((p) => p.material.length)).toBe(true);
    expect(hoechstens).toBeGreaterThan(1);
    expect(hoechstens).toBeLessThanOrEqual(WLO_PARALLEL);
  });
});

describe('wlo: true in /api/plan und plan_scenario', () => {
  const text = 'Mathematik Klasse 6, Bruchrechnung automatisch, 90 Minuten';
  type Zeile = { kennung: string; wloTreffer: Array<Record<string, unknown>>; wloGrund?: string };
  const pruefe = (p: { wlo: { suchangaben: Record<string, unknown> }; methodenDetails: Zeile[] }) => {
    expect(p.wlo.suchangaben).toMatchObject({ auswahl: 'automatisch', proPhase: 2 });
    for (const m of p.methodenDetails) {
      expect(m.wloTreffer.length).toBeLessThanOrEqual(2);
      expect(Boolean(m.wloGrund)).toBe(m.wloTreffer.length === 0);
      for (const t of m.wloTreffer) expect(Object.keys(t).sort()).toEqual([...KACHEL_FELDER].sort());
    }
    expect(p.methodenDetails.some((m) => m.wloTreffer.length)).toBe(true);
    const links = p.methodenDetails.flatMap((m) => m.wloTreffer.map((t) => t.wwwurl));
    expect(new Set(links).size).toBe(links.length);
  };

  it('REST und MCP wählen gleich aus und begründen leere Phasen', async () => {
    wlo();
    const rest = (await app.inject({ method: 'POST', url: '/api/plan', payload: { text, wlo: true } })).json();
    pruefe(rest);
    const r = (await client.callTool({ name: 'plan_scenario', arguments: { text, wlo: true } })) as { content: Array<{ text: string }> };
    const mcp = JSON.parse(r.content[0].text);
    pruefe(mcp);
    const kurz = (p: { methodenDetails: Zeile[] }) => p.methodenDetails.map((m) => [m.kennung, m.wloTreffer.map((t) => t.id)]);
    expect(kurz(mcp)).toEqual(kurz(rest));
    // Das Material ist eingearbeitet: in der Zeile seiner Phase und nur dort.
    rest.methodenDetails.forEach((m: Zeile, i: number) => {
      const zeile = rest.thematischeTabelle[i] as { materialsAndOer: string; teacherAction: string };
      for (const k of m.wloTreffer) {
        expect(zeile.materialsAndOer).toContain(k.wwwurl);
        expect(zeile.teacherAction).toContain(`„${k.titel}“`);
        expect(JSON.stringify(rest.llmBriefing)).toContain(String(k.wwwurl));
      }
      if (!m.wloTreffer.length) expect(zeile.teacherAction).not.toMatch(/Setzt dafür/);
    });
  });
});
