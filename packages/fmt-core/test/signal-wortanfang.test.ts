import { describe, it, expect } from 'vitest';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadFmtData } from '../src/load-data.js';
import { compileSituationssignale } from '../src/situationssignale.js';
import type { Scheme } from '../src/types.js';

const fold = (s: string) => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/ß/g, 'ss');
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..', '..');
const D = loadFmtData(path.join(ROOT, 'data'));
const lese = (schemes: readonly Scheme[]) => {
  const l = compileSituationssignale(schemes);
  return (signal: string, text: string) => l({ text: fold(text), felder: {}, bereich: '', kettePruefung: false, technikNichtGefragt: false, schrittWissensart: [] }).gilt(signal);
};
const gilt = lese(D.schemes);

describe('Ein Signalwort zählt am Wortanfang, in Zusammensetzungen nur, wenn das Muster es mit \\w* erlaubt', () => {
  it('Regel an einem eigenen Schema', () => {
    const g = lese([{ id: 'situationssignal', werte: [{ id: 'x', label: 'x', muster: '(?:haltung|\\w*ethik)' }] }] as unknown as Scheme[]);
    expect(g('x', 'Haltung zeigen')).toBe(true);
    expect(g('x', 'Wechselschaltung')).toBe(false);
    expect(g('x', 'Medienethik')).toBe(true);
  });
  it.each([
    ['kontroverse', 'Berufsschule Elektro: Wechselschaltung planen und aufbauen'],
    ['kontroverse', 'Mathematik: Mittelwerte berechnen und Messwerte auswerten'],
    ['kontroverse', 'Kunst: Komposition eines Stilllebens'],
    ['sensibel', 'Biologie: Ein Blatt wird untersucht, die Ursache gesucht'],
    ['praktisch-motorisch', 'Deutsch: Aussagen im normalen Gespräch mit Merkmalen belegen'],
    ['praktisch-motorisch', 'Geschichte: Die Frauenbewegung und der Transport'],
    ['fachanker-nawi-technik', 'Geschichte: kollaboratives Arbeiten an Quellen'],
    ['fachanker-aesthetik', 'Physik: Distanz und Substanz bei normalen Körpern'],
    ['theorie-wirtschaft-ethik', 'Mathematik: senkrechte und waagerechte Geraden, zusammengesetzte Flächen, Rechtecke'],
    ['beratungskontext', 'Informatik: Datenpflege in Tabellen'],
    ['karikatur', 'Erdkunde: ein Lernplakat gestalten']
  ])('%s nicht bei: %s', (signal, text) => expect(gilt(signal, text)).toBe(false));
  it.each([
    ['kontroverse', 'Klimapolitik der EU'],
    ['kontroverse', 'Medienethik: Haltung beziehen'],
    ['sensibel', 'Suchtprävention und Drogensucht'],
    ['sensibel', 'Spielsucht'],
    ['praktisch-motorisch', 'Fahrradwerkstatt: Bremsen einstellen'],
    ['praktisch-motorisch', 'Geräteturnen am Barren'],
    ['praktisch-motorisch', 'Altenpflege: Lagern üben'],
    ['fachanker-nawi-technik', 'Schülerexperiment zur Dichte'],
    ['fachanker-aesthetik', 'Filmmusik untersuchen'],
    ['theorie-wirtschaft-ethik', 'Das Arbeitsrecht und der Kaufvertrag'],
    ['theater', 'Stegreiftheater'],
    ['test', 'Vorbereitung auf die Abschlussprüfung'],
    ['karikatur', 'Wahlplakat untersuchen'],
    ['beratungskontext', 'Sozialpädagogik: Fallberatung'],
    ['kreativ', 'Projektideen sammeln']
  ])('%s weiter bei: %s', (signal, text) => expect(gilt(signal, text)).toBe(true));
});
