import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import type { FastifyInstance } from 'fastify';
import fs from 'node:fs';
import { buildApp } from '../src/app.js';
import { ladeFaelle300, pruefe300, type Ergebnis300 } from './qualitaet300/pruefe.js';

/**
 * Test mit 300 Freitext-Szenarien (Jan, 2026-12-05): Untergrenzen nach den Paketen A bis D
 * (docs/superpowers/specs/2026-12-05-test300-design.md). Steigt ein Wert, die Grenze im selben Commit anheben.
 * Ausgangsstand bc6b6f8: Stufe 286/294, Fach oder Fachbereich 213/299 (nur Fach), Fehlbesetzungen 469/469,
 * Experiment 8/19, Sprechen 6/21, Sicherheit 16/24, ohne Schrift 1/7, Stufenverstöße nach heutigen Daten 48.
 */
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..', '..');
// Übernahme der Optimierung (2026-12-05): Fach 282 → 292, Zeit 296 → 297, Fehlbesetzungen 368 → 190. Experiment 15 → 14 und
// Sprechen 18 → 16: Rollenspiel und Laborführerschein sind Spezialformate und füllen einen Schritt nur noch mit Anlass;
// die Fälle 52 (Fotosynthese), 219 (Titration: Vier-Stufen-Methode), 75 und 260 hatten sie vorher zufällig.
const GRENZEN = { stufe: 294, fach: 292, zeit: 297, fehlbesetztHoechstens: 190, experiment: 14, sprechen: 16, sicherheit: 22, ohneSchrift: 5 };

describe('Test 300: Planungsqualität ohne LLM', () => {
  let app: FastifyInstance;
  let e: Ergebnis300;
  beforeAll(async () => {
    app = await buildApp({
      distDataDir: path.join(ROOT, 'dist-data'),
      config: { port: 0, host: '127.0.0.1', corsOrigin: '*', llmBaseUrl: '', llmModel: '', llmApiKey: '', llmAllowByok: false, llmRateLimitPerMin: 100000, llmTimeoutMs: 5000, llmCacheMax: 100, llmCacheTtlMs: 60000 }
    });
    const faelle = ladeFaelle300();
    const plaene = [];
    for (const f of faelle) {
      const r = await app.inject({ method: 'POST', url: '/api/v1/plan', payload: { text: f.text, umfang: 'kompakt' } });
      plaene.push(r.json());
    }
    const bundle = JSON.parse(fs.readFileSync(path.join(ROOT, 'dist-data', 'catalog.bundle.json'), 'utf8')) as {
      bausteine: Array<{ kennung: string; ungeeignetBeiStufe?: string[] }>;
    };
    e = pruefe300(faelle, plaene, new Map(bundle.bausteine.map((b) => [b.kennung, b.ungeeignetBeiStufe || []])));
  }, 180000);
  afterAll(async () => app.close());

  it('erkennt Stufe, Fach und Zeit', () => {
    expect([e.stufe.n, e.fach.n, e.zeit.n]).toEqual([294, 299, 299]);
    expect(e.stufe.ok).toBeGreaterThanOrEqual(GRENZEN.stufe);
    expect(e.fach.ok).toBeGreaterThanOrEqual(GRENZEN.fach);
    expect(e.zeit.ok).toBeGreaterThanOrEqual(GRENZEN.zeit);
  });
  it('lässt weniger Fehlbesetzungen laut Gutachten stehen', () => {
    expect(e.fehlbesetzt.gesamt).toBe(469);
    expect(e.fehlbesetzt.bleiben).toBeLessThanOrEqual(GRENZEN.fehlbesetztHoechstens);
  });
  it('plant Experiment und Sprechen, wenn der Text sie verlangt, und weist auf Sicherheit hin', () => {
    expect(e.experiment.ok).toBeGreaterThanOrEqual(GRENZEN.experiment);
    expect(e.sprechen.ok).toBeGreaterThanOrEqual(GRENZEN.sprechen);
    expect(e.sicherheit.ok).toBeGreaterThanOrEqual(GRENZEN.sicherheit);
    expect(e.ohneSchrift.ok).toBeGreaterThanOrEqual(GRENZEN.ohneSchrift);
  });
  it('plant keine Methode, die die Daten für die erkannte Stufe als ungeeignet markieren', () => {
    expect(e.stufenverstoesse, JSON.stringify(e.faelle.stufenverstoss)).toBe(0);
  });
});
