/**
 * Merkmale für das Training der gelernten Kettenwahl: jedes Szenario des Gold-Satzes (evaluation/kettenfix) läuft
 * wie POST /api/v1/plan ohne Textmodell und OHNE Kettenmodell; aufgezeichnet werden die Regelkette und die Merkmale, die das
 * Modell zur Laufzeit sieht (kettenMerkmale, derselbe Code).
 *
 *   npx tsx scripts/kettenmodell/merkmale.mts [ausgabe.jsonl]   (Standard: /tmp/kettenmodell-merkmale.jsonl)
 *   KETTENMODELL=mit … zeichnet die Kette MIT Modell auf (Kontrolle nach dem Training).
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createMatcher, createValidator, kettenMerkmale } from '../../packages/fmt-core/src/index.js';
import { loadFmtData } from '../../packages/fmt-core/src/load-data.js';
import { loadCatalogStore } from '../../apps/server/src/catalog-store.js';
import { buildScenarioPlanZeroLlm } from '../../apps/server/src/llm/briefings.js';
import { eingabeText, ladeFaelleReal } from '../../apps/server/test/wlo-real/pruefe.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const aus = process.argv[2] || '/tmp/kettenmodell-merkmale.jsonl';
const mitModell = process.env.KETTENMODELL === 'mit';

const store = loadCatalogStore(path.join(ROOT, 'dist-data'));
store.textmodell = null;
const data = loadFmtData(path.join(ROOT, 'data'));
if (!mitModell) data.kettenmodell = undefined;
store.matcher = createMatcher(data, createValidator(data));
const orig = store.matcher.zuordnen.bind(store.matcher);
let kette: string | undefined;
let grund: string | undefined;
store.matcher.zuordnen = (req) => {
  const r = orig(req);
  if (r.modus === 'ablauf' && r.kette) {
    kette = r.kette.id;
    grund = r.kettenGrund;
  }
  return r;
};

const faelle: Array<{ fall: string; text: string }> = [];
const KUERZEL: Record<string, string> = { 'faelle.json': 'w', 'pruefsatz.json': 'p', 'frischsatz.json': 'f' };
for (const datei of Object.keys(KUERZEL)) {
  for (const f of ladeFaelleReal(datei)) faelle.push({ fall: `${KUERZEL[datei]}-${String(f.wlo_id).slice(0, 8)}`, text: eingabeText(f) });
}
const q300 = JSON.parse(fs.readFileSync(path.join(ROOT, 'apps/server/test/qualitaet300/faelle.json'), 'utf8')).faelle as Array<{ id: number; text: string }>;
for (const f of q300) faelle.push({ fall: `q-${f.id}`, text: f.text });

const zeilen: string[] = [];
for (const f of faelle) {
  kette = undefined;
  grund = undefined;
  await buildScenarioPlanZeroLlm(store, { text: f.text, umfang: 'kompakt' } as never);
  const gelesen = store.matcher.lesen(f.text).kriterien;
  const merkmale = [...kettenMerkmale(f.text, gelesen, kette)];
  // gelesen: die Werte des Lesers (für scripts/kettenmodell/parameter_messung.py); kein Text, die WLO-Texte bleiben lokal.
  zeilen.push(JSON.stringify({ fall: f.fall, kette: kette ?? null, grund: grund ?? null, merkmale, gelesen }));
}
fs.writeFileSync(aus, zeilen.join('\n') + '\n');
console.error(`${zeilen.length} Fälle → ${aus}`);
