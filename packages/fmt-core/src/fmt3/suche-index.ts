/**
 * Öffentliche Namen der Methodensuche FMT 3.0 (Portierung des Referenzkerns); wird später an fmt3/index.ts angehängt.
 * Ohne node:fs – browsertauglich. Der Node-Lader `ladeSuche` liegt in suche-laden.ts und wird bewusst nicht hier exportiert.
 */
export {
  Fmt3EingabeFehler,
  fehlerAntwort,
  pruefeEingabe,
  pruefeStruktur,
  pruefeWert,
  type Fmt3Eingabe,
  type Fmt3Eingabevertrag,
  type Fmt3GepruefteEingabe,
  type Fmt3Kategorie,
  type Fmt3Paar
} from './vertrag.js';
export * as fmt3Pruefer from './pruefer.js';
export type { Anforderung as Fmt3Anforderung, Befund as Fmt3Befund, Fakt as Fmt3Fakt, Status as Fmt3Status } from './pruefer.js';
export {
  erstelleSuche,
  dokumentText,
  kurationAnwenden,
  Fmt3KurationFehler,
  Fmt3PrueferFehler,
  FMT3_VERSION,
  ZUSAGEGRENZEN as FMT3_ZUSAGEGRENZEN,
  type Fmt3Antwort,
  type Fmt3Aussage,
  type Fmt3Katalogstand,
  type Fmt3Klasse,
  type Fmt3Kuration,
  type Fmt3Liste,
  type Fmt3Listeneintrag,
  type Fmt3Modus,
  type Fmt3NaechsteFrage,
  type Fmt3Paareingabe,
  type Fmt3Rueckfrage,
  type Fmt3Suchdaten,
  type Fmt3Suche,
  type Fmt3Variante
} from './suche.js';
export { pythonJson, MAX_TIEFE as FMT3_MAX_TIEFE, MAX_MELDUNG as FMT3_MAX_MELDUNG } from './pythonform.js';
export { suchdatenAusFmt3, hatGepruefteAussagen, type Fmt3SuchdatenQuelle, type Fmt3SuchdatenOptionen } from './suche-daten.js';
export { sha256Hex } from './sha256.js';
export {
  erstelleSuche32,
  SUCHE32_VERSION,
  LERNORTE as FMT3_LERNORTE,
  ZWECKE as FMT3_ZWECKE,
  FEINE_HANDLUNGEN as FMT3_FEINE_HANDLUNGEN,
  VERBINDLICHKEITEN as FMT3_VERBINDLICHKEITEN,
  VERBINDLICHKEIT_STANDARD as FMT3_VERBINDLICHKEIT_STANDARD,
  WUNSCH_MOEGLICH as FMT3_WUNSCH_MOEGLICH,
  RANG_32 as FMT3_RANG_32,
  RANG_TEXT_32 as FMT3_RANG_TEXT_32,
  type Baustein32,
  type Fmt3Eingabe32,
  type Fmt3Antwort32,
  type Fmt3Quittung32,
  type Fmt3Suche32,
  type Fmt3Suchdaten32Quelle,
  type Verbindlichkeit as Fmt3Verbindlichkeit
} from './suche32.js';
