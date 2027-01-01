import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import type { FastifyInstance } from 'fastify';
import { buildApp } from '../src/app.js';
import { loadConfig } from '../src/config.js';
import { callChatCompletion, callChatCompletionStream, type ResolvedLlmTarget } from '../src/llm/client.js';

const antwortMitFehler = () =>
  new Response(JSON.stringify({ error: { message: 'Incorrect API key provided: sk-abc…wxyz' } }), {
    status: 401,
    headers: { 'Content-Type': 'application/json' }
  });
const ziel = (isByok: boolean): ResolvedLlmTarget => ({ baseUrl: 'https://llm.example', model: 'm', apiKey: 'k', isByok });
const opts = { timeoutMs: 1000, maxTokens: 10 } as never;

afterEach(() => vi.unstubAllGlobals());

describe('Code-Audit 1.1.2027: Fehlertexte des LLM-Anbieters', () => {
  it('beim Schlüssel des Servers erreicht der Text des Anbieters den Besucher nicht', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => antwortMitFehler()));
    await expect(callChatCompletion(ziel(false), [{ role: 'user', content: 'x' }], opts)).rejects.toThrow(/^LLM-Anfrage fehlgeschlagen \(HTTP 401\)$/);
    await expect(callChatCompletionStream(ziel(false), [{ role: 'user', content: 'x' }], opts, () => {})).rejects.toThrow(
      /^LLM-Anfrage fehlgeschlagen \(HTTP 401\)$/
    );
  });

  it('beim eigenen Schlüssel sieht die Person den Text ihres Anbieters', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => antwortMitFehler()));
    await expect(callChatCompletion(ziel(true), [{ role: 'user', content: 'x' }], opts)).rejects.toThrow(/Incorrect API key/);
  });
});

describe('Code-Audit 1.1.2027: Sicherheitskopfzeilen', () => {
  const DIST_DATA = path.join(path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..', '..'), 'dist-data');
  let app: FastifyInstance;
  beforeAll(async () => {
    app = await buildApp({ distDataDir: DIST_DATA, config: { ...loadConfig({}), llmApiKey: '' }, textmodell: null, stundenleser: null, phasentextModell: null });
    await app.ready();
  });
  afterAll(async () => app.close());

  it('jede Antwort sagt nosniff und gibt beim Verlassen nur den Ursprung weiter', async () => {
    for (const url of ['/api/meta', '/api/gibt-es-nicht']) {
      const res = await app.inject({ method: 'GET', url });
      expect(res.headers['x-content-type-options'], url).toBe('nosniff');
      expect(res.headers['referrer-policy'], url).toBe('strict-origin-when-cross-origin');
    }
  });
});
