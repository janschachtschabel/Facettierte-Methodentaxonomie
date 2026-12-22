import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import type { FastifyInstance } from 'fastify';
import { buildApp } from '../src/app.js';
import { leseSseDeltas } from '../src/llm/client.js';

// Streaming des Materials (2026-12-10): der lange Material-Aufruf zeigt Text, sobald er kommt.
// Antwort von /api/assistant/material/stream ist NDJSON: {typ:'text',text} … dann {typ:'ende',…} oder {typ:'fehler',fehler}.
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..', '..');
const DIST_DATA = path.join(ROOT, 'dist-data');

const TEILE = ['# Arbeitsblatt', '\n\n## Auftrag', '\nLies den Text.'];

function zeilen(text: string): Array<Record<string, unknown>> {
  return text
    .split('\n')
    .filter((z) => z.trim())
    .map((z) => JSON.parse(z));
}

describe('leseSseDeltas', () => {
  it('liest Textstücke und finish_reason aus OpenAI-SSE, auch über Chunk-Grenzen', async () => {
    const sse =
      'data: {"choices":[{"delta":{"role":"assistant"}}]}\n\n' +
      'data: {"choices":[{"delta":{"content":"Hal"}}]}\n\n' +
      'data: {"choices":[{"delta":{"content":"lo"},"finish_reason":null}]}\n\n' +
      ': kommentar\n\n' +
      'data: {"choices":[{"delta":{},"finish_reason":"length"}]}\n\n' +
      'data: [DONE]\n\n';
    const bytes = new TextEncoder().encode(sse);
    const stream = new ReadableStream<Uint8Array>({
      start(c) {
        // in ungünstige Stücke schneiden
        for (let i = 0; i < bytes.length; i += 7) c.enqueue(bytes.slice(i, i + 7));
        c.close();
      }
    });
    const stuecke: string[] = [];
    const ende = await leseSseDeltas(stream, (t) => stuecke.push(t));
    expect(stuecke.join('')).toBe('Hallo');
    expect(ende).toEqual({ content: 'Hallo', abgeschnitten: true });
  });
});

describe('Material mit Streaming', () => {
  let mock: http.Server;
  let app: FastifyInstance;
  let appOhneKi: FastifyInstance;
  let fehler = false;
  const koerper: Array<Record<string, unknown>> = [];

  beforeAll(async () => {
    mock = http.createServer((req, res) => {
      let body = '';
      req.on('data', (c) => (body += c));
      req.on('end', () => {
        const parsed = JSON.parse(body || '{}');
        koerper.push(parsed);
        if (fehler) {
          res.writeHead(500, { 'Content-Type': 'application/json' });
          res.end(JSON.stringify({ error: { message: 'kaputt' } }));
          return;
        }
        if (!parsed.stream) {
          res.writeHead(200, { 'Content-Type': 'application/json' });
          res.end(JSON.stringify({ choices: [{ finish_reason: 'stop', message: { content: TEILE.join('') } }] }));
          return;
        }
        res.writeHead(200, { 'Content-Type': 'text/event-stream' });
        for (const t of TEILE) res.write(`data: ${JSON.stringify({ choices: [{ delta: { content: t } }] })}\n\n`);
        res.write(`data: ${JSON.stringify({ choices: [{ delta: {}, finish_reason: 'stop' }] })}\n\n`);
        res.end('data: [DONE]\n\n');
      });
    });
    await new Promise<void>((r) => mock.listen(0, '127.0.0.1', r));
    const port = (mock.address() as { port: number }).port;
    const basis = {
      port: 0,
      host: '127.0.0.1',
      corsOrigin: '*',
      llmModel: 'mock-mini',
      llmAllowByok: true,
      llmRateLimitPerMin: 1000,
      llmTimeoutMs: 5000,
      llmCacheMax: 100,
      llmCacheTtlMs: 60000
    };
    app = await buildApp({
      distDataDir: DIST_DATA,
      textmodell: null,
      config: { ...basis, llmBaseUrl: `http://127.0.0.1:${port}/v1`, llmApiKey: 'sk-test' }
    } as never);
    appOhneKi = await buildApp({ distDataDir: DIST_DATA, textmodell: null, config: { ...basis } } as never);
    await app.ready();
    await appOhneKi.ready();
  });

  afterAll(async () => {
    await app.close();
    await appOhneKi.close();
    await new Promise<void>((r) => mock.close(() => r()));
  });

  const anfrage = (a: FastifyInstance, thema: string) =>
    a.inject({
      method: 'POST',
      url: '/api/assistant/material/stream',
      payload: { baustein: 'abrufquiz', fach: 'Biologie', thema, materialTyp: 'arbeitsblatt' }
    });

  it('schickt Textstücke als NDJSON und am Ende das ganze Material', async () => {
    fehler = false;
    const res = await anfrage(app, 'Zellen');
    expect(res.statusCode).toBe(200);
    expect(res.headers['content-type']).toContain('application/x-ndjson');
    const z = zeilen(res.body);
    expect(z.filter((x) => x.typ === 'text').map((x) => x.text)).toEqual(TEILE);
    const ende = z.at(-1)!;
    expect(ende).toMatchObject({ typ: 'ende', quelle: 'llm', gecacht: false, material: TEILE.join(''), baustein: expect.any(String) });
    expect(koerper.at(-1)!.stream).toBe(true);
  });

  it('liefert beim zweiten Mal den Cache ohne Textstücke', async () => {
    const res = await anfrage(app, 'Zellen');
    const z = zeilen(res.body);
    expect(z).toHaveLength(1);
    expect(z[0]).toMatchObject({ typ: 'ende', gecacht: true, material: TEILE.join('') });
  });

  it('meldet einen Fehler der KI als letzte Zeile', async () => {
    fehler = true;
    const res = await anfrage(app, 'Atome');
    const z = zeilen(res.body);
    expect(z.at(-1)!.typ).toBe('fehler');
    expect(String(z.at(-1)!.fehler)).toContain('HTTP 500');
    fehler = false;
  });

  it('ohne KI kommt die Vorlage als eine Endzeile', async () => {
    const res = await anfrage(appOhneKi, 'Zellen');
    const z = zeilen(res.body);
    expect(z).toHaveLength(1);
    expect(z[0]).toMatchObject({ typ: 'ende', quelle: 'deterministisch' });
  });

  it('behält CORS-Kopfzeilen bei', async () => {
    const res = await app.inject({
      method: 'POST',
      url: '/api/assistant/material/stream',
      headers: { origin: 'https://beispiel.test' },
      payload: { baustein: 'abrufquiz', thema: 'Zellen', materialTyp: 'arbeitsblatt', fach: 'Biologie' }
    });
    expect(res.headers['access-control-allow-origin']).toBeTruthy();
  });

  it('prüft die Eingaben vor dem Streamen (400 als JSON)', async () => {
    const res = await app.inject({ method: 'POST', url: '/api/assistant/material/stream', payload: { baustein: 'gibt-es-nicht' } });
    expect(res.statusCode).toBe(400);
    expect(res.json().fehler).toBeTruthy();
  });

  it('der alte Weg ohne Streaming bleibt gleich', async () => {
    const res = await app.inject({
      method: 'POST',
      url: '/api/assistant/material',
      payload: { baustein: 'abrufquiz', fach: 'Biologie', thema: 'Moleküle', materialTyp: 'arbeitsblatt' }
    });
    expect(res.json().material).toBe(TEILE.join(''));
    expect(koerper.at(-1)!.stream).toBeUndefined();
  });
});
