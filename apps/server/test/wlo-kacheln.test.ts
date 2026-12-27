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
import { KACHEL_FELDER, WLO_EINORDNUNG, alsKachel, normalizeWloNodes } from '../src/routes/oer.js';
import { WLO_PARALLEL, wloTrefferFuerPlan } from '../src/wlo-plan.js';

// WLO-Inhalte im Kachel-Format: Suche (REST, MCP) und je Phase eines Plans. Kein echter Netzaufruf: fetch ist ersetzt.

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

/** Ein Knoten, wie edu-sharing ihn mit propertyFilter=-all- liefert. */
const vollerKnoten = {
  ref: { id: 'abc-123' },
  name: 'datei.pdf',
  preview: { url: 'https://redaktion.openeduhub.net/edu-sharing/preview?nodeId=abc-123', isIcon: false },
  properties: {
    'cclom:title': ['Brüche addieren'],
    'cclom:general_description': [`<p>Ein <b>Arbeitsblatt</b> zum Addieren&nbsp;von Brüchen &amp; mehr.</p> ${'Langer Text. '.repeat(60)}`],
    'cclom:general_keyword': ['Bruchrechnung', 'Addition', 'Bruchrechnung', ' '],
    'ccm:wwwurl': ['https://example.org/brueche'],
    'ccm:oeh_lrt_aggregated': ['http://w3id.org/openeduhub/vocabs/new_lrt_aggregated/c8e52242-361b-4a2a-b95d-25e516b28b45'],
    'ccm:oeh_lrt_aggregated_DISPLAYNAME': ['Arbeitsblatt'],
    'ccm:taxonid': ['http://w3id.org/openeduhub/vocabs/discipline/380'],
    'ccm:taxonid_DISPLAYNAME': ['Mathematik'],
    'ccm:educationalcontext': ['http://w3id.org/openeduhub/vocabs/educationalContext/sekundarstufe_1'],
    'ccm:educationalcontext_DISPLAYNAME': ['Sekundarstufe I', 'Sekundarstufe II'],
    'ccm:commonlicense_key': ['CC_BY_SA'],
    'ccm:commonlicense_cc_version': ['4.0']
  }
};

/** Ein Knoten mit Titel und Link, sonst ohne Angaben. */
const kargerKnoten = {
  ref: { id: 'karg-1' },
  preview: { url: 'http://unsicher.example/bild.png' },
  properties: { 'cclom:title': ['Nur ein Titel'], 'ccm:wwwurl': ['https://example.org/karg'] }
};

type Kriterium = { property: string; values: string[] };
const lrtVon = (body: string) => (JSON.parse(body).criteria as Kriterium[]).find((c) => c.property === 'ccm:oeh_lrt_aggregated')?.values[0] || 'ohne';

/** fetch-Ersatz: liefert zu jeder Anfrage `anzahl` Knoten (mit Präfix je Thema), zählt die Aufrufe. */
function wloAttrappe(anzahl: number, praefix: string) {
  const aufrufe: Array<{ url: string; body: string }> = [];
  const fn = vi.fn(async (url: string, init: { body: string }) => {
    aufrufe.push({ url: String(url), body: init.body });
    // Je Medientyp eigene Knoten (die ersten vier teilen sich alle Medientypen).
    const typ = lrtVon(init.body).slice(-4);
    const nodes = Array.from({ length: anzahl }, (_, i) => ({
      ref: { id: i < 4 ? `${praefix}-${i}` : `${praefix}-${typ}-${i}` },
      preview: { url: `https://redaktion.openeduhub.net/edu-sharing/preview?nodeId=${praefix}-${i}` },
      properties: {
        'cclom:title': [i < 4 ? `${praefix} Material ${i}` : `${praefix} Material ${typ} ${i}`],
        'ccm:wwwurl': [i < 4 ? `https://example.org/${praefix}/${i}` : `https://example.org/${praefix}/${typ}/${i}`],
        'ccm:taxonid_DISPLAYNAME': ['Mathematik'],
        'ccm:educationalcontext_DISPLAYNAME': ['Sekundarstufe I'],
        'ccm:commonlicense_key': ['CC_BY']
      }
    }));
    return { ok: true, status: 200, json: async () => ({ nodes }) };
  });
  return { fn, aufrufe };
}

