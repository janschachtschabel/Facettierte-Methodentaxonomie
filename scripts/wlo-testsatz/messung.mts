/**
 * Realer WLO-Testsatz: App-Pläne erzeugen, Kennzahlen zählen und blinde Paare für das LLM-Gutachten schreiben.
 *
 * Aufruf (nach `npm run build:data`):
 *   npx tsx scripts/wlo-testsatz/messung.mts <label> [paare-ausgabe.jsonl]
 * Ergebnis: evaluation/wlo-real/<label>.json (Kennzahlen, Fehler-IDs, App-Pläne je Fall).
 * Paare: je Fall Eingabe und zwei Abläufe A/B (Lehrkraft und App, Reihenfolge per festem Zufall), ohne Herkunft.
 * Ohne Textmodell (Wortregeln wie im 300er-Test): so ist die Messung überall wiederholbar. FMT_MESSUNG_TEXTMODELL=1
 * lädt das Modell wie im Betrieb (FMT_EMBEDDING_*), =<datei> spielt eine Aufnahme nach.
 * FMT_MESSUNG_FAELLE wählt die Falldatei unter apps/server/test/wlo-real (pruefsatz.json, frischsatz.json).
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildApp } from '../../apps/server/src/app.js';
import { textmodellCrosswalks, textmodellEinstellung } from '../../apps/server/src/embeddings/textmodell-laden.js';
import { buildTextmodellIndex, type TextmodellIndex } from '../../apps/server/src/embeddings/textmodell-index.js';
import { loadTextEncoder } from '../../apps/server/src/embeddings/textmodell.js';
import { loadCatalogStore } from '../../apps/server/src/catalog-store.js';
import { wiedergabe } from '../textmodell/wiedergabe.mjs';
import { eingabeText, ladeFaelleReal, pruefeReal, type PlanAntwort } from '../../apps/server/test/wlo-real/pruefe.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const label = process.argv[2] || 'messung';
const paareDatei = process.argv[3];

// FMT_MESSUNG_TEXTMODELL=1: Modell laden, wie im Betrieb; =<datei>: ohne Modell aus einer Aufnahme von
// scripts/textmodell/aufnahme.mts nachspielen.
const modus = process.env.FMT_MESSUNG_TEXTMODELL || '';
let textmodell: TextmodellIndex | null = null;
if (modus) {
  const distDataDir = path.join(ROOT, 'dist-data');
  const store = loadCatalogStore(distDataDir);
  const { dir, variante, profil, threads } = textmodellEinstellung(distDataDir, process.env);
  const encoder = modus !== '1' ? wiedergabe(modus) : dir ? await loadTextEncoder(dir, variante, profil, threads) : null;
  if (!encoder) throw new Error(`Kein Textmodell unter ${dir}`);
  textmodell = await buildTextmodellIndex(encoder, store.data, null, store.suchkern.data, textmodellCrosswalks(distDataDir, store.data, process.env));
  console.error(`Textmodell geladen: ${textmodell.modelId}`);
  // FMT_MESSUNG_TEXTMODELL_WEGE: nur diese Wege wirken (zielart, methoden, werte; Standard alle), für Ablationen.
  const wege = new Set((process.env.FMT_MESSUNG_TEXTMODELL_WEGE || 'zielart,methoden,werte').split(','));
  const schemas = process.env.FMT_MESSUNG_TEXTMODELL_SCHEMAS?.trim() ? new Set(process.env.FMT_MESSUNG_TEXTMODELL_SCHEMAS.split(',')) : null;
  const voll = textmodell;
  textmodell = {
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
  textmodell,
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
