import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { fileURLToPath } from 'node:url';
import Ajv2020 from 'ajv/dist/2020.js';
import type { FastifyInstance } from 'fastify';
import { ladeSuche32 } from '@fmt/core/fmt3-suche-laden';
import { buildApp } from '../src/app.js';

// REST /api/v3: Suche, Differenzierung, Baukasten (501), Beispiele und OpenAPI (Entscheidung D5).

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..', '..');
const DIST_DATA = path.join(ROOT, 'dist-data');
const FMT3 = path.join(ROOT, 'data', 'fmt3');
const roh = (rel: string) => JSON.parse(fs.readFileSync(path.join(FMT3, rel), 'utf8'));
const FMT4 = path.join(ROOT, 'data', 'fmt4');
const fix = (rel: string) => JSON.parse(fs.readFileSync(path.join(ROOT, 'packages', 'fmt-core', 'test', 'fixtures', 'fmt3', rel), 'utf8'));
const roh4 = (rel: string) => JSON.parse(fs.readFileSync(path.join(FMT4, rel), 'utf8'));
/** Neue Methoden der App (2026-12-04): nicht in den Goldantworten der Lieferung. */
const ERGAENZUNGEN = new Set<string>(roh('ergaenzungen/ergaenzungen.json').reihenfolge);

type Paar = [string, unknown];
type Eintrag = { variant_id: string; klasse: string; status: string };
type GoldFall = {
  satz: string;
  eingabe: { id: string; text?: string; absicht?: string; angaben: Paar[] };
  antwort?: { ergebnis: string; frage?: string; liste: Eintrag[] };
  fehler?: string;
};
const GOLD = JSON.parse(
  zlib.gunzipSync(fs.readFileSync(path.join(ROOT, 'packages', 'fmt-core', 'test', 'fixtures', 'fmt3', 'suche_gold.json.gz'))).toString('utf8')
) as { faelle: GoldFall[] };
const BEISPIELE = GOLD.faelle.filter((f) => f.satz === 'beispiel');
/**
 * Klasse/Status, die seit der Umstellung auf die 4.1-Profile von der Goldantwort abweichen (je Beispiel), mit Grund aus dem
 * Vergleich alt/neu (test/fixtures/abloesung/gruende.json).
 */
const ABWEICHUNGEN: Record<string, string[]> = {
  // Grund a: Der Baustein verlangt heute Schreiben und einen Schreibplatz (F15, F40); die Suche kann das jetzt prüfen.
  B03: ['lernentwicklungsgespraech: Idee/unknown → Idee/conditional']
};

/** Paarform der Goldfälle → Objektform nach eingabe_3.0.schema.json (die Beispiele nennen keine Kategorie doppelt). */
const objektform = (e: GoldFall['eingabe']) => ({ ...e, angaben: Object.fromEntries(e.angaben) });

const ajv = new Ajv2020({ strict: false, allErrors: true });
const pruefeAntwort = ajv.compile(roh4('suche/schemas/antwort.schema.json'));
const pruefeFehler = ajv.compile(roh4('suche/schemas/fehler.schema.json'));
const gueltig = (f: typeof pruefeAntwort, x: unknown) => {
  const ok = f(x);
  return ok ? true : ajv.errorsText(f.errors);
};