describe('Kachel-Format: Abbildung aus edu-sharing', () => {
  it('bildet alle Kachel-Felder aus einem vollständigen Knoten ab', () => {
    const [item] = normalizeWloNodes([vollerKnoten]);
    const k = alsKachel(item);
    expect(Object.keys(k).sort()).toEqual([...KACHEL_FELDER].sort());
    expect(k).toMatchObject({
      id: 'abc-123',
      titel: 'Brüche addieren',
      vorschaubild: 'https://redaktion.openeduhub.net/edu-sharing/preview?nodeId=abc-123',
      schlagworte: ['Bruchrechnung', 'Addition'],
      inhaltstyp: 'Arbeitsblatt',
      fach: ['Mathematik'],
      bildungsstufe: ['Sekundarstufe I', 'Sekundarstufe II'],
      lizenz: 'CC BY-SA 4.0',
      wwwurl: 'https://example.org/brueche',
      quelle: 'WirLernenOnline'
    });
    // Ohne HTML, Entitäten aufgelöst, auf höchstens 400 Zeichen gekürzt.
    expect(k.beschreibung).not.toMatch(/[<>]|&amp;|&nbsp;/);
    expect(k.beschreibung!.startsWith('Ein Arbeitsblatt zum Addieren von Brüchen & mehr.')).toBe(true);
    expect(k.beschreibung!.length).toBeLessThanOrEqual(400);
    expect(k.beschreibung!.endsWith('…')).toBe(true);
    // Die bisherigen Felder bleiben (die Weboberfläche liest sie).
    expect(item).toMatchObject({ title: 'Brüche addieren', url: 'https://example.org/brueche', source: 'wlo', resourceType: 'Arbeitsblatt' });
    expect(item.wloRenderUrl).toContain('abc-123');
  });

  it('setzt fehlende Werte auf null bzw. leere Liste, nie erfunden', () => {
    const k = alsKachel(normalizeWloNodes([kargerKnoten])[0]);
    expect(k).toEqual({
      id: 'karg-1',
      titel: 'Nur ein Titel',
      beschreibung: null,
      vorschaubild: null,
      schlagworte: [],
      inhaltstyp: null,
      fach: [],
      bildungsstufe: [],
      lizenz: null,
      wwwurl: 'https://example.org/karg',
      quelle: 'WirLernenOnline'
    });
  });

  it('nennt die Lizenz als Kürzel mit Version, CC0 und Public Domain ohne Bindestrich-Unsinn', () => {
    const mit = (props: Record<string, string[]>) =>
      alsKachel(normalizeWloNodes([{ ref: { id: 'l' }, properties: { 'cclom:title': ['L'], 'ccm:wwwurl': ['https://example.org/l'], ...props } }])[0]).lizenz;
    expect(mit({ 'ccm:commonlicense_key': ['CC_BY'] })).toBe('CC BY');
    expect(mit({ 'ccm:commonlicense_key': ['CC_0'], 'ccm:commonlicense_cc_version': ['1.0'] })).toBe('CC0 1.0');
    expect(mit({ 'ccm:commonlicense_key': ['PDM'] })).toBe('PDM');
    expect(mit({ 'ccm:commonlicense_key_DISPLAYNAME': ['Copyright, freier Zugang'] })).toBe('Copyright, freier Zugang');
  });

  it('der Hinweistext sagt, was die Treffer sind, ohne Zusagewort', () => {
    expect(WLO_EINORDNUNG).toBe('Treffer der WLO-Suche zu Thema, Fach und Bildungsstufe; nicht fachlich auf die Methode geprüft.');
    expect(KACHEL_FELDER.join(' ')).not.toMatch(/passend|geeignet/i);
  });
});

