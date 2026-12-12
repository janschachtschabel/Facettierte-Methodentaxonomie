/**
 * Realer WLO-Testsatz: App-Pläne erzeugen, Kennzahlen zählen und blinde Paare für das LLM-Gutachten schreiben.
 *
 * Aufruf (nach `npm run build:data`):
 *   npx tsx scripts/wlo-testsatz/messung.mts <label> [paare-ausgabe.jsonl]
 * Ergebnis: evaluation/wlo-real/<label>.json (Kennzahlen, Fehler-IDs, App-Pläne je Fall).
 * Paare: je Fall Eingabe und zwei Abläufe A/B (Lehrkraft und App, Reihenfolge per festem Zufall), ohne Herkunft.
 * Ohne E5 (Wortregeln wie im 300er-Test): so ist die Messung überall wiederholbar. Mit FMT_MESSUNG_E5=1 lädt sie
 * E5 aus FMT_E5_MODEL_DIR (Standard models/multilingual-e5-small) und wartet darauf, wie im Betrieb.
 * FMT_MESSUNG_FAELLE wählt die Falldatei unter apps/server/test/wlo-real (pruefsatz.json, frischsatz.json).
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildApp } from '../../apps/server/src/app.js';
import { e5Crosswalks, e5Einstellung } from '../../apps/server/src/embeddings/e5-laden.js';
import { buildE5Index, type E5Index } from '../../apps/server/src/embeddings/e5-index.js';
import { loadE5Encoder } from '../../apps/server/src/embeddings/e5.js';
import { loadCatalogStore } from '../../apps/server/src/catalog-store.js';
import { aufnehmend, wiedergabe } from './e5-aufnahme.mjs';
import { eingabeText, ladeFaelleReal, pruefeReal, type PlanAntwort } from '../../apps/server/test/wlo-real/pruefe.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const label = process.argv[2] || 'messung';
const paareDatei = process.argv[3];

// FMT_MESSUNG_E5=1: Modell laden und jede Kodierung in FMT_MESSUNG_E5_AUFNAHME aufzeichnen (Standard
// evaluation/wlo-real/e5-aufnahme.json.gz); =wiedergabe: E5 ohne Modell aus dieser Aufnahme nachspielen.
const e5Modus = process.env.FMT_MESSUNG_E5 || '';
const aufnahmeDatei = process.env.FMT_MESSUNG_E5_AUFNAHME || path.join(ROOT, 'evaluation', 'wlo-real', 'e5-aufnahme.json.gz');
let e5: E5Index | null = null;
let aufnahme: ReturnType<typeof aufnehmend> | null = null;
if (e5Modus) {
  const distDataDir = path.join(ROOT, 'dist-data');
  const store = loadCatalogStore(distDataDir);
  let encoder;
  if (e5Modus === 'wiedergabe') encoder = wiedergabe(aufnahmeDatei);
  else {
    const { dir, variante } = e5Einstellung(distDataDir, process.env);
    const inner = dir ? await loadE5Encoder(dir, variante) : null;
    if (!inner) throw new Error('E5 nicht geladen: Modell unter FMT_E5_MODEL_DIR fehlt');
    encoder = aufnahme = aufnehmend(inner, aufnahmeDatei);
  }
  e5 = await buildE5Index(encoder, store.data, null, store.suchkern.data, e5Crosswalks(distDataDir, store.data, process.env));
  console.error(`E5 geladen (${e5Modus}): ${e5.modelId}`);
  // FMT_MESSUNG_E5_WEGE: nur diese E5-Wege wirken (zielart, methoden, werte; Standard alle), für Ablationen.
  const wege = new Set((process.env.FMT_MESSUNG_E5_WEGE || 'zielart,methoden,werte').split(','));
  const schemas = process.env.FMT_MESSUNG_E5_SCHEMAS?.trim() ? new Set(process.env.FMT_MESSUNG_E5_SCHEMAS.split(',')) : null;
  const voll = e5;
  e5 = {
    ...voll,
    async analyse(text: string) {
      const a = await voll.analyse(text);
      return {
        ...a,
        zielart: wege.has('zielart') ? a.zielart : [],
        methods: wege.has('methoden') ? a.methods : {},
        werte: !wege.has('werte') ? {} : schemas ? Object.fromEntries(Object.entries(a.werte).filter(([s]) => schemas.has(s))) : a.werte
      };
    }
  };
}
const app = await buildApp({
  distDataDir: path.join(ROOT, 'dist-data'),
  e5,
  config: {
    port: 0, host: '127.0.0.1', corsOrigin: '*', llmBaseUrl: '', llmModel: '', llmApiKey: '', llmAllowByok: false,
    llmRateLimitPerMin: 100000, llmTimeoutMs: 5000, llmCacheMax: 100, llmCacheTtlMs: 60000
  } as never
});

const faelle = ladeFaelleReal(process.env.FMT_MESSUNG_FAELLE || 'faelle.json');
const plaene: Array<PlanAntwort & { thematischeTabelle?: Array<Record<string, unknown>> }> = [];
for (const f of faelle) {
  const r = await app.inject({ method: 'POST', url: '/api/v1/plan', payload: { text: eingabeText(f), umfang: 'kompakt' } });
  plaene.push(r.json());
}
await app.close();
if (aufnahme) console.error(`E5-Aufnahme: ${aufnahme.speichern()} Texte`);
const e = pruefeReal(faelle, plaene);
const pct = (c: { ok: number; n: number }) => `${c.ok}/${c.n} (${c.n ? Math.round((c.ok / c.n) * 1000) / 10 : 0} %)`;
const kennzahlen = {
  faelle: e.faelle,
  stufe: pct(e.stufe),
  fachbereich: pct(e.fachbereich),
  zeit: pct(e.zeit),
  zeitgedeckt: pct(e.zeitgedeckt),
  leer: e.leer,
  phasen: e.phasen,
  methodeImKatalog: e.methodeImKatalog,
  fehlbesetzt: `${e.fehlbesetzt.bleiben}/${e.fehlbesetzt.gesamt}`,
  haeufigste: e.haeufigste.slice(0, 6).map(([k, n]) => `${k} ${n}`).join(', ')
};
console.log(JSON.stringify(kennzahlen, null, 1));
const appPlaene = faelle.map((f, i) => ({
  wlo_id: f.wlo_id,
  eingabe: eingabeText(f),
  erkannt: plaene[i].erkannteKriterien ? {
    stufe: plaene[i].erkannteKriterien?.bildungsstufe, zeit: plaene[i].erkannteKriterien?.zeitMin,
    fachbereich: plaene[i].erkannteKriterien?.fachbereich || plaene[i].fachErkannt?.fachbereich
  } : null,
  phasen: (plaene[i].methodenDetails || []).map((m) => ({ phase: m.phase, min: m.dauerMinGeplant, kennung: m.kennung }))
}));
const aus = path.join(ROOT, 'evaluation', 'wlo-real');
fs.mkdirSync(aus, { recursive: true });
fs.writeFileSync(path.join(aus, `${label}.json`), JSON.stringify({ label, kennzahlen, roh: e, plaene: appPlaene }, null, 1) + '\n');

if (paareDatei) {
  const bundle = JSON.parse(fs.readFileSync(path.join(ROOT, 'dist-data', 'catalog.bundle.json'), 'utf8')) as {
    bausteine: Array<{ kennung: string; kurzbeschreibung?: string; interaktion?: string[] }>;
  };
  const B = new Map(bundle.bausteine.map((b) => [b.kennung, b]));
  const SOZIAL: Record<string, string> = {
    einzel: 'Einzelarbeit', partner: 'Partnerarbeit', 'kleingruppe-kooperativ': 'Gruppenarbeit',
    'plenum-lehrergeleitet': 'Plenum', 'plenum-lernendengeleitet': 'Plenum'
  };
  // fester Zufall (mulberry32) für die A/B-Reihenfolge
  let s = 20261211;
  const zufall = () => {
    s |= 0; s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const zeilen = faelle.map((f, i) => {
    const lehrkraft = f.referenz.phasen.map((p) => ({
      phase: p.name, minuten: p.minuten, sozialform: p.sozialform, methode: p.methode, lernhandlung: p.lernhandlung ?? null
    }));
    const appTab = (plaene[i].thematischeTabelle || []).filter((t) => Number(t.durationMin) > 0);
    const appAblauf = appTab.map((t) => {
      const b = B.get(String(t.methodId));
      const sozial = [...new Set((b?.interaktion || []).map((x) => SOZIAL[x]).filter(Boolean))].join('/') || null;
      return { phase: t.phaseLabel, minuten: t.durationMin, sozialform: sozial, methode: t.methodName, lernhandlung: b?.kurzbeschreibung ?? null };
    });
    const appZuerst = zufall() < 0.5;
    return {
      wlo_id: f.wlo_id,
      a_ist: appZuerst ? 'app' : 'lehrkraft',
      eingabe: { ...f.eingabe },
      A: appZuerst ? appAblauf : lehrkraft,
      B: appZuerst ? lehrkraft : appAblauf
    };
  });
  fs.writeFileSync(paareDatei, zeilen.map((z) => JSON.stringify(z)).join('\n') + '\n');
  console.log(`Paare: ${zeilen.length} → ${paareDatei}`);
}
