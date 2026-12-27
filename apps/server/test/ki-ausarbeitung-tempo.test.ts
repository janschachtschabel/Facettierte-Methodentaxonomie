import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import type { FastifyInstance } from 'fastify';
import { buildApp } from '../src/app.js';

// KI-Schritt „Ausgestalten“ schneller (2026-12-08): der Gesamttext schreibt den Verlaufsplan nicht mehr neu, er
// entsteht aus den parallelen Phasen-Teilprompts; die Phasen-Teilprompts sind kleiner und decken jede Phase ab.
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..', '..');
const DIST_DATA = path.join(ROOT, 'dist-data');
const VERZOEGERUNG_MS = 200;

type Verhalten = 'gut' | 'rahmen-abgeschnitten' | 'phasen-kaputt';

describe('KI-Ausgestaltung: paralleler, kürzerer Ablauf', () => {
  let mock: http.Server;
  let app: FastifyInstance;
  let verhalten: Verhalten = 'gut';
  const anfragen: Array<{ system: string; user: string }> = [];

  beforeAll(async () => {
    mock = http.createServer((req, res) => {
      let body = '';
      req.on('data', (c) => (body += c));
      req.on('end', () => {
        const parsed = JSON.parse(body || '{}');
        const system = String(parsed.messages?.[0]?.content || '');
        const user = String(parsed.messages?.[1]?.content || '');
        anfragen.push({ system, user });
        let content = '';
        let finish = 'stop';
        if (system.includes('thematischeTabelle')) {
          const teil = user.split('DIESE PHASEN KONKRETISIEREN')[1]?.split('\n')[1] || '[]';
          const keys = (JSON.parse(teil) as Array<{ key: string }>).map((p) => p.key);
          content =
            verhalten === 'phasen-kaputt'
              ? '{"thematischeTabelle": [ {"key": "abgeschn'
              : JSON.stringify({
                  thematischeTabelle: keys.map((key) => ({
                    key,
                    methodProcedure: `KI-Vorgehen ${key}`,
                    teacherAction: `KI-Lehrkraft ${key}`,
                    learnerAction: `KI-Lernende ${key}`,
                    groupAdaptations: { basis: `KI-Hilfe ${key}` },
                    materialsAndOer: `KI-Material ${key}`
                  }))
                });
        } else if (user.includes('RAHMENTEXT')) {
          content = [
            '## 1. Rahmendaten',
            'KI-Rahmendaten zum Thema.',
            '',
            '## 3. Ziele oder Lernergebnisse',
            'KI-Ziele zum Thema.',
            '',
            '## 5. Verlaufsplan der Unterrichtsstunde',
            'DARF-NICHT-ERSCHEINEN',
            '',
            '## 7. Reflexion und Evaluation',
            'KI-Reflexion, abgeschni'
          ].join('\n');
          if (verhalten === 'rahmen-abgeschnitten') finish = 'length';
        } else {
          content = 'ALTER-GESAMTTEXT';
        }
        setTimeout(() => {
          res.writeHead(200, { 'Content-Type': 'application/json' });
          res.end(JSON.stringify({ choices: [{ finish_reason: finish, message: { content } }] }));
        }, VERZOEGERUNG_MS);
      });
    });
    await new Promise<void>((r) => mock.listen(0, '127.0.0.1', r));
    const port = (mock.address() as { port: number }).port;
    app = await buildApp({
      distDataDir: DIST_DATA,
      textmodell: null,
      config: {
        port: 0,
        host: '127.0.0.1',
        corsOrigin: '*',
        llmBaseUrl: `http://127.0.0.1:${port}/v1`,
        llmModel: 'mock-mini',
        llmApiKey: 'sk-test',
        llmAllowByok: true,
        llmRateLimitPerMin: 1000,
        llmTimeoutMs: 5000,
        llmCacheMax: 100,
        llmCacheTtlMs: 60000
      }
    } as never);
    await app.ready();
  });

  afterAll(async () => {
    await app.close();
    await new Promise<void>((r) => mock.close(() => r()));
  });

  const reihe = (n: number, name: string) => ({
    '@context': 'https://w3id.org/fmt/context.jsonld',
    typ: 'Arrangement',
    name,
    kontext: { bildungsstufe: 'sek1' },
    ablauf: { typ: 'Sequenz', teile: Array.from({ length: n }, () => ({ typ: 'Einsatz', baustein: 'abrufquiz' })) }
  });
  const ausgestalten = (payload: Record<string, unknown>) =>
    app.inject({ method: 'POST', url: '/api/assistant/elaborate', payload });

  it('schreibt den Verlaufsplan aus den Phasen-Teilprompts, den Rest aus dem kurzen Rahmentext', async () => {
    verhalten = 'gut';
    anfragen.length = 0;
    const res = await ausgestalten({
      arrangement: reihe(5, 'Fünf Phasen'),
      thema: 'Brüche gut',
      fach: 'Mathematik',
      differenzierung: [{ id: 'basis', gruppe: 'Basisgruppe' }]
    });
    expect(res.statusCode).toBe(200);
    const j = res.json();
    expect(j.quelle).toBe('llm');
    // Rahmentext: KI-Felder übernommen, ein KI-Abschnitt zum Verlaufsplan wird verworfen.
    expect(j.ausarbeitung).toContain('KI-Rahmendaten zum Thema.');
    expect(j.ausarbeitung).toContain('KI-Ziele zum Thema.');
    expect(j.ausarbeitung).not.toContain('DARF-NICHT-ERSCHEINEN');
    // Verlauf: jede Phase mit dem Text ihres Teilprompts, Teilgruppen mit Namen.
    for (const z of j.thematischeTabelle) {
      expect(z.methodProcedure).toBe(`KI-Vorgehen ${z.key}`);
      expect(j.ausarbeitung).toContain(`KI-Vorgehen ${z.key}`);
      expect(j.ausarbeitung).toContain(`KI-Lehrkraft ${z.key}`);
    }
    expect(j.ausarbeitung).toContain(`**Basisgruppe:** KI-Hilfe ${j.thematischeTabelle[0].key}`);
    // Kein Aufruf schreibt mehr den ganzen Entwurf neu.
    expect(anfragen.some((a) => a.user.includes('AUSGESTALTUNG DES UNTERRICHTSENTWURFS'))).toBe(false);
    expect(j.ausarbeitung).not.toContain('ALTER-GESAMTTEXT');
    // Fünf Phasen: drei Teilprompts zu je höchstens zwei Phasen plus der Rahmentext.
    expect(j.meta.teilprompts).toBe(4);
    expect(anfragen.length).toBe(4);
    expect(j.meta.fehlgeschlagen).toBe(0);
  });

  it('laufen alle Teilprompts gleichzeitig', async () => {
    verhalten = 'gut';
    const t0 = Date.now();
    const res = await ausgestalten({ arrangement: reihe(6, 'Parallel'), thema: 'Parallel ' + t0, fach: 'Mathematik' });
    const dauer = Date.now() - t0;
    expect(res.json().meta.teilprompts).toBe(4);
    // Nacheinander wären es mindestens 4 × 200 ms.
    expect(dauer).toBeLessThan(VERZOEGERUNG_MS * 2.5);
    expect(res.json().meta.teile.length).toBe(4);
  });

  it('deckt auch lange Reihen ganz ab, mit höchstens acht Phasen-Teilprompts', async () => {
    verhalten = 'gut';
    anfragen.length = 0;
    const res = await ausgestalten({ arrangement: reihe(60, 'Lang'), thema: 'Lang ' + Date.now(), fach: 'Mathematik' });
    const j = res.json();
    expect(j.thematischeTabelle.length).toBe(60);
    expect(j.thematischeTabelle.every((z: { key: string; methodProcedure: string }) => z.methodProcedure === `KI-Vorgehen ${z.key}`)).toBe(true);
    expect(j.meta.teilprompts).toBe(9);
    expect(anfragen.length).toBe(9);
  });

  it('erkennt einen abgeschnittenen Rahmentext und nimmt für das letzte Feld die geprüfte Fassung', async () => {
    verhalten = 'rahmen-abgeschnitten';
    const res = await ausgestalten({ arrangement: reihe(3, 'Abgeschnitten'), thema: 'Abgeschnitten ' + Date.now(), fach: 'Mathematik' });
    const j = res.json();
    expect(j.ausarbeitung).toContain('KI-Rahmendaten zum Thema.');
    expect(j.ausarbeitung).not.toContain('abgeschni\n');
    expect(j.ausarbeitung).not.toMatch(/KI-Reflexion, abgeschni$/m);
    expect(j.meta.abgeschnitten).toBe(1);
  });

  it('zählt Phasen-Teilprompts ohne gültiges JSON als fehlgeschlagen und behält die geprüften Zeilen', async () => {
    verhalten = 'phasen-kaputt';
    const res = await ausgestalten({ arrangement: reihe(4, 'Kaputt'), thema: 'Kaputt ' + Date.now(), fach: 'Mathematik' });
    const j = res.json();
    expect(res.statusCode).toBe(200);
    expect(j.meta.fehlgeschlagen).toBe(2);
    expect(j.thematischeTabelle[0].methodProcedure).not.toContain('KI-Vorgehen');
    expect(j.ausarbeitung).toContain('KI-Rahmendaten zum Thema.');
  });

  it('Briefing: Phasentexte stehen fertig im Entwurf, ohne Vermerke zur Entstehung und ohne interne Namen', async () => {
    const payload = { arrangement: reihe(3, 'Lesbar'), thema: 'Lesbar', fach: 'Mathematik' };
    const b = (await app.inject({ method: 'POST', url: '/api/assistant/briefing', payload: { task: 'elaborate', payload } })).json();
    const marke = 'Kennzeichne, was übernommen und was erzeugt ist.';
    for (const t of b.tableBatches) {
      const p = t.prompt.systemPrompt;
      expect(p).toContain('LESBAR FÜR DIE LEHRKRAFT:');
      expect(p).toContain('Schreib nicht, dass Material, Links oder Teilgruppen fehlen');
      // Die Kennzeichnung führt in den Phasentexten zu „Übernommen: … Erzeugt: …“; die übrigen Leitplanken bleiben.
      expect(p).not.toContain(marke);
      expect(p).toContain('Beschreibe Gruppen, keine einzelnen Lernenden.');
    }
    // Rahmentext und Gesamtentwurf behalten die Kennzeichnung.
    expect(b.rahmenPrompt.systemPrompt).toContain(marke);
    expect(b.llmBriefing.systemPrompt).toContain(marke);
  });

  it('Briefing: Thema und zugeordnetes Material sind in jeder Phase Pflicht, auch im Gesamtentwurf', async () => {
    const payload = { arrangement: reihe(3, 'Pflicht'), thema: 'Pflicht', fach: 'Mathematik', lernziele: '- Brüche erweitern' };
    const b = (await app.inject({ method: 'POST', url: '/api/assistant/briefing', payload: { task: 'elaborate', payload } })).json();
    for (const p of [...b.tableBatches.map((t: { prompt: { systemPrompt: string } }) => t.prompt.systemPrompt), b.llmBriefing.systemPrompt]) {
      expect(p).toContain('THEMA UND MATERIAL SIND PFLICHT:');
      expect(p).toContain('ein Satz, der auch zu einem anderen Thema passen würde, genügt nicht');
      expect(p).toContain('kommt mit seinem Titel in einem Schritt dieser Phase vor');
      expect(p).toContain('Nur wenn es ein anderes Thema behandelt oder für diese Altersstufe nicht taugt, steht es allein in der Materialangabe');
    }
    expect(b.rahmenPrompt.systemPrompt).not.toContain('SIND PFLICHT');
  });

  it('trägt zugeordnetes Material mit Link nach, wenn die KI es in der Materialspalte weglässt', async () => {
    verhalten = 'gut';
    const oer = (stepKey: string, titel: string) => ({ stepKey, titel, wwwurl: `https://example.org/${stepKey}` });
    const arrangement = reihe(2, 'Nachtrag');
    const keys = (await app.inject({ method: 'POST', url: '/api/assistant/briefing', payload: { task: 'elaborate', payload: { arrangement, thema: 'Nachtrag' } } })).json().fallbackTable.map((z: { key: string }) => z.key);
    const j = (await ausgestalten({ arrangement, thema: 'Nachtrag ' + Date.now(), fach: 'Mathematik', oerRessourcen: [oer(keys[0], 'Brüche im Alltag')] })).json();
    expect(j.thematischeTabelle[0].materialsAndOer).toBe(`KI-Material ${keys[0]} · Brüche im Alltag (https://example.org/${keys[0]})`);
    expect(j.thematischeTabelle[1].materialsAndOer).toBe(`KI-Material ${keys[1]}`);
    // Direct browser connection: the same row rule applies when the server puts the draft together.
    const payload = { arrangement, thema: 'Nachtrag', oerRessourcen: [oer(keys[0], 'Brüche im Alltag')], zeilen: [{ key: keys[0], materialsAndOer: 'Nur Karten' }] };
    const zs = (await app.inject({ method: 'POST', url: '/api/assistant/briefing', payload: { task: 'elaborate-zusammensetzen', payload } })).json();
    expect(zs.thematischeTabelle[0].materialsAndOer).toBe(`Nur Karten · Brüche im Alltag (https://example.org/${keys[0]})`);
  });

  it('Briefing: Rahmenprompt und Zusammensetzen für die direkte Anbindung im Browser', async () => {
    const payload = { arrangement: reihe(3, 'Direkt'), thema: 'Direkt', fach: 'Mathematik' };
    const b = (await app.inject({ method: 'POST', url: '/api/assistant/briefing', payload: { task: 'elaborate', payload } })).json();
    expect(b.rahmenPrompt.userPrompt).toContain('RAHMENTEXT');
    expect(b.tableBatches.length).toBe(2);
    // Das Briefing für das eigene LLM (MCP, Kopieren) bleibt der vollständige Entwurf.
    expect(b.llmBriefing.userPrompt).toContain('AUSGESTALTUNG DES UNTERRICHTSENTWURFS');
    const zeilen = b.fallbackTable.map((z: { key: string }) => ({ ...z, teacherAction: `Direkt-Lehrkraft ${z.key}` }));
    const zs = await app.inject({
      method: 'POST',
      url: '/api/assistant/briefing',
      payload: { task: 'elaborate-zusammensetzen', payload: { ...payload, zeilen, rahmenText: '## 1. Rahmendaten\nDirekt-Rahmen.' } }
    });
    expect(zs.statusCode).toBe(200);
    expect(zs.json().ausarbeitung).toContain('Direkt-Rahmen.');
    expect(zs.json().ausarbeitung).toContain(`Direkt-Lehrkraft ${zeilen[0].key}`);
  });
});

describe('rahmenAbschnitte', () => {
  it('ordnet nach Titel vor Nummer zu, behält Unterüberschriften und lässt den Verlaufsplan weg', async () => {
    const { rahmenAbschnitte } = await import('../src/llm/briefings.js');
    const entwurf = {
      kernfelder: [
        { id: 'rahmendaten', titel: 'Rahmendaten', inhalt: '' },
        { id: 'verlauf', titel: 'Verlaufsplan der Unterrichtsstunde', inhalt: '' },
        { id: 'reflexion', titel: 'Reflexion und Evaluation', inhalt: '' }
      ]
    } as never;
    const m = rahmenAbschnitte('# Entwurf\n## 1. Rahmendaten\nA\n### 1. Unterpunkt\nB\n## 2. Reflexion und Evaluation\nC', entwurf);
    expect(m.get('rahmendaten')).toBe('A\n### 1. Unterpunkt\nB');
    expect(m.get('reflexion')).toBe('C');
    expect(m.has('verlauf')).toBe(false);
  });
});