describe('REST /api/v3: Suche, Differenzierung, Beispiele, OpenAPI', () => {
  let app: FastifyInstance;
  const post = (url: string, payload: unknown, headers: Record<string, string> = {}) =>
    app.inject({ method: 'POST', url, payload: payload as never, headers: { 'content-type': 'application/json', ...headers } });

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
        llmAllowByok: false,
        llmRateLimitPerMin: 1000,
        llmTimeoutMs: 5000,
        llmCacheMax: 100,
        llmCacheTtlMs: 60000,
        apiRateLimitPerMin: 10000
      }
    });
    await app.ready();
  });
  afterAll(async () => {
    await app.close();
  });

  describe('POST /api/v3/suche: die sieben Beispiele wie die Goldantworten', () => {
    it('es sind sieben Beispiele', () => expect(BEISPIELE).toHaveLength(7));
    for (const fall of BEISPIELE) {
      it(`${fall.eingabe.id}: gleiche Ergebnisart, Klassen und Status je variant_id; schemagültig`, async () => {
        const r = await post('/api/v3/suche', objektform(fall.eingabe));
        if (fall.fehler !== undefined) {
          expect(r.statusCode).toBe(422);
          expect(gueltig(pruefeFehler, r.json())).toBe(true);
          expect(r.json().meldung).toBe(fall.fehler);
          return;
        }
        expect(r.statusCode).toBe(200);
        const ist = r.json();
        expect(gueltig(pruefeAntwort, ist)).toBe(true);
        const soll = fall.antwort!;
        expect(ist.ergebnis).toBe(soll.ergebnis);
        if (soll.ergebnis === 'rueckfrage') {
          expect(ist.frage).toBe(soll.frage);
          return;
        }
        expect(ist.katalogstand.modus).toBe('streng');
        // Eine Variante je Profil (345); die Pilotvarianten experiment:labor/:alltag sind seit der Migration eine (Grund d).
        expect(ist.katalogstand.varianten).toBe(345);
        const gold = new Map(soll.liste.map((e) => [e.variant_id, e]));
        // Aufgegangene Methoden (Zusammenführung) führt die App nicht mehr; alle übrigen Varianten sind dabei.
        expect(ist.liste.length).toBe(ist.katalogstand.varianten);
        const abweichend: string[] = [];
        for (const e of ist.liste as Eintrag[]) {
          if (ERGAENZUNGEN.has(e.variant_id.split(':')[0])) continue;
          // Grund d: experiment:labor/:alltag sind seit der Migration die eine Variante experiment.
          if (e.variant_id === 'experiment') continue;
          const g = gold.get(e.variant_id);
          expect(g, e.variant_id).toBeDefined();
          if (e.klasse !== g!.klasse || e.status !== g!.status) abweichend.push(`${e.variant_id}: ${g!.klasse}/${g!.status} → ${e.klasse}/${e.status}`);
        }
        expect(abweichend.sort(), fall.eingabe.id).toEqual(ABWEICHUNGEN[fall.eingabe.id] ?? []);
      });
    }
  });

  it('die Suche des Servers (aus dist-data) antwortet wie die Suche 3.2.8 aus data/ (ladeSuche32)', async () => {
    const ausData = ladeSuche32(path.join(ROOT, 'data'));
    for (const fall of BEISPIELE.filter((f) => f.fehler === undefined)) {
      const r = await post('/api/v3/suche', objektform(fall.eingabe));
      expect(r.json(), fall.eingabe.id).toEqual(JSON.parse(JSON.stringify(ausData.sucheJson(objektform(fall.eingabe) as never))));
    }
  });

  it('Suche 3.2.8 ist Standard; ?kern=3.0 liefert die Suche 3.0, andere Werte sind Eingabefehler', async () => {
    const eingabe = objektform(BEISPIELE[0].eingabe);
    expect((await post('/api/v3/suche', eingabe)).json().suche_version).toBeTruthy();
    const alt = await post('/api/v3/suche?kern=3.0', eingabe);
    expect(alt.statusCode).toBe(200);
    expect(alt.json().suche_version).toBeUndefined();
    expect((await post('/api/v3/suche?kern=9', eingabe)).statusCode).toBe(422);
  });

  it('GET /api/v3/vertrag/ergaenzung: Ergänzung 3.2 mit Lernort, Zweck und Verbindlichkeit', async () => {
    const r = await app.inject({ method: 'GET', url: '/api/v3/vertrag/ergaenzung' });
    expect(r.statusCode).toBe(200);
    const e = r.json();
    expect(e.kategorien.lernort.werte).toEqual(roh4('suche/vertrag-ergaenzung.json').kategorien.lernort.werte);
    expect(Object.keys(e.verbindlichkeit.werte)).toEqual(['bedingung', 'wunsch', 'kontext', 'rueckfrage']);
    expect(e.verbindlichkeit.standard).toMatchObject({ geraete_nutzung: 'kontext', funktion: 'wunsch' });
    // Früherer Pfad ohne Entsprechung: antwortet weiter, steht aber nicht mehr in der Beschreibung.
    expect(r.headers.deprecation).toBe('true');
  });

  it('Query limit kürzt nur liste und nennt liste_gesamt; Antwort bleibt schemagültig', async () => {
    const eingabe = objektform(BEISPIELE[0].eingabe);
    const voll = (await post('/api/v3/suche', eingabe)).json();
    const r = await post('/api/v3/suche?limit=5', eingabe);
    expect(r.statusCode).toBe(200);
    const k = r.json();
    expect(gueltig(pruefeAntwort, k)).toBe(true);
    expect(k.liste).toEqual(voll.liste.slice(0, 5));
    expect(k.liste_gesamt).toBe(voll.liste.length);
    expect(voll).not.toHaveProperty('liste_gesamt');
    const { liste: _a, liste_gesamt: _b, ...kopfK } = k;
    const { liste: _c, ...kopfV } = voll;
    expect(kopfK).toEqual(kopfV);
  });

  it('Query modus: streng ausdrücklich geht, pilot und Unbekanntes sind Eingabefehler (422)', async () => {
    const eingabe = objektform(BEISPIELE[0].eingabe);
    const s = await post('/api/v3/suche?modus=streng', eingabe);
    expect(s.statusCode).toBe(200);
    expect(s.json().katalogstand.modus).toBe('streng');
    for (const q of ['modus=pilot', 'modus=x', 'limit=0', 'limit=401', 'limit=abc']) {
      const r = await post(`/api/v3/suche?${q}`, eingabe);
      expect(r.statusCode, q).toBe(422);
      expect(gueltig(pruefeFehler, r.json()), q).toBe(true);
    }
  });

  it('422 mit Fehlerobjekt bei Eingabefehlern: kein Objekt, kaputtes JSON, unbekannte Felder, falsche Werte', async () => {
    const faelle: unknown[] = [
      [1, 2],
      'text',
      null,
      { id: 'X1', angaben: { handlung: 'act.gibtsnicht' } },
      { id: 'X2', angaben: {}, extra: 1 },
      { id: 'X3', angaben: { anzahl: -1 } },
      { angaben: {} }
    ];
    for (const f of faelle) {
      const r = await post('/api/v3/suche', JSON.stringify(f));
      expect(r.statusCode, JSON.stringify(f)).toBe(422);
      expect(gueltig(pruefeFehler, r.json()), JSON.stringify(f)).toBe(true);
    }
    for (const kaputt of ['{"id": ', '']) {
      const r = await post('/api/v3/suche', kaputt);
      expect(r.statusCode, kaputt).toBe(422);
      expect(gueltig(pruefeFehler, r.json())).toBe(true);
    }
  });

  it('Text über 4000 Zeichen und überlange Zeichenketten sind Eingabefehler (422), kein 400', async () => {
    for (const n of [4001, 9000]) {
      const r = await post('/api/v3/suche', { id: 'L1', text: 'a'.repeat(n), angaben: { handlung: 'act.recall' } });
      expect(r.statusCode, String(n)).toBe(422);
      expect(gueltig(pruefeFehler, r.json())).toBe(true);
    }
  });

  it('Körper über 100 kB: 413 mit Fehlerobjekt', async () => {
    const gross = JSON.stringify({ id: 'G1', angaben: { handlung: 'act.recall' }, text: 'x'.repeat(110 * 1024) });
    const r = await post('/api/v3/suche', gross);
    expect(r.statusCode).toBe(413);
    expect(gueltig(pruefeFehler, r.json())).toBe(true);
    const d = await post('/api/v3/differenzierung/pruefen', gross);
    expect(d.statusCode).toBe(413);
  });

  it('__proto__ in angaben richtet nichts an (422, kein verändertes Object.prototype)', async () => {
    const r = await post('/api/v3/suche', '{"id":"P1","angaben":{"__proto__":{"polluted":true},"handlung":"act.recall"}}');
    expect(r.statusCode).toBe(422);
    expect(gueltig(pruefeFehler, r.json())).toBe(true);
    expect(({} as Record<string, unknown>).polluted).toBeUndefined();
    const k = await post('/api/v3/suche', '{"id":"P2","angaben":{"constructor":{"prototype":{"polluted":true}},"handlung":"act.recall"}}');
    expect(k.statusCode).toBe(422);
    expect(({} as Record<string, unknown>).polluted).toBeUndefined();
  });

  it('20 gleichzeitige Anfragen liefern dieselben Antworten wie serielle', async () => {
    const eingaben = Array.from({ length: 20 }, (_, i) => objektform(BEISPIELE[i % BEISPIELE.length].eingabe));
    const seriell: string[] = [];
    for (const e of eingaben) seriell.push((await post('/api/v3/suche', e)).body);
    const parallel = await Promise.all(eingaben.map((e) => post('/api/v3/suche', e)));
    expect(parallel.map((r) => r.body)).toEqual(seriell);
  });

  describe('POST /api/v3/differenzierung/pruefen', () => {
    const FAELLE = roh4('regeln/differenzierung-faelle.json').faelle as Array<Record<string, unknown> & { id: string }>;
    const fall = (id: string) => FAELLE.find((f) => f.id === id)!;
    const koerper = (f: Record<string, unknown>) => ({
      anfrage: f.anfrage,
      variante: f.variante,
      anpassungen: f.anpassungen,
      ...(f.verfuegbar !== undefined ? { verfuegbar: f.verfuegbar } : {})
    });
    /** Erwartung als Teilmenge wie faelle() der Referenz. */
    const teilmenge = (ist: unknown, soll: unknown): void => {
      if (soll && typeof soll === 'object' && !Array.isArray(soll)) {
        for (const [k, v] of Object.entries(soll)) teilmenge((ist as Record<string, unknown>)[k], v);
      } else expect(ist).toEqual(soll);
    };

    for (const id of ['B2', 'R1']) {
      it(`${id}: Ergebnis wie die Erwartung des Abnahmefalls`, async () => {
        const f = fall(id);
        const r = await post('/api/v3/differenzierung/pruefen', koerper(f));
        expect(r.statusCode).toBe(200);
        teilmenge(r.json(), f.erwartung);
        expect(r.json().zusagegrenze).toMatch(/Keine Aussage über Lernwirksamkeit/);
      });
    }

    it('V1 (Fehlerfall): 422 mit Fehlerobjekt und der Meldung der Referenz', async () => {
      const f = fall('V1');
      const r = await post('/api/v3/differenzierung/pruefen', koerper(f));
      expect(r.statusCode).toBe(422);
      const j = r.json();
      expect(gueltig(pruefeFehler, j)).toBe(true);
      expect(j.meldung).toContain(f.erwartung_fehler as string);
    });

    it('kein Objekt oder fehlende Teile: 422', async () => {
      for (const b of [[1], { anfrage: { anzahl: 3 } }, 'x']) {
        const r = await post('/api/v3/differenzierung/pruefen', JSON.stringify(b));
        expect(r.statusCode, JSON.stringify(b)).toBe(422);
        expect(gueltig(pruefeFehler, r.json())).toBe(true);
      }
    });
  });

  it('POST /api/v3/baukasten/pruefen: Komposition 3.1 wie die Referenz (Abnahmefälle), Eingabefehler 422', async () => {
    const abnahme = fix('abnahmefaelle-komposition.json') as { faelle: Array<{ id: string; plan: unknown; bausteine: unknown[] }> };
    const gold = new Map(
      (JSON.parse(zlib.gunzipSync(fs.readFileSync(path.join(ROOT, 'packages/fmt-core/test/fmt3/komposition/komposition_abnahme.json.gz'))).toString('utf8')) as Array<{
        id: string;
        ok?: unknown;
        fehler?: string;
      }>).map((g) => [g.id, g])
    );
    for (const f of abnahme.faelle.slice(0, 8)) {
      const r = await post('/api/v3/baukasten/pruefen', { plan: f.plan, bausteine: f.bausteine });
      const g = gold.get(f.id)!;
      if (g.fehler !== undefined) {
        expect(r.statusCode, f.id).toBe(422);
        expect(gueltig(pruefeFehler, r.json())).toBe(true);
      } else {
        expect(r.statusCode, f.id).toBe(200);
        expect(r.json(), f.id).toEqual(JSON.parse(JSON.stringify(g.ok)));
      }
    }
    for (const b of [{}, { plan: 1 }, { plan: {}, x: 1 }, { plan: {}, bausteine: [1] }, { plan: {}, bausteine: [{ id: '' }] }, { plan: {}, bausteine: [{ id: '__proto__' }] }, [1]]) {
      const r = await post('/api/v3/baukasten/pruefen', JSON.stringify(b));
      expect(r.statusCode, JSON.stringify(b)).toBe(422);
      expect(gueltig(pruefeFehler, r.json())).toBe(true);
    }
  });

  it('POST /api/v3/auftrag/pruefen: Planungsauftrag 3.2 wie die Referenz (Szenarien), Eingabefehler 422', async () => {
    const d = fix('szenarien.json') as { bausteine: unknown[]; szenarien: Array<{ id: string; auftrag: unknown }> };
    const gold = new Map(
      (JSON.parse(zlib.gunzipSync(fs.readFileSync(path.join(ROOT, 'packages/fmt-core/test/fmt3/komposition/auftrag_szenarien_3.2.json.gz'))).toString('utf8')) as Array<{
        id: string;
        ok?: unknown;
        fehler?: string;
      }>).map((g) => [g.id, g])
    );
    for (const s of d.szenarien.slice(0, 8)) {
      const r = await post('/api/v3/auftrag/pruefen', { auftrag: s.auftrag, bausteine: d.bausteine });
      const g = gold.get(s.id)!;
      if (g.fehler !== undefined) expect(r.statusCode, s.id).toBe(422);
      else expect(r.json(), s.id).toEqual(JSON.parse(JSON.stringify(g.ok)));
    }
    const r = await post('/api/v3/auftrag/pruefen', { plan: {} });
    expect(r.statusCode).toBe(422);
  });

  it('GET /api/v3/beispiele: die sieben Beispielanfragen mit Referenzantwort aus data/fmt4/suche/beispiele', async () => {
    const r = await app.inject({ method: 'GET', url: '/api/v3/beispiele' });
    expect(r.statusCode).toBe(200);
    const b = r.json() as Array<{ id: string; name: string; eingabe: unknown; antwort: unknown }>;
    const dateien = fs.readdirSync(path.join(FMT4, 'suche', 'beispiele')).filter((f) => f.endsWith('.eingabe.json')).sort();
    expect(b.map((x) => x.name)).toEqual(dateien.map((f) => f.replace('.eingabe.json', '')));
    for (const x of b) {
      expect(x.eingabe).toEqual(roh4(`suche/beispiele/${x.name}.eingabe.json`));
      // Über JSON wird -0 zu 0; verglichen wird daher die JSON-Form der Datei.
      expect(x.antwort).toEqual(JSON.parse(JSON.stringify(roh4(`suche/beispiele/${x.name}.antwort.json`))));
      expect(x.id).toBe((x.eingabe as { id: string }).id);
    }
  });

  it('GET /api/v3/openapi (Alias von /api/openapi): Such- und Prüfpfade unter neuen Namen, und jeder beschriebene Pfad antwortet', async () => {
    const r = await app.inject({ method: 'GET', url: '/api/v3/openapi' });
    expect(r.statusCode).toBe(200);
    const o = r.json();
    expect(o.openapi).toMatch(/^3\.1/);
    const pfade = Object.keys(o.paths).sort();
    expect(pfade).toEqual(
      expect.arrayContaining([
        '/api/checks/order',
        '/api/checks/plan',
        '/api/search/examples',
        '/api/checks/differentiation',
        '/api/bundle',
        '/api/openapi',
        '/api/search',
        '/api/typisierung',
        '/api/bundle/version'
      ])
    );
    expect(pfade.filter((p) => p.includes('/v3/'))).toEqual([]);
    for (const [p, ops] of Object.entries(o.paths as Record<string, Record<string, unknown>>)) {
      for (const m of Object.keys(ops)) {
        const url = p.replace(/\{([^}]+)\}/g, ':$1');
        expect((app as unknown as { hasRoute: (o: object) => boolean }).hasRoute({ method: m.toUpperCase(), url }), `${m} ${p}`).toBe(true);
      }
    }
    // Die Schemas der Suche stehen als Komponenten darin.
    expect(Object.keys(o.components.schemas)).toEqual(expect.arrayContaining(['Eingabe', 'Antwort', 'Fehler']));
  });
});
