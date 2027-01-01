/**
 * Punkt 4 (PLAN.md, „Ideen testen“): je Planschritt die gewählte Methode und ihre 3 Alternativen, so wie die App sie
 * ausgibt (r.schritte[].alternativen, Namen). Läuft unverändert in einem Stand vor und einem nach dem Merge.
 *   npx tsx scripts/methodenwahl/schrittwahl/alt.mts <falten-a2> <daten> <aus.jsonl>
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createMatcher, createValidator, elementwahlAus, type FmtData } from '../../../packages/fmt-core/src/index.js';
import { loadFmtData } from '../../../packages/fmt-core/src/load-data.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..', '..');
const zeilen = (p: string) => fs.readFileSync(p, 'utf8').split('\n').filter(Boolean).map((z) => JSON.parse(z));
const json = (p: string) => JSON.parse(fs.readFileSync(p, 'utf8'));
const [ordner, daten, aus] = process.argv.slice(2).filter((a) => !a.startsWith('--'));
const { teilen, planen, weg } = await import('./messen_teile.mts');
const D = loadFmtData(path.join(ROOT, 'data')) as FmtData;
const name = new Map<string, string[]>();
for (const b of D.bausteine) name.set(b.name, [...(name.get(b.name) ?? []), b.kennung]);
const em = json(path.join(ROOT, 'data/elementmerkmale.json'));
const out = fs.createWriteStream(aus);
let letzt: any = null;
const lauf = (m: any, c: any) => {
  const z = { zuordnen: (a: any) => (letzt = m.zuordnen(a)) };
  planen(z, c);
  return (letzt?.schritte ?? []).map((s: any) => ({ k: s.baustein, alt: (s.alternativen ?? []).map((n: string) => name.get(n) ?? [n]), rf: s.rangfolge ?? null }));
};
const d2 = new Set(zeilen(path.join(daten, 'faelle-wlo.jsonl')).filter((d) => d.d2).map((d) => d.fall));
for (let f = 0; f < 5; f++) {
  const d = { ...D, methodenwerte: { merkmalFaktoren: D.methodenwerte?.merkmalFaktoren, ...json(path.join(ordner, `werte-${f}.json`)) }, elementwahl: elementwahlAus(em, json(path.join(ordner, `elementgewichte-${f}.json`))) };
  const m = createMatcher(d, createValidator(d));
  for (const c of zeilen(path.join(ordner, `faelle-${f}.jsonl`))) out.write(JSON.stringify({ satz: 'wlo', fall: c.fall, gruppe: c.gruppe, d2: d2.has(c.fall), schritte: lauf(m, c) }) + '\n');
  console.log('WLO Falte', f);
}
const m = createMatcher(D, createValidator(D));
for (const f of zeilen(path.join(daten, 'faelle-zurueck.jsonl'))) out.write(JSON.stringify({ satz: 'zurueck', fall: f.fall, gruppe: f.fall, schritte: lauf(m, teilen(f.m)) }) + '\n');
out.end();
console.log('fertig', JSON.stringify(Object.fromEntries(weg)));
