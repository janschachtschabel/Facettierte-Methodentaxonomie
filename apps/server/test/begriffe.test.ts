import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import type { FastifyInstance } from 'fastify';
import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { StreamableHTTPClientTransport } from '@modelcontextprotocol/sdk/client/streamableHttp.js';
import { buildApp } from '../src/app.js';
import { loadConfig } from '../src/config.js';

// FMT 4.1: a KI client knows "Sekundarstufe I" or "Turnhalle", not sek1 or bewegungsraum. resolve_terms and
// POST /api/v1/begriffe resolve such words; the code fields of the tools take them directly.

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..', '..');
type Ergebnis = { isError?: boolean; content: Array<{ type: string; text: string }> };

describe('FMT 4.1 Begriffsauflösung über REST und MCP', () => {
  let app: FastifyInstance;
  let client: Client;
  const rufe = async (name: string, args: Record<string, unknown>) => {
    const r = (await client.callTool({ name, arguments: args })) as Ergebnis;
    return { fehler: r.isError === true, text: r.content[0].text };
  };

  beforeAll(async () => {
    app = await buildApp({
      distDataDir: path.join(ROOT, 'dist-data'),
      config: { ...loadConfig({}), host: '127.0.0.1', llmBaseUrl: '', llmApiKey: '', apiRateLimitPerMin: 100000 }
    });
    const addr = await app.listen({ port: 0, host: '127.0.0.1' });
    client = new Client({ name: 'begriffe', version: '1.0.0' });
    await client.connect(new StreamableHTTPClientTransport(new URL('/mcp', addr)));
  });
  afterAll(async () => {
    await client.close();
    await app.close();
  });

  it('POST /api/v1/begriffe löst Begriffe auf (Text oder { begriff, feld })', async () => {
    const r = await app.inject({
      method: 'POST',
      url: '/api/v1/begriffe',
      payload: { begriffe: ['Sekundarstufe I', { begriff: 'Turnhalle', feld: 'raum' }, 'Mondbasis'] }
    });
    expect(r.statusCode).toBe(200);
    const { aufloesungen } = r.json();
    expect(aufloesungen.map((a: { status: string }) => a.status)).toEqual(['eindeutig', 'eindeutig', 'unbekannt']);
    expect(aufloesungen[0].kandidaten[0]).toMatchObject({ feld: 'bildungsstufe', wert: 'sek1' });
    expect(aufloesungen[1].kandidaten[0]).toMatchObject({ feld: 'raum', wert: 'bewegungsraum', weg: 'alternativ' });
  });

  it('POST /api/v1/begriffe: fehlende, leere oder zu viele Begriffe ergeben HTTP 400 mit deutschem Text', async () => {
    for (const payload of [{}, { begriffe: [] }, { begriffe: [''] }, { begriffe: Array(51).fill('sek1') }, { begriffe: [{ begriff: 'x', feld: 3 }] }]) {
      const r = await app.inject({ method: 'POST', url: '/api/v1/begriffe', payload });
      expect(r.statusCode, JSON.stringify(payload).slice(0, 60)).toBe(400);
      expect(r.json().fehler).toBeTruthy();
    }
  });

  it('MCP resolve_terms liefert dieselbe Auflösung wie REST', async () => {
    const begriffe = [{ begriff: 'Beamer' }, { begriff: 'Klasse 7', feld: 'bildungsstufe' }];
    const mcp = await rufe('resolve_terms', { begriffe });
    expect(mcp.fehler).toBe(false);
    const rest = (await app.inject({ method: 'POST', url: '/api/v1/begriffe', payload: { begriffe } })).json();
    expect(JSON.parse(mcp.text)).toEqual(rest);
    expect(rest.aufloesungen[0].kandidaten[0]).toMatchObject({ feld: 'maxTechnik', wert: 't-projektion' });
  });

  it('Codefelder der Tools nehmen Bezeichnungen und alternative Bezeichnungen; die Werte nennt describe_vocabulary', async () => {
    const r = await rufe('plan_scenario', { umfang: 'kandidaten', text: 'Bruchrechnung, 45 Minuten', bildungsstufe: 'Sekundarstufe I', raum: 'Turnhalle' });
    expect(r.fehler, r.text).toBe(false);
    const kriterien = JSON.parse(r.text).kriterien;
    expect(kriterien).toMatchObject({ bildungsstufe: 'sek1', raum: 'bewegungsraum' });
    expect(JSON.parse(r.text).uebersetzt).toEqual([
      { feld: 'bildungsstufe', eingabe: 'Sekundarstufe I', code: 'sek1' },
      { feld: 'raum', eingabe: 'Turnhalle', code: 'bewegungsraum' }
    ]);
    const raum = JSON.parse((await rufe('describe_vocabulary', { feld: 'raum' })).text);
    expect(raum.werte.map((w: { code: string }) => w.code)).toContain('bewegungsraum');
  });
});
