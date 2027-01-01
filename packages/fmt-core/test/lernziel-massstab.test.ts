import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { loadFmtData } from '../src/load-data.js';

const data = loadFmtData(path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../../data'));
const nach = (k: string) => data.bausteine.find((b) => b.kennung === k)!.nachbedingung;

describe('Ziel „Konzept verstanden und gesichert“', () => {
  // Maßstab: Lernende deuten, erklären oder vergleichen einen Zusammenhang, und der letzte Schritt hält die Erklärung, das Kriterium oder die Antwort fest oder prüft sie.
  it.each(['lehrgespraech', 'vergleichende-instruktion', 'demonstrationsexperiment', 'diagramm-auswerten', 'experiment', 'quelleninterpretation', 'wirkungskette', 'klassendiskussion', 'karten-auswerten'])(
    '%s sichert das Konzept',
    (k) => expect(nach(k)).toContain('konzept-gesichert')
  );
  // Sie sammeln, hören zu oder enden offen.
  it.each(['mind-mapping', 'storytelling', 'brainstorming', 'erklaervideo', 'bild-leitfrage', 'tps', 'vbe'])('%s nicht', (k) => expect(nach(k)).not.toContain('konzept-gesichert'));
});

describe('Ziel „Fehlvorstellungen sichtbar“', () => {
  // Maßstab: Alle legen ihre eigene Vorstellung, Vermutung oder Position offen, und sie ist für alle sichtbar, bevor geklärt wird.
  it.each(['tps', 'vier-ecken-methode', 'vermutungen-sammeln', 'positionslinie', 'pinnwandmoderation', 'wortwolke'])('%s macht sie sichtbar', (k) =>
    expect(nach(k)).toContain('fehlvorstellungen-sichtbar')
  );
  it.each(['brainstorming', 'storytelling', 'murmelgruppe', 'stummer-impuls'])('%s nicht', (k) => expect(nach(k)).not.toContain('fehlvorstellungen-sichtbar'));
});
