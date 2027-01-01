/**
 * L5b (mit --l5b=<quellen.jsonl> --faelle=<auswahl.json>): statt der drei besten die Methoden des Vergleichsplans je Fall,
 * nur Variante „aus“, an den 300 Fällen von L3 (WLO in ihren Falten, zurückgehaltene Abläufe).
 *
 * L4, Verbleib der besten Methoden (leitmethode/PLAN.md, Nachtrag 1.1.2027): Wo bleiben die drei Methoden mit dem höchsten
 * Stundenwert im Katalog (Methodenwert + Elementteil, ohne Großformen), wenn sie nicht im Plan stehen? Nur Fälle mit
 * bekannter Dauer, Varianten „aus“ und eine Leitmethode (Standard erste-10). Braucht den lokalen Messpunkt in zuordnung.ts
 * (globalThis.__fmtVerlust, __fmtTop, __fmtLeitSpur), der nicht zur App gehört.
 *
 *   npx tsx scripts/methodenwahl/schrittwahl/leitmethode/l4_verbleib.mts <falten-a2> <daten> <dauer.json> <aus.jsonl>
 *     [--satz=wlo,train] [--train=<stichprobe.json>] [--leit=erste-10] [--abz=0] [--nz=…]
 * --ohnedauer (nur WLO): auch Fälle ohne bekannte Dauer (die App plant dann mit 45 Minuten).
 *
 * Ausgabe je Fall und Variante: satz, fall, gruppe, d2, v, zeit, ziele (verwendete Einzelmethoden), top (Kennung, Wert),
 * plan, schrittplan (Schritt und Methode des zurückgegebenen Plans), schritte (Messpunkte aller Planungsversuche), leit.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createMatcher, createValidator, elementwahlAus, type FmtData } from '../../../../packages/fmt-core/src/index.js';
import { loadFmtData } from '../../../../packages/fmt-core/src/load-data.js';
import { schrittwahl } from '../../../../packages/fmt-core/src/zuordnung.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..', '..', '..');
const zeilen = (p: string) => fs.readFileSync(p, 'utf8').split('\n').filter(Boolean).map((z) => JSON.parse(z));
const json = (p: string) => JSON.parse(fs.readFileSync(p, 'utf8'));
const argv = process.argv.slice(2);
const opt = Object.fromEntries(argv.filter((a) => a.startsWith('--')).map((a) => a.slice(2).split('=')));
const [ordner, daten, dauerDatei, aus] = argv.filter((a) => !a.startsWith('--'));
const SAETZE = (opt.satz ?? 'wlo,train').split(',');
const LEIT = String(opt.leit ?? 'erste-10');
const abz = Number(opt.abz ?? 0);
const nz = opt.nz ? Number(opt.nz) : undefined;
const { teilen, planen, weg, setzeZeit } = await import('../messen_teile.mts');
const DAUER: Record<string, number> = json(dauerDatei);
const zeitVon = (fall: string) => { const m = DAUER[fall]; return m != null && m >= 1 && m <= 20000 ? Math.round(m) : undefined; };
const D = loadFmtData(path.join(ROOT, 'data')) as FmtData;
const istGross = new Set(D.bausteine.filter((b) => ['r3', 'r4'].includes(b.reichweite) && b.eintragsart !== 'hilfe').map((b) => b.kennung));
const em = json(path.join(ROOT, 'data/elementmerkmale.json'));
const G = globalThis as any;
let spur: any[] = [];
G.__fmtVerlust = (x: any) => spur.push(x);
G.__fmtTop = 3;
const zeilenAus: string[] = [];
const setze = (v: string) => {
  const [art, k] = v.split('-');
  schrittwahl.leitmethode = art as any;
  if (k) schrittwahl.leitAnzahl = Number(k);
};
// planen() aus messen_teile gibt nur den Plan; für den Schrittplan wird die Anfrage hier ein zweites Mal geplant.
const { anfrage } = await import('../messen_teile.mts');
const einmal = (m: any, c: any, ziele: string[], v: string, fall: string) => {
  setze(v);
  setzeZeit(zeitVon(fall));
  G.__fmtZiel = new Set(ziele);
  planen(m, c); // abgelehnte Werte entfernen (wie messen_teile)
  spur = [];
  // L5b: feste Liste statt der besten (der Messpunkt rechnet sie dann nicht neu)
  G.__fmtTopListe = L5B ? (L5B.get(fall) ?? []).map((k) => ({ k, w: null })) : null;
  const leit: any[] = [];
  G.__fmtLeitSpur = v === 'aus' ? undefined : leit;
  const r: any = m.zuordnen(anfrage(c));
  G.__fmtLeitSpur = undefined;
  const plan = (r.arrangement?.ablauf?.teile || []).filter((t: any) => t.baustein).map((t: any) => t.baustein as string);
  return { plan, schrittplan: (r.schritte || []).map((s: any) => [s.schritt, s.baustein]), top: G.__fmtTopListe, schritte: spur, leit };
};
const L5B: Map<string, string[]> | null = opt.l5b
  ? new Map(zeilen(String(opt.l5b)).map((q: any) => [q.fall, [...new Set((q.schritte as any[]).map((x) => x.opus).filter(Boolean))] as string[]]))
  : null;
const VARIANTEN = L5B ? ['aus'] : ['aus', LEIT];
if (SAETZE.includes('wlo')) {
  const d2 = new Set(zeilen(path.join(daten, 'faelle-wlo.jsonl')).filter((d) => d.d2).map((d) => d.fall));
  for (let f = 0; f < 5; f++) {
    const d = { ...D, methodenwerte: { merkmalFaktoren: D.methodenwerte?.merkmalFaktoren, ...json(path.join(ordner, `werte-${f}.json`)) }, elementwahl: elementwahlAus(em, json(path.join(ordner, `elementgewichte-${f}.json`))) };
    const m = createMatcher(d, createValidator(d));
    for (const c of zeilen(path.join(ordner, `faelle-${f}.jsonl`))) {
      if (zeitVon(c.fall) == null && !('ohnedauer' in opt)) continue;
      if (L5B && !L5B.has(c.fall)) continue;
      const ziele = (c.methoden as string[]).filter((k) => !istGross.has(k));
      for (const v of VARIANTEN)
        zeilenAus.push(JSON.stringify({ satz: 'wlo', fall: c.fall, gruppe: c.gruppe, d2: d2.has(c.fall), v, zeit: zeitVon(c.fall), ziele, ...einmal(m, c, ziele, v, c.fall) }));
    }
    console.log('WLO Falte', f);
  }
}
if (SAETZE.includes('train')) {
  const m = createMatcher(D, createValidator(D));
  const alle = zeilen(path.join(daten, L5B ? 'faelle-zurueck.jsonl' : 'faelle.jsonl'));
  const je = new Map(alle.map((f) => [f.fall, f]));
  const wahl = L5B ? alle.filter((f) => L5B.has(f.fall)) : (json(String(opt.train)) as string[]).slice(abz, abz + (nz ?? 1e9)).map((k) => je.get(k));
  for (const f of wahl) {
    if (zeitVon(f.fall) == null) continue;
    const ziele: string[] = f.verwendet ?? [];
    const c = teilen(f.m);
    for (const v of VARIANTEN)
      zeilenAus.push(JSON.stringify({ satz: L5B ? 'zurueck' : 'train', fall: f.fall, gruppe: f.fall, d2: false, v, zeit: zeitVon(f.fall), ziele, ...einmal(m, c, ziele, v, f.fall) }));
  }
}
fs.writeFileSync(aus, zeilenAus.join('\n') + '\n');
console.log('fertig', zeilenAus.length, JSON.stringify(Object.fromEntries(weg)));
