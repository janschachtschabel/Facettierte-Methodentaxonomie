/**
 * PR 3, Aufgabe 6 – Gründe für die Abweichungen alt/neu der Engines, aus den Daten hergeleitet statt von Hand gesetzt.
 *
 * Je Abweichung der Aufnahme (scripts/fmt4/vergleich-engines.mts) ein Grund a–d mit Beleg:
 *   Methode, Merkmale: jede weggefallene/neue Aussage erklärt sich aus dem Baustein (Projektion des Bausteins vor FMT 4,
 *     main <alt-commit>, gegen heute) oder daraus, dass das Archiv den Lieferstand führte, den der Baustein schon vor FMT 4
 *     nicht mehr hatte (a); nur geänderter Status/Rolle bei gleichem Wert (b).
 *   Methode, Katalogvariante: Projektion des heutigen Bausteins statt der archivierten Variante (a); nur Reihenfolge (b);
 *     experiment:labor/:alltag → experiment (d).
 *   Suchfälle: Gegenprobe – die neue Engine mit den Katalogdaten des Archivs (operativ, Merkmale, Bausteine vor FMT 4)
 *     liefert alle Trefferlisten wie vorher; die Abweichung kommt also allein aus den Katalogdaten (a).
 *   Prüf-Fälle: aus der geänderten Katalogvariante der Methode (a), mit Beleg.
 * Was keiner Regel folgt, bleibt ohne Grund und wird ausgegeben (dann endet der Vergleich mit Exit 1).
 *
 * Aufruf: npx tsx scripts/fmt4/vergleich-gruende.mts <alt.json.gz> <gruende.json> [--archiv <ordner mit data/fmt3 und data/bausteine vor FMT 4>]
 */
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { loadFmt3Data } from '../../packages/fmt-core/src/fmt3/laden.js';
import { suchdatenAusFmt3 } from '../../packages/fmt-core/src/fmt3/suche-daten.js';
import { erstelleSuche } from '../../packages/fmt-core/src/fmt3/suche.js';
import { erstelleSuche32 } from '../../packages/fmt-core/src/fmt3/suche32.js';
import { merkmaleAusBaustein, projektion } from '../../packages/fmt-core/src/fmt3/aus-baustein.js';
import { kanonisch, methodeBild, sortiert, vergleiche, type Aufnahme } from '../../packages/fmt-core/src/fmt3/vergleich.js';
import { aufnehmen } from './vergleich-engines.mjs';

