import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import type { FastifyInstance } from 'fastify';
import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { StreamableHTTPClientTransport } from '@modelcontextprotocol/sdk/client/streamableHttp.js';
import { buildApp } from '../src/app.js';
import { loadConfig } from '../src/config.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..', '..');

// R18 (accepted and documented in README, DEPLOYMENT and ApiMcpPage): errors of the SDK schema check come as SDK
// text with isError and the allowed values, not as the German { fehler } form of the tools' own errors.
describe('MCP: Fehler aus der Schemaprüfung (R18, dokumentiert)', () => {
  let app: FastifyInstance;
  let client: Client;
  beforeAll(async () => {
    app = await buildApp({
      distDataDir: path.join(ROOT, 'dist-data'),
      config: { ...loadConfig({}), host: '127.0.0.1', llmBaseUrl: '', llmApiKey: '', apiRateLimitPerMin: 100000 }
    });
    const addr = await app.listen({ port: 0, host: '127.0.0.1' });
    client = new Client({ name: 'r18', version: '1.0.0' });
    await client.connect(new StreamableHTTPClientTransport(new URL('/mcp', addr)));
  });
  afterAll(async () => {
    await client.close();
    await app.close();
  });

  it('unbekannter Raum: isError mit Feld, Eingabe und höchstens drei Vorschlägen; die ganze Liste liefert describe_vocabulary', async () => {
    const r = await client.callTool({ name: 'plan_scenario', arguments: { umfang: 'kandidaten', raum: 'mondbasis' } });
    expect(r.isError).toBe(true);
    const json = JSON.parse((r.content as Array<{ text: string }>)[0].text);
    expect(json).toMatchObject({ feld: 'raum', eingabe: 'mondbasis' });
    expect(json.vorschlaege.length).toBeLessThanOrEqual(3);
    const fast = JSON.parse(((await client.callTool({ name: 'plan_scenario', arguments: { umfang: 'kandidaten', raum: 'klasenraum' } })).content as Array<{ text: string }>)[0].text);
    expect(fast.vorschlaege[0].code).toBe('klassenraum');
    const alle = JSON.parse(((await client.callTool({ name: 'describe_vocabulary', arguments: { feld: 'raum' } })).content as Array<{ text: string }>)[0].text);
    expect(alle.werte.map((w: { code: string }) => w.code)).toContain('klassenraum');
  });
});
