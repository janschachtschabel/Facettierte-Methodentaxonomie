/**
 * Fehlersuche am Phasenteil, Variante D (PLAN.md): Kandidaten je Schritt, wie die App sie ordnet, für das Neulernen
 * mit dem Ziel „verwendet“. Braucht einen lokalen Messpunkt in nachMethodenwert (globalThis.__fmtSpur), der nicht
 * zur App gehört. Gerechnet mit FMT_PHASENTEIL=an und einer leeren Tabelle (β = γ = 1, keine Angaben): der Wert ist
 * dann Stundenwert + Phasenwert wie ohne Phasenteil, die Stelle des Schritts ist bekannt.
 *
 *   npx tsx scripts/methodenwahl/schrittwahl/spur_d.mts <daten> <aus.jsonl> [--ab=0] [--n=…] [--k=15]
 *
 * Ausgabe je Fall: verwendet (im Ablauf) und je Aufruf funktionen, stelle, die ersten k freien Kandidaten [kennung, wert].
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createMatcher, createValidator, type FmtData } from '../../../packages/fmt-core/src/index.js';
import { loadFmtData } from '../../../packages/fmt-core/src/load-data.js';
import { schrittwahl } from '../../../packages/fmt-core/src/zuordnung.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..', '..');
const argv = process.argv.slice(2);
const opt = Object.fromEntries(argv.filter((a) => a.startsWith('--')).map((a) => a.slice(2).split('=')));
const [daten, aus] = argv.filter((a) => !a.startsWith('--'));
const K = Number(opt.k ?? 15), AB = Number(opt.ab ?? 0), N = opt.n ? Number(opt.n) : Infinity;
const D = loadFmtData(path.join(ROOT, 'data')) as FmtData;
const leer = { stand: 'spur', variante: 'leer', beta_stundenwert: 1, gamma_phasenwert: 1, angaben: {}, methodenmerkmale: {} };
const d = { ...D, phasenteil: leer } as any;
const m = createMatcher(d, createValidator(d));
schrittwahl.phasenteil = true;
let spur: any[] = [];
(globalThis as any).__fmtSpur = (f: readonly string[], s: string | undefined, frei: { b: any; w: number }[]) => {
  const top = [...frei].sort((a, c) => c.w - a.w).slice(0, K).map((x) => [x.b.kennung, Math.round(x.w * 1e4) / 1e4]);
  spur.push({ f: [...f], s, k: top });
};
const { teilen, planen, weg } = await import('./messen_teile.mts');
const out = fs.createWriteStream(aus);
let i = 0;
for (const z of fs.readFileSync(path.join(daten, 'faelle.jsonl'), 'utf8').split('\n').filter(Boolean).slice(AB, AB + N)) {
  const f = JSON.parse(z);
  spur = [];
  let plan: string[] = [];
  try {
    const c = teilen(f.m);
    planen(m, c); // lehnt die App Werte ab, entfernt planen sie; die Spur des letzten (gelungenen) Aufrufs zählt
    spur = [];
    plan = planen(m, c).plan;
  } catch { spur = []; }
  out.write(JSON.stringify({ fall: f.fall, verwendet: f.verwendet ?? [], plan, schritte: spur }) + '\n');
  if (++i % 1000 === 0) console.log(i);
}
out.end();
console.log('fertig', i, JSON.stringify(Object.fromEntries(weg)));
