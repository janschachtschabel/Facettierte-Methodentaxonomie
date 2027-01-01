import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { createMentionDetector } from '../src/mentions.js';
import { createMatcher } from '../src/zuordnung.js';
import { createValidator } from '../src/validate.js';
import { loadFmtData } from '../src/load-data.js';
import type { AblaufMatchResult } from '../src/types.js';

const data = loadFmtData(path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../../data'));
const erkenner = createMentionDetector(data);
const ids = (t: string) => erkenner.detect(t).map((m) => m.kennung);

describe('übliche andere Namen einer Methode (Lückenanalyse an WLO-Beiträgen, 1.1.2027)', () => {
  it.each([
    ['Einstieg mit einem Erklärfilm zur Zellteilung', 'erklaervideo'],
    ['Die Klasse schaut ein Erklärvideo und beantwortet Fragen', 'erklaervideo'],
    ['ein digitales Escape-Spiel zu Brüchen', 'schnitzeljagd'],
    ['ein Escape Game zur Wiederholung', 'schnitzeljagd'],
    ['Stadtrallye durch die Altstadt', 'schnitzeljagd'],
    ['Die Gruppen führen einen Schülerversuch durch', 'experiment'],
    ['Schülerversuche zum Auftrieb', 'experiment'],
    ['mit einer Computersimulation zum Doppelspalt', 'planspiel-simulation-computer'],
    ['Aussagen prüfen zu Klimamythen', 'aussagen-pruefen'],
    ['kreatives Schreiben zu einem Bild', 'kreatives-schreiben'],
    ['selektives Lesen eines Sachtextes', 'global-selektiv-lesen']
  ])('%s', (text, kennung) => expect(ids(text)).toContain(kennung));

  it.each(['Die Lernenden erstellen ein Erklärvideo', 'Erklärvideos in Gruppen drehen', 'ein eigenes Erklärvideo gestalten', 'Sie produzieren einen Erklärfilm'])(
    'selbst gemachte Videos sind nicht das Anschauen: %s',
    (text) => expect(ids(text)).not.toContain('erklaervideo')
  );
});

describe('genannte Geräte', () => {
  const m = createMatcher(data, createValidator(data));
  const technik = (text: string) =>
    (m.zuordnen({ modus: 'ablauf', text }) as AblaufMatchResult & { erkannt?: Array<{ feld: string; wert: unknown }> }).erkannt?.find((e) => e.feld === 'maxTechnik')?.wert;
  it.each([
    ['Physik Klasse 9, 45 Minuten: Beschleunigung mit dem eigenen Smartphone messen', 't-einzeln'],
    ['Physik Klasse 9, 45 Minuten: Beschleunigung mit dem Handy messen', 't-einzeln'],
    ['Biologie Klasse 8, 45 Minuten: Pflanzen bestimmen, ein Smartphone je Gruppe', 't-geteilt']
  ])('%s', (text, wert) => expect(technik(text)).toBe(wert));
  it.each(['Ethik Klasse 8, 45 Minuten: Smartphone-Nutzung in der Freizeit diskutieren', 'Deutsch Klasse 8, 45 Minuten: Handyverbot an Schulen erörtern', 'Ethik Klasse 7, 45 Minuten: Umgang mit dem Handy'])(
    'das Gerät als Thema ist keine Ausstattung: %s',
    (text) => expect(technik(text)).toBeUndefined()
  );
});
