import { describe, it, expect, beforeAll, afterAll, afterEach, vi } from 'vitest';
import path from 'node:path';
import { Writable } from 'node:stream';
import { fileURLToPath } from 'node:url';
import type { FastifyInstance } from 'fastify';
import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { InMemoryTransport } from '@modelcontextprotocol/sdk/inMemory.js';
import { suchkern } from '@fmt/core';
import { buildApp } from '../src/app.js';
import type { CatalogStore } from '../src/catalog-store.js';
import { loadConfig } from '../src/config.js';
import { createFmtMcpServer } from '../src/mcp/server.js';

// Robustheit von /api/v3 und den fmt3_*-Werkzeugen: tiefe Schachtelung, viele gleiche Kennungen, Fehler aus Kuration
// und Prüfer (SuchkernKurationFehler, SuchkernPrueferFehler) ohne interne Details nach außen, mit Logeintrag.

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..', '..');

/** Wert mit `tiefe` geschachtelten Listen, als JSON-Text (JSON.parse schafft das, rekursive Prüfungen nicht immer). */
const tiefJson = (tiefe: number) => '['.repeat(tiefe) + '1' + ']'.repeat(tiefe);

const GEHEIM = 'Kurationsaussage 1 (F03): scope.variant_ref /srv/geheim/pfad';
const PRUEFER_GEHEIM = 'x: Prüfer weist die Eingabe ab: [{"intern":"stack"}]';

type Ergebnis = { isError?: boolean; content: Array<{ type: string; text: string }> };

