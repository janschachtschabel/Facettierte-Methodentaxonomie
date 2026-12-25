/**
 * Liest Texte mit dem Stundenleser des Servers (ONNX, Tokenizer in JavaScript) und schreibt sie im Format der Vorhersagen.
 * Der Vergleich mit den Vorhersagen aus dem Training zeigt, ob Export und Tokenizer im Server dasselbe lesen.
 *
 *   npx tsx scripts/kettenfix/leser_lauf.mts <modellordner> <texte.jsonl> <ausgabe.jsonl> [fp32|fp16|int8] [vorhersagen.jsonl]
 */
import fs from 'node:fs';
import { loadStundenleser, type Lesung, type StundenleserVariante } from '../../apps/server/src/embeddings/stundenleser.js';

const [ordner, texte, aus, variante = 'fp32', bezug] = process.argv.slice(2);
const zeilen = (datei: string) => fs.readFileSync(datei, 'utf8').split('\n').filter(Boolean).map((z) => JSON.parse(z));
const leser = await loadStundenleser(ordner, variante as StundenleserVariante);
if (!leser) throw new Error(`kein Modell (${variante}) in ${ordner}`);

const erwartet = new Map<string, Lesung>(bezug ? zeilen(bezug).map((z) => [z.fall, z]) : []);
const faelle = zeilen(texte).filter((z) => !bezug || erwartet.has(z.fall));
const ungleich: Record<string, number> = {};
const ergebnis: string[] = [];
for (const { fall, text } of faelle) {
  const lesung = await leser.lies(text);
  ergebnis.push(JSON.stringify({ fall, ...lesung }));
  for (const ziel of bezug ? leser.koepfe.ziele : []) {
    const soll = erwartet.get(fall)![ziel];
    const gleich = lesung[ziel].werte ? JSON.stringify(lesung[ziel].werte) === JSON.stringify(soll.werte) : lesung[ziel].wert === soll.wert;
    if (!gleich) ungleich[ziel] = (ungleich[ziel] ?? 0) + 1;
  }
}
fs.writeFileSync(aus, ergebnis.join('\n') + '\n');
console.log(`${faelle.length} Texte gelesen (${leser.modelId})`, bezug ? `abweichende Werte je Merkmal: ${JSON.stringify(ungleich)}` : '');
