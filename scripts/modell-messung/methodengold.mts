/**
 * Methodenwahl je Kettenschritt gegen das Methoden-Gold (evaluation/method-selection/gold/method-gold-60-v1.0.json,
 * 60 Szenarien, 259 Schritte, aus ketten-fix-v2-sprint): Exact-1, Acc-1, Uns-1 der Engine, wahlweise mit Reranker-
 * oder Embedding-Scores aus der Modellmessung (evaluation/modell-messung/*.json.gz), die die ersten K Kandidaten eines
 * Schritts umordnen.
 *
 *   npx tsx scripts/modell-messung/methodengold.mts                              (nur Engine)
 *   npx tsx scripts/modell-messung/methodengold.mts <scores.json.gz> [K] [gewicht]
 *
 * Umordnen: Rang der Engine r (0…K-1) und Rang des Modells m unter diesen K; neue Ordnung nach r + gewicht·m
 * (gewicht 1 = gleiches Gewicht, groß = nur Modell). Kandidaten ohne Score bleiben auf ihrem Engine-Rang.
 */
import fs from 'node:fs';
import zlib from 'node:zlib';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createMatcher, createValidator } from '../../packages/fmt-core/src/index.js';
import { messHaken } from '../../packages/fmt-core/src/zuordnung.js';
import { loadFmtData } from '../../packages/fmt-core/src/load-data.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const gold = JSON.parse(fs.readFileSync(path.join(ROOT, 'evaluation/method-selection/gold/method-gold-60-v1.0.json'), 'utf8'));
const paare = JSON.parse(fs.readFileSync(path.join(ROOT, 'evaluation/modell-messung/paare.json'), 'utf8'));
const [datei, kArg, gArg] = process.argv.slice(2);
const K = Number(kArg || 5);
const GEWICHT = Number(gArg || 1);

// Score je (Fall, Schritt, Methode) aus der Modellmessung
const score = new Map<string, number>();
if (datei) {
  const d = JSON.parse(zlib.gunzipSync(fs.readFileSync(datei)).toString('utf8'));
  const vek = (t: string): Float32Array | null => {
    for (const k of [t, 'query: ' + t, 'passage: ' + t]) if (d.vektoren?.[k]) return new Float32Array(Buffer.from(d.vektoren[k], 'base64').buffer.slice(0));
    return null;
  };
  paare.schritte.forEach((s: any, i: number) => {
    if (d.scores) s.pool.forEach((k: string, j: number) => score.set(`${s.fall}|${s.schritt}|${k}`, d.scores[i][j]));
    else {
      const q = vek(paare.queries[s.q]);
      for (const k of s.pool) {
        const v = vek(paare.docs[k]);
        if (!q || !v) continue;
        let dot = 0, nq = 0, nv = 0;
        for (let x = 0; x < q.length; x++) { dot += q[x] * v[x]; nq += q[x] * q[x]; nv += v[x] * v[x]; }
        score.set(`${s.fall}|${s.schritt}|${k}`, dot / Math.sqrt(nq * nv));
      }
    }
  });
}

const D = loadFmtData(path.join(ROOT, 'data'));
// MM=pfad: anderes Methodenmodell (aus = keins); MM_FAELLE=a,b,c: nur diese Szenarien (Falten der Kreuzvalidierung)
if (process.env.MM === 'aus') D.methodenmodell = undefined;
else if (process.env.MM) D.methodenmodell = JSON.parse(fs.readFileSync(process.env.MM, 'utf8'));
const nurFaelle = process.env.MM_FAELLE ? new Set(process.env.MM_FAELLE.split(',')) : null;
const M = createMatcher(D, createValidator(D));
let fall = '';
if (datei)
  messHaken.umordnen = (ort, kand) => {
    const kopf = kand.slice(0, K);
    const mit = kopf.map((b, r) => ({ b, r, s: score.get(`${fall}|${ort.schritt}|${b.kennung}`) }));
    const bewertet = mit.filter((x) => x.s != null).sort((a, b) => b.s! - a.s!);
    const mRang = new Map(bewertet.map((x, i) => [x.b.kennung, i]));
    mit.sort((a, b) => a.r + GEWICHT * (mRang.get(a.b.kennung) ?? a.r) - (b.r + GEWICHT * (mRang.get(b.b.kennung) ?? b.r)) || a.r - b.r);
    return [...mit.map((x) => x.b), ...kand.slice(K)];
  };

let n = 0, ex = 0, acc = 0, uns = 0, fehlt = 0;
const jeRolle: Record<string, [number, number]> = {};
for (const c of gold.cases) {
  if (nurFaelle && !nurFaelle.has(c.scenarioId)) continue;
  fall = c.scenarioId;
  const r: any = M.zuordnen({ text: c.text, zieltyp: c.goldChain } as any);
  const gewaehlt = new Map<string, string>();
  for (const t of r.arrangement?.ablauf?.teile || []) if (t.kettenschritt) gewaehlt.set(t.kettenschritt, t.baustein);
  for (const s of c.steps) {
    n++;
    const g = gewaehlt.get(s.stepId);
    if (!g) { fehlt++; continue; }
    const ok = g === s.gold_primary_method || s.gold_acceptable_methods.includes(g);
    ex += Number(g === s.gold_primary_method);
    acc += Number(ok);
    uns += Number(s.gold_unsuitable_methods.includes(g));
    const z = (jeRolle[s.stepRole] ||= [0, 0]);
    z[0]++;
    z[1] += Number(ok);
  }
}
const pz = (x: number) => `${((100 * x) / n).toFixed(1)} %`;
console.log(
  `${datei ? path.basename(datei) + ` K=${K} Gewicht=${GEWICHT}` : 'Engine'}: Exact-1 ${pz(ex)}, Acc-1 ${pz(acc)}, Uns-1 ${pz(uns)}, ohne Schritt ${fehlt}; Acc je Rolle ` +
    Object.entries(jeRolle).map(([k, [a, b]]) => `${k} ${((100 * b) / a).toFixed(0)} %`).join(', ')
);
