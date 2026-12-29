import { describe, expect, it } from 'vitest';
import { frageNachUnterschied, leseDifferenzierung } from '../src/index.js';
import { wunschAusText } from '../src/wuensche.js';

/** Gelesene Merkmale der Binnendifferenzierung (Stundenleser, je Wert mit Wahrscheinlichkeit). */
const LEER = 'Wir behandeln heute die Fotosynthese in Klasse 7.';

describe('Binnendifferenzierung aus den gelesenen Merkmalen', () => {
  it('füllt ein Feld, zu dem der Text nichts sagt, ab Wahrscheinlichkeit 0,5', () => {
    const a = leseDifferenzierung(LEER, { differenzierungsart: { niveaus: 0.8, hilfen: 0.3 }, zielstruktur: { mindestziel: 0.6 } });
    expect(a.formen.map((f) => f.id)).toEqual(['niveaus']);
    expect(a.formen[0].quelle).toBe('stundenleser');
    expect(a.ziel).toMatchObject({ wert: 'mindestziel', quelle: 'stundenleser' });
  });

  it('bei Zielstruktur und Zuteilung geht der Text vor', () => {
    const a = leseDifferenzierung('Alle sollen am Ende das Gleiche können. Ich teile die Gruppen ein.', { zielstruktur: { zieldifferent: 0.9 }, zuweisung: { lernende: 0.9 } });
    expect(a.ziel).toMatchObject({ wert: 'gemeinsam' });
    expect(a.ziel!.quelle).toBeUndefined();
    expect(a.steuerung).toMatchObject({ wert: 'lehrkraft' });
  });

  it('bei Art, Unterschieden und Lernstand geht der Stundenleser vor, weil die Regeln dort öfter irren', () => {
    const a = leseDifferenzierung('Die Schwächeren bekommen Tippkarten.', { differenzierungsart: { zeit: 0.9 } });
    expect(a.formen).toMatchObject([{ id: 'zeit', quelle: 'stundenleser' }]);
  });

  it('hat der Leser Art und Unterschiede gelesen, aber nichts gefunden, fügen die Regeln dort nichts hinzu', () => {
    // An D2 und BE trafen die Regeln in diesem Fall keine einzige Art und keine Unterschiede (evaluation/merkmale-texte/BINNENDIFFERENZIERUNG.md).
    const b = leseDifferenzierung('Die Schwächeren bekommen Tippkarten.', { differenzierungsart: { zeit: 0.3 } });
    expect(b.formen).toEqual([]);
    const c = leseDifferenzierung('Die Klasse ist im Lesen sehr unterschiedlich.', { heterogenitaet: { 'keine-angabe': 0.9 }, unterschied: {} });
    expect(c.spannweite).toBeUndefined();
    const d = leseDifferenzierung('Die Schwächeren bekommen Tippkarten.', { zielstruktur: { gemeinsam: 0.9 } });
    expect(d.formen.map((f) => f.id)).toEqual(['hilfen']);
  });

  it('was der Text ausschließt, bleibt ausgeschlossen', () => {
    const a = leseDifferenzierung('Bitte ohne Tippkarten.', { differenzierungsart: { hilfen: 0.9, niveaus: 0.8 } });
    expect(a.formen.map((f) => f.id)).toEqual(['niveaus']);
  });

  it('übersetzt die Werte des Lesers in die der App und lässt unbekannte weg', () => {
    const a = leseDifferenzierung(LEER, {
      differenzierungsart: { sprache: 0.9, produkt: 0.9 },
      unterschied: { 'deutsch-gering': 0.7, grundlagen: 0.6, zurueckhaltung: 0.9 },
      lernstandskenntnis: { test: 0.8 }
    });
    expect(a.formen.map((f) => f.id)).toEqual(['sprachhilfen']);
    expect(a.spannweite).toMatchObject({ wert: 'verschieden', quelle: 'stundenleser' });
    expect(a.spannweite!.dimensionen.sort()).toEqual(['sprache', 'vorwissen']);
    expect(a.grundlage).toMatchObject({ wert: 'test', quelle: 'stundenleser' });
  });

  it('die Zuteilung zählt erst ab 0,7, weil der Leser sie unsicherer liest', () => {
    expect(leseDifferenzierung(LEER, { zuweisung: { lernende: 0.6 } }).steuerung).toBeUndefined();
    expect(leseDifferenzierung(LEER, { zuweisung: { lernende: 0.75 } }).steuerung).toMatchObject({ wert: 'lernende' });
  });

  it('ohne gelesene Merkmale wie bisher', () => {
    expect(leseDifferenzierung(LEER)).toEqual(leseDifferenzierung(LEER, {}));
  });

  it('Wunsch und Rückfrage nutzen die gelesenen Merkmale mit', () => {
    expect(wunschAusText(LEER, { differenzierungsart: { zusatz: 0.2, umfang: 0.9 } })?.gewuenscht).toEqual(['umfang']);
    const frage = frageNachUnterschied(LEER, { heterogenitaet: { verschieden: 0.8 }, unterschied: { 'tempo-langsam': 0.9 } });
    expect(frage?.art).toBe('unterschied');
    expect(frage?.vorschlaege.map((v) => v.id)).toContain('tempo-langsam');
  });
});
