import { describe, it, expect } from 'vitest';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadFmtData } from '../src/load-data.js';
import { createMatcher, createValidator } from '../src/index.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..', '..');
const D = loadFmtData(path.join(ROOT, 'data'));
const M = createMatcher(D, createValidator(D));

const zeit = (anfrage: Record<string, unknown>) =>
  M.zuordnen({ modus: 'ablauf', ...anfrage }).pflichtangaben?.angenommen?.find((x) => x.feld === 'zeit');

// Without a stated time the plan assumes the usual length of one session in the given area of education: one lesson of
// 45 minutes at school and in vocational education, a double period of 90 minutes in higher and adult education.
describe('Angenommene Dauer je Bildungsbereich', () => {
  it.each([
    ['primar', 45],
    ['sek1', 45],
    ['sek2', 45],
    ['berufsbildung', 45],
    ['hochschule', 90],
    ['erwachsenenbildung', 90]
  ])('%s: %i Minuten', (bildungsstufe, min) => {
    const z = zeit({ text: 'Photosynthese einführen', bildungsstufe });
    expect(z?.wert).toBe(min);
    expect(z?.grund).toContain(`${min} Minuten`);
  });

  it('nutzt auch den Bildungsbereich aus dem Text', () => {
    expect(zeit({ text: 'Seminar an der Hochschule: Photosynthese einführen' })?.wert).toBe(90);
  });

  it('nimmt ohne Bildungsbereich eine Schulstunde an', () => {
    expect(zeit({ text: 'Einstieg Photosynthese' })?.wert).toBe(45);
  });

  it('lässt eine genannte Zeit unverändert', () => {
    const r = M.zuordnen({ modus: 'ablauf', text: 'Photosynthese einführen, 60 Minuten', bildungsstufe: 'hochschule' });
    expect(r.pflichtangaben?.angenommen?.some((x) => x.feld === 'zeit')).toBeFalsy();
    expect(r.pruefung?.dauerMin).toBeLessThanOrEqual(60);
  });
});
