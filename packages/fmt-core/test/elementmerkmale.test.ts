import { describe, expect, it } from 'vitest';
import { elementAngaben, elementKennung, type Elementmerkmale } from '../src/index.js';

const DATEN: Elementmerkmale = {
  hinweis: 'von Sprachmodellen',
  merkmale: [
    { id: 'm', name: 'Merkmal', frage: 'Welches?', gruppe: 'G', facette: 'method.x', werte: { a: 'Wert A', b: 'Wert B', c: 'Wert C' } },
    { id: 'n', name: 'Noch eins', frage: 'Was?', gruppe: 'G', werte: { a: 'Ja' } }
  ],
  elemente: { 'methode:x': { m: ['a', '+b', '-c'] }, 'grossmethode:y': { n: ['a'], m: ['+b'] } }
};

describe('elementAngaben', () => {
  it('trennt Kern, möglich und nicht zugehörig und nennt den Klartext', () => {
    expect(elementAngaben(DATEN, 'methode:x')).toEqual([
      {
        id: 'm',
        name: 'Merkmal',
        frage: 'Welches?',
        gruppe: 'G',
        facette: 'method.x',
        kern: [{ code: 'a', label: 'Wert A' }],
        moeglich: [{ code: 'b', label: 'Wert B' }],
        nicht: [{ code: 'c', label: 'Wert C' }]
      }
    ]);
  });
  it('ordnet nach dem Katalog, nicht nach der Reihenfolge in den Daten', () => {
    expect(elementAngaben(DATEN, 'grossmethode:y')!.map((a) => a.id)).toEqual(['m', 'n']);
  });
  it('kennt unbekannte Elemente nicht, auch keine Namen aus Object', () => {
    expect(elementAngaben(DATEN, 'methode:fehlt')).toBeUndefined();
    expect(elementAngaben(DATEN, 'constructor')).toBeUndefined();
  });
});

describe('elementKennung', () => {
  it('findet Methode und Großmethode auch ohne Vorsilbe und über frühere Kennungen', () => {
    expect(elementKennung(DATEN, 'x')).toBe('methode:x');
    expect(elementKennung(DATEN, 'y')).toBe('grossmethode:y');
    expect(elementKennung(DATEN, 'methode:y')).toBe('grossmethode:y');
    expect(elementKennung(DATEN, 'alt', { alt: 'x' })).toBe('methode:x');
    expect(elementKennung(DATEN, 'ansatz:x')).toBeUndefined();
  });
  it('nimmt Ansätze auch mit der Kennung aus GET /api/ansaetze', () => {
    const daten = { ...DATEN, elemente: { 'ansatz:spielbasiert': { n: ['a'] } } };
    expect(elementKennung(daten, 'approach.spielbasiert')).toBe('ansatz:spielbasiert');
    expect(elementKennung(daten, 'approach.fehlt')).toBeUndefined();
  });
});
