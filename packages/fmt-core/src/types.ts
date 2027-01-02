import type { MaterialEntwurf } from './materialentwurf.js';
import type { AblaufBefund } from './ablaufpruefung.js';
import type { DetectedSubject, OehSubjectCrosswalk } from './fach.js';
import type { Situation } from './situation.js';
export type PiktogrammId =
  | 'vortrag'
  | 'dialog'
  | 'gruppen'
  | 'stationen'
  | 'experiment'
  | 'projekt'
  | 'quiz'
  | 'reflexion'
  | 'rolle'
  | 'visualisierung'
  | 'debatte'
  | 'ki'
  | 'uebung'
  | 'spiel'
  | 'forschen'
  | 'digital'
  | 'kreativ'
  | 'diskurs'
  | 'kooperativ'
  | 'offen'
  | 'feedback'
  | 'sprache';

export const PIKTOGRAMME: readonly PiktogrammId[] = [
  'vortrag',
  'dialog',
  'gruppen',
  'stationen',
  'experiment',
  'projekt',
  'quiz',
  'reflexion',
  'rolle',
  'visualisierung',
  'debatte',
  'ki',
  'uebung',
  'spiel',
  'forschen',
  'digital',
  'kreativ',
  'diskurs',
  'kooperativ',
  'offen',
  'feedback',
  'sprache'
] as const;

export type EvidenceGrade = 'A' | 'B' | 'C';
export type InferenceLevel = 'niedrig' | 'mittel' | 'hoch';
export type RuleBasis = 'formal' | 'E' | 'S' | 'A';
/** Status values of a catalogue entry (one list for type and input checks). */
export const BLOCK_STATUS = ['kuratiert', 'entwurf'] as const;
export type BlockStatus = (typeof BLOCK_STATUS)[number];

export interface VocabValue {
  id: string;
  label: string;
  definition?: string;
  alt?: string[];
  rang?: number;
  impliziert?: string[];
  closeMatch?: string | string[];
  relatedMatch?: string | string[];
  broadMatch?: string | string[];
  /** Room type only: room properties it offers (vocab raumbedarf). */
  bietet?: string[];
  /** Room type only: kind of special equipment it offers (vocab fachausstattungart). */
  fachausstattungArt?: string;
  /** Zielart only: knowledge types (D1) it stands for. */
  wissensart?: string[];
  /** Zielart only: forms of proof (vocab nachweisform) that go with it. */
  nachweis?: string[];
  /** Reading of the value per context (text or by key). */
  lesart?: Record<string, string> | string;
  /** Begleitziel only: the name as it stands inside a sentence ("soziales Lernen"). */
  imSatz?: string;
  /** Bildungsstufe only: highest school class of the level, used when the request names no class (FMT 4.1). */
  klasseBis?: number;
  /** Rule knowledge (FMT 4.1): malus of the context rule that uses this value. */
  gewicht?: number;
  /** Rule knowledge (FMT 4.1): situation signals that block a method carrying this value. */
  gesperrtBei?: string[];
}

/**
 * One condition of a situation signal (scheme situationssignal, FMT 4.1). All stated parts must hold.
 * Patterns apply to the folded request text (lower case, no umlauts).
 */
export interface SignalBedingung {
  muster?: string;
  nichtMuster?: string;
  /** Subject area of the lesson is one of these. */
  bereich?: string[];
  /** Room of the lesson is one of these. */
  raum?: string[];
  /** Education level of the request is one of these. */
  stufe?: string[];
  /** Request field equals the value (for list fields: contains it). */
  feld?: Record<string, string | boolean | number>;
  /** State of the matcher: a check step in the chain, or no equipment asked for. */
  zustand?: 'kettePruefung' | 'technikNichtGefragt';
  /** The chain step being filled carries this knowledge type. */
  schrittWissensart?: string;
  /** All of these signals hold. */
  alle?: string[];
  /** None of these signals holds. */
  keins?: string[];
}

/** Value of the scheme situationssignal: a condition, optionally with alternatives (oder) and the class it implies. */
export interface Situationssignal extends VocabValue, SignalBedingung {
  oder?: SignalBedingung[];
  /** School class the signal stands for (klasse-1, klasse-2, klasse-5-6). */
  klasse?: number;
}

export interface VocabGroup {
  id: string;
  label: string;
  werte: VocabValue[];
}

export interface Scheme {
  id: string;
  titel: string;
  beschreibung: string;
  werte?: VocabValue[];
  gruppen?: VocabGroup[];
}

/** Effect of a statement on the assignment. */
export type Wirkung = 'schliesst-aus' | 'warnt' | 'ordnet' | 'weist-hin';
/** Basis of a statement: formal (readable), law, or E (evidence), S (inferred), A (set). */
export type Grundlage = 'formal' | 'Recht' | 'E' | 'S' | 'A' | 'U';
/** Direction of a swap (Tausch) for a subgroup characteristic. */
export type Richtung = 'mehr-anleitung' | 'weniger-anleitung' | 'explizit-mit-strategie' | 'ohne-lesen' | 'ohne-schreiben' | 'ohne-bewegung';
/** One row of the table "Tausch oder Hilfe". */
export interface MerkmalAntwort {
  /** Id from the papers, e.g. 'vorwissen-gering'. */
  id: string;
  /** Matrix value ids (Ausprägungen) this row covers. */
  auspraegungen: string[];
  antwort: 'tausch' | 'hilfe';
  richtung?: Richtung;
  wohin: string;
  grundlage: Grundlage;
  quelle?: string;
}
/** Common field of every planning document (data/planungsprofile.json). */
export interface Kernfeld {
  id: 'rahmendaten' | 'lernvoraussetzungen' | 'ziele' | 'einordnung' | 'verlauf' | 'lernerfolg' | 'reflexion';
  name: string;
  wfelder: string[];
}

