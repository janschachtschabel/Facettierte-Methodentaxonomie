// Messung E5 (Jan, 2026-12-05): ohne E5, fp32 und q8 an den 300 Fällen (Prüfsatz qualitaet300) und je Kategorie des
// Eingabevertrags am Goldsatz 3.2 (199 Texte mit Sollwerten), Text im Ganzen und satzweise. Kein LLM: nur Zählen.
// Aufruf nach build:data und download:e5:  npx tsx apps/server/scripts/e5-messung.ts
// Ergebnis: docs/qualitaet/e5-messung.md und e5-messung.json (FMT_E5_MODEL_DIR wie beim Server).
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildApp } from '../src/app.js';
import { loadConfig } from '../src/config.js';
import { loadCatalogStore } from '../src/catalog-store.js';
import { e5Einstellung, ladeE5 } from '../src/embeddings/e5-laden.js';
import type { E5Index } from '../src/embeddings/e5-index.js';
import type { E5Variante } from '../src/embeddings/e5.js';
import { ladeFaelle300, pruefe300, type Ergebnis300 } from '../test/qualitaet300/pruefe.js';
import { leseAngaben, type Goldsatz } from '../../../packages/fmt-core/test/qualitaet/getrennt/lesetest.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..', '..');
const DIST = process.env.FMT_DATA_DIR || path.join(ROOT, 'dist-data');
process.env.FMT_M2V_MODEL_DIR = 'none';
const store = loadCatalogStore(DIST);
const { dir } = e5Einstellung(DIST);
const log = (z: string) => console.log(z);

/* ---------- Teil A: 300 Fälle über POST /api/v1/plan ---------- */

async function lauf300(e5: E5Index | null): Promise<{ e: Ergebnis300; msProText: number[] }> {
  const app = await buildApp({ distDataDir: DIST, config: { ...loadConfig({}), apiRateLimitPerMin: 1_000_000, llmApiKey: '', llmBaseUrl: '' }, e5 });
  const faelle = ladeFaelle300();
  const plaene = [];
  const ms: number[] = [];
  for (const f of faelle) {
    if (e5) {
      const t0 = performance.now();
      await e5.analyse(f.text);
      ms.push(performance.now() - t0);
    }
    plaene.push((await app.inject({ method: 'POST', url: '/api/v1/plan', payload: { text: f.text, umfang: 'kompakt' } })).json());
  }
  await app.close();
  const bundle = JSON.parse(fs.readFileSync(path.join(DIST, 'catalog.bundle.json'), 'utf8')) as { bausteine: Array<{ kennung: string; ungeeignetBeiStufe?: string[] }> };
  return { e: pruefe300(faelle, plaene, new Map(bundle.bausteine.map((b) => [b.kennung, b.ungeeignetBeiStufe || []]))), msProText: ms };
}

/* ---------- Teil B: Goldsatz je Kategorie ---------- */

interface Beob {
  kategorie: string;
  gold: unknown[]; // Sollwerte (leer: Kategorie steht nicht im Text)
  erlaubt: unknown[];
  regelTrifft: boolean; // die Wortregeln lesen den Sollwert schon
  wert: string;
  score: number;
  abstand: number;
}

const segmente = (t: string) =>
  t
    .split(/(?<=[.;!?])\s+|,\s+/)
    .map((s) => s.trim())
    .filter((s) => s.length > 2);

async function goldBeobachtungen(e5: E5Index, satzweise: boolean): Promise<Beob[]> {
  const gold = JSON.parse(fs.readFileSync(path.join(ROOT, 'packages/fmt-core/test/qualitaet/lesen/goldsatz_3.2.json'), 'utf8')) as Goldsatz;
  const out: Beob[] = [];
  for (const f of gold.faelle) {
    const teile = satzweise ? [f.text, ...segmente(f.text)] : [f.text];
    const best = new Map<string, Array<[string, number]>>();
    for (const t of teile) {
      const r = await e5.analyse(t);
      for (const [schema, hits] of Object.entries(r.werte)) {
        if (!schema.startsWith('eingabe:')) continue;
        const alt = best.get(schema);
        if (!alt || hits[0][1] > alt[0][1]) best.set(schema, hits);
      }
    }
    const regel = leseAngaben(f.text, store.matcher);
    for (const [schema, hits] of best) {
      const kat = schema.slice('eingabe:'.length);
      const werteVon = (liste: Array<{ kategorie: string; wert: unknown }>) => liste.filter((a) => a.kategorie === kat).flatMap((a) => (Array.isArray(a.wert) ? a.wert : [a.wert]));
      const g = werteVon(f.erwartet.angaben);
      out.push({
        kategorie: kat,
        gold: g,
        erlaubt: werteVon(f.erwartet.erlaubt),
        regelTrifft: regel.some(([k, w]) => k === kat && g.includes(w)),
        wert: hits[0][0],
        score: hits[0][1],
        abstand: hits[0][1] - (hits[1]?.[1] ?? 0)
      });
    }
  }
  return out;
}

interface Schwelle {
  score: number;
  abstand: number;
  treffer: number;
  falsch: number;
  erfunden: number;
  lueckeGefuellt: number;
}

