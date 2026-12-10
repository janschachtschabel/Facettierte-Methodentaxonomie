/** Der Suchvertrag nennt je Kategorie Facetten-IDs des Registers (data/fmt4/facetten.json), keine F-Codes von FMT 3. */
import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const FMT4 = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..', '..', '..', 'data', 'fmt4');
const lies = (p: string) => JSON.parse(fs.readFileSync(path.join(FMT4, p), 'utf8'));
const reg = lies('facetten.json');
const ids = new Set<string>([
  ...[...reg.methoden_facetten, ...reg.szenario_facetten, ...reg.szenario_vorgesehen].map((f: { id: string }) => f.id),
  ...reg.anfragevertrag.map((f: { facette: string }) => f.facette)
]);

describe('Suchvertrag: Facetten-IDs statt F-Codes', () => {
  for (const datei of ['suche/vertrag.json', 'suche/vertrag-ergaenzung.json']) {
    it(`${datei}: jede Kategorie hat facetten aus dem Register (oder erweitert eine des Vertrags) und kein merkmal`, () => {
      const v = lies(datei);
      const basis = lies('suche/vertrag.json').kategorien as Record<string, Record<string, unknown>>;
      for (const [k, c] of Object.entries(v.kategorien as Record<string, Record<string, unknown>>)) {
        expect(c.merkmal, k).toBeUndefined();
        // Die Ergänzung darf eine Kategorie des Vertrags erweitern; deren Facetten stehen dann im Vertrag.
        if (datei !== 'suche/vertrag.json' && !c.facetten && basis[k]) continue;
        expect(Array.isArray(c.facetten), k).toBe(true);
        for (const id of c.facetten as string[]) expect(ids.has(id), `${k}: ${id}`).toBe(true);
      }
    });
  }

  it('jede vorgesehene Szenariofacette steht bei den Kategorien, die ihre Anmerkung nennt („Prüfung 4. 12.: …“)', () => {
    const k = lies('suche/vertrag.json').kategorien as Record<string, { facetten?: string[] }>;
    for (const f of reg.szenario_vorgesehen as Array<{ id: string; anmerkung?: string }>) {
      const m = /Prüfung 4\. 12\.: ([^)]+?)\)?\.?$/.exec(f.anmerkung ?? '');
      if (!m) continue;
      for (const kat of m[1]!.split(',').map((x) => x.trim())) expect(k[kat]?.facetten ?? [], `${kat} → ${f.id}`).toContain(f.id);
    }
  });
});
