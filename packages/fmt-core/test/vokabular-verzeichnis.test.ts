import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { erzeugeVerzeichnis } from '../../../scripts/vokabulare/verzeichnis.mts';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..', '..');

describe('Vokabularverzeichnis (docs/vokabulare, vokabulare/entwurf)', () => {
  const dateien = erzeugeVerzeichnis(ROOT);

  it('stimmt mit den eingecheckten Dateien überein', () => {
    for (const [rel, inhalt] of dateien) {
      const p = path.join(ROOT, rel);
      const ist = fs.existsSync(p) ? fs.readFileSync(p, 'utf8') : '(fehlt)';
      expect(ist === inhalt, `${rel} veraltet: npm run build:vokabulare ausführen`).toBe(true);
    }
    const eingecheckt = fs.readdirSync(path.join(ROOT, 'docs', 'vokabulare')).map((f) => 'docs/vokabulare/' + f);
    expect(eingecheckt.filter((f) => !dateien.has(f)), 'überzählige Dateien in docs/vokabulare').toEqual([]);
  });

  it('README führt Vokabulare, Entwürfe und ungenutzte Dateien', () => {
    const readme = dateien.get('docs/vokabulare/README.md')!;
    expect(readme).toContain('## Vokabulare in Gebrauch');
    expect(readme).toContain('## Entwürfe');
    expect(readme).toContain('## Ungenutzte Vokabulardateien');
    expect(readme).toMatch(/\| `fachbereich` \| .+ \| \d+ \| .*OEH/);
    expect(readme).toContain('materialfunktion');
    expect(readme).toContain('material_properties.json');
  });

  it('legt je Vokabular eine Seite mit allen Werten an', () => {
    const seite = dateien.get('docs/vokabulare/materialfunktion.md')!;
    expect(seite).toContain('Status: Entwurf');
    expect(seite).toContain('| `impuls` | Impuls |');
    expect(dateien.has('vokabulare/entwurf/materialfunktion.ttl')).toBe(true);
  });
});