/** Best threshold per category: E5 speaks only above score and margin; precision ≥ 90 % (hits / all spoken). */
function besteSchwelle(beob: Beob[]): { n: number; regel: number; beste: Schwelle | null } {
  const mitGold = beob.filter((b) => b.gold.length);
  let beste: Schwelle | null = null;
  for (let s = 0.75; s <= 0.951; s += 0.005) {
    for (const a of [0, 0.002, 0.005, 0.01, 0.02, 0.03]) {
      const spricht = beob.filter((b) => b.score >= s && b.abstand >= a);
      const treffer = spricht.filter((b) => b.gold.includes(b.wert)).length;
      const falsch = spricht.filter((b) => b.gold.length && !b.gold.includes(b.wert)).length;
      const erfunden = spricht.filter((b) => !b.gold.length && !b.erlaubt.includes(b.wert)).length;
      const lueckeGefuellt = spricht.filter((b) => b.gold.includes(b.wert) && !b.regelTrifft).length;
      if (!spricht.length || treffer / (treffer + falsch + erfunden) < 0.9) continue;
      if (!beste || lueckeGefuellt > beste.lueckeGefuellt || (lueckeGefuellt === beste.lueckeGefuellt && erfunden < beste.erfunden))
        beste = { score: Math.round(s * 1000) / 1000, abstand: a, treffer, falsch, erfunden, lueckeGefuellt };
    }
  }
  return { n: mitGold.length, regel: mitGold.filter((b) => b.regelTrifft).length, beste };
}

/* ---------- Ablauf ---------- */

const varianten: Array<E5Variante | 'ohne'> = ['ohne', 'fp32', 'q8'];
const ergebnis: Record<string, unknown> = {};
const md: string[] = ['# E5-Messung', '', `Stand: ${new Date().toISOString().slice(0, 16)}; Modellordner: ${dir}`, ''];
const zeile300 = (name: string, e: Ergebnis300, ms: number[]) => {
  const sort = [...ms].sort((a, b) => a - b);
  const lat = ms.length ? `${(ms.reduce((a, b) => a + b, 0) / ms.length).toFixed(1)} / ${sort[Math.floor(sort.length * 0.95)].toFixed(1)}` : '–';
  return `| ${name} | ${e.stufe.ok}/${e.stufe.n} | ${e.fach.ok}/${e.fach.n} | ${e.zeit.ok}/${e.zeit.n} | ${e.fehlbesetzt.bleiben}/${e.fehlbesetzt.gesamt} | ${e.experiment.ok}/${e.experiment.n} | ${e.sprechen.ok}/${e.sprechen.n} | ${e.sicherheit.ok}/${e.sicherheit.n} | ${e.ohneSchrift.ok}/${e.ohneSchrift.n} | ${e.stufenverstoesse} | ${lat} |`;
};
md.push('## 300 Fälle (POST /api/v1/plan, kompakt)', '', '| Variante | Stufe | Fach | Zeit | Fehlbesetzt (bleiben) | Experiment | Sprechen | Sicherheit | ohne Schrift | Stufenverstöße | E5 ms Ø / p95 |', '|---|---|---|---|---|---|---|---|---|---|---|');
const goldMd: string[] = [];
for (const v of varianten) {
  const e5 = v === 'ohne' ? null : dir ? await ladeE5(DIST, store.data, { FMT_E5_MODEL_DIR: dir, FMT_E5_DTYPE: v }, log, store.fmt3.data) : null;
  if (v !== 'ohne' && !e5) {
    log(`– ${v}: kein Modell, übersprungen`);
    continue;
  }
  log(`▶ 300 Fälle: ${v}`);
  const { e, msProText } = await lauf300(e5);
  md.push(zeile300(v, e, msProText));
  ergebnis[v] = { test300: e, e5MsProText: msProText };
  if (e5) {
    for (const satzweise of [false, true]) {
      log(`▶ Goldsatz: ${v}${satzweise ? ', satzweise' : ''}`);
      const beob = await goldBeobachtungen(e5, satzweise);
      const kats = [...new Set(beob.map((b) => b.kategorie))].sort();
      const proKat = Object.fromEntries(kats.map((k) => [k, besteSchwelle(beob.filter((b) => b.kategorie === k))]));
      (ergebnis[v] as Record<string, unknown>)[satzweise ? 'goldSatzweise' : 'gold'] = proKat;
      goldMd.push(`### ${v}${satzweise ? ', satzweise' : ', ganzer Text'}`, '', '| Kategorie | Soll | Regeln treffen | Schwelle (Score / Abstand) | E5 trifft | falsch | erfunden | Lücken gefüllt |', '|---|---|---|---|---|---|---|---|');
      for (const [k, r] of Object.entries(proKat)) {
        if (!r.n) continue;
        const b = r.beste;
        goldMd.push(`| ${k} | ${r.n} | ${r.regel} | ${b ? `${b.score} / ${b.abstand}` : 'keine mit ≥ 90 %'} | ${b?.treffer ?? 0} | ${b?.falsch ?? 0} | ${b?.erfunden ?? 0} | ${b?.lueckeGefuellt ?? 0} |`);
      }
      goldMd.push('');
    }
  }
}
md.push('', '## Goldsatz 3.2 je Kategorie des Eingabevertrags', '', 'E5 spricht nur oberhalb der Schwelle; gewählt ist je Kategorie die Schwelle mit mindestens 90 % richtigen Aussagen, die die meisten Lücken der Wortregeln füllt.', '', ...goldMd);
fs.mkdirSync(path.join(ROOT, 'docs/qualitaet'), { recursive: true });
fs.writeFileSync(path.join(ROOT, 'docs/qualitaet/e5-messung.md'), md.join('\n') + '\n');
fs.writeFileSync(path.join(ROOT, 'docs/qualitaet/e5-messung.json'), JSON.stringify(ergebnis, null, 1));
log('✓ docs/qualitaet/e5-messung.md und e5-messung.json geschrieben');
