/**
 * Misst, ob sich zwei Ideen für die Wartezeit der KI-Schritte lohnen:
 *  1. reasoning_effort "none" statt "low" (Ausgestalten und Material),
 *  2. Streaming: Zeit bis zum ersten sichtbaren Text gegenüber der Gesamtzeit (Material, ein langer Aufruf).
 *
 *   LLM_API_KEY=… [LLM_MODEL=gpt-6-luna] [STUFEN=low,none] [RUNDEN=2] npx tsx scripts/messung-ki-reasoning.mts
 *
 * Braucht dist-data (npm run build:data). Jede Runde nutzt ein eigenes Thema, damit kein Cache greift. Kostet einige Cent.
 * Schreibt die Rohwerte nach evaluation/ki/<datum>-reasoning.json und eine Zusammenfassung auf die Konsole.
 */
import fs from 'node:fs';
import path from 'node:path';
import { buildApp } from '../apps/server/src/app.js';
import { loadConfig } from '../apps/server/src/config.js';
import { resolveLlmTarget } from '../apps/server/src/llm/client.js';
import { elaborateScenarioCore, generateMaterialCore, type ElaboratePayload } from '../apps/server/src/routes/assistant.js';

const stufen = (process.env.STUFEN || 'low,none').split(',').map((s) => s.trim()).filter(Boolean);
const runden = Number(process.env.RUNDEN || 2);
const basis = loadConfig(process.env);
if (!resolveLlmTarget(basis, {})) {
  console.error('Bitte LLM_API_KEY setzen.');
  process.exit(1);
}

// Letzten Aufruf an /chat/completions mitschneiden, um ihn für die Streaming-Messung gleich noch einmal zu senden.
const echtesFetch = globalThis.fetch;
let letzterAufruf: { url: string; init: RequestInit } | null = null;
globalThis.fetch = (async (url: string | URL | Request, init?: RequestInit) => {
  if (String(url).endsWith('/chat/completions') && init) letzterAufruf = { url: String(url), init };
  return echtesFetch(url, init);
}) as typeof fetch;

async function streamZeiten(): Promise<{ ersterTextMs: number; gesamtMs: number; zeichen: number } | { fehler: string }> {
  if (!letzterAufruf) return { fehler: 'kein Aufruf mitgeschnitten' };
  const body = JSON.parse(String(letzterAufruf.init.body));
  body.stream = true;
  const t0 = Date.now();
  const res = await echtesFetch(letzterAufruf.url, { ...letzterAufruf.init, body: JSON.stringify(body) });
  if (!res.ok || !res.body) return { fehler: `HTTP ${res.status}` };
  let ersterTextMs = -1;
  let zeichen = 0;
  const dec = new TextDecoder();
  let rest = '';
  for await (const teil of res.body as unknown as AsyncIterable<Uint8Array>) {
    rest += dec.decode(teil, { stream: true });
    const zeilen = rest.split('\n');
    rest = zeilen.pop() ?? '';
    for (const z of zeilen) {
      if (!z.startsWith('data: ') || z === 'data: [DONE]') continue;
      try {
        const d = JSON.parse(z.slice(6)) as { choices?: Array<{ delta?: { content?: string } }> };
        const c = d.choices?.[0]?.delta?.content ?? '';
        if (c && ersterTextMs < 0) ersterTextMs = Date.now() - t0;
        zeichen += c.length;
      } catch {
        // unvollständige Zeile: ignorieren
      }
    }
  }
  return { ersterTextMs, gesamtMs: Date.now() - t0, zeichen };
}

