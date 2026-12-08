/**
 * Typen der FMT-3.0-Daten unter data/fmt3 (Entwicklerpaket 3.0.0, unverändert übernommen).
 * Die Felder heißen wie in den Paketdateien; wo die Dateien mehr tragen als die App liest, bleibt der Rest offen
 * (Indexsignatur), damit nichts still verloren geht.
 */

/* ---------- Taxonomie: Merkmale F01–F55 und Sichten ---------- */

/** Wertetyp eines Merkmals (merkmale_3.2.json, value_type). */
export interface Wertetyp {
  kind: 'text' | 'term_ref' | 'count' | 'record' | string;
  vocabulary_id?: string;
  record_type?: string;
  permitted_term_ids?: string[];
  local_term_kind?: string;
  permitted_term_ids_scope?: string;
  [k: string]: unknown;
}

/** Ein Merkmal der Taxonomie (F01–F55). */
export interface Merkmal3 {
  id: string;
  canonical_predicate: string;
  label_de: string;
  subject_types: string[];
  scope_de?: string;
  value_type: Wertetyp;
  unit: string | null;
  definition_de: string;
  required_when_de?: string;
  multiple_value_logic_de?: string;
  source_review_policy?: string;
  source_refs?: string[];
  decision_effect_de?: string;
  missing_value_policy?: string;
  coding_example_de: string;
  counterexample_de: string;
  legacy_facet_ids: string[];
  validation_rules_de?: string[];
  definition_review_status?: string;
  value_schema?: unknown;
  canonical_owner_area?: string;
  canonical_owner_label_de?: string;
  value_schema_note?: string;
  eingabekategorien_3_0?: string[];
  [k: string]: unknown;
}

/** Datei data/fmt4/uebergang/merkmale.json (Übergang bis Schritt 4). */
export interface MerkmaleDatei {
  version: string;
  registry_sha256: string;
  attributes: Merkmal3[];
}

/** Kennungen der sechs Sichten in ihrer festen Reihenfolge. */
export const SICHT_REIHENFOLGE = ['goals_contents', 'participants', 'activities', 'resources', 'time', 'feedback'] as const;
export type SichtId = (typeof SICHT_REIHENFOLGE)[number];

/** Eine Sicht mit Label und W-Fragen. */
export interface Sicht {
  label: string;
  w: string[];
}

/** Zuordnung eines Merkmals zu seiner Standardsicht und weiteren Sichten. */
export interface SichtZuordnung {
  attribute_id: string;
  default_view: SichtId;
  additional_views: SichtId[];
  display_rule?: string;
}

/** Datei data/fmt4/uebergang/sichten.json (Übergang bis Schritt 4). */
export interface Sichten {
  version: string;
  views: Record<SichtId, Sicht>;
  assignments: SichtZuordnung[];
  [k: string]: unknown;
}

/* ---------- Vokabulare ---------- */

export interface Begriff {
  id: string;
  pref_label_de: string;
  definition_de: string;
  counterexample_de?: string;
  aliases?: Array<{ label_de: string; type: string; automatic_label_normalization?: boolean }>;
  distinctions_de?: string;
  review_status?: string;
  source_refs?: string[];
  [k: string]: unknown;
}

/** Begriff der Typisierung 3.2.9: dort sind die Aliasse einfache Zeichenketten, ein Teilzweck nennt seinen Oberzweck. */
export interface TypBegriff {
  id: string;
  pref_label_de: string;
  definition_de: string;
  aliases?: string[];
  broader?: string;
  [k: string]: unknown;
}

/** Vokabular der Typisierung 3.2.9 (planungsinstrumente_3.2.9.json). */
export interface TypVokabular {
  id: string;
  version?: string;
  label_de: string;
  terms: TypBegriff[];
  [k: string]: unknown;
}

/** Ein Vokabular (data/fmt4/vokabulare/<id>.json); 54 Stück, wie im Register register.json. */
export interface Vokabular {
  id: string;
  version: string;
  label_de: string;
  closure?: string;
  max_terms_in_this_release?: number;
  default_decision_use?: string;
  notes_de?: string;
  terms: Begriff[];
  [k: string]: unknown;
}

