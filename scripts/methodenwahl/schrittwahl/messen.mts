/**
 * Messung zum Plan evaluation/methodenwahl/schrittwahl/PLAN.md: Pläne je Variante von FMT_SCHRITTWAHL (heute, v1, v2, v3).
 *
 *   npx tsx scripts/methodenwahl/schrittwahl/messen.mts <falten-a2> <daten> <ausgabe.jsonl> [--satz=wlo,zurueck] [--n=…]
 *
 * falten-a2: Tabellen je Falte und Fälle {fall, gruppe, methoden, m, merkmale} (verbesserung/plan_faelle.py).
 * daten: privater Datenordner mit urteile-wlo.jsonl, faelle-wlo.jsonl (d2), faelle-zurueck.jsonl, urteile-zurueck.jsonl.
 * WLO: jede Falte mit ihrer Tabelle. Zurückgehaltene Abläufe: ausgelieferte Tabellen (data/), sie kennen die Abläufe nicht.
 * Werte, die die App als Anfrage ablehnt, werden je Fall entfernt und gezählt. Ausgabe je Fall und Variante: Plan und Zählungen.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createMatcher, createValidator, elementwahlAus, type FmtData, type MatchRequest } from '../../../packages/fmt-core/src/index.js';
import { loadFmtData } from '../../../packages/fmt-core/src/load-data.js';
import { passtSozialform, schrittwahl } from '../../../packages/fmt-core/src/zuordnung.js';
import { METHODENWERTE_FELDER } from '../../../packages/fmt-core/src/methodenwerte.js';

// FMT_MESS_SPEZIAL_BLEIBT=k1,k2: für diese Methoden bleibt spezialOhneAnlass auch bei „X“ (Stufe S1.5X-eng).
if (process.env.FMT_MESS_SPEZIAL_BLEIBT) (globalThis as any).__fmtSpezialBleibt = new Set(process.env.FMT_MESS_SPEZIAL_BLEIBT.split(','));
// FMT_MESS_REGEL=S2 / X / S1.5X: dieselbe Lockerung wie --regeln für alle Varianten des Laufs (lokale Messpunkte in zuordnung.ts).
if (process.env.FMT_MESS_REGEL) {
  const r = process.env.FMT_MESS_REGEL, m = /^S([\d.]+)/.exec(r);
  (globalThis as any).__fmtSchrittFaktor = m ? Number(m[1]) : undefined;
  (globalThis as any).__fmtOhneSpezial = r.includes('X');
}
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..', '..');
const zeilen = (p: string) => fs.readFileSync(p, 'utf8').split('\n').filter(Boolean).map((z) => JSON.parse(z));
const json = (p: string) => JSON.parse(fs.readFileSync(p, 'utf8'));
const argv = process.argv.slice(2);
const opt = Object.fromEntries(argv.filter((a) => a.startsWith('--')).map((a) => a.slice(2).split('=')));
const [ordner, daten, aus] = argv.filter((a) => !a.startsWith('--'));
const SAETZE = (opt.satz ?? 'wlo,zurueck').split(',');
// --phase: Phasenteil aus (ohne) gegen an (mit), Schrittwahl wie ausgeliefert; sonst die Arten der Schrittwahl.
// --tafeln=name=datei,…: Phasenteil aus (ohne) gegen je eine Tabelle des Phasenteils (an).
const TAFELN: Record<string, any> = opt.tafeln ? Object.fromEntries(String(opt.tafeln).split(',').map((x) => { const i = x.indexOf(':'); return [x.slice(0, i), JSON.parse(fs.readFileSync(x.slice(i + 1), 'utf8'))]; })) : {};
// --folge=<pmi.json>:<λ,…>: Term „vorheriger Schritt“ (Abfolge der Sozialformen) über einen lokalen Messpunkt in zuordnung.ts
// (globalThis.__fmtFolge, nicht Teil der App); Varianten ohne und F<λ>.
const FOLGE = opt.folge ? (() => { const i = String(opt.folge).lastIndexOf(':'); return { pmi: JSON.parse(fs.readFileSync(String(opt.folge).slice(0, i), 'utf8')), l: String(opt.folge).slice(i + 1).split(',') }; })() : null;
// --regeln=S1.5,S2,S99,X,S1.5X: Lockerung über lokale Messpunkte in zuordnung.ts (Schrittzeit-Faktor S…, X = „spezialisiert ohne Anlass“ aus).
const REGELN = opt.regeln ? String(opt.regeln).split(',') : null;
const VARIANTEN: readonly string[] = REGELN ? ['ohne', ...REGELN] : FOLGE ? ['ohne', ...FOLGE.l.map((l) => 'F' + l)] : opt.tafeln ? ['ohne', ...Object.keys(TAFELN)] : 'phase' in opt ? ['ohne', 'mit'] : ['heute', 'v1', 'v2', 'v3'];
const formen = (b: any) => (FOLGE?.pmi.formen as string[]).filter((f) => passtSozialform(b, f));
const folgeTerm = (lam: number) => (p: any, b: any) => {
  if (!p) return 0;
  const fp = formen(p), fb = formen(b);
  if (!fp.length || !fb.length) return 0;
  let s = 0;
  for (const x of fp) for (const y of fb) s += FOLGE!.pmi.pmi[x][y];
  return (lam * s) / (fp.length * fb.length);
};
const setze = (v: string) => {
  if (REGELN) {
    const m = /^S([\d.]+)/.exec(v);
    (globalThis as any).__fmtSchrittFaktor = v !== 'ohne' && m ? Number(m[1]) : undefined;
    (globalThis as any).__fmtOhneSpezial = v !== 'ohne' && v.includes('X');
    return;
  }
  if (FOLGE) { (globalThis as any).__fmtFolge = v === 'ohne' ? undefined : folgeTerm(Number(v.slice(1))); return; }
  if (v === 'ohne' || v === 'mit' || v in TAFELN) schrittwahl.phasenteil = v !== 'ohne';
  else schrittwahl.art = v as any;
};
/** Je Variante ein Matcher; bei --tafeln mit der Tabelle der Variante. */
const matcherJe = (d: FmtData) => Object.fromEntries(VARIANTEN.map((v) => { const x = v in TAFELN ? { ...d, phasenteil: TAFELN[v] } : d; return [v, createMatcher(x, createValidator(x))]; }));
const abw = opt.ab ? Number(opt.ab) : 0;
const abz = opt.abz ? Number(opt.abz) : 0;
const nz = opt.nz ? Number(opt.nz) : undefined;
const D = loadFmtData(path.join(ROOT, 'data')) as FmtData;
const istGross = new Set(D.bausteine.filter((b) => ['r3', 'r4'].includes(b.reichweite) && b.eintragsart !== 'hilfe').map((b) => b.kennung));
const em = json(path.join(ROOT, 'data/elementmerkmale.json'));
const elementIds = new Set<string>(em.merkmale.map((m: any) => m.id));
const typen = fs.readFileSync(path.join(ROOT, 'packages/fmt-core/src/types.ts'), 'utf8');
const ab = typen.indexOf('export interface MatchRequest {');
const anfrageFelder = new Set([...typen.slice(ab, typen.indexOf('\n}', ab)).matchAll(/^ {2}(\w+)\??:/gm)].map((x) => x[1]));
const KONFLIKT = new Set(['begleitziel', 'komplexitaet', 'rolle']);
/** Stundenmerkmale und Felder der Wertetabellen sind Felder der Anfrage, auch wenn MatchRequest sie nicht nennt. */
const STUNDE = new Set<string>(METHODENWERTE_FELDER);
const weg = new Map<string, number>();
const zaehl = (k: string) => weg.set(k, (weg.get(k) ?? 0) + 1);

