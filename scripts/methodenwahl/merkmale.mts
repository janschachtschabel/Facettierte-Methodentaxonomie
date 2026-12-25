/**
 * Methodenmerkmale für das Training der Methodenwerte, mit derselben Funktion wie zur Laufzeit.
 *
 *   npx tsx scripts/methodenwahl/merkmale.mts <ausgabe.json>
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadFmtData } from '../../packages/fmt-core/src/load-data.js';
import { methodenmerkmaleFuerWerte } from '../../packages/fmt-core/src/methodenwerte.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const D = loadFmtData(path.join(ROOT, 'data'));
const aus: Record<string, { merkmale: string[]; reichweite: string }> = {};
for (const b of D.bausteine) if (b.eintragsart !== 'hilfe') aus[b.kennung] = { merkmale: methodenmerkmaleFuerWerte(b), reichweite: b.reichweite };
fs.writeFileSync(process.argv[2], JSON.stringify(aus));
console.log(`${Object.keys(aus).length} Methoden → ${process.argv[2]}`);
