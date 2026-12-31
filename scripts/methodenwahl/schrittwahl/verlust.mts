/**
 * Verlustanalyse der Kandidatenliste (PLAN.md, „Ideen testen“, Punkte 1 und 2): wo die im Ablauf verwendeten Methoden
 * je Schritt herausfallen, und ob die Methodenwerte wirken (stundeFuerWerte nicht null). Braucht einen lokalen Messpunkt
 * in zuordnung.ts (globalThis.__fmtVerlust), der nicht zur App gehört. Schrittwahl wie ausgeliefert (v3, Phasenteil aus).
 *
 *   npx tsx scripts/methodenwahl/schrittwahl/verlust.mts <falten-a2> <daten> <aus.jsonl> [--satz=wlo,train] [--n=2000]
 *
 * Ausgabe je Fall: satz, fall, gruppe, d2, ziele (verwendete Methoden; WLO ohne r3/r4), plan, schritte (Messpunkt je Schritt).
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createMatcher, createValidator, elementwahlAus, type FmtData } from '../../../packages/fmt-core/src/index.js';
import { loadFmtData } from '../../../packages/fmt-core/src/load-data.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..', '..');
const zeilen = (p: string) => fs.readFileSync(p, 'utf8').split('\n').filter(Boolean).map((z) => JSON.parse(z));
const json = (p: string) => JSON.parse(fs.readFileSync(p, 'utf8'));
const argv = process.argv.slice(2);
const opt = Object.fromEntries(argv.filter((a) => a.startsWith('--')).map((a) => a.slice(2).split('=')));
const [ordner, daten, aus] = argv.filter((a) => !a.startsWith('--'));
const SAETZE = (opt.satz ?? 'wlo,train').split(',');
const N = Number(opt.n ?? 2000);
const { teilen, planen, weg } = await import('./messen_teile.mts');
const D = loadFmtData(path.join(ROOT, 'data')) as FmtData;
const istGross = new Set(D.bausteine.filter((b) => ['r3', 'r4'].includes(b.reichweite) && b.eintragsart !== 'hilfe').map((b) => b.kennung));
const em = json(path.join(ROOT, 'data/elementmerkmale.json'));
let spur: any[] = [];
(globalThis as any).__fmtVerlust = (x: any) => spur.push(x);
const out = fs.createWriteStream(aus);
const lauf = (m: any, c: any, ziele: string[]) => {
  (globalThis as any).__fmtZiel = new Set(ziele);
  planen(m, c); // abgelehnte Werte entfernen
  spur = [];
  const { plan } = planen(m, c);
  return { plan, schritte: spur };
};
if (SAETZE.includes('wlo')) {
  const d2 = new Set(zeilen(path.join(daten, 'faelle-wlo.jsonl')).filter((d) => d.d2).map((d) => d.fall));
  for (let f = 0; f < 5; f++) {
    const d = { ...D, methodenwerte: json(path.join(ordner, `werte-${f}.json`)), elementwahl: elementwahlAus(em, json(path.join(ordner, `elementgewichte-${f}.json`))) };
    const m = createMatcher(d, createValidator(d));
    for (const c of zeilen(path.join(ordner, `faelle-${f}.jsonl`))) {
      const ziele = (c.methoden as string[]).filter((k) => !istGross.has(k));
      out.write(JSON.stringify({ satz: 'wlo', fall: c.fall, gruppe: c.gruppe, d2: d2.has(c.fall), ziele, ...lauf(m, c, ziele) }) + '\n');
    }
    console.log('WLO Falte', f);
  }
}
if (SAETZE.includes('train')) {
  const m = createMatcher(D, createValidator(D));
  for (const f of zeilen(path.join(daten, 'faelle.jsonl')).slice(0, N)) {
    const ziele: string[] = f.verwendet ?? [];
    out.write(JSON.stringify({ satz: 'train', fall: f.fall, gruppe: f.fall, ziele, ...lauf(m, teilen(f.m), ziele) }) + '\n');
  }
}
out.end();
console.log('fertig', JSON.stringify(Object.fromEntries(weg)));