const szenarien = [
  { text: 'Chemie Klasse 8: Schülerexperiment zu Säuren und Laugen, 45 Minuten, 25 Lernende', fach: 'Chemie', thema: 'Säuren und Laugen', material: 'versuchsanleitung' },
  { text: 'Mathe Klasse 7: Bruchrechnung üben, 90 Minuten', fach: 'Mathematik', thema: 'Bruchrechnung', material: 'arbeitsblatt' },
  { text: 'Geschichte Klasse 10: Weimarer Republik, Doppelstunde 90 Minuten mit Gruppenarbeit', fach: 'Geschichte', thema: 'Weimarer Republik', material: 'diskussionskarten' }
];
const gruppen = [
  { id: 'basis', gruppe: 'Basis', profil: 'braucht Hilfen', anzahl: 6, matrixMassnahmen: ['Satzstarter (+3)', 'Lösungsbeispiel (+2)'] },
  { id: 'regel', gruppe: 'Regel', anzahl: 14 },
  { id: 'experte', gruppe: 'Experten', anzahl: 5, matrixMassnahmen: ['Transferaufgabe (+3)'] }
];

const app = await buildApp({ distDataDir: path.resolve('dist-data'), config: basis, textmodell: null } as never);
const store = (app as unknown as { fmtStore: never }).fmtStore;
const roh: Array<Record<string, unknown>> = [];

for (let r = 0; r < runden; r++) {
  for (const s of szenarien) {
    const plan = (await app.inject({ method: 'POST', url: '/api/plan', payload: { text: s.text, umfang: 'voll' } })).json();
    const arrangement = plan.maschinenlesbar.arrangement;
    const baustein = plan.methodenDetails?.[1]?.kennung ?? plan.methodenDetails?.[0]?.kennung;
    for (const stufe of stufen) {
      const config = { ...basis, llmReasoningEffort: stufe };
      const thema = `${s.thema} (${stufe}, ${Date.now()})`;
      const body: ElaboratePayload = { arrangement, fach: s.fach, thema, differenzierung: gruppen };
      const a = await elaborateScenarioCore(store, config, {}, body).catch((e: Error) => ({ fehler: e.message }) as never);
      const t0 = Date.now();
      const m = await generateMaterialCore(store, config, {}, { baustein, fach: s.fach, thema, materialTyp: s.material, mode: 'ki' })
        .then((x) => ({ zeichen: x.material.length, quelle: x.quelle }))
        .catch((e: Error) => ({ fehler: e.message }));
      const materialMs = Date.now() - t0;
      const strom = 'fehler' in m ? { fehler: 'Material fehlgeschlagen' } : await streamZeiten();
      const zeile = {
        runde: r + 1, szenario: s.thema, stufe,
        ausgestalten: 'fehler' in (a as object) ? a : { ms: a.meta?.dauerMs, fehlgeschlagen: a.meta?.fehlgeschlagen, abgeschnitten: a.meta?.abgeschnitten, zeichen: JSON.stringify(a.ausarbeitung ?? '').length },
        material: { ms: materialMs, ...m },
        stream: strom
      };
      roh.push(zeile);
      console.log(JSON.stringify(zeile));
    }
  }
}

const mittel = (xs: number[]) => (xs.length ? Math.round(xs.reduce((s, x) => s + x, 0) / xs.length) : NaN);
console.log('\nZusammenfassung (Mittelwerte, ms):');
for (const stufe of stufen) {
  const z = roh.filter((x) => x.stufe === stufe) as Array<{ ausgestalten: { ms?: number }; material: { ms: number }; stream: { ersterTextMs?: number; gesamtMs?: number } }>;
  console.log(
    `  ${stufe.padEnd(6)} Ausgestalten ${mittel(z.map((x) => x.ausgestalten.ms ?? NaN).filter(Number.isFinite))}` +
      ` · Material ${mittel(z.map((x) => x.material.ms))}` +
      ` · Stream erster Text ${mittel(z.map((x) => x.stream.ersterTextMs ?? NaN).filter((x) => x >= 0))} von ${mittel(z.map((x) => x.stream.gesamtMs ?? NaN).filter(Number.isFinite))}`
  );
}
const ziel = path.resolve('evaluation', 'ki', `${new Date().toISOString().slice(0, 10)}-reasoning.json`);
fs.mkdirSync(path.dirname(ziel), { recursive: true });
fs.writeFileSync(ziel, JSON.stringify({ modell: basis.llmModel, stufen, runden, roh }, null, 1));
console.log(`\nRohwerte: ${path.relative(process.cwd(), ziel)}`);
await app.close();