/** Wertebereiche des Eingabevertrags (data/fmt4/vokabulare/eingabevokabulare.json). */
export interface Eingabevokabulare {
  id: string;
  version: string;
  hinweis?: string;
  absicht: Record<string, unknown>;
  kategorien: Record<string, Record<string, unknown>>;
  [k: string]: unknown;
}

/* ---------- Methodendatenbank ---------- */

export type Rolle3 = 'bedingung' | 'angebot' | 'interpretation' | 'hinweis';
/**
 * Status einer Aussage. `ki_geprueft` (seit Methodendatenbank 3.2.7): von einer KI geprüft, keine Fachperson (K-3); bleibt
 * `unreviewed` und erscheint in der App immer als „vorläufig“, nie als geprüft.
 */
export type AussageStatus = 'migriert' | 'korrigiert' | 'abgeleitet' | 'setzung (Pilot)' | 'vorschlag' | 'ki_geprueft';
export type Review3 = 'unreviewed' | 'reviewed';
export type Suchfaehig = 'pilot' | 'vorschlag' | 'nein';

/** Werte, die in den Methodendateien vorkommen (je Merkmal eine Form; siehe anzeige.ts). */
export type AussageWert =
  | string
  | { min: number; max: number | null }
  | { art: string; min_s: number; max_s: number }
  | { termine_min: number }
  | { ressource: string; je: string }
  | { bedingung: string; wert: unknown }
  | { granularitaet: string; reichweite_2_1: string }
  | { vokabular: string; wert_2_1: string }
  | Record<string, unknown>;

/** Eine qualifizierte Aussage einer Methode zu einem Merkmal. */
export interface Aussage {
  merkmal: string;
  wert: AussageWert;
  rolle: Rolle3;
  /** Nur bei Bedingungen: hart oder weich. */
  kraft?: 'hart' | 'weich' | string;
  review: Review3;
  status: AussageStatus;
  quelle: string;
  hinweis?: string;
  /** Version, seit der die Aussage in der Datenbank steht (3.1.0 …). */
  seit?: string;
  /** Prüfung durch eine KI (ki_pruefung_3.2.7), bei Aussagen mit Status ki_geprueft. */
  pruefung?: string;
  /** Bestehende Aussage, die die KI-Prüfung 3.2.7 bestätigt hat (bleibt ungeprüft im Sinn von K-3). */
  ki_bestaetigt?: string;
}

/** Abgelöste Aussage (Datenbank 3.2.7): Nachweis, kein aktueller Wert; nie als aktueller Wert anzeigen. */
export interface AbgeloesteAussage extends Aussage {
  abgeloest_durch: string;
  grund: string;
}

/** Schritt einer Methode mit Lernhandlungen und Anforderungsbereich (KI-Kuration 3.2.5, ungeprüft). */
export interface Schritt325 {
  nr: number;
  text: string;
  akteur: 'lernende' | 'lehrkraft_leitet' | 'organisation' | string;
  handlungen: string[];
  afb: 1 | 2 | 3 | null;
  review: Review3;
  quelle: string;
}

/** KI-Kuration einer Methode (Datenbank 3.2.7): Status ki_geprueft, review unreviewed. */
export interface KiKuration {
  status: string;
  review: Review3;
  pruefung: string;
  pruefer: string;
  baustein_3_2_2: Record<string, unknown> | null;
  schritte_3_2_5: Schritt325[];
  suche_3_2_6: { zweck_bewertung: boolean; feine_lernhandlungen: string[] } | null;
}

/** Kompositionsangaben einer Methode (Datenbank 3.1/3.2.7, alle ungeprüft). */
export interface Komposition3 {
  konstitutiv: string[];
  kernkomponenten_vorschlag: { kennung: string; name: string; review: Review3 }[];
  plaetze: Record<string, unknown>[];
  rahmen: string | null;
  schritte_2_1: string[];
  variantennamen_2_1: unknown;
}

export interface Zusammenfuehrung {
  id: string;
  behalten?: string;
  nimmt_auf?: string;
  empfehlung: string;
}

