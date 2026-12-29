import { describe, expect, it } from 'vitest';
import { elementGruende, elementteil, elementwahlAus, merkmaleFehler, stundenwerte, type Elementgewichte } from '../src/elementgewichte.js';

const gewichte: Elementgewichte['arten'][string] = { sozialform: [1, -0.5], 'wer-mit-wem': [0.4, -0.2] };

describe('stundenwerte', () => {
  it('nimmt Angaben ganz, Lesungen mit ihrer Wahrscheinlichkeit, und schreibt Namen wie an den Elementen', () => {
    const s = stundenwerte({ sozialform: 'gruppe', interaktion: ['paar', 'plenum'], leer: '' }, { material: { text: 0.7, bild: 0.2, 'keine-angabe': 0.1 } });
    expect(s).toEqual({ sozialform: { gruppe: 1 }, 'wer-mit-wem': { paar: 1, plenum: 1 }, material: { text: 0.7, bild: 0.2 } });
  });

  it('eine Angabe geht der Lesung desselben Merkmals vor', () => {
    expect(stundenwerte({ sozialform: 'einzel' }, { sozialform: { gruppe: 0.9 } })).toEqual({ sozialform: { einzel: 1 } });
  });
});

describe('elementteil', () => {
  it('Kern zählt ganz, möglich halb, ein Widerspruch mit dem zweiten Gewicht', () => {
    const profil = { sozialform: ['gruppe', '+paar'], 'wer-mit-wem': ['-plenum'] };
    expect(elementteil(gewichte, profil, { sozialform: { gruppe: 1 } })).toBeCloseTo(1);
    expect(elementteil(gewichte, profil, { sozialform: { paar: 1 } })).toBeCloseTo(0.5);
    expect(elementteil(gewichte, profil, { sozialform: { einzel: 1 } })).toBeCloseTo(-0.5);
    expect(elementteil(gewichte, profil, { 'wer-mit-wem': { plenum: 1 } })).toBeCloseTo(-0.2);
  });

  it('ohne Profil, ohne Angabe am Element oder ohne Gewicht zählt nichts', () => {
    expect(elementteil(gewichte, undefined, { sozialform: { gruppe: 1 } })).toBe(0);
    expect(elementteil(gewichte, { material: ['text'] }, { material: { text: 1 } })).toBe(0);
    expect(elementteil(gewichte, { sozialform: ['gruppe'] }, {})).toBe(0);
  });

  it('gelesene Werte zählen anteilig, zusammen höchstens ganz', () => {
    expect(elementteil(gewichte, { sozialform: ['gruppe'] }, { sozialform: { gruppe: 0.5, einzel: 0.5 } })).toBeCloseTo(0.5 - 0.25);
    expect(elementteil(gewichte, { sozialform: ['gruppe'] }, { sozialform: { gruppe: 0.4 } })).toBeCloseTo(0.4);
  });
});

describe('elementGruende', () => {
  it('nennt die Merkmale mit dem größten positiven Beitrag', () => {
    const profil = { sozialform: ['gruppe'], 'wer-mit-wem': ['paar'] };
    const g = elementGruende(gewichte, profil, { sozialform: { gruppe: 1 }, 'wer-mit-wem': { paar: 1 } });
    expect(g.map((x) => x.merkmal)).toEqual(['sozialform', 'wer-mit-wem']);
    expect(g[0].wert).toBe('gruppe');
  });
});

describe('elementwahlAus', () => {
  const daten = {
    hinweis: '',
    merkmale: [
      { id: 'sozialform', name: 'Sozialform', frage: '', gruppe: '', werte: { gruppe: 'Gruppe', paar: 'Paar' } },
      { id: 'material', name: 'Material', frage: '', gruppe: '', werte: { text: 'Text' } }
    ],
    elemente: { 'methode:a': { sozialform: ['gruppe'], material: ['text'] }, 'ansatz:x': { sozialform: ['paar'] } }
  };
  const g: Elementgewichte = { version: 1, arten: { methode: { sozialform: [1, -1] } } };

  it('hält nur Methoden und gewichtete Merkmale, dazu alle Merkmale mit Namen und Werten', () => {
    const e = elementwahlAus(daten as never, g);
    expect(e.profile).toEqual({ a: { sozialform: ['gruppe'] } });
    expect(e.merkmale.sozialform).toEqual({ name: 'Sozialform', werte: { gruppe: 'Gruppe', paar: 'Paar' } });
    expect(e.merkmale.material.werte).toEqual({ text: 'Text' });
    expect(e.gewichte).toBe(g.arten.methode);
    expect(e.ansatz).toBeUndefined();
  });

  it('baut den Teil der Ansätze, wenn es Gewichte für sie gibt', () => {
    const e = elementwahlAus(daten as never, { version: 1, arten: { ...g.arten, ansatz: { sozialform: [2, -1] } } });
    expect(e.ansatz).toEqual({ gewichte: { sozialform: [2, -1] }, profile: { x: { sozialform: ['paar'] } } });
    expect(e.profile).toEqual({ a: { sozialform: ['gruppe'] } });
  });

  it('baut den Teil der Ketten, wenn es Gewichte für sie gibt', () => {
    const d = { ...daten, elemente: { ...daten.elemente, 'kette:k1': { sozialform: ['gruppe'] } } };
    expect(elementwahlAus(d as never, g).kette).toBeUndefined();
    const e = elementwahlAus(d as never, { version: 1, arten: { ...g.arten, kette: { sozialform: [1, 0] } } });
    expect(e.kette).toEqual({ gewichte: { sozialform: [1, 0] }, profile: { k1: { sozialform: ['gruppe'] } } });
  });
});

describe('merkmaleFehler', () => {
  const e = elementwahlAus(
    { hinweis: '', merkmale: [{ id: 'beurteilung', name: 'Beurteilung', frage: '', gruppe: '', werte: { selbst: 'Selbst', peer: 'Peer' } }], elemente: {} } as never,
    { version: 1, arten: { methode: {} } }
  );
  it('nimmt bekannte Merkmale mit einem oder mehreren Werten, auch unter dem Namen an der Stunde', () => {
    expect(merkmaleFehler(e, { beurteilung: 'selbst' })).toBeNull();
    expect(merkmaleFehler(e, { beurteilung: ['selbst', 'peer'] })).toBeNull();
  });
  it('meldet unbekannte Merkmale und Werte', () => {
    expect(merkmaleFehler(e, { unsinn: 'x' })).toMatch(/unbekanntes Merkmal „unsinn“/);
    expect(merkmaleFehler(e, { beurteilung: 'note' })).toMatch(/„note“.*selbst, peer/);
    expect(merkmaleFehler(e, 'text')).toMatch(/erwartet wird ein Objekt/);
  });
});