/** Terms and modules of one field of education (school, vocational school, company, university, adult education). */
export interface Planungsprofil {
  id: 'kita' | 'schule' | 'berufsschule' | 'betrieb' | 'hochschule' | 'erwachsenenbildung';
  bildungsstufe: string[];
  einheit: string;
  groessereEinheit: string;
  dokument: string;
  lehrende: string;
  lernende: string;
  status: string;
  /**
   * Grammatical forms of the terms for headings and column names (e.g. "Tätigkeit der Kursleitung"),
   * stored explicitly because the terms above are lists ("Sitzung, Lehrveranstaltung") or need a case form.
   */
  formen: PlanungsprofilFormen;
  module: Array<{ id: string; name: string }>;
}

export interface PlanungsprofilFormen {
  /** One unit, nominative singular ("Sitzung"). */
  einheit: string;
  /** Genitive with article ("der Sitzung"). */
  derEinheit: string;
  groessereEinheit: string;
  /** Accusative with preposition ("in das Modul"). */
  inGroessereEinheit: string;
  /** Genitive of the teaching person(s) with article ("der Kursleitung"). */
  derLehrenden: string;
  /** Accusative with "für" ("für die Ausbilderin oder den Ausbilder"), for headings like "Hinweise für …". */
  fuerLehrende: string;
  /** Genitive of the learners with article ("der Teilnehmenden"). */
  derLernenden: string;
}

export interface PlanungsprofileRegelsatz {
  kernfelder: Kernfeld[];
  profile: Planungsprofil[];
  hinweis?: string;
}

export interface TeilgruppenRegelsatz {
  merkmale: MerkmalAntwort[];
  /** Answer for matrix values no row names. */
  sonst: { antwort: 'hilfe'; grundlage: 'U'; wohin: string };
  /** Matrix value ids that mean no need (average, typical, none); they are ignored like not selected. */
  neutral: string[];
  /** Matrix category ids that never trigger anything. */
  gesperrt: string[];
  gesperrtText: string;
  /** When a support is withdrawn, by measure area id of the matrix plus 'sonst'. */
  abbau: Record<string, string>;
}

/** One of the nine W-fields (what, who, where, ...). */
export interface WFeld {
  id: string;
  name: string;
  frage: string;
  planung: 'gegeben' | 'vorschlag';
}
/** One of the five kinds of statements about a method. */
export interface Aussageart {
  id: 'bauweise' | 'beitrag' | 'bedarf' | 'eignung' | 'einordnung';
  name: string;
  aussage: string;
  wirkung: string;
}
/** One attribute of a method in the W-grid: a field at the method, its W-field, kind and counterpart in the situation. */
export interface Merkmal {
  /** Field name at the method, e.g. 'raumbedarf' or 'dauerMin'. */
  feld: string;
  wfeld: string;
  art: Aussageart['id'];
  /** Request fields that are the counterpart in the situation. */
  situation: string[];
  wirkung: Wirkung;
  grundlage: Grundlage;
  regel?: string;
}

export type ListenVergleich = { enthaelt?: string[]; nur?: string[]; ohne?: string[] };
/** One fit rule (Passungsregel) as data; built-in rules are applied by the matcher and only carry text and basis here. */
export interface Passungsregel {
  id: string;
  name: string;
  wfelder: string[];
  art: 'deklarativ' | 'eingebaut';
  wenn?: { methode?: Record<string, ListenVergleich>; situation?: Record<string, string[]> };
  wirkung: Wirkung;
  /** The rule warns and points to help, but does not move the method back in the ranking ("kein Tausch"). */
  keinTausch?: boolean;
  grundlage: Grundlage;
  quelle?: string;
  /** Plain German sentence shown to the teacher; {methode} is replaced by the method name. */
  text: string;
  ersetzt?: string;
}
/**
 * One message of a fit rule. With `baustein` it speaks about that method; without `baustein` it is the
 * situation-level reading of the rule (the situation part holds, so methods it names are set back), with the
 * rule's own wirkung and grundlage.
 */
export interface Regelmeldung {
  regel: string;
  wirkung: Wirkung;
  grundlage: Grundlage;
  quelle?: string;
  text: string;
  baustein?: string;
  /** Every method the message speaks about, the attached one (baustein) first (e.g. all hands-on methods of a plan). */
  bausteine?: string[];
}
export interface RegelSituation {
  vorwissen?: string;
  bildungsstufe?: string;
  komplexitaet?: string;
  sprachniveau?: string;
  fachbereich?: string;
}

export interface FacetMeta {
  id: string;
  inferenz: InferenceLevel;
  domaene: 'A' | 'B' | 'C' | 'D';
  schema: string;
  feld: string;
  kurz: string;
  name: string;
  leitfrage: string;
  fundierung: string;
  schliesst: string;
}

export interface KettenSchritt {
  id: string;
  label: string;
  funktion: string[];
  ziel: string;
  /** Didactic weight of the step: rand (opening/closing), haupt (main work), sicherung. */
  rolle?: 'rand' | 'haupt' | 'sicherung';
  /** Relative share of the time budget; the shares of a chain need not add up to 100. */
  zeitanteil?: number;
  /** Knowledge types (D1) the step asks for; without it (edge steps) the step does not bind. */
  wissensart?: string[];
  /**
   * Test (2026-12-11, realer WLO-Testsatz): in a lesson of at most this many minutes the step is left out; the check of
   * function coverage (R-04) then does not ask for it either.
   */
  entfaelltBisMin?: number;
  /**
   * Step profile (Schrittpassung 2026-12-12, after Leisen): learning actions (vocabulary actions, e.g. act.judge) the step
   * asks of the learners. A method whose core actions (Baustein.handlung) share none of them ranks after those that do.
   */
  handlung?: string[];
  /**
   * Only the typical methods (methoden) or a method the teacher names may fill the step. For under-threes the catalogue is
   * mostly unsuitable (retrieval quiz, written reflection), and there is no stage that could exclude it (Jan, 2026-12-25).
   */
  nurTypisch?: boolean;
  /** Task types of the step after Leisen (konfrontation, erarbeitung, vertiefung, uebung, transfer, reflexion). */
  aufgabentyp?: string[];
  /** What the learners have produced at the end of the step (learning product, short phrase). */
  lernprodukt?: string;
  /**
   * Methods that typically fill this step (Test 300: the experiment and the speaking chain). Among the methods that fit
   * the step, these come first; the list excludes nothing.
   */
  methoden?: string[];
}

