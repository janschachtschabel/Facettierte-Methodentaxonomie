/** Die 770 Szenarien des Gold-Satzes (evaluation/kettenfix) mit Text, Kennung w-/p-/f-<wlo> und q-<nr>. */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { eingabeText, ladeFaelleReal } from '../../apps/server/test/wlo-real/pruefe.js';
import { ladeFaelle300 } from '../../apps/server/test/qualitaet300/pruefe.js';

export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const SAETZE: Record<string, string> = { 'faelle.json': 'w', 'pruefsatz.json': 'p', 'frischsatz.json': 'f' };

export function goldFaelle(): Array<{ fall: string; text: string }> {
  const out: Array<{ fall: string; text: string }> = [];
  for (const [datei, k] of Object.entries(SAETZE))
    for (const f of ladeFaelleReal(datei)) out.push({ fall: `${k}-${String(f.wlo_id).slice(0, 8)}`, text: eingabeText(f) });
  for (const f of ladeFaelle300()) out.push({ fall: `q-${f.id}`, text: f.text });
  return out;
}

/** Sollwerte der Anfrageparameter je Fall: Feld → [Wert(e), "t" im Text genannt | "e" erschlossen]. */
export function parameterGold(): Map<string, Record<string, [unknown, 't' | 'e']>> {
  const zeilen = fs.readFileSync(path.join(ROOT, 'evaluation/kettenfix/parameter-gold.jsonl'), 'utf8').trim().split('\n');
  return new Map(zeilen.map((z) => JSON.parse(z) as { fall: string; p: Record<string, [unknown, 't' | 'e']> }).map((j) => [j.fall, j.p]));
}
