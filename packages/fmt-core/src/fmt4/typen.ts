/**
 * FMT 4.1 – Typen des Datenkerns `data/fmt4` (Facettenregister, Anfragevertrag, Methodenprofile) und der Vokabulare,
 * auf die das Register verweist. Reine Typen ohne Dateizugriff.
 */

/** Wo die Werte einer Facette stehen (Feld `vokabular` im Facettenregister). */
export type VokabularVerweis =
  | { quelle: 'vocab'; schema: string; gruppe?: string; traeger?: string }
  | { quelle: 'crosswalk'; datei: string }
  /** Vokabulardatei unter data/fmt4/vokabulare (`datei` relativ dazu); `vokabular` wählt eines einer Sammeldatei. */
  | { quelle: 'datei'; datei: string; vokabular?: string }
  /** Ansatzfamilien aus data/fmt4/ansatzregister.json, dazu „keiner“. */
  | { quelle: 'ansatzregister' }
  | { quelle: 'fmt4'; werte: string[] };

/** Facette des Registers (`methoden_facetten` oder `szenario_facetten` in data/fmt4/facetten.json). */
export interface Facette {
  id: string;
  label: string;
  definition?: string;
  werttyp: 'code' | 'record' | 'bool' | 'zahl' | 'text' | string;
  vokabular?: VokabularVerweis | null;
  rolle?: string;
  kraft?: string;
  matching?: string;
  legacy?: Record<string, unknown>;
  anmerkung?: string;
  traeger: string;
  w_felder?: string[];
  aussageart?: string;
  [schluessel: string]: unknown;
}

/** Feld des Anfragevertrags (`anfragevertrag` in data/fmt4/facetten.json). */
export interface Anfragefeld {
  feld: string;
  facette: string;
  traeger: string;
  w_felder: string[];
  anmerkung?: string;
  fmt3?: string[];
}

/** Eine Aussage eines Methodenprofils. */
export interface Aussage {
  facette: string;
  wert: unknown;
  rolle?: string;
  kraft?: string;
  stand?: string;
  review?: string;
  quelle?: string;
  eignung?: string;
  grund?: string;
  [schluessel: string]: unknown;
}

/** Methodenprofil (data/fmt4/methoden/<kennung>.json); Felder außer Kennung, Name und Aussagen bleiben offen. */
export interface Profil {
  kennung: string;
  name: string;
  schema_version?: string;
  alternativnamen?: string[];
  eintragsart?: string;
  status?: string;
  beschreibung?: Record<string, unknown>;
  ausfuehrung?: Record<string, unknown>;
  aussagen: Aussage[];
  [schluessel: string]: unknown;
}

/** Art eines Verweises von einem Wert auf ein Konzept außerhalb (SKOS-Mapping) oder die eigene Konzept-URI. */
export type VerweisArt = 'closeMatch' | 'relatedMatch' | 'broadMatch' | 'exactMatch' | 'uri';

export interface Verweis {
  art: VerweisArt;
  uri: string;
  label?: string;
}

/** Ein Wert eines Vokabulars. */
export interface Wert {
  code: string;
  label: string;
  definition?: string;
  altLabels: string[];
  verweise: Verweis[];
}

/**
 * Herkunft eines Vokabulars, ohne Fassungsnummer: `vocab` (data/vocab.json), `crosswalk` (data/crosswalk),
 * `vokabulardatei` (eigene Vokabulardateien, auf die das Register verweist, z. B. Lernhandlungen), `register` (Werte
 * im Datenkern selbst: Facettenregister, Ablaufmuster) und `anfrage` (Steuerlisten des Anfragevertrags).
 */
export type VokabularQuelle = 'vocab' | 'crosswalk' | 'vokabulardatei' | 'register' | 'anfrage';

/**
 * Ein Vokabular. IDs: Schema-ID aus vocab.json (`ansatz`), mit Gruppe `schema/gruppe` (`agentenrolle/lehrkraftrolle`);
 * Crosswalk `crosswalk:<datei ohne .json>`; Vokabulardatei ihre ID (`actions`); Typisierung
 * `typisierung:<vokabular>`; Werte im Register die Facetten-ID (`problem.structure`); Ablaufmuster `ablaufmuster`;
 * Steuerlisten des Anfragevertrags `anfrage:<feld>`.
 */
export interface Vokabular {
  id: string;
  label: string;
  definition?: string;
  quelle: VokabularQuelle;
  werte: Wert[];
}

export interface Fmt4Data {
  version: string;
  facetten: Facette[];
  szenarioFacetten: Facette[];
  anfragevertrag: Anfragefeld[];
  /** Vorgesehene Szenariofacetten (`szenario_vorgesehen`): noch nicht im Anfragevertrag, als `kontext` im Planungsauftrag nennbar. */
  szenarioVorgesehen?: Array<{ id: string; label: string }>;
  methoden: Profil[];
  vokabulare: Record<string, Vokabular>;
  /** Vokabular-ID je Facetten-ID (Methoden- und Szenariofacetten mit Vokabular). */
  vokabularVon: Record<string, string>;
}

/** Alle IDs des Facettenregisters: Methoden- und Szenariofacetten, Facetten des Anfragevertrags und vorgesehene Szenariofacetten. */
export function facettenIds(d: Pick<Fmt4Data, 'facetten' | 'szenarioFacetten' | 'anfragevertrag' | 'szenarioVorgesehen'>): string[] {
  return [...new Set([...d.facetten, ...d.szenarioFacetten].map((f) => f.id)
    .concat(d.anfragevertrag.map((f) => f.facette), (d.szenarioVorgesehen ?? []).map((f) => f.id)))].sort();
}
