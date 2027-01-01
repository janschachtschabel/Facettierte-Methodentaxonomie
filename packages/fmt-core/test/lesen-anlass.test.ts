import { describe, it, expect } from 'vitest';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadFmtData } from '../src/load-data.js';
import { createMatcher, createValidator } from '../src/index.js';
import { compileSituationssignale } from '../src/situationssignale.js';
import { fragtNachTechnik, signalFelder } from '../src/anlasslesen.js';

const fold = (s: string) => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/ß/g, 'ss');
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..', '..');
const D = loadFmtData(path.join(ROOT, 'data'));
const M = createMatcher(D, createValidator(D));
const lese = compileSituationssignale(D.schemes);
const gilt = (signal: string, text: string, felder: Record<string, unknown> = {}) =>
  lese({ text: fold(text), felder: signalFelder(felder), bereich: '', kettePruefung: false, technikNichtGefragt: false, schrittWissensart: [] }).gilt(signal);

describe('Geräte: geteilt oder je Person', () => {
  it.each([
    ['Erdkunde Klasse 7: zu zweit am Computer eine Karte auswerten', 't-geteilt'],
    ['Politik Klasse 9: in Kleingruppen mit Tablets recherchieren', 't-geteilt'],
    ['Mathe Klasse 8: am Laptop in Partnerarbeit Funktionen untersuchen', 't-geteilt'],
    ['Mathe Klasse 8: einzeln oder zu zweit am Computer üben', 't-einzeln'],
    ['Mathe Klasse 8: am Computer üben', 't-einzeln'],
    ['Mathe Klasse 8: mit Tablets üben. Danach Austausch in Kleingruppen', 't-einzeln']
  ])('%s: %s', (text, soll) => expect((M.lesen(text).kriterien as { maxTechnik?: string }).maxTechnik).toBe(soll));
});

describe('Medien und Geräte sind eine Frage nach Technik', () => {
  it.each(['ein Video ansehen', 'mit einem Kurzfilm einsteigen', 'Messung mit Sensoren', 'Simulation zum Stromkreis', 'Podcast auswerten', 'digitale Karte'])('%s', (t) =>
    expect(fragtNachTechnik(fold(t))).toBe(true)
  );
  it.each(['mit dem Taschenrechner rechnen', 'ohne Video und Film', 'Bruchrechnen üben', 'Verfilmung im Buch beschreiben'])('nicht: %s', (t) => expect(fragtNachTechnik(fold(t))).toBe(false));
});

describe('Bildarbeit trägt den Anlass Bildanalyse', () => {
  const bild = { merkmale: { material: 'bild-film' } };
  it('ein Bild als Material der Stunde', () => {
    expect(gilt('karikatur', 'Geschichte: Gemälde zur Kaiserkrönung deuten', bild)).toBe(true);
    expect(gilt('karikatur', 'Geschichte: Flugblätter der Reformation untersuchen', bild)).toBe(true);
  });
  it('nicht ohne Bild im Text, nicht ohne das Merkmal, nicht bei Selbstbild oder Leitbild', () => {
    expect(gilt('karikatur', 'Geschichte: einen Spielfilm besprechen', bild)).toBe(false);
    expect(gilt('karikatur', 'Geschichte: Gemälde zur Kaiserkrönung deuten')).toBe(false);
    expect(gilt('karikatur', 'Ethik: Selbstbild und Leitbild besprechen', bild)).toBe(false);
  });
  it('das gelesene Merkmal zählt, wenn es wahrscheinlicher ist als nicht', () => {
    expect(gilt('karikatur', 'Gemälde deuten', { merkmalsverteilung: { material: { 'bild-film': 0.7, text: 0.2 } } })).toBe(true);
    expect(gilt('karikatur', 'Gemälde deuten', { merkmalsverteilung: { material: { 'bild-film': 0.4, text: 0.3 } } })).toBe(false);
  });
});

describe('Praxisstunde in Küche, Werkstatt oder Sport', () => {
  it.each(['Sport Klasse 8: Weitsprung', 'In der Holzwerkstatt ein Regal bauen', 'In der Lehrküche kochen', 'Schulsport: Turnen'])('%s', (t) => expect(gilt('praxis-handwerk', t)).toBe(true));
  it.each(['Erdkunde: Folgen des Wintersports', 'Schreibwerkstatt: Texte zu Bewegung', 'Transport von Waren und Bewegung'])('nicht als Wortteil: %s', (t) =>
    expect(gilt('praxis-handwerk', t)).toBe(false)
  );
  it('nicht, wenn über Sport gesprochen statt Sport getrieben wird', () => {
    expect(gilt('praxis-handwerk', 'Ethik: Doping im Sport diskutieren', { hauptarbeitsform: 'diskutieren-abwaegen' })).toBe(false);
  });
});

describe('Bewertet heißt benotet, nicht „die Lernenden bewerten“', () => {
  const bewertet = (t: string) => (M.lesen(t).kriterien as { bewertet?: boolean }).bewertet;
  it.each(['Deutsch Klasse 8: Die Präsentation wird am Ende bewertet', 'Deutsch Klasse 8: bewertete Präsentation', 'Deutsch Klasse 8: Referat, benotet'])('%s', (t) => expect(bewertet(t)).toBe(true));
  it.each(['Geschichte Klasse 9: Die Klasse bewertet die Quelle', 'Politik Klasse 10: Jede Gruppe bewertet ein Wahlplakat'])('nicht: %s', (t) => expect(bewertet(t)).toBeUndefined());
});

it('Die Computersimulation braucht Geräte, keinen Computerraum', () => {
  const b = D.bausteine.find((x) => x.kennung === 'planspiel-simulation-computer')!;
  expect(b.anlass ?? []).not.toContain('rechnerraum');
  expect(b.technik).toBe('t-geteilt');
});
