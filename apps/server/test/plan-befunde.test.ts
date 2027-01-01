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
    const r = await client.callTool({ name: 'plan_scenario', arguments: args });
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

  it('B1: ohne Schrift – der Plan nennt den fehlenden Schriftbedarf der übrigen Methoden, REST wie MCP', async () => {
    // Seit der gelernten Kettenwahl (Kettenfix 2026-12-16) passt eine Kette in die 20 Minuten; vorher fiel der Plan
    // auf eine Phase zurück. Der Hinweis gilt für beide Formen.
    const text = 'Deutsch Klasse 1, 22 Kinder, 20 Minuten, Bildergeschichte beschreiben, die Kinder können noch nicht lesen und schreiben';
    for (const p of [await rest({ text }), await mcp({ text })]) {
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
    // Until E3–E8 the shortest plan for this text overran the assumed 45 minutes, so /plan fell back to one phase with
    // the hint "Keine Dauer angegeben: … angenommen" (briefings.ts). Since E3–E8 the time distribution fits every chain
    // into the budget, and since FMT 4.1 (Entscheidung 3) a step that does not fit stays open instead of overrunning: the
    // text now gets a plan of the assumed length, 90 minutes in adult education. B3 still holds: the assumption is stated
    // as such, and no hint presents it as the requested time.
    for (const p of [await rest({ text }), await mcp({ text })]) {
      expect(p.modus).not.toBe('phase');
      expect(p.thematischeTabelle?.length).toBeGreaterThan(0);
      expect(p.pruefung.dauerMin).toBeLessThanOrEqual(90);
      expect(p.pflichtangaben.fehlt).toContain('zeit');
      expect(p.pflichtangaben.angenommen).toContainEqual(expect.objectContaining({ feld: 'zeit', wert: 90, grund: expect.stringMatching(/Keine Zeitangabe/) }));
      for (const h of [p.hinweis, ...(p.hinweise || [])].filter(Boolean)) {
        expect(h).not.toMatch(/^\d+ Minuten reichen nicht/);
        expect(h).not.toMatch(/90 Minuten/);
      }
    }
  });

  it('B5: eine im Text genannte Teilgruppe bekommt einen Eintrag in hinweise, REST wie MCP', async () => {
    const faelle: Array<[string, string]> = [
      ['Mathematik Klasse 8, 28 Lernende, Doppelstunde 90 Minuten, lineare Funktionen erklären und anwenden, zwei Lernende mit Hörbeeinträchtigung', 'Hörbeeinträchtigung'],
      ['Englisch Klasse 6, 26 Lernende, 45 Minuten, Vokabeln wiederholen und sichern, eine Schülerin im Rollstuhl', 'im Rollstuhl']
    ];
    for (const [text, stichwort] of faelle) {
      for (const p of [await rest({ text }), await mcp({ text })]) {
        const h = (p.hinweise as string[]).find((x) => x.startsWith('Im Text ist eine Teilgruppe genannt'));
        expect(h, text).toBeTruthy();
        expect(h).toContain(`(${stichwort})`);
        expect(h).toMatch(/als Teilgruppe im Feld gruppen angeben\.$/i);
        expect(h).not.toMatch(/geeignet|empfohlen|wirksam/);
      }
    }
  });

  it('B5: eine Teilgruppe, die der Text nicht anlegt, ist nicht in die Planung eingegangen', async () => {
    const text = 'Deutsch Klasse 1, 22 Kinder, 45 Minuten, Bildergeschichte beschreiben, zwei Kinder können noch nicht lesen';
    for (const p of [await rest({ text }), await mcp({ text })]) {
      expect(p.erkannteKriterien.ohneSchrift).toBeUndefined();
      expect(p.hinweise).toContain(
        'Im Text ist eine Teilgruppe genannt (können noch nicht lesen); sie ist nicht in die Planung eingegangen. Als Teilgruppe im Feld gruppen angeben.'
      );
    }
  });

  it('B5: kein Eintrag, wenn gruppen übergeben ist oder der Text keine Teilgruppe nennt', async () => {
    const mitGruppen = await rest({
      text: 'Englisch Klasse 6, 26 Lernende, 45 Minuten, Vokabeln wiederholen und sichern, eine Schülerin im Rollstuhl',
      gruppen: [
        { id: 'regel', label: 'Klasse', count: 25 },
        { id: 'motorik', label: 'Rollstuhl', count: 1, ohneBewegung: true }
      ]
    });
    const ohne = await rest({ text: 'Englisch Klasse 6, 26 Lernende, 45 Minuten, Vokabeln wiederholen und sichern' });
    for (const p of [mitGruppen, ohne]) {
      expect((p.hinweise as string[]).some((x) => x.startsWith('Im Text ist eine Teilgruppe genannt'))).toBe(false);
    }
  });

  it('Review W1: ganze Lerngruppe mit Zahlwort behält ohneSchrift und bekommt keinen Teilgruppenhinweis, REST wie MCP', async () => {
    for (const text of [
      'Förderschule, meine sechs Schüler können noch nicht lesen, 45 Minuten Sachunterricht Haustiere',
      'Alphabetisierungskurs, die acht Teilnehmenden können nicht lesen und schreiben, 60 Minuten, Thema Einkaufen',
      'Alle zehn Kinder können nicht lesen, Klasse 1, 45 Minuten, Thema Herbst'
    ]) {
      for (const p of [await rest({ text }), await mcp({ text })]) {
        expect(p.erkannteKriterien.ohneSchrift, text).toEqual(['lesen', 'schreiben']);
        expect((p.hinweise as string[]).some((x) => x.startsWith('Im Text ist eine Teilgruppe genannt')), text).toBe(false);
      }
    }
    // Gegenprobe: Zahlwort mit größerer Kopfzahl bleibt Teilgruppe.
    const teil = await rest({ text: 'Deutsch Klasse 3, 24 Kinder, 45 Minuten, Thema Herbst, zwei können noch nicht lesen' });
    expect(teil.erkannteKriterien.ohneSchrift).toBeUndefined();
    expect((teil.hinweise as string[]).some((x) => x.startsWith('Im Text ist eine Teilgruppe genannt'))).toBe(true);
  });

  it('Review W5: unsicheres Lesen gibt einen Hinweis, aber kein ohneSchrift, REST wie MCP', async () => {
    const text = 'Deutsch Klasse 3, 24 Kinder, 45 Minuten, Thema Herbst, die Kinder können noch nicht gut lesen';
    for (const p of [await rest({ text }), await mcp({ text })]) {
      expect(p.erkannteKriterien.ohneSchrift).toBeUndefined();
      expect(p.hinweise).toContainEqual(expect.stringMatching(/Lesen ist laut Text noch unsicher/));
    }
  });

  it('Review b/c: kein Teilgruppenhinweis für „blinder Fleck“ und „Sprachförderung als Thema“; Hörgerät und ohne Deutschkenntnisse geben einen', async () => {
    for (const text of [
      'Biologie Klasse 9, 26 Lernende, 45 Minuten, Auge, der blinde Fleck',
      'Deutsch Klasse 11, 24 Lernende, 90 Minuten, Erörterung, Sprachförderung als Thema einer Erörterung'
    ]) {
      const p = await rest({ text });
      expect((p.hinweise as string[]).some((x) => x.startsWith('Im Text ist eine Teilgruppe genannt')), text).toBe(false);
    }
    const faelle: Array<[string, string]> = [
      ['Englisch Klasse 6, 25 Lernende, ein Kind mit Hörgerät, 45 Minuten Vokabeln wiederholen', 'Hörgerät'],
      ['Englisch Klasse 6, 25 Lernende, zwei Kinder ohne Deutschkenntnisse, 45 Minuten Vokabeln wiederholen', 'ohne Deutschkenntnisse']
    ];
    for (const [text, stichwort] of faelle) {
      for (const p of [await rest({ text }), await mcp({ text })]) {
        expect(p.hinweise, text).toContain(
          `Im Text ist eine Teilgruppe genannt (${stichwort}); sie ist nicht in die Planung eingegangen. Als Teilgruppe im Feld gruppen angeben.`
        );
      }
    }
  });

  it('B3: mit genannter Zeit bleibt der bisherige Hinweis', async () => {
    const p = await rest({ text: 'Deutsch Klasse 1, 22 Kinder, 8 Minuten, Bildergeschichte beschreiben' });
    expect(p.modus).toBe('phase');
    expect(p.hinweis).toMatch(/^8 Minuten reichen nicht für einen vollständigen Ablauf/);
  });
});