export interface Funktionskette {
  id: string;
  label: string;
  /** Goal kinds (vocab zielart) the chain serves. */
  zielart?: string[];
  /** Approaches (vocab ansatz) that pick this chain among those of one goal kind. */
  ansatz?: string[];
  /** Evidence basis of the step sequence (FMT 2.0); a chain without it is a setting of the data. */
  grundlage?: Grundlage;
  /** Source of the chain, shown with its basis. */
  quelle?: string;
  closeMatch?: string | string[];
  relatedMatch?: string | string[];
  broadMatch?: string | string[];
  schritte: KettenSchritt[];
}

export interface Kernkomponente {
  typ?: 'Kernkomponente';
  kennung: string;
  name: string;
}

export interface SlotDef {
  typ?: 'Slot';
  kennung: string;
  name: string;
  lernfunktion: string[];
  reichweite: string;
  pflicht: boolean;
  nachKernphase?: boolean;
}

export interface Evidenzaussage {
  typ?: 'Evidenzaussage';
  grad: EvidenceGrade;
  befund: string;
  quelle: string;
  geltung: string;
  umstritten?: string;
  /**
   * methode: studies on this method itself; prinzip: derived from the underlying principle;
   * programm: studies on whole programmes over weeks, not on the single phase.
   */
  evidenzBezug?: 'methode' | 'prinzip' | 'programm';
}

export interface Steuerungsprofil {
  typ?: 'Steuerungsprofil';
  organisation?: string;
  lernweg?: string;
  inhalt?: string;
  sozial?: string;
  bewertung?: string;
  [key: string]: string | undefined;
}

export interface Quelle {
  typ?: 'Quelle';
  titel: string;
  url?: string;
  quelltyp: 'wikipedia' | 'oer' | 'fachliteratur' | 'institution';
  lizenz?: string;
}

export interface Baustein {
  '@context'?: string;
  '@id'?: string;
  typ?: 'Baustein';
  beschreibungsstufe?: string;
  kennung: string;
  name: string;
  kurzbeschreibung: string;
  alternativname: string[];
  status: BlockStatus;
  piktogramm: PiktogrammId;
  ansatz: string[];
  quellen: Quelle[];
  reichweite: string;
  komposit?: boolean;
  /** Anlass- oder formatgebundene Spezialmethode: nur bei passendem Anlass, Nennung oder Ansatz-Wunsch ohne Malus. */
  spezialisiert?: boolean;
  /** Lernzielniveaustufen nach Bloom / Anderson & Krathwohl (erinnern, verstehen, anwenden, analysieren, bewerten, erschaffen). */
  lernzielniveau?: string[];
  /** @deprecated FMT 4.0: DQR/EQR ist keine Methodeneigenschaft (Konstruktfehler); Feld wird nicht mehr erzeugt. */
  dqr?: string[];
  ki?: boolean;
  lernfunktion: string[];
  /** Core learning actions of the method (Schrittpassung, draft data/entwurf/schrittpassung.json). */
  handlung?: string[];
  /** Side learning actions of the method (Schrittpassung). */
  handlungNeben?: string[];
  /** Task types after Leisen the method serves (Schrittpassung). */
  aufgabentyp?: string[];
  /** Kind of element for step matching: methode, grossform, sozialform, werkzeug or hilfe (Schrittpassung). */
  schrittklasse?: string;
  engagement: string[];
  weltbezug: string[];
  anleitung: string[];
  steuerung?: Steuerungsprofil;
  adaptivitaet: string[];
  feedback: string[];
  interaktion: string[];
  repraesentation: string[];
  raumzeit: string[];
  rolle: string[];
  aufgabe: string[];
  sequenz: string[];
  vorbedingung: string[];
  nachbedingung: string[];
  kernkomponente: Kernkomponente[];
  slot?: SlotDef[];
  dauerMin: number;
  /** Mindestdauer des Katalogs, wenn dauerMin für eine Bildungsstufe gesenkt ist (stufendauer.ts). */
  dauerMinKatalog?: number;
  dauerMax: number;
  /** Subject areas where the method is at home; 'uebergreifend' = no subject binding. */
  fachbereich?: string[];
  /** Subject areas where the method does not fit. */
  fachbereichUngeeignet?: string[];
  /**
   * OEH school subjects (ids of data/crosswalk/oeh-faecher.json) the method is bound to within its subject areas
   * (Test 300, 2026-12-05). Per area: when the method names subjects of that area, another subject of it counts as
   * foreign; an area without named subjects stays open. Absent = no binding.
   */
  faecher?: string[];
  /** BD1: room properties the method needs (vocab raumbedarf); all must be met, empty = no special need. */
  raumbedarf?: string[];
  /** Kind of special equipment the method needs; set only when a core component fixes it (vocab fachausstattungart). */
  fachausstattungArt?: string;
  /** BD6: whether learners read or write text (vocab schriftbedarf). */
  schriftbedarf?: string[];
  /** Number of sessions the method needs at least. */
  termineMin?: number;
  /** Kind of entry: a method carries a phase; a Hilfe supports learners within a method. */
  eintragsart?: 'methode' | 'hilfe';
  /** Reasons for the Eignung statements, per attribute, with their basis. */
  /** stufeElementar: reason for the Elementarbereich only; without one it takes the reason of the Primarstufe when that level is excluded too. */
  eignungsgrund?: Partial<Record<'stufe' | 'stufeElementar' | 'vorwissen' | 'fachbereich', { text: string; grundlage: 'E' | 'S' | 'A'; quelle?: string }>>;
  /** Prior knowledge levels the method does not fit (replaces geeignetBeiVorwissen, removed with Tor D2). */
  ungeeignetBeiVorwissen?: string[];
  ungeeignetBeiStufe?: string[];
  /*
   * Rule knowledge (FMT 4.1): properties that E3-E8 kept as method ids in zuordnung.ts. Codes come from the schemes
   * einsatzposition, exposition, methodenfamilie, situationssignal, kanal and geraetearbeit.
   */
  /** Only place in a sequence where the method fits (opening or closing). */
  einsatzposition?: string[];
  /** What learners expose in front of the group (e.g. a visible position). */
  exposition?: string[];
  /** Family of methods that do the same job; one per lesson. */
  familie?: string[];
  /** Situation signals the method needs (an occasion in the request), else it loses rank. */
  anlass?: string[];
  /** Situation signals under which the method does not fit. */
  anlassUnpassend?: string[];
  /** Channel through which the method mainly conveys information (FMT 3.0 F25). */
  kanal?: string[];
  /** Lowest school class the method suits. */
  mindestKlasse?: number;
  /** Shaped for school; loses rank in higher and adult education. */
  schulgepraegt?: boolean;
  /** Learners work on devices themselves. */
  geraetearbeit?: string[];
  problem: string;
  durchfuehrung: string[];
  material: string[];
  /** Free-text note on the room (layout, setup); replaces the former field raum. */
  raumhinweis?: string;
  /** Free-text note on supervision (second adult, constant supervision, safety briefing). */
  betreuungshinweis?: string;
  gruppeMin: number;
  /** Obergrenze der Gruppengröße; null heißt keine Obergrenze (FMT 3.0, Datenkorrektur 25). */
  gruppeMax: number | null;
  teamMin?: number;
  teamMax?: number;
  vorbereitungMin: number;
  technik: string;
  internet: boolean;
  variante?: string[];
  kategorie?: string[];
  hinweis?: string;
  qualitaetsrisiko?: string[];
  evidenz: Evidenzaussage[];
  plot?: { x: number; y: number };
  [key: string]: unknown;
}

