/**
 * A2 des Messplans (evaluation/methodenwahl/verbesserung/PLAN.md): Wie viel der Rangfolge kommt im Plan an?
 *
 *   npx tsx scripts/methodenwahl/verbesserung/plan_umordnen.mts <falten-a2> <werte.jsonl> <ausgabe.json>
 *
 * Gleicher Ablauf wie messen.mts wlo (Tabelle der Falte, die den Fall nicht kennt). Varianten je Schritt:
 *   app      wie ausgeliefert (Rangsumme aus Regelplatz und Wertplatz, feste Plätze);
 *   wert     Kandidaten der Regeln nur nach dem Stundenwert des Falls (werte_je_fall.mts mit falten:), ohne feste Plätze;
 *   haelfte  Rangsumme mit doppeltem Gewicht des Wertplatzes, ohne feste Plätze.
 * Dazu je Schritt, ob eine verwendete Methode unter den Kandidaten der Regeln steht (Obergrenze).
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createMatcher, createValidator, elementwahlAus, type FmtData, type MatchRequest } from '../../../packages/fmt-core/src/index.js';
import { loadFmtData } from '../../../packages/fmt-core/src/load-data.js';
import { messHaken } from '../../../packages/fmt-core/src/zuordnung.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..', '..');
const zeilen = (p: string) => fs.readFileSync(p, 'utf8').split('\n').filter(Boolean).map((z) => JSON.parse(z));
const json = (p: string) => JSON.parse(fs.readFileSync(p, 'utf8'));
const [ordner, wertDatei, aus] = process.argv.slice(2);
const D = loadFmtData(path.join(ROOT, 'data')) as FmtData;
const W = new Map<string, Record<string, number>>(zeilen(wertDatei).map((d) => [d.fall, d.w]));
const gross = new Set(D.bausteine.filter((b) => ['r3', 'r4'].includes(b.reichweite) && b.eintragsart !== 'hilfe').map((b) => b.kennung));

let jetzt: { w: Record<string, number>; verwendet: Set<string>; schritte: number; abgedeckt: number } | null = null;
let variante = 'app';
messHaken.umordnen = undefined;
const ordnen = (kand: any[]) => {
  if (!jetzt) return kand;
  jetzt.schritte++;
  if (kand.some((b) => jetzt!.verwendet.has(b.kennung))) jetzt.abgedeckt++;
  const w = jetzt.w;
  const wert = (b: any) => w[b.kennung] ?? -1e9;
  if (variante === 'wert') return [...kand].sort((a, b) => wert(b) - wert(a));
  const rang = new Map([...kand].sort((a, b) => wert(b) - wert(a)).map((b, i) => [b.kennung, i]));
  return kand.map((b, r) => ({ b, s: r + 2 * rang.get(b.kennung)!, r })).sort((x, y) => x.s - y.s || x.r - y.r).map((x) => x.b);
};

const ergebnis: Record<string, unknown> = {};
for (const v of ['app', 'wert', 'haelfte']) {
  variante = v;
  messHaken.umordnen = v === 'app' ? undefined : (_ort, kand) => ordnen(kand);
  let n = 0, treffer = 0, faelle = 0, schritte = 0, abgedeckt = 0;
  const zahl = new Map<string, number>();
  for (let f = 0; f < 5; f++) {
    const elementwahl = elementwahlAus(json(path.join(ROOT, 'data/elementmerkmale.json')), json(path.join(ordner, `elementgewichte-${f}.json`)));
    const d = { ...D, methodenwerte: { merkmalFaktoren: D.methodenwerte?.merkmalFaktoren, ...json(path.join(ordner, `werte-${f}.json`)) }, elementwahl };
    const m = createMatcher(d, createValidator(d));
    for (const c of zeilen(path.join(ordner, `faelle-${f}.jsonl`))) {
      const ms = (c.methoden as string[]).filter((k) => !gross.has(k));
      if (!ms.length || !W.has(c.fall)) continue;
      jetzt = { w: W.get(c.fall)!, verwendet: new Set(ms), schritte: 0, abgedeckt: 0 };
      const { kette, fachbereich, ...rest } = c.m;
      const r: any = m.zuordnen({
        ...rest,
        ...(fachbereich && fachbereich !== 'uebergreifend' ? { fachbereich } : {}),
        ...(kette ? { zieltyp: kette } : {}),
        ...(c.merkmale && Object.keys(c.merkmale).length ? { merkmale: c.merkmale } : {})
      } as MatchRequest);
      const plan = (r.arrangement?.ablauf?.teile || []).filter((t: any) => t.baustein).map((t: any) => t.baustein as string);
      faelle++;
      n += ms.length;
      treffer += ms.filter((k) => plan.includes(k)).length;
      schritte += jetzt.schritte;
      abgedeckt += jetzt.abgedeckt;
      for (const k of plan) zahl.set(k, (zahl.get(k) ?? 0) + 1);
    }
  }
  jetzt = null;
  ergebnis[v] = {
    faelle,
    verwendete_einzelmethoden: n,
    im_plan: Math.round((1000 * treffer) / n) / 10,
    verschiedene_methoden_in_plaenen: zahl.size,
    haeufigste: [...zahl].sort((a, b) => b[1] - a[1]).slice(0, 5),
    ...(v !== 'app' ? { schritte_mit_verwendeter_unter_den_kandidaten: Math.round((1000 * abgedeckt) / Math.max(1, schritte)) / 10 } : {})
  };
  console.log(v, JSON.stringify(ergebnis[v]));
}
fs.writeFileSync(aus, JSON.stringify({ stand: '2026-12-31', messplan: 'evaluation/methodenwahl/verbesserung/PLAN.md (A2)', ...ergebnis }, null, 1) + '\n');
