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

describe('Befund 4: keine Versionsreste in neuen Antworten', () => {
  const VERSION = /suchkern|fmt21|"\$schema"|"legacy"|"provenienz"|"F\d\d"/;

  it('Vokabulare nennen eine neutrale Quelle', async () => {
    const quellen = new Set(Object.values(store.fmt4.vokabulare).map((v) => v.quelle));
    for (const q of quellen) expect(q).not.toMatch(/fmt\d/);
    expect(store.fmt4.vokabulare.actions.quelle).toBe('vokabulardatei');
    expect(store.fmt4.vokabulare.ablaufmuster.quelle).toBe('register');
    const r = await rufe('describe_vocabulary', { feld: 'actions' });
    expect(r.json.quelle).toBe('vokabulardatei');
    expect((await app.inject({ url: '/api/vocabularies/actions' })).json().quelle).toBe('vokabulardatei');
  });

  it('GET /api/profiles/:kennung ohne Herkunftsfelder, mit ?herkunft=1 vollständig', async () => {
    const r = await app.inject({ url: '/api/profiles/gruppenpuzzle' });
    expect(r.statusCode).toBe(200);
    expect(r.body).not.toMatch(VERSION);
    const j = r.json();
    expect(j.kennung).toBe('gruppenpuzzle');
    expect(j.aussagen.length).toBeGreaterThan(0);
    const voll = (await app.inject({ url: '/api/profiles/gruppenpuzzle?herkunft=1' })).json();
    expect(voll.provenienz).toBeDefined();
    expect(voll.$schema).toBeDefined();
    expect(voll.kuration.fmt3).toBeDefined();
  });

  it('GET /api/facets ohne Herkunftsfelder; vokabular nennt die Vokabular-ID', async () => {
    const r = await app.inject({ url: '/api/facets' });
    expect(r.body).not.toMatch(/"legacy"|"fmt3"|fmt21|"quelle":"fmt/);
    const f = r.json().facetten.find((x: { id: string }) => x.id === 'method.approach');
    expect(f.vokabular).toBe('ansatz');
    const voll = (await app.inject({ url: '/api/facets?herkunft=1' })).json();
    expect(voll.facetten.find((x: { id: string }) => x.id === 'method.approach').legacy).toBeDefined();
  });

  it('Ressource fmt://facets ohne Herkunftsfelder', async () => {
    const r = await client.readResource({ uri: 'fmt://facets' });
    const text = (r.contents[0] as { text: string }).text;
    const j = JSON.parse(text);
    expect(JSON.stringify({ f: j.facetten, s: j.szenarioFacetten, a: j.anfragevertrag })).not.toMatch(/"legacy"|"fmt3"|fmt21|"quelle":"fmt/);
  });
});

describe('Befund 5: Kleinigkeiten', () => {
  it.each([
    ['zeitMin', 'zahl'],
    ['gruppe', 'zahl'],
    ['ohneInternet', 'bool'],
    ['thema', 'text'],
    ['bevorzugt', 'kennungen']
  ])('describe_vocabulary feld %s nennt Typ (und Grenzen) statt „unbekannt“', async (feld, typ) => {
    const r = await rufe('describe_vocabulary', { feld });
    expect(r.fehler, r.text.slice(0, 200)).toBe(false);
    expect(r.json).toMatchObject({ feld, typ });
    if (typ === 'zahl') expect(r.json.grenzen).toBeDefined();
  });

  it('describe_vocabulary feld lernort: die Werte von raum', async () => {
    const r = await rufe('describe_vocabulary', { feld: 'lernort' });
    expect(r.fehler).toBe(false);
    expect(r.json.werte.map((w: { code: string }) => w.code)).toContain('klassenraum');
  });

  it('Widerspruch zwischen Kernfeld und facetten: der Wert oben gilt, mit Hinweis', async () => {
    const r = await rufe('plan_scenario', { umfang: 'kandidaten', limit: 1, raum: 'klassenraum', facetten: { raum: 'draussen' } });
    expect(r.fehler).toBe(false);
    expect(r.json.eingabehinweise?.join(' ')).toMatch(/raum/);
    const gleich = await rufe('plan_scenario', { umfang: 'kandidaten', limit: 1, raum: 'klassenraum', facetten: { 'scenario.room': 'klassenraum' } });
    expect(gleich.json.eingabehinweise).toBeUndefined();
  });

  it('fachbereich: Einzelwert im Schema der Planung und Prüfung, Liste nur in der Suche', () => {
    const typ = (name: string) => JSON.stringify((tools.find((t) => t.name === name)!.inputSchema.properties as Record<string, unknown>).fachbereich);
    for (const name of ['plan_scenario', 'check_plan', 'differentiate_plan', 'search_oer']) expect(typ(name), name).not.toContain('array');
    expect(typ('search_methods')).toContain('array');
  });

  it('Ressourcen kompakt; großes Vokabular begrenzt mit gesamt und Hinweis auf describe_vocabulary', async () => {
    const f = (await client.readResource({ uri: 'fmt://facets' })).contents[0] as { text: string };
    expect(f.text).not.toContain('\n  ');
    const v = (await client.readResource({ uri: 'fmt://vocab/crosswalk:oeh-faecher' })).contents[0] as { text: string };
    expect(v.text).not.toContain('\n  ');
    const j = JSON.parse(v.text);
    expect(j.werte).toHaveLength(100);
    expect(j.gesamt).toBe(414);
    expect(j.hinweis).toMatch(/describe_vocabulary/);
    const klein = JSON.parse(((await client.readResource({ uri: 'fmt://vocab/bildungsstufe' })).contents[0] as { text: string }).text);
    expect(klein.werte).toHaveLength(6);
    expect(klein.hinweis).toBeUndefined();
  });

  it('CORS: Deprecation und Link sind für Browser lesbar', async () => {
    const r = await app.inject({ url: '/api/v1/meta', headers: { origin: 'https://example.org' } });
    const expose = String(r.headers['access-control-expose-headers'] ?? '');
    expect(expose).toMatch(/Deprecation/);
    expect(expose).toMatch(/Link/);
  });
});