describe('Robustheit /api/v3 und fmt3_* (tiefe Schachtelung, viele Kennungen, Kuration und Prüfer)', () => {
  let app: FastifyInstance & { fmtStore: CatalogStore };
  let logZeilen: string[] = [];
  const logStrom = new Writable({
    write(chunk, _enc, cb) {
      logZeilen.push(String(chunk));
      cb();
    }
  });
  const postRoh = (url: string, payload: string) =>
    app.inject({ method: 'POST', url, payload, headers: { 'content-type': 'application/json' } });

  beforeAll(async () => {
    app = await buildApp({
      distDataDir: path.join(ROOT, 'dist-data'),
      config: { ...loadConfig({}), host: '127.0.0.1', llmBaseUrl: '', llmApiKey: '', apiRateLimitPerMin: 100000 },
      logger: true,
      logStream: logStrom
    });
    await app.ready();
  });
  afterAll(async () => {
    await app.close();
  });
  afterEach(() => {
    vi.restoreAllMocks();
    logZeilen = [];
  });

  describe('REST', () => {
    it('(a) 20000-fach geschachtelter Wert in angaben: 422 mit Fehlerobjekt, kein 500', async () => {
      const r = await postRoh('/api/search', `{"id":"T1","angaben":{"handlung":"act.explain","anzahl":${tiefJson(20000)}}}`);
      expect(r.statusCode).toBe(422);
      expect(r.json().fehler).toBe('EingabeFehler');
      expect(typeof r.json().meldung).toBe('string');
    });

    it('(a) 20000-fach geschachtelter Wert in der Differenzierung: 422, kein 500', async () => {
      const r = await postRoh(
        '/api/checks/differentiation',
        `{"anfrage":{"anzahl":24,"teilgruppen":${tiefJson(20000)}},"variante":{"handlungen":["act.explain"]},"anpassungen":[]}`
      );
      expect(r.statusCode).toBe(422);
      expect(r.json().fehler).toBe('EingabeFehler');
    });

    it('(b) Differenzierung mit 20000 gleichen Teilgruppenkennungen: 422 in unter 2 s', async () => {
      const koerper = {
        anfrage: {
          anzahl: 24,
          handlungen: ['act.explain'],
          teilgruppen: [{ id: 'a', anzahl: 1, bedarf: ['cap.hear_spoken'] }],
          ueberlappungen: [{ teilgruppen: Array.from({ length: 20000 }, () => 'a'), anzahl: 1 }]
        },
        variante: { handlungen: ['act.explain'], braucht: ['cap.hear_spoken'] },
        anpassungen: []
      };
      const text = JSON.stringify(koerper);
      expect(text.length).toBeLessThan(100 * 1024);
      const t0 = Date.now();
      const r = await postRoh('/api/checks/differentiation', text);
      expect(Date.now() - t0).toBeLessThan(2000);
      expect(r.statusCode).toBe(422);
      expect(r.json().fehler).toBe('EingabeFehler');
    });

    it('(b) 20000 gleiche Teilgruppen in teilgruppen (Körper über 100 kB): 413, kein 500', async () => {
      const teilgruppen = Array.from({ length: 20000 }, () => ({ id: 'a', anzahl: 1 }));
      const r = await postRoh('/api/checks/differentiation', JSON.stringify({ anfrage: { anzahl: 24, teilgruppen }, variante: {}, anpassungen: [] }));
      expect(r.statusCode).toBe(413);
      expect(r.json().fehler).toBe('EingabeFehler');
    });

    for (const [name, fehler, roh] of [
      ['SuchkernKurationFehler', () => new suchkern.SuchkernKurationFehler(GEHEIM), GEHEIM],
      ['SuchkernPrueferFehler', () => new suchkern.SuchkernPrueferFehler(PRUEFER_GEHEIM), PRUEFER_GEHEIM]
    ] as const) {
      it(`(c) ${name} in POST /api/search: 500 mit neutraler Meldung, Logeintrag, keine internen Details`, async () => {
        vi.spyOn(app.fmtStore.suchkern.suche32.kern, 'beantworten').mockImplementation(() => {
          throw fehler();
        });
        const r = await postRoh('/api/search', JSON.stringify({ id: 'T2', angaben: { handlung: 'act.explain' } }));
        expect(r.statusCode).toBe(500);
        expect(r.body).not.toContain(roh);
        expect(r.body).not.toMatch(/geheim|stack|Kurationsaussage|Prüfer weist/);
        expect(r.json().fehler).toBe('Interner Fehler.');
        expect(r.json().meldung).toMatch(/Kurationsdaten|Prüfung/);
        expect(logZeilen.some((z) => z.includes(name) && z.includes('"level":50'))).toBe(true);
      });
    }

    it('(c) ungültiger Modus ist ein Eingabefehler mit kategorie modus (422), auch wenn der Kern ihn meldet', async () => {
      const r = await postRoh('/api/search?modus=pilot', JSON.stringify({ id: 'T3', angaben: { handlung: 'act.explain' } }));
      expect(r.statusCode).toBe(422);
      expect(r.json()).toMatchObject({ fehler: 'EingabeFehler', kategorie: 'modus' });
      vi.spyOn(app.fmtStore.suchkern.suche32.kern, 'beantworten').mockImplementation(() => {
        throw new suchkern.SuchkernEingabeFehler('Modus x wird nicht angeboten', 'modus');
      });
      const k = await postRoh('/api/search', JSON.stringify({ id: 'T3', angaben: { handlung: 'act.explain' } }));
      expect(k.statusCode).toBe(422);
      expect(k.json()).toEqual({ fehler: 'EingabeFehler', meldung: 'Modus x wird nicht angeboten', kategorie: 'modus' });
    });

    it('(c) ein unerwarteter Fehler der Differenzierung: 500 neutral mit Logeintrag', async () => {
      vi.spyOn(app.fmtStore.suchkern.differenzierung, 'pruefe').mockImplementation(() => {
        throw new TypeError(GEHEIM);
      });
      const r = await postRoh('/api/checks/differentiation', JSON.stringify({ anfrage: { anzahl: 1 }, variante: {}, anpassungen: [] }));
      expect(r.statusCode).toBe(500);
      expect(r.body).not.toContain('geheim');
      expect(r.json().fehler).toBe('Interner Fehler.');
      expect(logZeilen.some((z) => z.includes('"level":50'))).toBe(true);
    });
  });

  describe('MCP (d)', () => {
    let client: Client;
    const log = { error: vi.fn() };
    const rufe = async (name: string, args: Record<string, unknown>) => {
      const r = (await client.callTool({ name, arguments: args })) as Ergebnis;
      return { isError: r.isError === true, text: r.content[0].text, json: () => JSON.parse(r.content[0].text) };
    };
    beforeAll(async () => {
      const server = createFmtMcpServer(app.fmtStore, undefined, { log });
      const [a, b] = InMemoryTransport.createLinkedPair();
      client = new Client({ name: 'robust', version: '1.0.0' });
      await Promise.all([server.connect(a), client.connect(b)]);
    });
    afterAll(async () => {
      await client.close();
    });
    afterEach(() => log.error.mockClear());

    it('fmt3_search mit 20000-fach geschachteltem Wert: isError mit Eingabefehler', async () => {
      const r = await rufe('search_methods', { modus: 'lernhandlung', id: 'M1', angaben: { handlung: 'act.explain', anzahl: JSON.parse(tiefJson(20000)) } });
      expect(r.isError).toBe(true);
      expect(r.json().fehler).toBe('EingabeFehler');
      expect(r.json().meldung).toMatch(/geschachtelt|Eingabe/);
    });

    it('fmt3_check_differentiation mit 20000-fach geschachteltem Wert und mit 20000 gleichen Kennungen: isError in unter 2 s', async () => {
      const tief = await rufe('differentiate_plan', { art: 'pruefen', anfrage: { anzahl: 24, teilgruppen: JSON.parse(tiefJson(20000)) }, variante: {}, anpassungen: [] });
      expect(tief.isError).toBe(true);
      expect(tief.json().fehler).toBe('EingabeFehler');
      const t0 = Date.now();
      const viele = await rufe('differentiate_plan', { art: 'pruefen', 
        anfrage: {
          anzahl: 24,
          teilgruppen: Array.from({ length: 20000 }, () => ({ id: 'a', anzahl: 1, bedarf: ['cap.hear_spoken'] })),
          ueberlappungen: [{ teilgruppen: Array.from({ length: 20000 }, () => 'a'), anzahl: 1 }]
        },
        variante: { handlungen: ['act.explain'] },
        anpassungen: []
      });
      expect(Date.now() - t0).toBeLessThan(2000);
      expect(viele.isError).toBe(true);
      expect(viele.json().fehler).toBe('EingabeFehler');
    });

    for (const [name, fehler] of [
      ['SuchkernKurationFehler', () => new suchkern.SuchkernKurationFehler(GEHEIM)],
      ['SuchkernPrueferFehler', () => new suchkern.SuchkernPrueferFehler(PRUEFER_GEHEIM)]
    ] as const) {
      it(`fmt3_search bei ${name}: isError mit verständlicher, neutraler Meldung und Logeintrag`, async () => {
        vi.spyOn(app.fmtStore.suchkern.suche32.kern, 'beantworten').mockImplementation(() => {
          throw fehler();
        });
        const r = await rufe('search_methods', { modus: 'lernhandlung', id: 'M2', angaben: { handlung: 'act.explain' } });
        expect(r.isError).toBe(true);
        expect(r.text).not.toMatch(/geheim|stack|Kurationsaussage|Prüfer weist/);
        expect(r.json().fehler).toMatch(/Kurationsdaten|Prüfung/);
        expect(log.error).toHaveBeenCalledTimes(1);
        expect(log.error.mock.calls[0][0]).toMatchObject({ err: expect.objectContaining({ name }) });
      });
    }

    it('fmt3_check_differentiation bei einem unerwarteten Fehler: isError neutral mit Logeintrag', async () => {
      vi.spyOn(app.fmtStore.suchkern.differenzierung, 'pruefe').mockImplementation(() => {
        throw new TypeError(GEHEIM);
      });
      const r = await rufe('differentiate_plan', { art: 'pruefen', anfrage: { anzahl: 1 }, variante: {}, anpassungen: [] });
      expect(r.isError).toBe(true);
      expect(r.text).not.toContain('geheim');
      expect(log.error).toHaveBeenCalledTimes(1);
    });
  });
});
