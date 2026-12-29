/**
 * Wirkung jedes Merkmals in der App (Messplan docs/superpowers/plans/2026-12-29-einfluss-alle-merkmale.md): Mit den ausgelieferten Tabellen
 * (data/kettenwerte.json, ansatzwerte.json, methodenwerte.json, elementgewichte.json) wird je Fall jedes Merkmal einzeln weggelassen.
 *
 *   npx tsx scripts/einfluss/alle_merkmale_app.mts <app.jsonl aus alle_faelle.py> <grossformen.json> <ausgabe.json>
 *
 * Kette: Wahl von werteKette, Ansatz: die ersten zwei von rangNachWerten, beide mit ihrem Elementteil (arten.kette, arten.ansatz) wie in der App. Einzelmethoden und Großformen: Rang nach Methodenwert plus
 * Elementteil unter allen Methoden (ohne Suche und Phasen der Kettenschritte), die ersten fünf bzw. drei. Gemessen je Merkmal: wie oft die
 * erste Wahl wechselt und wie sich die Trefferquote ändert (gepaart, 95-%-Bereich über 2.000 Ziehungen der Fälle bzw. Anbieter).
 */
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const imp = (p: string) => import(pathToFileURL(path.join(ROOT, 'packages/fmt-core/src', p)).href);
const { loadFmtData } = await imp('load-data.ts');
const { merkmale, rangNachWerten, werteKette } = await imp('kettenwerte.ts');
const { elementteil, merkmalAmElement, stundenwerte } = await imp('elementgewichte.ts');
const { methodenmerkmaleFuerWerte, methodenwert, stundeFuerWerte } = await imp('methodenwerte.ts');
const { holm, mcnemar } = await import(pathToFileURL(path.join(path.dirname(fileURLToPath(import.meta.url)), 'statistik.mts')).href);
/** Gruppen, die zusammen weggelassen werden (wie bericht_alle.py); alle übrigen Merkmale bilden „weitere Merkmale“. */
const GRUPPEN: Record<string, string[]> = {
  'Kern der Stunde (7)': ['ausgangspunkt', 'arbeitsgegenstand', 'hauptarbeitsform', 'stundenprodukt', 'stundenfunktion', 'sozialform', 'vorlauf'],
  'Ziel (2)': ['zielart', 'handlung'],
  'Rahmen': ['bildungsstufe', 'fach', 'fachbereich', 'planungsprofil'],
  'Kette': ['kette', 'ablaufkette'],
  'Ansatz (gelesen)': ['ansatz']
};
const benannt = new Set(Object.values(GRUPPEN).flat());