/** Feldvorschläge der FMT-2.2-Prüfliste; wirken nie als Bedingung. */
export interface Vorschlaege22 {
  werte: Record<string, string>;
  pruefstatus: Record<string, string>;
  harte_filter_freigegeben: boolean;
  pruefreihenfolge?: string;
  pruefgruende?: string;
  abweichung_zum_bestand: string[];
  quelle: string;
}

export interface Evidenz3 {
  grad: string;
  befund: string;
  geltung: string;
  quelle: string;
  richtung_vorschlag: string;
  review: Review3;
}

/* ---------- Operative Projektion (liest die Suche) ---------- */

export type Geltungsbereich = { time_window_ref?: string; [k: string]: unknown };

/** Ein Fakt einer operativen Variante (Format des Pilotkatalogs). */
export interface OperativerFakt {
  key: string;
  value: unknown;
  scope: Geltungsbereich;
  state: 'known' | string;
  review: Review3;
  source_refs: string[];
  coverage: 'complete' | string;
}

/** Eine Bedingung einer operativen Variante. */
export interface OperativeBedingung {
  id: string;
  key: string;
  operator: 'ge' | 'le' | 'eq' | 'ne' | 'contains' | string;
  expected: unknown;
  force: 'hard' | 'soft';
  scope: Geltungsbereich;
  subject: 'context' | string;
  source_refs: string[];
}

export interface OperativeVariante {
  variant_id: string;
  pattern_id: string;
  granularity: 'activity' | 'sequence' | 'programme';
  source_refs: string[];
  label: string;
  facts: OperativerFakt[];
  requirements: OperativeBedingung[];
  coverage: OperativerFakt;
  _vorbereitung?: number;
  [k: string]: unknown;
}

/** Eine Methode der Methodendatenbank 3.0 (data/fmt3/methoden/<kennung>.json). */
export interface Methode3 {
  kennung: string;
  name: string;
  alternativnamen: string[];
  kurzbeschreibung: string;
  status_2_1: string;
  suchfaehig: Suchfaehig;
  korrekturen: number[];
  zusammenfuehrung: Zusammenfuehrung | null;
  merkmale: Aussage[];
  vorschlaege_2_2: Vorschlaege22 | null;
  evidenz: Evidenz3[];
  operativ: OperativeVariante[];
  kuration_offen: string[];
  /** Seit Datenbank 3.1. */
  komposition?: Komposition3;
  /** Seit Datenbank 3.2.7. */
  ki_kuration?: KiKuration;
  /** Seit Datenbank 3.2.7: ersetzte Aussagen mit Grund (nicht anzeigen). */
  abgeloeste_merkmale?: AbgeloesteAussage[];
  /**
   * Nur bei Methoden, die die App nach der Lieferung aufgenommen hat (data/fmt3/ergaenzungen): wann, warum, wer sie
   * beschrieben und geprüft hat. Alles bleibt ungeprüft.
   */
  ergaenzung?: { stand: string; grund: string; verfasst: string; pruefung: string };
  /**
   * Nur vom Lader gesetzt, nicht Teil der gelieferten Datei: die Kennung steht in data/weiterleitungen.json, die Methode
   * ist in einer anderen aufgegangen (Zusammenführung Z1–Z3). Bündel, REST, MCP und Suche der App führen sie nicht mehr.
   */
  aufgegangenIn?: string;
}

/** Methode ohne operative Projektion (für die Web-App). */
export type Methode3Anzeige = Omit<Methode3, 'operativ'>;

/** Kopf der Methodendatenbank (methodendatenbank.kopf.json). */
export interface MethodendatenbankKopf {
  id: string;
  version: string;
  stand: string;
  taxonomie: string;
  quelle: string;
  bedeutung: string;
  zaehlung: { methoden: number; suchfaehig: Record<Suchfaehig, number>; aussagen: number };
  reihenfolge: string[];
  /** Datei, Prüfsumme und Schlüsselreihenfolge der gelieferten Datenbank (zum Zusammensetzen). */
  lieferung: { datei: string; sha256: string; schluessel?: string[] };
  [k: string]: unknown;
}

/* ---------- Regeln: Eingabevertrag und Oberflächentexte ---------- */