type Obj = Record<string, any>;
type Grund = { id: string; gruppe?: string; grund: 'a' | 'b' | 'c' | 'd'; beleg: string };
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const [altDatei, ausDatei] = process.argv.slice(2);
const opt = (n: string) => {
  const i = process.argv.indexOf(n);
  return i >= 0 ? process.argv[i + 1] : undefined;
};
const ALT_COMMIT = 'ce767c2';
const archivOrdner = opt('--archiv');
const ausGit = (rel: string): Obj | null => {
  if (archivOrdner) {
    const p = path.join(archivOrdner, rel);
    return fs.existsSync(p) ? JSON.parse(fs.readFileSync(p, 'utf8')) : null;
  }
  try {
    return JSON.parse(execFileSync('git', ['show', `${ALT_COMMIT}:${rel}`], { cwd: ROOT, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'], maxBuffer: 1 << 26 }));
  } catch {
    return null;
  }
};
const cache = new Map<string, Obj | null>();
const alt = (rel: string) => (cache.has(rel) ? cache.get(rel)! : (cache.set(rel, ausGit(rel)), cache.get(rel)!));
const altBaustein = (k: string) => alt(`data/bausteine/${k}.json`);
const archivMethode = (k: string) => alt(`data/fmt3/methoden/${k}.json`) ?? alt(`data/fmt3/ergaenzungen/methoden/${k}.json`);
const neuBaustein = (k: string) => {
  const p = path.join(ROOT, 'data', 'bausteine', `${k}.json`);
  return fs.existsSync(p) ? (JSON.parse(fs.readFileSync(p, 'utf8')) as Obj) : null;
};

const A: Aufnahme = JSON.parse(zlib.gunzipSync(fs.readFileSync(altDatei)).toString('utf8'));
const N = aufnehmen();
const abw = vergleiche(A, N);
const F3 = loadFmt3Data(path.join(ROOT, 'data'));
const gruende: Grund[] = [];
const ohne: string[] = [];

/* ---------- Methoden ---------- */
const sig = (s: string) => {
  const [m, , , w] = s.split('|');
  return `${m}|${w}`;
};
const merkmalSig = (b: Obj | null) => new Set(b ? (merkmaleAusBaustein(b, (f: string) => f).merkmale as Obj[]).map((a) => `${a.merkmal}|${kanonisch(a.wert)}`) : []);
const variante = (k: string, b: Obj | null) => (b ? Object.values(methodeBild({ kennung: k, merkmale: [], operativ: [projektion(k, b, [], [])] } as never).varianten)[0] : null) as Obj | null;
const alsListe = (x: unknown): unknown[] => (Array.isArray(x) ? x : x === undefined || x === null ? [] : [x]);
const menge = (x: unknown) => JSON.stringify(alsListe(x).map((y) => JSON.stringify(y)).sort());

for (const d of abw.filter((x) => x.art === 'methode')) {
  const k = d.id;
  const a = A.methoden[k];
  const n = N.methoden[k];
  if (d.pfad.startsWith('merkmale')) {
    const ak = a.merkmale.map(sig);
    const nk = n.merkmale.map(sig);
    const weg = ak.filter((x) => !nk.includes(x));
    const dazu = nk.filter((x) => !ak.includes(x));
    if (!weg.length && !dazu.length) {
      gruende.push({ id: k, grund: 'b', beleg: 'gleiche Werte, nur Status oder Rolle der Aussage (Quelle im Profil statt im Archiv)' });
      continue;
    }
    const bo = merkmalSig(altBaustein(k));
    const bn = merkmalSig(neuBaustein(k));
    const erkl = (x: string, r: 'weg' | 'dazu') => {
      if (r === 'weg' ? bo.has(x) && !bn.has(x) : bn.has(x) && !bo.has(x)) return 'Baustein seit FMT 4 geändert';
      if (r === 'weg' ? !bo.has(x) : bo.has(x)) return 'Archiv führte den Lieferstand, der Baustein schon vor FMT 4 nicht mehr';
      return null;
    };
    const teile = [...weg.map((x) => [x, erkl(x, 'weg'), '−'] as const), ...dazu.map((x) => [x, erkl(x, 'dazu'), '+'] as const)];
    const offen = teile.filter(([, e]) => !e);
    if (offen.length) ohne.push(`${k} merkmale: ${offen.map(([x, , r]) => `${r}${x}`).join('; ')}`);
    else gruende.push({ id: k, grund: 'a', beleg: [...new Set(teile.map(([x, e, r]) => `${r}${x.split('|')[0]} (${e})`))].join(', ') });
    continue;
  }
  if (d.pfad.startsWith('varianten')) {
    const av = a.varianten;
    const nv = n.varianten;
    if (Object.keys(av).sort().join() !== Object.keys(nv).sort().join()) {
      gruende.push({ id: k, grund: 'd', beleg: `Varianten ${Object.keys(av).join(', ')} → ${Object.keys(nv).join(', ')} (entfallene Pilotvarianten)` });
      continue;
    }
    const [vid] = Object.keys(nv);
    const x = av[vid];
    const y = nv[vid];
    const nurReihenfolge =
      menge(x.bedingungen) === menge(y.bedingungen) &&
      menge(x.handlungen) === menge(y.handlungen) &&
      Object.keys({ ...x.fakten, ...y.fakten }).every((f) => menge(x.fakten[f]) === menge(y.fakten[f]));
    if (nurReihenfolge) {
      gruende.push({ id: k, grund: 'b', beleg: 'gleiche Bedingungen, Handlungen und Faktwerte, nur andere Reihenfolge' });
      continue;
    }
    const po = variante(k, altBaustein(k));
    const pn = variante(k, neuBaustein(k));
    const belege: string[] = [];
    let ok = true;
    const pruefe = (art: string, alteWerte: string[], neueWerte: string[], projAlt: string[], projNeu: string[]) => {
      for (const w of alteWerte.filter((v) => !neueWerte.includes(v))) {
        if (projAlt.includes(w) && !projNeu.includes(w)) belege.push(`−${art} ${w} (Baustein seit FMT 4 geändert)`);
        else if (!projAlt.includes(w)) belege.push(`−${art} ${w} (nur im Archiv; heutige Angabe gilt)`);
        else (ok = false), ohne.push(`${k} ${art}: −${w}`);
      }
      for (const w of neueWerte.filter((v) => !alteWerte.includes(v))) belege.push(`+${art} ${w} (aus den heutigen Daten)`);
    };
    pruefe('Bedingung', x.bedingungen, y.bedingungen, po?.bedingungen ?? [], pn?.bedingungen ?? []);
    for (const f of new Set([...Object.keys(x.fakten), ...Object.keys(y.fakten)])) {
      const s = (v: unknown) => alsListe(v).map((z) => (typeof z === 'string' ? z : JSON.stringify(z)));
      pruefe(`Fakt ${f}`, s(x.fakten[f]), s(y.fakten[f]), s(po?.fakten[f]), s(pn?.fakten[f]));
    }
    if (menge(x.handlungen) !== menge(y.handlungen)) (ok = false), ohne.push(`${k} Handlungen geändert`);
    if (ok) gruende.push({ id: k, grund: 'a', beleg: belege.join('; ') || 'Reihenfolge und heutige Daten' });
    continue;
  }
  ohne.push(`${k} ${d.pfad}`);
}

/* ---------- Suchfälle: Gegenprobe mit den Katalogdaten des Archivs ---------- */
const W: Record<string, string> = JSON.parse(fs.readFileSync(path.join(ROOT, 'data', 'weiterleitungen.json'), 'utf8'));
const alteNamen: Record<string, string[]> = {};
for (const [aId, ziel] of Object.entries(W)) {
  const m = archivMethode(aId);
  if (m) (alteNamen[ziel] ??= []).push(m.name, ...(m.alternativnamen ?? []));
}
const Fa = {
  ...F3,
  methoden: F3.methoden.map((m) => {
    const ar = archivMethode(m.kennung);
    return ar ? { ...m, operativ: ar.operativ, merkmale: ar.merkmale, ...(alteNamen[m.kennung] ? { suchnamen: alteNamen[m.kennung] } : {}) } : m;
  })
};
const bAlt = (k: string) => altBaustein(k) ?? undefined;
const s30 = erstelleSuche(suchdatenAusFmt3(Fa as never, (k) => (bAlt(k) ?? {}) as never));
const s32 = erstelleSuche32(Fa as never, (k) => bAlt(k) as never);
const json = (x: unknown) => sortiert(JSON.parse(JSON.stringify(x ?? null)));
const gold = JSON.parse(zlib.gunzipSync(fs.readFileSync(path.join(ROOT, 'packages', 'fmt-core', 'test', 'fixtures', 'fmt3', 'suche_gold.json.gz'))).toString('utf8'));
const gegenprobe = new Map<string, unknown>();
gold.faelle.forEach((g: Obj, i: number) => gegenprobe.set(`suche30:${String(i + 1).padStart(3, '0')}:${g.eingabe.id}`, () => s30.beantworten(g.eingabe, 'streng', { paarform: true })));
const bsp = path.join(ROOT, 'packages', 'fmt-core', 'test', 'fixtures', 'fmt3', 'suche-beispiele');
for (const b of F3.beispiele) gegenprobe.set(`suche32:beispiel:${b.name}`, () => s32.sucheJson(b.eingabe as never, 'streng'));
for (const f of fs.readdirSync(bsp).filter((x) => x.endsWith('.eingabe.json')).sort())
  gegenprobe.set(`suche32:suche:${f.slice(0, -'.eingabe.json'.length)}`, () => s32.sucheJson(JSON.parse(fs.readFileSync(path.join(bsp, f), 'utf8')), 'streng'));
const ohneStand = (x: unknown) => {
  const o = JSON.parse(JSON.stringify(x)) as Obj;
  if (o?.katalogstand) delete o.katalogstand.sha256;
  return kanonisch(o);
};

for (const d of abw.filter((x) => x.art === 'fall')) {
  const f = gegenprobe.get(d.id) as (() => unknown) | undefined;
  if (f) {
    const probe = json(f());
    if (ohneStand(probe) === ohneStand(A.faelle[d.id].antwort))
      gruende.push({ id: d.id, gruppe: d.gruppe, grund: 'a', beleg: 'Gegenprobe: mit den Katalogdaten des Archivs liefert die neue Engine die alte Antwort; die Abweichung kommt aus den Katalogdaten' });
    else ohne.push(`${d.id}: Gegenprobe weicht ab`);
    continue;
  }
  if (d.id === 'teilgruppen:hoeren-tps') {
    const ist = (N.methoden.tps.varianten.tps as Obj).bedingungen as string[];
    if (ist.includes('supports_writing eq true') && !(A.methoden.tps.varianten.tps as Obj).bedingungen.includes('supports_writing eq true'))
      gruende.push({ id: d.id, gruppe: d.gruppe, grund: 'a', beleg: 'tps verlangt heute Schreiben (F15 cap.create_text aus dem Baustein); die Variante braucht daher auch cap.create_text' });
    else ohne.push(d.id);
    continue;
  }
  ohne.push(`${d.id} (${d.gruppe})`);
}

fs.writeFileSync(ausDatei, JSON.stringify(gruende, null, 1) + '\n');
console.log(`${gruende.length} Gründe (${['a', 'b', 'c', 'd'].map((g) => `${g}: ${gruende.filter((x) => x.grund === g).length}`).join(', ')}), ${ohne.length} ohne`);
for (const o of ohne) console.log('  ohne Grund:', o);
process.exit(ohne.length ? 1 : 0);