type Fall = { fall: string; gruppe?: string; art: 'kette' | 'ansatz' | 'methoden'; m: Record<string, string[]>; ok: string[] };
const [eingang, grossDatei, aus] = process.argv.slice(2);
const D: any = loadFmtData(path.join(ROOT, 'data'));
const faelle: Fall[] = fs.readFileSync(eingang, 'utf8').split('\n').filter(Boolean).map((z) => JSON.parse(z));
const gross = new Set<string>(JSON.parse(fs.readFileSync(grossDatei, 'utf8')));
const methoden = D.bausteine.filter((b: any) => b.eintragsart !== 'hilfe');
const ew = D.elementwahl;
const einzelIx = methoden.map((_: any, i: number) => i).filter((i: number) => !gross.has(methoden[i].kennung));
const grossIx = methoden.map((_: any, i: number) => i).filter((i: number) => gross.has(methoden[i].kennung));
const kennungen = new Set<string>(methoden.map((b: any) => b.kennung));
const mm: string[][] = methoden.map(methodenmerkmaleFuerWerte);
/** Methodentabelle und Elementgewichte mit ihren Zwischenwerten; mit FALTEN=<Ordner> je Falte die ohne ihre Fälle gelernten (werte-i.json, elementgewichte-i.json). */
type Tafel = { t: any; gew: Record<string, [number, number]>; grund: Float64Array; eintraege: Map<string, Float64Array | null>; elemente: Map<string, Float64Array> };
const tafel = (t: any, gew: Record<string, [number, number]>): Tafel => ({
  t, gew, grund: Float64Array.from(methoden, (b: any) => t.grund[b.kennung] ?? t.grundNeu), eintraege: new Map(), elemente: new Map()
});
const ausgeliefert = tafel(D.methodenwerte, ew.gewichte);
const falteVon = new Map<string, Tafel>();
if (process.env.FALTEN) {
  const lies = (n: string) => JSON.parse(fs.readFileSync(path.join(process.env.FALTEN!, n), 'utf8'));
  for (let i = 0; i < 5; i++) {
    const x = tafel(lies(`werte-${i}.json`), lies(`elementgewichte-${i}.json`).arten.methode);
    for (const z of fs.readFileSync(path.join(process.env.FALTEN, `faelle-${i}.jsonl`), 'utf8').split('\n').filter(Boolean)) falteVon.set(JSON.parse(z).fall, x);
  }
}
/** Je Eintrag „feld=wert“ der Tabelle: Beitrag zu jeder Methode bei Gewicht 1 (wie methodenwert). */
function eintragVektor(T: Tafel, k: string): Float64Array | null {
  if (!T.eintraege.has(k)) {
    const zeile = T.t.gewichte[k];
    T.eintraege.set(k, zeile ? Float64Array.from(mm, (ms) => ms.reduce((a, m) => a + (zeile[m] ?? 0), 0)) : null);
  }
  return T.eintraege.get(k)!;
}
/** Je Elementmerkmal und Werten der Stunde: Elementteil jeder Methode (wie elementteil, ein Merkmal). */
function elementVektor(T: Tafel, j: string, werte: Record<string, number>): Float64Array {
  const schluessel = j + JSON.stringify(Object.entries(werte).sort());
  if (!T.elemente.has(schluessel)) {
    const g = T.gew[j] ? { [j]: T.gew[j] } : {};
    T.elemente.set(schluessel, Float64Array.from(methoden, (b: any) => elementteil(g, ew.profile[b.kennung], { [j]: werte })));
  }
  return T.elemente.get(schluessel)!;
}
let aufrufe = 0;
const istMerkmal = (k: string) => Object.hasOwn(ew.merkmale, merkmalAmElement(k));

const verteilung = (m: Record<string, string[]>) =>
  Object.fromEntries(Object.entries(m).map(([k, ws]) => [k, Object.fromEntries(ws.map((w) => [w, 1 / ws.length]))]));

/** Elementteil einer Kette oder eines Ansatzes wie in zuordnung.ts (elementStunde): nur die Merkmale, die es an den Elementen gibt. */
function zusatz(art: { gewichte: Record<string, [number, number]>; profile: Record<string, any> }, id: string, m: Record<string, string[]>) {
  const es = stundenwerte({}, Object.fromEntries(Object.entries(verteilung(m)).filter(([k]) => istMerkmal(k))));
  return { wert: elementteil(art.gewichte, art.profile[id], es), gruende: [] };
}

