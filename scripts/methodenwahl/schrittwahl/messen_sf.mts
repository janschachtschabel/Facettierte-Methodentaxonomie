/**
 * Messung der Sozialform-Wahl je Schritt (PLAN.md, Abschnitt „Sozialform je Schritt“).
 *
 *   npx tsx scripts/methodenwahl/schrittwahl/messen_sf.mts <falten-a2> <daten> <sf-phasen.jsonl> <ausgabe.jsonl> [--n=…]
 *
 * sf-phasen.jsonl aus sozialform_faelle.py. Je Fall wird zuerst ohne Wahl geplant. Schritt i von n der Kette gehört zur Phase
 * round(i·(P−1)/(n−1)) des Ablaufs (P Phasen); ein einzelner Schritt zur ersten. Varianten: sf keine | urteil (Sozialform der
 * Phase aus dem Urteil, Obergrenze) | regel (Wortregeln auf den Phasentext, nur wo gefunden), je Phasenteil aus/an.
 * Ausgabe je Fall, Variante und Schritt der Kette: gesetzte Form, Methode, Urteil der Phase, ob in der Phase verwendet.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createMatcher, createValidator, elementwahlAus, type FmtData, type MatchRequest } from '../../../packages/fmt-core/src/index.js';
import { loadFmtData } from '../../../packages/fmt-core/src/load-data.js';
import { schrittwahl } from '../../../packages/fmt-core/src/zuordnung.js';
import { METHODENWERTE_FELDER } from '../../../packages/fmt-core/src/methodenwerte.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..', '..');
const zeilen = (p: string) => fs.readFileSync(p, 'utf8').split('\n').filter(Boolean).map((z) => JSON.parse(z));
const json = (p: string) => JSON.parse(fs.readFileSync(p, 'utf8'));
const argv = process.argv.slice(2);
const opt = Object.fromEntries(argv.filter((a) => a.startsWith('--')).map((a) => a.slice(2).split('=')));
const [ordner, daten, sfDatei, aus] = argv.filter((a) => !a.startsWith('--'));
const n = opt.n ? Number(opt.n) : Infinity;
const D = loadFmtData(path.join(ROOT, 'data')) as FmtData;
const em = json(path.join(ROOT, 'data/elementmerkmale.json'));
const elementIds = new Set<string>(em.merkmale.map((m: any) => m.id));
const typen = fs.readFileSync(path.join(ROOT, 'packages/fmt-core/src/types.ts'), 'utf8');
const ab = typen.indexOf('export interface MatchRequest {');
const anfrageFelder = new Set([...typen.slice(ab, typen.indexOf('\n}', ab)).matchAll(/^ {2}(\w+)\??:/gm)].map((x) => x[1]));
const KONFLIKT = new Set(['begleitziel', 'komplexitaet', 'rolle']);
const STUNDE = new Set<string>(METHODENWERTE_FELDER);
const weg = new Map<string, number>();
const zaehl = (k: string) => weg.set(k, (weg.get(k) ?? 0) + 1);

function teilen(m: Record<string, string[]>) {
  const oben: Record<string, string[]> = {}, merk: Record<string, string[]> = {};
  for (const [k, v] of Object.entries(m)) {
    if ((anfrageFelder.has(k) && !KONFLIKT.has(k)) || STUNDE.has(k) || k === 'kette' || k === 'fachbereich') oben[k] = [...v];
    if (elementIds.has(k)) merk[k] = [...v];
  }
  return { m: oben, merkmale: merk };
}

/** Wie messen.mts: Anfragefelder als einzelner Wert, Stundenmerkmale auch aus merkmale. */
function anfrage(c: { m: Record<string, string[]>; merkmale?: Record<string, string[]> }, sf?: Record<string, string>): MatchRequest {
  const { kette, fachbereich, ...roh } = c.m as any;
  for (const k of STUNDE) if (!(k in roh) && c.merkmale?.[k]?.length && k !== 'fachbereich') roh[k] = c.merkmale[k];
  const rest = Object.fromEntries(Object.entries(roh).map(([k, v]) => [k, Array.isArray(v) ? v[0] : v]));
  return {
    ...rest,
    ...(fachbereich && fachbereich[0] !== 'uebergreifend' ? { fachbereich: fachbereich[0] } : {}),
    ...(kette ? { zieltyp: kette[0] } : {}),
    ...(c.merkmale && Object.keys(c.merkmale).length ? { merkmale: c.merkmale } : {}),
    ...(sf && Object.keys(sf).length ? { sozialformSchritt: sf } : {})
  } as MatchRequest;
}

