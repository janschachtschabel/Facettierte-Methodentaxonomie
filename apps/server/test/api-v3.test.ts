import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import type { FastifyInstance } from 'fastify';
import { buildApp } from '../src/app.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..', '..');
const DIST_DATA = path.join(ROOT, 'dist-data');
const roh = (rel: string) => JSON.parse(fs.readFileSync(path.join(ROOT, 'data', rel), 'utf8'));
/** Engine-Daten (aus den 4.1-Profilen gebaut, dist-data/fmt3.data.json): die Methoden, wie /api/v3 sie ausliefert. */
const engineMethode = (k: string) =>
  (JSON.parse(fs.readFileSync(path.join(DIST_DATA, 'fmt3.data.json'), 'utf8')) as { methoden: { kennung: string }[] }).methoden.find((m) => m.kennung === k) as Record<string, any>;
const engineMethoden = () => (JSON.parse(fs.readFileSync(path.join(DIST_DATA, 'fmt3.data.json'), 'utf8')) as { methoden: { merkmale: unknown[] }[] }).methoden;

describe('REST /api/v3: statische 3.0-Endpunkte', () => {
  let app: FastifyInstance;
  const get = (url: string, headers: Record<string, string> = {}) => app.inject({ method: 'GET', url, headers });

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
        llmCacheTtlMs: 60000
      }
    });
    await app.ready();
  });
  afterAll(async () => {
    await app.close();
  });

  it('GET /api/v3/katalog: Bündel ohne operativ, mit ETag und Cache-Headern wie /api/v1/catalog', async () => {
    const r = await get('/api/v3/katalog');
    expect(r.statusCode).toBe(200);
    expect(r.headers['content-type']).toMatch(/application\/json/);
    expect(r.headers['cache-control']).toBe('public, no-cache');
    const etag = r.headers.etag as string;
    expect(etag).toMatch(/^"[0-9a-f]{64}"$/);
    const b = r.json();
    expect(b.version).toBe('3.2.9');
    // 314 gelieferte Methoden, davon 4 aufgegangen (Z1–Z3 und die Simulations-Dublette), und 35 Ergänzungen der App.
    expect(b.methoden.length).toBe(345);
    expect(b.methoden.some((m: object) => 'operativ' in m)).toBe(false);
    expect(b.merkmale.length).toBe(55);
    expect(b.vokabulare.length).toBe(54);

    const nicht = await get('/api/v3/katalog', { 'if-none-match': etag });
    expect(nicht.statusCode).toBe(304);
    const fest = await get(`/api/v3/katalog?v=${etag.slice(1, -1)}`);
    expect(fest.headers['cache-control']).toBe('public, max-age=31536000, immutable');
  });

  it('GET /api/v3/version: Version und Prüfsumme des Bündels (wie ETag), immer nachfragen; damit lädt die App ?v=<Hash>', async () => {
    const r = await get('/api/v3/version');
    expect(r.statusCode).toBe(200);
    expect(r.headers['cache-control']).toBe('no-cache');
    const v = r.json();
    const etag = (await get('/api/v3/katalog')).headers.etag as string;
    expect(v).toEqual({ version: '3.2.9', versionHash: etag.slice(1, -1), katalog: `/api/bundle?v=${etag.slice(1, -1)}` });
    expect(r.body.length).toBeLessThan(300);
    const fest = await get(v.katalog);
    expect(fest.statusCode).toBe(200);
    expect(fest.headers['cache-control']).toBe('public, max-age=31536000, immutable');
  });

  it('GET /api/v3/vertrag liefert den Eingabevertrag', async () => {
    const r = await get('/api/v3/vertrag');
    expect(r.statusCode).toBe(200);
    expect(r.json()).toEqual(roh('fmt4/suche/vertrag.json'));
  });

  it('GET /api/v3/merkmale und /api/v3/sichten', async () => {
    const m = (await get('/api/v3/merkmale')).json();
    expect(m.map((x: { id: string }) => x.id)).toEqual(roh('fmt4/uebergang/merkmale.json').attributes.map((x: { id: string }) => x.id));
    expect(m[13]).toMatchObject({ id: 'F14', label_de: 'Anzahl der bezeichneten Menge' });
    const s = (await get('/api/v3/sichten')).json();
    expect(s).toEqual(roh('fmt4/uebergang/sichten.json'));
  });

  it('GET /api/v3/vokabulare: Kennungen mit Label; /api/v3/vokabulare/:id ganz; 404 bei unbekannter Kennung', async () => {
    const liste = (await get('/api/v3/vokabulare')).json();
    expect(liste.length).toBe(54);
    expect(liste.find((v: { id: string }) => v.id === 'actions')).toEqual({
      id: 'actions',
      label_de: 'Handlungen: erster fachübergreifender Bestand',
      begriffe: 22
    });
    const actions = await get('/api/v3/vokabulare/actions');
    expect(actions.statusCode).toBe(200);
    expect(actions.json()).toEqual(roh('fmt4/vokabulare/actions.json'));
    const fehlt = await get('/api/v3/vokabulare/gibtsnicht');
    expect(fehlt.statusCode).toBe(404);
    expect(fehlt.json().fehler).toMatch(/gibtsnicht/);
  });

  it('GET /api/v3/texte liefert die Oberflächentexte', async () => {
    expect((await get('/api/v3/texte')).json()).toEqual(roh('fmt4/regeln/texte.json'));
  });

  it('GET /api/v3/methoden: Liste mit Kennung, Name, Suchfähigkeit, Lernhandlungen und Zahlen', async () => {
    const r = await get('/api/v3/methoden');
    expect(r.statusCode).toBe(200);
    const liste = r.json();
    // 314 gelieferte Methoden ohne die 4 aufgegangenen, dazu 35 Ergänzungen der App (Datenbank 3.2.7: partnerinterview: vorschlag, 29 Aussagen;
    // quellenkritik-check: vorschlag, 43; kopfstandmethode: nein, 30).
    expect(liste.length).toBe(345);
    for (const k of ['partnerinterview', 'quellenkritik-check', 'kopfstandmethode', 'simulationsspiel-digital']) expect(liste.some((x: { kennung: string }) => x.kennung === k), k).toBe(false);
    const pf = liste.find((x: { kennung: string }) => x.kennung === 'productive-failure');
    const datei = engineMethode('productive-failure');
    expect(pf).toEqual({
      kennung: 'productive-failure',
      name: 'Productive Failure',
      suchfaehig: 'pilot',
      suchstand: 'pilot',
      // Seit Datenbank 3.2.7 dazu vorläufige Lernhandlungen (KI-Kuration, von einer KI geprüft, nicht fachlich).
      lernhandlungen: [
        { handlung: 'act.investigate', label: 'Untersuchung durchführen', status: 'setzung' },
        { handlung: 'act.compare', label: 'Vergleichen', status: 'vorlaeufig' },
        { handlung: 'act.create', label: 'Ergebnis gestalten oder herstellen', status: 'vorlaeufig' }
      ],
      aussagen: datei.merkmale.length,
      kuration_offen: datei.kuration_offen.length,
      // Typisierung 3.2.9 (Vorschlag einer KI)
      typisierung: { klasse: 'klasse.geruest', zwecke: expect.any(Array), ebene: expect.any(String), review: 'unreviewed', hinweis: expect.stringMatching(/Vorschlag einer KI/) }
    });
    const z = { pilot: 0, vorschlag: 0, nein: 0 } as Record<string, number>;
    for (const x of liste) z[x.suchfaehig]++;
    // Die 35 Ergänzungen führen das Feld aus 3.0 als „nein“; ihr Suchstand ist „vorläufig“ (KI-geprüfte Lernhandlung).
    expect(z).toEqual({ pilot: 22, vorschlag: 48, nein: 240 + 35 });
    // Seit PR 3 aus den Profilen: die Summe der Aussagen der Engine-Daten (früher gegen die gelieferte Zählung 10.968 gerechnet).
    expect(liste.reduce((s: number, x: { aussagen: number }) => s + x.aussagen, 0)).toBe(engineMethoden().reduce((s, m) => s + m.merkmale.length, 0));
  });

  it('GET /api/v3/methoden/:kennung: ganze Methode der Engine-Daten (ohne operativ), frühere Kennung aufgelöst, sonst 404', async () => {
    const r = await get('/api/v3/methoden/ki-tutor');
    expect(r.statusCode).toBe(200);
    expect(r.json()).toMatchObject({ kennung: 'ki-tutor', merkmale: engineMethode('ki-tutor').merkmale });
    // Frühere Kennung (data/weiterleitungen.json) führt zur aktuellen Methode.
    const alt = await get('/api/v3/methoden/dreischritt-interview');
    expect(alt.statusCode).toBe(200);
    expect(alt.json().kennung).toBe('drei-schritt-interview');
    // Zusammenführungen Z1–Z3: die aufgegangenen Kennungen führen zur behaltenen Methode.
    for (const [k, ziel] of [
      ['partnerinterview', 'drei-schritt-interview'],
      ['quellenkritik-check', 'quellenkritik-faktencheck'],
      ['kopfstandmethode', 'reverse-brainstorming']
    ]) {
      const r = await get(`/api/v3/methoden/${k}`);
      expect(r.statusCode, k).toBe(200);
      expect(r.json().kennung, k).toBe(ziel);
    }
    const fehlt = await get('/api/v3/methoden/gibtsnicht');
    expect(fehlt.statusCode).toBe(404);
    expect(fehlt.json()).toEqual({ fehler: 'Unbekannte Methode „gibtsnicht“.' });
  });
});