export interface SlotBelegung {
  slotKennung: string;
  inhalt: ArrangementNode;
}

export interface EinsatzNode {
  typ: 'Einsatz';
  baustein: string;
  dauerMin?: number;
  kettenschritt?: string;
  weggelassen?: string[];
  belegung?: SlotBelegung[];
}

export interface SequenzNode {
  typ: 'Sequenz';
  kettenschritt?: string;
  teile: ArrangementNode[];
}

export interface ParallelNode {
  typ: 'Parallel';
  kettenschritt?: string;
  haupt: ArrangementNode;
  begleitend: ArrangementNode[];
}

export interface WiederkehrNode {
  typ: 'Wiederkehr';
  kettenschritt?: string;
  baustein: string;
  anzahl: number;
  abstand?: string;
  dauerMin?: number;
  /** Repetitions take place in later sessions and do not count towards the time budget of this plan. */
  ausserhalbBudget?: boolean;
}

export interface AlternativeNode {
  typ: 'Alternative';
  kettenschritt?: string;
  kriterium?: string;
  optionen: ArrangementNode[];
}

export interface VerweisNode {
  typ: 'Verweis';
  kettenschritt?: string;
  arrangement: string;
}

export type ArrangementNode =
  | EinsatzNode
  | SequenzNode
  | ParallelNode
  | WiederkehrNode
  | AlternativeNode
  | VerweisNode;

export interface ArrangementKontext {
  stufe?: string;
  bildungsstufe?: string;
  fach?: string;
  vorwissen?: string;
  /** Complexity of the content (scheme komplexitaet); read by the fit rules (R-06). */
  komplexitaet?: string;
  /** Language level of the whole group (scheme sprachniveau); read by the fit rules (R-06). */
  sprachniveau?: string;
  /** Subject area (scheme fachbereich); read by the suitability entries (R-06). */
  fachbereich?: string;
  zeitbudgetMin?: number;
  /** Learning states the group brings from earlier lessons (e.g. a test on last week's content at the start). */
  vorhanden?: string[];
}

export interface Arrangement {
  '@context'?: string;
  '@id'?: string;
  typ: 'Arrangement';
  name: string;
  reichweite: string;
  zieltyp?: string;
  kontext?: ArrangementKontext;
  ablauf: ArrangementNode;
}

export interface FmtMeta {
  version: string;
  NS: string;
  creator: string;
  license: string;
  licenseName: string;
  repository: string;
}

