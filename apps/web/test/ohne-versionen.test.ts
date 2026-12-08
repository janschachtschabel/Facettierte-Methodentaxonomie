/**
 * Wächter: Die Oberfläche nennt keine Version der Taxonomie (FMT 2/3, „2.1“, „3.0“ …) und keine Merkmalscodes (F01–F59,
 * E50). Geprüft werden JSX-Text und String-Literale mit Leerzeichen (Sätze, Beschriftungen) in apps/web/src; Kommentare
 * und reine Schlüssel wie 'F03' zählen nicht. Ausgenommen sind die Tabellen früherer Namen auf der API-Seite.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import ts from 'typescript';
import { describe, it, expect } from 'vitest';

const SRC = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', 'src');
// Versionsnummer nur frei stehend (nicht in „Apache-2.0“, „gemini-2.5“, „llama3.2“ oder einem SVG-Pfad).
const MUSTER = /FMT ?[23]|FMT-[23]|(?<![\w.=-])[23]\.[0-9](?![\d.])|\bF[0-5][0-9]\b|\bE50\b/;
const KEIN_TEXT = [/^[MmLlHhVvCcSsQqTtAaZz0-9 .,-]+$/, /Apache/, /<\?xml/, /<style>/];
const AUSNAHMEN = /^(FRUEHERE_|BEENDETE_PFADE)/;

function dateien(dir: string): string[] {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    const p = path.join(dir, e.name);
    return e.isDirectory() ? dateien(p) : /\.tsx?$/.test(e.name) ? [p] : [];
  });
}

/** Liegt der Knoten in einer Konstanten, deren Name eine Ausnahme ist? */
function inAusnahme(n: ts.Node): boolean {
  for (let p: ts.Node | undefined = n; p; p = p.parent) if (ts.isVariableDeclaration(p) && ts.isIdentifier(p.name) && AUSNAHMEN.test(p.name.text)) return true;
  return false;
}

function fundstellen(datei: string): string[] {
  const quelle = ts.createSourceFile(datei, fs.readFileSync(datei, 'utf8'), ts.ScriptTarget.Latest, true, datei.endsWith('.tsx') ? ts.ScriptKind.TSX : ts.ScriptKind.TS);
  const out: string[] = [];
  const pruefe = (n: ts.Node, text: string, nurSaetze: boolean) => {
    if (nurSaetze && !/\s/.test(text.trim())) return;
    if (KEIN_TEXT.some((r) => r.test(text.trim()))) return;
    const m = text.match(MUSTER);
    if (m && !inAusnahme(n)) out.push(`${path.relative(SRC, datei)}:${quelle.getLineAndCharacterOfPosition(n.getStart()).line + 1}: „${m[0]}“ in „${text.trim().slice(0, 90)}“`);
  };
  const gehe = (n: ts.Node) => {
    if (ts.isJsxText(n)) pruefe(n, n.text, false);
    else if (ts.isStringLiteral(n) || ts.isNoSubstitutionTemplateLiteral(n)) pruefe(n, n.text, true);
    else if (ts.isTemplateHead(n) || ts.isTemplateMiddle(n) || ts.isTemplateTail(n)) pruefe(n, n.text, true);
    if (!ts.isImportDeclaration(n) && !ts.isExportDeclaration(n)) ts.forEachChild(n, gehe);
  };
  gehe(quelle);
  return out;
}

describe('Oberfläche ohne Versionsnamen und Merkmalscodes', () => {
  it('kein JSX-Text und kein Satz-Literal in apps/web/src nennt FMT 2/3, eine Versionsnummer, F-Codes oder E50', () => {
    const treffer = dateien(SRC).flatMap(fundstellen);
    expect(treffer).toEqual([]);
  });

  it('der Wächter findet, was er finden soll', () => {
    const probe = path.join(SRC, '..', 'test', '__probe.tsx');
    fs.writeFileSync(probe, "const a = 'Stand in FMT 3.0';\nconst b = 'F03';\nexport const X = () => <p>Merkmal F14 und {a}{b}</p>;\n");
    try {
      const f = fundstellen(probe);
      expect(f.length).toBe(2);
      expect(f.join(' ')).toContain('FMT 3');
      expect(f.join(' ')).toContain('F14');
    } finally {
      fs.unlinkSync(probe);
    }
  });
});
