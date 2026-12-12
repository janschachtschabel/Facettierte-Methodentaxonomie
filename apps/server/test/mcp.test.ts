import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import type { FastifyInstance } from 'fastify';
import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { StreamableHTTPClientTransport } from '@modelcontextprotocol/sdk/client/streamableHttp.js';
import { buildApp } from '../src/app.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..', '..');
const DIST_DATA = path.join(ROOT, 'dist-data');
const LEITPLANKEN = [
  'Methoden, Reihenfolge und Kernkomponenten sind vorgegeben und werden nicht geändert.',
  'Aussagen zur Wirksamkeit stammen nur aus dem Katalog, mit Grad, Geltung und Bezug.',
  'Kennzeichne, was übernommen und was erzeugt ist.',
  'Beschreibe Gruppen, keine einzelnen Lernenden.'
];
const EXPECTED_METHOD_COUNT = fs.readdirSync(path.join(ROOT, 'data', 'bausteine')).filter((f) => f.endsWith('.json')).length;

describe('FMT MCP Server (Streamable HTTP /mcp)', () => {
  let app: FastifyInstance;
  let client: Client;
  let baseUrl: string;

  beforeAll(async () => {
    app = await buildApp({
      distDataDir: DIST_DATA,
      config: {
        port: 0,
        host: '127.0.0.1',
        corsOrigin: '*',
        llmBaseUrl: '',
        llmModel: '',
        llmApiKey: '',
        llmAllowByok: true,
        llmRateLimitPerMin: 100,
        llmTimeoutMs: 5000,
        llmCacheMax: 100,
        llmCacheTtlMs: 60000
      }
    });
    const addr = await app.listen({ port: 0, host: '127.0.0.1' });
    baseUrl = addr;

    const transport = new StreamableHTTPClientTransport(new URL('/mcp', baseUrl));
    client = new Client({ name: 'fmt-test-client', version: '1.0.0' });
    await client.connect(transport);
  });

  afterAll(async () => {
    await client.close();
    await app.close();
  });

  it('lists the nine tools, resources, and prompts', async () => {
    const { tools } = await client.listTools();
    const names = tools.map((t) => t.name).sort();
    expect(names).toEqual([
      'check_plan',
      'describe_vocabulary',
      'differentiate_plan',
      'elaborate_plan',
      'get_methods',
      'plan_scenario',
      'resolve_terms',
      'search_methods',
      'search_oer'
    ]);

    const { prompts } = await client.listPrompts();
    expect(prompts.map((p) => p.name).sort()).toEqual([
      'adapt_lesson_differentiation',
      'audit_lesson_plan',
      'design_learning_scenario'
    ]);

    const { resources } = await client.listResources();
    expect(resources.some((r) => r.uri === 'fmt://catalog/summary')).toBe(true);
    expect(resources.some((r) => r.uri === 'fmt://differentiation/options')).toBe(true);
    expect(resources.some((r) => r.uri === 'fmt://facets')).toBe(true);
  });

  it('search_methods filtert nach ohneRaumbedarf und schriftbedarf (Codes des Schemas und Aliasse)', async () => {
    const call = async (args: Record<string, unknown>) => {
      const res = await client.callTool({ name: 'search_methods', arguments: { limit: 100, ...args } });
      expect(res.isError, JSON.stringify(res.content)).toBeFalsy();
      return JSON.parse((res.content as Array<{ text: string }>)[0].text);
    };
    const liest = await call({ schriftbedarf: 'liest' });
    expect(liest.anzahl).toBeGreaterThan(0);
    const lesen = await call({ schriftbedarf: 'lesen' });
    expect(lesen.anzahl).toBe(liest.anzahl);
    const beides = await call({ schriftbedarf: ['liest', 'schreibt'], ohneRaumbedarf: ['bewegungsflaeche'] });
    // Independent expectation from the method files.
    const dir = path.join(ROOT, 'data', 'bausteine');
    const erwartet = fs
      .readdirSync(dir)
      .filter((f) => f.endsWith('.json'))
      .map((f) => JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8')) as { schriftbedarf?: string[]; raumbedarf?: string[] })
      .filter((b) => (b.schriftbedarf || []).length && !(b.raumbedarf || []).includes('bewegungsflaeche')).length;
    expect(erwartet).toBeGreaterThan(0);
    expect(beides.anzahl).toBe(erwartet);
  });

  it('search_methods filtert nach eintragsart; build_scenario_plan nennt genannteHilfen', async () => {
    const call = async (name: string, args: Record<string, unknown>) => {
      const res = await client.callTool({ name, arguments: args });
      expect(res.isError, JSON.stringify(res.content)).toBeFalsy();
      return JSON.parse((res.content as Array<{ text: string }>)[0].text);
    };
    const hilfen = await call('search_methods', { eintragsart: 'hilfe', limit: 100 });
    expect(hilfen.anzahl).toBeGreaterThan(0);
    expect(hilfen.treffer.every((b: { eintragsart?: string }) => b.eintragsart === 'hilfe')).toBe(true);
    const methoden = await call('search_methods', { eintragsart: 'methode', limit: 100 });
    expect(methoden.treffer.some((b: { eintragsart?: string }) => b.eintragsart === 'hilfe')).toBe(false);
    const hilfe = hilfen.treffer[0] as { kennung: string; name: string };
    const name = hilfe.name.replace(/\s*\(.*\)\s*$/, '');
    const plan = await call('plan_scenario', { text: `Deutsch Klasse 5, Märchen, 45 Minuten, mit ${name}`, umfang: 'kompakt' });
    expect(plan.genannteHilfen).toEqual([hilfe.kennung]);
    expect(plan.nichtVerankert.map((n: { baustein: string }) => n.baustein)).not.toContain(hilfe.kennung);
  });

  it('executes search_methods, get_methods (one and compared), plan_scenario (kandidaten), check_plan (regeln, ersatz) and describe_vocabulary', async () => {
    const searchRes = await client.callTool({
      name: 'search_methods',
      arguments: { text: 'jigsaw', limit: 5 }
    });
    const searchJson = JSON.parse((searchRes.content as Array<{ text: string }>)[0].text);
    expect(searchJson.treffer[0].kennung).toBe('gruppenpuzzle');

    const getRes = await client.callTool({ name: 'get_methods', arguments: { kennungen: ['abrufquiz'] } });
    const getJson = JSON.parse((getRes.content as Array<{ text: string }>)[0].text).methoden[0];
    expect(getJson.kennung).toBe('abrufquiz');
    expect(getJson.quellen.length).toBeGreaterThanOrEqual(1);

    const cmpRes = await client.callTool({
      name: 'get_methods',
      arguments: { kennungen: ['lehrervortrag', 'vortrag-prompts'], umfang: 'kurz' }
    });
    const cmpJson = JSON.parse((cmpRes.content as Array<{ text: string }>)[0].text).vergleich[0];
    expect(cmpJson.unterschiede.some((u: { facette: string }) => u.facette === 'engagement')).toBe(true);

    const matchRes = await client.callTool({
      name: 'plan_scenario',
      arguments: { umfang: 'kandidaten', zieltyp: 'konzeptaufbau', bildungsstufe: 'sek1', vorwissen: 'gering', zeitMin: 270 }
    });
    const matchJson = JSON.parse((matchRes.content as Array<{ text: string }>)[0].text);
    expect(matchJson.modus).toBe('ablauf');
    expect(matchJson.pruefung.gueltig).toBe(true);

    // raum is the room field; lernort is still read as its alias and gives the same result.
    const text = 'Biologie Klasse 7 Pflanzen, 45 Minuten';
    const viaRaum = await client.callTool({ name: 'plan_scenario', arguments: { umfang: 'kandidaten', text, raum: 'draussen', ohneSchrift: ['schreiben'] } });
    const viaAlias = await client.callTool({ name: 'plan_scenario', arguments: { umfang: 'kandidaten', text, lernort: 'draussen', ohneSchrift: ['schreiben'] } });
    expect(viaRaum.isError).toBeFalsy();
    const raumJson = JSON.parse((viaRaum.content as Array<{ text: string }>)[0].text);
    const aliasJson = JSON.parse((viaAlias.content as Array<{ text: string }>)[0].text);
    expect(raumJson.kriterien.raum).toBe('draussen');
    expect(raumJson.kriterien.ohneSchrift).toEqual(['schreiben']);
    expect(aliasJson.schritte).toEqual(raumJson.schritte);

    const kompakt = await client.callTool({ name: 'plan_scenario', arguments: { text, umfang: 'kompakt', raum: 'draussen', termine: 1 } });
    expect(kompakt.isError).toBeFalsy();
    const kompaktJson = JSON.parse((kompakt.content as Array<{ text: string }>)[0].text);
    expect(kompaktJson.pflichtangaben).toBeDefined();
    expect(kompaktJson.erkannteKriterien.raum).toBe('draussen');
    const offen = await client.callTool({
      name: 'plan_scenario',
      arguments: { text: 'Sport Klasse 8, Ausdauerlauf, 45 Minuten', umfang: 'kompakt', raum: 'klassenraum', raumBietet: [], zielart: 'kondition', nachweis: 'praktisch' }
    });
    expect(offen.isError, JSON.stringify(offen.content)).toBeFalsy();
    const offenJson = JSON.parse((offen.content as Array<{ text: string }>)[0].text);
    expect(offenJson.offenGruende?.length).toBeGreaterThan(0);
    expect(offenJson.nachweis?.formen).toContain('praktisch');
    const vhs = await client.callTool({
      name: 'plan_scenario',
      arguments: { text: 'VHS Integrationskurs Deutsch A2: beim Arzt, 90 Minuten, 15 Teilnehmende', umfang: 'kompakt' }
    });
    const vhsJson = JSON.parse((vhs.content as Array<{ text: string }>)[0].text);
    expect(vhsJson.pflichtangaben.fehlt).toEqual(expect.any(Array));
    expect(vhsJson.regelmeldungen).toContainEqual(
      expect.objectContaining({ regel: 'schrift-niedriges-sprachniveau', wirkung: 'warnt', grundlage: 'E', quelle: expect.any(String), text: expect.any(String) })
    );

    const valRes = await client.callTool({
      name: 'check_plan',
      arguments: { arrangement: matchJson.arrangement }
    });
    const valJson = JSON.parse((valRes.content as Array<{ text: string }>)[0].text);
    expect(valJson.gueltig).toBe(true);

    const badValRes = await client.callTool({
      name: 'check_plan',
      arguments: {
        arrangement: { typ: 'Arrangement', name: 'Kaputt', reichweite: 'r3', ablauf: { typ: 'Sequenz', teile: 'nope' } }
      }
    });
    const badValJson = JSON.parse((badValRes.content as Array<{ text: string }>)[0].text);
    expect(badValJson.gueltig).toBe(false);
    expect(badValJson.meldungen.some((m: { regel: string }) => m.regel === 'R-00')).toBe(true);

    const repRes = await client.callTool({
      name: 'check_plan',
      arguments: { pruefen: ['ersatz'], arrangement: matchJson.arrangement, pfad: '/ablauf/teile/0' }
    });
    const repJson = JSON.parse((repRes.content as Array<{ text: string }>)[0].text);
    expect(Array.isArray(repJson.kandidaten)).toBe(true);

    const vocabRes = await client.callTool({ name: 'describe_vocabulary', arguments: { feld: 'ansatz' } });
    const vocabJson = JSON.parse((vocabRes.content as Array<{ text: string }>)[0].text);
    expect(vocabJson.werte.length).toBe(12);
    const alleRes = await client.callTool({ name: 'describe_vocabulary', arguments: { feld: 'katalog' } });
    const alle = JSON.parse((alleRes.content as Array<{ text: string }>)[0].text);
    expect(alle.regeln).toHaveLength(16);
    expect(alle.regeln[0]).toEqual(expect.objectContaining({ id: expect.any(String), name: expect.any(String), wirkung: expect.any(String), grundlage: expect.any(String) }));
    expect(alle.raumtypen.map((r: { id: string }) => r.id)).toEqual(expect.arrayContaining(['klassenraum', 'fachraum']));
    expect(alle.zielarten).toHaveLength(12);
    // Rules carry text and W fields like /api/v1/meta; the description names the new lists.
    expect(alle.regeln[0]).toEqual(expect.objectContaining({ text: expect.any(String), wfelder: expect.any(Array) }));
    const { tools: alleTools } = await client.listTools();
    const uebersicht = JSON.parse(((await client.callTool({ name: 'describe_vocabulary', arguments: {} })).content as Array<{ text: string }>)[0].text);
    for (const w of ['Passungsregeln', 'Ketten', 'Planungsprofile']) expect(uebersicht.weitere.katalog).toContain(w);
    expect(alleTools.find((t) => t.name === 'describe_vocabulary')!.description).toContain('katalog');

    // New v1.5 MCP tools: score_differentiation_matrix, build_scenario_plan, elaborate_scenario, generate_phase_material
    const diffRes = await client.callTool({
      name: 'differentiate_plan',
      arguments: { art: 'matrix', personaId: 'languageAndCulture', baustein: 'erfindungsaufgabe', limit: 6 }
    });
    const diffJson = JSON.parse((diffRes.content as Array<{ text: string }>)[0].text);
    expect(diffJson.topRecommendations.length).toBeGreaterThan(0);
    expect(diffJson.alternativeMethoden.length).toBeGreaterThan(0);

    const planRes = await client.callTool({
      name: 'plan_scenario',
      arguments: {
        text: 'Mathematik Bruchrechnen Doppelstunde Klasse 6, 90 Minuten, geringes Vorwissen',
        fach: 'Mathematik',
        thema: 'Bruchrechnen',
        ansatz: ['instruktion', 'uebung'],
        includeWloOer: false
      }
    });
    const planJson = JSON.parse((planRes.content as Array<{ text: string }>)[0].text);
    expect(planJson.pruefung.gueltig).toBe(true);
    expect(planJson.pruefung.dauerMin).toBeLessThanOrEqual(90);
    expect(planJson.thematischeTabelle.length).toBeGreaterThan(0);
    expect(planJson.llmBriefing).toBeUndefined();
    expect(planJson.maschinenlesbar).toBeUndefined();
    expect((planRes.content as Array<{ text: string }>)[0].text.length).toBeLessThan(30000);

    const planVollRes = await client.callTool({
      name: 'plan_scenario',
      arguments: { text: 'Mathematik Bruchrechnen Doppelstunde Klasse 6, 90 Minuten, geringes Vorwissen', umfang: 'voll' }
    });
    const planJsonKompakt = planJson;
    expect(planJsonKompakt.thematischeTabelle.length).toBeGreaterThan(0);
    const planVoll = JSON.parse((planVollRes.content as Array<{ text: string }>)[0].text);
    expect(planVoll.llmBriefing.systemPrompt).toContain('FMT');
    expect(planVoll.maschinenlesbar['@type']).toBe('FmtScenarioPlan');
    expect(planVoll.maschinenlesbar.schemaVersion).toBe('1.6');
    expect(planVoll.maschinenlesbar.thematicRows.length).toBeGreaterThan(0);

    // Regression test from live ChatGPT MCP session: Grundschule Mathematik Bruchteile 45 min analog
    const gsPlanRes = await client.callTool({
      name: 'plan_scenario',
      arguments: {
        text: 'Mathematik Grundschule Bruchteile entdecken: Hälfte und Viertel, handlungsorientiert, entdeckend, anschaulich, kooperativ',
        fach: 'Mathematik',
        thema: 'Bruchteile entdecken: Hälfte und Viertel',
        bildungsstufe: 'primar',
        zeitMin: 45,
        gruppe: 24,
        vorwissen: 'mittel',
        didaktischerAnsatz: 'handlungsorientiert, entdeckend, anschaulich, kooperativ',
        maxTechnik: 't-keine',
        maxVorbereitung: 15,
        ohneInternet: true,
        ohneKI: true,
        includeWloOer: false
      }
    });
    const gsPlan = JSON.parse((gsPlanRes.content as Array<{ text: string }>)[0].text);
    expect(gsPlan.pruefung.gueltig).toBe(true);
    expect(gsPlan.pruefung.dauerMin).toBeLessThanOrEqual(45);
    // 1. Duration sum in thematischeTabelle MUST equal pruefung.dauerMin (fixes 40 vs 45 min mismatch)
    const tableDurSum = gsPlan.thematischeTabelle.reduce((sum: number, r: { durationMin: number }) => sum + r.durationMin, 0);
    expect(tableDurSum).toBe(gsPlan.pruefung.dauerMin);
    // 2. No Sek/Hochschule-only text method like kooperatives-skript in Primarstufe
    expect(gsPlan.thematischeTabelle.map((r: { methodId: string }) => r.methodId)).not.toContain('kooperatives-skript');
    // 3. Matrix must not recommend digital/online measures when maxTechnik='t-keine'
    const allMatrixTops: string[] = gsPlan.lerngruppenUndMatrix.flatMap((g: { matrixTop: string[] }) => g.matrixTop);
    expect(allMatrixTops.some((m) => /digital|online/i.test(m))).toBe(false);
    // 4. Binding client-LLM contract & structured methodenDetails must be returned top-level
    expect(Array.isArray(gsPlan.verbindlicheUmsetzungsregeln)).toBe(true);
    // Compact answers omit the Baukasten import rule together with the `maschinenlesbar` block
    expect(gsPlan.verbindlicheUmsetzungsregeln.length).toBe(4);
    expect(JSON.stringify(gsPlan.verbindlicheUmsetzungsregeln)).not.toContain('maschinenlesbar');
    expect(Array.isArray(gsPlan.methodenDetails)).toBe(true);
    expect(gsPlan.methodenDetails.length).toBe(gsPlan.thematischeTabelle.length);
    expect(gsPlan.methodenDetails[0].status).toBeTruthy();
    expect(Array.isArray(gsPlan.methodenDetails[0].durchfuehrung)).toBe(true);

    // Verify match_scenario parity on Doppelstunde starter text
    const matheMatchRes = await client.callTool({
      name: 'plan_scenario',
      arguments: { umfang: 'kandidaten',
        text: 'Mathematik Bruchrechnen Doppelstunde Klasse 6, 90 Minuten, geringes Vorwissen',
        ansatz: ['instruktion', 'uebung'],
        gruppe: 26
      }
    });
    const matheMatch = JSON.parse((matheMatchRes.content as Array<{ text: string }>)[0].text);
    expect(matheMatch.modus).toBe('ablauf');
    expect(matheMatch.kette.id).toBe('prozedur');
    expect(matheMatch.pruefung.gueltig).toBe(true);
    expect(matheMatch.pruefung.dauerMin).toBeLessThanOrEqual(90);

    const elabRes = await client.callTool({
      name: 'elaborate_plan',
      arguments: {
        arrangement: matchJson.arrangement,
        fach: 'Physik',
        thema: 'Dichte',
        oerRessourcen: [{ titel: 'PhET Dichte', wwwurl: 'https://phet.colorado.edu/de/simulations/density' }]
      }
    });
    const elabJson = JSON.parse((elabRes.content as Array<{ text: string }>)[0].text);
    expect(elabJson.quelle).toBe('deterministisch');
    expect(elabJson.thematischeTabelle.length).toBeGreaterThan(0);
    expect(elabJson.ausarbeitung).toContain('Dichte');
    expect(elabJson.llmBriefing.userPrompt).toContain('phet.colorado.edu');

    const matRes = await client.callTool({
      name: 'elaborate_plan',
      arguments: { teil: 'material', baustein: 'abrufquiz', fach: 'Physik', thema: 'Dichte', materialTyp: 'quiz' }
    });
    const matJson = JSON.parse((matRes.content as Array<{ text: string }>)[0].text);
    expect(matJson.quelle).toBe('deterministisch');
    expect(matJson.material).toContain('Abrufquiz');
    expect(matJson.llmBriefing.userPrompt).toContain('MATERIALTYP: quiz');

    const clsRes = await client.callTool({
      name: 'resolve_terms',
      arguments: { text: 'Kooperatives Lernen 2 x 45 Minuten Klasse 7 mit DaZ-Kindern' }
    });
    const clsJson = JSON.parse((clsRes.content as Array<{ text: string }>)[0].text);
    expect(clsJson.kriterien.zeitMin).toBe(90);
    expect(clsJson.matrixMerkmale.selectedValues.sprachkompetenz).toBe('sprachkompetenz-gering');

    // 14th MCP tool: adapt_scenario (standalone free-text chat scenario AND FMT arrangement)
    const adaptFreeRes = await client.callTool({
      name: 'differentiate_plan',
      arguments: {
        scenarioText: 'Deutsch Klasse 5 Satzglieder erarbeiten mit Arbeitsblatt, 45 Minuten, ohne Geräte, ohne Internet',
        lerngruppenText: '6 DaZ-Kinder, 2 mit LRS und 4 leistungsstarke Kinder',
        bildungsstufe: 'sek1',
        zeitMin: 45
      }
    });
    const adaptFree = JSON.parse((adaptFreeRes.content as Array<{ text: string }>)[0].text);
    expect(adaptFree.udlBasis.length).toBeGreaterThan(0);
    expect(adaptFree.konflikte.length).toBeGreaterThan(0);
    expect(adaptFree.phasenAnpassungen.length).toBe(3);
    expect(adaptFree.verbindlicheUmsetzungsregeln.length).toBeGreaterThanOrEqual(4);
    expect(adaptFree.udlBasis.every((u: { meta: { ebene: string; technik: string } }) => u.meta.ebene !== 'organisation-system' && u.meta.technik === 'analog')).toBe(true);

    const adaptArrRes = await client.callTool({
      name: 'differentiate_plan',
      arguments: {
        arrangement: matchJson.arrangement,
        lerngruppenText: '5 DaZ-Kinder und 4 leistungsstarke Kinder',
        maxTechnik: 't-keine',
        ohneInternet: true
      }
    });
    const adaptArr = JSON.parse((adaptArrRes.content as Array<{ text: string }>)[0].text);
    expect(adaptArr.phasenAnpassungen.length).toBeGreaterThanOrEqual(4);
    expect(adaptArr.phasenAnpassungen[0].baustein).toBeTruthy();
    expect(adaptArr.phasenAnpassungen[0].methodenKontext).toBeDefined();

    // Standalone 1-method adaptation via `baustein` shortcut + the differentiation options of describe_vocabulary
    const optRes = await client.callTool({ name: 'describe_vocabulary', arguments: { feld: 'differenzierung' } });
    const optJson = JSON.parse((optRes.content as Array<{ text: string }>)[0].text);
    expect(optJson.anzahlMassnahmen).toBe(172);
    expect(optJson.schnellProfile.length).toBeGreaterThanOrEqual(8);
    expect(optJson.anpassungsvariablen.length).toBeGreaterThanOrEqual(8);
    // C5: no blocked category, each value names Tausch or Hilfe with source
    const kats = optJson.anpassungsvariablen.flatMap((v: { kategorien: unknown[] }) => v.kategorien) as Array<{
      id: string;
      auspraegungen: Array<{ id: string; teilgruppe?: { antwort: string; quelle?: string } }>;
    }>;
    expect(kats.find((k) => k.id === 'sensorische')).toBeUndefined();
    expect(optJson.gesperrteKategorien[0].id).toBe('sensorische');
    expect(kats.flatMap((k) => k.auspraegungen).find((a) => a.id === 'vorwissen-gering')?.teilgruppe).toMatchObject({ vorgesehen: 'tausch', bedingung: 'nur wenn die Methode den Grund auslöst und nur uniform ist' });
    const filtered = JSON.parse(
      ((await client.callTool({ name: 'describe_vocabulary', arguments: { feld: 'differenzierung', suche: 'sensorische' } })).content as Array<{ text: string }>)[0].text
    );
    expect(filtered.anpassungsvariablen.flatMap((v: { kategorien: Array<{ id: string }> }) => v.kategorien).some((k: { id: string }) => k.id === 'sensorische')).toBe(false);

    // adapt_scenario: groups with ohneSchrift/ohneBewegung; blocked value gives text, no error
    const adaptGrp = JSON.parse(
      ((await client.callTool({
        name: 'differentiate_plan',
        arguments: {
          baustein: 'cornell-methode',
          bildungsstufe: 'sek1',
          gruppen: [
            { id: 'regel', label: 'Klasse' },
            { id: 'g1', label: 'Ohne Schreiben', ohneSchrift: ['schreiben'], ohneBewegung: true },
            { id: 'g2', label: 'Lerntyp', selectedValues: { sensorische: 'sensorische-visuell' } }
          ]
        }
      })).content as Array<{ text: string }>)[0].text
    );
    const imp = adaptGrp.phasenAnpassungen[0].teilgruppenImpulse as Array<{ groupId: string; antwort: string }>;
    expect(['tausch', 'hilfe']).toContain(imp.find((i) => i.groupId === 'g1')!.antwort);
    expect(adaptGrp.gesperrt).toEqual([expect.objectContaining({ gruppe: 'Lerntyp' })]);

    const scoreC5 = JSON.parse(
      ((await client.callTool({
        name: 'differentiate_plan',
        arguments: { art: 'matrix', selectedValues: { vorwissen: 'vorwissen-gering', sensorische: 'sensorische-visuell' }, baustein: 'gruppenpuzzle', bildungsstufe: 'sek1' }
      })).content as Array<{ text: string }>)[0].text
    );
    expect(scoreC5.merkmale[0]).toMatchObject({ wert: 'vorwissen-gering', vorgesehen: 'tausch', bedingung: 'nur wenn die Methode den Grund auslöst und nur uniform ist' });
    expect(scoreC5.merkmale[0]).not.toHaveProperty('antwort');
    expect(scoreC5.gesperrt[0].kategorie).toBe('sensorische');

    const singleMethodRes = await client.callTool({
      name: 'differentiate_plan',
      arguments: {
        baustein: 'gruppenpuzzle',
        lerngruppenText: '4 DaZ-Kinder, 2 mit ADHS, 3 Leistungsstarke',
        bildungsstufe: 'sek1',
        maxTechnik: 't-keine',
        ohneInternet: true
      }
    });
    const singleMethod = JSON.parse((singleMethodRes.content as Array<{ text: string }>)[0].text);
    expect(singleMethod.phasenAnpassungen.length).toBe(1);
    expect(singleMethod.phasenAnpassungen[0].baustein).toBe('gruppenpuzzle');
    expect(singleMethod.phasenAnpassungen[0].methodenKontext?.kernkomponente.length).toBeGreaterThan(0);

    const quickScoreRes = await client.callTool({
      name: 'differentiate_plan',
      arguments: { art: 'matrix', quickProfileId: 'daz', baustein: 'gruppenpuzzle', bildungsstufe: 'sek1', maxTechnik: 't-keine' }
    });
    const quickScore = JSON.parse((quickScoreRes.content as Array<{ text: string }>)[0].text);
    // The DaZ preset no longer carries the blocked category sensorische (Lerntypen, teilgruppen.json) nor a special
    // need in language (DaZ is second-language acquisition, fix wave C): two values.
    expect(quickScore.selectedCount).toBe(2);
    expect(quickScore.topRecommendations.length).toBeGreaterThan(0);
  });

  it('reads MCP resources fmt://catalog/summary and fmt://facets (with the rules)', async () => {
    const summary = await client.readResource({ uri: 'fmt://catalog/summary' });
    const parsed = JSON.parse((summary.contents[0] as { text: string }).text);
    expect(parsed.anzahl).toBe(EXPECTED_METHOD_COUNT);
    expect(parsed.creator).toBe('Jan Schachtschabel');

    // Verify CORS header survives reply.hijack() on /mcp
    const corsRes = await fetch(new URL('/mcp', baseUrl), {
      method: 'POST',
      headers: {
        Origin: 'https://example.org',
        'Content-Type': 'application/json',
        Accept: 'application/json, text/event-stream'
      },
      body: JSON.stringify({
        jsonrpc: '2.0',
        id: 99,
        method: 'initialize',
        params: { protocolVersion: '2025-03-26', capabilities: {}, clientInfo: { name: 'cors-check', version: '1.0' } }
      })
    });
    expect(corsRes.status).toBe(200);
    expect(corsRes.headers.get('access-control-allow-origin')).toBeTruthy();

    const rules = await client.readResource({ uri: 'fmt://facets' });
    const parsedRules = JSON.parse((rules.contents[0] as { text: string }).text);
    expect(parsedRules.regeln.length).toBe(13);
  });

  it('kennzeichnet Fehler mit isError', async () => {
    const parse = (r: unknown) => JSON.parse(((r as { content: Array<{ text: string }> }).content)[0].text);
    const unknown = await client.callTool({ name: 'get_methods', arguments: { kennungen: ['gibt-es-nicht'] } });
    expect(unknown.isError).toBe(true);
    expect(parse(unknown).fehler).toContain('gibt-es-nicht');

    const cmp = await client.callTool({ name: 'get_methods', arguments: { kennungen: ['abrufquiz', 'nope'] } });
    expect(cmp.isError).toBe(true);

    const path = await client.callTool({
      name: 'check_plan',
      arguments: { pruefen: ['ersatz'], arrangement: { typ: 'Arrangement', name: 'x', reichweite: 'r3', ablauf: { typ: 'Sequenz', teile: [] } }, pfad: '/ablauf/teile/9' }
    });
    expect(path.isError).toBe(true);

    const ok = await client.callTool({ name: 'get_methods', arguments: { kennungen: ['abrufquiz'] } });
    expect(ok.isError).toBeFalsy();
  });

  it('nennt erlaubte Werte über describe_vocabulary und weist unbekannte Werte ab', async () => {
    const parse = (r: unknown) => JSON.parse(((r as { content: Array<{ text: string }> }).content)[0].text);
    const codes = async (feld: string) => (parse(await client.callTool({ name: 'describe_vocabulary', arguments: { feld } })).werte as Array<{ code: string }>).map((w) => w.code);
    expect(await codes('zieltyp')).toContain('konzeptaufbau');
    expect(await codes('maxTechnik')).toContain('t-keine');
    expect(await codes('bildungsstufe')).toEqual(expect.arrayContaining(['sek1', 'primar']));
    expect(await codes('vorwissen')).toEqual(expect.arrayContaining(['gering', 'mittel', 'hoch']));
    expect(await codes('ansatz')).toContain('kooperativ');
    expect(await codes('zielart')).toEqual(expect.arrayContaining(['fakten', 'konzepte', 'prozeduren', 'problemloesen', 'bewegung', 'kondition', 'urteilen', 'gestalten', 'handlung']));
    // Every request field is accepted by plan_scenario (kandidaten), in facetten or at the top level.
    const ok = await client.callTool({
      name: 'plan_scenario',
      arguments: { umfang: 'kandidaten', text: 'Einstieg', raum: 'klassenraum', facetten: { raumBietet: ['wandflaeche'], ohneSchrift: 'schreiben', termine: 2, nachweis: 'muendlich', zielart: 'konzepte', begleitziel: 'sozial' } }
    });
    expect(ok.isError, JSON.stringify(ok.content).slice(0, 300)).toBeFalsy();
    const { tools } = await client.listTools();
    for (const t of tools.filter((x) => x.name === 'plan_scenario')) {
      expect(t.description!.toLowerCase()).not.toContain('lernort');
      const descs = Object.values((t.inputSchema.properties || {}) as Record<string, { description?: string }>).map((p) => p.description || '');
      expect(descs.join(' ').toLowerCase()).not.toContain('lernort');
    }

    const bad = await client.callTool({ name: 'plan_scenario', arguments: { umfang: 'kandidaten', text: 'Einstieg', maxTechnik: 'quatsch' } });
    expect(bad.isError).toBe(true);
    expect((bad.content as Array<{ text: string }>)[0].text).toContain('maxTechnik');
  });

  it('plan_scenario kennt dieselben Felder wie REST /match; planungsprofil kommt an (Fix-Welle D, Punkt 2)', async () => {
    const parse = (r: unknown) => JSON.parse(((r as { content: Array<{ text: string }> }).content)[0].text);
    const felder = (await (await fetch(new URL('/api/v1/fields', baseUrl))).json()) as Array<{ feld: string; werte?: Array<{ code: string }> }>;
    const uebersicht = parse(await client.callTool({ name: 'describe_vocabulary', arguments: {} })).anfragefelder as string[];
    for (const f of felder) {
      expect(uebersicht.some((z) => z.startsWith(f.feld + ' ') || z.startsWith(f.feld + ':')), 'Anfragefeld ' + f.feld).toBe(true);
      if (!f.werte) continue;
      const vok = (parse(await client.callTool({ name: 'describe_vocabulary', arguments: { feld: f.feld } })).werte as Array<{ code: string }>).map((w) => w.code);
      // Bekannte Abweichungen der Daten (offener Punkt): der Matcher kennt drei Zielarten mehr, das Vokabular „uebergreifend“.
      const bekannt: Record<string, string[]> = { zielart: ['metakognitiv', 'einstellungen', 'psychomotorik'], fachbereich: ['uebergreifend'] };
      const ohne = (xs: string[]) => xs.filter((x) => !(bekannt[f.feld] ?? []).includes(x));
      expect(ohne(vok), f.feld).toEqual(ohne(f.werte.map((w) => w.code)));
    }
    const anfrage = { text: 'Mathe Klasse 8, lineare Funktionen, 45 Minuten', planungsprofil: 'erwachsenenbildung', komplexitaet: 'hoch', sprachniveau: 'b1', lehrende: 2, thema: 'Steigung', einheit: 'Reihe Funktionen', bewertet: true };
    const mcp = parse(await client.callTool({ name: 'plan_scenario', arguments: { umfang: 'kandidaten', ...anfrage } }));
    const rest = await (await fetch(new URL('/api/v1/match', baseUrl), { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(anfrage) })).json();
    expect(rest.planungsprofil).toBe('erwachsenenbildung');
    expect(mcp.planungsprofil).toBe('erwachsenenbildung');
    for (const f of ['planungsprofil', 'komplexitaet', 'sprachniveau', 'lehrende', 'thema', 'einheit', 'bewertet']) expect(mcp.kriterien[f], f).toEqual(rest.kriterien[f]);
    expect(mcp.kriterien.einheit).toBe('Reihe Funktionen');
  });

  it('Entwurf: Sicherung aus dem Prüfschritt, nicht aus der Eingangsdiagnose oder der Wiederkehr (Fix-Welle D, Punkt 4)', async () => {
    const parse = (r: unknown) => JSON.parse(((r as { content: Array<{ text: string }> }).content)[0].text);
    const text = 'Biologie Klasse 7, Fotosynthese, 45 Minuten';
    const plan = parse(await client.callTool({ name: 'plan_scenario', arguments: { text, umfang: 'voll' } }));
    const rest = await (await fetch(new URL('/api/v1/plan', baseUrl), { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ text, umfang: 'voll' }) })).json();
    for (const p of [plan, rest]) {
      const f = Object.fromEntries((p.entwurf.kernfelder as Array<{ id: string; inhalt: string }>).map((k) => [k.id, k.inhalt]));
      const teile = p.maschinenlesbar.arrangement.ablauf.teile as Array<{ typ: string; baustein: string }>;
      const name = (id: string) => (p.methodenDetails as Array<{ kennung: string; name: string }>).find((m) => m.kennung === id)?.name || id;
      expect(f.lernerfolg).not.toContain(name(teile[0].baustein));
      // The repetition is never the securing step; it stands in its own line as taking place in later sessions (Q1).
      expect(f.lernerfolg).not.toMatch(/\*\*(?:Sicherung|Prüfschritt):\*\*[^\n]*Wiederkehr/);
      expect(f.lernerfolg).toMatch(/^- \*\*Wiederkehr in Folgestunden:\*\* .+ \(3× à \d+ min, außerhalb der 45 min\)$/m);
      expect(f.reflexion).not.toMatch(/Wiederkehr/);
      expect(f.reflexion).toContain(name(teile.filter((t) => t.typ !== 'Wiederkehr').at(-1)!.baustein));
    }
  });

  it('Entwurf: Lernvoraussetzungen nennen nur genannte Teilgruppen, ohne Matrixwerte (Fix-Welle D, Punkt 5)', async () => {
    const parse = (r: unknown) => JSON.parse(((r as { content: Array<{ text: string }> }).content)[0].text);
    const lv = (p: { entwurf: { kernfelder: Array<{ id: string; inhalt: string }> } }) => p.entwurf.kernfelder.find((k) => k.id === 'lernvoraussetzungen')!.inhalt;
    const post = async (body: object) =>
      (await fetch(new URL('/api/v1/plan', baseUrl), { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ umfang: 'voll', ...body }) })).json();
    const text = 'Mathe Klasse 8, lineare Funktionen, 45 Minuten';
    for (const p of [await post({ text }), parse(await client.callTool({ name: 'plan_scenario', arguments: { text, umfang: 'voll' } }))]) {
      const t = lv(p);
      expect(t).toContain('- **Teilgruppen:** keine angegeben');
      expect(t).not.toMatch(/Basisunterstützung|Vertiefung|\(\+\d+\)/);
      // The default groups stay in the plan's matrix.
      expect((p.lerngruppenUndMatrix as Array<{ id: string }>).map((g) => g.id)).toContain('basis');
    }
    const mitAngaben = lv(await post({ text, vorwissen: 'gering' }));
    expect(mitAngaben).toContain('- **Vorwissen:** gering');
    const genannt = lv(await post({ text: 'Mathematik Klasse 7, 28 Kinder, davon 5 DaZ-Kinder, Bruchrechnen, 45 Minuten' }));
    expect(genannt).toMatch(/DaZ/);
    expect(genannt).not.toMatch(/\(\+\d+\)|Top-Maßnahmen/);
    const uebergeben = lv(await post({ text, gruppen: [{ id: 'regel', label: 'Regelgruppe' }, { id: 'lese', label: 'Leseförderung', count: 4, profile: 'liest langsam' }] }));
    expect(uebergeben).toContain('Leseförderung (4): liest langsam');
  });

  it('kürzt die Vorschlagsliste von match_scenario', async () => {
    const parse = (r: unknown) => JSON.parse(((r as { content: Array<{ text: string }> }).content)[0].text);
    const std = parse(await client.callTool({ name: 'plan_scenario', arguments: { umfang: 'kandidaten', text: 'Einstieg Bruchrechnen Klasse 6' } }));
    expect(std.modus).toBe('phase');
    expect(std.vorschlaege.length).toBe(10);
    expect(std.vorschlaegeGesamt).toBeGreaterThan(10);
    const three = parse(await client.callTool({ name: 'plan_scenario', arguments: { umfang: 'kandidaten', text: 'Einstieg Bruchrechnen Klasse 6', limit: 3 } }));
    expect(three.vorschlaege.length).toBe(3);
    expect(three.vorschlaege[0].baustein).toBe(std.vorschlaege[0].baustein);
  });

  it('übernimmt im Text genannte Teilgruppen in den Szenarioplan', async () => {
    const parse = (r: unknown) => JSON.parse(((r as { content: Array<{ text: string }> }).content)[0].text);
    const plan = parse(
      await client.callTool({
        name: 'plan_scenario',
        arguments: { text: 'Mathematik Klasse 7, 28 Kinder, davon 5 DaZ-Kinder, 2 mit ADHS und 4 sehr leistungsstarke Kinder, Bruchrechnen, 45 Minuten' }
      })
    );
    const groups = plan.lerngruppenUndMatrix as Array<{ id: string; count?: number }>;
    expect(groups.find((g) => g.id === 'daz')?.count).toBe(5);
    expect(groups.find((g) => g.id === 'vertiefung')?.count).toBe(4);
    expect(groups.find((g) => g.id === 'regel')?.count).toBe(17);
    // Each named group gets its own measures, not those of the average learner
    const top = (id: string) => (plan.lerngruppenUndMatrix as Array<{ id: string; matrixTop: string[] }>).find((g) => g.id === id)!.matrixTop.join(' | ');
    expect(top('vertiefung')).toMatch(/Hohe Anforderungen|Erweiterte Ziele|Anspruchsvolle/);
    expect(top('vertiefung')).not.toBe(top('daz'));
    expect(top('daz')).not.toMatch(/Mittlere Anforderungen|Standardziele/);

    const alle = parse(
      await client.callTool({ name: 'plan_scenario', arguments: { text: 'Mathematik Klasse 7, 25 Kinder, davon 25 DaZ-Kinder, Bruchrechnen, 45 Minuten' } })
    );
    expect((alle.lerngruppenUndMatrix as Array<{ id: string }>).map((g) => g.id)).toEqual(['daz']);
    expect(plan.erkannteKriterien.fachbereich).toBe('mathe-informatik');

    const ohne = parse(await client.callTool({ name: 'plan_scenario', arguments: { text: 'Mathematik Klasse 7, Bruchrechnen, 45 Minuten' } }));
    expect((ohne.lerngruppenUndMatrix as Array<{ id: string }>).map((g) => g.id)).toEqual(['basis', 'regel', 'vertiefung']);
  });
  it('build_scenario_plan: Entwurf für n15 nutzt Sitzung, Studierende, Modul und führt sieben Kernfelder (Paket D, D2)', async () => {
    const call = async (name: string, args: Record<string, unknown>) => {
      const res = await client.callTool({ name, arguments: args });
      expect(res.isError, JSON.stringify(res.content)).toBeFalsy();
      return JSON.parse((res.content as Array<{ text: string }>)[0].text);
    };
    const text = 'Hochschule, Seminar Statistik, 90 Minuten, 25 Studierende, Prüfungsform Klausur';
    const voll = await call('plan_scenario', { text, umfang: 'voll' });
    expect(voll.entwurf.planungsprofil.id).toBe('hochschule');
    expect(voll.entwurf.kernfelder.map((k: { id: string }) => k.id)).toEqual(['rahmendaten', 'lernvoraussetzungen', 'ziele', 'einordnung', 'verlauf', 'lernerfolg', 'reflexion']);
    const entwurf = JSON.stringify(voll.entwurf);
    for (const w of ['Sitzung', 'Studierende', 'Modul', 'Tätigkeit der Lehrenden']) expect(entwurf, w).toContain(w);
    expect(voll.entwurf.module.every((m: { inhalt: string }) => m.inhalt === '')).toBe(true);
    for (const satz of LEITPLANKEN) expect(voll.llmBriefing.systemPrompt, satz).toContain(satz);
    expect(voll.llmBriefing.systemPrompt).toContain('Verlaufsplan der Sitzung');
    const kompakt = await call('plan_scenario', { text, umfang: 'kompakt' });
    expect(kompakt.planungsprofil).toMatchObject({ id: 'hochschule', angenommen: false, einheit: 'Sitzung' });

    const ohne = await call('plan_scenario', { text: 'Fotosynthese, Lichtreaktion, 45 Minuten', umfang: 'voll' });
    expect(JSON.stringify(ohne)).not.toContain('Sekundarstufe I');
    expect(ohne.entwurf.planungsprofil).toMatchObject({ id: 'schule', angenommen: true });
    expect(JSON.stringify(ohne.entwurf)).toContain('Bildungsstufe nicht angegeben');
    expect(ohne.pflichtangaben.angenommen.map((a: { feld: string }) => a.feld)).toContain('planungsprofil');
  });

  it('build_scenario_plan: Begleitziel als Feld und aus dem Text, begleitstrang auch kompakt, Entwurf nennt Begleitziel und Begleitstrang (Paket D, D3)', async () => {
    const call = async (name: string, args: Record<string, unknown>) => {
      const res = await client.callTool({ name, arguments: args });
      expect(res.isError, JSON.stringify(res.content)).toBeFalsy();
      return JSON.parse((res.content as Array<{ text: string }>)[0].text);
    };
    const text = 'Physik Klasse 8, Stromkreis, 45 Minuten';
    const kompakt = await call('plan_scenario', { text, begleitziel: ['selbstregulation'], umfang: 'kompakt' });
    expect(kompakt.begleitstrang).toHaveLength(1);
    expect(kompakt.begleitstrang[0]).toMatchObject({ begleitziel: 'selbstregulation', position: 'ende' });
    expect(kompakt.regelmeldungen.map((m: { regel: string }) => m.regel)).toContain('begleitziel-braucht-termine');
    const ohne = await call('plan_scenario', { text, umfang: 'kompakt' });
    expect(ohne.begleitstrang).toBeUndefined();
    const voll = await call('plan_scenario', { text: `${text}, soziales Lernen stärken`, umfang: 'voll' });
    expect(voll.erkannteKriterien.begleitziel).toEqual(['sozial']);
    // The topic stays the topic: the accompanying goal does not enter it.
    expect(voll.thema).toBe('Stromkreis');
    const ziele = voll.entwurf.kernfelder.find((k: { id: string }) => k.id === 'ziele').inhalt;
    expect(ziele).toContain('Soziales Lernen');
    expect(ziele).toContain(`Begleitstrang (Vorschlag): ${voll.begleitstrang[0].name}`);
  });

  it('elaborate_scenario nimmt begleitziel und begleitstrang an und nennt sie im Feld Ziele (Paket D, D3)', async () => {
    const plan = JSON.parse(
      ((await client.callTool({ name: 'plan_scenario', arguments: { text: 'Physik Klasse 8, Stromkreis, 45 Minuten', begleitziel: ['selbstregulation'], umfang: 'voll' } })).content as Array<{ text: string }>)[0].text
    );
    const res = await client.callTool({
      name: 'elaborate_plan',
      arguments: { arrangement: plan.maschinenlesbar.arrangement, thema: 'Stromkreis', begleitziel: ['selbstregulation'], begleitstrang: plan.begleitstrang }
    });
    expect(res.isError, JSON.stringify(res.content)).toBeFalsy();
    const j = JSON.parse((res.content as Array<{ text: string }>)[0].text);
    const ziele = j.entwurf.kernfelder.find((k: { id: string }) => k.id === 'ziele').inhalt;
    expect(ziele).toContain('Selbstregulation');
    expect(ziele).toContain(`Begleitstrang (Vorschlag): ${plan.begleitstrang[0].name}, ${plan.begleitstrang[0].dauerMin} min am Ende (Selbstregulation)`);
  });

  it('elaborate_scenario liefert den Entwurf mit sieben Kernfeldern und die Leitplanken im Briefing (Paket D, D2)', async () => {
    const plan = JSON.parse(
      ((await client.callTool({ name: 'plan_scenario', arguments: { text: 'Volkshochschule, Kochkurs Grundtechniken, 3 Stunden, 12 Teilnehmende', umfang: 'voll' } })).content as Array<{ text: string }>)[0].text
    );
    const res = await client.callTool({
      name: 'elaborate_plan',
      arguments: { arrangement: plan.maschinenlesbar.arrangement, thema: 'Kochkurs', planungsprofil: 'erwachsenenbildung' }
    });
    const j = JSON.parse((res.content as Array<{ text: string }>)[0].text);
    expect(j.entwurf.kernfelder).toHaveLength(7);
    expect(j.ausarbeitung).toContain('Tätigkeit der Kursleitung');
    for (const satz of LEITPLANKEN) expect(j.llmBriefing.systemPrompt, satz).toContain(satz);
  });
});
