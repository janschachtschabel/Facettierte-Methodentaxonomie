/**
 * PR 207, ähnliche Ausdrücke (METHODENHINWEISE): je Ausdruck, in wie vielen Anfragen er vorkommt und wie oft die zugehörige
 * Methode dann verwendet wurde, gegen ihren Anteil in den Anfragen ohne den Ausdruck. Nur Zählungen.
 *
 *   npx tsx scripts/methodenwahl/schrittwahl/luecken/hinweise_zaehlen.mts <falten-a2> <daten> <faelle.json> <aus.json>
 * Braucht den Kern ab Stand 146f5661 (METHODENHINWEISE in mentions.ts).
 * <faelle.json>: Liste der Kennungen, die zählen (WLO-Training ohne die 300 der Lückenanalyse, ohne D2, L3).
 * Dazu dieselbe Zählung über die Trainingsabläufe (faelle.jsonl, texte.jsonl), getrennt ausgewiesen.
 */
import fs from 'node:fs';
import path from 'node:path';
import { METHODENHINWEISE } from '../../../../packages/fmt-core/src/mentions.js';
import { foldDe } from '../../../../packages/fmt-core/src/semantic.js';

const zeilen = (p: string) => fs.readFileSync(p, 'utf8').split('\n').filter(Boolean).map((z) => JSON.parse(z));
const [ordner, daten, liste, aus] = process.argv.slice(2);
const nur = new Set<string>(JSON.parse(fs.readFileSync(liste, 'utf8')));
const text = new Map<string, string>();
for (const d of zeilen(path.join(daten, 'texte-wlo.jsonl'))) {
  const k: string = d.kopf ?? '';
  const i = k.indexOf('Ziel (Anfrage):');
  text.set(d.fall, i >= 0 ? k.slice(i + 15).trim() : '');
}
const trifft = (w: string, a: string) => (a.startsWith('*') ? w.includes(a.slice(1)) : w.startsWith(a));
const findet = (t: string, folge: string[]) => {
  const im = t.match(/[\p{L}\p{N}]+/gu) ?? [];
  const toks = im.map((w) => foldDe(w));
  for (let i = 0; i < toks.length; i++) {
    if (!trifft(toks[i], folge[0])) continue;
    let at = i, n = 1;
    for (const teil of folge.slice(1)) {
      const rel = toks.slice(at + 1, at + 4).findIndex((w) => trifft(w, teil));
      if (rel < 0) break;
      at += 1 + rel; n++;
    }
    if (n === folge.length) return true;
  }
  return false;
};
const F: { fall: string; gruppe: string; t: string; m: Set<string> }[] = [];
for (let f = 0; f < 5; f++)
  for (const c of zeilen(path.join(ordner, `faelle-${f}.jsonl`)))
    if (nur.has(c.fall)) F.push({ fall: c.fall, gruppe: c.gruppe, t: text.get(c.fall) ?? '', m: new Set(c.methoden) });
const T: typeof F = [];
const tt = new Map<string, string>();
for (const d of zeilen(path.join(daten, 'texte.jsonl'))) {
  const k: string = d.kopf ?? '';
  const i = k.indexOf('Ziel (Anfrage):');
  tt.set(d.fall, i >= 0 ? k.slice(i + 15).trim() : '');
}
for (const c of zeilen(path.join(daten, 'faelle.jsonl'))) T.push({ fall: c.fall, gruppe: c.fall, t: tt.get(c.fall) ?? '', m: new Set(c.verwendet ?? []) });
const zaehle = (menge: typeof F, folge: string[], k: string) => {
  let mit = 0, mitV = 0, ohne = 0, ohneV = 0;
  const anb = new Set<string>();
  for (const c of menge) {
    const ja = findet(c.t, folge), v = c.m.has(k);
    if (ja) { mit++; mitV += +v; anb.add(c.gruppe); } else { ohne++; ohneV += +v; }
  }
  return { vorkommen: mit, anbieter: anb.size, verwendet_mit: mitV, anteil_mit: mit ? Math.round(1000 * mitV / mit) / 10 : null, anteil_ohne: Math.round(1000 * ohneV / ohne) / 10 };
};
const out: any = { faelle: F.length, ablaeufe: T.length, ausdruecke: [] };
for (const [k, xs] of Object.entries(METHODENHINWEISE))
  for (const x of xs) {
    const folge = x.split(' ');
    out.ausdruecke.push({ methode: k, ausdruck: x, wlo: zaehle(F, folge, k), training: zaehle(T, folge, k) });
  }
fs.writeFileSync(aus, JSON.stringify(out, null, 1) + '\n');
for (const a of out.ausdruecke) console.log(a.methode.padEnd(30), a.ausdruck.padEnd(22), '|', a.wlo.vorkommen, a.wlo.verwendet_mit, a.wlo.anteil_mit, a.wlo.anteil_ohne, '|', a.training.vorkommen, a.training.verwendet_mit, a.training.anteil_mit, a.training.anteil_ohne);
