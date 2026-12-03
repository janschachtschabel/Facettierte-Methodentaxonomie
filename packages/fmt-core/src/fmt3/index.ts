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
