import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { createMatcher, createValidator, planeAblauf } from '../src/index.js';
import { loadFmtData } from '../src/load-data.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..', '..');
const D = loadFmtData(path.join(ROOT, 'data'));
const M = createMatcher(D, createValidator(D));
const stufe = (text: string) => planeAblauf(M, { text }).ergebnis.kriterien.bildungsstufe;

/** Elementarbereich als siebte Stufe (2027-01-01): Erkennung im Text, evaluation/elementarbereich/LIESMICH.md. */
describe('Elementarbereich erkennen', () => {
  it.each([
    'Kita: Herbstblätter sammeln',
    'Im Kindergarten erkunden wir Wasser',
    'Angebot für 4- bis 6-jährige Kinder zum Thema Farben',
    'Bewegungsspiel mit Dreijährigen.',
    'Angebot für Kinder unter drei Jahren: Herbstblätter',
    'Kinder im Vorschulalter erkunden Herbstblätter'
  ])('%s → elementar', (text) => expect(stufe(text)).toBe('elementar'));

  it.each([
    'Einjährige und zweijährige Pflanzen bestimmen',
    'Die vierjährige Amtszeit des Bundespräsidenten',
    'Fünfjährige Legislaturperiode und Wahlen',
    'Die dreijährige Dürre im Sahel',
    'Teilnehmende mit 5-jährige Berufserfahrung',
    'Aufgabe Ü3 bearbeiten, Mathematik'
  ])('%s → nicht elementar', (text) => expect(stufe(text)).not.toBe('elementar'));

  it.each([
    ['Sprachförderung in der Kita. Fortbildung für Erzieherinnen, 90 Minuten', 'erwachsenenbildung'],
    ['Praktikum in der Kita. Erzieherausbildung, 2. Ausbildungsjahr', 'berufsbildung'],
    ['Besuch in der Kita. Klasse 4, Sachunterricht', 'primar']
  ])('Kita im ersten Satz verdrängt keine später genannte Stufe: %s', (text, s) => expect(stufe(text)).toBe(s));

  it('„Ü3“ ist keine Krippe, „U3“ schon', () => {
    const kette = (text: string) => planeAblauf(M, { text, zeitMin: 30 }).ergebnis.kette?.id;
    expect(kette('Ü3-Gruppe in der Kita: Herbstblätter')).not.toBe('angebot-unter-drei');
    expect(kette('U3-Gruppe in der Kita: Herbstblätter')).toBe('angebot-unter-drei');
  });

  it('nennt die angenommene Zeit auch nach dem Ausweichen auf die Erkundung', () => {
    const g = planeAblauf(M, { text: 'Kita: Herbstblätter' });
    if (g.ergebnis.modus !== 'ablauf') throw new Error(g.ergebnis.modus);
    expect(g.ergebnis.annahmen).toContain('Keine Zeitangabe: ein Angebot von 30 Minuten angenommen.');
  });
});
