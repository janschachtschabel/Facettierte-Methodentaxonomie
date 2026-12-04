import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import type { FastifyInstance } from 'fastify';
import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { StreamableHTTPClientTransport } from '@modelcontextprotocol/sdk/client/streamableHttp.js';
import { InMemoryTransport } from '@modelcontextprotocol/sdk/inMemory.js';
import { fmt3 } from '@fmt/core';
import { buildApp } from '../src/app.js';
import type { CatalogStore } from '../src/catalog-store.js';
import { createFmtMcpServer } from '../src/mcp/server.js';
import { loadConfig } from '../src/config.js';

// MCP-Werkzeuge von FMT 3.0 (D6): fmt3_search, fmt3_contract, fmt3_features, fmt3_method, fmt3_check_differentiation.

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..', '..');
const roh = (rel: string) => JSON.parse(fs.readFileSync(path.join(ROOT, 'data', 'fmt3', rel), 'utf8'));
const UI = roh('regeln/ui_texte_3.1.json');
const B01 = roh('beispiele/01_suche_zielpassung.eingabe.json');

type Ergebnis = { isError?: boolean; content: Array<{ type: string; text: string }> };

describe('MCP FMT 3.0', () => {
  let app: FastifyInstance;
  let client: Client;
  const rufe = async (name: string, args: Record<string, unknown>) => {
    const r = (await client.callTool({ name, arguments: args })) as Ergebnis;
    return { fehler: r.isError === true, json: JSON.parse(r.content[0].text), text: r.content[0].text };
  };

  beforeAll(async () => {
    app = await buildApp({
      distDataDir: path.join(ROOT, 'dist-data'),
      config: { ...loadConfig({}), host: '127.0.0.1', llmBaseUrl: '', llmApiKey: '', apiRateLimitPerMin: 100000 }
    });
    const addr = await app.listen({ port: 0, host: '127.0.0.1' });
    client = new Client({ name: 'fmt3-test', version: '1.0.0' });
    await client.connect(new StreamableHTTPClientTransport(new URL('/mcp', addr)));
  });
  afterAll(async () => {
    await client.close();
    await app.close();
  });

  it('die fünf Werkzeuge sind registriert; fmt3_search nennt die KI-Hinweise in der Beschreibung', async () => {
    const { tools } = await client.listTools();
    const namen = tools.map((t) => t.name);
    for (const n of ['fmt3_search', 'fmt3_contract', 'fmt3_features', 'fmt3_method', 'fmt3_check_differentiation', 'fmt3_check_plan', 'fmt3_check_order']) expect(namen).toContain(n);
    const suche = tools.find((t) => t.name === 'fmt3_search')!;
    // Heute ist keine Katalogangabe geprüft: die Hinweise mit dem Satz „alle Katalogangaben ungeprüft“ (K6).
    for (const h of fmt3.fmt3KiHinweise(true)) expect(suche.description).toContain(h);
  });

  describe('fmt3_search', () => {
    it('kompakt: Ergebnis, nächste Frage, Zusagegrenzen, Katalogstand, Hinweise und höchstens 10 Einträge', async () => {
      const { fehler, json } = await rufe('fmt3_search', B01);
      expect(fehler).toBe(false);
      expect(json.ergebnis).toBe('liste');
      expect(json.hinweise).toEqual(fmt3.fmt3KiHinweise(true));
      expect(json.zusagegrenzen).toEqual(UI.zusagegrenzen);
      expect(Object.keys(json.katalogstand).sort()).toEqual(['modus', 'varianten']);
      expect(json.katalogstand.modus).toBe('streng');
      expect('naechste_frage' in json).toBe(true);
      expect(json.liste).toHaveLength(10);
      expect(json.liste_gesamt).toBe(json.katalogstand.varianten);
      for (const e of json.liste) {
        expect(Object.keys(UI.klassen)).toContain(e.klasse.name);
        expect(e.klasse.label).toBe(UI.klassen[e.klasse.name].label);
        expect(e.klasse.erklaerung).toBe(UI.klassen[e.klasse.name].erklaerung);
        expect(Object.values(UI.datengrundlage)).toContain(e.datengrundlage);
        expect(typeof e.name).toBe('string');
        expect(Array.isArray(e.offen)).toBe(true);
        for (const v of e.vorbehalte) {
          expect(['Wunsch nicht erfüllt', 'Hinweis aus dem Methodenkatalog', 'Wunsch nicht belegt']).toContain(v.ursache);
          expect(v.text).not.toMatch(/\{\w+\}/);
        }
        // Kompakt: kein Entscheidungsnachweis, keine Rohnachweise.
        expect(e).not.toHaveProperty('nachweise');
        expect(e).not.toHaveProperty('entscheidungsnachweis');
      }
    });

    it('offene Punkte erscheinen als Rückfragetext aus ui_texte, wo es einen gibt', async () => {
      const { json } = await rufe('fmt3_search', { id: 'M1', angaben: { handlung: 'act.recall', anzahl: 24, zeit: 20 }, limit: 50 });
      const offen = json.liste.flatMap((e: { offen: string[] }) => e.offen) as string[];
      expect(offen.length).toBeGreaterThan(0);
      expect(offen).toContain(UI.rueckfragen.supports_writing);
      for (const t of offen) expect(Object.values(UI.rueckfragen).includes(t) || t.startsWith('Noch offen: ')).toBe(true);
    });

    it('verlangte Tätigkeit: je Eintrag steht, ob der Katalog genau diese Tätigkeit nennt; die Abdeckung wird einmal gesagt', async () => {
      type E = { kennung: string; taetigkeit: string; offen: string[] };
      const { json } = await rufe('fmt3_search', { id: 'M1t', angaben: { handlung: 'act.explain', anzahl: 26 }, limit: 400 });
      const liste = json.liste as E[];
      const mit = liste.filter((e) => e.taetigkeit.includes('Der Katalog nennt diese Tätigkeit'));
      const andere = liste.filter((e) => e.taetigkeit.includes('Der Katalog nennt sie für die Methode nicht'));
      const ohne = liste.filter((e) => e.taetigkeit.includes('keine Angabe'));
      expect(mit.map((e) => e.kennung)).toContain('tps');
      // Seit Datenbank 3.2.7 trägt der Katalog für jede Methode eine Tätigkeitsangabe; die Gruppenbildung hat bekannt keine
      // Lernhandlung (leere Angabe) und nennt damit eine andere als die verlangte.
      expect(ohne).toEqual([]);
      expect(andere.map((e) => e.kennung)).toContain('gruppenbildung-zufall');
      expect(andere.length).toBeGreaterThan(0);
      expect(mit.length + andere.length + ohne.length).toBe(liste.length);
      expect(json.katalogabdeckung).toContain(`Nur für ${mit.length} von ${json.liste_gesamt} Einträgen nennt der Katalog die verlangte Tätigkeit`);
      for (const e of ohne) expect(e.offen.some((t) => t.includes('die Katalogangabe der Methode fehlt'))).toBe(true);
      for (const e of mit) expect(e.offen.some((t) => t.includes('die Katalogangabe der Methode ist ungeprüft)'))).toBe(true);
      for (const e of andere) expect(e.offen.some((t) => t.includes('nennt eine andere Tätigkeit und ist ungeprüft)'))).toBe(true);
      for (const e of [...andere, ...ohne]) expect(e.taetigkeit).toContain('Der Platz in der Liste sagt nichts über die Tätigkeit.');
    });

    it('verlangte Tätigkeit: eine Methode mit anderer Katalogtätigkeit gilt nicht als genannt', async () => {
      type E = { kennung: string; taetigkeit: string };
      // cocktail-party trägt im Katalog nur „erklären“.
      const { json } = await rufe('fmt3_search', { id: 'M1v', angaben: { handlung: 'act.perform_movement', anzahl: 26 }, limit: 400 });
      const liste = json.liste as E[];
      const cp = liste.find((e) => e.kennung === 'cocktail-party')!;
      expect(cp.taetigkeit).toContain('Der Katalog nennt sie für die Methode nicht');
      expect(cp.taetigkeit).not.toContain('Der Katalog nennt diese Tätigkeit');
      const mit = liste.filter((e) => e.taetigkeit.includes('Der Katalog nennt diese Tätigkeit'));
      expect(mit.length).toBeLessThan(20);
      expect(json.katalogabdeckung).toContain(`Nur für ${mit.length} von ${json.liste_gesamt} Einträgen`);
    });

    it('mehrere verlangte Tätigkeiten: je Tätigkeit ein Satz, zu Hause ohne Katalogangabe', async () => {
      type E = { kennung: string; taetigkeit: string };
      const angaben = { handlung: 'act.explain', handlung2: 'act.compare', handlung_zuhause: 'act.read', zeit_zuhause: 20, anzahl: 26 };
      const { json } = await rufe('fmt3_search', { id: 'M1w', angaben, limit: 400 });
      const tps = (json.liste as E[]).find((e) => e.kennung === 'tps')!;
      expect(tps.taetigkeit.match(/Verlangt /g)).toHaveLength(3);
      expect(tps.taetigkeit).toContain('Der Katalog nennt diese Tätigkeit');
      expect(tps.taetigkeit).toContain('Der Katalog nennt sie für die Methode nicht');
      expect(tps.taetigkeit).toContain('(zu Hause): Der Katalog trägt dazu für die Methode keine Angabe.');
      expect(json.katalogabdeckung).toMatch(/Nur für 0 von \d+ Einträgen nennt der Katalog alle verlangten Tätigkeiten \(ungeprüft\), für \d+ weitere einen Teil davon/);
    });

    it('ohne verlangte Tätigkeit: kein Feld, kein Satz', async () => {
      const ohneHandlung = await rufe('fmt3_search', { id: 'M1u', angaben: { anzahl: 26 }, limit: 5 });
      expect(ohneHandlung.json).not.toHaveProperty('katalogabdeckung');
      for (const e of ohneHandlung.json.liste ?? []) expect(e).not.toHaveProperty('taetigkeit');
    });

    it('keine Rückfrage nach Angaben, die die Anfrage schon macht (handlung, anzahl, zeit); offen bleibt die Katalogangabe', async () => {
      const angaben = { handlung: 'act.explain', anzahl: 26, zeit: 15 };
      const { json } = await rufe('fmt3_search', { id: 'M1b', angaben, limit: 400 });
      const offen = json.liste.flatMap((e: { offen: string[] }) => e.offen) as string[];
      expect(offen.length).toBeGreaterThan(0);
      for (const merkmal of ['actions', 'participants', 'available_time_seconds']) expect(offen, merkmal).not.toContain(UI.rueckfragen[merkmal]);
      // Was wirklich fehlt, wird weiter erfragt (wie naechste_frage).
      expect(offen).toContain(UI.rueckfragen[json.naechste_frage.merkmal]);
      expect(offen).toContain(UI.rueckfragen.supports_writing);
      // Die gemachte Angabe ist offen, weil die Katalogangabe der Methode ungeprüft ist oder fehlt; das sagt der Text.
      const anzahl = offen.find((t) => t.startsWith('Noch offen: Anzahl der Lernenden'));
      expect(anzahl).toBeDefined();
      expect(anzahl).toContain('26');
      expect(anzahl).toMatch(/Katalogangabe der Methode ist ungeprüft oder fehlt/);
      expect(offen.some((t) => t.startsWith('Noch offen: Zeit') && t.includes('15'))).toBe(true);
      expect(offen.some((t) => t.startsWith('Noch offen: Lernhandlung'))).toBe(true);
      for (const t of offen) expect(Object.values(UI.rueckfragen).includes(t) || t.startsWith('Noch offen: ')).toBe(true);
      for (const t of offen) for (const w of UI.verbotene_wendungen as string[]) expect(t.toLowerCase(), t).not.toContain(w);
      // Ohne anzahl und zeit stehen die Rückfragen danach wieder da.
      const ohne = (await rufe('fmt3_search', { id: 'M1c', angaben: { handlung: 'act.explain' }, limit: 400 })).json;
      const offenOhne = ohne.liste.flatMap((e: { offen: string[] }) => e.offen) as string[];
      expect(offenOhne).toContain(UI.rueckfragen.participants);
      expect(offenOhne).toContain(UI.rueckfragen.available_time_seconds);
      expect(offenOhne).not.toContain(UI.rueckfragen.actions);
    });

    it('Vorbehalte nach Ursache im Klartext (Wunsch nicht erfüllt / Hinweis aus dem Methodenkatalog)', async () => {
      const { json } = await rufe('fmt3_search', {
        id: 'M2',
        angaben: { handlung: 'act.explain', austausch: 'exchange', stufe: 'primar-2', vorwissen: 'keins', anzahl: 24, zeit: 45, raum: ['schreibplatz'] },
        limit: 400
      });
      const alle = json.liste.flatMap((e: { vorbehalte: { ursache: string; text: string }[] }) => e.vorbehalte);
      const katalog = alle.filter((v: { ursache: string }) => v.ursache === 'Hinweis aus dem Methodenkatalog');
      expect(katalog.length).toBeGreaterThan(0);
      expect(katalog[0].text).toMatch(/^Der Methodenkatalog nennt: /);
    });

    it('ohne id, mit Text: die Anfrage bekommt eine Kennung; Rückfrage ohne Lernhandlung', async () => {
      const { fehler, json } = await rufe('fmt3_search', { text: 'Bitte plane verbindlich', angaben: { anzahl: 20 } });
      expect(fehler).toBe(false);
      expect(json.ergebnis).toBe('rueckfrage');
      expect(json.frage).toBe(UI.rueckfragen.actions);
      expect(json.hinweise).toEqual(fmt3.fmt3KiHinweise(true));
    });

    it('umfang voll liefert die Rohantwort des Kerns wie REST', async () => {
      const { json } = await rufe('fmt3_search', { ...B01, umfang: 'voll' });
      const rest = (await app.inject({ method: 'POST', url: '/api/v3/suche', payload: B01 })).json();
      expect(json).toEqual(rest);
    });

    it('Suche 3.2.8: Lernort, Verbindlichkeit, Platz und Gleichstand in der kompakten Antwort', async () => {
      const eingabe = roh('suche/beispiele/05_hoeren_gleichstand.eingabe.json');
      const { fehler, json } = await rufe('fmt3_search', eingabe);
      expect(fehler).toBe(false);
      const rest = (await app.inject({ method: 'POST', url: '/api/v3/suche', payload: eingabe })).json();
      expect(json.quittung_3_2).toEqual(rest.quittung_3_2);
      expect(json.gleichstand_spitze).toBe(rest.gleichstand_spitze);
      expect(json.liste[0].platz).toBe(1);
      if (rest.gleichstand_spitze > 1) {
        expect(json.hinweis_gleichstand).toBe(rest.hinweis_gleichstand);
        expect(json.liste[0].gleichrang).toBe(rest.gleichstand_spitze);
      }
      const v = await rufe('fmt3_search', { id: 'V1', angaben: { handlung: 'act.recall' }, verbindlichkeit: { zeit: 'vielleicht' } });
      expect(v.fehler).toBe(true);
      expect(v.json.kategorie).toBe('verbindlichkeit');
    });

    it('Eingabefehler: isError mit der Meldung des Kerns', async () => {
      const { fehler, json } = await rufe('fmt3_search', { id: 'B06', angaben: { handlung: 'act.recall', raum: 'labor' } });
      expect(fehler).toBe(true);
      expect(json).toEqual({ fehler: 'EingabeFehler', meldung: 'B06: raum muss eine Menge sein, nicht str', kategorie: 'raum' });
    });

    it('__proto__ in angaben über HTTP: der Körper wird abgewiesen, nichts verändert', async () => {
      await expect(
        client.callTool({ name: 'fmt3_search', arguments: JSON.parse('{"id":"P1","angaben":{"__proto__":{"polluted":true},"handlung":"act.recall"}}') })
      ).rejects.toThrow();
      expect(({} as Record<string, unknown>).polluted).toBeUndefined();
    });

    it('__proto__ als eigener Schlüssel in angaben (stdio, JSON.parse): Eingabefehler, kein verändertes Object.prototype', async () => {
      const server = createFmtMcpServer((app as unknown as { fmtStore: CatalogStore }).fmtStore);
      const [a, b] = InMemoryTransport.createLinkedPair();
      const c = new Client({ name: 'proto', version: '1.0.0' });
      await Promise.all([server.connect(a), c.connect(b)]);
      const args = JSON.parse('{"id":"P1","angaben":{"__proto__":{"polluted":true},"handlung":"act.recall"}}');
      expect(Object.keys(args.angaben)).toContain('__proto__');
      const r = (await c.callTool({ name: 'fmt3_search', arguments: args })) as Ergebnis;
      expect(({} as Record<string, unknown>).polluted).toBeUndefined();
      expect(r.isError).toBe(true);
      expect(r.content[0].text).toContain('unbekannte Kategorie __proto__');
      await c.close();
    });
  });

  it('fmt3_contract: Kategorien mit Typ und Werten, Lernhandlungen mit deutschem Label und Definition', async () => {
    const { json } = await rufe('fmt3_contract', {});
    const vertrag = roh('regeln/eingabevertrag_3.0.json');
    expect(Object.keys(json.kategorien)).toEqual(Object.keys(vertrag.kategorien));
    expect(json.kategorien.raum).toMatchObject({ typ: 'menge', werte: ['schreibplatz', 'stellflaeche', 'fachausstattung'] });
    expect(json.kategorien.handlung.werte).toBe('vokabular:actions');
    const actions = roh('vokabulare/actions_3.0.json');
    expect(json.lernhandlungen).toHaveLength(actions.terms.length);
    expect(json.lernhandlungen[0]).toEqual({ id: actions.terms[0].id, label: actions.terms[0].pref_label_de, definition: actions.terms[0].definition_de });
    expect(json.absicht.werte).toEqual(['suche', 'zielpassung']);
    // Das Beispiel ist eine gültige Anfrage.
    expect((await rufe('fmt3_search', json.beispiel)).fehler).toBe(false);
  });

  describe('fmt3_features', () => {
    it('ohne Filter: 55 Merkmale mit Label, Sicht, W-Fragen, Träger und Definition', async () => {
      const { json } = await rufe('fmt3_features', {});
      expect(json.merkmale).toHaveLength(55);
      expect(json.sichten).toHaveLength(6);
      const f03 = json.merkmale.find((m: { id: string }) => m.id === 'F03');
      expect(f03).toMatchObject({ id: 'F03', label: expect.any(String), sicht: { id: expect.any(String) }, w_fragen: expect.any(Array), traeger: expect.any(Array), definition: expect.any(String) });
    });
    it('Filter sicht und id', async () => {
      const s = (await rufe('fmt3_features', { sicht: 'time' })).json;
      expect(s.merkmale.length).toBeGreaterThan(0);
      expect(s.merkmale.every((m: { sicht: { id: string } }) => m.sicht.id === 'time')).toBe(true);
      const i = (await rufe('fmt3_features', { id: 'F15' })).json;
      expect(i.merkmale.map((m: { id: string }) => m.id)).toEqual(['F15']);
    });
    it('vokabular: ein Vokabular mit Begriffen; unbekannt ist ein Fehler', async () => {
      const v = (await rufe('fmt3_features', { vokabular: 'capabilities' })).json;
      expect(v.id).toBe('capabilities');
      expect(v.begriffe.length).toBe(roh('vokabulare/capabilities_3.0.json').terms.length);
      const x = await rufe('fmt3_features', { vokabular: 'gibtsnicht' });
      expect(x.fehler).toBe(true);
    });
  });

  describe('fmt3_method', () => {
    it('Aussagen im Klartext nach Sichten, Suchfähigkeit, offene Kurationspunkte, Hinweis „ungeprüft“', async () => {
      const { fehler, json } = await rufe('fmt3_method', { kennung: 'abc-liste' });
      expect(fehler).toBe(false);
      expect(json.kennung).toBe('abc-liste');
      expect(json.hinweis).toMatch(/Alle Aussagen sind ungeprüft/);
      expect(json.suchfaehig.wert).toBe('nein');
      expect(Array.isArray(json.kuration_offen)).toBe(true);
      expect(json.sichten.length).toBeGreaterThan(0);
      const aussagen = json.sichten.flatMap((s: { merkmale: { aussagen: { wert: string; pruefstand: string }[] }[] }) => s.merkmale.flatMap((m) => m.aussagen));
      expect(aussagen.length).toBe(roh('methoden/abc-liste.json').merkmale.length);
      expect(aussagen.every((a: { wert: unknown }) => typeof a.wert === 'string')).toBe(true);
      expect(aussagen.every((a: { pruefstand: string }) => /ungeprüft/i.test(a.pruefstand))).toBe(true);
    });
    it('eine in Z1–Z3 aufgegangene Kennung führt zur behaltenen Methode und sagt das', async () => {
      const { json } = await rufe('fmt3_method', { kennung: 'partnerinterview' });
      expect(json.kennung).toBe('drei-schritt-interview');
      expect(json.angefragt).toBe('partnerinterview');
      expect(json.hinweis_kennung).toMatch(/aufgegangen/);
    });

    it('unbekannte Kennung: Fehler', async () => {
      expect((await rufe('fmt3_method', { kennung: 'gibtsnicht' })).fehler).toBe(true);
    });
  });

  describe('fmt3_check_differentiation', () => {
    const FAELLE = roh('regeln/differenzierung_faelle_3.0.json').faelle as Array<Record<string, unknown> & { id: string }>;
    const koerper = (f: Record<string, unknown>) => ({
      anfrage: f.anfrage,
      variante: f.variante,
      anpassungen: f.anpassungen,
      ...(f.verfuegbar !== undefined ? { verfuegbar: f.verfuegbar } : {})
    });
    it('wie der REST-Endpunkt', async () => {
      const f = FAELLE.find((x) => x.id === 'B2')!;
      const m = await rufe('fmt3_check_differentiation', koerper(f));
      const r = (await app.inject({ method: 'POST', url: '/api/v3/differenzierung/pruefen', payload: koerper(f) })).json();
      expect(m.fehler).toBe(false);
      expect(m.json).toEqual(r);
    });
    it('Fehlerfall: isError mit der Meldung', async () => {
      const f = FAELLE.find((x) => x.id === 'V1')!;
      const m = await rufe('fmt3_check_differentiation', koerper(f));
      expect(m.fehler).toBe(true);
      expect(m.json.fehler).toBe('EingabeFehler');
      expect(m.json.meldung).toContain(f.erwartung_fehler as string);
    });
  });

  describe('fmt3_check_plan und fmt3_check_order (Komposition 3.1, Auftrag 3.2)', () => {
    it('wie die REST-Endpunkte, Eingabefehler als isError', async () => {
      const fall = (roh('regeln/abnahmefaelle_komposition_3.1.json').faelle as Array<{ plan: unknown; bausteine: unknown[] }>)[0];
      const m = await rufe('fmt3_check_plan', { plan: fall.plan, bausteine: fall.bausteine });
      const r = (await app.inject({ method: 'POST', url: '/api/v3/baukasten/pruefen', payload: { plan: fall.plan, bausteine: fall.bausteine } })).json();
      expect(m.fehler).toBe(false);
      expect(m.json).toEqual(r);
      const d = roh('regeln/szenarien_3.2.json') as { bausteine: unknown[]; szenarien: Array<{ auftrag: unknown }> };
      const a = await rufe('fmt3_check_order', { auftrag: d.szenarien[0].auftrag, bausteine: d.bausteine });
      const ra = (await app.inject({ method: 'POST', url: '/api/v3/auftrag/pruefen', payload: { auftrag: d.szenarien[0].auftrag, bausteine: d.bausteine } })).json();
      expect(a.json).toEqual(ra);
      const f = await rufe('fmt3_check_plan', { plan: {}, bausteine: [{ x: 1 }] });
      expect(f.fehler).toBe(true);
      expect(f.json.fehler).toBe('EingabeFehler');
      for (const id of ['', '__proto__']) expect((await rufe('fmt3_check_plan', { plan: {}, bausteine: [{ id }] })).json.fehler).toBe('EingabeFehler');
      const g = await rufe('fmt3_check_plan', { plan: { ...fall.plan, anfrage: { ...fall.plan.anfrage, anzahl: 20_000_000 } }, bausteine: fall.bausteine });
      expect(g.json.meldung).toMatch(/Grenze der App/);
    });
  });

  it('build_scenario_plan trägt die Ablaufprüfung (Geschichte, 90 min: keine Textlupe ohne Entwurf)', async () => {
    const plan = await rufe('build_scenario_plan', {
      text: 'Geschichtsunterricht im Klassenraum, 90 Minuten. Das Leben im alten Rom. Die Kinder vergleichen Alltag, Schule und Freizeit der Römer mit ihrem eigenen Leben.'
    });
    expect(Array.isArray(plan.json.ablaufBefunde)).toBe(true);
    expect(plan.json.ablaufBefunde.filter((b: { art: string }) => b.art === 'voraussetzung')).toEqual([]);
  });

  it('die Planungswerkzeuge nennen die ungeprüfte Ablaufvorlage (K9) und fmt3_search, in Beschreibung und Antwort', async () => {
    const { tools } = await client.listTools();
    for (const n of ['build_scenario_plan', 'match_scenario', 'elaborate_scenario', 'adapt_scenario']) {
      expect(tools.find((t) => t.name === n)!.description, n).toContain(fmt3.FMT3_ABLAUF_HINWEIS);
    }
    const plan = await rufe('build_scenario_plan', { text: 'Klasse 7 Englisch, Vokabeln wiederholen, 45 Minuten, 26 Lernende, Klassenraum' });
    expect(plan.json.ablaufvorlage).toBe(fmt3.FMT3_ABLAUF_HINWEIS);
    const match = await rufe('match_scenario', { text: 'Klasse 7 Englisch, Vokabeln wiederholen, 45 Minuten, 26 Lernende, Klassenraum', modus: 'ablauf' });
    expect(match.json.ablaufvorlage).toBe(fmt3.FMT3_ABLAUF_HINWEIS);
  });
});