/** Eine Kategorie des Eingabevertrags. */
export interface EingabeKategorie {
  typ: 'aufzaehlung' | 'ganzzahl' | 'wahrheitswert' | 'liste' | 'text' | string;
  werte?: string | Array<string | number>;
  min?: number;
  max?: number;
  min_elemente?: number;
  einheit?: string;
  muster?: string;
  merkmal: string;
  schluessel: string;
  rolle?: string;
  akteur?: string;
  kraft?: string;
  geltung?: string;
  benoetigt?: string;
  hinweis?: string;
  fmt_begriffe?: unknown;
  [k: string]: unknown;
}

/** Eingabevertrag (data/fmt4/suche/vertrag.json). */
export interface Eingabevertrag {
  id: string;
  version: string;
  stand: string;
  zweck: string;
  grundsaetze: string[];
  absicht: { typ: string; werte: string[]; standard: string; labels: Record<string, string> };
  kategorien: Record<string, EingabeKategorie>;
  widersprueche: string[];
  [k: string]: unknown;
}

/** Verbindliche Oberflächentexte (data/fmt4/regeln/texte.json). */
export interface UiTexte {
  id: string;
  version: string;
  stand: string;
  zweck: string;
  regel: string[];
  klassen: Record<string, { label: string; erklaerung: string }>;
  ursachen: Record<string, { label: string; vorlage: string }>;
  datengrundlage: Record<string, string>;
  zusagegrenzen: Record<string, string>;
  rueckfragen: Record<string, string>;
  verbotene_wendungen: string[];
  erlaubte_ausnahmen: string[];
  nicht_gestuetzt_verboten: string[];
  differenzierung: Record<string, unknown>;
  datenschutz: Record<string, unknown>;
  [k: string]: unknown;
}

/* ---------- Zuordnung der App-Differenzierung zur 3.0-Prüfung (Setzung der App-Umsetzung) ---------- */

/** Bedarf (cap.*, nur Personenfähigkeiten) einer Angabe, oder ausdrücklich außerhalb dessen, was die 3.0-Prüfung kennt. */
export type BedarfEintrag = { bedarf: string[]; eigene_angabe?: string } | { ausserhalb: true; grund: string };

/** Einstufung einer Hilfe der App: Art nach E50, Hilfetyp F21 und was sie der Person abnimmt. */
export interface HilfeEintrag {
  name: string;
  art: 'zugang' | 'unterstuetzung';
  /** support.access | support.guidance | support.scaffold | support.delegation */
  typ: string;
  /** cap.* oder act.*, die die Hilfe der Person abnimmt. */
  uebernimmt: string[];
  /** Die Maßnahme legt Ziel, Anspruch oder Gegenstand fest: was die Teilgruppe danach selbst tut, gilt als nicht angegeben. */
  aendert_ziel?: boolean;
  /** Bedarf (cap.*), den die Hilfe deckt; ohne Angabe gilt bei Zeilenhilfen der Bedarf der Zeile, sonst keiner. */
  deckt?: string[];
  /** Unsichere Einstufung, zur fachlichen Durchsicht vorgemerkt (mit Grund): was die Teilgruppe danach selbst tut, gilt als nicht angegeben. */
  pruefen?: string;
}

/** Regel: welche Aussage einer Methode welchen Bedarf der Methode ergibt. */
export interface BrauchtRegel {
  merkmal: string;
  wert: string;
  bedarf: string;
  setzung?: string;
}

/**
 * data/fmt4/regeln/teilgruppen-bedarf.json: Zuordnung zwischen der vorhandenen Binnendifferenzierung der App und der
 * Prüfung der Binnendifferenzierung in FMT 3.0 (D7). App-eigene Datei, Setzung der App-Umsetzung, ungeprüft.
 */
export interface TeilgruppenBedarfTabelle {
  id: string;
  version: string;
  stand: string;
  status: string;
  bedeutung: string;
  ausserhalb: string;
  bedarf: {
    bedeutung: string;
    /** Eigene Angaben der Gruppe: 'ohneSchrift:lesen', 'ohneSchrift:schreiben', 'ohneBewegung'. */
    angaben: Record<string, string[]>;
    /** Zeilen der Tabelle teilgruppen.json (und Merkmale eigener Angaben), nach denen die App antwortet. */
    zeilen: Record<string, BedarfEintrag>;
    /** Genannte Werte der Matrix (ohne neutrale Werte und gesperrte Kategorien). */
    werte: Record<string, BedarfEintrag>;
  };
  braucht: { bedeutung: string; regeln: BrauchtRegel[]; ohne_aussage: string[] };
  hilfen: { bedeutung: string; eintraege: Record<string, HilfeEintrag> };
}

