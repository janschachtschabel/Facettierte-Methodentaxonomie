import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import type { FastifyInstance } from 'fastify';
import { buildApp } from '../src/app.js';
import { loadConfig } from '../src/config.js';

const DIST_DATA = path.join(path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..', '..'), 'dist-data');

describe('Code-Audit 1.1.2027: Vorschaubilder im Zwischenspeicher', () => {
  let app: FastifyInstance;
  beforeAll(async () => {
    app = await buildApp({ distDataDir: DIST_DATA, config: { ...loadConfig({}), llmApiKey: '' }, textmodell: null, stundenleser: null, phasentextModell: null });
    await app.ready();
  });
  afterAll(async () => app.close());
  afterEach(() => vi.unstubAllGlobals());

  it('große Bilder werden jedes Mal geholt, kleine nur einmal (der Speicher hält höchstens 200 kleine)', async () => {
    const bild = (n: number) => new Response(new Uint8Array(n), { status: 200, headers: { 'Content-Type': 'image/png', 'Content-Length': String(n) } });
    const abruf = vi.fn(async (url: string) => bild(url.includes('gross') ? 1024 * 1024 : 10 * 1024));
    vi.stubGlobal('fetch', abruf);
    const u = (name: string) => `/api/oer/vorschau?u=${encodeURIComponent(`https://redaktion.openeduhub.net/edu-sharing/preview/${name}-audit`)}`;
    for (let i = 0; i < 2; i++) expect((await app.inject({ method: 'GET', url: u('gross') })).statusCode).toBe(200);
    for (let i = 0; i < 2; i++) expect((await app.inject({ method: 'GET', url: u('klein') })).statusCode).toBe(200);
    expect(abruf.mock.calls.filter(([x]) => String(x).includes('gross'))).toHaveLength(2);
    expect(abruf.mock.calls.filter(([x]) => String(x).includes('klein'))).toHaveLength(1);
  });
});
