import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import type { FastifyInstance } from 'fastify';
import { buildApp } from '../src/app.js';

/** Szenariotest Runde 2 (2026-12-03), Vorschläge 1 und 6 am Plan-Endpunkt. */
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..', '..');

describe('Runde 2 (Server)', () => {
  let app: FastifyInstance;
  beforeAll(async () => {
    app = await buildApp({
      distDataDir: path.join(ROOT, 'dist-data'),
      config: { port: 0, host: '127.0.0.1', corsOrigin: '*', llmBaseUrl: '', llmModel: '', llmApiKey: '', llmAllowByok: false, llmRateLimitPerMin: 100000, llmTimeoutMs: 5000, llmCacheMax: 100, llmCacheTtlMs: 60000 }
    });
  });
  afterAll(async () => app.close());
  const plan = async (payload: Record<string, unknown>) => {
    const r = await app.inject({ method: 'POST', url: '/api/v1/plan', payload });
    return { status: r.statusCode, json: r.json() as Record<string, any> };
  };

  it('Vorschlag 1: die Lernhandlung wählt die Kette, wenn keine Zielart angegeben ist', async () => {
    const { status, json } = await plan({ text: 'Zahlen bis 10 mit Plättchen legen und zeigen', fach: 'Mathematik', bildungsstufe: 'primar', zeitMin: 45, gruppe: 22, handlung: 'act.execute_procedure' });
    expect(status).toBe(200);
    expect(json.maschinenlesbar?.arrangement?.zieltyp ?? json.erkannteKriterien?.zielart).toBeDefined();
    expect(json.erkannteKriterien.zielart).toBe('prozeduren');
    const angenommen = (json.pflichtangaben?.angenommen || []) as Array<{ feld: string; grund: string }>;
    expect(angenommen.find((x) => x.feld === 'zielart')?.grund).toMatch(/Lernhandlung/);
  });

  it('Vorschlag 6: „Einstieg: …“ fragt nach einer Phase, nicht nach einem Ablauf', async () => {
    const { status, json } = await plan({ text: 'Einstieg: Silben klatschen und Wörter in Silben zerlegen, Klasse 2, 20 Minuten', handlung: 'act.perform_movement' });
    expect(status).toBe(200);
    expect(json.modus).toBe('phase');
    expect(json.hinweis).toMatch(/Einstieg/);
    expect(json.vorschlaege.length).toBeGreaterThan(0);
  });

  it('Vorschlag 6: ein Projekt in 5 Minuten bekommt einen Hinweis, der das Projekt nennt', async () => {
    const { json } = await plan({ text: 'Projektarbeit zum Klimawandel in 5 Minuten', fach: 'Erdkunde', bildungsstufe: 'sek1', zeitMin: 5, gruppe: 25 });
    expect(json.modus).toBe('phase');
    expect(json.hinweis).toMatch(/Projekt/);
  });
});