describe('WLO je Phase: Ablaufsteuerung (ohne Netz)', () => {
  const phasen = ['Einstieg', 'Erarbeitung', 'Konsolidieren', 'Transfer'].map((p, i) => ({ key: `step-${i}`, phaseLabel: p }));
  const kachel = (id: string) => ({ id, titel: id, beschreibung: null, vorschaubild: null, schlagworte: [], inhaltstyp: null, fach: [], bildungsstufe: [], lizenz: null, wwwurl: `https://example.org/${id}`, quelle: 'WirLernenOnline' as const });

  it('sucht höchstens WLO_PARALLEL gleichzeitig und jede gleiche Anfrage nur einmal', async () => {
    let gleichzeitig = 0;
    let hoechstens = 0;
    const anfragen: string[] = [];
    const suche = vi.fn(async (p: { inhaltstypen?: string[] }) => {
      anfragen.push((p.inhaltstypen || []).join('+') || 'ohne');
      gleichzeitig++;
      hoechstens = Math.max(hoechstens, gleichzeitig);
      await new Promise((r) => setTimeout(r, 20));
      gleichzeitig--;
      return { ergebnisse: Array.from({ length: 12 }, (_, i) => kachel(`${(p.inhaltstypen || []).join('+')}-${i}`)) };
    });
    const viele = Array.from({ length: 8 }, (_, i) => ({ key: `s${i}`, phaseLabel: ['Einstieg', 'Erarbeitung', 'Üben', 'Lernstand prüfen', 'Reflexion'][i % 5] }));
    const r = await wloTrefferFuerPlan(viele, { thema: 'Bruchrechnung' }, { proPhase: 2 }, { suche });
    expect(hoechstens).toBeLessThanOrEqual(WLO_PARALLEL);
    expect(new Set(anfragen).size).toBe(anfragen.length);
    expect(r.jePhase).toHaveLength(8);
  });

  it('bricht eine hängende Anfrage nach dem Zeitlimit ab; der Fehler steht im Ergebnis', async () => {
    const suche = vi.fn(() => new Promise<never>(() => {}));
    const r = await wloTrefferFuerPlan(phasen, { thema: 'Bruchrechnung' }, { proPhase: 3 }, { suche, zeitlimitMs: 30, gesamtMs: 200 });
    expect(r.fehler).toMatch(/Zeit/);
    expect(r.jePhase.every((p) => p.treffer.length === 0)).toBe(true);
  });

  it('gibt Treffer nicht doppelt aus, solange es Alternativen gibt, sonst lieber doppelt als leer', async () => {
    const pool = (n: number) => vi.fn(async () => ({ ergebnisse: Array.from({ length: n }, (_, i) => kachel(`p${i}`)) }));
    const genug = await wloTrefferFuerPlan(phasen, { thema: 'X' }, { proPhase: 3 }, { suche: pool(12) });
    const ids = genug.jePhase.flatMap((p) => p.treffer.map((t) => t.id));
    expect(ids).toHaveLength(12);
    expect(new Set(ids).size).toBe(12);
    const knapp = await wloTrefferFuerPlan(phasen, { thema: 'X' }, { proPhase: 3 }, { suche: pool(2) });
    expect(knapp.jePhase.every((p) => p.treffer.length === 2)).toBe(true);
  });
});

