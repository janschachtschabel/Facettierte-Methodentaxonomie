/**
 * L7, Lehrdaten (lehrdaten/PLAN.md): je Fall und Schritt des App-Plans („aus“, mit Dauer) die Stunde, der Schritt, die freien
 * Kandidaten vor und nach der Wertordnung und alle wählbaren Methoden mit Stundenwert, Phasenwert und Wert am Schritt.
 * Braucht den lokalen Messpunkt in zuordnung.ts (globalThis.__fmtVerlust, __fmtLehr), der nicht zur App gehört.
 *
 *   npx tsx scripts/methodenwahl/schrittwahl/lehrdaten/l7_lehrdaten.mts <falten-a2> <daten> <dauer.json> <aus.jsonl> \
 *     --faelle=<liste.json> [--satz=train|zurueck|wlo] [--abz=0] [--nz=…]
 *   … --merkmale=<aus.json>   nur die Merkmale aller Methoden (methodenmerkmaleFuerWerte und Elementprofil)
 *
 * Ausgabe je Fall: fall, satz, zeit, schrittplan, schritte (je Schritt des zurückgegebenen Plans: nr, s, gewaehlt, lehr).
 * Die Stufe der Trainingsabläufe steht in der Kennung. Texte und verwendete Methoden schreibt das Skript nicht.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createMatcher, createValidator, elementwahlAus, type FmtData } from '../../../../packages/fmt-core/src/index.js';
import { loadFmtData } from '../../../../packages/fmt-core/src/load-data.js';
import { schrittwahl } from '../../../../packages/fmt-core/src/zuordnung.js';
import { methodenmerkmaleFuerWerte } from '../../../../packages/fmt-core/src/methodenwerte.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..', '..', '..');
const zeilen = (p: string) => fs.readFileSync(p, 'utf8').split('\n').filter(Boolean).map((z) => JSON.parse(z));
const json = (p: string) => JSON.parse(fs.readFileSync(p, 'utf8'));
const argv = process.argv.slice(2);
const opt = Object.fromEntries(argv.filter((a) => a.startsWith('--')).map((a) => a.slice(2).split('=')));
const [ordner, daten, dauerDatei, aus] = argv.filter((a) => !a.startsWith('--'));
const D = loadFmtData(path.join(ROOT, 'data')) as FmtData;
const em = json(path.join(ROOT, 'data/elementmerkmale.json'));

if (opt.merkmale) {
  // Merkmale je Methode: wie die Tabelle sie liest, dazu das Elementprofil (Kern „el:“, möglich „el+:“, eher nicht „el-:“).
  const ew = ((D as any).elementwahl ?? elementwahlAus(em, json(path.join(ordner, 'elementgewichte-0.json')))) as any;
  const out: Record<string, any> = {};
  for (const b of D.bausteine) {
    if (b.eintragsart === 'hilfe') continue;
    const el: string[] = [];
    for (const [m, werte] of Object.entries((ew.profile?.[b.kennung] ?? {}) as Record<string, string[]>))
      for (const w of werte) el.push(w[0] === '+' ? `el+:${m}=${w.slice(1)}` : w[0] === '-' ? `el-:${m}=${w.slice(1)}` : `el:${m}=${w}`);
    out[b.kennung] = { m: methodenmerkmaleFuerWerte(b), el, reichweite: b.reichweite, lernfunktion: b.lernfunktion };
  }
  fs.writeFileSync(String(opt.merkmale), JSON.stringify(out));
  console.log('Merkmale', Object.keys(out).length);
  process.exit(0);
}

const SATZ = String(opt.satz ?? 'train');
const abz = Number(opt.abz ?? 0);
const nz = opt.nz ? Number(opt.nz) : undefined;
const { teilen, planen, anfrage, weg, setzeZeit } = await import('../messen_teile.mts');
const DAUER: Record<string, number> = json(dauerDatei);
const zeitVon = (fall: string) => { const m = DAUER[fall]; return m != null && m >= 1 && m <= 20000 ? Math.round(m) : undefined; };
const G = globalThis as any;
let spur: any[] = [];
G.__fmtVerlust = (x: any) => spur.push(x);
G.__fmtLehr = true;
schrittwahl.leitmethode = 'aus';
const liste: string[] = json(String(opt.faelle));
const out: string[] = [];
const einmal = (m: any, c: any, fall: string) => {
  setzeZeit(zeitVon(fall));
  planen(m, c); // abgelehnte Werte entfernen (wie messen_teile)
  spur = [];
  const r: any = m.zuordnen(anfrage(c));
  const schrittplan: [string, string][] = (r.schritte || []).map((s: any) => [s.schritt, s.baustein]);
  const je = new Map<string, any>();
  for (const x of spur) if (schrittplan.some(([s, k]) => s === x.s && k === x.gewaehlt)) je.set(x.s, x);
  return {
    schrittplan,
    schritte: schrittplan.map(([s, k], i) => ({ nr: i + 1, s, gewaehlt: k, lehr: je.get(s)?.lehr ?? null, platz: je.get(s)?.platz ?? null }))
  };
};
if (SATZ === 'wlo') {
  for (let f = 0; f < 5; f++) {
    const d = { ...D, methodenwerte: json(path.join(ordner, `werte-${f}.json`)), elementwahl: elementwahlAus(em, json(path.join(ordner, `elementgewichte-${f}.json`))) };
    const m = createMatcher(d, createValidator(d));
    const nur = new Set(liste);
    for (const c of zeilen(path.join(ordner, `faelle-${f}.jsonl`))) {
      if (!nur.has(c.fall) || zeitVon(c.fall) == null) continue;
      out.push(JSON.stringify({ fall: c.fall, satz: 'wlo', falte: f, zeit: zeitVon(c.fall), ...einmal(m, c, c.fall) }));
    }
  }
} else {
  const m = createMatcher(D, createValidator(D));
  const alle = zeilen(path.join(daten, SATZ === 'zurueck' ? 'faelle-zurueck.jsonl' : 'faelle.jsonl'));
  const je = new Map(alle.map((f) => [f.fall, f]));
  let i = 0;
  for (const k of liste.slice(abz, abz + (nz ?? 1e9))) {
    const f = je.get(k);
    if (!f || zeitVon(k) == null) continue;
    out.push(JSON.stringify({ fall: k, satz: SATZ, zeit: zeitVon(k), ...einmal(m, teilen(f.m), k) }));
    if (++i % 200 === 0) console.log(i);
  }
}
fs.writeFileSync(aus, out.join('\n') + '\n');
console.log('fertig', out.length, JSON.stringify(Object.fromEntries(weg)));
