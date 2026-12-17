/**
 * Rückwärtsanalyse der Methodenzuordnung am Methoden-Gold (2026-12-17): je Kettenschritt die Wahl der Engine, ihre
 * Kandidatenreihenfolge (erste 15) und der Rang der ersten akzeptablen Gold-Methode. Ausgabe JSONL für
 * methoden_rueckwaerts.py.
 *
 *   npx tsx scripts/modell-messung/methoden_rueckwaerts.mts <out.jsonl>
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createMatcher, createValidator } from '../../packages/fmt-core/src/index.js';
import { messHaken } from '../../packages/fmt-core/src/zuordnung.js';
import { loadFmtData } from '../../packages/fmt-core/src/load-data.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const gold = JSON.parse(fs.readFileSync(path.join(ROOT, 'evaluation/method-selection/gold/method-gold-60-v1.0.json'), 'utf8'));
const D = loadFmtData(path.join(ROOT, 'data'));
const M = createMatcher(D, createValidator(D));
const reihen = new Map<string, string[]>();
messHaken.umordnen = (ort, kand) => {
  if (!reihen.has(ort.schritt)) reihen.set(ort.schritt, kand.slice(0, 15).map((b) => b.kennung));
  return kand;
};
const out: string[] = [];
for (const c of gold.cases) {
  reihen.clear();
  const r: any = M.zuordnen({ text: c.text, zieltyp: c.goldChain } as any);
  const gewaehlt = new Map<string, string>();
  for (const t of r.arrangement?.ablauf?.teile || []) if (t.kettenschritt) gewaehlt.set(t.kettenschritt, t.baustein);
  for (const s of c.steps) {
    const ok = new Set([s.gold_primary_method, ...s.gold_acceptable_methods]);
    const reihe = reihen.get(s.stepId) || [];
    const rang = reihe.findIndex((k) => ok.has(k));
    out.push(JSON.stringify({ fall: c.scenarioId, kette: c.goldChain, schritt: s.stepId, rolle: s.stepRole, wahl: gewaehlt.get(s.stepId) ?? null,
      primaer: s.gold_primary_method, akzeptabel: [...ok], ungeeignet: s.gold_unsuitable_methods, reihe, rangAkzeptabel: rang }));
  }
}
fs.writeFileSync(process.argv[2], out.join('\n') + '\n');
console.log(`${out.length} Schritte → ${process.argv[2]}`);
