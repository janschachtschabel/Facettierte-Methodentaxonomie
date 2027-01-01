/**
 * Methodenwahl der App mit und ohne Methodenwerte.
 *
 *   npx tsx scripts/methodenwahl/messen.mts gold <werte.json|aus>                          Methoden-Gold, 259 Schritte
 *   npx tsx scripts/methodenwahl/messen.mts wlo <falten-ordner> <mit|aus> <ausgabe.jsonl> [texte.jsonl]
 *
 * gold: Kette vorgegeben, Stundenmerkmale aus evaluation/method-selection/gold/stundenmerkmale-haiku.jsonl.
 * wlo: jede Falte mit der Tabelle, die sie nicht kennt (scripts/methodenwahl/trainiere.py falten). Liegen im Ordner
 * elementgewichte-<Falte>.json (elementwahl_methoden.py --befehl=falten), zählen die Merkmale der Methoden mit und die Fälle
 * geben ihre weiteren Merkmale im Feld merkmale an; ELEMENTE=aus lässt beides weg. Ohne die Dateien ordnet die App ohne sie. Gezählt wird, welcher
 * Anteil der im Beitrag verwendeten Methoden im Plan steht. Die Texte liegen nicht im Repo.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createMatcher, createValidator, elementwahlAus, type FmtData, type MatchRequest } from '../../packages/fmt-core/src/index.js';
import { loadFmtData } from '../../packages/fmt-core/src/load-data.js';

const ROOT = path.resolve(process.env.FMT_WURZEL || path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..'));
const zeilen = (p: string) => fs.readFileSync(p, 'utf8').split('\n').filter(Boolean).map((z) => JSON.parse(z));
const json = (p: string) => JSON.parse(fs.readFileSync(p, 'utf8'));
const D = loadFmtData(path.join(ROOT, 'data')) as FmtData;
const planer = (werte: FmtData['methodenwerte'], elementwahl: FmtData['elementwahl'] = process.env.ELEMENTE === 'aus' ? undefined : D.elementwahl) => {
  const d = { ...D, methodenwerte: werte && { merkmalFaktoren: D.methodenwerte?.merkmalFaktoren, ...werte }, elementwahl };
  const m = createMatcher(d, createValidator(d));
  return (a: MatchRequest) => {
    const r: any = m.zuordnen(a);
    return { reihen: r, teile: (r.arrangement?.ablauf?.teile || []).filter((t: any) => t.baustein) as Array<{ kettenschritt?: string; baustein: string }> };
  };
};
const pz = (x: number) => (100 * x).toFixed(1);
const [befehl, ...rest] = process.argv.slice(2);

if (befehl === 'gold') {
  const G = path.join(ROOT, 'evaluation/method-selection/gold');
  const merkmale = new Map(zeilen(path.join(G, 'stundenmerkmale-haiku.jsonl')).map((d) => [d.scenarioId, d]));
  const plane = planer(rest[0] === 'aus' ? undefined : json(rest[0]));
  let n = 0, exakt = 0, gut = 0, schlecht = 0;
  const rolle: Record<string, number[]> = {};
  // GOLD_AUS=<datei.jsonl> schreibt je Schritt, ob die Wahl akzeptabel ist (für gepaarte Vergleiche).
  const je_schritt: string[] = [];
  for (const c of json(path.join(G, 'method-gold-60-v1.0.json')).cases) {
    const { scenarioId: _s, quelle: _q, ...m } = merkmale.get(c.scenarioId) ?? {};
    const wahl = new Map(plane({ text: c.text, zieltyp: c.goldChain, ...m } as MatchRequest).teile.map((t) => [t.kettenschritt, t.baustein]));
    for (const s of c.steps) {
      const w = wahl.get(s.stepId) ?? '';
      const ok = w === s.gold_primary_method || s.gold_acceptable_methods.includes(w);
      n++;
      exakt += Number(w === s.gold_primary_method);
      gut += Number(ok);
      schlecht += Number(s.gold_unsuitable_methods.includes(w));
      (rolle[s.stepRole] ||= []).push(Number(ok));
      je_schritt.push(JSON.stringify({ fall: c.scenarioId, schritt: s.stepId, wahl: w, ok }));
    }
  }
  if (process.env.GOLD_AUS) fs.writeFileSync(process.env.GOLD_AUS, je_schritt.join('\n') + '\n');
  const je = Object.entries(rolle).map(([k, v]) => `${k} ${pz(v.reduce((a, b) => a + b, 0) / v.length)} (${v.length})`);
  console.log(`${n} Schritte: akzeptabel ${pz(gut / n)} %, erste Wahl des Golds ${pz(exakt / n)} %, ungeeignet ${pz(schlecht / n)} %; ${je.join(', ')}`);
} else {
  const [ordner, mit, aus, texte] = rest;
  const text = texte ? new Map(zeilen(texte).map((d) => [d.fall, d.text])) : null;
  // TEIL=i/n rechnet nur jeden n-ten Fall.
  const [teil, von] = (process.env.TEIL || '0/1').split('/').map(Number);
  const out: string[] = [];
  let i = 0;
  for (let f = 0; f < 5; f++) {
    const eg = path.join(ordner, `elementgewichte-${f}.json`);
    const mitElementen = mit !== 'aus' && process.env.ELEMENTE !== 'aus' && fs.existsSync(eg);
    const elementwahl = mitElementen ? elementwahlAus(json(path.join(ROOT, 'data/elementmerkmale.json')), json(eg)) : undefined;
    const plane = planer(mit === 'aus' ? undefined : json(path.join(ordner, `werte-${f}.json`)), elementwahl);
    for (const c of zeilen(path.join(ordner, `faelle-${f}.jsonl`))) {
      if ((text && !text.has(c.fall)) || i++ % von !== teil) continue;
      const { kette, fachbereich, ...m } = c.m;
      const { teile, reihen } = plane({
        ...m,
        ...(fachbereich && fachbereich !== 'uebergreifend' ? { fachbereich } : {}),
        ...(kette ? { zieltyp: kette } : {}),
        ...(mitElementen && c.merkmale && Object.keys(c.merkmale).length ? { merkmale: c.merkmale } : {}),
        ...(text ? { text: text.get(c.fall) } : {})
      } as MatchRequest);
      const plan = teile.map((t) => t.baustein);
      out.push(JSON.stringify({ fall: c.fall, gruppe: c.gruppe, methoden: c.methoden, plan, gross: (reihen.grossformen || []).map((g: any) => g.baustein) }));
    }
  }
  fs.writeFileSync(aus, out.join('\n') + '\n');
  const d = out.map((z) => JSON.parse(z));
  const q = d.map((x) => x.methoden.filter((k: string) => x.plan.includes(k)).length / x.methoden.length);
  const zahl = new Map<string, number>();
  for (const x of d) for (const k of x.plan) zahl.set(k, (zahl.get(k) ?? 0) + 1);
  const oben = [...zahl].sort((a, b) => b[1] - a[1]).slice(0, 10);
  console.log(`${d.length} Fälle: verwendete Methoden im Plan ${pz(q.reduce((a, b) => a + b, 0) / d.length)} %, ${zahl.size} verschiedene Methoden, häufigste ${oben.map(([k, n]) => `${k} ${n}`).join(', ')}`);
  // Großformen: Fälle, deren Beitrag eine verwendet; Treffer, wenn eine davon unter den Vorschlägen steht.
  const istGross = new Set(D.bausteine.filter((b) => ['r3', 'r4'].includes(b.reichweite) && b.eintragsart !== 'hilfe').map((b) => b.kennung));
  const g = d.filter((x) => x.methoden.some((k: string) => istGross.has(k)));
  const treffer = g.filter((x) => x.methoden.some((k: string) => x.gross.includes(k))).length;
  console.log(`${g.length} Fälle mit Großform: bei ${pz(treffer / g.length)} % steht eine verwendete unter den ${Math.max(0, ...d.map((x) => x.gross.length))} Vorschlägen`);
}
