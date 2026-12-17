import { describe, it, expect } from 'vitest';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import fs from 'node:fs';
import { loadFmtData } from '../src/load-data.js';
import { createMatcher, createValidator } from '../src/index.js';

/**
 * Stundenmerkmale (Kettenfix 2026-12-17, Bericht 3.10): sieben Szenario-Merkmale der Stunde als Anfragefelder.
 */
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..', '..');
const D = loadFmtData(path.join(ROOT, 'data'));
const M = createMatcher(D, createValidator(D));
const SCHEMES: any[] = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/vocab.json'), 'utf8')).schemes;
export const STUNDENMERKMALE = ['ausgangspunkt', 'arbeitsgegenstand', 'hauptarbeitsform', 'stundenprodukt', 'stundenfunktion', 'sozialform', 'vorlauf'];

describe('Stundenmerkmale: Felder', () => {
  it('jedes Merkmal ist ein Code-Feld mit den Werten seines Schemas', () => {
    const felder = new Map(M.felder().map((f) => [f.feld, f]));
    for (const m of STUNDENMERKMALE) {
      const f = felder.get(m);
      expect(f?.typ, m).toBe('code');
      const schema = SCHEMES.find((s: any) => s.id === m) as any;
      expect(f!.werte!.map((w) => w.code)).toEqual(schema.werte.map((w: any) => w.id));
    }
  });

  it('gültige Werte werden angenommen, unbekannte abgelehnt', () => {
    expect(() => M.zuordnen({ text: 'Mathematik, Klasse 7, 45 Minuten', sozialform: 'stationen', vorlauf: 'keiner' })).not.toThrow();
    expect(() => M.zuordnen({ text: 'Mathematik, Klasse 7, 45 Minuten', sozialform: 'mondbasis' })).toThrow(/sozialform/);
  });
});
