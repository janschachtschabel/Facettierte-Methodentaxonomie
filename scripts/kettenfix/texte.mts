/**
 * Szenariotexte aller Gold-Fälle (w, p, f, q, s) wie in plaene.mts, als JSONL `{fall, text}` in eine lokale Datei.
 * Die Texte werden aus den Testsätzen im Repo erzeugt und nicht eingecheckt.
 *
 *   npx tsx scripts/kettenfix/texte.mts <ausgabe.jsonl>
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const HIER = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const { eingabeText, ladeFaelleReal } = await import(pathToFileURL(path.join(HIER, 'apps/server/test/wlo-real/pruefe.ts')).href);
const zeilen: string[] = [];
const KUERZEL: Record<string, string> = { 'faelle.json': 'w', 'pruefsatz.json': 'p', 'frischsatz.json': 'f' };
for (const datei of Object.keys(KUERZEL))
  for (const f of ladeFaelleReal(datei)) zeilen.push(JSON.stringify({ fall: `${KUERZEL[datei]}-${String(f.wlo_id).slice(0, 8)}`, text: eingabeText(f) }));
for (const f of JSON.parse(fs.readFileSync(path.join(HIER, 'apps/server/test/qualitaet300/faelle.json'), 'utf8')).faelle)
  zeilen.push(JSON.stringify({ fall: `q-${f.id}`, text: f.text }));
for (const z of fs.readFileSync(path.join(HIER, 'evaluation/kettenfix/synth/szenarien.jsonl'), 'utf8').split('\n').filter(Boolean)) {
  const d = JSON.parse(z);
  zeilen.push(JSON.stringify({ fall: d.fall, text: d.text }));
}
fs.writeFileSync(process.argv[2], zeilen.join('\n') + '\n');
console.error(`${zeilen.length} Texte → ${process.argv[2]}`);
