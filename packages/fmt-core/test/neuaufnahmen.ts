/**
 * Methoden, die nach der Migration neu in den Katalog kamen (provenienz.neu_4_1). Sie haben keine Herkunft aus FMT 2.1
 * oder FMT 3 und keinen Eintrag in den Ausgangsständen (Fixtures, Goldantworten); Vergleiche mit diesen Ständen lassen
 * sie aus, Zählungen des Katalogs schließen sie ein.
 * Erste Neuaufnahme: transferaufgabe (Jan, 2026-12-11, realer WLO-Testsatz).
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..', '..', 'data', 'fmt4', 'methoden');

export const NEUAUFNAHMEN: ReadonlySet<string> = new Set(
  fs
    .readdirSync(DIR)
    .filter((f) => f.endsWith('.json'))
    .map((f) => JSON.parse(fs.readFileSync(path.join(DIR, f), 'utf8')) as { kennung: string; provenienz?: { neu_4_1?: unknown } })
    .filter((p) => p.provenienz?.neu_4_1)
    .map((p) => p.kennung)
);

/** Katalog im Ausgangsstand der Vergleichstests (345 Methoden) plus Neuaufnahmen. */
export const KATALOG_AUSGANG = 345;
export const KATALOG = KATALOG_AUSGANG + NEUAUFNAHMEN.size;
