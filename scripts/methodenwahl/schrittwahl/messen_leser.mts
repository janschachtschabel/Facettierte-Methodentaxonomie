/**
 * Nachtrag zum Plan evaluation/methodenwahl/schrittwahl/PLAN.md (gelesene Stundenmerkmale): Prüffälle (D2) mit Eingängen wie in
 * der App ohne Sprachmodell. Die sieben Felder des Stundenlesers kommen aus der Lesung W (Wahrscheinlichkeiten je Wert,
 * evaluation/kettenfix/parameterlisten/lesungen/W.jsonl): gesetzt nur mit p ≥ 0,5 (STUNDENLESER_SCHWELLE_STANDARD), dazu immer
 * die Verteilung als merkmalsverteilung. Bildungsstufe, Fachbereich und Kette wie im Fall; keine weiteren Merkmale.
 *
 *   npx tsx scripts/methodenwahl/schrittwahl/messen_leser.mts <falten-a2> <daten> <ausgabe.jsonl> <beste Schrittwahl>
 *   … <ausgabe.jsonl> phase   Phasenteil aus/an (art ohne/mit), Schrittwahl wie ausgeliefert, gelesen aus/an
 *   … <ausgabe.jsonl> leit:<art>-<K>   Leitmethode aus gegen diese Variante (leitmethode/PLAN.md)
 *   FMT_MESS_DAUER=<dauer.json>: zeitMin = Dauer des Falls, wo bekannt (dauer/dauer_faelle.py, dauer_leser.mts).
 *
 * Varianten: Schrittwahl heute und beste, jeweils gelesen aus und an. Je Fall: Plan, Treffer im Plan, Platz der verwendeten
 * Einzelmethoden in der Rangfolge zur Stunde (Methodenwert mit der Tabelle der Falte; ohne Rangfolge, wenn die App keine bildet).
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createMatcher, createValidator, elementwahlAus, type FmtData, type MatchRequest } from '../../../packages/fmt-core/src/index.js';
import { loadFmtData } from '../../../packages/fmt-core/src/load-data.js';
import { passtSozialform, schrittwahl } from '../../../packages/fmt-core/src/zuordnung.js';
import { methodenwert, stundeFuerWerte } from '../../../packages/fmt-core/src/methodenwerte.js';
import { baueSchrittwerte } from '../../../packages/fmt-core/src/schrittwerte.js';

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
const [ordner, daten, aus, beste] = process.argv.slice(2);
const FELDER = ['ausgangspunkt', 'arbeitsgegenstand', 'hauptarbeitsform', 'stundenprodukt', 'stundenfunktion', 'sozialform', 'vorlauf'];
const SCHWELLE = 0.5;
const DAUER: Record<string, number> = process.env.FMT_MESS_DAUER ? json(process.env.FMT_MESS_DAUER) : {};
const LEIT = beste?.startsWith('leit:') ? beste.slice(5) : null;
// FMT_MESS_BASIS=<variante>: Vergleich gegen diese Variante statt „aus“ (etwa M1 gegen M1+erste-5).
const BASIS = process.env.FMT_MESS_BASIS ?? 'aus';
// FMT_MESS_SW=T1=<gewichte.json>,…: gelernte Schrittwerte; mit leit:<variante> dann etwa leit:T1 oder leit:T1+erste-10.
const SW_GEW: Record<string, any> = process.env.FMT_MESS_SW
  ? Object.fromEntries(process.env.FMT_MESS_SW.split(',').map((x) => { const i = x.indexOf('='); return [x.slice(0, i), JSON.parse(fs.readFileSync(x.slice(i + 1), 'utf8'))]; }))
  : {};
const teileVariante = (v: string) => ({ tab: v.split('+').find((x) => x in SW_GEW) ?? null, leit: v.split('+').find((x) => !(x in SW_GEW)) ?? 'aus' });
const D = loadFmtData(path.join(ROOT, 'data')) as FmtData;
const methoden = D.bausteine.filter((b) => b.eintragsart !== 'hilfe');
const istGross = new Set(methoden.filter((b) => ['r3', 'r4'].includes(b.reichweite)).map((b) => b.kennung));
const einzeln = methoden.filter((b) => !istGross.has(b.kennung));
const em = json(path.join(ROOT, 'data/elementmerkmale.json'));
const W = new Map<string, Record<string, [string, number][]>>(zeilen(path.join(ROOT, 'evaluation/kettenfix/parameterlisten/lesungen/W.jsonl')).map((d) => [d.fall, d.m]));
const d2 = new Set(zeilen(path.join(daten, 'faelle-wlo.jsonl')).filter((d) => d.d2).map((d) => d.fall));
const urteil = new Map<string, Record<string, number>>(
  zeilen(path.join(daten, 'urteile-wlo.jsonl')).map((d) => [d.fall, Object.fromEntries(Object.entries(d.phasen[0].u).map(([k, v]) => [k, Number(v)]))])
);
const out: string[] = [];
const FOLGE = process.env.FMT_MESS_FOLGE ? (() => { const x = process.env.FMT_MESS_FOLGE!; const i = x.lastIndexOf(':'); return { pmi: JSON.parse(fs.readFileSync(x.slice(0, i), 'utf8')), l: Number(x.slice(i + 1)) }; })() : null;
const formen = (b: any) => (FOLGE!.pmi.formen as string[]).filter((f) => passtSozialform(b, f));
const folgeTerm = (p: any, b: any) => {
  if (!p) return 0;
  const fp = formen(p), fb = formen(b);
  if (!fp.length || !fb.length) return 0;
  let s = 0;
  for (const x of fp) for (const y of fb) s += FOLGE!.pmi.pmi[x][y];
  return (FOLGE!.l * s) / (fp.length * fb.length);
};
const zahl = { ohne_lesung: 0, gesetzt: 0, felder: 0 };
for (let f = 0; f < 5; f++) {
  const t = json(path.join(ordner, `werte-${f}.json`));
  const d = { ...D, methodenwerte: { merkmalFaktoren: D.methodenwerte?.merkmalFaktoren, ...t }, elementwahl: elementwahlAus(em, json(path.join(ordner, `elementgewichte-${f}.json`))) };
  // FMT_MESS_TAFEL=<datei>: Phasenteil aus dieser Tabelle statt data/phasenteil.json (Fehlersuche, PLAN.md).
  const dt = process.env.FMT_MESS_TAFEL ? { ...d, phasenteil: JSON.parse(fs.readFileSync(process.env.FMT_MESS_TAFEL, 'utf8')) } : d;
  const m = createMatcher(dt, createValidator(dt));
  const mSw: Record<string, any> = Object.fromEntries(Object.entries(SW_GEW).map(([k, g]) => {
    const x = { ...dt, schrittwerte: baueSchrittwerte(g, dt.bausteine, dt.elementwahl?.profile) } as FmtData;
    return [k, createMatcher(x, createValidator(x))];
  }));
  for (const c of zeilen(path.join(ordner, `faelle-${f}.jsonl`))) {
    if (!d2.has(c.fall)) continue;
    const l = W.get(c.fall);
    if (!l) { zahl.ohne_lesung++; continue; }
    const gesetzt: Record<string, string> = {};
    const verteilung: Record<string, Record<string, number>> = {};
    for (const k of FELDER) {
      const v = l[k];
      if (!Array.isArray(v) || !v.length) continue;
      zahl.felder++;
      verteilung[k] = Object.fromEntries(v.filter(([w]) => w !== 'keine-angabe').map(([w, p]) => [w, p]));
      if (v[0][1] >= SCHWELLE && v[0][0] !== 'keine-angabe') { gesetzt[k] = v[0][0]; zahl.gesetzt++; }
    }
    const kette = c.m.kette?.[0];
    const a: MatchRequest = {
      ...gesetzt,
      ...(c.m.bildungsstufe ? { bildungsstufe: c.m.bildungsstufe[0] } : {}),
      ...(c.m.fachbereich && c.m.fachbereich[0] !== 'uebergreifend' ? { fachbereich: c.m.fachbereich[0] } : {}),
      ...(kette ? { zieltyp: kette } : {}),
      ...(DAUER[c.fall] ? { zeitMin: Math.round(DAUER[c.fall]) } : {}),
      merkmalsverteilung: verteilung
    } as MatchRequest;
    const ms = (c.methoden as string[]).filter((k) => !istGross.has(k));
    for (const art of LEIT ? [BASIS, LEIT] : beste === 'phase' ? ['ohne', 'mit'] : ['heute', beste]) {
      for (const gelesen of [false, true]) {
        // FMT_MESS_FOLGE=<pmi.json>:<λ>: „mit“ ist der Term „vorheriger Schritt“ (lokaler Messpunkt), nicht der Phasenteil.
        // FMT_MESS_MIT_REGEL=S2 …: „mit“ ist diese Lockerung (lokale Messpunkte), nicht der Phasenteil.
        if (beste === 'phase' && process.env.FMT_MESS_MIT_REGEL) {
          const r = process.env.FMT_MESS_MIT_REGEL, mm = /^S([\d.]+)/.exec(r);
          (globalThis as any).__fmtSchrittFaktor = art === 'mit' && mm ? Number(mm[1]) : undefined;
          (globalThis as any).__fmtOhneSpezial = art === 'mit' && r.includes('X');
        } else if (beste === 'phase' && process.env.FMT_MESS_FOLGE) (globalThis as any).__fmtFolge = art === 'mit' ? folgeTerm : undefined;
        else if (LEIT) {
          const { tab, leit } = teileVariante(art);
          schrittwahl.schrittwerte = tab != null;
          const [x, k] = leit.split('-');
          schrittwahl.leitmethode = x as any;
          if (k) schrittwahl.leitAnzahl = Number(k);
        }
        else if (beste === 'phase') schrittwahl.phasenteil = art === 'mit';
        else schrittwahl.art = art as any;
        schrittwahl.gelesen = gelesen;
        const tabJetzt = LEIT ? teileVariante(art).tab : null;
        const r: any = (tabJetzt ? mSw[tabJetzt] : m).zuordnen(a);
        const teileP = (r.arrangement?.ablauf?.teile || []).filter((x: any) => x.baustein);
        const plan = teileP.map((x: any) => x.baustein as string);
        // Neue Zählweise (2027-01-01): Wiederkehr außerhalb des Budgets ist kein Planschritt.
        const planNeu = teileP.filter((x: any) => !x.ausserhalbBudget).map((x: any) => x.baustein as string);
        const stunde = stundeFuerWerte(a as any, kette ?? r.zieltyp ?? '', {}, gelesen ? verteilung : undefined);
        const rang = stunde ? [...einzeln].map((b) => ({ k: b.kennung, w: methodenwert(t, stunde, b) })).sort((x, y) => y.w - x.w).map((x) => x.k) : [];
        const u = urteil.get(c.fall) ?? {};
        const beurteilt = plan.filter((k) => k in u);
        out.push(JSON.stringify({ fall: c.fall, gruppe: c.gruppe, art: LEIT ? (art === BASIS ? 'ohne' : 'mit') : art, ...(LEIT ? { variante: art } : {}), gelesen, plan, einzel: ms.length,
          im_plan: ms.filter((k) => plan.includes(k)).length, neu: { plan: planNeu, im_plan: ms.filter((k) => planNeu.includes(k)).length }, rangfolge: Boolean(stunde),
          unter5: ms.filter((k) => rang.indexOf(k) >= 0 && rang.indexOf(k) < 5).length,
          beurteilt: beurteilt.length, gut: beurteilt.filter((k) => u[k] === 2).length, gesetzt: Object.keys(gesetzt).length,
          ...(LEIT ? { zeit: a.zeitMin ?? null, meldungen: r.pruefung?.meldungen?.length ?? 0, befunde: r.ablaufBefunde?.length ?? 0 } : {}) }));
      }
    }
  }
}
fs.writeFileSync(aus, out.join('\n') + '\n');
console.log('fertig', out.length / 4, 'Fälle', JSON.stringify(zahl));