/** m (Namen der Lesungen) in Anfragefelder und Elementmerkmale teilen wie plan_faelle.py. */
function teilen(m: Record<string, string[]>) {
  const oben: Record<string, string[]> = {}, merk: Record<string, string[]> = {};
  for (const [k, v] of Object.entries(m)) {
    if ((anfrageFelder.has(k) && !KONFLIKT.has(k)) || STUNDE.has(k) || k === 'kette' || k === 'fachbereich') oben[k] = [...v];
    if (elementIds.has(k)) merk[k] = [...v];
  }
  return { m: oben, merkmale: merk };
}

/**
 * Anfragefelder als einzelner Wert wie aus der Oberfläche: Die Stundenmerkmale zählen nur als Zeichenkette
 * (kettenwerte.ts, stundenmerkmaleGesetzt); bei mehreren Werten zählt der erste. Elementmerkmale bleiben Listen.
 */
const EINZELN = process.env.LISTEN !== 'ja';
function anfrage(c: { m: Record<string, string[]>; merkmale?: Record<string, string[]> }): MatchRequest {
  const { kette, fachbereich, ...roh } = c.m as any;
  // Fälle aus plan_faelle.py tragen die Stundenmerkmale nur unter merkmale: auch als Feld der Anfrage geben.
  for (const k of STUNDE) if (!(k in roh) && c.merkmale?.[k]?.length && k !== 'fachbereich') roh[k] = c.merkmale[k];
  const rest = EINZELN ? Object.fromEntries(Object.entries(roh).map(([k, v]) => [k, Array.isArray(v) ? v[0] : v])) : roh;
  return {
    ...rest,
    ...(fachbereich && fachbereich[0] !== 'uebergreifend' ? { fachbereich: EINZELN ? fachbereich[0] : fachbereich } : {}),
    ...(kette ? { zieltyp: kette[0] } : {}),
    ...(c.merkmale && Object.keys(c.merkmale).length ? { merkmale: c.merkmale } : {})
  } as MatchRequest;
}