export interface FmtData {
  VERSION: string;
  NS: string;
  creator: string;
  license: string;
  licenseName?: string;
  repository?: string;
  schemes: Scheme[];
  facetten: FacetMeta[];
  wfelder: WFeld[];
  arten: Aussageart[];
  merkmale: Merkmal[];
  /** Learned chain choice from the text (data/kettenmodell.json, Kettenfix 2026-12-16); without it the rules choose. */
  kettenmodell?: import('./kettenmodell.js').Kettenmodell;
  /** Learned method order within a chain step (data/methodenmodell.json, Kettenfix 2026-12-17); without it the ranking alone orders. */
  methodenmodell?: import('./methodenmodell.js').Methodenmodell;
  /** Chain choice from lesson features (data/kettenwerte.json, Kettenfix 2026-12-17); applies from three set features. */
  kettenwerte?: import('./kettenwerte.js').Kettenwerte;
  /** Didactic approaches suggested from the same features (data/ansatzwerte.json). */
  ansatzwerte?: import('./ansatzwerte.js').Ansatzwerte;
  /** Approach families of the register: values of the request field ansatzfamilie. */
  ansatzfamilien?: import('./ansatzwerte.js').Ansatzfamilie[];
  /** Method choice from features (data/methodenwerte.json, 2026-12-25); applies from three set lesson features. */
  methodenwerte?: import('./methodenwerte.js').Methodenwerte;
  /** Learned part per phase: learning function and position of the step × method feature (data/phasenteil.json, 2026-12-31). */
  phasenteil?: import('./phasenteil.js').Phasenteil;
  /** The same learned with a social form per phase (data/entwurf/phasenteil-sf.json): for steps with a chosen social form. */
  phasenteilSf?: import('./phasenteil.js').Phasenteil;
  /** Step values learned from lists over the whole catalogue (data/schrittwerte.json, 2027-01-01). */
  schrittwerte?: import('./schrittwerte.js').Schrittwerte;
  /** Features of the methods in the choice (data/elementgewichte.json with the profiles of data/elementmerkmale.json, 2026-12-28). */
  elementwahl?: import('./elementgewichte.js').Elementwahl;
  /** Own minimum durations of a Bildungsstufe (data/stufendauern.json, 2027-01-02); without an entry the catalogue's count. */
  stufendauern?: import('./stufendauer.js').Stufendauern;
  /** Values of features a short request leaves open, counted (data/offene-merkmale.json); for the second plan. */
  offeneMerkmale?: import('./zweiter-plan.js').OffeneMerkmale;
  ketten: Funktionskette[];
  /** Fit rules (Passungsregeln). */
  regeln: Passungsregel[];
  /** Table "Tausch oder Hilfe" for subgroups. */
  teilgruppen: TeilgruppenRegelsatz;
  planungsprofile: PlanungsprofileRegelsatz;
  bausteine: Baustein[];
  beispiele: Arrangement[];
  /** OEH school and university subjects mapped to FMT subject areas (recognition layer, optional). */
  faecher?: OehSubjectCrosswalk;
  /** Former method ids that now point to another method (merged duplicates, renamed ids). */
  weiterleitungen?: Record<string, string>;
  /** Learning material a method needs, as WLO content types (data/crosswalk/wlo-materialrollen.json, optional). */
  wloMaterialrollen?: WloMaterialrollen;
  /** Material vocabularies and method annotation, draft (data/entwurf, optional); not read by search or planning. */
  materialEntwurf?: MaterialEntwurf;
  /** Quality hints by basic dimension, draft (data/entwurf/qualitaetshinweise.json, optional); display only. */
  qualitaetEntwurf?: import('./fmt4/qualitaet.js').QualitaetEntwurf;
  /** Vorab formulierte Schritttexte der Sofort-Ausarbeitung ohne LLM (data/entwurf/schritttexte.json, optional). */
  schrittTexte?: import('./ausgestaltung.js').SchrittTexte;
}

/**
 * Material roles of the methods in WirLernenOnline content types (OEH vocabulary new_lrt_aggregated). The WLO search
 * ranks hits of these types first but never drops other hits. Order is weight; at most four types per method.
 */
export interface WloMaterialrollen {
  titel: string;
  beschreibung: string;
  status: string;
  stand: string;
  vokabular: string;
  /** Content type key → URI and German label in the OEH vocabulary. */
  inhaltstypen: Record<string, { uri: string; label: string }>;
  /** Method id → content type keys, most important first. */
  methoden: Record<string, string[]>;
  /** Method id → why the automatic material proposals search nothing for it, although its material belongs to the topic. */
  ohneVorschlag?: Record<string, string>;
  /** Methods that need several materials side by side: up to two proposals per phase instead of one. */
  mehrere?: string[];
}

export interface RuleMeta {
  id: string;
  prueft: string;
  schwere: 'Fehler' | 'Warnung' | 'Warnung / Fehler';
  grundlage: RuleBasis;
  begruendung: string;
}

export interface ValidationMessage {
  regel: string;
  schwere: 'Fehler' | 'Warnung';
  /** Basis of the rule; for R-06 the basis of the fit message itself (E, S, A, Recht, U). */
  grundlage: Grundlage;
  pfad: string;
  meldung: string;
}

export interface ValidationResult {
  gueltig: boolean;
  meldungen: ValidationMessage[];
  endzustand: string[];
  dauerMin: number;
  reichweite: string;
  wiederkehr: Array<{ anzahl: number; baustein: string }>;
  /** Minutes of distributed repetition planned for later sessions (not part of dauerMin). */
  dauerAusserhalbMin?: number;
}

export interface SearchCriteria {
  text?: string;
  reichweite?: string | string[];
  maxDauer?: number | string;
  vorhanden?: string | string[];
  liefert?: string | string[];
  vorwissen?: string;
  bildungsstufe?: string;
  gruppe?: number | string;
  maxVorbereitung?: number | string;
  maxTechnik?: string;
  ohneInternet?: boolean;
  ohneKI?: boolean;
  kategorie?: string;
  minEvidenz?: EvidenceGrade;
  ansatz?: string | string[];
  status?: BlockStatus | BlockStatus[];
  /** Strict: methods assigned to one of these subject areas. */
  fachbereich?: string | string[];
  /** Methods that fit the area: assigned to it or without subject binding, never marked unsuitable for it. */
  fuerFachbereich?: string;
  /** Room type (vocab raumtyp): only methods whose Raumbedarf it meets. */
  raum?: string;
  /** Methods that need at least one of these room properties (vocab raumbedarf). */
  raumbedarf?: string | string[];
  /** Methods that need at least one of these writing/reading abilities (vocab schriftbedarf). */
  schriftbedarf?: string | string[];
  /** Methods that need none of these room properties. */
  ohneRaumbedarf?: string | string[];
  /** Kind of entry: only methods or only helps; without it the search returns both. */
  eintragsart?: 'methode' | 'hilfe';
  /** What the learners cannot do (lesen, schreiben; true: both): methods that ask for it are left out. */
  ohneSchrift?: boolean | string | string[];
  /** Number of dates available: methods that need more (termineMin) are left out. */
  termine?: number | string;
  /** Chain (Funktionskette id): only methods that can fill a step of it (einordnungInKetten); helps fill none. */
  zieltyp?: string;
  /** Step id inside the chain zieltyp; read only together with zieltyp. */
  kettenschritt?: string;
  [facet: string]: unknown;
}