/** Eine Regeldatei, deren Inhalt die App (noch) nicht im Einzelnen typisiert. */
export type Regeldatei = { id?: string; version: string; [k: string]: unknown };

/* ---------- Alles zusammen ---------- */

/**
 * Klartexte der 2.1-Altwerte, die FMT 3.0 als F47-Klassifikation oder F46-Reichweite aufbewahrt
 * (data/vocab.json, schemes): Schema-Kennung → Titel des Schemas und Wert → Label.
 */
export type Altwerte = Record<string, { titel: string; werte: Record<string, string> }>;

/* ---------- Typisierung der Planungsinstrumente 3.2.9 ---------- */

/**
 * Typisierung einer Methode (FMT 3.2.9, methodendatenbank/typisierung_3.2.9.json): Klasse, Einsatzzwecke, Handlungsebene
 * und bei Ablaufgerüsten der Ansatz. Ein KI-Vorschlag (review unreviewed): Anzeige und Filter, nie Rangfolge der Suche.
 */
export interface Typisierung3 {
  kennung: string;
  name: string;
  /** klasse.methode, klasse.geruest oder klasse.plan */
  klasse: string;
  klasse_grund?: string;
  /** ein bis drei Oberzwecke (instrument_purposes); der erste ist der Hauptzweck */
  zwecke: string[];
  /** abgeleitet aus Merkmalen oder von der KI korrigiert */
  /** abgeleitet, korrigiert (Paket 3.2.9) oder nachgeprueft (Nachprüfung der App, 2026-12-04) */
  zweck_quelle: string;
  /** Nachprüfung an der Methodenbeschreibung: Grund und die Werte davor. */
  nachpruefung?: { stand: string; grund: string; vorher: { klasse: string; zwecke: string[]; ebene: string; ansatz: string | null } };
  zweck_gruende: Record<string, string[]>;
  korrektur_grund?: string;
  /** Handlungsebene (action_levels) */
  ebene: string;
  dauer_typisch_min: number | null;
  /** bei Ablaufgerüsten der didaktische Ansatz (sequence_approaches) */
  ansatz: string | null;
  pattern: boolean;
  probleme: string[];
  review: string;
  status: string;
}

/** Vokabulare, Entscheidungsregel und Zuordnung der Typisierung 3.2.9. */
export interface TypisierungDaten {
  version: string;
  stand: string;
  review: string;
  /** Bezeichnung des Vokabulars („Didaktische Planungsinstrumente“) und Synonyme */
  label_de: string;
  alt_labels_de: string[];
  entscheidungsregel: string[];
  felder: Record<string, string>;
  /** instrument_classes, instrument_purposes, action_levels, sequence_approaches, design_problems */
  vokabulare: TypVokabular[];
  /** je Kennung der Methodendatenbank */
  methoden: Record<string, Typisierung3>;
}

