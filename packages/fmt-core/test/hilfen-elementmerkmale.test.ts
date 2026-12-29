import { describe, expect, it } from 'vitest';
import { hilfePassung, scoreDifferentiationMatrix } from '../src/index.js';
import { elementwahlAus, stundenwerte } from '../src/elementgewichte.js';

/** Merkmale der Hilfen (data/elementmerkmale.json): Kern ohne Zeichen, „+“ möglich, „-“ eher nicht. */
const daten = {
  hinweis: '',
  merkmale: [{ id: 'zielstruktur', name: 'Zielstruktur', frage: '', gruppe: '', werte: { mindestziel: 'Mindestziel', gemeinsam: 'Gemeinsam' } }],
  elemente: {
    'hilfe:zieltypen-minimal': { zielstruktur: ['mindestziel'] },
    'hilfe:zieltypen-standard': { zielstruktur: ['-mindestziel', 'gemeinsam'] },
    'methode:a': { zielstruktur: ['gemeinsam'] }
  }
};

describe('Hilfen nach den Merkmalen der Stunde', () => {
  it('baut die Profile aller Hilfen mit je einem Gewicht für Passung und Widerspruch', () => {
    const e = elementwahlAus(daten as never, { version: 1, arten: { methode: {} } });
    expect(e.hilfe?.profile['zieltypen-minimal']).toEqual({ zielstruktur: ['mindestziel'] });
    expect(e.hilfe?.gewichte.zielstruktur).toEqual([1, -1]);
  });

  it('Passung steigt mit Treffern am Kern und fällt bei „eher nicht“', () => {
    const e = elementwahlAus(daten as never, { version: 1, arten: { methode: {} } });
    const p = hilfePassung(e, stundenwerte({}, { zielstruktur: { mindestziel: 0.9 } }));
    expect(p('zieltypen-minimal')).toBeGreaterThan(0);
    expect(p('zieltypen-standard')).toBeLessThan(0);
    expect(p('gibt-es-nicht')).toBe(0);
  });

  it('ordnet bei gleicher Matrixwertung nach der Passung, sonst bleibt die Matrix maßgeblich', () => {
    const ohne = scoreDifferentiationMatrix({ selectedValues: { vorwissen: 'vorwissen-gering' }, limit: 50, onlyBestPerCategory: false }).topRecommendations;
    const gleich = ohne.filter((r) => r.normalizedScore === ohne[0].normalizedScore);
    expect(gleich.length).toBeGreaterThan(1);
    const letzte = gleich[gleich.length - 1].id;
    const mit = scoreDifferentiationMatrix({
      selectedValues: { vorwissen: 'vorwissen-gering' },
      limit: 50,
      onlyBestPerCategory: false,
      passung: (id) => (id === letzte ? 5 : 0)
    }).topRecommendations;
    expect(mit[0].id).toBe(letzte);
    expect(mit[0].passung).toBe(5);
    // Wer in der Matrix niedriger steht, rückt nicht vor, auch mit hoher Passung.
    const tiefer = ohne.find((r) => r.normalizedScore < ohne[0].normalizedScore)!;
    const mit2 = scoreDifferentiationMatrix({
      selectedValues: { vorwissen: 'vorwissen-gering' },
      limit: 50,
      onlyBestPerCategory: false,
      passung: (id) => (id === tiefer.id ? 99 : 0)
    }).topRecommendations;
    expect(mit2.findIndex((r) => r.id === tiefer.id)).toBeGreaterThan(mit2.findIndex((r) => r.id === ohne[0].id));
  });
});

describe('Hilfen im Plan', () => {
  it('die Matrix der Teilgruppe trägt die Passung, wenn die Einschränkungen sie mitgeben', async () => {
    const { matrixFuer } = await import('../src/methodAdjustments.js');
    const g = { id: 'g', label: 'G', selectedValues: { vorwissen: 'vorwissen-gering' } };
    const r = matrixFuer(g as never, { gesperrt: [] } as never, { hilfePassung: () => 2 }, 5);
    expect(r.topRecommendations[0].passung).toBe(2);
    expect(matrixFuer(g as never, { gesperrt: [] } as never, {}, 5).topRecommendations[0].passung).toBeUndefined();
  });
});
