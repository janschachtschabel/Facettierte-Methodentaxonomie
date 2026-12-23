import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import type { FastifyInstance } from 'fastify';
import { buildApp } from '../src/app.js';
import { loadConfig, type ServerConfig } from '../src/config.js';
import type { TextmodellAnalyse, TextmodellIndex } from '../src/embeddings/textmodell-index.js';
import { TEXTMODELL_PROFILE, type TextmodellId } from '../src/embeddings/textmodell-profile.js';
import { TEXTMODELL_SCHWELLEN } from '../src/llm/textsignale.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..', '..');
const DIST_DATA = path.join(ROOT, 'dist-data');
const config = (): ServerConfig => ({ ...loadConfig({}), host: '127.0.0.1', llmBaseUrl: '', llmApiKey: '', llmRateLimitPerMin: 1000, apiRateLimitPerMin: 100000 });

// Fake text model: says "gestalten" for every text and prefers one method, and counts its calls.
const fakeTextmodell = () => {
  const index = {
    modelId: 'fake-modell',
    profil: 'e5-small',
    pruefsumme: 'x',
    aufrufe: 0,
    async analyse(): Promise<TextmodellAnalyse> {
      index.aufrufe++;
      return {
        zielart: [['gestalten', 0.86], ['konzepte', 0.84], ['fakten', 0.83]],
        methods: { 'design-thinking': 0.87, 'think-pair-share': 0.84 },
        werte: {},
        dauerMs: 1
      };
    },
    vektoren: () => ({ modelId: 'fake-modell', pruefsumme: 'x', dim: 1, eintraege: {} })
  };
  return index as TextmodellIndex & { aufrufe: number };
};

describe('Textmodell im Server', () => {
  let app: FastifyInstance;
  const textmodell = fakeTextmodell();
  beforeAll(async () => {
    app = await buildApp({ distDataDir: DIST_DATA, config: config(), textmodell });
  });
  afterAll(async () => app.close());
  const plan = async (payload: Record<string, unknown>) =>
    (await app.inject({ method: 'POST', url: '/api/v1/plan', payload: { umfang: 'kompakt', ...payload } })).json();

  it('meldet Textmodell als Engine', async () => {
    const meta = (await app.inject({ method: 'GET', url: '/api/v1/meta' })).json();
    expect(meta.embeddingsEngine).toBe('textmodell');
    expect(meta.embeddingsModel).toBe('fake-modell');
  });

  it('rät die Zielart nicht aus dem Textmodell, wenn keine Wortregel greift (WLO-Blindurteil 2026-12-12)', async () => {
    // Without per-sentence thresholds the whole text is encoded exactly once.
    app.fmtStore.textmodellSchwellen = {};
    const vorher = textmodell.aufrufe;
    const r = await plan({ text: 'Klasse 7, 45 Minuten: Wir befassen uns mit dem Thema Wasser.' });
    expect(textmodell.aufrufe).toBe(vorher + 1);
    expect(r.erkannteKriterien.zielart).not.toBe('gestalten');
    app.fmtStore.textmodellSchwellen = null;
  });

  it('hat gemessene Standardschwellen, satzweise nur wo gemessen', () => {
    // Every model fills only the two fields that held up on the cases not used for choosing (docs/qualitaet/2026-12-23-textmodelle.md).
    for (const id of Object.keys(TEXTMODELL_PROFILE) as TextmodellId[]) expect(Object.keys(TEXTMODELL_SCHWELLEN[id]).sort()).toEqual(['planungsprofil', 'vorwissen']);
    expect(TEXTMODELL_SCHWELLEN['arctic-embed-m-v2'].vorwissen.satzweise).toBe(true);
  });

  it('fragt Textmodell nicht, wenn die Anfrage Zielart oder Zieltyp selbst setzt', async () => {
    const vorher = textmodell.aufrufe;
    await plan({ text: 'Klasse 7, 45 Minuten: Wir befassen uns mit dem Thema Wasser.', zielart: 'konzepte' });
    expect(textmodell.aufrufe).toBe(vorher);
  });

  it('liefert Textsignale für den Baukasten', async () => {
    const res = await app.inject({ method: 'POST', url: '/api/v1/textsignale', payload: { text: 'Wir befassen uns mit dem Thema Wasser.' } });
    expect(res.statusCode).toBe(200);
    const j = res.json();
    expect(j.engine).toBe('textmodell');
    expect(j.zielart).toBeUndefined();
    expect(j.semanticScores['design-thinking']).toBeGreaterThan(0);
  });

  it('lehnt Textsignale ohne Text ab', async () => {
    const res = await app.inject({ method: 'POST', url: '/api/v1/textsignale', payload: {} });
    expect(res.statusCode).toBe(400);
  });
});

