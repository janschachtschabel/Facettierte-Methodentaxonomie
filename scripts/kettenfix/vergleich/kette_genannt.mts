/**
 * Nennt der Text die Kette, die das Sprachmodell als zieltyp gesetzt hat? Ausgabe nur Kennung, Kette und ja/nein, keine Texte.
 *
 *   npx tsx scripts/kettenfix/vergleich/kette_genannt.mts <Texte.jsonl mit fall und text> <TA.jsonl oder TN.jsonl> <ziel.jsonl>
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { nenntAblauf } from '../../../packages/fmt-core/src/zielart.ts';
import type { Funktionskette } from '../../../packages/fmt-core/src/types.ts';

const [texte, antworten, ziel] = process.argv.slice(2);
if (!ziel) throw new Error('Drei Dateien nötig, siehe Kopf dieses Skripts.');
const zeilen = (p: string) => fs.readFileSync(p, 'utf8').split('\n').filter(Boolean).map((z) => JSON.parse(z));
const ketten: Funktionskette[] = JSON.parse(fs.readFileSync(path.join(path.dirname(fileURLToPath(import.meta.url)), '../../../data/ketten.json'), 'utf8'));
const text = new Map(zeilen(texte).map((d) => [d.fall, String(d.text)]));
const erg = zeilen(antworten).flatMap((d) => {
  const kette = ketten.find((k) => k.id === d.antwort.zieltyp);
  if (!kette) return [];
  if (!text.has(d.fall)) throw new Error(`Kein Text zu ${d.fall}`);
  return [{ fall: d.fall, zieltyp: kette.id, genannt: nenntAblauf(text.get(d.fall)!, kette) }];
});
fs.writeFileSync(ziel, erg.map((x) => JSON.stringify(x)).join('\n') + '\n');
console.log(`${erg.length} Fälle mit zieltyp, davon im Text genannt: ${erg.filter((x) => x.genannt).length}`);
