/**
 * Kandidaten je Phase für die Nachbewertung (Plan: evaluation/methodenwahl/nachbewertung/PLAN.md).
 *
 *   npx tsx scripts/methodenwahl/nachbewertung/kandidaten.mts <faelle.jsonl> <kandidaten.jsonl> [--oben=8] [--seed=42]
 *
 * Eingabe je Zeile (ohne Texte): fall, m {Kopf: [Werte]} mit allen gelesenen Köpfen, phasen [{nr, funktion|null, verwendet?}], verwendet [Kennungen].
 * Hat eine Phase ein eigenes Feld verwendet, gelten dort nur diese Methoden als verwendet, sonst die des ganzen Falls.
 * Ein WLO-Beitrag hat eine Phase nr 0 ohne Funktion. Je Phase: die verwendeten Methoden des Falls, die ersten --oben Methoden der App
 * (Methodenwert mit allen Köpfen und Fach wie tabellenStunde, Phasenwert der Phasenfunktion, Elementteil) und eine zufällige
 * Katalogmethode als Kontrolle, gemischt. Ohne Phasenfunktion zählt kein Phasenwert; WLO-Beiträge bekommen --oben plus zwei.
 * Ausgabe je Zeile: fall, kandidaten {Kennung: „Name – kurz“}, phasen [{nr, k: [Kennungen]}], kontrolle {nr: Kennung}.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..', '..');
const imp = (p: string) => import(pathToFileURL(path.join(ROOT, 'packages/fmt-core/src', p)).href);
const { loadFmtData } = await imp('load-data.ts');
const { elementteil, stundenwerte } = await imp('elementgewichte.ts');
const { methodenwert, phasenwert, stundeFuerWerte } = await imp('methodenwerte.ts');

const argv = process.argv.slice(2);
const schalter = Object.fromEntries(argv.filter((a) => a.startsWith('--')).map((a) => a.slice(2).split('=')));
const [eingang, aus] = argv.filter((a) => !a.startsWith('--'));
const OBEN = Number(schalter.oben ?? 8);
const D: any = loadFmtData(path.join(ROOT, 'data'));
const methoden: any[] = D.bausteine.filter((b: any) => b.eintragsart !== 'hilfe');
const kennungen = new Set(methoden.map((b) => b.kennung));
const ew = D.elementwahl;

/** Wiederholbarer Zufall (mulberry32) je Fall. */
function zufall(text: string) {
  let s = Number(schalter.seed ?? 42);
  for (const c of text) s = (Math.imul(s ^ c.charCodeAt(0), 2654435761) >>> 0);
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
function mische<T>(xs: T[], r: () => number): T[] {
  const a = [...xs];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(r() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}
/** Verteilung je Kopf wie in der App: jeder genannte Wert mit gleichem Anteil. */
function verteilung(m: Record<string, string[]>) {
  return Object.fromEntries(Object.entries(m).filter(([, ws]) => ws.length).map(([k, ws]) => [k, Object.fromEntries(ws.map((w) => [w, 1 / ws.length]))]));
}
const kurz = (b: any) => `${b.name} – ${String(b.kurzbeschreibung ?? "").slice(0, 160)}`;

const zeilen = fs.readFileSync(eingang, 'utf8').split('\n').filter(Boolean).map((z) => JSON.parse(z));
const out: string[] = [];
let ohneWertung = 0;
for (const f of zeilen) {
  const m: Record<string, string[]> = f.m;
  const angaben = Object.fromEntries(Object.entries(m).map(([k, ws]) => [k, ws[0]]));
  const es = stundenwerte(Object.fromEntries(Object.entries(m).filter(([k]) => k !== 'kette' && k !== 'fach')), {});
  const stunde = stundeFuerWerte(angaben, m.kette?.[0] ?? '', m.fach ? { ...es, fach: verteilung({ fach: m.fach }).fach } : es);
  if (!stunde) ohneWertung++;
  const grund = methoden.map((b) => (stunde ? methodenwert(D.methodenwerte, stunde, b) : 0) + elementteil(ew.gewichte, ew.profile[b.kennung], es));
  const r = zufall(f.fall);
  const imFall = (f.verwendet as string[]).filter((k) => kennungen.has(k));
  const phasen: any[] = [];
  const kontrolle: Record<string, string> = {};
  const alle = new Set<string>();
  for (const p of f.phasen) {
    const fn = p.funktion ? [p.funktion] : [];
    const verwendet = Array.isArray(p.verwendet) ? (p.verwendet as string[]).filter((k) => kennungen.has(k)) : imFall;
    const n = p.nr === 0 ? OBEN + 2 : OBEN;
    const rang = methoden.map((b, i) => ({ k: b.kennung, w: grund[i] + phasenwert(D.methodenwerte, fn, b.kennung) }))
      .sort((a, b) => b.w - a.w || (a.k < b.k ? -1 : 1));
    const k = new Set<string>(verwendet);
    for (const x of rang) {
      if (k.size >= verwendet.length + n) break;
      k.add(x.k);
    }
    const frei = methoden.filter((b) => !k.has(b.kennung));
    const ktr = frei[Math.floor(r() * frei.length)].kennung;
    k.add(ktr);
    kontrolle[p.nr] = ktr;
    const liste = mische([...k], r);
    liste.forEach((x) => alle.add(x));
    phasen.push({ nr: p.nr, k: liste });
  }
  const nachKennung = new Map(methoden.map((b) => [b.kennung, b]));
  out.push(JSON.stringify({ fall: f.fall, kandidaten: Object.fromEntries([...alle].sort().map((x) => [x, kurz(nachKennung.get(x))])), phasen, kontrolle }));
}
fs.writeFileSync(aus, out.join('\n') + '\n');
console.log(`${out.length} Fälle, ${ohneWertung} ohne Methodenwert (nur Elementteil und Phasenwert)`);
