/**
 * Kontrollmessung Material-Streaming (2026-12-10): startet den Server und ruft das Material über HTTP ab,
 * einmal ohne Streaming (/api/assistant/material) und einmal mit (/api/assistant/material/stream).
 * Gemessen wird die Zeit bis zum ersten sichtbaren Text und die Gesamtzeit, wie sie der Browser erlebt.
 *
 *   LLM_API_KEY=… [RUNDEN=3] npx tsx scripts/messung-material-stream.mts
 *
 * Braucht dist-data (npm run build:data). Jede Anfrage hat ein eigenes Thema, damit kein Cache greift.
 * Schreibt evaluation/ki/<datum>-material-stream.json und eine Zusammenfassung auf die Konsole.
 */
import fs from 'node:fs';
import path from 'node:path';
import { buildApp } from '../apps/server/src/app.js';
import { loadConfig } from '../apps/server/src/config.js';
import { resolveLlmTarget } from '../apps/server/src/llm/client.js';

const runden = Number(process.env.RUNDEN || 3);
const config = loadConfig(process.env);
if (!resolveLlmTarget(config, {})) {
  console.error('Bitte LLM_API_KEY setzen.');
  process.exit(1);
}
const app = await buildApp({
  distDataDir: path.resolve('dist-data'),
  config: { ...config, llmRateLimitPerMin: 1000 },
  textmodell: null
} as never);
const adresse = await app.listen({ port: 0, host: '127.0.0.1' });

const faelle = [
  { baustein: 'abrufquiz', fach: 'Biologie', thema: 'Fotosynthese', materialTyp: 'quiz', bildungsstufe: 'Sekundarstufe I' },
  { baustein: 'gruppenpuzzle', fach: 'Geschichte', thema: 'Weimarer Republik', materialTyp: 'arbeitsblatt', bildungsstufe: 'Sekundarstufe II' }
];

async function ohneStream(payload: object) {
  const t0 = Date.now();
  const res = await fetch(`${adresse}/api/assistant/material`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload)
  });
  const j = (await res.json()) as { material?: string; fehler?: string };
  const ms = Date.now() - t0;
  return { ersterTextMs: ms, gesamtMs: ms, zeichen: j.material?.length ?? 0, fehler: j.fehler };
}

async function mitStream(payload: object) {
  const t0 = Date.now();
  const res = await fetch(`${adresse}/api/assistant/material/stream`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload)
  });
  let ersterTextMs = -1;
  let zeichen = 0;
  let fehler: string | undefined;
  let rest = '';
  const dec = new TextDecoder();
  for await (const teil of res.body as unknown as AsyncIterable<Uint8Array>) {
    rest += dec.decode(teil, { stream: true });
    const zeilen = rest.split('\n');
    rest = zeilen.pop() ?? '';
    for (const z of zeilen.filter(Boolean)) {
      const o = JSON.parse(z) as { typ: string; text?: string; material?: string; fehler?: string };
      if (o.typ === 'text' && ersterTextMs < 0) ersterTextMs = Date.now() - t0;
      if (o.typ === 'ende') zeichen = o.material?.length ?? 0;
      if (o.typ === 'fehler') fehler = o.fehler;
    }
  }
  return { ersterTextMs, gesamtMs: Date.now() - t0, zeichen, fehler };
}

const roh: Array<Record<string, unknown>> = [];
for (let r = 0; r < runden; r++) {
  for (const f of faelle) {
    for (const weg of ['ohne', 'mit'] as const) {
      const payload = { ...f, thema: `${f.thema} (Runde ${r + 1}, ${weg}, ${Date.now()})` };
      const m = weg === 'ohne' ? await ohneStream(payload) : await mitStream(payload);
      roh.push({ runde: r + 1, fall: f.thema, weg, ...m });
      console.log(`${f.thema.padEnd(18)} ${weg.padEnd(4)} erster Text ${(m.ersterTextMs / 1000).toFixed(1)} s, gesamt ${(m.gesamtMs / 1000).toFixed(1)} s, ${m.zeichen} Zeichen${m.fehler ? `, Fehler: ${m.fehler}` : ''}`);
    }
  }
}
await app.close();

const mittel = (weg: string, feld: 'ersterTextMs' | 'gesamtMs') => {
  const w = roh.filter((x) => x.weg === weg && !x.fehler).map((x) => Number(x[feld]));
  return w.length ? Math.round(w.reduce((a, b) => a + b, 0) / w.length) : null;
};
const zusammenfassung = {
  ohne: { ersterTextMs: mittel('ohne', 'ersterTextMs'), gesamtMs: mittel('ohne', 'gesamtMs') },
  mit: { ersterTextMs: mittel('mit', 'ersterTextMs'), gesamtMs: mittel('mit', 'gesamtMs') }
};
console.log('\nMittel:', JSON.stringify(zusammenfassung));
const datum = new Date().toISOString().slice(0, 10);
fs.mkdirSync('evaluation/ki', { recursive: true });
const datei = path.join('evaluation/ki', `${datum}-material-stream.json`);
fs.writeFileSync(datei, JSON.stringify({ modell: config.llmModel, reasoning: config.llmReasoningEffort, runden, zusammenfassung, roh }, null, 2));
console.log(`geschrieben: ${datei}`);
