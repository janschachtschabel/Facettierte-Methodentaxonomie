/**
 * PR 3, Aufgabe 9 – data/fmt3 ist aus dem Betrieb (Entscheidung Jan, 2026-12-08). Wächter: Das Verzeichnis kommt nicht
 * zurück, und kein Code liest einen Pfad data/fmt3. Den früheren Stand liest nur scripts/fmt4/archiv.mjs aus Git.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, it, expect } from 'vitest';
import { loadSuchkernData } from '../../src/suchkern/laden.js';
import { loadFmt4Data } from '../../src/fmt4/laden.js';
import { KATALOG } from '../neuaufnahmen.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..', '..', '..');
const DATA = path.join(ROOT, 'data');

/** Quelltextdateien unter `dir`, rekursiv, ohne node_modules und dist. */
function quellen(dir: string): string[] {
  if (!fs.existsSync(dir)) return [];
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) return e.name === 'node_modules' || e.name === 'dist' ? [] : quellen(p);
    return /\.(m?[jt]sx?|mts)$/.test(e.name) ? [p] : [];
  });
}

describe('ohne data/fmt3', () => {
  it('das Verzeichnis data/fmt3 gibt es nicht mehr', () => {
    expect(fs.existsSync(path.join(DATA, 'fmt3'))).toBe(false);
  });

  it('kein Code liest einen Pfad data/fmt3 (außer scripts/fmt4/archiv.mjs)', () => {
    const orte = [
      ...['packages', 'apps'].flatMap((o) =>
        fs.readdirSync(path.join(ROOT, o)).flatMap((p) => [path.join(ROOT, o, p, 'src'), path.join(ROOT, o, p, 'scripts')])
      ),
      path.join(ROOT, 'scripts')
    ];
    const MUSTER = /data['"/, ]+fmt3/;
    const treffer: string[] = [];
    for (const d of orte.flatMap(quellen)) {
      if (d.endsWith(path.join('scripts', 'fmt4', 'archiv.mjs'))) continue;
      fs.readFileSync(d, 'utf8')
        .split('\n')
        .forEach((z, i) => {
          if (/^\s*(\*|\/\/|\/\*)/.test(z) || /provenienz/.test(z)) return; // Kommentare und Herkunftsangaben
          if (MUSTER.test(z)) treffer.push(`${path.relative(ROOT, d)}:${i + 1}: ${z.trim()}`);
        });
    }
    expect(treffer).toEqual([]);
  });

  it('die Lader laden ohne data/fmt3', () => {
    expect(loadFmt4Data(DATA).methoden.length).toBe(KATALOG);
    const f3 = loadSuchkernData(DATA);
    expect(f3.methoden.length).toBe(KATALOG);
    expect(f3.vokabulare.length).toBeGreaterThan(0);
  });
});