type Teil = { schritt: string; methode: string };
function planen(m: any, c: { m: Record<string, string[]>; merkmale: Record<string, string[]> }, sf?: Record<string, string>): { kette: string; teile: Teil[] } {
  for (let i = 0; i < 30; i++) {
    try {
      const r: any = m.zuordnen(anfrage(c, sf));
      const teile = (r.arrangement?.ablauf?.teile || []).filter((t: any) => t.baustein && t.kettenschritt).map((t: any) => ({ schritt: t.kettenschritt, methode: t.baustein }));
      return { kette: r.zieltyp ?? r.arrangement?.kette ?? '', teile };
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

const SF = new Map<string, any>(zeilen(sfDatei).map((d) => [`${d.satz}:${d.fall}`, d]));
const out: string[] = [];

function messen(satz: string, m: any, fall: string, gruppe: string, c: any) {
  const p = SF.get(`${satz}:${fall}`);
  if (!p) return false;
  schrittwahl.phasenteil = false;
  const basis = planen(m, c);
  const schritte = [...new Set(basis.teile.map((t) => t.schritt))];
  if (!schritte.length) return false;
  const P = p.phasen.length;
  const phaseVon = (i: number) => p.phasen[schritte.length === 1 ? 0 : Math.round((i * (P - 1)) / (schritte.length - 1))];
  for (const quelle of ['keine', 'urteil', 'regel'] as const) {
    const sf: Record<string, string> = {};
    if (quelle !== 'keine') schritte.forEach((s, i) => { const f = phaseVon(i)[quelle === 'urteil' ? 'sf_urteil' : 'sf_regel']; if (f) sf[s] = f; });
    if (quelle !== 'keine' && !Object.keys(sf).length) continue;
    for (const an of [false, true]) {
      schrittwahl.phasenteil = an;
      const r = quelle === 'keine' && !an ? basis : planen(m, c, sf);
      const je = new Map(r.teile.map((t) => [t.schritt, t.methode]));
      out.push(JSON.stringify({
        satz, fall, gruppe, quelle, phasenteil: an, kette: r.kette,
        schritte: schritte.map((s, i) => {
          const ph = phaseVon(i);
          const k = je.get(s) ?? null;
          return { s, sf: sf[s] ?? null, k, u: k == null ? null : (ph.u[k] ?? null), verwendet: k != null && (ph.verwendet || []).includes(k) };
        })
      }));
    }
  }
  return true;
}

// Zurückgehaltene Abläufe: ausgelieferte Tabellen.
{
  const m = createMatcher(D, createValidator(D));
  let i = 0;
  for (const f of zeilen(path.join(daten, 'faelle-zurueck.jsonl')).slice(0, n)) {
    messen('zurueck', m, f.fall, f.fall, teilen(f.m));
    if (++i % 1000 === 0) console.log('zurückgehalten', i);
  }
}
// WLO: Tabelle der Falte ohne den Fall.
for (let f = 0; f < 5; f++) {
  const elementwahl = elementwahlAus(em, json(path.join(ordner, `elementgewichte-${f}.json`)));
  const d = { ...D, methodenwerte: { merkmalFaktoren: D.methodenwerte?.merkmalFaktoren, ...json(path.join(ordner, `werte-${f}.json`)) }, elementwahl };
  const m = createMatcher(d, createValidator(d));
  for (const c of zeilen(path.join(ordner, `faelle-${f}.jsonl`)).slice(0, n)) messen('wlo', m, c.fall, c.gruppe, c);
  console.log('WLO Falte', f, 'fertig');
}
fs.writeFileSync(aus, out.join('\n') + '\n');
console.log('fertig', out.length, JSON.stringify(Object.fromEntries(weg)));
