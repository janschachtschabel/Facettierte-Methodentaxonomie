/**
 * Zugriff auf den FMT-3-Stand nach seinem Abschied aus `data/`: Die Pflege- und Migrationsskripte lesen ihn aus der
 * Git-Historie, nicht mehr aus dem Arbeitsverzeichnis.
 *
 * - ARCHIV_COMMIT: Ausgangsstand der Migration nach FMT 4.0 (feat/taxonomie-vollausnutzung), gegen den
 *   migrate.mjs, verlusttest.mjs und das Migrationsregister geprüft sind.
 * - LETZTER_STAND: letzter Commit, der `data/fmt3` geändert hat (Freigaben vom 2026-12-08); Quelle für den
 *   Nachtrag aus dem Archiv (archiv-nachtrag.mts).
 *
 * `archiv(argv)` liest Pfade relativ zu `data/` (z. B. `fmt3/taxonomie/merkmale_3.2.json`). Mit `--quelle <ordner>`
 * aus einem Ordner mit derselben Struktur wie `data/`, sonst per `git show`/`git ls-tree` am Commit; `--archiv-commit`
 * wählt einen anderen Commit. Unbekannte Dateien ergeben `null` bzw. eine leere Liste.
 */
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

export const ARCHIV_COMMIT = '3d3d7fc';
export const LETZTER_STAND = 'a3c6086';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');

const argWert = (argv, name) => {
  const i = argv.indexOf(name);
  return i >= 0 ? argv[i + 1] : undefined;
};

/** true, wenn der Commit im lokalen Klon vorhanden ist (flache Klone der CI haben ihn nicht). */
export function commitVorhanden(commit = ARCHIV_COMMIT) {
  try {
    execFileSync('git', ['cat-file', '-e', `${commit}^{commit}`], { cwd: ROOT, stdio: 'ignore' });
    return true;
  } catch {
    return false;
  }
}

/**
 * @param {string[]} [argv]
 * @param {{ commit?: string }} [optionen]
 * @returns {{ lies(rel: string): string | null; liesJson(rel: string): any; liste(rel: string): string[]; quelle: string }}
 */
export function archiv(argv = process.argv, { commit = ARCHIV_COMMIT } = {}) {
  const ordner = argWert(argv, '--quelle');
  const am = argWert(argv, '--archiv-commit') ?? commit;
  if (ordner) {
    const basis = path.resolve(ordner);
    const lies = (rel) => {
      const p = path.join(basis, rel);
      return fs.existsSync(p) && fs.statSync(p).isFile() ? fs.readFileSync(p, 'utf8') : null;
    };
    const liste = (rel) => {
      const p = path.join(basis, rel);
      return fs.existsSync(p) && fs.statSync(p).isDirectory() ? fs.readdirSync(p).sort() : [];
    };
    return { lies, liesJson: (rel) => json(lies(rel)), liste, quelle: basis };
  }
  const git = (args) => execFileSync('git', args, { cwd: ROOT, encoding: 'utf8', maxBuffer: 1 << 26, stdio: ['ignore', 'pipe', 'ignore'] });
  const lies = (rel) => {
    try {
      return git(['show', `${am}:data/${rel}`]);
    } catch {
      return null;
    }
  };
  const liste = (rel) => {
    try {
      return git(['ls-tree', '--name-only', `${am}:data/${rel}`]).split('\n').filter(Boolean).sort();
    } catch {
      return [];
    }
  };
  return { lies, liesJson: (rel) => json(lies(rel)), liste, quelle: `git:${am}` };
}

const json = (text) => (text === null ? null : JSON.parse(text));