export interface ReplacementCandidate {
  baustein: string;
  name: string;
  dauerMin: number;
  warnungen: string[];
  /** Needs of the candidate (scheme raumbedarf, schriftbedarf; dates), so a caller sees what it asks of the room. */
  raumbedarf: string[];
  schriftbedarf: string[];
  termineMin?: number;
}

/** Replacements at a path and the methods left out with the reason of ausschlussInSituation. */
export interface ReplacementCheck {
  kandidaten: ReplacementCandidate[];
  /** Methods that cannot fill the step in this situation (binding of the chain step or a need not covered). */
  ausgeschlossen: Array<{ baustein: string; merkmal: string; grund: string }>;
}

export interface MatchFieldDef {
  feld: string;
  typ: 'string' | 'code' | 'codes' | 'integer' | 'boolean' | 'object';
  stufe?: number;
  bedeutung: string;
  werte?: Array<{ code: string; label: string }>;
}

export interface MatchRequest {
  text?: string;
  modus?: 'phase' | 'ablauf';
  zieltyp?: string;
  zielart?: string;
  /** Set by the server when it read zielart from the text itself: the chain then still counts as inferred. */
  zielartAusText?: boolean;
  /**
   * A language model read the lesson features, goal kind and learning action from `text`: all of them (true) or the named
   * fields. The chain choice then counts them and the reading of the server's local reader half each; a value the user
   * chose does not belong here.
   */
  merkmaleAusText?: boolean | string[];
  /** Further lesson features under the names of the element features (data/elementmerkmale.json): {Merkmal: Wert oder Werte}. */
  merkmale?: Record<string, string | string[]>;
  /** Social form chosen for single steps of the chain (step id → einzeln, partner, gruppen-gleich, gruppen-arbeitsteilig, stationen, plenum). */
  sozialformSchritt?: Record<string, string>;
  ansatz?: string | string[];
  /** Didactic approach of the register named directly (up to two ids, or keiner): counts half in ansatzVorschlaege. */
  ansatzfamilie?: string | string[];
  /**
   * Chain a language model holds to fit the text (up to two ids, the better first). It never decides: where it differs
   * from the choice by the lesson features, it comes first in weitereKetten.
   */
  kettennennung?: string | string[];
  lernfunktion?: string | string[];
  anleitung?: string | string[];
  engagement?: string | string[];
  interaktion?: string | string[];
  reichweite?: string | string[];
  /** Gewünschter Weltbezug (gegenstand, selbst, andere, gesellschaft). */
  weltbezug?: string | string[];
  /** Gewünschte Repräsentationsform / FMT 3.0 F24 (enaktiv, ikonisch, symbolisch). */
  repraesentation?: string | string[];
  /** Gewünschte Feedbackform / FMT 3.0 F31/F33 (peer, selbstkontrolle, fb-lehrkraft, unmittelbar, formativ …). */
  feedback?: string | string[];
  /** Gewünschte Sequenzlogik (instruktion-vor-problem, problem-vor-instruktion, geblockt, verschachtelt, verteilt). */
  sequenz?: string | string[];
  /** Gewünschte Rolle der Lehrperson / FMT 3.0 F16 (instrukteur, moderator, coach, ko-lernende …). */
  rolle?: string | string[];
  /** Gewünschte Lernzielniveaustufe nach Bloom / Anderson & Krathwohl (erinnern..erschaffen). */
  lernzielniveau?: string | string[];
  /** Strukturiertes Lernzielniveau als Tupel (System + Stufe + Herkunft; abgeleitete Stufen wirken erst nach Bestätigung). */
  niveau?: { system: string; stufe: string; herkunft?: 'lehrplan' | 'lehrkraft' | 'abgeleitet'; beleg?: string };
  /** Gewünschte DQR-/EQR-Niveaustufe (dqr-1..dqr-8, Kontext — nicht aufs Anspruchsband abgebildet). */
  dqr?: string | string[];
  liefert?: string | string[];
  zeitMin?: number;
  gruppe?: number;
  /** Index of an equivalent alternative proposal (0 = default). */
  variante?: number;
  /** Method ids in an outside order (FMT 3.0 ranking): orders nearly equivalent methods, excludes nothing. */
  bevorzugt?: string[];
  /** Optional precomputed semantic similarity scores (0..1) per method kennung (e.g. from Model2Vec). */
  semanticScores?: Record<string, number>;
  /** What the server's local reader (Stundenleser) read per feature, with probabilities; only the chain choice uses it. */
  merkmalsverteilung?: Record<string, Record<string, number>>;
  /** Learning action of FMT 3.0 (F03, e.g. act.execute_procedure): without a goal kind it chooses the chain. */
  handlung?: string;
  maxTechnik?: string;
  ohneInternet?: boolean;
  ohneKI?: boolean;
  maxVorbereitung?: number;
  raumzeit?: string | string[];
  /** Room type of the lesson (scheme raumtyp). */
  raum?: string;
  /** Former name of raum, still accepted. */
  lernort?: string;
  /** Room properties the room offers beyond its type (scheme raumbedarf). */
  raumBietet?: string | string[];
  /** Kind of special equipment the room offers (scheme fachausstattungart). */
  fachausstattungArt?: string;
  /** What the learners cannot do yet: lesen, schreiben. */
  ohneSchrift?: string | string[];
  /** Number of sessions of the unit. */
  termine?: number;
  vorhanden?: string | string[];
  vorwissen?: string;
  bildungsstufe?: string;
  /** Planning profile (scheme planungsprofil); derived from bildungsstufe and text when absent. */
  planungsprofil?: string;
  /** Complexity of the content (scheme komplexitaet). */
  komplexitaet?: string;
  /** Language level of the whole group (scheme sprachniveau, A1 to C2). */
  sprachniveau?: string;
  /** Number of teachers or adults leading the lesson. */
  lehrende?: number;
  /** Topic of the lesson in free text. */
  thema?: string;
  /** Name of the unit the lesson belongs to (Lernfeld, Unterrichtsreihe, Modul). */
  einheit?: string;
  /** Whether the lesson is graded. */
  bewertet?: boolean;
  /** Accompanying goals (scheme begleitziel): they never choose the chain, only order equivalent methods. */
  begleitziel?: string | string[];
  [key: string]: unknown;
}

