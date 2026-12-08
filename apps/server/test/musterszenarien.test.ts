import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import type { FastifyInstance } from 'fastify';
import { buildApp } from '../src/app.js';

/**
 * Befunde aus dem Musterszenarientest vom 2026-12-03 (/mnt/project-files/suchkern/musterszenarien/, Bericht als Claude Doc):
 * M7 genannte Methoden, die nicht in den Ablauf passen, stehen mit Grund in den Hinweisen; M9 kleinere Fehler.
 */
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..', '..');

describe('Musterszenarien 2026-12-03 (Server)', () => {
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

  it('M7: eine genannte Methode, die nicht passt, steht mit Grund in den Hinweisen (Planspiel in 90 min)', async () => {
    const { json } = await plan({ text: 'Planspiel Gesetzgebung: Wie entsteht ein Gesetz?', fach: 'Politik', bildungsstufe: 'sek1', zeitMin: 90, gruppe: 28, raum: 'klassenraum' });
    expect(json.nichtVerankert.map((n: { baustein: string }) => n.baustein)).toContain('planspiel');
    const h = (json.hinweise as string[]).find((x) => x.includes('Planspiel'));
    expect(h).toMatch(/^Genannt, aber nicht eingeplant: „Planspiel[^“]*“ – braucht mindestens 180 min/);
  });

  it('Runde 2, Vorschlag 4: ein Planspiel, das die ganzen 180 min braucht, wird die Hauptphase statt wegzufallen', async () => {
    const { json } = await plan({ text: 'Planspiel Gesetzgebung: Wie entsteht ein Gesetz?', fach: 'Politik', bildungsstufe: 'sek1', zeitMin: 180, gruppe: 28, raum: 'klassenraum' });
    expect(json.verankert.map((n: { baustein: string }) => n.baustein)).toContain('planspiel');
    expect((json.annahmen as string[]).join(' ')).toMatch(/Planspiel.*Hauptphase/);
  });

  it('M7: „Stationenlernen“ im Text ist eine genannte Methode', async () => {
    const { json } = await plan({ text: 'Stationenlernen Klimazonen der Erde', fach: 'Erdkunde', bildungsstufe: 'sek1', zeitMin: 90, gruppe: 26, raum: 'klassenraum' });
    const genannt = [...json.verankert.map((v: { baustein: string }) => v.baustein), ...json.nichtVerankert.map((n: { baustein: string }) => n.baustein)];
    expect(genannt).toContain('stationenlernen');
  });

  it('M9: Sprachniveau wird ohne Rücksicht auf Groß- und Kleinschreibung gelesen („A2“ wie „a2“)', async () => {
    const gross = await plan({ text: 'Beim Arzt einen Termin vereinbaren', fach: 'Deutsch als Zweitsprache', bildungsstufe: 'erwachsenenbildung', zeitMin: 90, gruppe: 18, raum: 'klassenraum', sprachniveau: 'A2' });
    expect(gross.status).toBe(200);
    expect(gross.json.erkannteKriterien.sprachniveau).toBe('a2');
  });

  it('M9: kein Phasenname „Phase N“, wenn eine genannte Methode einen eigenen Schritt bekommt', async () => {
    const { json } = await plan({ text: 'Schwierige Gespräche mit Angehörigen führen: Gesprächstechniken im Rollenspiel üben', fach: 'Pflege', bildungsstufe: 'berufsbildung', zeitMin: 90, gruppe: 20, raum: 'klassenraum' });
    const labels = (json.thematischeTabelle as Array<{ phaseLabel: string }>).map((t) => t.phaseLabel);
    expect(labels.filter((l) => /^Phase \d+$/.test(l))).toEqual([]);
  });
  it('M7: 0 Minuten sind ein Eingabefehler', async () => {
    const { status, json } = await plan({ text: 'Bruchrechnen wiederholen', zeitMin: 0 });
    expect(status).toBe(400);
    expect(json.fehler).toMatch(/zeitMin.*ab 1/);
  });
  it('M1: die Lernhandlung (FMT 3.0) ordnet die Methoden je Schritt; unbekannte Lernhandlung ist ein Eingabefehler', async () => {
    const { bevorzugtNachHandlung } = await import('../src/llm/briefings.js');
    const anfrage = { text: 'Mathematik Klasse 3: Rechnen mit Geld, Einkaufen im Klassen-Kaufladen', bildungsstufe: 'primar', zeitMin: 45, gruppe: 22 };
    const mit = await plan({ ...anfrage, handlung: 'act.execute_procedure' });
    expect(mit.status).toBe(200);
    const ids = (mit.json.thematischeTabelle as Array<{ methodId: string }>).map((r) => r.methodId);
    const r = await app.inject({ method: 'POST', url: '/api/search?modus=streng', payload: { id: 't', angaben: { handlung: 'act.execute_procedure' } } });
    const passend = (r.json().liste as Array<{ variant_id: string; rang: { vorlaeufig_erfuellte_pflichten_negativ: number } }>)
      .filter((e) => e.rang.vorlaeufig_erfuellte_pflichten_negativ < 0)
      .map((e) => e.variant_id.split(':')[0]);
    expect(passend.length).toBeGreaterThan(0);
    expect(ids.some((x) => passend.includes(x))).toBe(true);
    expect(typeof bevorzugtNachHandlung).toBe('function');
    const falsch = await plan({ ...anfrage, handlung: 'act.gibt-es-nicht' });
    expect(falsch.status).toBe(400);
    expect(falsch.json.fehler).toMatch(/handlung/);
  });
});
