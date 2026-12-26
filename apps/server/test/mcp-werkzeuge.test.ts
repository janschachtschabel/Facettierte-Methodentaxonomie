import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import type { FastifyInstance } from 'fastify';
import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { StreamableHTTPClientTransport } from '@modelcontextprotocol/sdk/client/streamableHttp.js';
import { InMemoryTransport } from '@modelcontextprotocol/sdk/inMemory.js';
import { MCP_HINWEISE } from '@fmt/core';
import { buildApp } from '../src/app.js';
import { loadCatalogStore, type CatalogStore } from '../src/catalog-store.js';
import { createFmtMcpServer } from '../src/mcp/server.js';
import { loadConfig } from '../src/config.js';
import { suchkernSucheKompakt } from '../src/suchkern-antworten.js';

// Zuschnitt der MCP-Werkzeuge (PR 2, Task 3): neun Werkzeuge, eine Begriffswelt (Anfragefelder und Facetten),
// Werkzeugliste unter 10.000 Tokens, Werte als Code oder Bezeichnung, unbekannte Werte mit den nächsten Treffern.

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..', '..');
const NEUN = ['check_plan', 'describe_vocabulary', 'differentiate_plan', 'elaborate_plan', 'get_methods', 'plan_scenario', 'resolve_terms', 'search_methods', 'search_oer'];

type Ergebnis = { isError?: boolean; content: Array<{ type: string; text: string }> };