export interface PhaseProposal {
  baustein: string;
  name: string;
  reichweite: string;
  dauerMin: number;
  dauerMax: number;
  setztVoraus: string[];
  liefert: string[];
  evidenzgrad: EvidenceGrade | null;
  /** Warnings of the method as text (rule message plus source in brackets), filled from regelmeldungen. */
  warnungen: string[];
  /** Fit rules and suitability entries that warn for this method in this situation. */
  regelmeldungen?: Regelmeldung[];
  gruende: string[];
  /** The request names this method. */
  genannt?: boolean;
}

export interface AblaufSchrittResult {
  schritt: string;
  label: string;
  ziel: string;
  baustein: string;
  name: string;
  slots: Array<{ slot: string; baustein: string; name: string }>;
  /** Names of the next three candidates in the order the step chose by. */
  alternativen: string[];
  /** Ids of up to ten candidates after the chosen one, in the order the step chose by (for „Methode tauschen“). */
  rangfolge?: string[];
  /** Social forms the step can take: a candidate in that form fits the class size and room (or the chosen method has it). */
  sozialformen?: string[];
  /** Why this method was chosen; missing for a named method placed outside the chain's steps. */
  begruendung?: MethodenBegruendung;
}

/** Signals the ranking read for the chosen method, and its place among the candidates of the step. */
export interface MethodenBegruendung {
  dafuer: string[];
  dagegen: string[];
  /** Place among all candidates tried (1 = first). */
  platz: number;
  kandidaten: number;
  /** Place before the lesson's features (methodenwerte) or the learned method model reordered the candidates. */
  platzNachRegeln?: number;
  /** Up to three candidates placed before it, with the reason they were not taken. */
  davor: Array<{ name: string; grund: string }>;
  /** The next three candidates. */
  danach: string[];
}

export interface MatchHead {
  kriterien: Record<string, unknown>;
  erkannt: Array<{ feld: string; wert: unknown; beleg: string }>;
  offen: string[];
  dauerMs?: number;
  /** Subject named in the request text, with its OEH URI. */
  fach?: DetectedSubject;
  /**
   * Einsatzzweck (0–3 Oberzwecke, der erste ist der Hauptzweck) und Handlungsebene aus dem Text (Typisierung 3.2.9).
   * Nur für Filter und Hinweise: die Rangfolge der Vorschläge ändert es nicht.
   */
  typisierung?: { zwecke: Array<{ id: string; beleg: string }>; ebene?: { id: string; beleg: string }; hinweis: string };
  /** Notes for the teacher as text (rule message plus source in brackets), filled from regelmeldungen. */
  hinweise?: string[];
  /** Helps (eintragsart 'hilfe') named in the request: never a phase, they go to the phases in step 3 of the planner. */
  genannteHilfen?: string[];
  /**
   * Rule messages of the answer: warnings of the chosen methods, the safety note, named wishes that stay.
   * Each names rule, effect, basis, source and text, and the method when it concerns one.
   */
  regelmeldungen?: Regelmeldung[];
  /** Which of the six required details the request leaves open, and what was assumed instead (field, value, reason). */
  pflichtangaben?: Situation['pflichtangaben'];
  /** Planning profile of the draft (terms and modules): stated, read from Bildungsstufe and text, or assumed (then under pflichtangaben.angenommen). */
  planungsprofil?: Planungsprofil['id'];
  /** Form of proof the check is ordered by (rule nachweis-passt-zum-ziel): stated in the request or carried by the goal kind. */
  /** quelle 'annahme': assumed (a graded test as the lesson is written); listed under pflichtangaben.angenommen. */
  nachweis?: { formen: string[]; quelle: 'anfrage' | 'zielart' | 'annahme'; grund: string };
}

export interface PhaseMatchResult extends MatchHead {
  modus: 'phase';
  /** Why a single phase is offered although a sequence was likely meant (e.g. too little time). */
  hinweis?: string;
  vorschlaege: PhaseProposal[];
  ausgeschlossen: {
    funktion: number;
    /** `merkmal`: the method's field whose need the situation does not cover, e.g. 'raumbedarf'. */
    rahmen: Array<{ baustein: string; name: string; grund: string; merkmal?: string }>;
    anschluss: Array<{ baustein: string; name: string; grund: string }>;
  };
  zaehler: {
    katalog: number;
    nachFunktion: number;
    nachRahmen: number;
    nachAnschluss: number;
    mitWarnung: number;
  };
}

/** A large form (r3 and up) that could carry the whole project; a proposal, not part of the plan. */
export interface GrossformVorschlag {
  baustein: string;
  name: string;
  dauerMin: number;
  dauerMax: number;
  /** Features of the request that speak for it, e.g. „Sozialform „Gruppen““. */
  gruende: string[];
}