describe('WLO-Inhalte über REST und MCP', () => {
  let app: FastifyInstance & { fmtStore: CatalogStore };
  let client: Client;
  beforeAll(async () => {
    app = await buildApp({ distDataDir: DIST_DATA, config: baseConfig() });
    await app.ready();
    const server = createFmtMcpServer(app.fmtStore, baseConfig());
    const [a, b] = InMemoryTransport.createLinkedPair();
    client = new Client({ name: 'wlo-test', version: '1.0.0' });
    await Promise.all([server.connect(a), client.connect(b)]);
  });
  afterAll(async () => {
    await client.close();
    await app.close();
  });
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  const plan = (payload: Record<string, unknown>) => app.inject({ method: 'POST', url: '/api/v1/plan', payload });
  const mcp = async (name: string, args: Record<string, unknown>) => {
    const r = (await client.callTool({ name, arguments: args })) as { content: Array<{ text: string }>; isError?: boolean };
    return { json: JSON.parse(r.content[0].text), isError: r.isError };
  };

  it('REST-Suche: jeder Treffer trägt die Kachel-Felder, die Antwort den Hinweistext; edu-sharing liefert alle Eigenschaften', async () => {
    const { fn, aufrufe } = wloAttrappe(6, 'suche-rest');
    vi.stubGlobal('fetch', fn);
    const res = await app.inject({ method: 'POST', url: '/api/v1/oer/wlo-search', payload: { query: 'Kachelsuche REST', fach: 'Mathematik' } });
    expect(res.statusCode).toBe(200);
    const body = res.json();
    expect(body.einordnung).toBe(WLO_EINORDNUNG);
    for (const t of body.ergebnisse) {
      for (const f of KACHEL_FELDER) expect(t).toHaveProperty(f);
      expect(t.quelle).toBe('WirLernenOnline');
      expect(t.lizenz).toBe('CC BY');
    }
    expect(new URL(aufrufe[0].url).searchParams.get('propertyFilter')).toBe('-all-');
  });

  it('MCP search_wlo_oer liefert ebenfalls das Kachel-Format', async () => {
    vi.stubGlobal('fetch', wloAttrappe(5, 'suche-mcp').fn);
    const { json } = await mcp('search_oer', { query: 'Kachelsuche MCP', fach: 'Mathematik' });
    expect(json.einordnung).toBe(WLO_EINORDNUNG);
    expect(json.ergebnisse[0]).toMatchObject({ titel: 'suche-mcp Material 0', quelle: 'WirLernenOnline', fach: ['Mathematik'] });
  });

  it('ohne Parameter wlo: keine WLO-Felder und kein Netzaufruf', async () => {
    const fn = vi.fn(async () => {
      throw new Error('kein Netz erwartet');
    });
    vi.stubGlobal('fetch', fn);
    const res = await plan({ text: 'Mathematik Klasse 6, Bruchrechnung ohne WLO, 45 Minuten' });
    expect(res.statusCode).toBe(200);
    const p = res.json();
    expect(p).not.toHaveProperty('wlo');
    expect(p.methodenDetails.some((m: Record<string, unknown>) => 'wloTreffer' in m)).toBe(false);
    expect(fn).not.toHaveBeenCalled();
  });

  it('wlo: { proPhase: 3 } liefert je Phase bis zu 3 Treffer im Kachel-Format und die Suchangaben auf Planebene', async () => {
    const { fn, aufrufe } = wloAttrappe(16, 'plan-rest');
    vi.stubGlobal('fetch', fn);
    const res = await plan({ text: 'Mathematik Klasse 6, Bruchrechnung je Phase, 45 Minuten', wlo: { proPhase: 3 } });
    expect(res.statusCode).toBe(200);
    const p = res.json();
    expect(p.wlo).toMatchObject({ quelle: 'WirLernenOnline', einordnung: WLO_EINORDNUNG, suchangaben: { fach: 'Mathematik', bildungsstufe: 'sek1', proPhase: 3, auswahl: 'liste' } });
    expect(p.wlo.suchangaben.suchbegriff).toMatch(/Bruchrechnung/);
    expect(p.wlo.suchangaben.phasen).toHaveLength(p.methodenDetails.length);
    expect(p.wlo).not.toHaveProperty('fehler');
    for (const m of p.methodenDetails) {
      expect(m.wloTreffer.length).toBeGreaterThan(0);
      expect(m.wloTreffer.length).toBeLessThanOrEqual(3);
      for (const t of m.wloTreffer) expect(Object.keys(t).sort()).toEqual([...KACHEL_FELDER].sort());
    }
    // Entdoppelung über Phasen hinweg (der Vorrat reicht).
    const ids = p.methodenDetails.flatMap((m: { wloTreffer: Array<{ id: string }> }) => m.wloTreffer.map((t) => t.id));
    expect(new Set(ids).size).toBe(ids.length);
    // Suchwort ist das Thema, nie der Methodenname; gleiche Anfragen nur einmal.
    const woerter = aufrufe.map((a) => (JSON.parse(a.body).criteria as Kriterium[]).find((c) => c.property === 'ngsearchword')!.values[0]);
    for (const w of woerter) expect(w).toMatch(/Bruchrechnung/);
    // Jede Anfrage an edu-sharing (je Inhaltstyp-Vorrang und die gemeinsame ohne Typ) läuft nur einmal.
    const schluessel = aufrufe.map((a) => JSON.stringify(JSON.parse(a.body).criteria));
    expect(new Set(schluessel).size).toBe(schluessel.length);
  });

  it('wlo: { proPhase: 2 } begrenzt die Treffer je Phase; ungültige Angaben ergeben 400', async () => {
    vi.stubGlobal('fetch', wloAttrappe(16, 'plan-n').fn);
    const p = (await plan({ text: 'Mathematik Klasse 6, Bruchrechnung begrenzt, 45 Minuten', wlo: { proPhase: 2 } })).json();
    expect(p.wlo.suchangaben.proPhase).toBe(2);
    expect(p.methodenDetails.every((m: { wloTreffer: unknown[] }) => m.wloTreffer.length <= 2)).toBe(true);
    for (const wlo of [{ proPhase: 7 }, { proPhase: 0 }, { proPhase: 'drei' }, 'ja', { anzahl: 2 }]) {
      const r = await plan({ text: 'Mathematik Klasse 6, Bruchrechnung, 45 Minuten', wlo });
      expect(r.statusCode).toBe(400);
      expect(r.json().fehler).toMatch(/wlo/);
    }
  });

  it('Fehlerfall: WLO nicht erreichbar oder HTTP 500 – der Plan kommt trotzdem, mit wlo.fehler statt Treffern', async () => {
    for (const fetchErsatz of [
      vi.fn(async () => {
        throw new TypeError('fetch failed');
      }),
      vi.fn(async () => ({ ok: false, status: 500, json: async () => ({}) }))
    ]) {
      vi.stubGlobal('fetch', fetchErsatz);
      const res = await plan({ text: `Mathematik Klasse 6, Bruchrechnung Ausfall ${fetchErsatz.name}${Math.random()}, 45 Minuten`, wlo: true });
      expect(res.statusCode).toBe(200);
      const p = res.json();
      expect(p.methodenDetails.length).toBeGreaterThan(0);
      expect(typeof p.wlo.fehler).toBe('string');
      expect(p.wlo.fehler).toMatch(/WirLernenOnline/);
      expect(p.methodenDetails.some((m: Record<string, unknown>) => 'wloTreffer' in m)).toBe(false);
    }
  });

  it('MCP build_scenario_plan: kompakt bleibt kompakt (nur Kachel-Felder), voll ebenso je Phase', async () => {
    vi.stubGlobal('fetch', wloAttrappe(16, 'plan-mcp').fn);
    for (const umfang of ['kompakt', 'voll']) {
      const { json, isError } = await mcp('plan_scenario', { text: `Mathematik Klasse 6, Bruchrechnung MCP ${umfang}, 45 Minuten`, wlo: { proPhase: 1 }, umfang });
      expect(isError).toBeFalsy();
      expect(json.wlo.suchangaben.proPhase).toBe(1);
      for (const m of json.methodenDetails) {
        expect(m.wloTreffer).toHaveLength(1);
        expect(Object.keys(m.wloTreffer[0]).sort()).toEqual([...KACHEL_FELDER].sort());
      }
      if (umfang === 'kompakt') expect(json).not.toHaveProperty('llmBriefing');
    }
    const ohne = await mcp('plan_scenario', { text: 'Mathematik Klasse 6, Bruchrechnung MCP ohne, 45 Minuten' });
    expect(ohne.json).not.toHaveProperty('wlo');
  });

  it('MCP: Werkzeugbeschreibungen nennen den Parameter wlo und das Kachel-Format, ohne Zusagewort', async () => {
    const { tools } = await client.listTools();
    const plan = tools.find((t) => t.name === 'plan_scenario')!;
    const suche = tools.find((t) => t.name === 'search_oer')!;
    expect(Object.keys((plan.inputSchema as { properties: Record<string, unknown> }).properties)).toContain('wlo');
    expect(JSON.stringify((plan.inputSchema as { properties: Record<string, unknown> }).properties.wlo)).toMatch(/Kachel/);
    expect(suche.description).toMatch(/Kachel/);
    const wloTexte = [suche.description, JSON.stringify((plan.inputSchema as { properties: Record<string, unknown> }).properties.wlo)].join(' ');
    expect(wloTexte).not.toMatch(/passend|geeignet/i);
    // Die Binnendifferenzierung bleibt eigenständig nutzbar.
    for (const name of ['differentiate_plan', 'describe_vocabulary']) expect(tools.map((t) => t.name)).toContain(name);
  });

  it('OpenAPI beschreibt das Kachel-Schema, die Suche und den Parameter wlo von /plan', async () => {
    const res = await app.inject({ method: 'GET', url: '/api/v1/openapi' });
    expect(res.statusCode).toBe(200);
    const o = res.json();
    expect(o.openapi).toMatch(/^3\.1/);
    const kachel = o.components.schemas.WloKachel;
    expect(Object.keys(kachel.properties).sort()).toEqual([...KACHEL_FELDER].sort());
    expect(kachel.required.sort()).toEqual([...KACHEL_FELDER].sort());
    expect(o.paths['/api/oer/wlo-search'].post).toBeDefined();
    const planSchema = o.paths['/api/plan'].post.requestBody.content['application/json'].schema;
    expect(planSchema.properties.wlo).toBeDefined();
    expect(JSON.stringify(o)).not.toMatch(/passend|geeignet/i);
  });
});

describe('kachelLizenz: Schlüssel ohne Aussage', () => {
  it('CUSTOM wird zum Anzeigenamen oder zum Klartext, nie zum bloßen Schlüssel', async () => {
    const { kachelLizenz } = await import('../src/routes/oer.js');
    expect(kachelLizenz({ 'ccm:commonlicense_key': ['CUSTOM'] })).toBe('Eigene Lizenzangabe (siehe Quelle)');
    expect(
      kachelLizenz({ 'ccm:commonlicense_key': ['CUSTOM'], 'ccm:commonlicense_key_DISPLAYNAME': ['YouTube-Standardlizenz'] }),
    ).toBe('YouTube-Standardlizenz');
    expect(kachelLizenz({ 'ccm:commonlicense_key': ['CC_BY_SA'], 'ccm:commonlicense_cc_version': ['4.0'] })).toBe('CC BY-SA 4.0');
    expect(kachelLizenz({ 'ccm:commonlicense_key': ['CC_0'], 'ccm:commonlicense_cc_version': ['1.0'] })).toBe('CC0 1.0');
    expect(kachelLizenz({})).toBeNull();
  });
});
