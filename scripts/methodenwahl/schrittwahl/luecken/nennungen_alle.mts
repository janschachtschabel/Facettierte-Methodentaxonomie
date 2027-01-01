/**
 * Genannte Methoden je Anfrage nach der Namenserkennung dieses Stands (mentions.ts), für alle WLO-Fälle der Falten und die
 * zurückgehaltenen Abläufe. Zum Vergleich zweier Stände (neu erkannte Nennungen, Genauigkeit gegen die verwendeten Methoden).
 *
 *   npx tsx scripts/methodenwahl/schrittwahl/luecken/nennungen_alle.mts <falten-a2> <daten> <aus.jsonl>
 * Ausgabe privat: fall, satz, genannt (Kennungen, ohne Hilfen), verwendet.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createMentionDetector, type FmtData } from '../../../../packages/fmt-core/src/index.js';
import { loadFmtData } from '../../../../packages/fmt-core/src/load-data.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..', '..', '..');
const zeilen = (p: string) => fs.readFileSync(p, 'utf8').split('\n').filter(Boolean).map((z) => JSON.parse(z));
const [ordner, daten, aus] = process.argv.slice(2);
const D = loadFmtData(path.join(ROOT, 'data')) as FmtData;
const det = createMentionDetector(D);
const text = (p: string) => new Map<string, string>(zeilen(p).map((d) => {
  const k: string = d.kopf ?? '';
  const i = k.indexOf('Ziel (Anfrage):');
  return [d.fall, i >= 0 ? k.slice(i + 15).trim() : ''];
}));
const out: string[] = [];
const tw = text(path.join(daten, 'texte-wlo.jsonl'));
for (let f = 0; f < 5; f++)
  for (const c of zeilen(path.join(ordner, `faelle-${f}.jsonl`)))
    out.push(JSON.stringify({ fall: c.fall, satz: 'wlo', gruppe: c.gruppe, genannt: [...new Set(det.detect(tw.get(c.fall) ?? '').filter((m) => !m.hilfe).map((m) => m.kennung))], verwendet: c.methoden }));
const tz = text(path.join(daten, 'texte-zurueck.jsonl'));
for (const c of zeilen(path.join(daten, 'faelle-zurueck.jsonl')))
  out.push(JSON.stringify({ fall: c.fall, satz: 'zurueck', genannt: [...new Set(det.detect(tz.get(c.fall) ?? '').filter((m) => !m.hilfe).map((m) => m.kennung))], verwendet: c.verwendet ?? [] }));
fs.writeFileSync(aus, out.join('\n') + '\n');
console.log('fertig', out.length);