export interface AblaufMatchResult extends MatchHead {
  modus: 'ablauf';
  hinweis?: string;
  kette?: { id: string; label: string };
  /** Woher die Kette kommt (zieltyp, zielart-leser, verb, standard …; modell:… wenn die gelernte Kettenwahl sie gewählt hat). */
  kettenGrund?: string;
  schritte?: AblaufSchrittResult[];
  offenSchritte?: string[];
  /** Why a chain step stayed open, e.g. no method delivers its learning state for the bound knowledge type. */
  offenGruende?: Array<{ schritt: string; grund: string }>;
  /** Methods named in the request and where they were placed. */
  verankert?: Array<{ baustein: string; schritt: string }>;
  /** Methods named in the request that could not be placed, with the reason. */
  /** `merkmal`: the method's field whose need the situation does not cover (e.g. 'raumbedarf'), when that is the reason. */
  nichtVerankert?: Array<{ baustein: string; grund: string; merkmal?: string }>;
  /** Assumptions the matcher made because the request left something open. */
  annahmen?: string[];
  arrangement?: Arrangement;
  pruefung?: {
    gueltig: boolean;
    dauerMin: number;
    /** Minutes of distributed repetition planned for later sessions (not part of dauerMin). */
    dauerAusserhalbMin?: number;
    endzustand: string[];
    meldungen: ValidationMessage[];
  };
  /**
   * Prüfung des Ablaufs (Rückmeldung Jan, 2026-12-04): Vorprodukt, Dauer gegen Methode und Beschreibung, fachfremde
   * Vorlage, Wiederholung, Phasenpassung. Leer, wenn die Prüfung nichts findet. Der Titel wird hier nicht geprüft (die
   * Anfrage hat keinen Titel); das macht pruefeAblauf mit titelFachbereich.
   */
  ablaufBefunde?: AblaufBefund[];
  /**
   * Other sequences to choose from (as zieltyp). Chosen from the lesson features, the next best come first, with their
   * probability and the features that speak for them.
   */
  weitereKetten?: Array<{ id: string; label: string; p?: number; gruende?: string[]; /** Named by the language model (kettennennung). */ genannt?: true }>;
  /** The first of weitereKetten fits almost as well as the chosen sequence: offer both. */
  kettenWahlKnapp?: boolean;
  /**
   * Up to two didactic approaches of the register (GET /api/ansaetze) that suit the lesson features, best first, with the
   * features that speak for them. A hint next to the plan: they change neither sequence nor methods.
   */
  ansatzVorschlaege?: Array<{ id: string; label: string; p: number; gruende: string[]; genannt?: true }>;
  /** Large forms that suit the features of the request, best first (only with at least three lesson features). */
  grossformen?: GrossformVorschlag[];
  /**
   * Short accompanying strand per accompanying goal (selbstregulation, sozial): a proposal to take over, not part of
   * the plan. sprache gets no strand but a note on helps in step 3.
   */
  begleitstrang?: Begleitstrang[];
}

/** One proposed accompanying strand: a short reflection at the end of the lesson that carries the goal. */
export interface Begleitstrang {
  begleitziel: string;
  baustein: string;
  name: string;
  dauerMin: number;
  position: 'ende';
  grund: string;
}

export type MatchResult = PhaseMatchResult | AblaufMatchResult;

export interface CatalogBundle {
  version: string;
  versionHash: string;
  builtAt: string;
  NS: string;
  creator: string;
  license: string;
  licenseName: string;
  repository: string;
  schemes: Scheme[];
  facetten: FacetMeta[];
  wfelder: WFeld[];
  arten: Aussageart[];
  merkmale: Merkmal[];
  kettenmodell?: import('./kettenmodell.js').Kettenmodell;
  methodenmodell?: import('./methodenmodell.js').Methodenmodell;
  /** Chain choice from lesson features (data/kettenwerte.json, Kettenfix 2026-12-17); applies from three set features. */
  kettenwerte?: import('./kettenwerte.js').Kettenwerte;
  /** Didactic approaches suggested from the same features (data/ansatzwerte.json). */
  ansatzwerte?: import('./ansatzwerte.js').Ansatzwerte;
  /** Approach families of the register: values of the request field ansatzfamilie. */
  ansatzfamilien?: import('./ansatzwerte.js').Ansatzfamilie[];
  /** Method choice from features (data/methodenwerte.json, 2026-12-25); applies from three set lesson features. */
  methodenwerte?: import('./methodenwerte.js').Methodenwerte;
  /** Learned part per phase: learning function and position of the step × method feature (data/phasenteil.json, 2026-12-31). */
  phasenteil?: import('./phasenteil.js').Phasenteil;
  /** The same learned with a social form per phase (data/entwurf/phasenteil-sf.json): for steps with a chosen social form. */
  phasenteilSf?: import('./phasenteil.js').Phasenteil;
  /** Step values learned from lists over the whole catalogue (data/schrittwerte.json, 2027-01-01). */
  schrittwerte?: import('./schrittwerte.js').Schrittwerte;
  /** Features of the methods in the choice (data/elementgewichte.json with the profiles of data/elementmerkmale.json, 2026-12-28). */
  elementwahl?: import('./elementgewichte.js').Elementwahl;
  /** Own minimum durations of a Bildungsstufe (data/stufendauern.json, 2027-01-02); without an entry the catalogue's count. */
  stufendauern?: import('./stufendauer.js').Stufendauern;
  /** Values of features a short request leaves open, counted (data/offene-merkmale.json); for the second plan. */
  offeneMerkmale?: import('./zweiter-plan.js').OffeneMerkmale;
  ketten: Funktionskette[];
  regeln: Passungsregel[];
  teilgruppen: TeilgruppenRegelsatz;
  planungsprofile: PlanungsprofileRegelsatz;
  bausteine: Baustein[];
  beispiele: Arrangement[];
  oeh: Record<string, string>;
  rules: RuleMeta[];
  faecher?: OehSubjectCrosswalk;
  weiterleitungen?: Record<string, string>;
  wloMaterialrollen?: WloMaterialrollen;
  /** Materialanbindung im Entwurf (data/entwurf): Vokabulare und Auszeichnung der Methoden; wirkt nicht auf die Planung. */
  materialEntwurf?: MaterialEntwurf;
  /** Qualitätshinweise nach Basisdimensionen (Entwurf, nur Anzeige). */
  qualitaetEntwurf?: import('./fmt4/qualitaet.js').QualitaetEntwurf;
  /** Vorab formulierte Schritttexte der Sofort-Ausarbeitung ohne LLM (data/entwurf/schritttexte.json, optional). */
  schrittTexte?: import('./ausgestaltung.js').SchrittTexte;
  /** Ausgelieferte SKOS-Dateien unter /vocabs/ ohne Endung, Entwürfe als `entwurf/<id>`. */
  skosDateien?: string[];
}
