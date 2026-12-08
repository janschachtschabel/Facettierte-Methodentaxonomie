/**
 * FMT 3.0 im Kern (Namensraum `fmt3` von @fmt/core). Reine Typen und Funktionen ohne Dateizugriff;
 * der Lader `loadFmt3Data` liegt in `@fmt/core/fmt3-laden` (node:fs), wie `@fmt/core/load-data`.
 */
export * from './typen.js';
export * from './anzeige.js';
export * from './suche-index.js';
export * from './differenzierung.js';
export * from './anpassungen.js';
export * from './kiHinweise.js';
export * from './typisierung.js';
export * from './aus-profilen.js';
export {
  erstelleKomposition31,
  Fmt3KompositionFehler,
  KOMPOSITION31_VERSION,
  ZUSAGEGRENZE_KOMPOSITION,
  type Baustein31,
  type Befund31,
  type Ergebnis31,
  type Katalog31,
  type Komposition31,
  type Komposition31Daten,
  type Plan31
} from './komposition31.js';
export { erstelleAuftrag32, AUFTRAG32_VERSION, type Auftrag32, type Auftrag32Pruefung } from './auftrag32.js';
