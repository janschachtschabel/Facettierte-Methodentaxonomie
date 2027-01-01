import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { loadFmtData } from '../src/load-data.js';

const data = loadFmtData(path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../../data'));
const nach = (k: string) => data.bausteine.find((b) => b.kennung === k)!.nachbedingung;

describe('Kurze Einstiege und das Ziel „Problem erschlossen“', () => {
  // Maßstab: Die Methode zeigt ein konkretes Phänomen, Bild oder Problem und endet mit Vermutungen, Deutungen oder offenen Fragen dazu.
  it.each(['stummer-impuls', 'freihandexperiment', 'vermutungen-sammeln', 'vorhersage-aufgabe', 'bild-leitfrage', 'concept-cartoon', 'figurenimpuls'])(
    '%s erschließt das Problem',
    (k) => expect(nach(k)).toContain('problem-erschlossen')
  );
  // Sie aktivieren Vorwissen zu einer beliebigen Frage, bringen aber selbst kein Problem mit.
  it.each(['tps', 'brainstorming', 'abc-liste', 'murmelgruppe', 'blitzlicht'])('%s nicht', (k) => expect(nach(k)).not.toContain('problem-erschlossen'));
});