/** Erste Wahlen und Treffer eines Falls; null, wenn die App ohne Wertung wählt. */
function wahl(f: Fall, m: Record<string, string[]>): Record<string, { erste: string; treffer: number | null }> | null {
  if (f.art === 'kette') {
    const w = werteKette(D.kettenwerte, {}, () => true, verteilung(m), ew.kette && ((id: string) => zusatz(ew.kette, id, m)));
    return w ? { kette: { erste: w.kette, treffer: Number(f.ok.includes(w.kette)) } } : null;
  }
  if (f.art === 'ansatz') {
    const ids = rangNachWerten(D.ansatzwerte, merkmale({}, verteilung(m)), () => true,
      ew.ansatz && ((i: number) => zusatz(ew.ansatz, D.ansatzwerte.ansaetze[i].id.replace(/^approach\./, ''), m))).slice(0, 2).map((r: any) => D.ansatzwerte.ansaetze[r.i].id.replace(/^approach\./, ''));
    return { ansatz: { erste: ids[0], treffer: Number(ids.some((x: string) => f.ok.includes(x))) } };
  }
  const angaben = Object.fromEntries(Object.entries(m).map(([k, ws]) => [k, ws[0]]));
  const es = stundenwerte(Object.fromEntries(Object.entries(m).filter(([k]) => k !== 'kette' && istMerkmal(k))), {});
  // Wie tabellenStunde in zuordnung.ts: das Fach geht nur in die Tabelle.
  const stunde = stundeFuerWerte(angaben, m.kette?.[0] ?? '', m.fach ? { ...es, fach: verteilung({ fach: m.fach }).fach } : es);
  if (!stunde) return null;
  const T = falteVon.get(f.fall) ?? ausgeliefert;
  if (process.env.FALTEN && T === ausgeliefert) return null;
  const wert = new Float64Array(T.grund);
  for (const x of stunde) {
    const [k, g] = typeof x === 'string' ? [x, 1] : x;
    const v = eintragVektor(T, k);
    if (v) for (let i = 0; i < wert.length; i++) wert[i] += g * v[i];
  }
  for (const [j, werte] of Object.entries<Record<string, number>>(es)) {
    const v = elementVektor(T, j, werte);
    for (let i = 0; i < wert.length; i++) wert[i] += v[i];
  }
  if (aufrufe++ % 250 === 0) {
    methoden.forEach((b: any, i: number) => {
      const w = methodenwert(T.t, stunde, b) + elementteil(T.gew, ew.profile[b.kennung], es);
      if (Math.abs(w - wert[i]) > 1e-9) throw new Error(`Abweichung ${b.kennung}: ${w} gegen ${wert[i]}`);
    });
  }
  const out: Record<string, { erste: string; treffer: number | null }> = {};
  for (const [name, ix, n] of [['einzel', einzelIx, 5], ['gross', grossIx, 3]] as const) {
    const r = [...ix].sort((a, b) => wert[b] - wert[a] || a - b);
    const oben = new Set(r.slice(0, n).map((i) => methoden[i].kennung));
    const gesucht = f.ok.filter((k) => (name === 'gross') === gross.has(k) && kennungen.has(k));
    out[name] = { erste: methoden[r[0]].kennung, treffer: gesucht.length ? gesucht.filter((k) => oben.has(k)).length / gesucht.length : null };
  }
  return out;
}

