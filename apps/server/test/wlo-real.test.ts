import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import type { FastifyInstance } from 'fastify';
import { buildApp } from '../src/app.js';
import { eingabeText, ladeFaelleReal, pruefeReal, type ErgebnisReal } from './wlo-real/pruefe.js';

/**
 * Realer Testsatz (Jan, 2026-12-11): 178 Verlaufspläne aus WLO-Unterrichtsplänen, Eingabe und Referenzablauf je Fall
 * (Herkunft: scripts/wlo-testsatz/, Bericht evaluation/wlo-real/). Ergänzt den 300er-Satz um echte Eingaben.
 * Untergrenzen; steigt ein Wert, die Grenze im selben Commit anheben.
 * Ausgang main 7a6038d: Stufe 154/177, Fachbereich 137/140, Zeit 107/109, Zeit gedeckt 93/109.
 * Nach den Regeln gegen Lückenfüller (2026-12-11): Zeit gedeckt 101/109; von 389 im Gutachten unpassend genannten
 * Methoden stehen mit der Transferaufgabe noch 335 im Plan (Obergrenze `fehlbesetzt`, senken, wenn es besser wird).
 * Nach V1/V2 (Schlussreflexion entfällt bis 50 min, Spezialformate nur mit Anlass): 276 von 389. Zeit gedeckt 100/109:
 * ein 90-Minuten-Plan (Physik, Streitfrage) ersetzt das im Gutachten unpassend genannte Aktive Zuhören, verteilt die
 * Zeit neu und kommt mit der Transferaufgabe (höchstens 35 min) auf 81 statt 90 min; bewusst hingenommen.
 * 2026-12-27 (Belege berichtigt): Zeit gedeckt 99/109. Zwei Pläne wählen eine kürzere Methode, weil das Kooperative Skript nicht
 * mehr Grad A und das Entry-Ticket Grad B trägt; sie kommen auf 83 und 82 statt 90 min und weisen den Rest als frei aus.
 * 2027-01-02 (Reflexionsschritte nehmen Reflexionsmethoden): Zeit gedeckt 98/109. In einem Plan steht am Schluss eine Methode von
 * höchstens 10 statt 15 min; er kommt auf 85 statt 90 min und weist den Rest als frei aus.
 */
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..', '..');
const GRENZEN = { faelle: 178, stufe: 170, fachbereich: 137, zeit: 107, zeitgedeckt: 98, fehlbesetzt: 276 };

describe('Realer WLO-Testsatz: Planung ohne LLM', () => {
  let app: FastifyInstance;
  let e: ErgebnisReal;
  beforeAll(async () => {
    app = await buildApp({
      distDataDir: path.join(ROOT, 'dist-data'),
      config: { port: 0, host: '127.0.0.1', corsOrigin: '*', llmBaseUrl: '', llmModel: '', llmApiKey: '', llmAllowByok: false, llmRateLimitPerMin: 100000, llmTimeoutMs: 5000, llmCacheMax: 100, llmCacheTtlMs: 60000 }
    });
    const faelle = ladeFaelleReal();
    const plaene = [];
    for (const f of faelle) {
      const r = await app.inject({ method: 'POST', url: '/api/v1/plan', payload: { text: eingabeText(f), umfang: 'kompakt' } });
      plaene.push(r.json());
    }
    e = pruefeReal(faelle, plaene);
  }, 180000);
  afterAll(async () => app.close());

  it('liest Stufe, Fachbereich und Dauer aus realen Eingaben', () => {
    expect(e.faelle).toBe(GRENZEN.faelle);
    expect(e.stufe.ok, JSON.stringify(e.fehler.stufe)).toBeGreaterThanOrEqual(GRENZEN.stufe);
    expect(e.fachbereich.ok, JSON.stringify(e.fehler.fachbereich)).toBeGreaterThanOrEqual(GRENZEN.fachbereich);
    expect(e.zeit.ok, JSON.stringify(e.fehler.zeit)).toBeGreaterThanOrEqual(GRENZEN.zeit);
  });
  it('liefert für jeden Fall einen Plan, der die Zeit füllt', () => {
    expect(e.leer).toBe(0);
    expect(e.zeitgedeckt.ok, JSON.stringify(e.fehler.zeitgedeckt)).toBeGreaterThanOrEqual(GRENZEN.zeitgedeckt);
  });
  it('setzt die im Gutachten unpassend genannten Methoden nicht wieder ein (Obergrenze)', () => {
    expect(e.fehlbesetzt.gesamt).toBeGreaterThan(0);
    expect(e.fehlbesetzt.bleiben).toBeLessThanOrEqual(GRENZEN.fehlbesetzt);
  });
});
