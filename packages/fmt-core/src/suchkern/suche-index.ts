/**
 * Öffentliche Namen der Methodensuche FMT 3.0 (Portierung des Referenzkerns); wird später an suchkern/index.ts angehängt.
 * Ohne node:fs – browsertauglich. Der Node-Lader `ladeSuche` liegt in suche-laden.ts und wird bewusst nicht hier exportiert.
 */
export {
  SuchkernEingabeFehler,
  fehlerAntwort,
  pruefeEingabe,
  pruefeStruktur,
  pruefeWert,
  type SuchkernEingabe,
  type SuchkernEingabevertrag,
  type SuchkernGepruefteEingabe,
  type SuchkernKategorie,
  type SuchkernPaar
} from './vertrag.js';
export * as suchkernPruefer from './pruefer.js';
export type { Anforderung as SuchkernAnforderung, Befund as SuchkernBefund, Fakt as SuchkernFakt, Status as SuchkernStatus } from './pruefer.js';
export {
  erstelleSuche,
  dokumentText,
  kurationAnwenden,
  SuchkernKurationFehler,
  SuchkernPrueferFehler,
  SUCHKERN_VERSION,
  ZUSAGEGRENZEN as SUCHKERN_ZUSAGEGRENZEN,
  type SuchkernAntwort,
  type SuchkernAussage,
  type SuchkernKatalogstand,
  type SuchkernKlasse,
  type SuchkernKuration,
  type SuchkernListe,
  type SuchkernListeneintrag,
  type SuchkernModus,
  type SuchkernNaechsteFrage,
  type SuchkernPaareingabe,
  type SuchkernRueckfrage,
  type SuchkernSuchdaten,
  type SuchkernSuche,
  type SuchkernVariante
} from './suche.js';
export { pythonJson, MAX_TIEFE as SUCHKERN_MAX_TIEFE, MAX_MELDUNG as SUCHKERN_MAX_MELDUNG } from './pythonform.js';
export { suchdatenAusSuchkern, hatGepruefteAussagen, type SuchkernSuchdatenQuelle, type SuchkernSuchdatenOptionen } from './suche-daten.js';
export { sha256Hex } from './sha256.js';
export {
  erstelleSuche32,
  SUCHE32_VERSION,
  LERNORTE as SUCHKERN_LERNORTE,
  ZWECKE as SUCHKERN_ZWECKE,
  FEINE_HANDLUNGEN as SUCHKERN_FEINE_HANDLUNGEN,
  VERBINDLICHKEITEN as SUCHKERN_VERBINDLICHKEITEN,
  VERBINDLICHKEIT_STANDARD as SUCHKERN_VERBINDLICHKEIT_STANDARD,
  WUNSCH_MOEGLICH as SUCHKERN_WUNSCH_MOEGLICH,
  RANG_32 as SUCHKERN_RANG_32,
  RANG_TEXT_32 as SUCHKERN_RANG_TEXT_32,
  type Baustein32,
  type SuchkernEingabe32,
  type SuchkernAntwort32,
  type SuchkernQuittung32,
  type SuchkernSuche32,
  type SuchkernSuchdaten32Quelle,
  type Verbindlichkeit as SuchkernVerbindlichkeit
} from './suche32.js';
