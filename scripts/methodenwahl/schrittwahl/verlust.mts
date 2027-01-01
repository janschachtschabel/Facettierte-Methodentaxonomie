/**
 * Verlustanalyse der Kandidatenliste (PLAN.md, „Ideen testen“, Punkte 1 und 2): wo die im Ablauf verwendeten Methoden
 * je Schritt herausfallen, und ob die Methodenwerte wirken (stundeFuerWerte nicht null). Braucht einen lokalen Messpunkt
 * in zuordnung.ts (globalThis.__fmtVerlust), der nicht zur App gehört. Schrittwahl wie ausgeliefert (v3, Phasenteil aus).
 *
 *   npx tsx scripts/methodenwahl/schrittwahl/verlust.mts <falten-a2> <daten> <aus.jsonl> [--satz=wlo,train] [--n=2000]
 *     [--train=<stichprobe.json>] [--dauer=<dauer.json>]
 *
 * --train: Liste der Trainingsfälle (dauer/dauer_faelle.py, 2.000 zufällig mit Seed 42); ohne sie die ersten n (alle B1!).
 * --dauer: je Fall v = ohne (keine Zeitangabe, die App nimmt 45 Minuten an) und, wo die Dauer bekannt ist, v = dauer.
 * Seit 1.1.2027 schreibt der Messpunkt auch die Regeln des Kontextmalus der zurückgestellten Ziele (malus) und je
 * Hauptschritt die Ränge der Ziele nach dem Wert (m3: unter den Kandidaten ohne andere Zurückstellung als die Schrittzeit
 * und im ganzen Katalog ohne r3/r4).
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
const { teilen, planen, weg, setzeZeit } = await import('./messen_teile.mts');
const DAUER: Record<string, number> | null = opt.dauer ? json(String(opt.dauer)) : null;
const zeitVon = (fall: string) => { const m = DAUER?.[fall]; return m != null && m >= 1 && m <= 20000 ? Math.round(m) : undefined; };
const varianten = (fall: string) => (DAUER ? ['ohne', ...(zeitVon(fall) != null ? ['dauer'] : [])] : ['ohne']);
const D = loadFmtData(path.join(ROOT, 'data')) as FmtData;
const istGross = new Set(D.bausteine.filter((b) => ['r3', 'r4'].includes(b.reichweite) && b.eintragsart !== 'hilfe').map((b) => b.kennung));
const em = json(path.join(ROOT, 'data/elementmerkmale.json'));
let spur: any[] = [];
(globalThis as any).__fmtVerlust = (x: any) => spur.push(x);
const out = fs.createWriteStream(aus);
const lauf = (m: any, c: any, ziele: string[], v = 'ohne', fall = '') => {
  setzeZeit(v === 'dauer' ? zeitVon(fall) : undefined);
  (globalThis as any).__fmtZiel = new Set(ziele);
  planen(m, c); // abgelehnte Werte entfernen
  spur = [];
  const { plan } = planen(m, c);
  return { plan, schritte: spur };
};
if (SAETZE.includes('wlo')) {
  const d2 = new Set(zeilen(path.join(daten, 'faelle-wlo.jsonl')).filter((d) => d.d2).map((d) => d.fall));
  for (let f = 0; f < 5; f++) {
    const d = { ...D, methodenwerte: { merkmalFaktoren: D.methodenwerte?.merkmalFaktoren, ...json(path.join(ordner, `werte-${f}.json`)) }, elementwahl: elementwahlAus(em, json(path.join(ordner, `elementgewichte-${f}.json`))) };
    const m = createMatcher(d, createValidator(d));
    for (const c of zeilen(path.join(ordner, `faelle-${f}.jsonl`)).slice(0, opt.nw ? Number(opt.nw) : undefined)) {
      const ziele = (c.methoden as string[]).filter((k) => !istGross.has(k));
      for (const v of varianten(c.fall))
        out.write(JSON.stringify({ satz: 'wlo', fall: c.fall, gruppe: c.gruppe, d2: d2.has(c.fall), v, zeit: zeitVon(c.fall) ?? null, ziele, ...lauf(m, c, ziele, v, c.fall) }) + '\n');
    }
    console.log('WLO Falte', f);
  }
}
if (SAETZE.includes('train')) {
  const m = createMatcher(D, createValidator(D));
  const alle = zeilen(path.join(daten, 'faelle.jsonl'));
  const wahl = opt.train ? (() => { const je = new Map(alle.map((f) => [f.fall, f])); return (json(String(opt.train)) as string[]).slice(0, N).map((k) => je.get(k)); })() : alle.slice(0, N);
  for (const f of wahl) {
    const ziele: string[] = f.verwendet ?? [];
    const c = teilen(f.m);
    for (const v of varianten(f.fall))
      out.write(JSON.stringify({ satz: 'train', fall: f.fall, gruppe: f.fall, v, zeit: zeitVon(f.fall) ?? null, ziele, ...lauf(m, c, ziele, v, f.fall) }) + '\n');
  }
}
out.end();
console.log('fertig', JSON.stringify(Object.fromEntries(weg)));
