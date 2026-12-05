// Schwellen je Anfragefeld für E5 (Jan, 2026-12-05: E5 soll Freitextvorgaben den Vokabularwerten zuordnen).
// Für jedes Feld aus E5_FELDER und jede Schwelle: Wie oft füllt E5 das Feld, und was ändert das an den 300 Fällen?
// Behalten wird je Feld die Schwelle, die Fehlbesetzungen senkt, ohne Stufe, Fach, Zeit, Experiment, Sprechen,
// Sicherheit, ohne Schrift oder Stufenverstöße zu verschlechtern. Kein LLM: nur Zählen.
// Aufruf nach build:data und download:e5:  npx tsx apps/server/scripts/e5-schwellen.ts
// Ergebnis: docs/qualitaet/e5-schwellen.md und e5-schwellen.json.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import type { FastifyInstance } from 'fastify';
import { buildApp } from '../src/app.js';
import type { CatalogStore } from '../src/catalog-store.js';
import { loadConfig } from '../src/config.js';
import { e5Einstellung, ladeE5 } from '../src/embeddings/e5-laden.js';
import type { E5Analyse, E5Index } from '../src/embeddings/e5-index.js';
import { E5_FELDER, textsignale, type E5Schwelle } from '../src/llm/textsignale.js';
import { ladeFaelle300, pruefe300, type Ergebnis300 } from '../test/qualitaet300/pruefe.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..', '..');
const DIST = process.env.FMT_DATA_DIR || path.join(ROOT, 'dist-data');
process.env.FMT_M2V_MODEL_DIR = 'none';
const log = (z: string) => console.log(z);

const roh = await (async () => {
  const app = await buildApp({ distDataDir: DIST, config: loadConfig({}), e5: null });
  const s = app.fmtStore;
  const { dir } = e5Einstellung(DIST);
  const index = dir ? await ladeE5(DIST, s.data, { FMT_E5_MODEL_DIR: dir, FMT_E5_DTYPE: process.env.FMT_E5_DTYPE || 'fp32' }, log, s.fmt3.data) : null;
  await app.close();
  return index;
})();
if (!roh) throw new Error('Kein E5-Modell gefunden (npm run download:e5).');
// Each text is encoded once for all runs.
const cache = new Map<string, Promise<E5Analyse>>();
const e5: E5Index = { ...roh, analyse: (t: string) => cache.get(t) ?? (cache.set(t, roh.analyse(t)), cache.get(t)!) };

const app: FastifyInstance & { fmtStore: CatalogStore } = await buildApp({ distDataDir: DIST, config: { ...loadConfig({}), apiRateLimitPerMin: 1_000_000 }, e5 });
const store = app.fmtStore;
const faelle = ladeFaelle300();
const bundle = JSON.parse(fs.readFileSync(path.join(DIST, 'catalog.bundle.json'), 'utf8')) as { bausteine: Array<{ kennung: string; ungeeignetBeiStufe?: string[] }> };
const ungeeignet = new Map(bundle.bausteine.map((b) => [b.kennung, b.ungeeignetBeiStufe || []]));

async function lauf(schwellen: Record<string, E5Schwelle>): Promise<Ergebnis300> {
  store.e5Schwellen = schwellen;
  const plaene = [];
  for (const f of faelle) plaene.push((await app.inject({ method: 'POST', url: '/api/v1/plan', payload: { text: f.text, umfang: 'kompakt' } })).json());
  return pruefe300(faelle, plaene, ungeeignet);
}

/** How often E5 fills a field with these thresholds, and with which values. */
async function fuellungen(feld: string, s: E5Schwelle): Promise<Record<string, number>> {
  store.e5Schwellen = { [feld]: s };
  const werte: Record<string, number> = {};
  for (const f of faelle) {
    const gelesen = store.matcher.lesen(f.text).kriterien;
    const r = await textsignale(store, { text: f.text, gelesen, stufe: gelesen.bildungsstufe as string | undefined });
    const w = r.felder?.[feld];
    if (w != null) werte[String(w)] = (werte[String(w)] || 0) + 1;
  }
  return werte;
}

