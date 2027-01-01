/**
 * E, Zulieferung zu Ursache 2: Erkennt die App die genannte Methode, wenn sie den Text der Anfrage bekommt?
 * Die WLO-Messung gibt der App nur die Merkmale, keinen Text; die Namenserkennung (mentions.ts) läuft nur auf anfrage.text.
 *
 *   npx tsx scripts/methodenwahl/schrittwahl/luecken/e_nennung.mts <falten-a2> <ergebnis.jsonl> <lauf-ordner> <spur.jsonl> <aus.jsonl>
 *
 * Je Methode mit Ursache 2 (auto.jsonl und Opus): erkannt (detect auf dem Text), Alias, und ob sie im Plan steht, wenn die
 * App Merkmale und Text bekommt (Dauer wie in der Spur). Ausgabe privat (je Fall), Zählung mit e_nennung_zaehlen.py.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createMatcher, createMentionDetector, createValidator, elementwahlAus, type FmtData } from '../../../../packages/fmt-core/src/index.js';
import { loadFmtData } from '../../../../packages/fmt-core/src/load-data.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..', '..', '..');
const zeilen = (p: string) => fs.readFileSync(p, 'utf8').split('\n').filter(Boolean).map((z) => JSON.parse(z));
const json = (p: string) => JSON.parse(fs.readFileSync(p, 'utf8'));
const [ordner, ergP, lauf, spurP, aus] = process.argv.slice(2);
const { anfrage, planen, setzeZeit } = await import('../messen_teile.mts');
const D = loadFmtData(path.join(ROOT, 'data')) as FmtData;
const em = json(path.join(ROOT, 'data/elementmerkmale.json'));
const det = createMentionDetector(D);
const ziel = new Map<string, string[]>();
for (const a of zeilen(path.join(lauf, 'auto.jsonl'))) ziel.set(a.fall, [...(ziel.get(a.fall) ?? []), a.k]);
for (const u of zeilen(path.join(lauf, 'urteile.jsonl')))
  for (const x of u.methoden) if (x.ursache === 2) ziel.set(u.fall, [...(ziel.get(u.fall) ?? []), x.k]);
const text = new Map<string, string>();
for (const d of zeilen(ergP)) if (ziel.has(d.fall)) text.set(d.fall, d.anfrage);
const zeit = new Map<string, number | undefined>(zeilen(spurP).filter((d) => d.v === 'aus').map((d) => [d.fall, d.zeit ?? undefined]));
const out: string[] = [];
for (let f = 0; f < 5; f++) {
  const d = { ...D, methodenwerte: { merkmalFaktoren: D.methodenwerte?.merkmalFaktoren, ...json(path.join(ordner, `werte-${f}.json`)) }, elementwahl: elementwahlAus(em, json(path.join(ordner, `elementgewichte-${f}.json`))) };
  const m = createMatcher(d, createValidator(d));
  for (const c of zeilen(path.join(ordner, `faelle-${f}.jsonl`))) {
    if (!ziel.has(c.fall)) continue;
    const t = text.get(c.fall) ?? '';
    const gefunden = det.detect(t);
    setzeZeit(zeit.get(c.fall));
    planen(m, c);
    let plan: string[] = [];
    let fehler = '';
    try {
      const r: any = m.zuordnen({ ...anfrage(c), text: t });
      plan = (r.arrangement?.ablauf?.teile || []).filter((x: any) => x.baustein).map((x: any) => x.baustein);
    } catch (e: any) {
      fehler = String(e?.message).slice(0, 120);
    }
    for (const k of ziel.get(c.fall)!) {
      const g = gefunden.find((x) => x.kennung === k);
      out.push(JSON.stringify({ fall: c.fall, gruppe: c.gruppe, k, erkannt: !!g, alias: g?.alias ?? null, andere: gefunden.filter((x) => x.kennung !== k).map((x) => x.kennung),
        im_plan_mit_text: plan.includes(k), fehler }));
    }
  }
}
fs.writeFileSync(aus, out.join('\n') + '\n');
console.log('fertig', out.length);