export interface Fmt3Data {
  /** Stand der FMT-3-Anzeige (data/fmt4/uebergang/stand.json, bis Schritt 4 „3.2.9“). */
  version: string;
  /** Prüfsumme des Referenzpakets (Archiv data/fmt3/REFERENZ.sha256); entfällt mit der Umstellung auf die Profile. */
  referenzSha256?: string;
  merkmale: Merkmal3[];
  /** entfällt mit der Umstellung auf die Profile */
  merkmaleRegisterSha256?: string;
  sichten: Sichten;
  /** Die 54 Vokabulare (data/fmt4/vokabulare), sortiert nach Kennung. */
  vokabulare: Vokabular[];
  /** entfällt mit der Umstellung auf die Profile */
  vokabulareRegisterSha256?: string;
  eingabevokabulare: Eingabevokabulare;
  eingabevertrag: Eingabevertrag;
  uiTexte: UiTexte;
  regeln: {
    suche: Regeldatei;
    projektion: Regeldatei;
    baukasten: Regeldatei;
    differenzierungFaelle: Regeldatei;
    konformitaet: Regeldatei;
    gegenproben: Regeldatei;
    kuration: Regeldatei;
    /** App-eigene Zuordnung der vorhandenen Differenzierung zur 3.0-Prüfung (Setzung, ungeprüft). */
    teilgruppenBedarf: TeilgruppenBedarfTabelle;
  };
  katalog: { datenkorrekturen: Regeldatei; katalogstand: Regeldatei };
  taxonomie: { kennungenHistorie: Regeldatei; kompatibilitaet: Regeldatei };
  /** Suche 3.2.8: Ergänzung des Eingabevertrags (Lernort, Zweck, feine Handlungen, Rangfolge) und Merkmalsbestand. */
  suche32?: { vertragErgaenzung: Regeldatei; merkmaleInDerSuche: Regeldatei };
  /** JSON-Schemas der Suche und der Anzeige unter ihrem bisherigen Dateinamen (data/fmt4/suche/schemas, uebergang/schemas). */
  schemas: Record<string, Record<string, unknown>>;
  /** Kopf der gelieferten Methodendatenbank (Archiv); entfällt mit der Umstellung auf die Profile. */
  kopf?: MethodendatenbankKopf;
  /** Die 314 gelieferten Methoden in der Reihenfolge des Kopfs; aufgegangene tragen `aufgegangenIn`. */
  methoden: Methode3[];
  altwerte: Altwerte;
  /** Die sieben Beispielanfragen mit Referenzantwort (data/fmt4/suche/beispiele), sortiert nach Dateiname. */
  beispiele: Fmt3Beispiel[];
  /** Kuration für den Modus kuratiert (data/fmt3/kuratiert.json), nur wenn die Datei existiert. */
  kuratiert?: { katalogrevision: number | null; assertions: Fmt3Kurationsaussage[] };
  /** Typisierung der Planungsinstrumente 3.2.9 (data/fmt3/typisierung), nur wenn die Dateien da sind. */
  typisierung?: TypisierungDaten;
}

/** Was nicht Methodendaten ist: Vokabulare, Suchvertrag, Regeln, Texte, Beispiele und die Übergangsdaten der Anzeige. */
export type Fmt3Statisch = Omit<
  Fmt3Data,
  'methoden' | 'typisierung' | 'kuratiert' | 'kopf' | 'referenzSha256' | 'merkmaleRegisterSha256' | 'vokabulareRegisterSha256'
> & {
  /** Vokabulare und Entscheidungsregel der Typisierung (data/fmt4/vokabulare/planungsinstrumente.json). */
  typVokabulare: Pick<TypisierungDaten, 'label_de' | 'alt_labels_de' | 'entscheidungsregel' | 'felder' | 'vokabulare'>;
};

/** Eine Beispielanfrage (`<name>.eingabe.json`) mit der Referenzantwort des Pakets (`<name>.antwort.json`). */
export interface Fmt3Beispiel {
  /** Kennung der Anfrage (Feld id der Eingabe). */
  id: string;
  /** Dateiname ohne Endung, z. B. 01_suche_zielpassung. */
  name: string;
  eingabe: Record<string, unknown>;
  antwort: Record<string, unknown>;
}

/** Aussage der Kuration (wie Fmt3Aussage der Suche). */
export interface Fmt3Kurationsaussage {
  scope: { variant_ref?: string; [k: string]: unknown };
  attribute_id: string;
  value: unknown;
  review?: { status?: string; [k: string]: unknown };
  [k: string]: unknown;
}

/** Alles für die Web-App, ohne die operative Projektion der Methoden. */
export interface Fmt3Bundle extends Omit<Fmt3Data, 'methoden' | 'kuratiert'> {
  methoden: Methode3Anzeige[];
}

/** Was die Anzeigehelfer brauchen (Fmt3Data oder Fmt3Bundle). */
export type Fmt3Anzeigedaten = Pick<Fmt3Data, 'merkmale' | 'sichten' | 'vokabulare' | 'altwerte'>;