const kurz = (e: Ergebnis300) => ({
  stufe: e.stufe.ok, fach: e.fach.ok, zeit: e.zeit.ok, fehlbesetzt: e.fehlbesetzt.bleiben, experiment: e.experiment.ok,
  sprechen: e.sprechen.ok, sicherheit: e.sicherheit.ok, ohneSchrift: e.ohneSchrift.ok, stufenverstoesse: e.stufenverstoesse
});
type Kurz = ReturnType<typeof kurz>;
const keineVerschlechterung = (a: Kurz, b: Kurz) =>
  a.stufe >= b.stufe && a.fach >= b.fach && a.zeit >= b.zeit && a.experiment >= b.experiment && a.sprechen >= b.sprechen &&
  a.sicherheit >= b.sicherheit && a.ohneSchrift >= b.ohneSchrift && a.stufenverstoesse <= b.stufenverstoesse;

log('▶ Grundlinie (E5 nur für Zielart und Methoden)');
const basis = kurz(await lauf({}));
log(JSON.stringify(basis));
const md = ['# E5-Schwellen je Anfragefeld', '', `Stand: ${new Date().toISOString().slice(0, 16)}; Grundlinie: ${JSON.stringify(basis)}`, '',
  '| Feld | Vokabular | Schwelle | satzweise | gefüllt | häufigste Werte | Fehlbesetzt | Änderung sonst | gewählt |', '|---|---|---|---|---|---|---|---|---|'];
const gewaehlt: Record<string, E5Schwelle> = {};
const alle: unknown[] = [];
const STUFEN = [0.84, 0.86, 0.88, 0.9];
for (const feld of Object.keys(E5_FELDER)) {
  let bestes: { s: E5Schwelle; k: Kurz } | null = null;
  for (const satzweise of [false, true]) {
    for (const score of STUFEN) {
      const s: E5Schwelle = { score, abstand: 0.01, satzweise };
      const w = await fuellungen(feld, s);
      const n = Object.values(w).reduce((a, b) => a + b, 0);
      if (!n) {
        md.push(`| ${feld} | ${E5_FELDER[feld]} | ${score} | ${satzweise ? 'ja' : 'nein'} | 0 | – | – | – | |`);
        continue;
      }
      log(`▶ ${feld} ${score}${satzweise ? ' satzweise' : ''}: ${n} gefüllt`);
      const k = kurz(await lauf({ [feld]: s }));
      const ok = keineVerschlechterung(k, basis) && k.fehlbesetzt < basis.fehlbesetzt;
      if (ok && (!bestes || k.fehlbesetzt < bestes.k.fehlbesetzt)) bestes = { s, k };
      const sonst = (Object.keys(k) as Array<keyof Kurz>).filter((x) => x !== 'fehlbesetzt' && k[x] !== basis[x]).map((x) => `${x} ${basis[x]}→${k[x]}`).join(', ');
      const top = Object.entries(w).sort((a, b) => b[1] - a[1]).slice(0, 3).map(([v, c]) => `${v} (${c})`).join(', ');
      md.push(`| ${feld} | ${E5_FELDER[feld]} | ${score} | ${satzweise ? 'ja' : 'nein'} | ${n} | ${top} | ${basis.fehlbesetzt}→${k.fehlbesetzt} | ${sonst || '–'} | |`);
      alle.push({ feld, schwelle: s, gefuellt: w, ergebnis: k });
    }
  }
  if (bestes) {
    gewaehlt[feld] = bestes.s;
    md.push(`| **${feld}** | | **${bestes.s.score}** | **${bestes.s.satzweise ? 'ja' : 'nein'}** | | | **${bestes.k.fehlbesetzt}** | | **ja** |`);
  }
}
log('▶ Alle gewählten Felder zusammen');
const zusammen = Object.keys(gewaehlt).length ? kurz(await lauf(gewaehlt)) : basis;
md.push('', '## Zusammen', '', `Gewählt: \`${JSON.stringify(gewaehlt)}\``, '', `Ergebnis: ${JSON.stringify(zusammen)}; ${keineVerschlechterung(zusammen, basis) ? 'keine Verschlechterung' : 'VERSCHLECHTERUNG gegenüber der Grundlinie'}`);
await app.close();
fs.mkdirSync(path.join(ROOT, 'docs/qualitaet'), { recursive: true });
fs.writeFileSync(path.join(ROOT, 'docs/qualitaet/e5-schwellen.md'), md.join('\n') + '\n');
fs.writeFileSync(path.join(ROOT, 'docs/qualitaet/e5-schwellen.json'), JSON.stringify({ basis, gewaehlt, zusammen, alle }, null, 1));
log('✓ docs/qualitaet/e5-schwellen.md und e5-schwellen.json geschrieben');
