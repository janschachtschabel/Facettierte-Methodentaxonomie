/**
 * Neutrale REST-Pfade unter /api; die früheren Pfade unter /api/v1 antworten als Alias gleich, mit Deprecation- und
 * Link-Header; die unter /api/v3 sind beendet (410 mit Link und ersatz).
 */
import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import type { FastifyInstance } from 'fastify';
import { buildApp } from '../src/app.js';
import { loadConfig } from '../src/config.js';
import { BEENDET, WEITERLEITUNGEN, registrierteRouten } from '../src/routes/aliasse.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..', '..');
const DIST_DATA = path.join(ROOT, 'dist-data');

/** Beispielwerte für Pfadparameter und Körper je neuem Pfad (Körper so gewählt, dass nichts nach außen geht). */
const PARAMETER: Record<string, string> = { kennung: 'gruppenpuzzle', id: 'actions' };
const KOERPER: Record<string, unknown> = {
  '/api/match': { text: 'Mathe Klasse 7, Brüche addieren, 45 Minuten' },
  '/api/plan': { text: 'Mathe Klasse 7, Brüche addieren, 45 Minuten', umfang: 'kompakt' },
  '/api/terms': { begriffe: ['Sekundarstufe I', 'Beamer'] },
  '/api/classify': { text: 'Gruppenarbeit in Klasse 5' },
  '/api/text-signals': { text: 'Gruppenarbeit in Klasse 5' },
  '/api/oer/wlo-search': {},
  '/api/search': { id: 'X', angaben: { handlung: 'act.explain' } }
};
const QUERY: Record<string, string> = { '/api/methods': '?text=Gruppenarbeit&limit=3', '/api/match': '?text=Mathe' };

/** Laufzeitangaben weglassen, die bei zwei Aufrufen verschieden sind. */
const ohneLaufzeit = (x: unknown): unknown =>
  Array.isArray(x)
    ? x.map(ohneLaufzeit)
    : x && typeof x === 'object'
      ? Object.fromEntries(Object.entries(x).filter(([k]) => !['dauerMs', 'builtAt', 'zeitMs'].includes(k)).map(([k, v]) => [k, ohneLaufzeit(v)]))
      : x;