describe('MCP-Werkzeuge (neuer Zuschnitt)', () => {
  let store: CatalogStore;
  let client: Client;
  let tools: Awaited<ReturnType<Client['listTools']>>['tools'];
  const rufe = async (name: string, args: Record<string, unknown>) => {
    const r = (await client.callTool({ name, arguments: args })) as Ergebnis;
    return { fehler: r.isError === true, json: JSON.parse(r.content[0].text), text: r.content[0].text };
  };

  beforeAll(async () => {
    store = loadCatalogStore(path.join(ROOT, 'dist-data'));
    const server = createFmtMcpServer(store, { ...loadConfig({}), llmApiKey: '' });
    const [a, b] = InMemoryTransport.createLinkedPair();
    client = new Client({ name: 'werkzeuge-test', version: '1.0.0' });
    await Promise.all([server.connect(a), client.connect(b)]);
    tools = (await client.listTools()).tools;
  });
  afterAll(async () => {
    await client.close();
  });

  it('plan_scenario: Merkmale vom Sprachmodell zählen neben dem Stundenleser zur Hälfte, mit merkmaleAusText false ganz', async () => {
    const lesung = Object.fromEntries(
      Object.entries({ ausgangspunkt: 'streitfrage', arbeitsgegenstand: 'positionen', hauptarbeitsform: 'diskutieren-abwaegen', stundenprodukt: 'urteil', zielart: 'urteilen' }).map(
        ([f, wert]) => [f, { wert, p: 0.95, verteilung: { [wert]: 0.95 } }]
      )
    );
    store.stundenleser = { modelId: 'test', koepfe: { ziele: [], klassen: {}, max_len: 8 }, lies: async () => lesung } as never;
    try {
      const args = { text: 'Biologie, Klasse 7, 45 Minuten. Thema: Fotosynthese.', umfang: 'kandidaten', facetten: { hauptarbeitsform: 'experimentieren' } };
      const verteilung = async (extra: object) => (await rufe('plan_scenario', { ...args, ...extra })).json.kriterien.merkmalsverteilung;
      expect((await verteilung({})).hauptarbeitsform).toEqual({ 'diskutieren-abwaegen': 0.475, experimentieren: 0.5 });
      expect((await verteilung({ merkmaleAusText: false })).hauptarbeitsform).toBeUndefined();
      // The plan counts them the same way.
      const kette = async (extra: object) => (await rufe('plan_scenario', { ...args, umfang: 'voll', ...extra })).json.weitereKetten[0].p;
      expect(await kette({})).not.toBe(await kette({ merkmaleAusText: false }));
    } finally {
      store.stundenleser = null;
    }
  });

  it('Merkmalsblatt: describe_vocabulary und GET /api/stundenmerkmale liefern dieselben Werte, der genannte Ansatz kommt im Plan an', async () => {
    const blatt = (await rufe('describe_vocabulary', { feld: 'stundenmerkmale' })).json;
    expect(blatt.merkmale).toHaveLength(11);
    expect(blatt.merkmale.find((m: { feld: string }) => m.feld === 'ansatzfamilie').hoechstens).toBe(2);
    const app = await buildApp({ distDataDir: path.join(ROOT, 'dist-data') });
    try {
      expect((await app.inject({ method: 'GET', url: '/api/stundenmerkmale' })).json()).toEqual(blatt);
    } finally {
      await app.close();
    }
    // Der Weg, den die Hinweise dem Modell nennen: Blatt holen, Werte lesen, in facetten mitgeben.
    expect(MCP_HINWEISE).toContain('"stundenmerkmale"');
    const facetten = {
      ausgangspunkt: 'sachfrage',
      arbeitsgegenstand: 'versuch',
      hauptarbeitsform: 'experimentieren',
      stundenprodukt: 'ergebnissicherung',
      stundenfunktion: 'erarbeitung',
      sozialform: 'gruppen-gleich',
      vorlauf: 'keiner',
      zielart: 'konzepte',
      handlung: 'act.investigate',
      ansatzfamilie: ['approach.forschend'],
      kettennennung: ['problemloesen']
    };
    const plan = await rufe('plan_scenario', { text: 'Chemie, Klasse 8, 45 Minuten. Thema: Verbrennung.', facetten });
    expect(plan.fehler, plan.text.slice(0, 300)).toBe(false);
    expect(plan.json.ansatzVorschlaege[0]).toMatchObject({ id: 'approach.forschend', genannt: true });
    expect(plan.json.pflichtangaben.angenommen).toContainEqual(expect.objectContaining({ feld: 'zieltyp', wert: 'experiment' }));
    expect(plan.json.weitereKetten[0]).toMatchObject({ id: 'problemloesen', genannt: true });
  });

  describe('Werkzeugliste', () => {
    it('genau die neun Werkzeuge', () => {
      expect(tools.map((t) => t.name).sort()).toEqual(NEUN);
    });

    it('die Liste ist kleiner als 10.000 Tokens (35.000 Zeichen); jede Beschreibung höchstens 400 Zeichen, Felder höchstens 120', () => {
      const groesse = JSON.stringify(tools).length;
      expect(groesse / 3.5).toBeLessThan(10000);
      for (const t of tools) {
        expect(t.description!.length, t.name).toBeLessThanOrEqual(400);
        for (const [feld, p] of Object.entries((t.inputSchema.properties ?? {}) as Record<string, { description?: string }>)) {
          expect((p.description ?? '').length, `${t.name}.${feld}`).toBeLessThanOrEqual(120);
        }
      }
    });

    it('keine langen Enum-Listen: höchstens Steuerfelder mit bis zu 6 Werten', () => {
      const enums: Array<{ wo: string; n: number }> = [];
      const sammle = (x: unknown, wo: string) => {
        if (!x || typeof x !== 'object') return;
        if (Array.isArray((x as { enum?: unknown[] }).enum)) enums.push({ wo, n: (x as { enum: unknown[] }).enum.length });
        for (const [k, v] of Object.entries(x)) sammle(v, `${wo}.${k}`);
      };
      for (const t of tools) sammle(t.inputSchema, t.name);
      for (const e of enums) expect(e.n, e.wo).toBeLessThanOrEqual(6);
    });

    it('keine Versionsnummern und keine Begriffe einer früheren Fassung in Namen und Beschreibungen', () => {
      const alles = JSON.stringify(tools);
      for (const muster of [/suchkern/i, /FMT 3/, /\bF\d\d\b/, /\bv1\b/, /\bv3\b/, /\b2\.1\b/, /Merkmal F/, /Sicht(en)?\b/]) expect(alles).not.toMatch(muster);
      for (const alt of ['build_scenario_plan', 'match_scenario', 'list_vocabularies', 'classify_scenario_text', 'adapt_scenario', 'search_wlo_oer', 'get_method"'])
        expect(alles).not.toContain(alt);
    });

    it('die Server-Hinweise sind kurz (≤ 1.500 Zeichen) und nennen nur neue Werkzeuge', () => {
      expect(client.getInstructions()).toBe(MCP_HINWEISE);
      expect(MCP_HINWEISE.length).toBeLessThanOrEqual(1500);
      expect(MCP_HINWEISE).toContain('plan_scenario');
      expect(MCP_HINWEISE).not.toMatch(/build_scenario_plan|match_scenario|classify_scenario_text/);
    });

    it('Ressourcen und Prompts mit neutralen Namen', async () => {
      const { resources } = await client.listResources();
      expect(resources.map((r) => r.uri).sort()).toEqual(['fmt://approaches', 'fmt://catalog/summary', 'fmt://differentiation/options', 'fmt://facets', 'fmt://sequence-patterns']);
      const { resourceTemplates } = await client.listResourceTemplates();
      expect(resourceTemplates.map((r) => r.uriTemplate).sort()).toEqual(['fmt://method/{kennung}', 'fmt://vocab/{id}']);
      const facets = JSON.parse(((await client.readResource({ uri: 'fmt://facets' })).contents[0] as { text: string }).text);
      expect(facets.anfragevertrag.length).toBeGreaterThan(40);
      expect(facets.regeln.length).toBe(13);
      expect(facets.passungsregeln.length).toBeGreaterThan(0);
      expect(facets.schemas.anfrage).toBeTruthy();
      const vok = JSON.parse(((await client.readResource({ uri: 'fmt://vocab/bildungsstufe' })).contents[0] as { text: string }).text);
      expect(vok.werte.map((w: { code: string }) => w.code)).toContain('sek1');
      const { prompts } = await client.listPrompts();
      expect(prompts.map((p) => p.name).sort()).toEqual(['adapt_lesson_differentiation', 'audit_lesson_plan', 'design_learning_scenario']);
      for (const p of prompts) {
        const args = Object.fromEntries((p.arguments ?? []).map((a) => [a.name, 'Mathe, Brüche']));
        const t = JSON.stringify(await client.getPrompt({ name: p.name, arguments: args }));
        expect(t, p.name).not.toMatch(/build_scenario_plan|match_scenario|adapt_scenario|validate_arrangement|suggest_replacements|classify_scenario_text|list_differentiation_options|search_wlo_oer|fmt3_/);
      }
    });
  });

  describe('Werte als Bezeichnung oder Code', () => {
    it('Bezeichnung in facetten wird übersetzt und in uebersetzt gemeldet', async () => {
      const r = await rufe('plan_scenario', { text: 'Mathe Klasse 7, Brüche addieren, 45 Minuten', facetten: { bildungsstufe: 'Sekundarstufe I' } });
      expect(r.fehler, r.text.slice(0, 300)).toBe(false);
      expect(r.json.uebersetzt).toContainEqual({ feld: 'bildungsstufe', eingabe: 'Sekundarstufe I', code: 'sek1' });
    });

    it('„Klasse 7“ im Kernfeld wird über die Begriffsauflösung zu sek1', async () => {
      const r = await rufe('plan_scenario', { text: 'Brüche addieren, 45 Minuten', bildungsstufe: 'Klasse 7' });
      expect(r.fehler, r.text.slice(0, 300)).toBe(false);
      expect(r.json.uebersetzt).toContainEqual({ feld: 'bildungsstufe', eingabe: 'Klasse 7', code: 'sek1' });
      expect(r.json.erkannteKriterien.bildungsstufe).toBe('sek1');
    });

    it('eine Facetten-ID als Schlüssel meint ihr Anfragefeld', async () => {
      const r = await rufe('plan_scenario', { text: 'Brüche addieren', umfang: 'kandidaten', facetten: { 'scenario.sector': 'Sekundarstufe I', 'objective.kind': 'konzepte' } });
      expect(r.fehler, r.text.slice(0, 300)).toBe(false);
      expect(r.json.kriterien).toMatchObject({ bildungsstufe: 'sek1', zielart: 'konzepte' });
    });

    it('ein Tippfehler ist ein Fehler mit höchstens drei Vorschlägen, nicht der ganzen Liste', async () => {
      const r = await rufe('plan_scenario', { text: 'Brüche addieren', bildungsstufe: 'sek 1' });
      expect(r.fehler).toBe(true);
      expect(r.json).toMatchObject({ feld: 'bildungsstufe', eingabe: 'sek 1' });
      expect(r.json.vorschlaege[0].code).toBe('sek1');
      expect(r.json.vorschlaege.length).toBeLessThanOrEqual(3);
      const f = await rufe('search_methods', { fachbereich: 'Mathematk' });
      expect(f.fehler).toBe(true);
      expect(f.json.vorschlaege[0].code).toBe('mathe-informatik');
      expect(f.json.vorschlaege.length).toBeLessThanOrEqual(3);
    });

    it('ein unbekannter Schlüssel nennt die nächsten Felder', async () => {
      const r = await rufe('plan_scenario', { text: 'Brüche', facetten: { bildungstufe: 'sek1' } });
      expect(r.fehler).toBe(true);
      expect(r.json.feld).toBe('bildungstufe');
      expect(r.json.vorschlaege.map((v: { code: string }) => v.code)).toContain('bildungsstufe');
    });
  });

  describe('describe_vocabulary', () => {
    it('ohne Argumente eine kleine Übersicht (< 8.000 Zeichen) mit allen Anfragefeldern', async () => {
      const r = await rufe('describe_vocabulary', {});
      expect(r.text.length).toBeLessThan(8000);
      expect(r.json.anfragefelder.length).toBe(store.fmt4.anfragevertrag.length);
      expect(r.json.anfragefelder.some((z: string) => z.startsWith('bildungsstufe'))).toBe(true);
    });

    it('maxTechnik: vier Werte mit Bezeichnung, Definition und altLabels', async () => {
      const r = await rufe('describe_vocabulary', { feld: 'maxTechnik' });
      expect(r.json.werte).toHaveLength(4);
      for (const w of r.json.werte) {
        expect(w.label).toBeTruthy();
        expect(Array.isArray(w.altLabels)).toBe(true);
      }
      expect(r.json.werte.some((w: { definition?: string }) => w.definition)).toBe(true);
    });

    it('große Vokabulare kommen seitenweise (höchstens 100 je Seite)', async () => {
      const r = await rufe('describe_vocabulary', { feld: 'crosswalk:oeh-faecher' });
      expect(r.json.gesamt).toBe(414);
      expect(r.json.werte.length).toBe(100);
      const s = await rufe('describe_vocabulary', { feld: 'subject.discipline', seite: 2, proSeite: 50 });
      expect(s.json.werte.length).toBe(50);
      expect(s.json.seite).toBe(2);
      expect((await client.callTool({ name: 'describe_vocabulary', arguments: { feld: 'crosswalk:oeh-faecher', proSeite: 101 } })).isError).toBe(true);
    });

    it('Differenzierung, Katalog, Suchvertrag und weitere Argumente eines Werkzeugs', async () => {
      const d = await rufe('describe_vocabulary', { feld: 'differenzierung' });
      expect(d.json.anpassungsvariablen.length).toBeGreaterThan(5);
      expect(d.json.personas.length).toBeGreaterThan(0);
      const k = await rufe('describe_vocabulary', { feld: 'katalog' });
      expect(k.json.ketten.length).toBeGreaterThan(0);
      const v = await rufe('describe_vocabulary', { feld: 'suchvertrag' });
      expect(Object.keys(v.json.kategorien)).toContain('handlung');
      expect(v.json.lernhandlungen.length).toBeGreaterThan(10);
      const a = await rufe('describe_vocabulary', { feld: 'plan_scenario' });
      expect(Object.keys(a.json.argumente.properties)).toContain('lernziele');
    });

    it('ein unbekanntes Feld nennt Vorschläge', async () => {
      const r = await rufe('describe_vocabulary', { feld: 'bildungstufe' });
      expect(r.fehler).toBe(true);
      expect(r.json.vorschlaege.map((v: { code: string }) => v.code)).toContain('bildungsstufe');
    });
  });

  describe('Fähigkeiten der früheren Werkzeuge', () => {
    it('search_methods modus lernhandlung liefert dasselbe wie die interne Suche (früher eigene Suche)', async () => {
      const ein = { id: 'L1', angaben: { handlung: 'act.explain', anzahl: 26 } };
      const r = await rufe('search_methods', { modus: 'lernhandlung', ...ein });
      expect(r.fehler, r.text.slice(0, 300)).toBe(false);
      expect(r.json).toEqual(JSON.parse(JSON.stringify(suchkernSucheKompakt(store.suchkern, store.suchkern.suche32.sucheJson(ein as never, store.suchkern.modusStandard), 10))));
      // Die Lernhandlung als Bezeichnung in facetten, die Gruppengröße als Kernfeld: dieselbe Suche.
      const b = await rufe('search_methods', { modus: 'lernhandlung', id: 'L1', gruppe: 26, facetten: { handlung: 'Erklären' } });
      expect(b.json.liste).toEqual(r.json.liste);
      expect(b.json.uebersetzt).toContainEqual({ feld: 'handlung', eingabe: 'Erklären', code: 'act.explain' });
    });

    it('get_methods: ein Eintrag voll mit Facettenprofil, mehrere mit Vergleich, Tippfehler mit Vorschlag', async () => {
      const voll = await rufe('get_methods', { kennungen: ['gruppenpuzzle'] });
      expect(voll.json.methoden[0].kennung).toBe('gruppenpuzzle');
      expect(voll.json.methoden[0].durchfuehrung ?? voll.json.methoden[0].schritte ?? voll.json.methoden[0].ablauf).toBeTruthy();
      expect(voll.json.methoden[0].profil.length).toBeGreaterThan(0);
      expect(voll.json.methoden[0].pruefstand.hinweis).toMatch(/ungeprüft|geprüft/);
      expect(voll.json.methoden[0].pruefstand.lernhandlungen).toBeDefined();
      expect(voll.text).not.toMatch(/"sichten"/);
      const zwei = await rufe('get_methods', { kennungen: ['gruppenpuzzle', 'abrufquiz'], umfang: 'kurz' });
      expect(zwei.json.methoden).toHaveLength(2);
      expect(zwei.json.vergleich[0].unterschiede.length).toBeGreaterThan(0);
      const falsch = await rufe('get_methods', { kennungen: ['gruppenpuzle'] });
      expect(falsch.fehler).toBe(true);
      expect(falsch.json.vorschlaege[0].code).toBe('gruppenpuzzle');
    });

    it('resolve_terms: Begriffe und Freitext', async () => {
      const r = await rufe('resolve_terms', { begriffe: ['Beamer', { begriff: 'Klasse 7', feld: 'scenario.sector' }], text: 'Mathe Bruchrechnen' });
      expect(r.json.aufloesungen[0].kandidaten[0].wert).toBe('t-projektion');
      expect(r.json.aufloesungen[1]).toMatchObject({ feld: 'bildungsstufe', status: 'eindeutig' });
      expect(r.json.pflichtangaben.fehlt.length).toBeGreaterThan(0);
      expect(JSON.stringify(r.json)).not.toMatch(/build_scenario_plan|match_scenario/);
    });
  });
});

describe('MCP über HTTP (/mcp) gleich wie im Prozess', () => {
  let app: FastifyInstance;
  let client: Client;
  beforeAll(async () => {
    app = await buildApp({
      distDataDir: path.join(ROOT, 'dist-data'),
      config: { ...loadConfig({}), host: '127.0.0.1', llmBaseUrl: '', llmApiKey: '', apiRateLimitPerMin: 100000 }
    });
    const addr = await app.listen({ port: 0, host: '127.0.0.1' });
    client = new Client({ name: 'http-test', version: '1.0.0' });
    await client.connect(new StreamableHTTPClientTransport(new URL('/mcp', addr)));
  });
  afterAll(async () => {
    await client.close();
    await app.close();
  });

  it('dieselben neun Werkzeuge', async () => {
    expect((await client.listTools()).tools.map((t) => t.name).sort()).toEqual(NEUN);
  });
});
