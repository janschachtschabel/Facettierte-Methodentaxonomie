/** POST /api/assistant/phasentexte: das kleine Modell schreibt je Phase den Ablauf, mit Fortschritt als NDJSON und ohne Sprachmodell. */
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import type { FastifyInstance } from 'fastify';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { buildApp } from '../src/app.js';
import { loadConfig } from '../src/config.js';
import { Warteschlange, type PhasentextModell } from '../src/embeddings/phasentextmodell.js';

const DIST = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..', '..', 'dist-data');

const eingaben: string[] = [];
const modell: PhasentextModell = {
  modelId: 'probe',
  warteschlange: new Warteschlange(1500),
  schreibe: (e) =>
    modell.warteschlange.einreihen(async () => {
      eingaben.push(e);
      return `Modelltext ${/Phase (\d+) von/.exec(e)?.[1]}`;
    })
};
const zeilen = (body: string) => body.trim().split('\n').map((z) => JSON.parse(z));

describe('Phasentexte mit dem kleinen Modell', () => {
  let mit: FastifyInstance;
  let ohne: FastifyInstance;
  let arrangement: Record<string, unknown>;
  beforeAll(async () => {
    mit = await buildApp({ distDataDir: DIST, config: loadConfig({ LLM_API_KEY: 'k' }), textmodell: null, stundenleser: null, phasentextModell: modell } as never);
    ohne = await buildApp({ distDataDir: DIST, config: loadConfig({}), textmodell: null, stundenleser: null, phasentextModell: null } as never);
    const plan = await ohne.inject({ method: 'POST', url: '/api/plan', payload: { text: 'Geschichte Klasse 10: Weimarer Republik, 90 Minuten mit Gruppenarbeit', umfang: 'voll' } });
    arrangement = plan.json().maschinenlesbar.arrangement;
  });
  afterAll(async () => {
    await mit.close();
    await ohne.close();
  });

  it('meldet Start mit Schätzung, jede Phase mit Restzeit und am Ende die fertige Ausarbeitung, ohne Sprachmodell', async () => {
    const netz = vi.fn(async () => { throw new Error('kein Aufruf erwartet'); });
    vi.stubGlobal('fetch', netz);
    const res = await mit.inject({ method: 'POST', url: '/api/assistant/phasentexte', payload: { arrangement, thema: 'Weimarer Republik', fach: 'Geschichte' } });
    vi.unstubAllGlobals();
    expect(res.statusCode).toBe(200);
    expect(res.headers['content-type']).toMatch(/application\/x-ndjson/);
    const z = zeilen(res.body);
    const start = z[0];
    expect(start.typ).toBe('start');
    expect(start.phasen).toBeGreaterThan(1);
    expect(start.schaetzungMs).toBe(start.phasen * 1500);
    const phasen = z.filter((x) => x.typ === 'phase');
    expect(phasen).toHaveLength(start.phasen);
    expect(phasen.map((p) => p.nr)).toEqual(phasen.map((_, i) => i + 1));
    expect(phasen.at(-1).restMs).toBe(0);
    expect(phasen[0].text).toBe('Modelltext 1');
    const ende = z.at(-1);
    expect(ende.typ).toBe('ende');
    expect(ende.quelle).toBe('modell');
    expect(ende.modell).toBe('probe');
    const mitText = ende.thematischeTabelle.filter((r: { methodProcedure: string }) => r.methodProcedure.startsWith('Modelltext'));
    expect(mitText).toHaveLength(start.phasen);
    expect(ende.ausarbeitung).toContain('Modelltext 1');
    expect(eingaben[0]).toMatch(/^Thema: Weimarer Republik\nFach: Geschichte\n/);
    expect(netz).not.toHaveBeenCalled();
  });

  it('antwortet ohne Modell mit 503 und einem Hinweis', async () => {
    const res = await ohne.inject({ method: 'POST', url: '/api/assistant/phasentexte', payload: { arrangement, thema: 'Weimarer Republik' } });
    expect(res.statusCode).toBe(503);
    expect(res.json().fehler).toMatch(/Phasentext-Modell/);
  });

  it('prüft das Arrangement wie die Ausarbeitung', async () => {
    const res = await mit.inject({ method: 'POST', url: '/api/assistant/phasentexte', payload: { thema: 'x' } });
    expect(res.statusCode).toBe(400);
  });

  it('meldet das Modell in /api/meta mit Bereitschaft und Zeit je Phase', async () => {
    expect((await mit.inject({ url: '/api/meta' })).json().phasentextModell).toEqual({ bereit: true, modell: 'probe', msJePhase: expect.any(Number) });
    expect((await ohne.inject({ url: '/api/meta' })).json().phasentextModell).toEqual({ bereit: false, modell: null, msJePhase: null });
  });

  it('elaborate mit mode "modell" liefert dieselbe Ausarbeitung ohne Fortschritt', async () => {
    const res = await mit.inject({ method: 'POST', url: '/api/assistant/elaborate', payload: { arrangement, thema: 'Weimarer Republik', mode: 'modell' } });
    expect(res.statusCode).toBe(200);
    expect(res.json().quelle).toBe('modell');
    expect(res.json().ausarbeitung).toContain('Modelltext 1');
  });
});
