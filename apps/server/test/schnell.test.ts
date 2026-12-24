/** Schnelle Wege ohne LLM: mode "schnell" ruft nie ein Sprachmodell auf; ohne Schlüssel kommt dieselbe Antwort mit Hinweis. */
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import type { FastifyInstance } from 'fastify';
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { buildApp } from '../src/app.js';
import { loadConfig } from '../src/config.js';

const DIST = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..', '..', 'dist-data');
const gruppen = [
  { id: 'regel', label: 'Regel', profile: '' },
  { id: 'basis', label: 'Basis', profile: 'geringes Vorwissen', matrixMeasures: ['Satzstarter (+3)', 'Lösungsbeispiel (+2)'] }
];

describe('Schnelle Wege ohne LLM', () => {
  let ohne: FastifyInstance;
  let mit: FastifyInstance;
  let arrangement: Record<string, unknown>;
  beforeAll(async () => {
    ohne = await buildApp({ distDataDir: DIST, config: loadConfig({}), textmodell: null } as never);
    mit = await buildApp({ distDataDir: DIST, config: loadConfig({ LLM_API_KEY: 'k', LLM_RATE_LIMIT_PER_MIN: '2' }), textmodell: null } as never);
    const plan = await ohne.inject({ method: 'POST', url: '/api/plan', payload: { text: 'Geschichte Klasse 10: Weimarer Republik, 90 Minuten mit Gruppenarbeit', umfang: 'voll' } });
    arrangement = plan.json().maschinenlesbar.arrangement;
  });
  afterAll(async () => {
    await ohne.close();
    await mit.close();
  });
  afterEach(() => vi.unstubAllGlobals());

  const anfragen = () => {
    return [
      ['/api/assistant/elaborate', { arrangement, thema: 'Weimarer Republik' }],
      ['/api/assistant/differentiate', { phases: [{ key: 'step-0', phaseLabel: 'Einstieg', methodId: 'partnerpuzzle', durationMin: 20 }], gruppen }],
      ['/api/assistant/material', { baustein: 'partnerpuzzle', thema: 'Weimarer Republik' }]
    ] as Array<[string, Record<string, unknown>]>;
  };

  it('mode "schnell" antwortet trotz Schlüssel und ungültigem eigenem Endpunkt ohne Aufruf eines Sprachmodells', async () => {
    const netz = vi.fn(async () => { throw new Error('kein Aufruf erwartet'); });
    vi.stubGlobal('fetch', netz);
    for (const [url, payload] of anfragen()) {
      const res = await mit.inject({ method: 'POST', url, headers: { 'x-llm-api-key': 'x', 'x-llm-base-url': 'kein-endpunkt' }, payload: { ...payload, mode: 'schnell' } });
      expect(res.statusCode, url).toBe(200);
      expect(res.json().quelle, url).toBe('deterministisch');
      expect(res.json().hinweis, url).toBeUndefined();
    }
    expect(netz).not.toHaveBeenCalled();
  });

  it('schnelle Anfragen verbrauchen das LLM-Limit nicht', async () => {
    const [url, payload] = anfragen()[2];
    for (let i = 0; i < 5; i++) expect((await mit.inject({ method: 'POST', url, payload: { ...payload, mode: 'schnell' } })).statusCode).toBe(200);
  });

  it('ohne Schlüssel liefern Ausarbeitung und Differenzierung die Sofort-Fassung mit Hinweis', async () => {
    for (const [url, payload] of anfragen().slice(0, 2)) {
      const res = await ohne.inject({ method: 'POST', url, payload });
      expect(res.statusCode, url).toBe(200);
      expect(res.json().hinweis, url).toMatch(/Kein Sprachmodell verbunden/);
    }
  });

  it('die Ausarbeitung nennt alle Schritte, trennt die Rollen und bezieht das Thema ein', async () => {
    const res = await ohne.inject({ method: 'POST', url: '/api/assistant/elaborate', payload: { arrangement, thema: 'Weimarer | Republik', mode: 'schnell' } });
    const { thematischeTabelle, ausarbeitung, llmBriefing } = res.json();
    expect(llmBriefing).toBeUndefined();
    for (const z of thematischeTabelle) expect(z.teacherAction).not.toMatch(/^Leitet „.*“ zu .* an:/);
    expect(JSON.stringify(thematischeTabelle)).toContain('zum Thema „Weimarer | Republik“');
    // Ein | im Thema zerlegt die Verlaufstabelle nicht.
    const zeilen = String(ausarbeitung).split('\n').filter((z) => z.startsWith('| ') && z.includes(' min'));
    expect(zeilen.length).toBeGreaterThan(2);
    for (const z of zeilen) expect(z.replace(/\\\|/g, '').split('|')).toHaveLength(8);
  });

  it('die Differenzierung gibt je Phase Maßnahmen mit Umsetzung, nicht für die Regelgruppe', async () => {
    const [url, payload] = anfragen()[1];
    const liste = (await ohne.inject({ method: 'POST', url, payload: { ...payload, mode: 'schnell' } })).json().vorschlaege['step-0'];
    expect(liste.map((x: { groupId: string }) => x.groupId)).toEqual(['basis']);
    expect(liste[0].measure).toContain('Satzstarter');
  });

  it('mode "schnell" hebt das LLM-Limit der Übersetzung nicht an', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => { throw new Error('kein Netz'); }));
    const codes: number[] = [];
    for (let i = 0; i < 4; i++) codes.push((await mit.inject({ method: 'POST', url: '/api/assistant/translate', payload: { text: `Einstieg ${i}`, mode: 'schnell' } })).statusCode);
    expect(codes).toEqual([200, 200, 429, 429]);
  });

  it('falsche Typen ergeben 400, keinen Serverfehler', async () => {
    const [url, payload] = anfragen()[1];
    for (const falsch of [{ gruppen: [null] }, { gruppen: [{ ...gruppen[1], profile: 5 }] }, { gruppen: [{ ...gruppen[1], matrixMeasures: 'x' }] }, { phases: [null] }]) {
      expect((await ohne.inject({ method: 'POST', url, payload: { ...payload, ...falsch, mode: 'schnell' } })).statusCode, JSON.stringify(falsch)).toBe(400);
    }
    for (const falsch of [{ thema: 5 }, { differenzierung: [{ gruppe: 'A', profil: 5 }] }, { differenzierung: [{ gruppe: 'A', matrixMassnahmen: 'x' }] }]) {
      const res = await ohne.inject({ method: 'POST', url: '/api/assistant/elaborate', payload: { arrangement, mode: 'schnell', ...falsch } });
      expect(res.statusCode, JSON.stringify(falsch)).toBe(400);
    }
  });

  it('liest das Sprachmodell eine Lernhandlung, ordnet sie die Methoden wie in /api/plan', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => new Response(JSON.stringify({ choices: [{ message: { content: JSON.stringify({ zielart: 'konzepte', handlung: 'act.explain' }) } }] }))));
    const text = 'Biologie Klasse 8, Fotosynthese, 45 Minuten';
    // Eigener Server: das Limit von „mit“ ist nach den Tests oben verbraucht.
    const app = await buildApp({ distDataDir: DIST, config: loadConfig({ LLM_API_KEY: 'k' }), textmodell: null } as never);
    const ki = (await app.inject({ method: 'POST', url: '/api/assistant/translate', payload: { text } })).json();
    await app.close();
    const plan = (await ohne.inject({ method: 'POST', url: '/api/plan', payload: { text, zielart: 'konzepte', handlung: 'act.explain' } })).json();
    expect(ki.quelle).toBe('llm');
    expect(plan.methodenDetails.length).toBeGreaterThan(2);
    expect(ki.ergebnis.arrangement).toEqual(plan.maschinenlesbar.arrangement);
  });
});
