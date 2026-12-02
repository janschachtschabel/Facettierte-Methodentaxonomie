import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import type { FastifyInstance } from 'fastify';
import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { StreamableHTTPClientTransport } from '@modelcontextprotocol/sdk/client/streamableHttp.js';
import { buildApp } from '../src/app.js';
import { loadConfig, type ServerConfig } from '../src/config.js';

/**
 * Befunde aus dem Szenariotest über POST /api/v1/plan (Zero-LLM-Planung aus Freitext), Serverseite:
 * was die Planung in REST und MCP (build_scenario_plan) gleich sagen muss.
 */
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..', '..');
const DIST_DATA = path.join(ROOT, 'dist-data');

const config = (over: Partial<ServerConfig> = {}): ServerConfig => ({
  ...loadConfig({}),
  host: '127.0.0.1',
  llmBaseUrl: '',
  llmApiKey: '',
  llmRateLimitPerMin: 1000,
  apiRateLimitPerMin: 100000,
  ...over
});

type Plan = Record<string, any>;

describe('Szenariotest /plan: Befunde B1–B5 (REST und MCP)', () => {
  let app: FastifyInstance;
  let client: Client;
  const rest = async (payload: Record<string, unknown>): Promise<Plan> =>
    (await app.inject({ method: 'POST', url: '/api/v1/plan', payload: { umfang: 'kompakt', ...payload } })).json();
  const mcp = async (args: Record<string, unknown>): Promise<Plan> => {
    const r = await client.callTool({ name: 'build_scenario_plan', arguments: args });
    return JSON.parse((r.content as Array<{ text: string }>)[0].text);
  };

  beforeAll(async () => {
    app = await buildApp({ distDataDir: DIST_DATA, config: config() });
    const addr = await app.listen({ port: 0, host: '127.0.0.1' });
    client = new Client({ name: 'plan-befunde', version: '1.0.0' });
    await client.connect(new StreamableHTTPClientTransport(new URL('/mcp', addr)));
  });
  afterAll(async () => {
    await client.close();
    await app.close();
  });

  it('B1: ohne Schrift – die Phase nennt den fehlenden Schriftbedarf der übrigen Methoden, REST wie MCP', async () => {
    const text = 'Deutsch Klasse 1, 22 Kinder, 20 Minuten, Bildergeschichte beschreiben, die Kinder können noch nicht lesen und schreiben';
    for (const p of [await rest({ text }), await mcp({ text })]) {
      expect(p.modus).toBe('phase');
      expect(p.erkannteKriterien.ohneSchrift).toEqual(['lesen', 'schreiben']);
      expect(p.hinweise).toContainEqual(expect.stringMatching(/Für die übrigen Methoden ist kein Schriftbedarf angegeben; prüfe/));
    }
  });

  it('B1: ohneSchrift nur einer Teilgruppe (Feld gruppen) gibt keinen Satz für die ganze Lerngruppe', async () => {
    const p = await rest({
      text: 'Deutsch Klasse 1, 22 Kinder, 45 Minuten, Bildergeschichte beschreiben',
      gruppen: [
        { id: 'regel', label: 'Klasse', count: 18 },
        { id: 'anfang', label: 'Leseanfänger', count: 4, ohneSchrift: ['lesen', 'schreiben'] }
      ]
    });
    expect((p.hinweise || []).some((h: string) => /kein Schriftbedarf angegeben/.test(h))).toBe(false);
  });

  it('B3: ohne Zeitangabe stellt der Phasenhinweis keine erfundene Dauer als Angabe dar', async () => {
    const text = 'Online-Seminar Erwachsenenbildung, 30 Teilnehmende verteilt, asynchron über eine Woche, Peer-Feedback zu Projektskizzen';
    for (const p of [await rest({ text }), await mcp({ text })]) {
      expect(p.modus).toBe('phase');
      expect(p.erkannteKriterien.zeitMin).toBeUndefined();
      expect(p.pflichtangaben.fehlt).toContain('zeit');
      expect(p.hinweis).not.toMatch(/^\d+ Minuten reichen nicht/);
      expect(p.hinweis).toMatch(/^Keine Dauer angegeben: Für einen Ablauf wurde eine Stunde von 45 Minuten angenommen; der kürzeste Ablauf braucht \d+ min\./);
      expect(p.hinweis).toMatch(/Dauer angeben/);
    }
  });

  it('B3: mit genannter Zeit bleibt der bisherige Hinweis', async () => {
    const p = await rest({ text: 'Deutsch Klasse 1, 22 Kinder, 20 Minuten, Bildergeschichte beschreiben' });
    expect(p.modus).toBe('phase');
    expect(p.hinweis).toMatch(/^20 Minuten reichen nicht für einen vollständigen Ablauf/);
  });
});
