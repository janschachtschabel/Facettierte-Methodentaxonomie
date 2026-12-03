import { describe, it, expect } from 'vitest';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import Ajv2020 from 'ajv/dist/2020.js';
import { loadFmtData } from '../src/load-data.js';
import { createValidator } from '../src/validate.js';
import { createSearch } from '../src/suche.js';
import { createMatcher } from '../src/zuordnung.js';
import { ungedeckterBedarf } from '../src/bedarf.js';
import { baueSituation } from '../src/situation.js';
import { gruppenspanne, passtGruppe, personenspanne } from '../src/gruppe.js';
import { buildSchema, exportBaustein } from '../scripts/build-artefacts.js';
import type { PhaseMatchResult } from '../src/types.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..', '..');
const D = loadFmtData(path.join(ROOT, 'data'));
const V = createValidator(D);
const b = (k: string) => D.bausteine.find((x) => x.kennung === k)!;

describe('gruppeMax null heißt keine Obergrenze (D2, Korrektur 25)', () => {
  it('passtGruppe: null schließt nie wegen der Gruppengröße aus, die Untergrenze gilt weiter', () => {
    expect(passtGruppe({ gruppeMin: 1, gruppeMax: null }, 5000)).toBe(true);
    expect(passtGruppe({ gruppeMin: 3, gruppeMax: null }, 2)).toBe(false);
    expect(passtGruppe({ gruppeMin: 2, gruppeMax: 35 }, 36)).toBe(false);
    expect(passtGruppe({ gruppeMin: 2, gruppeMax: 35 }, 35)).toBe(true);
  });

  it('Anzeigehelfer: „ab N, ohne Obergrenze“', () => {
    expect(personenspanne(1, 300)).toBe('1 bis 300 Personen');
    expect(personenspanne(1, null)).toBe('ab 1 Person, ohne Obergrenze');
    expect(personenspanne(4, null)).toBe('ab 4 Personen, ohne Obergrenze');
    expect(personenspanne(2, 2)).toBe('2 Personen');
    expect(gruppenspanne({ gruppeMin: 2, gruppeMax: 35 })).toBe('2–35');
    expect(gruppenspanne({ gruppeMin: 1, gruppeMax: null })).toBe('ab 1, ohne Obergrenze');
    expect(gruppenspanne({ gruppeMin: 2, gruppeMax: 35 }, 'Pers.')).toBe('2–35 Pers.');
    expect(gruppenspanne({ gruppeMin: 1, gruppeMax: null }, 'Pers.')).toBe('ab 1 Pers., ohne Obergrenze');
  });

  it('Suche nach Gruppengröße: ki-tutor bleibt bei 500 Personen, eine Methode bis 35 fällt heraus', () => {
    const S = createSearch(D, V);
    const ids = S.suche({ gruppe: 500 }).map((x) => x.kennung);
    expect(ids).toContain('ki-tutor');
    expect(b('productive-failure').gruppeMax).toBe(35);
    expect(ids).not.toContain('productive-failure');
  });

  it('Planer: ki-tutor hat bei 500 Personen keine Bedarfslücke und steht nicht unter den Ausschlüssen', () => {
    const s = baueSituation({ gruppe: 500 }, D);
    expect(ungedeckterBedarf(b('ki-tutor'), { gruppe: 500 }, s, D)).toBeNull();
    expect(ungedeckterBedarf(b('productive-failure'), { gruppe: 500 }, s, D)).toEqual({ merkmal: 'gruppeMax', grund: 'höchstens 35 Personen' });
    const M = createMatcher(D, V);
    const r = M.zuordnen({ modus: 'phase', lernfunktion: ['konsolidierung'], gruppe: 500 }) as PhaseMatchResult;
    const gruppenAusschluss = r.ausgeschlossen.rahmen.filter((x) => x.merkmal === 'gruppeMax').map((x) => x.baustein);
    expect(gruppenAusschluss.length).toBeGreaterThan(0);
    expect(gruppenAusschluss).not.toContain('ki-tutor');
  });

  it('Schema der Artefakte lässt gruppeMax null zu; der JSON-LD-Export von ki-tutor ist gültig', () => {
    const ajv = new Ajv2020({ strict: false, validateFormats: false, allErrors: true });
    const valid = ajv.compile(buildSchema(D));
    const ok = valid(exportBaustein(D, b('ki-tutor')));
    expect(valid.errors || []).toEqual([]);
    expect(ok).toBe(true);
  });
});
