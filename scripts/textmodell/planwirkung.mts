/**
 * Was ein Textmodell an den Plänen ändert: die 770 Gold-Szenarien laufen wie POST /api/v1/plan. Gezählt werden
 * passende Ketten (beste oder "auch gut" im Ketten-Gold) und am 300er-Satz die Kennzahlen von pruefe300. Kein LLM.
 *
 *   npx tsx scripts/textmodell/planwirkung.mts <name>=<aufnahme|ohne>[:felder|:methoden][@schwellen.json] …
 *
 * ":felder" lässt nur die Feldfüllung wirken, ":methoden" nur den Methodenzuschlag. LESER=1 spielt zusätzlich den
 * Stundenleser nach (gespeicherte Vorhersagen; für q/w aus der Kreuzvalidierung, für p/f vom Endmodell), wie im Docker-Image.
 */
import fs from 'node:fs';
import path from 'node:path';
import { buildApp } from '../../apps/server/src/app.js';
import type { CatalogStore } from '../../apps/server/src/catalog-store.js';
import { loadConfig } from '../../apps/server/src/config.js';
import { buildTextmodellIndex } from '../../apps/server/src/embeddings/textmodell-index.js';
import type { Lesung } from '../../apps/server/src/embeddings/stundenleser.js';
import { ladeFaelle300, pruefe300 } from '../../apps/server/test/qualitaet300/pruefe.js';
import { goldFaelle, ROOT } from './faelle.mjs';
import { wiedergabe } from './wiedergabe.mjs';

process.env.FMT_M2V_MODEL_DIR = 'none';
process.env.FMT_STUNDENLESER_DIR = 'none';
const DIST = path.join(ROOT, 'dist-data');
const jsonl = <T,>(p: string) => fs.readFileSync(path.join(ROOT, p), 'utf8').trim().split('\n').map((z) => JSON.parse(z) as T);
const kettenGold = new Map(jsonl<{ fall: string; beste: string; auch_gut: string[]; passt_keine: boolean }>('evaluation/kettenfix/ketten-gold.jsonl').map((g) => [g.fall, g]));
const faelle = goldFaelle();
const lesungen = new Map<string, Lesung>();
if (process.env.LESER) {
  const nachFall = new Map<string, Lesung>();
  for (const d of ['vorhersagen-v4-gbert-large-oof.jsonl', 'vorhersagen-v4d-gbert-large-mehrkopf.jsonl'])
    for (const z of jsonl<{ fall: string } & Lesung>(`evaluation/kettenfix/setfit/${d}`)) nachFall.set(z.fall, z);
  for (const f of faelle) if (nachFall.has(f.fall)) lesungen.set(f.text, nachFall.get(f.fall)!);
  console.error(`Stundenleser: ${lesungen.size}/${faelle.length} Fälle`);
}
const bundle = JSON.parse(fs.readFileSync(path.join(DIST, 'catalog.bundle.json'), 'utf8')) as { bausteine: Array<{ kennung: string; ungeeignetBeiStufe?: string[] }> };
const ungeeignet = new Map(bundle.bausteine.map((b) => [b.kennung, b.ungeeignetBeiStufe || []]));

const app = await buildApp({ distDataDir: DIST, config: { ...loadConfig({}), apiRateLimitPerMin: 1e6, llmApiKey: '', llmBaseUrl: '' }, textmodell: null });
const store = (app as typeof app & { fmtStore: CatalogStore }).fmtStore;
if (lesungen.size) store.stundenleser = { modelId: 'nachgespielt', koepfe: {} as never, lies: async (t) => lesungen.get(t) ?? {} };
let kette: string | undefined;
const orig = store.matcher.zuordnen.bind(store.matcher);
store.matcher.zuordnen = (req) => {
  const r = orig(req);
  if (r.modus === 'ablauf' && r.kette) kette = r.kette.id;
  return r;
};

const tabelle: Array<Record<string, unknown>> = [];
let basis: string[] | null = null;
const alle: Record<string, Array<{ fall: string; kette?: string; methoden: string[] }>> = {};
for (const arg of process.argv.slice(2)) {
  const [name, rest] = [arg.slice(0, arg.indexOf('=')), arg.slice(arg.indexOf('=') + 1)];
  const [quelle, schwellen] = rest.split('@');
  const [datei, nur] = quelle.split(':');
  store.textmodell = datei === 'ohne' ? null : await buildTextmodellIndex(wiedergabe(datei), store.data, null, store.suchkern.data);
  if (store.textmodell && nur === 'felder') {
    const voll = store.textmodell;
    store.textmodell = { ...voll, analyse: async (t) => ({ ...(await voll.analyse(t)), methods: {} }) };
  }
  store.textmodellSchwellen = nur === 'methoden' ? {} : schwellen ? JSON.parse(fs.readFileSync(schwellen, 'utf8')).gewaehlt : null;
  const plaene = new Map<string, Record<string, unknown> & { methodenDetails?: Array<{ kennung: string }> }>();
  const ok = { qw: 0, pf: 0 }, n = { qw: 0, pf: 0 };
  alle[name] = [];
  for (const f of faelle) {
    kette = undefined;
    const r = (await app.inject({ method: 'POST', url: '/api/v1/plan', payload: { text: f.text, umfang: 'kompakt' } })).json();
    plaene.set(f.fall, r);
    alle[name].push({ fall: f.fall, kette, methoden: (r.methodenDetails || []).map((m: { kennung: string }) => m.kennung) });
    const g = kettenGold.get(f.fall);
    if (!g || g.passt_keine) continue;
    const satz = /^[qw]-/.test(f.fall) ? 'qw' : 'pf';
    n[satz]++;
    if (kette && [g.beste, ...g.auch_gut].includes(kette)) ok[satz]++;
  }
  const q300 = ladeFaelle300();
  const e = pruefe300(q300, q300.map((f) => plaene.get(`q-${f.id}`) as never), ungeeignet);
  const signatur = alle[name].map((p) => p.methoden.join());
  basis ??= signatur;
  const q = (x: number, y: number) => `${x}/${y} (${((100 * x) / y).toFixed(1)} %)`;
  tabelle.push({
    name, 'Kette q+w': q(ok.qw, n.qw), 'Kette p+f': q(ok.pf, n.pf), fehlbesetzt300: e.fehlbesetzt.bleiben, experiment: e.experiment.ok, sprechen: e.sprechen.ok,
    sicherheit: e.sicherheit.ok, stufe: e.stufe.ok, fach: e.fach.ok, verstoesse: e.stufenverstoesse, 'Pläne geändert': signatur.filter((s, i) => s !== basis![i]).length
  });
}
await app.close();
console.table(tabelle);
if (process.env.AUS) fs.writeFileSync(process.env.AUS, JSON.stringify(alle));
