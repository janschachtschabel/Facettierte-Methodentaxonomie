import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import type { FastifyInstance } from 'fastify';
import { buildApp } from '../src/app.js';
import { loadConfig, type ServerConfig } from '../src/config.js';
import type { E5Analyse, E5Index } from '../src/embeddings/e5-index.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..', '..');
const DIST_DATA = path.join(ROOT, 'dist-data');
const config = (): ServerConfig => ({ ...loadConfig({}), host: '127.0.0.1', llmBaseUrl: '', llmApiKey: '', llmRateLimitPerMin: 1000, apiRateLimitPerMin: 100000 });

// Fake E5: says "gestalten" for every text and prefers one method, and counts its calls.
const fakeE5 = () => {
  const index = {
    modelId: 'fake-e5',
    pruefsumme: 'x',
    aufrufe: 0,
    async analyse(): Promise<E5Analyse> {
      index.aufrufe++;
      return {
        zielart: [['gestalten', 0.86], ['konzepte', 0.84], ['fakten', 0.83]],
        methods: { 'design-thinking': 0.87, 'think-pair-share': 0.84 },
        werte: {},
        dauerMs: 1
      };
    },
    vektoren: () => ({ modelId: 'fake-e5', pruefsumme: 'x', dim: 1, eintraege: {} })
  };
  return index as E5Index & { aufrufe: number };
};

describe('E5 im Server', () => {
  let app: FastifyInstance;
  const e5 = fakeE5();
  beforeAll(async () => {
    app = await buildApp({ distDataDir: DIST_DATA, config: config(), e5 });
  });
  afterAll(async () => app.close());
  const plan = async (payload: Record<string, unknown>) =>
    (await app.inject({ method: 'POST', url: '/api/v1/plan', payload: { umfang: 'kompakt', ...payload } })).json();

  it('meldet E5 als Engine', async () => {
    const meta = (await app.inject({ method: 'GET', url: '/api/v1/meta' })).json();
    expect(meta.embeddingsEngine).toBe('e5');
    expect(meta.embeddingsModel).toBe('fake-e5');
  });

  it('nimmt die Zielart von E5, wenn keine Wortregel greift', async () => {
    const vorher = e5.aufrufe;
    const r = await plan({ text: 'Klasse 7, 45 Minuten: Wir befassen uns mit dem Thema Wasser.' });
    expect(e5.aufrufe).toBe(vorher + 1);
    expect(r.erkannteKriterien.zielart).toBe('gestalten');
  });

  it('fragt E5 nicht, wenn die Anfrage Zielart oder Zieltyp selbst setzt', async () => {
    const vorher = e5.aufrufe;
    await plan({ text: 'Klasse 7, 45 Minuten: Wir befassen uns mit dem Thema Wasser.', zielart: 'konzepte' });
    expect(e5.aufrufe).toBe(vorher);
  });

  it('liefert Textsignale für den Baukasten', async () => {
    const res = await app.inject({ method: 'POST', url: '/api/v1/textsignale', payload: { text: 'Wir befassen uns mit dem Thema Wasser.' } });
    expect(res.statusCode).toBe(200);
    const j = res.json();
    expect(j.engine).toBe('e5');
    expect(j.zielart).toBe('gestalten');
    expect(j.semanticScores['design-thinking']).toBeGreaterThan(0);
  });

  it('lehnt Textsignale ohne Text ab', async () => {
    const res = await app.inject({ method: 'POST', url: '/api/v1/textsignale', payload: {} });
    expect(res.statusCode).toBe(400);
  });
});

describe('Server ohne E5', () => {
  it('liefert Textsignale aus den Wortregeln', async () => {
    const app = await buildApp({ distDataDir: DIST_DATA, config: config(), e5: null });
    const res = await app.inject({ method: 'POST', url: '/api/v1/textsignale', payload: { text: 'Wir diskutieren ein ethisches Dilemma.' } });
    expect(res.json()).toMatchObject({ zielart: 'urteilen' });
    expect(res.json().semanticScores).toBeUndefined();
    await app.close();
  });
});