/** Plant; lehnt die App einen Wert ab, wird er entfernt (im Fall selbst, gilt dann für alle Varianten). */
function planen(m: any, c: { m: Record<string, string[]>; merkmale: Record<string, string[]> }) {
  for (let i = 0; i < 30; i++) {
    try {
      const r: any = m.zuordnen(anfrage(c));
      const teile = (r.arrangement?.ablauf?.teile || []).filter((t: any) => t.baustein);
      // FMT_MESS_BAUM=1: verschachtelte Teile (Großformen und ihre Plätze) als Baum mitschreiben.
      const knoten = (t: any): any => t.baustein && !t.ablauf && !t.teile ? t.baustein
        : { ...Object.fromEntries(Object.entries(t).filter(([, v]) => typeof v === 'string')), teile: (t.ablauf?.teile ?? t.teile ?? []).map(knoten) };
      return {
        ...(process.env.FMT_MESS_BAUM ? { baum: (r.arrangement?.ablauf?.teile || []).map(knoten) } : {}),
        plan: teile.map((t: any) => t.baustein as string),
        minuten: teile.reduce((s: number, t: any) => s + (Number(t.dauer ?? t.minuten ?? t.dauerMin) || 0), 0)
      };
    } catch (e: any) {
      const x = /Feld „([^“]+)“: unbekannter Wert „([^“]+)“/.exec(String(e?.message));
      const y = /Feld „merkmale“: unbekanntes Merkmal „([^“]+)“/.exec(String(e?.message));
      if (y) { delete c.merkmale[y[1]]; zaehl(`nicht übergeben: merkmale.${y[1]}`); continue; }
      if (!x) throw e;
      let [, feld, wert] = x;
      const teil = feld.startsWith('merkmale.') ? c.merkmale : c.m;
      if (feld.startsWith('merkmale.')) feld = feld.slice(9);
      if (!teil[feld]?.includes(wert)) {
        const namen = Object.keys(teil).filter((k) => teil[k].includes(wert));
        if (namen.length !== 1) throw e;
        feld = namen[0];
      }
      teil[feld] = teil[feld].filter((w) => w !== wert);
      if (!teil[feld].length) delete teil[feld];
      zaehl(`abgelehnt: ${feld}=${wert}`);
    }
  }
  throw new Error('zu viele abgelehnte Werte');
}

