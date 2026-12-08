/**
 * PR 3, Aufgabe 8 – Pflege- und Migrationsskripte lesen den FMT-3-Stand über scripts/fmt4/archiv.mjs aus der
 * Git-Historie, nicht aus data/fmt3.
 */
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, it, expect } from 'vitest';
import { archiv, commitVorhanden, ARCHIV_COMMIT } from '../../../../scripts/fmt4/archiv.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..', '..', '..');

describe('archiv()', () => {
  it.skipIf(!commitVorhanden())('liest aus Git am Archiv-Commit', () => {
    const a = archiv([]);
    expect(a.quelle).toBe(`git:${ARCHIV_COMMIT}`);
    expect((a.lies('fmt3/VERSION') || '').trim()).not.toBe('');
    expect(a.liesJson('fmt3/taxonomie/merkmale_3.2.json').attributes.length).toBeGreaterThan(0);
    expect(a.liste('fmt3/methoden').length).toBeGreaterThan(300);
    expect(a.lies('fmt3/gibt-es-nicht.json')).toBeNull();
    expect(a.liste('fmt3/gibt-es-nicht')).toEqual([]);
  });

  it('liest mit --quelle aus einem Ordner', () => {
    const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'archiv-'));
    fs.mkdirSync(path.join(tmp, 'fmt3', 'methoden'), { recursive: true });
    fs.writeFileSync(path.join(tmp, 'fmt3', 'VERSION'), '9.9.9\n');
    fs.writeFileSync(path.join(tmp, 'fmt3', 'methoden', 'b.json'), '{"kennung":"b"}');
    fs.writeFileSync(path.join(tmp, 'fmt3', 'methoden', 'a.json'), '{"kennung":"a"}');
    const a = archiv(['node', 'x', '--quelle', tmp]);
    expect(a.quelle).toBe(tmp);
    expect(a.lies('fmt3/VERSION')).toBe('9.9.9\n');
    expect(a.liesJson('fmt3/methoden/a.json')).toEqual({ kennung: 'a' });
    expect(a.liste('fmt3/methoden')).toEqual(['a.json', 'b.json']);
    expect(a.lies('fmt3/gibt-es-nicht.json')).toBeNull();
    expect(a.liesJson('fmt3/gibt-es-nicht.json')).toBeNull();
    expect(a.liste('fmt3/gibt-es-nicht')).toEqual([]);
  });
});

describe('Wächter: Skripte lesen data/fmt3 nur über das Archiv', () => {
  const ordner = [path.join(ROOT, 'scripts', 'fmt4'), ...['packages', 'apps'].flatMap((o) =>
    fs.readdirSync(path.join(ROOT, o)).map((p) => path.join(ROOT, o, p, 'scripts')).filter((p) => fs.existsSync(p))
  )];
  const dateien = ordner.flatMap((o) => fs.readdirSync(o).filter((f) => /\.(m?[jt]s)$/.test(f)).map((f) => path.join(o, f)));
  // Ein Pfad data/fmt3: Segmente 'data', 'fmt3' oder ein Datenordner gefolgt von 'fmt3' in path.join/resolve, oder die
  // Zeichenkette 'data/fmt3/…'. Testgut unter test/fixtures/fmt3 ist erlaubt.
  const VERBOTEN = [/['"]data['"]\s*,\s*['"]fmt3['"]/, /\b(dataDir|DATA|DATA_DIR|QUELLE)\s*,\s*['"]fmt3/i, /['"`]data\/fmt3\//];

  it('findet die Skripte', () => {
    expect(dateien.some((d) => d.endsWith('archiv.mjs'))).toBe(true);
    expect(dateien.length).toBeGreaterThan(10);
  });

  it('kein Skript baut einen Pfad nach data/fmt3', () => {
    const treffer: string[] = [];
    for (const d of dateien) {
      if (d.endsWith(path.join('fmt4', 'archiv.mjs'))) continue;
      fs.readFileSync(d, 'utf8')
        .split('\n')
        .forEach((z, i) => {
          if (/^\s*(\*|\/\/)/.test(z)) return; // Kommentare
          if (VERBOTEN.some((r) => r.test(z))) treffer.push(`${path.relative(ROOT, d)}:${i + 1}: ${z.trim()}`);
        });
    }
    expect(treffer).toEqual([]);
  });
});
