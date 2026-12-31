/**
 * Stundenwert jeder Methode je Fall, wie die App ihn rechnet (methodenwert + elementteil, wie scripts/einfluss/alle_merkmale_app.mts),
 * für A und B des Messplans evaluation/methodenwahl/verbesserung/PLAN.md.
 *
 *   npx tsx scripts/methodenwahl/verbesserung/werte_je_fall.mts <faelle.jsonl {fall, m, kand?}> <ausgabe.jsonl> <tafel>
 *
 * tafel: „data“ (ausgeliefert), ein Ordner mit methodenwerte.json und elementgewichte-methode.json, oder „falten:<ordner>“
 * (werte-i.json, elementgewichte-i.json, faelle-i.jsonl aus einfluss_nb.py falten; jeder Fall mit der Tabelle ohne ihn).
 * Ausgabe je Fall: {fall, w: {kennung: wert}} für kand, sonst für alle Methoden, und ohne_grund: Methoden ohne eigenen Grundwert.
 * Fälle mit weniger als drei Stundenmerkmalen bekommen w = null (die App wertet dann nicht).
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..', '..');
const imp = (p: string) => import(pathToFileURL(path.join(ROOT, 'packages/fmt-core/src', p)).href);
const { loadFmtData } = await imp('load-data.ts');
const { elementteil, merkmalAmElement, stundenwerte } = await imp('elementgewichte.ts');
const { methodenmerkmaleFuerWerte, stundeFuerWerte } = await imp('methodenwerte.ts');

const [eingang, ausgabe, tafelArg] = process.argv.slice(2);
const D: any = loadFmtData(path.join(ROOT, 'data'));
const ew = D.elementwahl;
const methoden = D.bausteine.filter((b: any) => b.eintragsart !== 'hilfe');
const ix = new Map<string, number>(methoden.map((b: any, i: number) => [b.kennung, i]));
const mm: string[][] = methoden.map(methodenmerkmaleFuerWerte);
const lies = (p: string) => JSON.parse(fs.readFileSync(p, 'utf8'));
const zeilen = (p: string) => fs.readFileSync(p, 'utf8').split('\n').filter(Boolean).map((z) => JSON.parse(z));

type Tafel = { t: any; gew: Record<string, [number, number]>; grund: Float64Array; ein: Map<string, Float64Array | null>; el: Map<string, Float64Array> };
const tafel = (t: any, gew: Record<string, [number, number]>): Tafel => ({
  t, gew, grund: Float64Array.from(methoden, (b: any) => t.grund[b.kennung] ?? t.grundNeu), ein: new Map(), el: new Map()
});
const vonFall = new Map<string, Tafel>();
let fest: Tafel | null = null;
if (tafelArg === 'data') fest = tafel(D.methodenwerte, ew.gewichte);
else if (tafelArg.startsWith('falten:')) {
  const o = tafelArg.slice(7);
  for (let i = 0; i < 5; i++) {
    const x = tafel(lies(path.join(o, `werte-${i}.json`)), lies(path.join(o, `elementgewichte-${i}.json`)).arten.methode);
    for (const z of zeilen(path.join(o, `faelle-${i}.jsonl`))) vonFall.set(z.fall, x);
  }
} else fest = tafel(lies(path.join(tafelArg, 'methodenwerte.json')), lies(path.join(tafelArg, 'elementgewichte-methode.json')));

function eintrag(T: Tafel, k: string) {
  if (!T.ein.has(k)) {
    const zeile = T.t.gewichte[k];
    T.ein.set(k, zeile ? Float64Array.from(mm, (ms) => ms.reduce((a, m) => a + (zeile[m] ?? 0), 0)) : null);
  }
  return T.ein.get(k)!;
}
function element(T: Tafel, j: string, werte: Record<string, number>) {
  const s = j + JSON.stringify(Object.entries(werte).sort());
  if (!T.el.has(s)) {
    const g = T.gew[j] ? { [j]: T.gew[j] } : {};
    T.el.set(s, Float64Array.from(methoden, (b: any) => elementteil(g, ew.profile[b.kennung], { [j]: werte })));
  }
  return T.el.get(s)!;
}
const istMerkmal = (k: string) => Object.hasOwn(ew.merkmale, merkmalAmElement(k));
const verteilung = (m: Record<string, string[]>) => Object.fromEntries(Object.entries(m).map(([k, ws]) => [k, Object.fromEntries(ws.map((w) => [w, 1 / ws.length]))]));

const out: string[] = [];
let ohne = 0;
for (const f of zeilen(eingang)) {
  const T = fest ?? vonFall.get(f.fall);
  if (!T) continue;
  const m: Record<string, string[]> = f.m;
  const angaben = Object.fromEntries(Object.entries(m).map(([k, ws]) => [k, ws[0]]));
  const es = stundenwerte(Object.fromEntries(Object.entries(m).filter(([k]) => k !== 'kette' && istMerkmal(k))), {});
  const stunde = stundeFuerWerte(angaben, m.kette?.[0] ?? '', m.fach ? { ...es, fach: verteilung({ fach: m.fach }).fach } : es);
  const kand: string[] = f.kand ?? methoden.map((b: any) => b.kennung);
  if (!stunde) {
    ohne++;
    out.push(JSON.stringify({ fall: f.fall, w: null }));
    continue;
  }
  const wert = new Float64Array(T.grund);
  for (const x of stunde) {
    const [k, g] = typeof x === 'string' ? [x, 1] : x;
    const v = eintrag(T, k);
    if (v) for (let i = 0; i < wert.length; i++) wert[i] += g * v[i];
  }
  for (const [j, werte] of Object.entries<Record<string, number>>(es)) {
    const v = element(T, j, werte);
    for (let i = 0; i < wert.length; i++) wert[i] += v[i];
  }
  const w: Record<string, number> = {};
  for (const k of kand) if (ix.has(k)) w[k] = Math.round(wert[ix.get(k)!] * 1e5) / 1e5;
  out.push(JSON.stringify({ fall: f.fall, w, ohne_grund: kand.filter((k) => ix.has(k) && T.t.grund[k] === undefined) }));
}
fs.writeFileSync(ausgabe, out.join('\n') + '\n');
console.log(`${out.length} Fälle, ohne Wertung ${ohne}`);
