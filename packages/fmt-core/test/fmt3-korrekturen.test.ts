import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadFmtData } from '../src/load-data.js';
import { korrekturZustand, wendeKorrekturAn, type Datenkorrektur } from '../scripts/fmt3-korrekturen.js';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const DATA = path.resolve(HERE, '..', '..', '..', 'data');
const D = loadFmtData(DATA);
const KORREKTUREN = (
  JSON.parse(fs.readFileSync(path.join(DATA, 'fmt3', 'katalog', 'datenkorrekturen_3.0.json'), 'utf8')) as { korrekturen: Datenkorrektur[] }
).korrekturen;
const roh = (b: unknown) => b as Record<string, unknown>;

describe('FMT 3.0: Datenkorrekturen 1–25 (D2)', () => {
  it('sind 25 Korrekturen', () => {
    expect(KORREKTUREN.map((k) => k.nr)).toEqual(Array.from({ length: 25 }, (_, i) => i + 1));
  });

  it('alle 25 sind im Bestand umgesetzt', () => {
    const offen = KORREKTUREN.filter((k) => {
      const b = D.bausteine.find((x) => x.kennung === k.methode);
      return !b || korrekturZustand(roh(b), k) !== 'umgesetzt';
    }).map((k) => k.nr);
    expect(offen).toEqual([]);
  });

  it('Name und Alternativnamen jedes Bausteins stimmen mit der 3.0-Methodendatei überein', () => {
    const abweichend: string[] = [];
    for (const b of D.bausteine) {
      const m = JSON.parse(fs.readFileSync(path.join(DATA, 'fmt3', 'methoden', `${b.kennung}.json`), 'utf8')) as {
        name: string;
        alternativnamen: string[];
      };
      if (m.name !== b.name) abweichend.push(`${b.kennung}: name`);
      if (JSON.stringify(m.alternativnamen) !== JSON.stringify(b.alternativname || [])) abweichend.push(`${b.kennung}: alternativname`);
    }
    expect(abweichend).toEqual([]);
  });

  it('ki-tutor hat keine Obergrenze (gruppeMax null)', () => {
    expect(D.bausteine.find((b) => b.kennung === 'ki-tutor')!.gruppeMax).toBeNull();
  });
});

describe('fmt3-korrekturen: Anwendung wie migration_pruefen.py', () => {
  it('ersetzt, entfernt, ergänzt und hängt an; zweimal angewendet ändert nichts', () => {
    const b = { name: 'A (B)', alternativname: ['B', 'C'], hinweis: 'Text.', gruppeMax: 35 };
    const ks: Datenkorrektur[] = [
      { nr: 1, methode: 'x', feld: 'name', bisher: 'A (B)', neu: 'A' },
      { nr: 2, methode: 'x', feld: 'alternativname', entfernen: ['B'] },
      { nr: 3, methode: 'x', feld: 'alternativname', hinzufuegen: ['D'] },
      { nr: 4, methode: 'x', feld: 'hinweis', anhaengen: ' Mehr.' },
      { nr: 5, methode: 'x', feld: 'gruppeMax', bisher: 35, neu: null }
    ];
    let x: Record<string, unknown> = b;
    for (const k of ks) {
      expect(korrekturZustand(x, k)).toBe('anwendbar');
      x = wendeKorrekturAn(x, k);
      expect(korrekturZustand(x, k)).toBe('umgesetzt');
    }
    expect(x).toEqual({ name: 'A', alternativname: ['C', 'D'], hinweis: 'Text. Mehr.', gruppeMax: null });
    for (const k of ks) expect(wendeKorrekturAn(x, k)).toEqual(x);
  });

  it('meldet einen Stand, der weder vor noch nach der Korrektur passt', () => {
    expect(korrekturZustand({ name: 'Z' }, { nr: 1, methode: 'x', feld: 'name', bisher: 'A (B)', neu: 'A' })).toBe('nicht anwendbar');
  });
});
