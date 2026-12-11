/**
 * Konsistenzbericht des Datenkerns (Literaturprüfung 11.12.2026, P1).
 * Aufruf: npx tsx scripts/fmt4/konsistenz.mts [--liste]   Zählt Befunde je Regel; --liste nennt jede Methode.
 */
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadFmt4Data, ladeMusterRegister } from '../../packages/fmt-core/src/fmt4/laden.js';
import { pruefeKonsistenz } from '../../packages/fmt-core/src/fmt4/konsistenz.js';

const DATA = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..', 'data');
const d = loadFmt4Data(DATA);
const befunde = pruefeKonsistenz({ profile: d.methoden, facetten: d.facetten, muster: ladeMusterRegister(DATA).muster });
const je = new Map<string, number>();
for (const b of befunde) je.set(`${b.regel} ${b.schwere}`, (je.get(`${b.regel} ${b.schwere}`) ?? 0) + 1);
for (const [k, n] of [...je].sort()) console.log(`${k}: ${n}`);
if (process.argv.includes('--liste')) for (const b of befunde) console.log(`${b.regel}\t${b.schwere}\t${b.kennung}\t${b.text}`);
process.exit(befunde.some((b) => b.schwere === 'fehler') ? 1 : 0);