/** mulberry32, Seed 42: gleichmäßig in [0, 1) (eine Rechnung mit Gleitkomma-Produkten verliert Stellen). */
let s = 42;
const zufall = () => {
  s = (s + 0x6d2b79f5) | 0;
  let t = Math.imul(s ^ (s >>> 15), 1 | s);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
/** Mittel und 95-%-Bereich über Ziehungen der Gruppen (Summe je Gruppe / Zahl je Gruppe). */
function bereich(werte: number[], gruppen: string[]): [number, number, number] {
  const ix = new Map<string, number>();
  gruppen.forEach((g) => ix.has(g) || ix.set(g, ix.size));
  const S = new Array(ix.size).fill(0);
  const N = new Array(ix.size).fill(0);
  werte.forEach((w, i) => { const j = ix.get(gruppen[i])!; S[j] += w; N[j] += 1; });
  const z: number[] = [];
  for (let r = 0; r < 2000; r++) {
    let a = 0;
    let b = 0;
    for (let k = 0; k < ix.size; k++) { const j = Math.floor(zufall() * ix.size); a += S[j]; b += N[j]; }
    z.push(a / b);
  }
  z.sort((x, y) => x - y);
  const r2 = (x: number) => Math.round(1000 * x) / 10;
  return [r2(werte.reduce((x, y) => x + y, 0) / werte.length), r2(z[50]), r2(z[1949])];
}

const ergebnis: Record<string, any> = {};
const roh: Record<string, Record<string, { wechsel: number[]; diff: number[]; gruppen: string[] }>> = {};
const basis: Record<string, { treffer: number[]; gruppen: string[]; faelle: number }> = {};
for (const f of faelle) {
  const b = wahl(f, f.m);
  if (!b) continue;
  const g = f.gruppe ?? f.fall;
  for (const [ziel, x] of Object.entries(b)) {
    basis[ziel] ??= { treffer: [], gruppen: [], faelle: 0 };
    basis[ziel].faelle += 1;
    if (x.treffer !== null) { basis[ziel].treffer.push(x.treffer); basis[ziel].gruppen.push(g); }
  }
  // FAELLE_AUS=<datei>: Treffer je Fall für gepaarte Vergleiche (enthält Kennungen, nicht ins Repo).
  if (process.env.FAELLE_AUS) fs.appendFileSync(process.env.FAELLE_AUS, JSON.stringify({ fall: f.fall, gruppe: g, ...Object.fromEntries(Object.entries(b).map(([z, x]) => [z, x.treffer])) }) + '\n');
  if (process.env.NUR_BASIS) continue;
  const weglassen: Array<[string, string[]]> = [
    ...Object.keys(f.m).map((feld) => [feld, [feld]] as [string, string[]]),
    ...Object.entries(GRUPPEN).map(([g, fs]) => [`Gruppe: ${g}`, fs] as [string, string[]]),
    ['Gruppe: weitere Merkmale', Object.keys(f.m).filter((k) => !benannt.has(k))]
  ];
  for (const [feld, felder] of weglassen) {
    if (!felder.some((k) => k in f.m)) continue;
    const ohne = Object.fromEntries(Object.entries(f.m).filter(([k]) => !felder.includes(k)));
    const o = wahl(f, ohne);
    for (const [ziel, x] of Object.entries(b)) {
      const y = o?.[ziel];
      const r = ((roh[ziel] ??= {})[feld] ??= { wechsel: [], diff: [], gruppen: [] });
      r.wechsel.push(Number(!y || y.erste !== x.erste));
      if (x.treffer !== null) { r.diff.push((y?.treffer ?? 0) - x.treffer); r.gruppen.push(g); }
    }
  }
}
for (const [ziel, felder] of Object.entries(roh)) {
  const n = basis[ziel].faelle;
  // Gepaarter Vorzeichentest je Merkmal (bei Treffern 0/1 der exakte McNemar-Test), Holm-korrigiert über die Merkmale eines Ziels
  // und getrennt über die Gruppen. Er rechnet je Fall, nicht je Anbieter; der Bereich der Ziehungen berücksichtigt die Anbieter.
  const p = Object.fromEntries(Object.entries(felder).map(([feld, r]) => [feld, mcnemar(r.diff.filter((d) => d < 0).length, r.diff.filter((d) => d > 0).length)]));
  const teil = (gr: boolean) => Object.fromEntries(Object.entries(p).filter(([k]) => k.startsWith('Gruppe: ') === gr));
  const ph = { ...holm(teil(false)), ...holm(teil(true)) };
  ergebnis[ziel] = {
    faelle: n,
    treffer: bereich(basis[ziel].treffer, basis[ziel].gruppen),
    merkmale: Object.fromEntries(
      Object.entries(felder)
        .map(([feld, r]) => [feld, { belegt: Math.round((1000 * r.wechsel.length) / n) / 10, wechsel: Math.round((1000 * r.wechsel.reduce((a, b) => a + b, 0)) / n) / 10, treffer: bereich(r.diff, r.gruppen),
          schlechter: r.diff.filter((d) => d < 0).length, besser: r.diff.filter((d) => d > 0).length, p: p[feld], p_holm: ph[feld] }] as const)
        .sort((a, b) => b[1].wechsel - a[1].wechsel)
    )
  };
}
const hash = (p: string) => crypto.createHash('sha256').update(fs.readFileSync(p)).digest('hex');
fs.writeFileSync(
  aus,
  JSON.stringify({ stand: '2026-12-29', messplan: 'docs/superpowers/plans/2026-12-29-einfluss-alle-merkmale.md', pruefsumme: hash(eingang),
    hinweis: 'wechsel: Anteil aller Fälle in Prozent, in denen die erste Wahl ohne das Merkmal anders ausfällt (Fälle ohne das Merkmal zählen als 0); treffer: Änderung der Trefferquote in Prozentpunkten [Wert, 2,5 %, 97,5 %]',
    test: 'p: zweiseitiger exakter Vorzeichentest je Fall (McNemar bei Treffern 0/1) über schlechter (Treffer nur mit dem Merkmal) und besser; p_holm: Holm-korrigiert über die Merkmale eines Ziels, getrennt über die Gruppen. Gruppe: alle Merkmale der Gruppe zugleich weggelassen.',
    seed: 42, ziehungen: 2000, software: { node: process.version },
    tabellen: process.env.FALTEN ? 'Methoden je Falte ohne ihre Fälle gelernt (fünf Falten nach Anbieter); Kette und Ansatz ausgeliefert' : 'ausgeliefert (data/)',
    ziele: ergebnis }, null, 1) + '\n'
);