const out = fs.createWriteStream(aus);
const schreib = (x: unknown) => out.write(JSON.stringify(x) + '\n');
const n = opt.n ? Number(opt.n) : Infinity;

if (SAETZE.includes('wlo')) {
  const urteil = new Map<string, Record<string, number>>(
    zeilen(path.join(daten, 'urteile-wlo.jsonl')).map((d) => [d.fall, Object.fromEntries(Object.entries(d.phasen[0].u).map(([k, v]) => [k, Number(v)]))])
  );
  const d2 = new Set(zeilen(path.join(daten, 'faelle-wlo.jsonl')).filter((d) => d.d2).map((d) => d.fall));
  for (let f = 0; f < 5; f++) {
    const elementwahl = elementwahlAus(em, json(path.join(ordner, `elementgewichte-${f}.json`)));
    const d = { ...D, methodenwerte: json(path.join(ordner, `werte-${f}.json`)), elementwahl };
    const M = matcherJe(d);
    for (const c of zeilen(path.join(ordner, `faelle-${f}.jsonl`)).slice(abw, abw + n)) {
      const ms = (c.methoden as string[]).filter((k) => !istGross.has(k));
      for (const v of VARIANTEN) {
        setze(v);
        const { plan, minuten, baum } = planen(M[v], c) as any;
        const u = urteil.get(c.fall) ?? {};
        const beurteilt = plan.filter((k) => k in u);
        schreib({ satz: 'wlo', fall: c.fall, gruppe: c.gruppe, d2: d2.has(c.fall), v, plan, minuten, ...(baum ? { baum } : {}),
          einzel: ms.length, im_plan: ms.filter((k) => plan.includes(k)).length,
          beurteilt: beurteilt.length, gut: beurteilt.filter((k) => u[k] === 2).length });
      }
    }
    console.log('WLO Falte', f, 'fertig');
  }
}

if (SAETZE.includes('zurueck')) {
  const M = matcherJe(D);
  const urteil = new Map<string, Record<string, number>>();
  // --zsatz=train: Trainingsabläufe (faelle.jsonl, urteile.jsonl) statt der zurückgehaltenen, etwa zur Wahl eines Gewichts.
  const zs = opt.zsatz === 'train' ? '' : '-zurueck';
  for (const d of zeilen(path.join(daten, `urteile${zs}.jsonl`))) {
    const u: Record<string, number> = {};
    for (const p of d.phasen) for (const [k, x] of Object.entries(p.u)) u[k] = Math.max(u[k] ?? 0, Number(x));
    urteil.set(d.fall, u);
  }
  let i = 0;
  for (const f of zeilen(path.join(daten, `faelle${zs}.jsonl`)).slice(abz, abz + (nz ?? n))) {
    const c = teilen(f.m);
    const verwendet = new Set<string>(f.verwendet ?? []);
    for (const v of VARIANTEN) {
      setze(v);
      const { plan, minuten, baum } = planen(M[v], c) as any;
      const u = urteil.get(f.fall) ?? {};
      const beurteilt = plan.filter((k) => k in u);
      schreib({ satz: 'zurueck', fall: f.fall, gruppe: f.fall, v, plan, minuten, ...(baum ? { baum } : {}),
        schritte: plan.length, im_ablauf: plan.filter((k) => verwendet.has(k)).length,
        beurteilt: beurteilt.length, gut: beurteilt.filter((k) => u[k] === 2).length });
    }
    if (++i % 1000 === 0) console.log('zurückgehalten', i);
  }
}
out.end();
fs.writeFileSync(aus.replace(/\.jsonl$/, '-entfernt.json'), JSON.stringify(Object.fromEntries(weg), null, 1) + '\n');
console.log('fertig', JSON.stringify(Object.fromEntries(weg)));
