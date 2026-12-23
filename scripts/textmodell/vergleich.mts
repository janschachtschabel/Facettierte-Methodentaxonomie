/**
 * Textmodelle ohne Schwellen vergleichen, an Aufnahmen von aufnahme.mts:
 *   npx tsx scripts/textmodell/vergleich.mts <aufnahme.json.gz> …
 * Felder: Steht der ähnlichste Wert im Parameter-Gold? Mittel über die Felder mit mindestens 20 Goldfällen, ganzer Text und
 * satzweise, dazu das jeweils bessere von beiden. Methoden: Anteil der Methoden aus dem Ablauf der Lehrkraft (WLO, soweit
 * im Katalog), die unter den 10 bzw. 40 ähnlichsten Methoden zum Anfragetext stehen; Klammer: 95-%-Bereich über Fälle.
 */
import path from 'node:path';
import { loadCatalogStore } from '../../apps/server/src/catalog-store.js';
import { buildTextmodellIndex } from '../../apps/server/src/embeddings/textmodell-index.js';
import { segmente, TEXTMODELL_FELDER } from '../../apps/server/src/llm/textsignale.js';
import { eingabeText, ladeFaelleReal } from '../../apps/server/test/wlo-real/pruefe.js';
import { goldFaelle, parameterGold, ROOT } from './faelle.mjs';
import { wiedergabe } from './wiedergabe.mjs';

process.env.FMT_M2V_MODEL_DIR = 'none';
const store = loadCatalogStore(path.join(ROOT, 'dist-data'));
const gold = parameterGold();
const wlo = ['faelle.json', 'pruefsatz.json', 'frischsatz.json'].flatMap((d) => ladeFaelleReal(d));
const tabelle: Array<Record<string, unknown>> = [];
for (const datei of process.argv.slice(2)) {
  const index = await buildTextmodellIndex(wiedergabe(datei), store.data, null, store.suchkern.data);
  const z: Record<string, { n: number; ganz: number; satz: number }> = {};
  for (const f of goldFaelle()) {
    const p = gold.get(f.fall) || {};
    const ganz = await index.analyse(f.text);
    const alle = [ganz];
    for (const s of segmente(f.text)) alle.push(await index.analyse(s));
    for (const [feld, schema] of Object.entries(TEXTMODELL_FELDER)) {
      const g = p[feld]?.[0];
      if (g == null || !ganz.werte[schema]?.length) continue;
      const soll = Array.isArray(g) ? g : [g];
      const c = (z[feld] ||= { n: 0, ganz: 0, satz: 0 });
      c.n++;
      if (soll.includes(ganz.werte[schema][0][0])) c.ganz++;
      if (soll.includes(alle.map((a) => a.werte[schema][0]).sort((a, b) => b[1] - a[1])[0][0])) c.satz++;
    }
  }
  const felder = Object.values(z).filter((c) => c.n >= 20);
  const mittel = (f: (c: (typeof felder)[number]) => number) => `${((100 * felder.reduce((s, c) => s + f(c), 0)) / felder.length).toFixed(1)} %`;
  const je: Array<{ n: number; t10: number; t40: number }> = [];
  for (const f of wlo) {
    const soll = [...new Set(f.referenz.phasen.map((p) => p.kennung).filter((k): k is string => Boolean(k)))];
    if (!soll.length) continue;
    const rang = Object.keys((await index.analyse(eingabeText(f))).methods);
    je.push({ n: soll.length, t10: soll.filter((k) => rang.slice(0, 10).includes(k)).length, t40: soll.filter((k) => rang.includes(k)).length });
  }
  const quote = (l: typeof je, k: 't10' | 't40') => (100 * l.reduce((s, x) => s + x[k], 0)) / l.reduce((s, x) => s + x.n, 0);
  let s = 7;
  const zufall = () => ((s = (Math.imul(s, 48271) >>> 0) % 2147483647) / 2147483647);
  const ci = (k: 't10' | 't40') => {
    const w = Array.from({ length: 1000 }, () => quote(je.map(() => je[Math.floor(zufall() * je.length)]), k)).sort((a, b) => a - b);
    return `${quote(je, k).toFixed(1)} % (${w[25].toFixed(1)}–${w[974].toFixed(1)})`;
  };
  tabelle.push({
    modell: index.modelId, felder: felder.length, ganz: mittel((c) => c.ganz / c.n), satz: mittel((c) => c.satz / c.n), besser: mittel((c) => Math.max(c.ganz, c.satz) / c.n),
    'Methoden unter 10': ci('t10'), 'unter 40': ci('t40'), 'WLO-Fälle': je.length
  });
}
console.table(tabelle);