describe('REST-Pfade ohne Version, v1 als Alias, v3 beendet', () => {
  let app: FastifyInstance;
  beforeAll(async () => {
    app = await buildApp({
      distDataDir: DIST_DATA,
      textmodell: null,
      config: { ...loadConfig({}), host: '127.0.0.1', llmBaseUrl: '', llmApiKey: '', llmRateLimitPerMin: 1000, apiRateLimitPerMin: 100000 }
    });
    await app.ready();
  });
  afterAll(async () => {
    await app.close();
  });

  const pfad = (p: string) => p.replace(/:([A-Za-z]+)/g, (_, n: string) => PARAMETER[n] ?? n);
  const anfrage = (methode: 'GET' | 'POST', url: string, neu: string) =>
    app.inject(methode === 'GET' ? { method: 'GET', url: pfad(url) + (QUERY[neu] ?? '') } : { method: 'POST', url: pfad(url), payload: (KOERPER[neu] ?? {}) as object });

  for (const w of WEITERLEITUNGEN) {
    it(`${w.methode} ${w.alt} antwortet wie ${w.neu}`, async () => {
      const [neu, alt] = [await anfrage(w.methode, w.neu, w.neu), await anfrage(w.methode, w.alt, w.neu)];
      expect(alt.statusCode).toBe(neu.statusCode);
      const body = (r: typeof neu) => (r.headers['content-type']?.toString().includes('json') ? ohneLaufzeit(r.json()) : r.body);
      expect(body(alt)).toEqual(body(neu));
      expect(alt.headers.deprecation).toBe('true');
      expect(alt.headers.link).toBe(`<${pfad(w.neu)}>; rel="successor-version"`);
      expect(neu.headers.deprecation).toBeUndefined();
    });
  }

  it('jeder beendete Pfad unter /api/v3 antwortet 410 mit Link und ersatz (18 Pfade)', async () => {
    expect(BEENDET.length).toBe(18);
    for (const b of BEENDET) {
      const r = await app.inject(b.methode === 'GET' ? { method: 'GET', url: pfad(b.alt) } : { method: 'POST', url: pfad(b.alt), payload: {} });
      expect(r.statusCode, b.alt).toBe(410);
      expect(r.headers.link, b.alt).toBe(`<${pfad(b.ersatz)}>; rel="successor-version"`);
      expect(r.json(), b.alt).toEqual({ fehler: 'Dieser Pfad wurde beendet.', ersatz: pfad(b.ersatz) });
    }
    // Eine aufgegangene Kennung im Pfad bleibt im Ersatz stehen (die Profile lösen sie selbst auf).
    expect((await app.inject({ method: 'GET', url: '/api/v3/methoden/kopfstandmethode' })).json().ersatz).toBe('/api/profiles/kopfstandmethode');
  });

  it('GET /api/v1/methods antwortet weiter 200 mit Deprecation', async () => {
    const r = await app.inject({ method: 'GET', url: '/api/v1/methods' });
    expect(r.statusCode).toBe(200);
    expect(r.headers.deprecation).toBe('true');
  });

  it('kein Pfad unter /api außer den früheren enthält eine Versionsnummer', () => {
    const frueher = new Set([...WEITERLEITUNGEN, ...BEENDET].map((w) => `${w.methode} ${w.alt}`));
    const routen = registrierteRouten(app).filter((r) => / \/api\//.test(r) && !r.startsWith('HEAD '));
    expect(routen.length).toBeGreaterThan(40);
    expect(routen.filter((r) => /\/v\d\//.test(r) && !frueher.has(r))).toEqual([]);
    for (const w of WEITERLEITUNGEN) expect(routen, w.neu).toContain(`${w.methode} ${w.neu}`);
  });

  it('GET /api/openapi: eine Beschreibung ohne /v1/ und /v3/; jeder Pfad hat eine Route', async () => {
    const o = (await app.inject({ method: 'GET', url: '/api/openapi' })).json();
    const pfade = Object.keys(o.paths);
    expect(pfade.filter((p) => /\/v\d\//.test(p))).toEqual([]);
    expect(pfade).toEqual(expect.arrayContaining(['/api/vocabularies', '/api/vocabularies/{id}', '/api/facets', '/api/search', '/api/checks/plan', '/api/plan', '/api/oer/wlo-search']));
    const routen = new Set(registrierteRouten(app));
    for (const [p, ops] of Object.entries(o.paths as Record<string, Record<string, unknown>>)) {
      for (const m of Object.keys(ops)) expect(routen.has(`${m.toUpperCase()} ${p.replace(/\{([^}]+)\}/g, ':$1')}`), `${m} ${p}`).toBe(true);
    }
    expect(JSON.stringify(o)).not.toMatch(/\/api\/v[13]\//);
  });

  it('GET /api/vocabularies: Übersicht; /api/vocabularies/:id mit Definition, altLabels und Verweisen', async () => {
    const u = (await app.inject({ method: 'GET', url: '/api/vocabularies' })).json();
    expect(u.anfragefelder.find((a: { feld: string }) => a.feld === 'bildungsstufe')).toMatchObject({ vokabular: 'bildungsstufe', werte: 6 });
    const r = await app.inject({ method: 'GET', url: '/api/vocabularies/bildungsstufe' });
    expect(r.statusCode).toBe(200);
    const v = r.json();
    expect(v.werte).toHaveLength(6);
    for (const w of v.werte) {
      expect(Array.isArray(w.altLabels)).toBe(true);
      expect(w.verweise.length).toBeGreaterThan(0);
    }
    const fn = (await app.inject({ method: 'GET', url: '/api/vocabularies/lernfunktion' })).json();
    expect(fn.werte.some((w: { definition?: string }) => w.definition)).toBe(true);
    const seite = (await app.inject({ method: 'GET', url: '/api/vocabularies/subject.discipline?proSeite=50&seite=2' })).json();
    expect(seite).toMatchObject({ gesamt: 414, seite: 2, proSeite: 50 });
    expect(seite.werte).toHaveLength(50);
    const fehlt = await app.inject({ method: 'GET', url: '/api/vocabularies/gibtsnicht' });
    expect(fehlt.statusCode).toBe(404);
    expect(fehlt.json().fehler).toMatch(/gibtsnicht/);
  });

  it('GET /api/facets: Facettenregister und Anfragevertrag; GET /api/profiles/:kennung: 4.1-Profil', async () => {
    const f = (await app.inject({ method: 'GET', url: '/api/facets' })).json();
    expect(f.facetten).toHaveLength(65);
    expect(f.anfragevertrag).toHaveLength(62);
    expect(f.szenarioFacetten.length).toBeGreaterThan(0);
    const p = await app.inject({ method: 'GET', url: '/api/profiles/gruppenpuzzle' });
    expect(p.statusCode).toBe(200);
    expect(p.json()).toMatchObject({ kennung: 'gruppenpuzzle' });
    expect(Array.isArray(p.json().aussagen)).toBe(true);
    // Herkunftsvermerk je Aussage (automatisch aus quelle und review), mit und ohne ?herkunft=1
    expect(p.json().aussagen[0].vermerk).toMatchObject({ id: expect.stringMatching(/^[0-9a-f]{10}$/), herkunft: expect.any(String), art: expect.any(String) });
    const mit = (await app.inject({ method: 'GET', url: '/api/profiles/gruppenpuzzle?herkunft=1' })).json();
    expect(mit.aussagen.every((a: { vermerk?: unknown }) => a.vermerk)).toBe(true);
    expect((await app.inject({ method: 'GET', url: '/api/profiles/gibtsnicht' })).statusCode).toBe(404);
  });

  it('GET /api/bundle/version nennt den neuen Pfad des Bündels', async () => {
    const v = (await app.inject({ method: 'GET', url: '/api/bundle/version' })).json();
    expect(v.katalog).toMatch(/^\/api\/bundle\?v=/);
    expect((await app.inject({ method: 'GET', url: v.katalog })).statusCode).toBe(200);
  });

  it('Eingabefehler der Prüfpfade als 422 mit Fehlerobjekt, auch für zu lange Texte', async () => {
    const lang = 'x'.repeat(20000);
    for (const url of ['/api/checks/plan', '/api/checks/order']) {
      const r = await app.inject({ method: 'POST', url, payload: { plan: { text: lang } } });
      expect(r.statusCode, url).toBe(422);
      expect(r.json().fehler).toBe('EingabeFehler');
    }
  });
});