describe('Server ohne Textmodell', () => {
  it('liefert Textsignale aus den Wortregeln', async () => {
    const app = await buildApp({ distDataDir: DIST_DATA, config: config(), textmodell: null });
    const res = await app.inject({ method: 'POST', url: '/api/v1/textsignale', payload: { text: 'Wir diskutieren ein ethisches Dilemma.' } });
    expect(res.json()).toMatchObject({ zielart: 'urteilen' });
    expect(res.json().semanticScores).toBeUndefined();
    await app.close();
  });
});

describe('Textmodell füllt Lücken in Anfragefeldern', () => {
  // Fake text model that is sure about one value per vocabulary, and less sure for the sentence "egal".
  const textmodellWerte = () => {
    const index = {
      modelId: 'fake-modell',
      profil: 'e5-small',
      pruefsumme: 'x',
      neuBerechnet: 0,
      async analyse(text: string): Promise<TextmodellAnalyse> {
        const sicher = text.includes('egal') ? 0.5 : 0.92;
        return {
          zielart: [],
          methods: {},
          werte: { sprachniveau: [['a2', sicher], ['b1', sicher - 0.05]], vorwissen: [['keins', 0.91], ['solide', 0.909]] },
          dauerMs: 1
        };
      },
      vektoren: () => ({ modelId: 'fake-modell', pruefsumme: 'x', dim: 1, eintraege: {} })
    };
    return index as TextmodellIndex;
  };
  let app: FastifyInstance;
  beforeAll(async () => {
    app = await buildApp({ distDataDir: DIST_DATA, config: config(), textmodell: textmodellWerte() });
    app.fmtStore.textmodellSchwellen = { sprachniveau: { score: 0.88, abstand: 0.01 }, vorwissen: { score: 0.88, abstand: 0.01 } };
  });
  afterAll(async () => app.close());
  const signale = async (payload: Record<string, unknown>) => (await app.inject({ method: 'POST', url: '/api/v1/textsignale', payload })).json();

  it('setzt ein Feld, wenn Score und Abstand reichen und nichts anderes es setzt', async () => {
    const r = await signale({ text: 'Integrationskurs mit Teilnehmenden ohne viel Deutsch.' });
    expect(r.felder).toEqual({ sprachniveau: 'a2' });
    expect(r.treffer.sprachniveau).toEqual(['a2', 0.92]);
  });

  it('lässt ein Feld frei, wenn der Abstand zum zweiten Wert zu klein ist (vorwissen) oder der Score zu niedrig', async () => {
    expect((await signale({ text: 'Integrationskurs' })).felder?.vorwissen).toBeUndefined();
    expect((await signale({ text: 'egal' })).felder).toBeUndefined();
  });

  it('setzt kein Feld, das der Text schon nennt', async () => {
    const r = await signale({ text: 'Integrationskurs, Sprachniveau B1.' });
    expect(r.felder?.sprachniveau).toBeUndefined();
  });

  it('nimmt die Felder in den Plan', async () => {
    const r = (await app.inject({ method: 'POST', url: '/api/v1/plan', payload: { umfang: 'kompakt', text: 'Integrationskurs, 90 Minuten, Thema Einkaufen.' } })).json();
    expect(r.erkannteKriterien.sprachniveau).toBe('a2');
  });

  it('setzt ohne Schwelle für ein Feld nichts', async () => {
    app.fmtStore.textmodellSchwellen = {};
    expect((await signale({ text: 'Integrationskurs' })).felder).toBeUndefined();
  });
});
