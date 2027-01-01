// H2: Was lesen die Textregeln aus den Anfragen der WLO-Trainingsbeiträge? Je Feld Treffer, Wert und Beleg (privat), dazu eine
// Stichprobe je Feld zum Lesen (Seed 42). Nur Lesen, keine Wahl.
//
//   npx tsx h2_textregeln.mts <datenordner> <faelle.json> <aus.jsonl> [--felder=maxTechnik,...] [--stichprobe=15]
//
// datenordner: texte-wlo.jsonl („Ziel (Anfrage)“ im kopf). faelle.json: {"wlo": [Kennungen]}. aus.jsonl (privat): je Fall und Feld
// Wert, Beleg und Textausschnitt um den Beleg, mit stichprobe=true für die gezogenen.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createMatcher, createValidator } from '../../../../packages/fmt-core/src/index.js';
import { loadFmtData } from '../../../../packages/fmt-core/src/load-data.js';

const [daten, faelleP, aus] = process.argv.slice(2).filter((x) => !x.startsWith('--'));
const opt = Object.fromEntries(process.argv.slice(2).filter((x) => x.startsWith('--')).map((x) => { const [k, v] = x.slice(2).split('='); return [k, v ?? '']; }));
const FELDER = String(opt.felder || 'maxTechnik,maxVorbereitung,ohneInternet,raum,gruppe,bewertet,raumzeit').split(',');
const N = Number(opt.stichprobe || 15);
const wurzel = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../../..');
const D = loadFmtData(path.join(wurzel, 'data'));
const M = createMatcher(D, createValidator(D));
const faelle = new Set<string>(JSON.parse(fs.readFileSync(faelleP, 'utf8')).wlo);
const texte = new Map<string, string>();
for (const z of fs.readFileSync(path.join(daten, 'texte-wlo.jsonl'), 'utf8').split('\n')) {
  if (!z.trim()) continue;
  const d = JSON.parse(z);
  const i = (d.kopf ?? '').indexOf('Ziel (Anfrage):');
  if (i >= 0 && faelle.has(d.fall)) texte.set(d.fall, d.kopf.slice(i + 'Ziel (Anfrage):'.length).trim());
}
let s = 42;
const zufall = () => ((s = (s * 1103515245 + 12345) % 2147483648) / 2147483648);
const treffer: Record<string, any[]> = Object.fromEntries(FELDER.map((f) => [f, []]));
for (const [fall, text] of [...texte].sort()) {
  const r = M.lesen(text);
  for (const e of r.erkannt) {
    if (!(e.feld in treffer)) continue;
    const lo = text.toLowerCase();
    const b = String(e.beleg || '').toLowerCase();
    const i = b ? lo.indexOf(b.slice(0, 20)) : -1;
    treffer[e.feld].push({ fall, feld: e.feld, wert: e.wert, beleg: e.beleg, ausschnitt: i >= 0 ? text.slice(Math.max(0, i - 160), i + b.length + 160) : null });
  }
}
const w = fs.createWriteStream(aus);
const zahl: Record<string, any> = { faelle: texte.size };
for (const f of FELDER) {
  const l = treffer[f];
  const idx = l.map((_, i) => i).sort(() => zufall() - 0.5).slice(0, N);
  const gez = new Set(idx);
  l.forEach((x, i) => w.write(JSON.stringify({ ...x, stichprobe: gez.has(i) }) + '\n'));
  const werte: Record<string, number> = {};
  for (const x of l) werte[JSON.stringify(x.wert)] = (werte[JSON.stringify(x.wert)] || 0) + 1;
  zahl[f] = { treffer: l.length, werte };
}
w.end();
console.log(JSON.stringify(zahl));
