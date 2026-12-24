/**
 * FMT 4.1 im Kern (Namensraum `fmt4` von @fmt/core). Reine Typen und Funktionen ohne Dateizugriff;
 * der Lader `loadFmt4Data` liegt in `@fmt/core/fmt4-laden` (node:fs), wie `@fmt/core/suchkern-laden`.
 */
export * from './typen.js';
export * from './vokabular.js';
export * from './anzeige.js';
export * from './verbundwert.js';
export * from './muster.js';
export * from './konsistenz.js';
export * from './vermerk.js';
export * from './schritte.js';
export * from './qualitaet.js';
export * from './ablaufstruktur.js';
export * from './schrittfluss.js';
