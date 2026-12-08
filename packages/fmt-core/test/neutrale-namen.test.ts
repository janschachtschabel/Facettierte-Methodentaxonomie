/**
 * Wächter (Schritt 4, Aufgabe 6): Kein Datei- oder Ordnername und kein Bezeichner in apps/*\/src und packages/*\/src trägt
 * die frühere Fassung im Namen (fmt3, Fmt3, FMT3). Ausgenommen sind Datenfelder, die so in data/fmt4 stehen (Eigenschaft
 * `fmt3` in kuration, Aussagen, Evidenz und Anfragevertrag; Schlüssel wie `fmt3_abgeloest`), frühere Werkzeugnamen in
 * Zeichenketten und Kommentare.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import ts from 'typescript';
import { describe, it, expect } from 'vitest';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..', '..');
const QUELLEN = ['apps/web/src', 'apps/server/src', 'packages/fmt-core/src'];
const ALT = /fmt3/i;

function dateien(dir: string): string[] {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    const p = path.join(dir, e.name);
    return e.isDirectory() ? [p, ...dateien(p)] : [p];
  });
}

/** Datenfeld: Eigenschaft `fmt3` oder `fmt3_…` (Zugriff, Typ-Signatur oder Objektschlüssel), kein eigener Name. */
function istDatenfeld(n: ts.Identifier): boolean {
  if (!/^fmt3(_|$)/.test(n.text)) return false;
  const p = n.parent;
  return (ts.isPropertyAccessExpression(p) && p.name === n) || ts.isPropertySignature(p) || ts.isPropertyAssignment(p) || ts.isBindingElement(p);
}

describe('neutrale Namen ohne frühere Fassung', () => {
  const alle = QUELLEN.flatMap((q) => dateien(path.join(ROOT, q)));

  it('kein Datei- oder Ordnername nennt fmt3', () => {
    expect(alle.filter((p) => ALT.test(path.basename(p))).map((p) => path.relative(ROOT, p))).toEqual([]);
  });

  it('kein Bezeichner nennt fmt3 (Datenfelder ausgenommen)', () => {
    const treffer: string[] = [];
    for (const datei of alle.filter((p) => /\.tsx?$/.test(p))) {
      const quelle = ts.createSourceFile(datei, fs.readFileSync(datei, 'utf8'), ts.ScriptTarget.Latest, true, datei.endsWith('.tsx') ? ts.ScriptKind.TSX : ts.ScriptKind.TS);
      const gehe = (n: ts.Node) => {
        if (ts.isIdentifier(n) && ALT.test(n.text) && !istDatenfeld(n))
          treffer.push(`${path.relative(ROOT, datei)}:${quelle.getLineAndCharacterOfPosition(n.getStart()).line + 1} ${n.text}`);
        ts.forEachChild(n, gehe);
      };
      gehe(quelle);
    }
    expect(treffer).toEqual([]);
  });
});
