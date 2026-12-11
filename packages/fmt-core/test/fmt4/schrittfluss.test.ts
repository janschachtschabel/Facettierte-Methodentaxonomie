/**
 * Was ein Schritt braucht und erzeugt (P17), gemeinsam mit den Materialplätzen je Schritt.
 */
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import fs from 'node:fs';
import { describe, it, expect } from 'vitest';
import { loadFmt4Data } from '../../src/fmt4/laden.js';
import { schrittfluss } from '../../src/fmt4/schrittfluss.js';

const DATA = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..', '..', '..', 'data');
const D = loadFmt4Data(DATA);
const MAT = JSON.parse(fs.readFileSync(path.join(DATA, 'entwurf', 'materialauszeichnung.json'), 'utf8')).methoden;
const profil = (k: string) => D.methoden.find((p) => p.kennung === k)!;
const mit = (schritte: Array<[string, string[]?]>, erzeugt: string[] = []) =>
  ({
    kennung: 'x',
    name: 'X',
    aussagen: [],
    komposition: { schritte: schritte.map(([text, handlungen], i) => ({ nr: i + 1, akteur: 'lernende', text, handlungen: handlungen ?? [] })), erzeugt: erzeugt.map((id) => ({ id })) }
  }) as never;

describe('Schrittfluss', () => {
  it('erzeugender Schritt aus Handlung oder Wort; Artefakt am letzten erzeugenden Schritt', () => {
    const f = schrittfluss(mit([['Ideen notieren'], ['Plakat gestalten', ['act.create']], ['Im Plenum besprechen']], ['plakat']));
    expect(f[0].erzeugt).toEqual([{ art: 'ergebnis' }]);
    expect(f[1].erzeugt).toEqual([{ art: 'ergebnis' }, { art: 'artefakt', id: 'plakat' }]);
    expect(f[2].erzeugt).toEqual([]);
  });
  it('ein Schritt braucht das Ergebnis, wenn er damit arbeitet', () => {
    const f = schrittfluss(mit([['Ideen notieren'], ['Austausch zu zweit'], ['Text lesen'], ['Ergebnisse im Plenum vorstellen']]));
    expect(f[1].braucht).toEqual([{ art: 'ergebnis', ausSchritt: 1 }]);
    expect(f[2].braucht).toEqual([]);
    expect(f[3].braucht).toEqual([{ art: 'ergebnis', ausSchritt: 1 }]);
  });
  it('ohne früheres Ergebnis braucht ein Schritt keins', () => {
    expect(schrittfluss(mit([['Ergebnisse vorstellen']]))[0].braucht).toEqual([]);
  });
  it('Materialplätze stehen beim Schritt', () => {
    const f = schrittfluss(profil('aktives-zuhoeren'), MAT['aktives-zuhoeren'].plaetze);
    expect(f[0].braucht).toContainEqual({ art: 'material', funktion: 'impuls', herkunft: 'vorlage' });
  });
  it('Galeriemethode: Skizzen entstehen in Schritt 1 und werden in Schritt 2 aufgehängt', () => {
    const f = schrittfluss(profil('galeriemethode'));
    expect(f[0].erzeugt).toContainEqual({ art: 'ergebnis' });
    expect(f[1].braucht).toContainEqual({ art: 'ergebnis', ausSchritt: 1 });
  });
});
