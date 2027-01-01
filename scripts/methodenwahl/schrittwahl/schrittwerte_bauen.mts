/**
 * Baut data/schrittwerte.json (Zeile × Methode) aus den gelernten Gewichten Merkmal × Merkmal (lernen_lehrlisten.py --tabelle=…).
 * Nach jeder Änderung an Methoden oder ihren Merkmalen neu laufen lassen; ein Kerntest prüft, dass keine Methode fehlt.
 *
 *   npx tsx scripts/methodenwahl/schrittwahl/schrittwerte_bauen.mts <gewichte.json> [<aus.json>]
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadFmtData } from '../../../packages/fmt-core/src/load-data.js';
import { baueSchrittwerte } from '../../../packages/fmt-core/src/schrittwerte.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..', '..');
const [ein, aus = path.join(ROOT, 'data/schrittwerte.json')] = process.argv.slice(2);
const data = loadFmtData(path.join(ROOT, 'data'));
const t = baueSchrittwerte(JSON.parse(fs.readFileSync(ein, 'utf8')), data.bausteine, data.elementwahl?.profile);
// Eine Zeile je Merkmal, damit Unterschiede lesbar bleiben.
const { zeilen, methoden, grund, ...kopf } = t;
const text = `${JSON.stringify(kopf).slice(0, -1)},
"methoden":${JSON.stringify(methoden)},
"grund":${JSON.stringify(grund)},
"zeilen":{
${Object.keys(zeilen).sort().map((x) => `${JSON.stringify(x)}:${JSON.stringify(zeilen[x])}`).join(',\n')}
}}
`;
fs.writeFileSync(aus, text);
console.log(`${Object.keys(zeilen).length} Zeilen × ${methoden.length} Methoden, ${Math.round(text.length / 1024)} KB: ${aus}`);
