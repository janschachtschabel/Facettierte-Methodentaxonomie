import { modellDarf, modellKette } from './kettenmodell.js';
import { ansatzVorschlaege, KEINER } from './ansatzwerte.js';
import { STUNDENMERKMALE, ZUSATZMERKMALE, werteKette } from './kettenwerte.js';
import { modellUmordnen } from './methodenmodell.js';
import { schrittwert, schrittZeilen } from './schrittwerte.js';
import { stelleImPlan } from './phasenteil.js';
import { METHODENWERT_GRUND_MIN, methodenwert, methodenwertGruende, mittlereBeitraege, nachMethodenwert, phasenwert, stundeFuerWerte, wertAmSchritt, type StundenEintrag } from './methodenwerte.js';
import { GERAET_GETEILT } from './geraetlesen.js';
import { elementGruende, elementteil, merkmalAmElement, merkmaleFehler, stundenwerte, type Stundenwerte } from './elementgewichte.js';
import { nurMethoden } from './eintragsart.js';
import type {
  AblaufMatchResult,
  AblaufSchrittResult,
  Arrangement,
  ArrangementNode,
  Baustein,
  EinsatzNode,
  EvidenceGrade,
  FmtData,
  Funktionskette,
  KettenSchritt,
  MatchFieldDef,
  MatchRequest,
  MatchResult,
  GrossformVorschlag,
  MethodenBegruendung,
  PhaseMatchResult,
  PhaseProposal,
  Regelmeldung,
  RegelSituation,
  Scheme,
  ValidationMessage,
  VocabValue
} from './types.js';
import type { FmtValidator } from './validate.js';
import { begleitzielRegelmeldung, erstelleRegeln, lageRegelmeldungen, nachweisRegelmeldung, regelLageAus, sicherheitsRegelmeldung, textSicherheitsRegelmeldung } from './regeln.js';
import { createSemanticClassifier } from './semantic.js';
import { detectMatrixTraitsFromText, scoreMethodForGroup } from './differentiationMatrix.js';
import type { MatrixScoreResult } from './differentiationMatrix.js';
import { teilgruppeOhneSchrift } from './adaptScenario.js';
import { createMentionDetector, createHintDetector } from './mentions.js';
import { createSubjectDetector, type DetectedSubject } from './fach.js';
import { pickOrder, rankingGrade, softScore } from './ranking.js';
import {
  anspruchsbandAusNiveau,
  bandPassungScore,
  methodenMaxBand,
  type Anspruchsband
} from './niveau.js';
import { KennungIndex } from './kennung.js';
import { raumBietet, raumFehlt, setztKiEin, ungedeckterBedarf, type BedarfLuecke } from './bedarf.js';
import { baueSituation, raumKlasse, type Annahme, type Situation } from './situation.js';
import { extractSubjectAndTopic, FACHBEREICH_ZU_FACH } from './thema.js';
import { ONLINE_TERMIN, RAUM_REGELN } from './raumwoerter.js';
import { liesBegleitziele } from './begleitziel.js';
import { waehlePlanungsprofil } from './planungsprofil.js';
import { FUNCTION_SHARE, phaseBudgets, stretch } from './zeitverteilung.js';
import {
  brauchtVorprodukt,
  darbietung,
  DARBIETUNG_MAX,
  erzeugteVorprodukte,
  LANGE_DARBIETUNG_STUFEN,
  pruefeAblauf,
  RAND_SPIEL,
  textdauer,
  zeigtLernstand
} from './ablaufpruefung.js';
import { bewegungsKette, handlungName, nachweisformen, normZielart, traegtBegleitziel, traegtWissensart, waehleKette, wissensartenVon, ZIELART_NACH_HANDLUNG, type Kettenwahl } from './zielart.js';
import { LEISTUNGSKONTROLLE_SCHRITT } from './entwurf.js';
import { liesLernhandlungen } from './lernhandlung.js';
import { mehrheitDerKlauseln, zielklauseln } from './zielklauseln.js';
import { compileSituationssignale } from './situationssignale.js';
import { KONTEXT_GEWICHT, kontextMalus, kontextSperre, regelWerte, type MalusKontext } from './kontextmalus.js';
import { datenschutzHinweis } from './datenschutz.js';
import { liesTypisierung, TYP_LESEN_HINWEIS, type GeleseneTypisierung } from './typLesen.js';
import { wiederkehrZeile } from './wiederkehr.js';
import { datenFuerStufe } from './stufendauer.js';
import { createValidator } from './validate.js';

const GRADE_ORDER: EvidenceGrade[] = ['A', 'B', 'C'];
const FRAME_WORDS = new Set(
  'klasse klassenstufe jahrgang minuten min stunde stunden doppelstunde einzelstunde schuler schulerinnen lernende kinder studierende teilnehmende personen sus und oder mit ohne der die das ein eine einer zum zur fur thema'.split(
    ' '
  )
);
/** Nur zum Messen (FMT_KETTENMODELL_ALLE=1): das Modell überstimmt jeden Grund der Regelkette. */
const E50_AUS = typeof process !== 'undefined' && process.env?.FMT_E50 === 'aus';
/** Zeitdeckel aus dem Testbranch ketten-fix-v2-sprint (Darbietung ≤ 25 % des Budgets, Plenumsgespräch ≤ 35 min in langen Einheiten). */
const PACING_AUS = typeof process !== 'undefined' && process.env?.FMT_PACING === 'aus';
const KETTENMODELL_ALLE = typeof process !== 'undefined' && process.env?.FMT_KETTENMODELL_ALLE === '1';
/**
 * Nur für Messungen (scripts/modell-messung/methodengold.mts): ordnet die Kandidaten eines Kettenschritts vor der Wahl
 * um, z. B. nach einem Reranker. Im Betrieb nie gesetzt.
 */
/** Bezeichnungen der Felder in der Begründung der wertebasierten Kettenwahl. */
const FELD_BEZEICHNUNG: Record<string, string> = {
  ausgangspunkt: 'Ausgangspunkt',
  arbeitsgegenstand: 'Arbeitsgegenstand',
  hauptarbeitsform: 'Arbeitsform',
  stundenprodukt: 'Produkt',
  stundenfunktion: 'Funktion',
  sozialform: 'Sozialform',
  vorlauf: 'Vorlauf',
  zielart: 'Zielart',
  ansatz: 'Ansatz',
  handlung: 'Lernhandlung',
  handlung2: 'Lernhandlung',
  bildungsstufe: 'Bildungsstufe',
  fachbereich: 'Fachbereich',
  planungsprofil: 'Planungsprofil'
};

/** Wie stark Merkmale der Stunde und Merkmale des Schritts in einer Rolle (haupt, rand, sicherung) zählen; 1 = wie gelernt. */
export type RollenFaktoren = Readonly<Record<string, { stunde: number; schritt: number }>>;

/** Liest „haupt:0.5/2,sicherung:0.25/1“ (Rolle:Stunde/Schritt). */
export function leseRollenFaktoren(s: string | undefined): RollenFaktoren {
  const out: Record<string, { stunde: number; schritt: number }> = {};
  for (const teil of (s ?? '').split(',').filter(Boolean)) {
    const m = /^(haupt|rand|sicherung):(\d+(?:\.\d+)?)\/(\d+(?:\.\d+)?)$/.exec(teil.trim());
    if (!m) throw new Error(`FMT_ROLLENFAKTOREN: „${teil}“ ist nicht lesbar, erwartet wird rolle:stunde/schritt`);
    out[m[1]] = { stunde: Number(m[2]), schritt: Number(m[3]) };
  }
  return out;
}

/**
 * Wie die Schritte die Methodenwerte nutzen, zum Messen umschaltbar (FMT_SCHRITTWAHL, 2026-12-31): „heute“ Rangsumme in
 * Einstiegs- und Hauptschritten; v1 nur nach dem Wert; v2 dazu typische Methoden des Schritts nicht fest; v3 dazu auch in
 * Sicherungsschritten. Harte Schranken (Nennung, Zeit, Raum, Technik, Warnungen, fremde Handlung …) gelten immer.
 * Standard seit 2026-12-31 ist v3 (evaluation/methodenwahl/schrittwahl/ERGEBNIS.md: verwendete WLO-Methode im Plan 6,3 → 8,7 %,
 * Planschritte „passt gut“ an zurückgehaltenen Abläufen 49,6 → 57,9 %, beides gesichert). FMT_SCHRITTWAHL=heute stellt den alten Stand her.
 */
export const schrittwahl: {
  art: 'heute' | 'v1' | 'v2' | 'v3';
  gelesen: boolean;
  phasenteil: boolean;
  schrittFaktor: number;
  hauptschrittFrei: boolean;
  spezialRegel: 'an' | 'eng' | 'aus';
  leitmethode: 'aus' | 'erste' | 'summe' | 'minuten';
  leitAnzahl: number;
  schrittwerte: boolean;
  hinweisGewicht: number;
  phasenwertFaktor: number;
  zurueckHinten: boolean;
  handlungFrei: boolean;
  profilAusStufe: boolean;
  rollenFaktoren: RollenFaktoren;
  reflexionMetakognitiv: boolean;
  doppelteInstruktion: number;
  textnaeheGewicht: number;
  abzugImWert: number;
  preisStattSperre: boolean;
  schlussphase: boolean;
} = {
  art: ((typeof process !== 'undefined' && process.env?.FMT_SCHRITTWAHL) || 'v3') as 'heute' | 'v1' | 'v2' | 'v3',
  // Auch gelesene Stundenmerkmale (Verteilung des Stundenlesers) zählen für die Methodenwerte, nicht nur gesetzte (FMT_WERTE_GELESEN=an).
  gelesen: typeof process !== 'undefined' && process.env?.FMT_WERTE_GELESEN === 'an',
  // Gelernter Phasenteil (data/phasenteil.json): Lernfunktion und Stelle des Schritts × Merkmal der Methode (FMT_PHASENTEIL=an).
  // Bleibt aus: im Plan gemessen (31.12.) überall gesichert schlechter, WLO 8,7 → 4,7 %, „passt gut“ 57,9 → 54,0 % (schrittwahl/ERGEBNIS.md).
  phasenteil: typeof process !== 'undefined' && process.env?.FMT_PHASENTEIL === 'an',
  // Zeitregel je Schritt: Eine Methode gilt als passend für den Schritt, wenn ihre Mindestdauer höchstens das
  // schrittFaktor-Fache der Schrittzeit ist (FMT_SCHRITT_FAKTOR). 1,5 seit 31.12.: WLO-Methode im Plan 8,7 → 11,1 %,
  // Prüffälle 7,5 → 10,7 %, gesichert; Pläne nicht länger, keine Methode unter ihrer Mindestdauer (schrittwahl/ERGEBNIS.md 1b).
  // 2 seit 1.1.2027, zusammen mit hauptschrittFrei: WLO +1,4 (0,6 bis 2,0), zurückgehaltene Abläufe +0,3 (0,2 bis 0,4), nirgends
  // gesichert schlechter. 2,5 brächte an WLO mehr, aber gesichert mehr stumme Impulse (docs/qualitaet/2027-01-01-zeitregeln.md).
  schrittFaktor: Number((typeof process !== 'undefined' && process.env?.FMT_SCHRITT_FAKTOR) || 2),
  // Im Hauptschritt sperrt nur die restliche Stundenzeit, nicht die Schrittzeit (FMT_HAUPTSCHRITT_FREI=aus: auch dort der Faktor).
  hauptschrittFrei: !(typeof process !== 'undefined' && process.env?.FMT_HAUPTSCHRITT_FREI === 'aus'),
  // Spezialisierte Methode ohne Anlass kommt in Arbeitsphasen nach hinten (Regel vom 11.12.). Seit 31.12. „eng“: nur noch für
  // SPEZIAL_NUR_MIT_ANLASS (FMT_SPEZIALREGEL=an alle, =aus keine). Gemessen: ×1,5 mit Regel aus WLO-Methode im Plan 8,7 → 16,0 %,
  // Prüffälle 7,5 → 14,6 %, gesichert; Gegenprobe (Sonnet, 257 Fälle): neu gewählte spezialisierte Methoden „passt gut“ 37,2 %
  // gegen 27,4 % der übrigen ohne Urteil; „eng“ an den App-Eingängen 4,8 → 9,5 % (schrittwahl/ERGEBNIS.md).
  spezialRegel: (((typeof process !== 'undefined' && process.env?.FMT_SPEZIALREGEL) || 'eng') as 'an' | 'eng' | 'aus'),
  // Leitmethode (2027-01-01): Zuerst wird die Hauptmethode der Stunde gesucht, ihre Mindestdauer am Schritt reserviert, dann
  // der Rest geplant. Von den `leitAnzahl` Methoden mit dem höchsten Wert an einem Hauptschritt gewinnt die erste, deren
  // Plan hält („erste“), oder der Plan mit der größten Wertsumme („summe“), nach Minuten gewichtet („minuten“).
  leitmethode: ((typeof process !== 'undefined' && process.env?.FMT_LEITMETHODE) || 'aus') as 'aus' | 'erste' | 'summe' | 'minuten',
  leitAnzahl: Number((typeof process !== 'undefined' && process.env?.FMT_LEIT_ANZAHL) || 5),
  // Schrittwerte (data/schrittwerte.json, 2027-01-01): gelernte Werte aus Merkmalen des Schritts, mit kleinem Gewicht zu Stunden- und
  // Phasenwert dazu. Gemessen: passt gut zur Anfrage +1,7 Punkte (0,9 bis 2,5), verwendete Methode nirgends gesichert schlechter
  // (evaluation/methodenwahl/schrittwahl/lehrdaten/). FMT_SCHRITTWERTE=aus stellt die Ordnung davor her.
  schrittwerte: !(typeof process !== 'undefined' && process.env?.FMT_SCHRITTWERTE === 'aus'),
  // Zuschlag auf den Wert einer Methode, für die ein ähnlicher Ausdruck im Text steht (METHODENHINWEISE in mentions.ts; FMT_HINWEIS_GEWICHT).
  // 4 an 926 WLO-Trainingsbeiträgen gewählt (Raster 0 bis 4), Wirkung klein: verwendete Methode im Plan +0,2 bis +0,3 Punkte,
  // nirgends gesichert schlechter (evaluation/methodenwahl/schrittwahl/hinweis/). 0 schaltet ab.
  hinweisGewicht: Number((typeof process !== 'undefined' && process.env?.FMT_HINWEIS_GEWICHT) || 4),
  // Gewicht des Phasenwerts (wie häufig die Methode in den Lernphasen des Schritts steht) als Faktor auf gamma der Schrittwerte
  // (FMT_PHASENWERT_FAKTOR, 1 = volles Gewicht). 0,5 seit 1.1.2027: Unpassende Sieger verdankten ihren Vorsprung fast nur dem
  // Phasenwert. WLO „passt gut“ +1,3, zurückgehaltene Abläufe Methode +0,16, nirgends gesichert schlechter; Preis: stummer
  // Impuls in 1 bis 2 Punkten mehr Plänen (docs/qualitaet/2027-01-01-phasenwert.md).
  phasenwertFaktor: Number((typeof process !== 'undefined' && process.env?.FMT_PHASENWERT_FAKTOR) || 0.5),
  // Methoden, die eine Regel vom Ordnen nach Wert ausnimmt (fremde Handlung, Warnung, fehlender Raum oder Technik …), kommen hinter
  // die freien Kandidaten, statt ihren Platz aus der Regelordnung zu behalten (FMT_ZURUECK_HINTEN=an). Genannte Methoden bleiben vorn.
  // Aus: an 325 Prüffällen „passt gut“ +0,7 bis +0,9 gesichert, an 6.863 zurückgehaltenen Abläufen aber −0,5 (−0,8 bis −0,3)
  // gesichert schlechter (evaluation/methodenwahl/schrittwahl/gewichte/zurueck-hinten.json).
  zurueckHinten: typeof process !== 'undefined' && process.env?.FMT_ZURUECK_HINTEN === 'an',
  // Methoden, deren Lernhandlung der Schritt nicht verlangt, werden wie die übrigen nach ihrem Wert geordnet, statt ihren Platz aus
  // der Regelordnung zu behalten (FMT_HANDLUNG_FREI=aus stellt das wieder her). In Schritten einer kooperativen Kette bleibt eine
  // Methode ohne Partner- oder Gruppenform ausgenommen. An seit 2.1.2027: wie im Betrieb verwendete Methode +1,1 (0,3 bis 1,9),
  // „passt gut“ +0,7 (0,2 bis 1,4), zurückgehaltene Abläufe Methode +0,2 (0,1 bis 0,3), nirgends gesichert schlechter
  // (docs/qualitaet/2027-01-02-regeln-und-abstand.md).
  handlungFrei: !(typeof process !== 'undefined' && process.env?.FMT_HANDLUNG_FREI === 'aus'),
  // Das Planungsprofil folgt aus der Bildungsstufe und zählt in den Methodenwerten wie ein angegebenes (FMT_PROFIL_AUS_STUFE=aus: nur ein angegebenes).
  profilAusStufe: !(typeof process !== 'undefined' && process.env?.FMT_PROFIL_AUS_STUFE === 'aus'),
  // Gewicht der Stundenmerkmale (beta) und der Schrittmerkmale (gelernte Zeilen samt Grundgewicht) je Rolle des Schritts, zum
  // Messen (FMT_ROLLENFAKTOREN=haupt:0.5/2,sicherung:0.25/1). Leer: alle zählen wie gelernt.
  rollenFaktoren: leseRollenFaktoren(typeof process !== 'undefined' ? process.env?.FMT_ROLLENFAKTOREN : undefined),
  // In einem Schritt mit der Lernfunktion Metakognition tragen metakognitive Methoden (Blitzlicht, Zielscheibe …) jede Wissensart
  // der Stunde; sonst fehlen sie in elf von zwölf Reflexionsschritten der Ketten (FMT_REFLEXION_METAKOGNITIV=aus
  // stellt das wieder her). An seit 2.1.2027, zusammen mit doppelteInstruktion:
  // „passt gut“ an 325 Prüffällen +0,9 (0,3 bis 1,6), zurückgehaltene Abläufe Methode +0,10 (0,05 bis 0,16), nirgends gesichert
  // schlechter (docs/qualitaet/2027-01-02-regeln-und-abstand.md).
  reflexionMetakognitiv: !(typeof process !== 'undefined' && process.env?.FMT_REFLEXION_METAKOGNITIV === 'aus'),
  // Abzug für eine zweite Darbietung der Lehrkraft im Plan (FMT_DOPPELTE_INSTRUKTION, ab 3 kommt die Methode nicht in
  // die erste Wahl). 1,5 seit 2.1.2027, vorher 3,5 (ebenda).
  doppelteInstruktion: Number((typeof process !== 'undefined' && process.env?.FMT_DOPPELTE_INSTRUKTION) || KONTEXT_GEWICHT.doppelteInstruktion),
  // Zuschlag je Punkt Textnähe (0 bis 1: wie sehr die Beschreibung der Methode den Themenwörtern der Anfrage ähnelt). Die
  // Regelordnung nutzt sie schon, das Ordnen nach Wert bisher nicht (FMT_TEXTNAEHE_GEWICHT, zum Messen; 0 = aus).
  textnaeheGewicht: Number((typeof process !== 'undefined' && process.env?.FMT_TEXTNAEHE_GEWICHT) || 0),
  // Abzüge (Kontextmalus, Vielfalt, Lerngruppe, zweite Darbietung) zählen auch beim Ordnen nach Wert, mal diesem Faktor
  // (FMT_ABZUG_IM_WERT, zum Messen; 0 = aus). Bisher wirken Abzüge unter der Sperre von 3 dort gar nicht.
  abzugImWert: Number((typeof process !== 'undefined' && process.env?.FMT_ABZUG_IM_WERT) || 0),
  // Sicherheit, Teilhabe, Stufe, Technik, Zeit, Fach und fehlender Gegenstand sperren; Arbeitsweise (kreativ, Kontroverse, Debatte),
  // Stellung im Ablauf, Methodenfamilie und Darbietung kosten nur ihren Abzug (FMT_PREIS_STATT_SPERRE=an, zum Messen, sinnvoll nur mit FMT_ABZUG_IM_WERT).
  preisStattSperre: typeof process !== 'undefined' && process.env?.FMT_PREIS_STATT_SPERRE === 'an',
  // Abschlussmethoden passen in die ganze Schlussphase (Schritte nach dem letzten Hauptschritt), nicht nur an den letzten Schritt
  // (FMT_SCHLUSSPHASE=aus stellt das wieder her). An seit 2.1.2027: docs/qualitaet/2027-01-02-regeln-und-abstand.md.
  schlussphase: !(typeof process !== 'undefined' && process.env?.FMT_SCHLUSSPHASE === 'aus')
};

/** Liegt der Schritt nach dem letzten Hauptschritt? */
export const inSchlussphase = (schritte: readonly { rolle?: string }[], idx: number): boolean =>
  schritte.slice(idx).every((s) => s.rolle !== 'haupt');

/**
 * Spezialisierte Methoden, die ohne Anlass nach hinten kommen, auch wenn die Spezialregel sonst nicht gilt: In der Gegenprobe
 * (31.12.) lagen sie oft daneben (Ablaufkarten 22 von 29, Soll-Ist-Folgerung 26 von 67 „passt nicht“), Referenz-Selbstabgleich
 * landete in kuratierten Szenarien im letzten Schritt. Die Großform „Kurzinput und Anwendung im Wechsel“ rückt sonst in den
 * zweiten Schritt und wird schlecht gefüllt (Bewegungsdemonstration in Wirtschaft, Szenariotest Reihe 5).
 */
export const SPEZIAL_NUR_MIT_ANLASS: ReadonlySet<string> = new Set(['ablaufkarten', 'soll-ist-folgerung', 'referenz-selbstabgleich', 'input-anwendungs-wechsel']);

/** Sozialformen, die ein Schritt im Baukasten frei bekommen kann (Werte der Nachbewertung je Phase, 2026-12-31). */
export const SOZIALFORMEN_SCHRITT = ['einzeln', 'partner', 'gruppen-gleich', 'gruppen-arbeitsteilig', 'stationen', 'plenum'] as const;
/**
 * Wie viele Lernende eine Sozialform mindestens braucht (Setzung 31.12.): Gruppenarbeit heißt mindestens zwei Gruppen zu
 * zwei. Die Mindestgrößen der Methoden reichen dafür nicht, viele Gruppenmethoden nennen 2.
 */
export const MINDEST_LERNENDE_JE_SOZIALFORM: Readonly<Record<string, number>> = {
  einzeln: 1,
  partner: 2,
  'gruppen-gleich': 4,
  'gruppen-arbeitsteilig': 4,
  stationen: 1,
  plenum: 2
};
const INTERAKTION_JE_SOZIALFORM: Record<string, readonly string[]> = {
  einzeln: ['einzel'],
  partner: ['partner'],
  'gruppen-gleich': ['kleingruppe-kooperativ', 'kleingruppe-unstrukturiert'],
  'gruppen-arbeitsteilig': ['kleingruppe-kooperativ', 'kleingruppe-unstrukturiert'],
  // Stationen: Lernende arbeiten allein, zu zweit oder in Gruppen, aber nicht im Plenum.
  stationen: ['einzel', 'partner', 'kleingruppe-kooperativ', 'kleingruppe-unstrukturiert'],
  plenum: ['plenum-lehrergeleitet', 'plenum-lernendengeleitet']
};

/** Ob eine Methode in der gewählten Sozialform läuft (nach ihrer Interaktion). */
export function passtSozialform(b: Baustein, sozialform: string): boolean {
  const ziel = INTERAKTION_JE_SOZIALFORM[sozialform];
  return Boolean(ziel && (b.interaktion || []).some((i) => ziel.includes(i)));
}

export const messHaken: {
  umordnen?: (ort: { text: string; kette: string; schritt: string }, kandidaten: Baustein[]) => Baustein[];
} = {};
const SLOT_CANDIDATES = 8;
/** Kandidaten je Schritt, die das gelernte Methodenmodell umordnet (am Methoden-Gold gewählt). */
const METHODENMODELL_K = 10;
/** Sozialformen, in denen Lernende zusammenarbeiten (Hauptschritt einer kooperativen Kette). */
const KOOPERATIVE_FORMEN = new Set(['partner', 'kleingruppe-kooperativ', 'kleingruppe-unstrukturiert']);
/** Malus für eine zweite Darbietung der Lehrkraft direkt nach einer ersten (größer als die üblichen Kontextmali). */
const DOPPEL_DARBIETUNG_MALUS = 4;
const RECURRENCE = { anzahl: 3, abstand: 'P2D' };
/** Up to this budget a plan is one session (a double period plus breaks at most). */
const SINGLE_SESSION_MAX_MIN = 180;

/**
 * Validator messages a plan under construction carries by design, so the step-by-step choice ignores them: a chain
 * state not reached yet (R-04 at /ablauf; an open step is reported on its own), an open phase before its securing
 * step (R-05), consolidation without spaced repetition (R-07), the total time over the budget (R-09 at /kontext).
 */
const imAufbauErwartet = (m: ValidationMessage) =>
  (m.regel === 'R-04' && m.pfad === '/ablauf') || m.regel === 'R-05' || m.regel === 'R-07' || (m.regel === 'R-09' && m.pfad === '/kontext');

/** Upper bound for a time budget (about a school year of one subject); keeps the allocation loops bounded. */
const MAX_BUDGET_MIN = 20000;

/** Bounds of a whole number in a request. */
export interface ZahlGrenze {
  min: number;
  max?: number;
}

/**
 * Bounds of the integer request fields as the matcher accepts them: every field from 0, zeitMin from 1 up to the budget
 * limit. REST checks and the MCP tool schemas read them, so both sides accept the same numbers as the core.
 */
export const ZAHL_GRENZEN = {
  zeitMin: { min: 1, max: MAX_BUDGET_MIN },
  gruppe: { min: 0 },
  variante: { min: 0 },
  maxVorbereitung: { min: 0 },
  termine: { min: 0 },
  lehrende: { min: 0 }
} as const satisfies Record<string, ZahlGrenze>;

/** German message for a code outside the allowed values, as every input check words it. */
export function unbekannterWert(feld: string, wert: string, erlaubt: readonly string[]): string {
  return `Feld „${feld}“: unbekannter Wert „${wert}“. Erlaubt: ${erlaubt.join(', ')}.`;
}

/** German message for a value that is no whole number within the bounds, or null when it fits. */
export function zahlFehler(feld: string, wert: unknown, grenze: ZahlGrenze = { min: 0 }): string | null {
  if (wert == null || wert === '') return null;
  const n = Number(wert);
  if (!Number.isInteger(n) || n < grenze.min) return `Feld „${feld}“: erwartet wird eine ganze Zahl ab ${grenze.min}.`;
  if (grenze.max != null && n > grenze.max) {
    return feld === 'zeitMin' ? `Feld „zeitMin“: höchstens ${grenze.max} Minuten.` : `Feld „${feld}“: höchstens ${grenze.max}.`;
  }
  return null;
}

/** An input error the caller can fix: the message and, for codes, the allowed values. */
export interface FeldFehler {
  fehler: string;
  erlaubt?: string[];
}

const list = (x: unknown): string[] =>
  x == null || x === '' ? [] : Array.isArray(x) ? x.map(String) : [String(x)];
const given = (v: unknown) => v != null && v !== '';
const fold = (s: string) =>
  String(s)
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/ß/g, 'ss');

/**
 * Performance or learning check within the lesson (folded text). Preparing for a later test is no check:
 * "Klassenarbeit vorbereiten" or "Vorbereitung auf den Test" do not match.
 */
export const LEISTUNGSKONTROLLE =
  /\bleistungs(?:kontroll|uberprufung|nachweis|messung|test|feststellung|bewertung|abfrage)\w*|\blern(?:ziel|erfolgs|stands)?(?:kontroll|uberprufung)\w*|\blernstandserhebung\w*|(?<!\b(?:vorbereitung|vorbereiten|nachbesprechung|besprechung|ruckgabe|berichtigung|korrektur|nach)\s+(?:(?:auf|fur|der|des|die|den|das|dem|einer|einen|eine|zur|zum)\s+){0,2})\b(?:test|tests|kurztest|vokabeltest|sporttest|abschlusstest|cooper-?test|klassenarbeit|klausur)\b(?!\s+(?:vor|nach)bereit\w*|\s+(?:nach)?besprechen)|\bbenot(?:ung\w*|et\w*|en)\b|\bnoten(?:gebung|vergabe)\b|(?<!\b(?:vorbereitung|vorbereiten|nachbesprechung|besprechung|ruckgabe|berichtigung|korrektur|nach|tipps|angst|ablauf|simulation|ubung|uben)\s+(?:(?:auf|fur|vor|der|die|den|das|dem|eine|einer|zur|zum)\s+){0,2}(?:\w+e[nrs]?\s+)?)\b(?:schriftlich|mundlich|praktisch)\w*\s+(?:uberprufung|prufung|abfrage|lernkontrolle)(?:en)?\b(?!\s+(?:(?:vor|nach)bereit\w*|(?:nach)?besprechen|uben|simulieren|erklaren))/;

/**
 * Removes negated phrases ("keine Gruppenarbeit", "ohne Experimente", "bitte keine Diskussion im Plenum")
 * from folded text, so that rules looking for what the request wants do not fire on what it rules out.
 */
export const NEGATED_PHRASE =
  /\b(?:ohne|kein|keine|keinen|keiner|keinem|keines|nicht|statt|anstatt|anstelle\s+von)\s+(?:(?:so|zu|der|die|das|den|dem|ein|eine|einen|viel|viele|grosse|grossen|lange|langen|offene|offenen|klassische|klassischen|in|im|auf|am)\s+)*[a-z][\w-]*(?:\s+oder\s+(?!kein|ohne|nicht)[a-z][\w-]*)?(?:\s+im\s+plenum)?/g;

export const withoutNegated = (folded: string) => folded.replace(NEGATED_PHRASE, ' ');

/** Interaction forms a negated phrase rules out, e.g. "keine Gruppenarbeit" → kleingruppe-kooperativ. */
export function negatedInteractions(folded: string): Set<string> {
  const out = new Set<string>();
  for (const m of folded.match(NEGATED_PHRASE) || []) {
    if (/gruppenarbeit|kleingruppe|teamarbeit|tischgruppe|gruppenpuzzle/.test(m)) out.add('kleingruppe-kooperativ');
    if (/partnerarbeit|tandem|zu\s+zweit/.test(m)) out.add('partner');
    if (/einzelarbeit|stillarbeit/.test(m)) out.add('einzel');
    if (/plenum|unterrichtsgesprach|klassengesprach|frontal/.test(m)) out.add('plenum-lehrergeleitet');
  }
  return out;
}

/**
 * Kinds of method a request can rule out by name ("kein Lehrervortrag", "ohne Referate"), with the methods each one covers.
 * Only whole words count, and a phrase that limits rather than bans ("nicht zu lange Vorträge") rules out nothing.
 */
const NEGATABLE_METHODS: Array<[RegExp, string[]]> = [
  [/^(?:lehrer)?vortrag\w*$|^frontal\w*$|^lehrerdarbietung\w*$/, ['lehrervortrag', 'vortrag-prompts', 'vorlesung-klassisch', 'impulsreferat']],
  [/^vorlesung\w*$/, ['vorlesung-klassisch', 'lehrervortrag']],
  [/^(?:schuler)?referat\w*$/, ['referat', 'impulsreferat']],
  [/^(?:schuler)?experiment\w*$|^versuch\w*$/, ['experiment']],
  [/^demonstrationsexperiment\w*$/, ['demonstrationsexperiment']],
  [/^rollenspiel\w*$/, ['rollenspiel']],
  [/^gruppenpuzzle\w*$/, ['gruppenpuzzle']],
  [/^quiz\w*$/, ['abrufquiz']],
  [/^(?:lehr)?film\w*$|^video\w*$/, ['lehrfilm-rezeption', 'erklaervideo', 'stop-motion-erklaerfilm']],
  [/^planspiel\w*$/, ['planspiel']],
  [/^station(?:en|enlernen|enarbeit|sarbeit|slernen)$|^lernzirkel$/, ['stationenlernen', 'stationsrotation-getaktet']],
  [/^exkursion\w*$|^ausflug\w*$|^unterrichtsgang$/, ['exkursion']],
  [/^projekt(?:e|arbeit|methode|unterricht)?$/, ['projektmethode', 'handlungsorientiertes-projekt', 'videoprojekt']],
  [/^webquests?$/, ['webquest']],
  [/^videoprojekt\w*$/, ['videoprojekt']],
  [/^(?:experten|zeitzeugen)?interviews?$/, ['experteninterview']]
];
/** Chains a task word in the text picks (Test 300): they name the activity of the learners. */
const AUFGABEN_KETTEN = new Set(['experiment', 'sprechen']);
/** AI named as a tool of the lesson, not as its topic (folded text). */
const KI_ALS_WERKZEUG =
  /\b(?:chatgpt|chatbot\w*|sprachmodell\w*|fobizz|telli|ki-?(?:tools?|werkzeug\w*|assistent\w*|gestutzt\w*|unterstutzt\w*|feedback|chat\w*))\b|\bmit\s+(?:hilfe\s+(?:von\s+|einer\s+)?)?(?:einer\s+)?ki\b|\bki\s+(?:nutzen|einsetzen|verwenden|ausprobieren)\b|\b(?:nutzung|einsatz)\s+von\s+ki\b/;
const LIMITING = /^(?:zu|lange|langen|langer|viel|viele|vielen|grosse|grossen|ausufernde\w*|reine\w*)$/;

/** Methods a negated phrase rules out by name: "statt Lehrervortrag" → lehrervortrag, vortrag-prompts, … */
export function negatedMethods(folded: string): Set<string> {
  const out = new Set<string>();
  for (const m of folded.match(NEGATED_PHRASE) || []) {
    const words = m.split(/\s+/).slice(1);
    if (words.some((w) => LIMITING.test(w))) continue;
    for (const w of words) for (const [re, ids] of NEGATABLE_METHODS) if (re.test(w)) ids.forEach((id) => out.add(id));
  }
  return out;
}

/** Slice of the original text for a range given in the folded text (folding can change the length: ß becomes ss). */
function sliceOfFolded(original: string, start: number, length: number): string {
  let pos = 0;
  let from = -1;
  let to = original.length;
  const chars = Array.from(original);
  let idx = 0;
  for (const ch of chars) {
    if (from < 0 && pos >= start) from = idx;
    if (pos >= start + length) {
      to = idx;
      break;
    }
    pos += fold(ch).length;
    idx += ch.length;
  }
  return from < 0 ? '' : original.slice(from, to).trim();
}

export interface FmtMatcher {
  zuordnen(anfrage?: MatchRequest): MatchResult;
  /** `stufe`: bildungsstufe the caller already knows; decides whether university subjects are read. */
  lesen(text: string, stufe?: string): {
    kriterien: Record<string, unknown>;
    erkannt: Array<{ feld: string; wert: unknown; beleg: string }>;
    offen: string[];
    /** Subject named in the text, with its OEH URI (school subject or Destatis university subject). */
    fach?: DetectedSubject;
    /** Einsatzzweck und Handlungsebene (Typisierung 3.2.9), nur für Filter und Hinweise. */
    typisierung?: GeleseneTypisierung;
  };
  felder(): MatchFieldDef[];
  schema(): Record<string, unknown>;
  /**
   * Checks one request field as zuordnen does (codes, whole numbers and their bounds; lernort as raum). Null when the
   * value fits or the field is no request field, so callers can check the request fields of a larger body.
   */
  pruefeFeld(feld: string, wert: unknown): FeldFehler | null;
}

/** A request the caller can fix: unknown field or value outside the vocabulary. */
export class FmtRequestError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'FmtRequestError';
  }
}

/** Ab dieser Schrittzeit (Minuten) gilt ein Hauptschritt als Arbeitsphase, die eine Kurzmethode nicht füllt. */
const ARBEITSPHASE_AB_MIN = 15;
/** Eine Methode mit höchstens so vielen Minuten Höchstdauer gilt als Kurzmethode (Impuls, Kurztransfer, Feedback). */
const KURZMETHODE_BIS_MIN = 15;
/** Ab diesem Textbezug (semantische Nähe 0–1) hat eine spezialisierte Methode einen Anlass im Text. */
const SPEZIAL_ANLASS_SCORE = 0.3;

/** Chains that let learners explore or try before instruction (PS-I). */
const ERKUNDEN_ZUERST = new Set(['fuenf-e', 'problemloesen', 'pbl-siebensprung']);

/**
 * Planer über den Katalog. Ergibt die Anfrage eine Bildungsstufe mit eigenen Mindestdauern (stufendauer.ts), plant er mit
 * der Fassung des Katalogs für diese Stufe.
 */
export function createMatcher(data: FmtData, validator: FmtValidator): FmtMatcher {
  const basis = baueMatcher(data, validator);
  const jeStufe = new Map<string, FmtMatcher>();
  return {
    ...basis,
    zuordnen(anfrage) {
      const r = basis.zuordnen(anfrage);
      const stufe = String(r.kriterien.bildungsstufe ?? '');
      const sicht = datenFuerStufe(data, stufe);
      if (sicht === data) return r;
      let m = jeStufe.get(stufe);
      if (!m) jeStufe.set(stufe, (m = baueMatcher(sicht, createValidator(sicht))));
      return m.zuordnen(anfrage);
    }
  };
}

function baueMatcher(data: FmtData, validator: FmtValidator): FmtMatcher {
  // Rule knowledge as data (FMT 4.1): situation signals and the values that carry weights, compiled once.
  const leseSignale = compileSituationssignale(data.schemes);
  const regelwerte = regelWerte(data.schemes);
  const scheme = (id: string): Scheme => data.schemes.find((s) => s.id === id)!;
  const values = (s: Scheme): VocabValue[] => s.werte || (s.gruppen || []).flatMap((g) => g.werte);
  const group = (id: string, groupId: string): VocabValue[] =>
    (scheme(id).gruppen || []).find((g) => g.id === groupId)!.werte;
  const label = (id: string, code: string) => {
    // Ein Feld ohne Vokabular zeigt seinen Wert: Ein Anzeigetext darf die Planung nie abbrechen.
    const s = data.schemes.find((x) => x.id === id);
    return (s && values(s).find((x) => x.id === code)?.label) ?? code;
  };
  const regeln = erstelleRegeln(data.regeln, label);
  const rang = new Map((scheme('reichweite').werte || []).map((w) => [w.id, w.rang ?? 0]));
  const techRank = new Map((scheme('technikbedarf').werte || []).map((w) => [w.id, w.rang ?? 0]));
  const implies = new Map((scheme('lernzustand').werte || []).map((w) => [w.id, w.impliziert || []]));
  const blocks: Map<string, Baustein> = new KennungIndex(data.bausteine.map((b) => [b.kennung, b] as const), data.weiterleitungen);
  /** Entries that may carry a chain step, a slot or a phase: every entry except the helps (eintragsart 'hilfe'). */
  const methoden = nurMethoden(data.bausteine);
  const chains = new Map<string, Funktionskette>(data.ketten.map((k) => [k.id, k]));

  const closure = (states: string[]): Set<string> => {
    const set = new Set<string>();
    const stack = [...states];
    while (stack.length) {
      const s = stack.pop()!;
      if (!set.has(s)) {
        set.add(s);
        (implies.get(s) || []).forEach((x) => stack.push(x));
      }
    }
    return set;
  };
  const bestGrade = (b: Baustein): EvidenceGrade | null =>
    GRADE_ORDER.find((g) => (b.evidenz || []).some((e) => e.grad === g)) || null;
  const hasNegativeEvidence = (b: Baustein): boolean =>
    (b.evidenz || []).some((e) =>
      /bleibt\s+empirisch\s+deutlich\s+hinter|schneide(?:t|n)\b[^.]{0,60}\bschwächer\s+ab|g\s*≈\s*[−-]\s*0\./i.test(
        e.befund || ''
      )
    );
  const states = (codes?: string[]) => (codes || []).map((z) => label('lernzustand', z));

  const opts = (vals: VocabValue[]) => vals.map((w) => ({ code: w.id, label: w.label }));
  const FIELDS: MatchFieldDef[] = [
    { feld: 'text', typ: 'string', bedeutung: 'Anfrage in freiem Text; ausdrücklich gesetzte Felder haben Vorrang' },
    {
      feld: 'modus',
      typ: 'code',
      bedeutung: 'phase: Bausteine für eine Phase; ablauf: geprüfter Ablauf für einen Zieltyp',
      werte: [
        { code: 'phase', label: 'einzelne Phase' },
        { code: 'ablauf', label: 'Ablauf' }
      ]
    },
    {
      feld: 'zieltyp',
      typ: 'code',
      stufe: 1,
      bedeutung: 'Zieltyp des Ablaufs; legt die Funktionskette fest und übergeht die Stundenmerkmale. Nur setzen, wenn ausdrücklich ein bestimmter Ablauf gewünscht ist',
      werte: data.ketten.map((k) => ({ code: k.id, label: k.label }))
    },
    {
      feld: 'zielart',
      typ: 'code',
      stufe: 1,
      bedeutung: 'Art des Lernziels; daraus folgt der Zieltyp. Die alten Wissensart-Codes werden weiter angenommen.',
      werte: [
        ...opts(values(scheme('zielart'))),
        ...opts(group('aufgabenstruktur', 'wissensart'))
          .filter((w) => !values(scheme('zielart')).some((z) => z.id === w.code))
          .map((w) => ({ ...w, label: `${w.label} (alter Code)` }))
      ]
    },
    {
      feld: 'ansatz',
      typ: 'codes',
      stufe: 1,
      bedeutung: 'Bevorzugter didaktischer Ansatz / Lernform (z. B. problemorientiert, kooperativ, forschend)',
      werte: opts(values(scheme('ansatz')))
    },
    {
      feld: 'lernfunktion',
      typ: 'codes',
      stufe: 1,
      bedeutung: 'Was die Phase leisten soll',
      werte: opts(values(scheme('lernfunktion')))
    },
    {
      feld: 'anleitung',
      typ: 'codes',
      stufe: 2,
      bedeutung: 'Gewünschter Anleitungsgrad (explizit, geleitet, offen)',
      werte: opts(values(scheme('anleitung')))
    },
    {
      feld: 'engagement',
      typ: 'codes',
      stufe: 2,
      bedeutung: 'Gewünschter Engagementmodus (passiv, aktiv, konstruktiv, interaktiv)',
      werte: opts(values(scheme('engagement')))
    },
    {
      feld: 'interaktion',
      typ: 'codes',
      stufe: 2,
      bedeutung: 'Gewünschte Sozialform / Interaktion (Einzel, Partner, Kleingruppe, Plenum)',
      werte: opts(values(scheme('interaktion')))
    },
    {
      feld: 'reichweite',
      typ: 'codes',
      stufe: 2,
      bedeutung: 'Gewünschte Granularität / Reichweite (R1 Interaktion bis R4 Kurs)',
      werte: opts(values(scheme('reichweite')))
    },
    {
      feld: 'weltbezug',
      typ: 'codes',
      stufe: 2,
      bedeutung: 'Gewünschter Weltbezug (Gegenstand, Selbst, Andere, Gesellschaft)',
      werte: opts(values(scheme('weltbezug')))
    },
    {
      feld: 'repraesentation',
      typ: 'codes',
      stufe: 2,
      bedeutung: 'Gewünschte Repräsentationsform / FMT 3.0 F24 (enaktiv, ikonisch, symbolisch)',
      werte: opts(values(scheme('repraesentation')))
    },
    {
      feld: 'feedback',
      typ: 'codes',
      stufe: 2,
      bedeutung: 'Gewünschte Feedbackform / FMT 3.0 F31/F33 (Peer, Selbstkontrolle, Lehrkraft, unmittelbar, formativ …)',
      werte: opts(values(scheme('feedback')))
    },
    {
      feld: 'sequenz',
      typ: 'codes',
      stufe: 2,
      bedeutung: 'Gewünschte Sequenzlogik (Instruktion vor Problem, Problem vor Instruktion, geblockt, verschachtelt, verteilt)',
      werte: opts(values(scheme('sequenzlogik')))
    },
    {
      feld: 'rolle',
      typ: 'codes',
      stufe: 2,
      bedeutung: 'Gewünschte Rolle der Lehrperson / FMT 3.0 F16 (Instrukteur, Moderator, Coach, Ko-Lernende …)',
      werte: opts(values(scheme('agentenrolle')))
    },
    {
      feld: 'lernzielniveau',
      typ: 'codes',
      stufe: 2,
      bedeutung: 'Gewünschte Lernzielniveaustufe nach Bloom / Anderson & Krathwohl (erinnern bis erschaffen)',
      werte: opts(values(scheme('lernzielniveau')))
    },
    {
      feld: 'dqr',
      typ: 'codes',
      stufe: 2,
      bedeutung: 'Genanntes DQR-/EQR-Niveau (dqr-1 bis dqr-8) – Kontext der Anfrage, wirkt nicht auf die Methodenwahl',
      werte: opts(values(scheme('dqr')))
    },
    {
      feld: 'liefert',
      typ: 'codes',
      stufe: 1,
      bedeutung: 'Lernzustand, den der Baustein liefern soll',
      werte: opts(values(scheme('lernzustand')))
    },
    { feld: 'zeitMin', typ: 'integer', stufe: 2, bedeutung: 'Verfügbare Minuten: für die Phase oder als Zeitbudget des Ablaufs' },
    { feld: 'gruppe', typ: 'integer', stufe: 2, bedeutung: 'Größe der Lerngruppe' },
    {
      feld: 'variante',
      typ: 'integer',
      bedeutung: 'Nummer eines gleichwertigen alternativen Vorschlags (0 = Standard, 1 = nächster Vorschlag usw.)'
    },
    {
      feld: 'bevorzugt',
      typ: 'codes',
      bedeutung:
        'Kennungen von Methoden in einer Rangfolge von außen (z. B. FMT 3.0 nach Lernhandlung): bei ähnlicher Eignung steht eine frühere Methode vorn; im ersten Hauptschritt kommt eine davon vor andere, wenn sie dort passt; schließt nichts aus'
    },
    {
      feld: 'handlung',
      typ: 'string',
      bedeutung:
        'Lernhandlung nach FMT 3.0 (F03, z. B. act.execute_procedure): ohne Zielart wählt sie die Kette (z. B. Verfahren ausführen → Prozeduren üben); eine angegebene Zielart oder ein genannter Zieltyp bleibt'
    },
    {
      feld: 'handlung2',
      typ: 'string',
      bedeutung: 'Zweite Lernhandlung nach FMT 3.0 in derselben Einheit (z. B. erst vergleichen, dann begründen); ordnet nur, wählt keine Kette'
    },
    {
      feld: 'maxTechnik',
      typ: 'code',
      stufe: 2,
      bedeutung: 'Geräte, die höchstens verfügbar sind',
      werte: opts(values(scheme('technikbedarf')))
    },
    { feld: 'ohneInternet', typ: 'boolean', stufe: 2, bedeutung: 'Keine Internetverbindung' },
    { feld: 'ohneKI', typ: 'boolean', stufe: 2, bedeutung: 'Keine Bausteine mit KI' },
    { feld: 'maxVorbereitung', typ: 'integer', stufe: 2, bedeutung: 'Minuten für die erstmalige Vorbereitung' },
    {
      feld: 'raumzeit',
      typ: 'codes',
      stufe: 2,
      bedeutung: 'Ort und Zeit, die der Baustein erlauben muss',
      werte: opts(values(scheme('raumzeit')))
    },
    {
      feld: 'raum',
      typ: 'code',
      stufe: 2,
      bedeutung: 'Raum der Stunde (Klassenraum, Sporthalle, Fachraum, draußen, Hörsaal); Methoden, deren Raumbedarf er nicht deckt, scheiden aus',
      werte: opts(values(scheme('raumtyp')))
    },
    {
      feld: 'raumBietet',
      typ: 'codes',
      bedeutung: 'Raumeigenschaften, die der Raum abweichend vom Raumtyp bietet (z. B. Bewegungsfläche, Wandfläche)',
      werte: opts(values(scheme('raumbedarf')))
    },
    {
      feld: 'fachausstattungArt',
      typ: 'code',
      bedeutung: 'Art der Fachausstattung, die der Raum bietet (Sport, Musik, Labor, Werkstatt, Küche, Rechner)',
      werte: opts(values(scheme('fachausstattungart')))
    },
    {
      feld: 'ohneSchrift',
      typ: 'codes',
      stufe: 2,
      bedeutung: 'Was die Lernenden noch nicht können (lesen, schreiben); Methoden mit diesem Schriftbedarf scheiden aus',
      werte: [
        { code: 'lesen', label: 'Lesen' },
        { code: 'schreiben', label: 'Schreiben' }
      ]
    },
    { feld: 'termine', typ: 'integer', bedeutung: 'Anzahl der Termine (Sitzungen, Stunden) der Einheit' },
    {
      feld: 'nachweis',
      typ: 'code',
      bedeutung: 'Woran sich der Lernerfolg zeigen soll (schriftlich, mündlich, praktisch, Produkt); ordnet die Prüfmethode',
      werte: opts(values(scheme('nachweisform')))
    },
    {
      feld: 'begleitziel',
      typ: 'codes',
      bedeutung:
        'Was nebenbei gefördert werden soll (Fach- und Bildungssprache, soziales Lernen, Selbstregulation); wählt nie die Kette, ordnet nur unter gleichwertigen Methoden und schlägt einen kurzen Begleitstrang vor',
      werte: opts(values(scheme('begleitziel')))
    },
    {
      feld: 'vorhanden',
      typ: 'codes',
      stufe: 3,
      bedeutung: 'Lernzustände, die die Lerngruppe schon erreicht hat',
      werte: opts(values(scheme('lernzustand')))
    },
    {
      feld: 'vorwissen',
      typ: 'code',
      stufe: 4,
      bedeutung: 'Vorwissen zum Zielgegenstand',
      werte: opts(values(scheme('vorwissen')))
    },
    {
      feld: 'komplexitaet',
      typ: 'code',
      stufe: 4,
      bedeutung: 'Komplexität des Inhalts für die Lerngruppe (gering, mittel, hoch); Methoden mit hoher Eigenverantwortung warnen bei hoher Komplexität',
      werte: opts(values(scheme('komplexitaet')))
    },
    {
      feld: 'sprachniveau',
      typ: 'code',
      stufe: 4,
      bedeutung: 'Sprachniveau der ganzen Lerngruppe (A1 bis C2); nicht für eine Teilgruppe angeben',
      werte: opts(values(scheme('sprachniveau')))
    },
    // No stufe: nothing in the matcher reads it yet (lehrkraft-nicht-doppelt is about parallel methods, Paket C), so it
    // is no open question; komplexitaet and sprachniveau stay open questions because their rules warn (Task B3).
    { feld: 'lehrende', typ: 'integer', bedeutung: 'Anzahl der Lehrenden oder Begleitpersonen im Raum (Teamteaching: 2)' },
    { feld: 'thema', typ: 'string', bedeutung: 'Thema der Stunde in freiem Text; ergänzt oder ersetzt das aus dem Text gelesene Thema' },
    { feld: 'einheit', typ: 'string', bedeutung: 'Einheit, zu der die Stunde gehört (z. B. Lernfeld 3, Unterrichtsreihe zu Ökologie, Modul Datenanalyse)' },
    { feld: 'bewertet', typ: 'boolean', bedeutung: 'Die Stunde oder ihr Ergebnis wird benotet oder bewertet' },
    {
      feld: 'bildungsstufe',
      typ: 'code',
      stufe: 4,
      bedeutung: 'Bildungsstufe',
      werte: opts(values(scheme('bildungsstufe')))
    },
    {
      feld: 'ausgangspunkt',
      typ: 'code',
      bedeutung:
        'Ausgangspunkt der Stunde: wovon die Hauptarbeit ausgeht (Sachfrage, Erfahrung, Problem oder Fall, Streitfrage, Werk, Vorhaben, Können, Lernstand). Stundenmerkmal: ab drei gesetzten Stundenmerkmalen wählen sie mit Zielart und Lernhandlung die Kette (Gewichtstabelle), ein genannter Zieltyp bleibt',
      werte: opts(values(scheme('ausgangspunkt')))
    },
    {
      feld: 'arbeitsgegenstand',
      typ: 'code',
      bedeutung:
        'Arbeitsgegenstand der Stunde: woran die Lernenden hauptsächlich arbeiten. Stundenmerkmal: ab drei gesetzten Stundenmerkmalen wählen sie mit Zielart und Lernhandlung die Kette (Gewichtstabelle), ein genannter Zieltyp bleibt',
      werte: opts(values(scheme('arbeitsgegenstand')))
    },
    {
      feld: 'hauptarbeitsform',
      typ: 'code',
      bedeutung:
        'Hauptarbeitsform der Stunde: was die Lernenden die meiste Zeit tun. Stundenmerkmal: ab drei gesetzten Stundenmerkmalen wählen sie mit Zielart und Lernhandlung die Kette (Gewichtstabelle), ein genannter Zieltyp bleibt',
      werte: opts(values(scheme('hauptarbeitsform')))
    },
    {
      feld: 'stundenprodukt',
      typ: 'code',
      bedeutung:
        'Produkt der Stunde: was am Ende der Hauptarbeit steht. Stundenmerkmal: ab drei gesetzten Stundenmerkmalen wählen sie mit Zielart und Lernhandlung die Kette (Gewichtstabelle), ein genannter Zieltyp bleibt',
      werte: opts(values(scheme('stundenprodukt')))
    },
    {
      feld: 'stundenfunktion',
      typ: 'code',
      bedeutung:
        'Funktion der Stunde im Lernweg (Einführung, Erarbeitung, Üben, Vertiefung, Transfer, Prüfungsvorbereitung, Diagnose). Stundenmerkmal: ab drei gesetzten Stundenmerkmalen wählen sie mit Zielart und Lernhandlung die Kette (Gewichtstabelle), ein genannter Zieltyp bleibt',
      werte: opts(values(scheme('stundenfunktion')))
    },
    {
      feld: 'sozialform',
      typ: 'code',
      bedeutung:
        'Sozialform der Hauptarbeit in der Stunde (Plenum, einzeln, Partner, Gruppen gleich oder arbeitsteilig, Stationen). Stundenmerkmal: ab drei gesetzten Stundenmerkmalen wählen sie mit Zielart und Lernhandlung die Kette (Gewichtstabelle), ein genannter Zieltyp bleibt',
      werte: opts(values(scheme('sozialform')))
    },
    {
      feld: 'vorlauf',
      typ: 'code',
      bedeutung:
        'Vorlauf: ob die Lernenden den Input vor der Stunde selbst aufgenommen haben (Selbstlernphase, z. B. Flipped Classroom). Stundenmerkmal: ab drei gesetzten Stundenmerkmalen wählen sie mit Zielart und Lernhandlung die Kette (Gewichtstabelle), ein genannter Zieltyp bleibt',
      werte: opts(values(scheme('vorlauf')))
    },
    {
      feld: 'ansatzfamilie',
      typ: 'codes',
      bedeutung:
        'Didaktischer Ansatz des Registers, der die Stunde als Ganzes prägt, höchstens zwei, der wichtigere zuerst; keiner, wenn keiner passt. Zählt in ansatzVorschlaege neben den Merkmalen zur Hälfte und ändert den Ablauf nicht',
      werte: [...(data.ansatzfamilien ?? []).map((a) => ({ code: a.id, label: a.label })), { code: KEINER, label: 'Kein Ansatz passt' }]
    },
    {
      feld: 'kettennennung',
      typ: 'codes',
      bedeutung:
        'Kette, die ein Sprachmodell aus dem Text für passend hält, höchstens zwei, die bessere zuerst. Sie entscheidet nicht: Weicht sie von der Wahl aus den Merkmalen ab, steht sie in weitereKetten vorn (genannt: true)',
      werte: data.ketten.map((k) => ({ code: k.id, label: k.label }))
    },
    {
      feld: 'merkmale',
      typ: 'object',
      bedeutung:
        'Weitere Merkmale der Stunde unter den Namen der Elementmerkmale (GET /api/elementmerkmale), je ein Wert oder eine Liste, z. B. {"beurteilung": "selbst", "material": ["text", "bild"]}. Ab drei gesetzten Stundenmerkmalen ordnen sie mit den Merkmalen der Methoden die Methoden und Großformen; sie filtern nichts'
    },
    {
      feld: 'sozialformSchritt',
      typ: 'object',
      bedeutung:
        'Sozialform einzelner Schritte, frei gewählt: Kennung des Kettenschritts → einzeln, partner, gruppen-gleich, gruppen-arbeitsteilig, stationen oder plenum, z. B. {"erarbeitung": "partner"}. Der Schritt nimmt dann eine Methode in dieser Form, wenn eine passt; Schritte, die die Kette nicht hat, zählen nicht'
    },
    {
      feld: 'planungsprofil',
      typ: 'code',
      stufe: 4,
      bedeutung: 'Planungsprofil: Begriffe und Module des Entwurfs; ohne Angabe folgt es aus Bildungsstufe und Text',
      werte: opts(values(scheme('planungsprofil')))
    },
    {
      feld: 'fachbereich',
      typ: 'code',
      stufe: 4,
      bedeutung: 'Fächergruppe des Unterrichts; fachtypische Methoden werden bevorzugt, ungeeignete zurückgestellt',
      werte: opts(values(scheme('fachbereich')).filter((w) => w.id !== 'uebergreifend'))
    }
  ];

  const felder = () => FIELDS.map((f) => ({ ...f }));
  const grenzeVon = (feld: string): ZahlGrenze => (ZAHL_GRENZEN as Record<string, ZahlGrenze>)[feld] ?? { min: 0 };

  function schema() {
    const prop = (f: MatchFieldDef) => {
      const codes = f.werte ? f.werte.map((w) => w.code) : null;
      const base =
        f.typ === 'codes'
          ? { type: 'array', items: codes ? { enum: codes } : { type: 'string' }, uniqueItems: true }
          : f.typ === 'code'
            ? { enum: codes }
            : f.typ === 'integer'
              ? (({ min, max }) => ({ type: 'integer', minimum: min, ...(max != null ? { maximum: max } : {}) }))(grenzeVon(f.feld))
              : f.typ === 'object'
                ? { type: 'object', additionalProperties: { anyOf: [{ type: 'string' }, { type: 'array', items: { type: 'string' } }] } }
                : { type: f.typ };
      return Object.assign({ description: f.bedeutung }, base);
    };
    return {
      $schema: 'https://json-schema.org/draft/2020-12/schema',
      $id: data.NS + 'anfrage.schema.json',
      title: 'FMT-Anfrage',
      type: 'object',
      additionalProperties: false,
      properties: Object.fromEntries(FIELDS.map((f) => [f.feld, prop(f)]))
    };
  }

  function pruefeFeld(key: string, wert: unknown): FeldFehler | null {
    const f = FIELDS.find((x) => x.feld === (key === 'lernort' ? 'raum' : key));
    if (!f) return null;
    if (key === 'sozialformSchritt') {
      const ok =
        wert && typeof wert === 'object' && !Array.isArray(wert) && Object.values(wert).every((v) => (SOZIALFORMEN_SCHRITT as readonly unknown[]).includes(v));
      return ok ? null : { fehler: `Feld „sozialformSchritt“: erwartet wird ein Objekt Schritt → ${SOZIALFORMEN_SCHRITT.join(', ')}.` };
    }
    if (f.typ === 'object') {
      const fehler = data.elementwahl
        ? merkmaleFehler(data.elementwahl, wert)
        : wert && typeof wert === 'object' && !Array.isArray(wert)
          ? null
          : `Feld „${key}“: erwartet wird ein Objekt.`;
      return fehler ? { fehler } : null;
    }
    if (f.typ === 'integer') {
      const fehler = zahlFehler(key, wert, grenzeVon(f.feld));
      return fehler ? { fehler } : null;
    }
    if (!f.werte) return null;
    const erlaubt = f.werte.map((w) => w.code);
    const falsch = list(wert).find((v) => !erlaubt.includes(v) && !(typeof v === 'string' && erlaubt.some((c) => c.toLowerCase() === v.trim().toLowerCase())));
    return falsch === undefined ? null : { fehler: unbekannterWert(key, falsch, erlaubt), erlaubt };
  }

  /** Code values given in another letter case („A2“ for „a2“) are taken as the code. */
  function ohneGrossschreibung(a: MatchRequest): MatchRequest {
    const out: Record<string, unknown> = { ...a };
    for (const [key, wert] of Object.entries(a)) {
      const f = FIELDS.find((x) => x.feld === (key === 'lernort' ? 'raum' : key));
      if (!f?.werte) continue;
      const codes = f.werte.map((w) => w.code);
      const norm = (v: unknown) => (typeof v === 'string' && !codes.includes(v) ? codes.find((c) => c.toLowerCase() === v.trim().toLowerCase()) ?? v : v);
      out[key] = Array.isArray(wert) ? wert.map(norm) : norm(wert);
    }
    return out as MatchRequest;
  }

  /** Validates a request and returns it with old zielart codes normalised; the former field lernort is checked as raum. */
  function check(input: MatchRequest): MatchRequest {
    const a = ohneGrossschreibung(input);
    // Used up by mitTextsignalen, no criterion of the match.
    delete a.merkmaleAusText;
    Object.keys(a).forEach((key) => {
      if (key === 'semanticScores' || key === 'merkmalsverteilung' || key === 'niveau' || key === 'zielartAusText') return;
      const f = FIELDS.find((x) => x.feld === (key === 'lernort' ? 'raum' : key));
      if (!f) throw new FmtRequestError(`Unbekanntes Feld „${key}“. Erlaubt: ${FIELDS.map((x) => x.feld).join(', ')}.`);
      const fehler = pruefeFeld(key, a[key]);
      if (fehler) throw new FmtRequestError(fehler.fehler);
    });
    return given(a.zielart) ? { ...a, zielart: normZielart(String(a.zielart)) } : a;
  }

  const functionWords: Array<[string, string]> = values(scheme('lernfunktion'))
    .flatMap((w) => (w.alt || []).map((a): [string, string] => [fold(a), w.id]))
    .concat([
      ['wiederholen', 'konsolidierung'],
      ['uben', 'konsolidierung'],
      ['festigen', 'konsolidierung'],
      ['sichern', 'konsolidierung'],
      ['reflektieren', 'metakognition'],
      ['vorwissen aktivieren', 'orientierung'],
      ['motivieren', 'orientierung'],
      ['diagnose', 'diagnose'],
      ['lernstand', 'diagnose']
    ]);

  /** The action verb names the goal kind (and approach) when no learning goal is stated ("aushandeln" → judgement). */
  const VERB_CHAINS: Array<[RegExp, { zielart: string; ansatz?: string[] }]> = [
    [/\b(?:diskutier|debattier|beurteil|bewert|erorter|aushandel|abwag)\w*|\bstellung\s+(?:nehmen|beziehen)|\bstreit\w*\s+(?:in\s+der\s+klasse\s+)?(?:besprechen|klaren|schlichten)|\b(?:fake\s*news|falschmeldung\w*)\s+erkennen/, { zielart: 'urteilen' }],
    [/\bfall(?:bearbeitung|arbeit|studie|analyse)\w*|\bfalle?\s+(?:losen|bearbeiten)/, { zielart: 'problemloesen' }],
    [/\bprojekt(?:tag|woche|arbeit|unterricht)\w*|\b(?:netzwerk|event|fest|ausflug|budget)\w*\s+planen\b/, { zielart: 'gestalten', ansatz: ['offen'] }],
    [/\b(?:ausprobier|erkund|untersuch|experimentier)\w*|\b(?:pflanzen|baume|tiere|vogel|gesteine|stoffe)\w*\s+(?:\w+\s+){0,3}bestimmen\b/, { zielart: 'konzepte', ansatz: ['forschend'] }]
  ];
  /** Activity verbs that describe a whole lesson as well as a phase. */
  const ACTIVITY_WORD = /^(?:uben|ubt|wiederhol|festig|trainier|automatisier|(?:abschluss)?(?:prufungs|klausur)vorbereit)/;
  /** Course stages that end in "-phase" but name no phase of a lesson. */
  const STAGE_PHASE = /\be-?phase\b|einfuhrungsphase|qualifikationsphase/g;
  /**
   * Words that ask for one method or activity, not a whole lesson: "eine Methode für …", "Methoden/Ideen für …",
   * "ein Spiel für …", a loosening-up ("Auflockerung") or the start of the lesson ("Stundenanfang").
   */
  const SINGLE_METHOD_WORD =
    /\b(?:eine|einzelne|nur\s+eine)\s+(?:methode|phase|aktivitat)\b|\b(?:methoden?|ideen?|aktivitaten)\s+(?:fur|zu[mr]?)\b|\bein\s+spiel\s+(?:fur|zu[mr]?)\b|\bauflockerung\w*|\bstundenanfang\w*/;
  /** Words that ask for one phase of a lesson. */
  const PHASE_WORD =
    /\b(?:einstieg\w*|eroffnung|sicherung\w*|abschluss(?!prufung)\w*|ausstieg|warm-?up|aufwarm\w*|stundenbeginn|stundenende|\w*phase|zum\s+(?:beginn|ende|schluss)|am\s+(?:anfang|ende|schluss)|zu\s+beginn)\b/;

  const semantic = createSemanticClassifier(data);
  /** School subjects (OEH discipline ids) whose lessons without a stated goal assume judging (zielart urteilen). */
  const URTEILS_FAECHER = new Map([
    ['160', 'Ethik'],
    ['450', 'Philosophie'],
    ['520', 'Religion']
  ]);
  /**
   * Session length assumed for a plan when the request names no time: one lesson at school and in vocational education, a
   * double period in higher and adult education. Measured per area (docs/qualitaet/2027-01-01-zeitregeln.md): 90 minutes met
   * the methods in use less often in vocational education, more often in the other two.
   */
  const STANDARD_STUNDE_MIN = 45;
  const STANDARD_DOPPELSTUNDE_MIN = 90;
  /**
   * Bildungsangebot in the Elementarbereich. The synthetic Kita flows run 15 minutes in the median and nearly all up to 45
   * (evaluation/methodenwahl/schrittwahl/gewichte/h1/h1a-dauern.json). In 30 minutes a whole offer fits (the play-based one
   * from 40 minutes on, shorter ones as an exploration; evaluation/elementarbereich/LIESMICH.md).
   */
  const ELEMENTAR_ANGEBOT_MIN = 30;
  const DOPPELSTUNDE_STUFEN = new Set(['hochschule', 'erwachsenenbildung']);
  /** An offer in a Kita (Bildungsangebot) without a stated time; see ELEMENTAR_ANGEBOT_MIN. */
  const standardzeit = (stufe: unknown) =>
    stufe === 'elementar' ? ELEMENTAR_ANGEBOT_MIN : DOPPELSTUNDE_STUFEN.has(String(stufe ?? '')) ? STANDARD_DOPPELSTUNDE_MIN : STANDARD_STUNDE_MIN;
  /** Practical rooms of vocational education. */
  const PRAXISRAEUME = new Set(['werkraum', 'lehrkueche', 'fachraum']);
  /** Fields whose rules read negations themselves ("ohne Tablets", "ohne Vorbereitung"); all others read the text without negated phrases. */
  const NEGATION_AWARE = new Set(['ohneSchrift', 'maxTechnik', 'ohneInternet', 'ohneKI', 'vorwissen', 'maxVorbereitung', 'anleitung', 'zeitMin', 'gruppe', 'komplexitaet', 'sprachniveau', 'lehrende', 'einheit', 'bewertet']);
  /** Goal kinds of a movement lesson (the old knowledge-type code psychomotorik). */
  const BEWEGUNG_ZIELARTEN = new Set(['bewegung', 'kondition']);
  /** Knowledge types (D1) of a goal kind, from the zielart scheme; an old knowledge-type code stands for itself. */
  const wissensartenDerZielart = (code: string): string[] => {
    const w = values(scheme('zielart')).find((x) => x.id === code) as (VocabValue & { wissensart?: string[] }) | undefined;
    return w?.wissensart?.length ? w.wissensart : [code];
  };
  /**
   * Form of proof the check of the plan should yield (rule nachweis-passt-zum-ziel): stated in the request (field nachweis),
   * else carried by the goal kind (zielart.nachweis), stated or of the chosen chain.
   */
  function nachweisWunsch(a: MatchRequest, kette?: Funktionskette): NonNullable<MatchResult['nachweis']> | null {
    if (given(a.nachweis)) {
      const form = String(a.nachweis);
      return { formen: [form], quelle: 'anfrage', grund: `Nachweis „${label('nachweisform', form)}“ laut Anfrage.` };
    }
    // A graded test as the lesson is written; assumed, it only orders the checks.
    if (benoteterTestAlsStunde(a)) return { formen: ['schriftlich'], quelle: 'annahme', grund: NACHWEIS_ANNAHME };
    const zielarten = given(a.zielart) ? [normZielart(String(a.zielart))!] : kette?.zielart || [];
    for (const z of zielarten) {
      const w = values(scheme('zielart')).find((x) => x.id === z);
      if (w?.nachweis?.length) {
        return {
          formen: [...w.nachweis],
          quelle: 'zielart',
          grund: `Nachweis ${w.nachweis.map((f) => `„${label('nachweisform', f)}“`).join(' oder ')} aus der Zielart „${w.label}“.`
        };
      }
    }
    return null;
  }
  const ZAHLWORT: Record<string, number> = {
    zwei: 2, drei: 3, vier: 4, funf: 5, sechs: 6, sieben: 7, acht: 8, neun: 9, zehn: 10, elf: 11, zwolf: 12
  };
  const ZAHLWORT_RE = Object.keys(ZAHLWORT).join('|');
  const stageOfGrade = (n: number) => (n <= 4 ? 'primar' : n <= 10 ? 'sek1' : 'sek2');
  /**
   * Words of the Elementarbereich in folded text: Kita, Kindergarten, Krippe, Vorschule, children from one to five.
   * An age counts only for children: before „Kinder“, „Mädchen“, „Jungen“ or as a noun after a preposition at the end of
   * a phrase („mit Dreijährigen.“); „vierjährige Amtszeit“ or „einjährige Pflanzen“ do not count. „U3“ is left out:
   * folded, „Ü3“ reads the same.
   */
  const ALTER_KITA = String.raw`(?:(?<![\d.,])[1-5]\s*-?\s*(?:-|–|bis)\s*[2-6]|(?<![\d.,])[1-5]|\b(?:ein|zwei|drei|vier|funf))\s*-?\s*jahrig(?:e|en)`;
  const KITA = new RegExp(
    String.raw`\bkitas?\b|kindertages(?:statte|einrichtung|pflege)\w*|\bkindergarten\w*|kinderkrippe\w*|\bkrippen(?:kind|gruppe|alter)\w*|` +
      String.raw`\bvorschul\w*|elementarbereich\w*|elementarpadagog\w*|fruhpadagog\w*|\bfruhe\s+bildung\b|\bkindern?\s+unter\s+(?:drei|3)\b|` +
      String.raw`${ALTER_KITA}\s+(?:kinder|kindern|kind|madchen|jungen)\b|` +
      String.raw`\b(?:mit|fur|bei|von|zwischen)\s+(?:(?:den|die)\s+)?${ALTER_KITA}(?=\s*(?:[.,;:!?)\n]|$|und\b|oder\b|in\b|im\b|am\b))|` +
      String.raw`\balter\s+von\s+[1-5]\s*-?\s*(?:-|–|bis)\s*[2-6]\s+jahren\b`
  );
  /** „U3“ in the raw text (not „Ü3“, which folding would turn into the same). */
  const U3_ROH = /(?<![\wäöüß])u3\b/i;
  /** Children under three (folded text): Krippe, one- and two-year-olds; „U3“ is checked in the raw text (U3_ROH). */
  const UNTER_DREI = /kinderkrippe\w*|\bkrippen(?:kind|gruppe|alter)\w*|\bkindern?\s+unter\s+(?:drei|3)\b|\bunter\s*(?:drei|3)\s*-?\s*jahr\w*|(?<![\d.,])[12]\s*-?\s*jahrig(?:e|en)\b|\b(?:ein|zwei)jahrig(?:e|en)\b/;
  /** A written test after "Vorbereitung auf …", "Besprechung der …" and the like is none in this lesson (folded text). */
  const NICHT_NACH_VORBEREITUNG = String.raw`(?<!\b(?:vorbereitung|vorbereiten|nachbesprechung|besprechung|ruckgabe|berichtigung|korrektur|wiederholung|nach|vor)\s+(?:(?:auf|fur|der|des|die|den|das|dem|einer|eine|zur|zum)\s+){0,2})`;
  /** Nor is one that is to be prepared, discussed or practised ("Klausur vorbereiten"). */
  const NICHT_VOR_VORBEREITUNG = String.raw`(?!\s+(?:(?:vor|nach)bereit\w*|(?:nach)?besprechen|uben))`;
  /**
   * „niemand/keiner/keines der Kinder/kein Kind kann (schon) …“ (gefalteter Text): höchstens drei Wörter ohne Satzzeichen
   * zwischen dem Mengenwort und „kann“, damit „kein Problem, die Kinder können lesen“ nicht zählt.
   */
  const NIEMAND_KANN = String.raw`\b(?:niemand|kein(?:e[rsn]?)?)\b(?:\s+[\w-]+){0,3}?\s+(?:kann|konnen)\s+(?:(?:schon|bisher|richtig)\s+)?`;
  /** Lesen ist laut Text noch unsicher („nicht gut/sicher/flüssig lesen“): kein ohneSchrift, nur ein Hinweis. */
  const LESEN_UNSICHER =
    /\bleseanfanger\w*|\bnicht\s+(?:so\s+|sehr\s+|ganz\s+)?(?:gut|sicher|flussig|richtig)\s+lesen\b|\b(?:lesen|liest)\s+(?:noch\s+)?nicht\s+(?:so\s+|sehr\s+|ganz\s+)?(?:gut|sicher|flussig|richtig)\b/;
  const RULES: Array<[string, RegExp, (m: RegExpExecArray) => unknown]> = [
    // Eine Gesamtdauer („insgesamt 45 Minuten“, „Gesamtdauer 90 Minuten“, „zusammen 45 Minuten“) hat Vorrang vor
    // früheren Teilzeiten („nach 20 Minuten Wiederholung“, „Einstieg 10 Minuten“); „insgesamt“ vor „zusammen“.
    ['zeitMin', /\b(?:insgesamt|gesamt|gesamtdauer|gesamtzeit)\s*:?\s*(?:(?:ca\.?|etwa|rund)\s+)?(\d{1,3})\s*(?:min\b|minuten)/, (m) => Number(m[1])],
    ['zeitMin', /\bzusammen\s*:?\s*(?:(?:ca\.?|etwa|rund)\s+)?(\d{1,3})\s*(?:min\b|minuten)/, (m) => Number(m[1])],
    ['zeitMin', new RegExp(String.raw`\b(\d{1,2}|${ZAHLWORT_RE})\s+wochen\s*\(\s*je\s+(\d{1,2})\s*[x×]\s*(\d{2,3})\s*(?:min\b|minuten)`), (m) => (ZAHLWORT[m[1]] ?? Number(m[1])) * Number(m[2]) * Number(m[3])],
    // Multiplicative durations first (e.g. "2 x 45 Minuten", "3 × 45 min", "6 mal 90 Minuten"): the whole budget of the
    // unit; the number of sessions is read as termine.
    ['zeitMin', new RegExp(String.raw`(?<!\b(?:darin|davon|dabei|je|pro)\s)\b(\d{1,2}|${ZAHLWORT_RE})\s*(?:[x×]|\s+mal\s+)\s*([2-9]\d|\d{3})\s*(?:min\b|minuten)(?!\s*(?:wechsel|pause|puffer|abstand))`), (m) => (ZAHLWORT[m[1]] ?? Number(m[1])) * Number(m[2])],
    // "vier Tage je 4 Stunden", "3 Tage à 90 Minuten": days times the daily time.
    ['zeitMin', new RegExp(String.raw`\b(\d{1,2}|${ZAHLWORT_RE})\s+tagen?\s+(?:je|a|zu\s+je)\s+(\d{1,3})\s*(stunden|min\b|minuten)`), (m) => (ZAHLWORT[m[1]] ?? Number(m[1])) * Number(m[2]) * (m[3] === 'stunden' ? 60 : 1)],
    // A change-over or a break ("3 Minuten Wechsel") is no time budget.
    ['zeitMin', /(\d{1,3})\s*(?:min\b|minuten)(?!\s*(?:wechsel|pause|puffer|abstand))/, (m) => Number(m[1])],
    // Clock hours ("5 Zeitstunden") and English ("45 minutes") before school periods.
    ['zeitMin', /(\d{1,2})\s*(?:zeitstunden?|zeitstd\.?)(?=\W|$)/, (m) => Number(m[1]) * 60],
    ['zeitMin', /(\d{1,3})\s*minutes?\b/, (m) => Number(m[1])],
    // School periods are 45 minutes ("3 Unterrichtsstunden", "zwei Schulstunden"); plain hours are clock hours ("4 Stunden" in a workshop, an
    // excursion or a project day; Lesetest 2026-12-04).
    ['zeitMin', new RegExp(String.raw`\b(\d{1,2}|${ZAHLWORT_RE})\s*(?:unterrichts|schul)stunden\b`), (m) => (ZAHLWORT[m[1]] ?? Number(m[1])) * 45],
    ['zeitMin', /doppelstunde/, () => 90],
    ['zeitMin', /(\d{1,2})[.,]5\s*stunden\b/, (m) => Math.round((Number(m[1]) + 0.5) * 60)],
    ['zeitMin', /(\d{1,2})\s*stunden\b/, (m) => Number(m[1]) * 60],
    ['zeitMin', /\b(?:eine|einer|einzel|unterrichts|schul)\s?stunde\b/, () => 45],
    // „Klasse ab 9“ (reale WLO-Pläne, 2026-12-11) wie „Klasse 9“.
    ['bildungsstufe', /(?:klasse|klassenstufe|jahrgang|jahrgangsstufe|jg\.?|\bkl\.?|\bklase)\s*(?:ab\s+)?(\d{1,2})\b(?!\.?\s*(?:ausbildungs|lehr)jahr)/, (m) => stageOfGrade(Number(m[1]))],
    ['bildungsstufe', /\b(\d{1,2})\.\s*(?:klasse|jahrgang)/, (m) => stageOfGrade(Number(m[1]))],
    ['bildungsstufe', /grundschul|primarstufe/, () => 'primar'],
    ['bildungsstufe', /sekundarstufe\s*(?:i|1)\b|sek\.?\s*(?:i|1)\b|mittelstufe|realschule|gesamtschule|hauptschule/, () => 'sek1'],
    [
      'bildungsstufe',
      /oberstufe|sekundarstufe\s*(?:ii|2)\b|sek\.?\s*(?:ii|2)\b|gymnasiale\s+oberstufe|\bq[12]\b|\be-?phase\b|einfuhrungsphase|qualifikationsphase|leistungskurs|grundkurs|\b(?:lk|gk)\b|\babitur\w*/,
      () => 'sek2'
    ],
    // Feuerwehr, Elternabend, Familienbildung, Coaching im Betrieb, Erste-Hilfe-Kurs für Erwachsene (Test 300): Erwachsene,
    // auch wenn ein Wort wie „Grundausbildung“ nach Berufsbildung klingt.
    [
      'bildungsstufe',
      /\bfreiwillige\w*\s+feuerwehr\b|\belternabend\w*|\bfamilienbildung\b|\b(?:agile\w*-?|betriebliche\w*\s+)coaching\b|\bteammitglieder\b|[(/]\s*erwachsene\b|\berste-?hilfe-?kurs\w*(?=.*erwachsen)/,
      () => 'erwachsenenbildung'
    ],
    [
      'bildungsstufe',
      /\bberufsvorbereitungsjahr\b|\bbvj\b|\bausbildungsvorbereitung\b|\bmeisterschule\b|\bausbildereignung\b|\bada-schein\b|berufsschul|\bberufskolleg\w*|\bfachschule\b|berufsfachschul\w*|handelsschul\w*|\bpflegeschule\w*|berufsbildung|auszubildende|azubi|\blehrjahr\b|\bausbildungsjahr\w*|\w+ausbildung\b|\bausbildung\b|\blernfeld\b|fachinformatiker|kaufleute|kaufmann|kauffrau|mechatroniker|elektroniker|\w+fachleute\b|uberbetrieblich\w*/,
      () => 'berufsbildung'
    ],
    ['bildungsstufe', /\w*studium\b|\buni\b|\btutorium\b|studiengang|\bsemester\b/, () => 'hochschule'],
    // "Deutsch 6", "Sport 7:", "Year 8": a subject or "year" followed by a grade.
    [
      'bildungsstufe',
      /\b(?:mathe|mathematik|deutsch|englisch|franzosisch|spanisch|latein|bio|biologie|chemie|physik|geschichte|erdkunde|geografie|geographie|politik|sozialkunde|ethik|religion|informatik|wirtschaft|sport|kunst|musik|technik)\s+(\d{1,2})\b(?!\s*(?:[.,]\d|min\b|minute|stunde|std\b|schuler|kinder|lernende|sus\b|personen|teilnehm|studierende|azubi|auszubildende|students|pupils|aufgabe|monat|woche|tag|jahr|seite|punkt|euro|x\b|%))/,
      (m) => stageOfGrade(Number(m[1]))
    ],
    ['bildungsstufe', /\byear\s+(\d{1,2})\b(?!\s*(?:min|minute|stunde|students|pupils))/, (m) => stageOfGrade(Math.max(1, Number(m[1]) - 1))],
    ['bildungsstufe', /\bgrade\s+(\d{1,2})\b(?!\s*(?:min|minute|stunde|students|pupils))/, (m) => stageOfGrade(Number(m[1]))],
    // A class name with its letter ("Vertretung 3b", "in der 7c").
    ['bildungsstufe', /(?:^|\bvertretung\w*\s+(?:in\s+(?:der\s+)?)?|\b(?:in|fur|mit)\s+der\s+)([1-9]|1[0-3])[a-f]\b(?![-.])/, (m) => stageOfGrade(Number(m[1]))],
    [
      'bildungsstufe',
      /erwachsenenbildung|volkshochschul|\bvhs\b|weiterbildung|firmenschulung\w*|betriebliche\w*\s+schulung\w*|\b\d{1,3}\s+erwachsene\b|alphabetisierungskurs\w*|fortbildung|integrationskurs|\bsenior\w*|\b(?:fur|mit)\s+erwachsenen?\b|\berwachsene\s+(?:lernende|teilnehm\w*)|berufstatig\w*|mitarbeitend\w*|\blehrkrafte\b/,
      () => 'erwachsenenbildung'
    ],
    // A "Seminarraum" is a room of any school, not a sign of university.
    ['bildungsstufe', /hochschul|studierende|universitat|vorlesung|seminar(?!raum)/, () => 'hochschule'],
    // Elementarbereich last: a text that names a school, a course or an apprenticeship keeps that level ("Elternabend in
    // der Kita", "Praktikum in der Kita" in the training of educators). No bare "Krippe" (nativity scene) and no ages with
    // a noun after them ("5-jährige Ausbildung").
    ['bildungsstufe', KITA, () => 'elementar'],
    // "3 Schüler mit Förderbedarf" or "davon 4 mit DaZ" names a subgroup, not the size of the group.
    [
      'gruppe',
      /(?<![\d])(?<!\b(?:davon|darunter)\s)(?!2\s*lehrkrafte)(\d{1,4})\s*(?:schuler(?:innen|in|n)?\b|lernende\w*|personen|teilnehme\w*|studierende\w*|studenten|studentinnen|erstsemester\w*|zuhorende\w*|zuhorer(?:innen)?|jugendliche\w*|kindern?|sus|azubis?|erwachsene\w*|leute|auszubildende\w*|lehrkrafte|mitarbeitende\w*|beschaftigte\w*|students|pupils)\b(?!\s+(?:mit|haben|brauchen|benotigen|sind)\s+(?:\w+\s+)?(?:forder\w*|sonderpad\w*|daz|lrs|adhs|ads|autis\w*|asthma|behinder\w*|beeintracht\w*|einschrank\w*|lernschwier\w*|sprachforder\w*|migrations\w*|fluchterfahrung|inklusion\w*|forderschwerpunkt\w*|unterstutzung|hilfe\w*|forderung))(?!\s+(?:hochbegabt|leistungsstark|leistungsschwach|langsam|schnell)\w*)/,
      (m) => Number(m[1])
    ],
    // "in der Gruppe von 20", "eine Gruppe aus 12".
    ['gruppe', /\bgruppe\s+(?:von|aus|mit)\s+(\d{1,4})\b/, (m) => Number(m[1])],
    // A course with its size ("Vorlesung 120", "Hörsaal 250", "Hochschule 40").
    ['gruppe', /\b(?:vorlesung|horsaal|hochschule|seminar)\s+(\d{2,3})\b(?!\s*(?:min\b|minute|stunde|std\b|uhr|%|[.,]\d)|\.)/, (m) => Number(m[1])],
    // A number word with learners as a phrase of its own ("ein Azubi, …", "drei Azubis", "Einzelcoaching, eine Person").
    [
      'gruppe',
      new RegExp(String.raw`(?:^|[,;:]\s*)(ein|eine|einer|${ZAHLWORT_RE})\s+(?:azubis?|auszubildende\w*|person(?:en)?|schuler(?:in|innen)?|lernende\w*|teilnehme\w*|kinder|jugendliche)\s*(?=[,;.]|$)`),
      (m) => ZAHLWORT[m[1]] ?? 1
    ],
    // A bare number as the last item of a list ("…, 45 min, 28"): the group size, as teachers jot it down.
    // Not in a list of numbers ("Kapitel 1, 2, 3", "Nr. 3, 4") and not below five.
    ['gruppe', /(?<![\d.]),\s*([5-9]|[1-9]\d{1,2})\s*(?=,|\.?\s*$)/, (m) => Number(m[1])],
    // Complexity of the content; "kein komplexer Inhalt" or "nicht anspruchsvoll" says the opposite.
    [
      'komplexitaet',
      /(?<!\b(?:kein|keine|keinen|nicht|wenig|nie|nicht\s+so)\s)(?<!\bohne\s)\b(?:komplex\w*|anspruchsvoll\w*)\s+(?:inhalt\w*|thema|themen|stoff\w*|sachverhalt\w*|materie|gegenstand\w*|unterrichtsgegenstand\w*)\b|\b(?:viele[nr]?|komplexe[nr]?)\s+zusammenhang(?:e|en)?\b/,
      () => 'hoch'
    ],
    // Language level of the whole group. A level stated after a subgroup ("davon 3 DaZ", "4 Lernende DaZ", "Teilgruppe") or for
    // a number of learners ("… für 4 Lernende") says nothing about the group; a comma ends the subgroup.
    [
      'sprachniveau',
      new RegExp(
        String.raw`(?<!(?:\bdavon\b|\bdarunter\b|\bteilgruppe\w*|\b(?:\d+|ein|eine|einer|zwei|drei|vier|funf|sechs|sieben|acht|neun|zehn|einige|manche|mehrere|einzelne|wenige)\s+(?:[\w-]+\s+){0,2}?(?:schuler\w*|lernende\w*|kinder|sus|personen|teilnehme\w*|studierende\w*|azubis?|auszubildende\w*|jugendliche\w*))[^.;!?,]*)` +
        String.raw`(?:\b(?:niveau|sprachniveau|sprachstand|daz|deutsch)\s+(?:auf\s+)?(?:niveau\s+)?(?:von\s+)?(a1|a2|b1|b2|c1|c2)\b|\b(a1|a2|b1|b2|c1|c2)(?:-|\s)?niveau\b)` +
        String.raw`(?!\s*(?:fur|bei)\s+(?:\w+\s+)?(?:\d+|ein|einige|manche|zwei|drei|vier)\s+(?:\w+\s+)?(?:schuler|lernende|kinder|sus|personen|teilnehme|studierende|jugendliche))`
      ),
      (m) => m[1] || m[2]
    ],
    // A second adult in the room: two teachers, team teaching, an accompanying person ("ohne Begleitperson" is none).
    [
      'lehrende',
      /(?<!\d)\b(zwei|drei|vier|2|3|4)\s+(?:lehrkrafte|lehrer\w*|lehrpersonen|lehrende\w*)\b(?!\s+(?:nehmen|besuchen|lernen))|(?<!\b(?:ohne|kein|keine|keinen|nicht)\s)\b(?:team-?teaching|co-?teaching|doppelbesetzung|(?:mit|durch)\s+(?:einer\s+|einem\s+)?(?:begleitperson|zweitkraft|zweiten?\s+lehrkraft|schulbegleit\w*|integrationshilfe|assistenzkraft))\b/,
      (m) => (m[1] ? (ZAHLWORT[m[1]] ?? Number(m[1])) : 2)
    ],
    // Unit the lesson belongs to; the value is the phrase as written ("Lernfeld 3", "Unterrichtsreihe zu Ökologie", "Modul Datenanalyse").
    [
      'einheit',
      /\blernfeld\s+\d{1,2}[a-z]?\b|\bunterrichtsreihe\s+(?:zu|zum|zur)\s+(?!\d)[^,.;:()]+?(?=\s*(?:[,.;:()]|$)|\s+(?:mit|ohne|fur|bei|in|im|am|an|\d+\s*(?:min|stunde|woche|termin|doppelstunde|schuler|lernende|studierende))\b)|\b(?:im|in\s+dem|in\s+der)\s+modul\s+(?!\d)[^,.;:()]+?(?=\s*(?:[,.;:()]|$)|\s+(?:mit|ohne|fur|bei|in|im|am|an|\d+\s*(?:min|stunde|woche|termin|doppelstunde|schuler|lernende|studierende))\b)/,
      (m) => m[0].replace(/^(?:im|in\s+dem|in\s+der)\s+/, '')
    ],
    // Graded: "benotet", "bewertet"; "nicht benotet", "unbenotet" or "ohne Note" say the opposite.
    ['bewertet', /\bunbenotet\w*|\bunbewertet\w*|\b(?:nicht|kein\w*)\s+(?:benotet|bewertet)\w*|\bohne\s+note\b/, () => false],
    // "Die Gruppe bewertet die Quelle" is what learners do, no grade.
    ['bewertet', /\bbenotet\w*|\bbewertete[mnrs]?\b|\b(?:wird|werden|wurde)\b[^.;]*?\bbewertet\b|\bbewertet(?=\s*(?:[.,;)]|$|nach\b|mit\b))|\bmit\s+note\b/, () => true],
    ['vorwissen', /(?:kein|keine|wenig|kaum|gering\w*)\s+(?:vorwissen|vorkenntnis\w*)|ohne\s+(?:vorwissen|vorkenntnis\w*)|(?<!lese)anfanger/, () => 'gering'],
    ['vorwissen', /(?:viel|gut\w*|hoh\w*|solide\w*)\s+(?:vorwissen|vorkenntnis\w*)|fortgeschritten/, () => 'hoch'],
    ['vorwissen', /(?:etwas|mittler\w*)\s+(?:vorwissen|vorkenntnis\w*)|grundkenntnis/, () => 'mittel'],
    [
      'maxTechnik',
      /(?:ohne|keine?)\s+(?:digitale\s+)?(?:gerate|endgerate|technik|tablets?|ipads?|laptops?|computer|medien)\b|ohne\s+digitale\s+\w+|nur\s+(?:tafel|papier)|\banalog\b/,
      () => 't-keine'
    ],
    // The phone as equipment ("mit dem Smartphone messen", "ein Smartphone je Gruppe"), not as the topic ("Umgang mit dem Handy").
    ['maxTechnik', /\b(?:smartphones?|handys?|tablets?|gerate?|laptops?)\s+(?:je|pro)\s+(?:gruppe|team|paar|zweierteam|kleingruppe|tandem)\b/, () => 't-geteilt'],
    [
      'maxTechnik',
      /(?<!\b(?:umgang|umgehen|erfahrung\w*|leben)\s+)\b(?:mit|per|am)\s+(?:de[mnr]\s+|ihre[mnr]?\s+|eine[mnr]?\s+)?(?:eigenen\s+)?(?:smartphones?|handys?)\b(?=(?:\s+[\w-]+){0,4}?\s+(?:messen|aufnehmen|filmen|fotografier\w*|scannen|recherchier\w*|suchen|erfassen|auswerten|bestimmen|dokumentier\w*|abstimmen))/,
      () => 't-einzeln'
    ],
    ['maxTechnik', GERAET_GETEILT, () => 't-geteilt'],
    ['maxTechnik', /tablets?\b|laptops?\b|ipads?\b|computerraum|endgerat|eigene\w*\s+gerate\b|\balle\s+haben\s+(?:\w+\s+){0,3}?gerate\b|\b(?:am|an)\s+(?:eigenen\s+|einem\s+)?(?:rechner|computer|pc)\b/, () => 't-einzeln'],
    // "kein Beamer", "ohne Beamer und Smartboard" name no projection (FMT 4.1).
    ['maxTechnik', /(?<!\b(?:ohne|kein\w*)\s+(?:[\w-]+\s+){0,3})(?:beamer|projektor|smartboard|digitale\s+tafel)/, () => 't-projektion'],
    // Missing internet at home for some is no lesson without internet ("kein Internet zu Hause bei einigen").
    ['ohneInternet', /(?<!\bzu\s+hause\s+)(?:ohne\s+(?:internet|wlan|netz)|kein\s+(?:internet|wlan|netz)|offline)(?!\s+zu\s+hause)/, () => true],
    ['ohneKI', /ohne\s+ki\b|keine\s+ki\b|\bki\s+(?:ist\s+)?(?:nicht\s+(?:erlaubt|zulassig|gestattet)|verboten|untersagt)\b|\bki-?(?:nutzung|einsatz)\s+(?:ist\s+)?(?:nicht\s+(?:erlaubt|zulassig)|verboten)\b/, () => true],
    // A check in this lesson; preparing for a test later ("Klassenarbeit vorbereiten") is none.
    ['liefert', LEISTUNGSKONTROLLE, () => ['lernstand-diagnostiziert']],
    // Subject area from the subject named in the text. Order matters: the first rule that matches wins.
    // Subject nouns only: adjectives ("französische Revolution") and everyday words ("Pflege von …") are no subject.
    ['fachbereich', /\bberufsschul\w*|\b(?:lehr|schul)kuche\b|\bberufskolleg\b|\bausbildung\b|\bauszubildende\w*|\bazubis?\b|\blernfeld\w*|\bpflege(?:schule|ausbildung|fachkr\w*|kurs)\b|\bpraxisanleit\w*|\bunterweisung\b|\blehrjahr\b|\w+ausbildung\b|kaufleute|kaufmann|kauffrau|restaurantfach\w*|fachinformatiker|mechatroniker|elektroniker|friseur\w*|\berste[-\s]hilfe\w*|\bmedizin(?!ethik)\w*|\bfeuerwehr\w*|\bnotfallsanitater\w*|\bskills?\s*lab\b|uberbetrieblich\w*/, () => 'beruf-praxis'],
    ['fachbereich', /\bsport(?:unterricht|stunde|verein)?\b|\bschwimmunterricht\b|\byoga\b|\bpilates\b|\bfitnesskurs\b|\bruckenfit\w*|\bruckenschule\w*|\bfunktionsgymnastik\w*/, () => 'sport'],
    ['fachbereich', /\bkunst(?:unterricht)?\b|\bmusik(?:unterricht)?\b|\bdarstellendes\s+spiel\b|\btheater(?:unterricht|-ag)\b|\bwerkunterricht\b|\btextiles\s+gestalten\b|\bwerken\b|\bfotografie\b|\barchitektur\b|\bentwurfsstudio\b/, () => 'aesthetik'],
    ['fachbereich', /(?<!\b(?:wenig|kaum|kein|keine|geringe[mn]?|sprechen|spricht|ohne|auf)\s)\b(?:deutsch|englisch|franzosisch|spanisch|latein|italienisch|russisch)(?:unterricht|stunde)?\b(?!-)(?!kenntnis)|(?<!\b(?:mit|haben|hat|und|oder|viele|einige|mehrere|wenige|\d+)\s)(?<!,\s)\bda[zf]\b(?!-?\s?(?:kind|schuler|lernend|sus\b|anteil|hintergrund))(?!\s+(?:und|oder)\s)|\bfremdsprach\w*|\blinguisti\w*|\bsprachwissenschaft\w*|\bgermanistik\b|\banglistik\b|\bromanistik\b/, () => 'sprachen'],
    ['fachbereich', /\bmathe(?:matik)?(?:unterricht|stunde)?\b|\b\w*informatik(?:unterricht)?\b|\bdata\s+science\b|\bcomputer\s+science\b|\bmachine\s+learning\b|\bsoftware\s+engineering\b|\bsmartphone-?grundlagen\b|\bki-tools?\b|\bgeometrie\b|\balgebra\b|\beinmaleins\b|\banalysis\b|\blineare\s+algebra\b|\bstatistik\b|\bmaths?\b|\bexcel\b|\btabellenkalkulation\w*/, () => 'mathe-informatik'],
    ['fachbereich', /\b(?:physik|chemie|biologie|bio)(?:unterricht|stunde)?\b|\bnaturwissenschaft\w*|\bnawi\b|\bsachunterricht\b|\bastronomie\b|\btechnik\s+(?:klasse|kl\.?\s*\d|\d{1,2}\.\s*klasse)|\btechnikunterricht\b|\bnwt\b|\boszilloskop\w*|\belektrotechnik\w*|\bmetalltechnik\b|\btechnische\s+mechanik\b|\bingenieur\w*|\b(?:biology|chemistry|physics)\b|(?<!\b(?:data|computer)\s)\bscience\b/, () => 'nawi-technik'],
    ['fachbereich', /\bgeschichte\b(?!\s+(?:schreiben|erzahlen|lesen|vom|von|uber|zu[mr]?)\b)|\bgeschichtsunterricht\b|\bpolitik(?:unterricht)?\b|\bsozialkunde\b|\bgemeinschaftskunde\b|\bgesellschaftslehre\b|\berdkunde\b|\bgeogra(?:f|ph)ie\b|\bwirtschaft(?:slehre|skunde)?\b|\bethik(?:unterricht)?\b|\breligion(?:sunterricht|slehre)?\b|\bphilosophie(?:unterricht)?\b|\bsowi\b|\bjura\b|\brechtswissenschaft\w*|\bbwl\b|\bvwl\b|\bhistory\b|\bsoziologie\b|\bpsychologie\b|\b\w*padagogik\b|\berziehungswissenschaft\w*|\bbuchfuhrung\b|\brechnungswesen\b|\bbuchhaltung\b|\bsoziale\s+arbeit\b|\bsozialforschung\b|\btheologie\b|\bexegese\b|\bbioethik\b|\bdatenschutz\b|\bdsgvo\b|\bstammtischparole\w*/, () => 'gesellschaft'],
    ['maxVorbereitung', /ohne\s+vorbereitung|sofort\s+einsetzbar|spontan/, () => 5],
    ['maxVorbereitung', /wenig\s+vorbereitung|kurz\w*\s+vorbereitung/, () => 15],
    ['raumzeit', /asynchron|selbstlernphase/, () => ['asynchron']],
    ['raumzeit', ONLINE_TERMIN, () => ['distanz']],
    // Number of sessions of a unit ("über 4 Termine", "6 Sitzungen", "3 Doppelstunden").
    [
      'termine',
      new RegExp(`\\b(?:uber\\s+)?(\\d{1,2}|${ZAHLWORT_RE})\\s+(?:termine|sitzungen|doppelstunden)\\b`),
      (m) => ZAHLWORT[m[1]] ?? Number(m[1])
    ],
    // "4 mal 45 Minuten", "3 x 90 min": as many sessions.
    ['termine', new RegExp(String.raw`(?<!\b(?:darin|davon|dabei|je|pro)\s)\b(\d{1,2}|${ZAHLWORT_RE})\s*(?:[x×]|\s+mal\s+)\s*(?:[2-9]\d|\d{3})\s*(?:min\b|minuten)(?!\s*(?:wechsel|pause|puffer|abstand))`), (m) => ZAHLWORT[m[1]] ?? Number(m[1])],
    // Days of a project or a spaced practice ("an drei Tagen", "über vier Tage", "Projektwoche: vier Tage", "zwei Tage je
    // 3 Stunden"), not a gap or a past span ("2 Tage nach der Klassenarbeit", "3 Tage krank", "die letzten 3 Tage").
    [
      'termine',
      new RegExp(
        String.raw`(?:\b(?:an|uber|auf)\s+|\bprojekt\w*\W+(?:\w+\W+){0,3}?)(\d{1,2}|${ZAHLWORT_RE})\s+tagen?\b(?!\s+(?:dazwischen|abstand|pause|spater|vorher|vorlauf|nach|krank|her|zuvor|frei|lang|waren|war)\b)|\b(\d{1,2}|${ZAHLWORT_RE})\s+tagen?\s+(?:je|a|zu\s+je)\s+\d`
      ),
      (m) => ZAHLWORT[m[1] ?? m[2]] ?? Number(m[1] ?? m[2])
    ],
    // Room words (raumwoerter.ts, shared with the topic).
    ...RAUM_REGELN.map(([code, re]): [string, RegExp, () => unknown] => ['raum', re, () => code]),
    // Form of proof: "Prüfungsform Klausur", "mündliche Prüfung", "praktische Prüfung", "Produkt abgeben".
    // Preparing for a Klausur ("Klausurvorbereitung", "Wiederholung vor der Klausur") is no proof in this lesson.
    [
      'nachweis',
      new RegExp(
        `${NICHT_NACH_VORBEREITUNG}\\bklausur(?!vorbereit|nachbesprech|besprech|ruckgabe|berichtigung|korrektur|training|tipps|angst)\\w*${NICHT_VOR_VORBEREITUNG}` +
        `|${NICHT_NACH_VORBEREITUNG}(?:\\bschriftlich\\w*\\s+(?:prufung|abfrage|lernkontrolle|leistungskontrolle|uberprufung|test|arbeit)\\w*|\\bklassenarbeit\\s+schreiben\\b)${NICHT_VOR_VORBEREITUNG}`
      ),
      () => 'schriftlich'
    ],
    ['nachweis', /\bmundlich\w*\s+(?:prufung|abfrage|lernkontrolle|leistungskontrolle|uberprufung)/, () => 'muendlich'],
    ['nachweis', /\bpraktisch\w*\s+(?:prufung|abfrage|lernkontrolle|leistungskontrolle|uberprufung)/, () => 'praktisch'],
    ['nachweis', /\b(?:produkt|werkstuck|portfolio)\w*\s+(?:\w+\s+)?abgeben\b|\babgabe\s+(?:eines|des|der)\s+(?:produkt|werkstuck|portfolio)\w*/, () => 'produkt'],
    // Learners who cannot read yet cannot write either; "kann nicht schreiben" alone keeps reading.
    // Auch „niemand/keiner/kein Kind kann lesen“ und ein Alphabetisierungskurs; „kann keine Noten lesen“ nicht.
    [
      'ohneSchrift',
      new RegExp(
        String.raw`(?:konnen|kann)\s+(?:noch\s+)?(?:gar\s+)?nicht\s+lesen|${NIEMAND_KANN}lesen\b|\bnichtleser\w*|\bnicht\s+alphabetisiert\b|(?<!\b(?:\d{1,3}|zwei|drei|vier|funf|sechs|einige|wenige)\s+(?:noch\s+)?)\bkaum\s+alphabetisiert\b|\balphabetisierung\w*|\bvor\s+dem\s+schriftspracherwerb\b|\banalphabet\w*`
      ),
      () => ['lesen', 'schreiben']
    ],
    // "ohne Lesen und Schreiben", "die Kinder lesen und schreiben noch nicht": the whole group (a number or "einige"
    // before the learners names a subgroup and is not read here).
    [
      'ohneSchrift',
      /\bohne\s+lesen\s+und\s+schreiben\b|(?:^|[,.;:]\s*)(?:die\s+|alle\s+)?(?:kinder|lernenden|schuler\w*|teilnehmenden)\s+lesen\s+und\s+schreiben\s+(?:noch\s+)?nicht\b/,
      () => ['lesen', 'schreiben']
    ],
    // „kaum Lesekompetenz“, „kein Lesen voraussetzen“ (Test 300, Fälle 39 und 286): nur das Lesen fällt weg.
    ['ohneSchrift', /\bkaum\s+lese(?:kompetenz|fahigkeit)\w*|\b(?:kein|ohne)\s+lesen\s+voraussetz\w*/, () => ['lesen']],
    // „kein Schreiben“, „rein mündlich“ (Test 300, Fall 5): nur das Schreiben fällt weg.
    ['ohneSchrift', /\bkein(?:e|en)?\s+schreiben\b|\brein\s+mundlich\w*/, () => ['schreiben']],
    [
      'ohneSchrift',
      new RegExp(
        String.raw`(?:konnen|kann)\s+(?:noch\s+)?nicht\s+schreiben|${NIEMAND_KANN}(?:(?:flussig|sicher|richtig)\s+)?schreiben\b|\bohne\s+schreiben\b|(?:^|[,.;:]\s*)(?:die\s+|alle\s+)?(?:kinder|lernenden|schuler\w*|teilnehmenden)\s+(?:lesen\s+\w+,?\s+)?(?:\w+\s+)?schreiben\s+(?:aber\s+)?noch\s+nicht\b`
      ),
      () => ['schreiben']
    ],
    ['anleitung', /\b(?:offen-?entdeckend\w*|offen\w*\s+entdeck\w*|frei\s+erkund\w*|ohne\s+vorgaben)\b/, () => ['offen']],
    ['anleitung', /\b(?:explizit\w*|kleinschrittig\w*|stark\s+gefuhrt\w*|direkt\s+angeleitet\w*)\b/, () => ['explizit']],
    ['anleitung', /\b(?:geleitet\w*|mit\s+hilfekarten|scaffolding|mit\s+leitfragen)\b/, () => ['geleitet']],
    ['interaktion', /\b(?:einzelarbeit|stillarbeit|allein\w*\s+arbeiten)\b/, () => ['einzel']],
    ['interaktion', /\b(?:partnerarbeit|zu\s+zweit|tandem|paarweise)\b/, () => ['partner']],
    ['interaktion', /\b(?:kleingruppe\w*|gruppenarbeit|teamarbeit|tischgruppe\w*)\b/, () => ['kleingruppe-kooperativ']],
    ['interaktion', /\b(?:plenum|unterrichtsgesprach|ganze\s+klasse)\b/, () => ['plenum-lehrergeleitet']],
    // Learners who talk with each other ("sich gegenseitig erklären", "einander beschreiben", "mit vielen Partnern im
    // Wechsel", "dem Sitznachbarn erklären") build knowledge together: ICAP interactive (Lesetest 2026-12-04, Austausch).
    [
      'engagement',
      /\b(?:interaktiv\w*|miteinander\s+(?:diskutier|besprech|sprech|klar)\w*|gegenseitig\w*\s+(?:\w+\s+){0,3}?(?:erklar|ruckmeld|feedback|uberarbeit|beschreib|befrag|abfrag|korrigier)\w*|(?:sich|ihnen)\s+(?:\w+\s+){0,3}?gegenseitig\b|\beinander\s+(?:\w+\s+)?(?:erklar|beschreib|befrag|abfrag|vorstell|zuhor)\w*|\b(?:erklar|beschreib|befrag|frag|helf|unterstutz)\w*\s+(?:sich\s+)?einander\b|im\s+wechsel\s+mit\b|mit\s+(?:vielen|wechselnden|einem|einer)\s+(?:partner\w*|zweiten\s+person)|sitznachbar\w*|expertengruppe\w*|gruppenpuzzle|peer[-\s]?instruction|peer[-\s]?feedback)\b/,
      () => ['interaktiv']
    ],
    ['engagement', /\b(?:konstruktiv\w*|selbst\s+erstell\w*|eigen\w*\s+produkt)\b/, () => ['konstruktiv']],
    ['reichweite', /\b(?:warm-?up|kurzer?\s+einstieg|kurze\s+aktivierung|blitzlicht|5-?10\s*min)\b/, () => ['r1']],
    ['reichweite', /\b(?:ganzer?\s+kurs|halbjahr|schuljahr|lehrgang)\b/, () => ['r4']],
    ['zieltyp', /\bpbl\b|siebensprung|problemorientiert\w*\s+lernen|problembasiert\w*\s+lernen/, () => 'pbl-siebensprung'],
    ['zieltyp', /projektbasiert\w*|projektlernen|projektarbeit|handlungsorientiert\w*\s+projekt/, () => 'projektlernen'],
    ['zieltyp', /direkte?\s+instruktion|explicit\s+teaching|rosenshine/, () => 'direkte-instruktion'],
    ['zieltyp', /kooperatives?\s+lernen\s+(?:reihe|einheit|stunde|doppelstunde|ablauf)/, () => 'kooperatives-lernen'],
    // Goal kinds named in the text (FMT 2.0); they come before the knowledge-type words below and win over them.
    ['zielart', /problemlos|probleme?\s+losen|offene\s+aufgabe|transferaufgabe/, () => 'problemloesen'],
    ['zieltyp', /\b5\s?e\b|forschend/, () => 'fuenf-e'],
    // Test 300 (2026-12-05): an experiment or speaking practice named as the task picks its own chain. A thought
    // experiment and a lecture with demonstrations are no experiment of the learners.
    [
      'zieltyp',
      /(?<!gedanken|-)\bexperiment(?!alvorlesung|ell\s+herleit)\w*|\bexperimentell\s+herleit\w*|\bexperimentier\w*|\b(?:schuler|modell|zufalls)versuch\w*|\bversuche?\s+(?:\w+\s+)?(?:durchfuhr|aufbau|plan)\w*|\b(?:spannung|stromstarke|temperatur|dichte|ph-?wert|konzentration)\w*\s+(?:\w+\s+){0,3}(?:messen|bestimmen)\b|\b(?:aufbauen|bauen)\s+und\s+(?:\w+\s+)?messen\b|\btitration\w*|\b(?:temperatur|ph|druck|licht|konzentration|substrat)abhangigkeit\w*|\bals\s+indikator\b|\bmessreihe\w*|\bstromkreis\w*\s+(?:\w+\s+){0,2}bau(?:en|t)\b|\bstofftrenn\w*(?:\s+\S+){0,8}?\s+durchfuhr\w*/,
      () => 'experiment'
    ],
    // Entwurf 2026-12-12 (Recherche R5): task-based language learning only where the text names it. A foreign language
    // lesson with an authentic task is handled with the speaking occasions below.
    ['zieltyp', /\baufgabenbasiert\w*\s+(?:\w+\s+)?(?:sprach|fremdsprach|englisch|franzosisch|spanisch)\w*|\btask[-\s]?based\b|\btblt\b/, () => 'aufgabenbasiert'],
    // Entwurf 2026-12-12 (Recherche R5/R6): work with a historical or political source (Pandel, Wineburg). A source of
    // information, light or energy is no such source.
    [
      'zieltyp',
      /\bquellen(?:arbeit|interpretation|analyse|vergleich|auswertung)\w*|\b(?:historisch|schriftlich|zeitgenossisch|archiv)\w*\s+(?:\w+\s+)?quelle\w*|\b(?:bild|text|primar|sach|ton)quelle\w*|(?<!-)\bquellen?\s+(?:\w+\s+){0,3}?(?:analysier|interpretier|auswert|erschl|untersuch|vergleich|deut|herausarbeit)\w*|\bkarikatur\w*\s*(?:analys|interpret|deut)\w*/,
      () => 'quellenarbeit'
    ],
    [
      'zieltyp',
      /\b(?:anamnese|beratungs|verkaufs|reklamations|mitarbeiter|entwicklungs|konflikt|kunden|eltern|bewerbungs|vorstellungs|telefon)gesprach\w*|\b\w*gesprach\w*\s+(?:\w+\s+){0,3}(?:fuhren|uben|durchspielen|simulieren)\b|\bgesprachsfuhrung\b|\bdialog\w*\s+(?:\w+\s+){0,4}(?:uben|fuhren|spielen)\b|\bsprechen\s+(?:uben|trainieren)\b|\bfokus\s+auf\s+(?:dem\s+)?sprechen\b|\bsprechubung\w*|\bsprechfertigkeit\w*|\bconversation\b|\bsmall\s*talk\b|\bsich\s+(?:selbst\s+|gegenseitig\s+)?vorstellen\b(?!,?\s+(?:wie|was|wo|warum|dass|ob)\b)|\bbestellen\s+(?:und\s+(?:\w+\s+)?)?(?:bezahlen|zahlen)\b|\bim\s+(?:cafe|restaurant)\s+bestellen\b|\bwegbeschreibung\w*|\bmundlich\w*\s+\w*prufung\w*(?:\s+\S+){0,5}?\s+simulier\w*|\w*beratung\w*(?:\s+\S+){0,7}?\s+durchspiel\w*|\bargumentationstraining\w*/,
      () => 'sprechen'
    ],
    ['zielart', /\bfaktenwissen\b/, () => 'fakten'],
    // Schrittpassung (2026-12-12, Entwurf): goal kinds without a chain so far (WLO-Realtest: 31 of 470 plans). A planning
    // game or simulation game, reading or viewing a work, and reflecting one's own experience.
    [
      'zielart',
      /\bplanspiel\w*|\bsimulationsspiel\w*|\b(?:unternehmens|wirtschafts|konferenz|verhandlungs)spiel\w*|\bmodel\s+united\s+nations\b|\b(?:parlaments|gerichts)simulation\w*|\b(?:angeleitet\w*\s+)?rollenspiel\w*\s+zu[mr]\s/,
      () => 'simulation'
    ],
    [
      'zielart',
      /\b(?:werk|bild|kunst)betrachtung\w*|\brezeption\w*|\b(?:jugend)?lekture\b|\bjugendroman\w*|\bkapitel\s+\d+\s+lesen\b|\bliterarisch\w*\s+lernen\b|\b(?:kunstwerk|gemalde|gedicht|roman|kurzgeschichte|marchen|jugendbuch|ganzschrift|lektu?re|musikstuck|hoerspiel|horspiel)\w*\s+(?:\w+\s+){0,3}?(?:erschl|rezipier|betracht|anhor|deut|interpretier|lesen\b)\w*/,
      () => 'rezeption'
    ],
    [
      'zielart',
      /\beigene\w*\s+(?:erfahrung|erlebnis|gefuhl|starke|haltung)\w*\s+(?:\w+\s+){0,3}?(?:reflekt|austausch|teil|erkund|benenn|wahrnehm|einschatz)\w*|\b(?:personliche|eigene)\w*\s+(?:erfahrung|erlebnis)\w*\s+(?:\w+\s+){0,4}?(?:reflekt|austausch|teil|wort)\w*|\berfahrung\w*\s+(?:\w+\s+)?(?:austausch|teilen|reflekt)\w*|\bgefuhle\w*\s+(?:\w+\s+){0,3}?benenn\w*|\bassoziation\w*\s+(?:\w+\s+){0,8}?(?:hinterfrag|reflekt)\w*|\bim\s+eigenen\s+erleben\b|\bselbst(?:reflexion|erkundung|einschatzung|wahrnehmung)\w*|\bsozial\w*[-\s]+(?:emotional\w*\s+)?lernen\b|\b(?:sich|einander|gegenseitig)\s+(?:\w+\s+)?kennenlernen\b|\bkennenlern(?:spiel|runde|ubung|phase|aktivitat)\w*|\bklassengemeinschaft\w*/,
      () => 'erfahrung'
    ],
    // Debate words only: plain "diskutieren" or "Diskussion" describe a moment in any lesson, not its goal.
    [
      'zielart',
      /urteilsbildung|\bdebatt\w*|streitfrage|\bpro\W+(?:und\W+)?contra\b|\bkontrovers\w*|podiumsdiskussion|fishbowl/,
      () => 'urteilen'
    ],
    // Endurance, strength or fitness training follows the training chain, not "demonstrate – practise – apply".
    [
      'zielart',
      /\b(?:ausdauer|kondition|kraft|fitness|intervall|zirkel)\w*training\b|\bausdauer(?:lauf|leistung|fahigkeit)?\b|\bdauerlauf\w*|\b(?:langstrecken|tempo)lauf\w*|\b(?:distanz|langstrecken?)\s+laufen\b|\bkondition(?:straining|sschulung)?\b|\bcooper-?test\b|\bfitnesskurs\b|\bruckenfit\w*|\bruckenschule\w*|\bkraftigung\w*|\bfunktionsgymnastik\w*/,
      () => 'kondition'
    ],
    // A product must be named: "schreiben", "zeichnen" or "gestalten" alone are everyday verbs.
    [
      'zielart',
      /\b(?:erorterung|aufsatz|aufsatze|essay|kurzgeschichte|fabel|gedicht|bericht|brief|text|sachtext|geschichte|zusammenfassung|inhaltsangabe|rezension|kommentar|reportage|leserbrief|bewerbung)\w*\s+(?:schreiben|verfassen)\b|programmier\w*|\blinol(?:schnitt|druck)\w*|\b(?:sieb|hoch|tief)druck(?:verfahren|technik|en)?\b|\bradierung\w*|\b(?:\w*perspektive|portrat|stillleben|bild|comic|skizze|landschaft)\w*\s+(?:zeichnen|malen|skizzieren)\b|\bkomponier\w*|\bsongwriting\b|\bsongs?\s+schreiben\b|\b(?:plakat|poster|podcast|film|video|collage|website|erklarvideo|flyer|logo|buhnenbild)\w*\s+(?:erstellen|produzieren|drehen|bauen|gestalten|entwerfen)\b|\b(?:collage|erzahlung|fantasiegeschichte|bildergeschichte|fabel|portrat|skulptur|plastik|modell|werkstuck|vogelhaus|comment|essay|kommentar)\w*(?:\s+[\w-]+){0,4}?\s+(?:schreiben|verfassen|gestalten|bauen|basteln|formen|malen|zeichnen|entwerfen)\b/,
      () => 'gestalten'
    ],
    [
      'zielart',
      /\bbewegungs(?:fertigkeit|lernen|aufgabe|schulung)\w*|\b(?:volleyball|basketball|handball|fussball|badminton|tischtennis|turnen|schwimmen(?!\s+und\s+sinken)|leichtathletik|weitsprung|hochsprung|kugelstossen|(?<!\b(?:einem|dem|den|im|letzten|nachsten|schwierigen|ersten)\s+(?:\w+\s+)?)sprint(?!\s*(?:-?retro|-?review|-?planning|-?planung|-?ziel))|zuspiel|aufschlag|wurftechnik|bewegungsablauf|bewegungsfolge|tanz(?:en|choreografie)?)\b|\b(?:ausdauer|kondition|kraft|fitness|zirkel|lauf|intervall|koordinations|zirkel)training\b|\bausdauer(?:lauf|leistung|fahigkeit)?\b|\bdauerlauf\w*|\bkoordination\w*|\baufwarm\w*|\bkleine\s+spiele\b|\bstaffel(?:lauf|spiele?)?\b|\bzirkeltraining\b|\b(?:klatsch|trommel|musizier)\w*|\bbodypercussion\b|\bsingen\b|\b(?:instrument|gitarre|klavier|flote|blockflote|keyboard)\w*\s+spielen\b|\bhandgriff\w*|\b(?:in\s+der\s+werkstatt|praktisch)\s+uben\b|\bmontier\w*|\bvier-?stufen-?methode\b|\bpflegehandlung\w*|\bblutdruck\s+messen\b|\berste[-\s]hilfe\w*|\breanimation\b|\bhaare\s+schneiden\b|\b(?:zubereiten|backen|loten|feilen|bohren|mikroskopier\w*|servieren|eindecken|einstudieren)\b|\b(?:holz|metall|brett|leiste)\w*\s+(?:\w+\s+)?sagen\b|\bnahmaschine\w*|\b(?:gericht|suppe|rezept|menu)\w*\s+(?:\w+\s+)?kochen\b|\bkoch(?:praxis|kurs|unterricht)\b|\b(?:seitenlage|herzdruckmassage|handedesinfektion|ballgewohnung|yoga|pilates)\b|\b(?:an\s+ubungskopfen|am\s+modell\s+uben|an\s+der\s+puppe)\b|\blied\w*\s+singen\b|\bimprovisation(?:s(?:theater|ubung\w*|spiel\w*))?\b|\bimprotheater\b|\bszenenarbeit\b|\bszenisch\w*\s+(?:spiel|darstell|arbeit|gestalt)\w*|\bschauspiel(?:en|erisch\w*|unterricht|ubung\w*|training)\b|\btheater\s+spielen\b|\b(?:bunsen)?brenner\w*\s+(?:\w+\s+)?(?:anzunden|bedienen|handhaben)\b|\bpipettier\w*|\btitrier\w*|\btitration\b|\breifen\w*wechsel\w*|\breifen\s+(?:\w+\s+)?wechseln\b|\b(?:smartphone|handy|tablet)s?\b(?:\s+[\w-]+){0,2}?\s+(?:bedienen|bedienung|einrichten)\b|\b(?:smartphone|handy|tablet)s?-?\s*grundlagen\s*(?:,|\.|$|fur|kurs)/,
      () => 'bewegung'
    ],
    ['zielart', /verfahren|rechnen|fertigkeit|prozedur|algorithmus|schrittfolge|kommasetzung|rechtschreib|\b(?:addier|subtrahier|multiplizier|dividier|vereinfach|umform)en\b|\b(?:bruch\w*|terme?)\s+(?:\w+\s+)?kurzen\b|schaltplan\w*\s+lesen|\b(?:arten|baum|baume|pflanzen|tiere|vogel|gesteine|blumen|insekten|pilze)\w*(?:\s+[\w-]+){0,6}?\s+bestimmen\b|\bbestimmungsschlussel\w*|\bexcel\b|\btabellenkalkulation\w*/, () => 'prozeduren'],
    ['zielart', /fakten|vokabel|auswendig|merkwissen|einpragen|jahreszahlen|einmaleins|automatisier/, () => 'fakten'],
    ['zielart', /konzept|begriff\w*\s+verstehen|verstandnis|verstehen|zusammenhang/, () => 'konzepte'],
    // Preparing for an exam is practice of what was learned (leads to the practice chain), not a check in this lesson.
    ['lernfunktion', /\b(?:abschluss)?(?:prufungs|klausur)vorbereitung\w*/, () => ['konsolidierung']],
    [
      'modus',
      /\b(?:unterrichts)?reihe\b|\b(?:unterrichts|lern)?einheit\b|\bsequenz\b|\bwochen\b|unterrichtsvorhaben|mehrere\s+stunden|doppelstunde|einzelstunde|unterrichtsstunde|schulstunde|\b(?:lern)?modul\b|\b(?:stunden|unterrichts)?ablauf\b|seminar\b|vorlesung\b|workshop\b|online-?kurs\b|sitzung\b/,
      () => 'ablauf'
    ]
  ];

  // Multi-value approach rules covering ALL 12 FMT ansatz codes + all 22 common "… Lernen" approaches (incl. Lernen durch Lehren)
  const ANSATZ_RULES: Array<[string, RegExp]> = [
    [
      'forschend',
      /problemorientiert\w*|problembasiert\w*|forschend\w*|entdeckend\w*|experiment\w*|schulerversuch\w*|versuchsreihe\w*|versuchsprotokoll\w*|\bhypothesen?\b|situationsorientiert\w*|kompetenzorientiert\w*|konstruktivistisch\w*|handlungsorientiert\w*/
    ],
    [
      'kooperativ',
      /kooperativ\w*|kollaborativ\w*|lernen\s+durch\s+lehren|\bldl\b|gruppenarbeit|partnerarbeit|teamarbeit|peer-?learning|jigsaw|gruppenpuzzle|dialogisch\w*/
    ],
    [
      'instruktion',
      /instruktionsorientiert\w*|direkte?\s+instruktion|lehrervortrag|explizit\w*\s+instruktion|darbietend\w*|vormachen/
    ],
    [
      'offen',
      /offene\w*\s+unterricht|freiarbeit|stationen|(?<!\bin\s+der\s+)(?<!lehr|schul|ubungs)werkstatt(?!(?<=(?:^|[,;:])\s*werkstatt)\s*(?:[,;.]|$))|wochenplan|projektbasiert\w*|projektorientiert\w*|projektarbeit|selbstgesteuert\w*|individualisiert\w*|lernen\s+durch\s+lehren|\bldl\b/
    ],
    [
      'spiel-simulation',
      /spielerisch\w*|simulationsbasiert\w*|erfahrungsbasiert\w*|handlungsorientiert\w*|situationsorientiert\w*|gamification|planspiel|rollenspiel|simulation|\b(?:lern)?spiele?\b|quizspiel/
    ],
    ['diskurs', /debatt\w*|diskurs\w*|dialogisch\w*|(?<!kurven)diskussion|pro-?contra|streitgesprach|argumentier\w*/],
    ['kreativ', /kreativ\w*|brainstorming|ideen\s+sammeln|\berfinden|design\s+thinking|geschichten\s+schreiben/],
    ['visualisierung', /visualisier\w*|mindmap|mind-?map|concept-?map|plakat|sketchnote\w*|schaubild|diagramm|strukturlegen/],
    ['uebung', /intensiv\w*\s+uben|trainier\w*|automatisier\w*|abrufubung|rechenverfahren\s+uben|festigen/],
    ['diagnose-feedback', /diagnose|lernstand\w*|kurztest|abfrage|peer-?feedback|ruckmeldung\s+einholen|kompetenzorientiert\w*|individualisiert\w*/],
    ['reflexion', /reflexion|reflexiv\w*|reflektier\w*|selbstreguliert\w*|selbstgesteuert\w*|erfahrungsbasiert\w*|lerntagebuch|portfolio|selbsteinschatzung|lernprozess\s+bilanzier/],
    ['digital-ki', /digital\w*\s+lern\w*|ki-?tutor|ki-?gestutzt|podcast|erklarvideo|stop-?motion|wiki\b|interaktiv\w*\s+whiteboard/]
  ];

  // Topics that belong to one subject area, for requests that name no subject. Checked only after the
  // subject rules and the OEH detector; terms are unambiguous school topics, not everyday words.
  const THEMEN_FACHBEREICH: Array<[RegExp, string]> = [
    [/\bpythagoras\b|\bbruch(?:rechn\w*|zahl\w*|teil\w*)|\bbruche\b|\blineare\w*\s+funktion\w*|\bquadratische\w*\s+(?:funktion|gleichung)\w*|\bgleichungs?\w*|\bprozentrechn\w*|\bdreisatz\b|\bterme?\b(?!\w)|\bwahrscheinlichkeit\w*|\bableitung\w*|\bintegralrechn\w*|\bvektor\w*|\bscratch\b|\bprogrammier\w*|\balgorithm\w*/, 'mathe-informatik'],
    [/\b(?:photo|foto)synthese\b|\bgenetik\b|\bevolution\b|\bokosystem\w*|\bzellbiolog\w*|\bstromkreis\w*|\breihenschaltung\b|\bparallelschaltung\b|\btitration\b|\bmagnetismus\b|\bhebelgesetz\b|\bmikroskop\w*/, 'nawi-technik'],
    [/\bgedicht\w*|\berorterung\w*|\brechtschreib\w*|\bgrammatik\w*|\bvokabel\w*|\bdiktat\w*|\baufsatz\w*|\bablativ\w*|\bnovelle\b|\benglish\b/, 'sprachen'],
    [/\bindustrialisierung\b|\bweimarer\s+republik\b|\bdreissigjahrig\w*\s+krieg\w*|\bmittelalter\w*|\bkategorische\w*\s+imperativ\w*|\bparteiprogramm\w*|\bgewaltenteilung\b/, 'gesellschaft'],
    [/\bturnen\b|\bleichtathletik\b|\bstaffellauf\w*|\brolle\s+(?:vorwarts|ruckwarts)\b|\b(?:volley|basket|hand|fuss)ball\w*/, 'sport'],
    [/\bzentralperspektive\b|\bcollage\w*/, 'aesthetik']
  ];

  /** Keywords of a vocational learning situation (Paket D, D5); they count only together with the stage berufsbildung. */
  const HANDLUNG_WORTE = /\blernfeld\w*|\blernsituation\w*|\bvollst(?:a|ae)ndige\w*\s+handlung\b|\bkundenauftrag\w*|\barbeitsauftrag\w*/;

  const subjects = createSubjectDetector(data.faecher);
  /** Verbs with an everyday meaning ("etwas prüfen", "was brauchen"); a guessed learning function must not rest on them alone. */
  const ALLTAGSVERB = /\b(?:prufe|prufen|pruft|brauche|brauchen|braucht|mache|machen|macht)\b/g;
  /** Inquiry in the text ("experimentell untersuchen", "beobachten"): the learners work on a phenomenon, not on their learning state. */
  const FORSCHEND_TUN = /\bexperiment\w*|\buntersuch\w*|\bversuch\w*|\berforsch\w*|\bbeobacht\w*|\bbeschreib\w*|\bmessen\b/;
  /** Planning or designing a product or project ("eigenes Produkt planen und gestalten"): project work, not reflection. */
  const PRODUKT = /\b(?:produkt|projekt|modell|prototyp|werkstuck|plakat)\w*/;
  const PRODUKT_TUN = /\b(?:planen|plant|gestalt\w*|entwerf\w*|entwirf\w*|entwickeln|herstell\w*|bauen|baut)\b/;
  /** Words that do name reflection, diagnosis or an opening; with them a guess of that kind stays. */
  const REFLEXION_WORT = /\breflekt\w*|\breflexion\w*|\blernweg\w*|\blernprozess\w*|\beigene[nms]?\s+lernen\w*|\bselbsteinsch\w*|\blerntagebuch\w*|\bruckblick\w*|\bnachdenk\w*/;
  /** „diagnose“ (auch „Fehlerdiagnose“) direkt vor „am/an“: Diagnose an einer Sache (gefalteter Text). */
  const TECHNISCHE_DIAGNOSE = /\b\w*diagnose\s+(?=(?:am|an)\b)/g;
  const DIAGNOSE_WORT = /\bdiagnos\w*|\blernstand\w*|\bvorwissen\w*|\bfehlvorstell\w*|\btest\w*|\babfrag\w*|\bkontroll\w*|\bfeedback\w*|\bruckmeld\w*/;
  const ORIENTIERUNG_WORT = /\beinstieg\w*|\bmotivier\w*|\bneugier\w*|\bvorwissen\w*|\baktivier\w*|\bhinfuhr\w*|\binteresse\w*|\bankommen\b|\buberblick\w*/;
  /**
   * A goal or approach guessed from the wording only (semantic reading) is dropped when the text names an activity of
   * another kind and no word of the guessed kind: in doubt no goal (it then stays under pflichtangaben.fehlt) rather
   * than a wrong one. The guess rests on frame words otherwise ("Lernende", "Thema", "eigenes").
   */
  const semantischWiderlegt = (feld: 'lernfunktion' | 'ansatz', code: string, t: string): boolean => {
    const produktArbeit = PRODUKT.test(t) && PRODUKT_TUN.test(t);
    if ((feld === 'lernfunktion' && code === 'metakognition') || (feld === 'ansatz' && code === 'reflexion')) {
      return produktArbeit && !REFLEXION_WORT.test(t);
    }
    if ((feld === 'lernfunktion' && code === 'diagnose') || (feld === 'ansatz' && code === 'diagnose-feedback')) {
      return FORSCHEND_TUN.test(t) && !DIAGNOSE_WORT.test(t);
    }
    if (feld === 'lernfunktion' && code === 'orientierung') return (FORSCHEND_TUN.test(t) || produktArbeit) && !ORIENTIERUNG_WORT.test(t);
    return false;
  };
  /** Words of a request that name no topic ("Ich brauche was für morgen"). */
  const FUELLWORT = new Set('etwas irgendwas irgendetwas morgen heute ubermorgen nachste nachsten woche stunde bitte schnell'.split(' '));
  /** Whether the topic of the text has a content word (four letters or more) that is no filler word. */
  const hatThemenwort = (text: string) =>
    (extractSubjectAndTopic(text).thema || '')
      .split(/[^\p{L}]+/u)
      .some((w) => w.length >= 4 && !FUELLWORT.has(fold(w)));

  function lesen(volltext: string, stufe?: string) {
    // Accompanying goals first: their phrases leave the text, so nothing else is read from them (Paket D, D3).
    const begleit = liesBegleitziele(volltext || '');
    const text = begleit.rest;
    const t = fold(text || '');
    const kriterien: Record<string, unknown> = {};
    const erkannt: Array<{ feld: string; wert: unknown; beleg: string }> = [];
    const take = (feld: string, wert: unknown, beleg: string) => {
      if (!(feld in kriterien)) {
        kriterien[feld] = wert;
        erkannt.push({ feld, wert, beleg });
      }
    };
    if (begleit.codes.length) take('begleitziel', begleit.codes, begleit.belege.join(', '));
    // "keine Gruppenarbeit" or "ohne Experimente" rules something out: such a phrase must not select it.
    // „(Fehler-)Diagnose am Fahrzeug / an der Bordelektrik“ ist eine technische Diagnose, keine Lerndiagnose: das Wort
    // fällt für Ansatz, Lernfunktion und die semantische Lesart weg.
    const tPos = withoutNegated(t).replace(TECHNISCHE_DIAGNOSE, ' ');
    // An explicit level in the opening sentence ("Deutsch, Grundschule, 90 Minuten.") wins over levels named later
    // ("wie in Klasse 6", "aus der Sek I bekannt"); there the rules keep their order (WLO-Frischsatz 2026-12-11).
    {
      const kopf = (tPos.split('\n')[0] || '').split(/(?<!\d)\.\s/)[0] || '';
      for (const [feld, re, fn] of RULES) {
        // Kita words in the opening sentence do not win over a level named later („Praktikum in der Kita. Erzieherausbildung“).
        if (feld !== 'bildungsstufe' || re === KITA || 'bildungsstufe' in kriterien) continue;
        const m = re.exec(kopf);
        if (m) take(feld, fn(m), m[0].trim());
      }
    }
    RULES.forEach(([feld, re, fn]) => {
      if (feld === 'zielart' || feld === 'zieltyp') return;
      const m = re.exec(NEGATION_AWARE.has(feld) ? t : tPos);
      if (m) take(feld, fn(m), m[0].trim());
    });
    // Goal kind and goal type by the goals (WLO-Realtest 2026-12-11): each clause outside the framing votes for the first
    // goal rule it matches; what most clauses name wins, ties by rule order. A chain type wins over a goal kind only with
    // at least as many votes; the goal kind is kept beside it.
    {
      const klauseln = zielklauseln(tPos);
      const ziel = RULES.filter(([feld]) => feld === 'zielart' || feld === 'zieltyp');
      const stimme = mehrheitDerKlauseln(
        klauseln,
        ziel.map(([feld, re, fn]) => [re, { feld, re, fn }] as [RegExp, { feld: string; re: RegExp; fn: (m: RegExpExecArray) => unknown }]),
        (w) => `${w.feld}:${String(w.fn(w.re.exec(klauseln.find((k) => w.re.test(k)) || '') as RegExpExecArray))}`
      );
      if (stimme) {
        const k = klauseln.find((x) => stimme.wert.re.test(x)) || '';
        const m = stimme.wert.re.exec(k) as RegExpExecArray;
        take(stimme.wert.feld, stimme.wert.fn(m), m[0].trim());
        if (stimme.wert.feld === 'zieltyp') {
          const art = mehrheitDerKlauseln(
            klauseln,
            ziel.filter(([feld]) => feld === 'zielart').map(([, re, fn]) => [re, { re, fn }] as [RegExp, { re: RegExp; fn: (m: RegExpExecArray) => unknown }]),
            (w) => String(w.fn(w.re.exec(klauseln.find((x) => w.re.test(x)) || '') as RegExpExecArray))
          );
          if (art && art.stimmen <= stimme.stimmen) {
            const k2 = klauseln.find((x) => art.wert.re.test(x)) || '';
            const m2 = art.wert.re.exec(k2) as RegExpExecArray;
            take('zielart', art.wert.fn(m2), m2[0].trim());
          }
        }
      }
    }
    // FMT 4.0: In einer Fremdsprachenstunde sind Erzählen, Diskutieren, Präsentieren oder ein Rollenspiel Sprechanlässe
    // („Spanisch 7: Wochenendaktivitäten erzählen“, „Französisch: Diskussionsrunde vorbereiten“) – Kette „Sprechen üben“.
    if (!('zieltyp' in kriterien) && !('zielart' in kriterien)) {
      const fremdsprache = /(?<!\bauf\s)\b(?:englisch|franzosisch|spanisch|italienisch|russisch|turkisch|chinesisch|polnisch)(?:unterricht|stunde)?\b|\b(?:english|french|spanish)\b/.exec(tPos);
      const sprechanlass = /\berzahl\w*|\bdiskussionsrunde\w*|\bdiskutier\w*|\bunterhalt(?:en|ung)\b|\bprasentier\w*|\bmundlich\w*|\brollenspiel\w*/.exec(tPos);
      // Entwurf 2026-12-12 (Recherche R5): an authentic or communicative task in a foreign language follows the task cycle.
      const aufgabe = /\b(?:authentisch|kommunikativ|realitatsnah|lebensnah)\w*\s+(?:\w+\s+)?(?:lern)?aufgabe\w*|\b(?:komplexe|kommunikative)\s+lernaufgabe\w*/.exec(tPos);
      if (fremdsprache && aufgabe) take('zieltyp', 'aufgabenbasiert', `${fremdsprache[0].trim()} + ${aufgabe[0].trim()}`);
      if (fremdsprache && sprechanlass) take('zieltyp', 'sprechen', `${fremdsprache[0].trim()} + ${sprechanlass[0].trim()}`);
    }
    // Learning actions (FMT 3.0, F03) the learners themselves carry out, at most two in text order (Lesetest 2026-12-04).
    const handlungen = liesLernhandlungen(tPos);
    if (handlungen[0]) take('handlung', handlungen[0].handlung, handlungen[0].beleg);
    if (handlungen[1]) take('handlung2', handlungen[1].handlung, handlungen[1].beleg);
    // Test 300: the experiment chain is for investigations. A titration practised in the lab is a skill (Runde 5, P6), and
    // "mit Farben experimentieren" in art, music, sport or a language lesson is trying out, no experiment.
    if (
      kriterien.zieltyp === 'experiment' &&
      (/\b(?:titration\w*|titrier\w*|pipettier\w*|laplace|zufallsversuch\w*|wahrscheinlichkeit\w*|baumdiagramm\w*)/.test(t) ||
        ['aesthetik', 'sport', 'sprachen'].includes(String(kriterien.fachbereich)))
    ) {
      delete kriterien.zieltyp;
      const ze = erkannt.findIndex((e) => e.feld === 'zieltyp');
      if (ze >= 0) erkannt.splice(ze, 1);
    }
    // „… im (Ausbildungs-)Betrieb“ in einer Berufsschulstunde ist das Thema, nicht der Ort (Test 300, Fälle 206 und 221).
    const rb = erkannt.findIndex((e) => e.feld === 'raum' && /betrieb/.test(e.beleg));
    if (rb >= 0 && /berufsschul|berufskolleg/.test(t)) {
      delete kriterien.raum;
      erkannt.splice(rb, 1);
    }
    // "zwei Kinder können noch nicht lesen" names a subgroup, not the whole group: it is no ohneSchrift of the request
    // (subgroups come with the field gruppen; the plan notes the subgroup, Task B5).
    const os = erkannt.findIndex((e) => e.feld === 'ohneSchrift');
    if (os >= 0 && teilgruppeOhneSchrift(t)?.includes(erkannt[os].beleg)) {
      delete kriterien.ohneSchrift;
      erkannt.splice(os, 1);
    }
    // A learning situation of vocational education (Paket D, D5) names the goal kind handlung, but only at the stage
    // berufsbildung (stated, or read from the text) and only when no goal kind or chain was read above and no action
    // verb names one ("Lernfeld 3: Netzwerk planen" stays a project): those are more specific and win.
    if (
      !('zielart' in kriterien) &&
      !('zieltyp' in kriterien) &&
      (stufe || kriterien.bildungsstufe) === 'berufsbildung' &&
      !VERB_CHAINS.some(([re]) => re.test(tPos))
    ) {
      const m = HANDLUNG_WORTE.exec(tPos);
      if (m) take('zielart', 'handlung', m[0].trim());
    }
    // The unit keeps the case and umlauts of the text: cut the phrase from the original at the position the folded text matched.
    const eh = erkannt.find((e) => e.feld === 'einheit');
    if (eh) {
      const at = t.indexOf(eh.beleg);
      const orig = at >= 0 ? sliceOfFolded(text, at, eh.beleg.length).replace(/^(?:im|in\s+dem|in\s+der)\s+/i, '') : '';
      if (orig) {
        eh.wert = orig;
        kriterien.einheit = orig;
      }
    }
    // "ohne Geräte" in a movement lesson means sports equipment, not digital devices.
    const mt = erkannt.findIndex((e) => e.feld === 'maxTechnik');
    if (
      mt >= 0 &&
      (BEWEGUNG_ZIELARTEN.has(String(kriterien.zielart)) || kriterien.fachbereich === 'sport') &&
      /^(?:ohne|keine?)\s+gerate$/.test(erkannt[mt].beleg)
    ) {
      delete kriterien.maxTechnik;
      erkannt.splice(mt, 1);
    }
    // Fewer devices than learners ("nur 6 Tablets für 24 Kinder", "12 Laptops" for 24) are shared, not one per person.
    const geteilt = /\b(\d{1,3})\s+(?:tablets|laptops|ipads|rechner|computer|gerate|endgerate)\b/.exec(t);
    const mtNeu = erkannt.find((e) => e.feld === 'maxTechnik');
    if (geteilt && mtNeu && kriterien.maxTechnik === 't-einzeln' && typeof kriterien.gruppe === 'number' && Number(geteilt[1]) < kriterien.gruppe) {
      kriterien.maxTechnik = 't-geteilt';
      mtNeu.wert = 't-geteilt';
      mtNeu.beleg = geteilt[0];
    }

    // Collect all matched approaches (multi-label!)
    const ansatzHits: Array<{ code: string; beleg: string }> = [];
    for (const [code, re] of ANSATZ_RULES) {
      const m = re.exec(tPos);
      if (m && !ansatzHits.some((x) => x.code === code)) {
        ansatzHits.push({ code, beleg: m[0].trim() });
      }
    }
    if (ansatzHits.length) {
      take(
        'ansatz',
        ansatzHits.map((x) => x.code),
        ansatzHits.map((x) => x.beleg).join(', ')
      );
    }

    const fns: Array<{ code: string; beleg: string; at: number }> = [];
    functionWords.forEach(([word, code]) => {
      const m = new RegExp('\\b' + word + '\\w*').exec(tPos);
      if (m && !fns.some((x) => x.code === code)) fns.push({ code, beleg: m[0], at: m.index });
    });
    if (fns.length) {
      fns.sort((x, y) => x.at - y.at);
      take('lernfunktion', fns.map((x) => x.code), fns.map((x) => x.beleg).join(', '));
    }

    // Zero-LLM semantic scale fallback (BM25 + German trigrams) for casual phrasings missed by exact regexes
    let semLernfunktion: { code: string; label: string; score: number } | undefined;
    if (t.length >= 12) {
      const sem = semantic.classifyScales(tPos);
      const topAnsatz = sem.scales.ansatz[0];
      const forbidDigitalKi =
        Boolean(kriterien.ohneInternet) || Boolean(kriterien.ohneKI) || kriterien.maxTechnik === 't-keine';
      const forbidKooperativ =
        kriterien.gruppe === 1 || list(kriterien.interaktion).includes('einzel');
      if (
        !('ansatz' in kriterien) &&
        topAnsatz &&
        topAnsatz.score >= 0.55 &&
        !(forbidDigitalKi && topAnsatz.code === 'digital-ki') &&
        !(forbidKooperativ && topAnsatz.code === 'kooperativ') &&
        !semantischWiderlegt('ansatz', topAnsatz.code, tPos)
      ) {
        take('ansatz', [topAnsatz.code], `semantisch: ${topAnsatz.label}`);
      }
      semLernfunktion = sem.scales.lernfunktion[0];
      if (!('anleitung' in kriterien) && sem.scales.anleitung[0] && sem.scales.anleitung[0].score >= 0.72) {
        take('anleitung', [sem.scales.anleitung[0].code], `semantisch: ${sem.scales.anleitung[0].label}`);
      }
      // Generic matrix-to-guidance feedback: strong structural support needs (e.g. ADHS, LRS, Förderbedarf) imply explicit guidance
      if (!('anleitung' in kriterien)) {
        const matrixTraits = detectMatrixTraitsFromText(text);
        if (
          matrixTraits.selectedValues.strukturierung === 'strukturierung-stark' ||
          matrixTraits.matrixScore?.didacticProfile.preferredGuidance === 'explizit'
        ) {
          const triggers = matrixTraits.signals.map((s) => s.trigger).slice(0, 2).join(', ');
          take('anleitung', ['explizit'], `Matrix-Signal (${triggers || 'stark strukturiert'})`);
        }
      }
    }

    // The OEH vocabularies name the subject itself (for the WLO search) and cover subjects the rules above do not know.
    const fach = subjects.erkenne(text || '', stufe || (kriterien.bildungsstufe as string | undefined)) || undefined;
    // FMT 4.0: Ein Lernfeld oder eine Lernsituation rahmt den Unterricht beruflich („Berufskolleg Wirtschaft: Lernfeld 4“);
    // dann bleibt der Fachbereich Beruf und Praxis, auch wenn ein Schulfach genannt ist.
    const beruflichGerahmt = kriterien.fachbereich === 'beruf-praxis' && /\blernfeld\w*|\blernsituation\w*/.test(tPos);
    if (fach && fach.fachbereich !== 'uebergreifend' && !beruflichGerahmt) {
      // The detector only reports a subject the text frames as such ("Biologie Klasse 8"), so it beats a rule
      // that fired on a subject word inside the topic ("Sport und Ernährung").
      delete kriterien.fachbereich;
      const stale = erkannt.findIndex((e) => e.feld === 'fachbereich');
      if (stale >= 0) erkannt.splice(stale, 1);
      take('fachbereich', fach.fachbereich, fach.beleg);
    }

    // No subject named: a topic that belongs to one subject area ("Satz des Pythagoras", "Photosynthese") names it.
    if (!('fachbereich' in kriterien)) {
      const hit = THEMEN_FACHBEREICH.map(([re, fb]) => [re.exec(tPos), fb] as const).find(([m]) => m);
      if (hit) take('fachbereich', hit[1], `Thema: ${hit[0]![0].trim()}`);
    }

    // FMT 4.0: letzter Rückfall – ein im Text genanntes Fach (nicht nur aus einem Themenwort geraten) nach der
    // Fachtabelle des Themenlesers (thema.ts). Kern und Server lesen das Fach damit aus derselben Quelle.
    if (!('fachbereich' in kriterien) && text) {
      const gelesen = extractSubjectAndTopic(text);
      // DaZ ist meist ein Merkmal der Lerngruppe („einige Kinder haben DaZ“); als Fach erkennen es die Regeln oben.
      const fb = gelesen.fach && !gelesen.fachAusThema && gelesen.fach !== 'Deutsch als Zweitsprache' ? FACHBEREICH_ZU_FACH[gelesen.fach] : null;
      if (fb) take('fachbereich', fb, `Fach: ${gelesen.fach}`);
    }

    // A learning function guessed from the wording only counts where the text frames a lesson (subject, stage or topic
    // words; not "Ich brauche was für morgen") and where the guess does not rest on an everyday verb alone ("… an einem
    // Dilemma prüfen"): without that verb the guess must stay the same.
    if (
      semLernfunktion &&
      semLernfunktion.score >= 0.65 &&
      !('lernfunktion' in kriterien) &&
      !('zieltyp' in kriterien) &&
      !('zielart' in kriterien) &&
      !('modus' in kriterien) &&
      ('fachbereich' in kriterien || 'bildungsstufe' in kriterien || hatThemenwort(text)) &&
      !semantischWiderlegt('lernfunktion', semLernfunktion.code, tPos)
    ) {
      const ohneAlltagsverb = tPos.replace(ALLTAGSVERB, ' ');
      const ohne = ohneAlltagsverb === tPos ? semLernfunktion : semantic.classifyScales(ohneAlltagsverb).scales.lernfunktion[0];
      if (ohne && ohne.code === semLernfunktion.code && ohne.score >= 0.65) {
        take('lernfunktion', [semLernfunktion.code], `semantisch: ${semLernfunktion.label}`);
      }
    }

    const offen = FIELDS.filter((f) => f.stufe && !(f.feld in kriterien))
      .map((f) => f.feld)
      .filter((f) => !(f === 'zieltyp' && 'zielart' in kriterien) && !(f === 'zielart' && 'zieltyp' in kriterien));
    // Typisierung 3.2.9: Zweck und Ebene neben den Kriterien, nie in ihnen (ändert die Rangfolge nicht).
    const typisierung = liesTypisierung(tPos, kriterien, erkannt);
    return fach ? { kriterien, erkannt, offen, fach, typisierung } : { kriterien, erkannt, offen, typisierung };
  }

  /** First need of the method the situation does not cover (bedarf.ts), or null. */
  const rahmenLuecke = (b: Baustein, a: MatchRequest): BedarfLuecke | null => ungedeckterBedarf(b, a, currentSituation, data);
  /** Reason text of the first uncovered need, or null. */
  const rahmen = (b: Baustein, a: MatchRequest): string | null => rahmenLuecke(b, a)?.grund ?? null;

  /** Situation the fit rules read: prior knowledge, stage, complexity, language level and subject area of the request. */
  const regelLage = (a: MatchRequest): RegelSituation => regelLageAus(a);

  /**
   * Warnings for the method in this situation (rule machine, regeln.ts): declarative fit rules, suitability entries
   * (stage, prior knowledge, subject area) and the built-in rule evidenz-geltung. They share one rank tier (W9).
   */
  function passung(b: Baustein, a: MatchRequest): Regelmeldung[] {
    return regeln.warnungen(b, regelLage(a));
  }

  // Fully generic, metadata-driven domain inference (derived from each method's own catalog text – zero hardcoded ID lists)
  type InferredDomain = 'language-text' | 'media-sources' | 'drama-stage' | 'icebreaker' | null;
  const methodDomain = new Map<string, InferredDomain>();
  for (const b of data.bausteine) {
    const blob = fold([b.name, ...(b.alternativname || []), b.kurzbeschreibung, b.problem || '', ...(b.durchfuehrung || [])].join(' '));
    let dom: InferredDomain = null;
    if (
      /\b(?:diktat|rechtschreibkontrolle|laufdiktat|lautlese\w*|tandemlesen|chorlesen|lesetagebuch|lekturebegleitend|schreibkonferenz|chorsprechen|nachsprechubung|worterwiese|sq3r|exzerpier\w*|fachtext\s+in\s+kurze\s+abschnitte)\b/.test(
        blob
      )
    ) {
      dom = 'language-text';
    } else if (/\b(?:quellenkritik|faktencheck|lateral\s+reading|quellen-?\s*(?:und|&)\s*informationsprufung)\b/.test(blob)) {
      dom = 'media-sources';
    } else if (/\b(?:stegreiftheater|forumtheater|improvisationstheater|standbild\w*)\b/.test(blob)) {
      dom = 'drama-stage';
    } else if (/\b(?:marshmallow|autogrammjagd|kennenlernspiel|icebreaker)\b/.test(blob)) {
      dom = 'icebreaker';
    }
    methodDomain.set(b.kennung, dom);
  }

  let currentRawText = '';
  /** Planning profile of the request, stated or derived from the Bildungsstufe; undefined when merely assumed. */
  let currentProfil: string | undefined;
  /** Differenzierungsprofil der Lerngruppe aus dem Anfragetext (E50-Matrix), null ohne Signal. */
  let currentE50: MatrixScoreResult | null = null;
  let currentSemanticScores = new Map<string, number>();
  let currentMentions = new Set<string>();
  /** Ähnliche Ausdrücke im Text je Methode: Zuschlag auf den Wert, kein Wunsch (schrittwahl.hinweisGewicht). */
  let currentHints = new Map<string, string>();
  /** Helps named in the request (eintragsart 'hilfe'): no wish for a phase, only a note (genannteHilfen). */
  let currentNamedHelps: string[] = [];
  /** Named methods dropped because the subject marks them unsuitable, with the reason (for nichtVerankert). */
  let currentDroppedMentions: Array<{ baustein: string; grund: string }> = [];
  let currentAnchorStep = new Map<string, number>();
  let currentStepIndex = -1;
  let currentSeed = '';
  let currentVariante = 0;
  let currentTechAsked = false;
  /** AI is asked for as a tool (not only as the topic): an AI method may then fill a step without being named. */
  let currentKiAsked = false;
  let currentArea = '';
  /** OEH id of the school subject the request names ("Kunst", "Musik"); '' when none. */
  let currentFach = '';
  const fachBereichVon = new Map((data.faecher?.schulfaecher || []).map((f) => [f.id, f.fachbereich]));
  /**
   * Test 300 (Jan, 2026-12-05): a method bound to single subjects of an area (Klanggeschichte: Musik) does not fit
   * another subject of that area (Kunst, Werken). An area for which the method names no subject stays open.
   */
  const fachPasst = (b: Baustein) => {
    if (!currentFach || !b.faecher?.length) return true;
    const imBereich = b.faecher.filter((f) => fachBereichVon.get(f) === currentArea);
    return !imBereich.length || imBereich.includes(currentFach);
  };
  /** Whether the method's subject areas include the lesson's subject (and its subjects, if bound, the lesson's). */
  const areaFits = (b: Baustein) => (b.fachbereich || []).includes(currentArea) && fachPasst(b);
  /** Interaction forms the request rules out ("keine Gruppenarbeit"). */
  let currentNegatedInteractions = new Set<string>();
  /** Methods the request rules out by name ("kein Lehrervortrag"). */
  let currentNegatedMethods = new Set<string>();
  /** The approach was only guessed from loose wording: a method without it loses less. */
  let currentGuessedAnsatz = false;
  /** The situation the methods are checked against (room and what it offers, literacy, dates, required details). */
  const keineSituation = (): Situation => baueSituation({}, data);
  let currentSituation: Situation = keineSituation();
  /** Topic and subject read from the request text, for the required details of the situation. */
  let currentSituationKontext: { thema?: string; fachErkannt?: boolean; sportAusKondition?: boolean } = {};
  /** Didactic role of the chain step being filled; a check step ('pruefung') may stay seated. */
  let currentStepRole: 'haupt' | 'rand' | 'sicherung' | 'pruefung' | '' = '';
  /** The chain step being filled binds the knowledge type (main or securing step with a knowledge type). */
  let currentStepGebunden = false;
  /** Methods the current chain step names as typical (KettenSchritt.methoden); empty when it names none. */
  let currentStepMethoden: ReadonlySet<string> = new Set();
  /** The step takes only its typical methods (KettenSchritt.nurTypisch). */
  let currentStepNurTypisch = false;
  /** Profile of the current chain step (Schrittpassung 2026-12-12): learning actions and task types it asks for. */
  let currentStepHandlung: ReadonlySet<string> = new Set();
  /** Learning actions the request states or the text names (handlung, handlung2); they specify the practice steps. */
  let currentGenannteHandlungen: string[] = [];
  let currentStepAufgabentyp: ReadonlySet<string> = new Set();
  /** How the method's actions meet the step: core action fits (undefined), only a side action ('neben'), none ('fremd'). */
  // Only in the work steps (main and securing): an opening or closing step is open to many actions, and there the
  // phase judgement found the methods fitting already (Phasenurteil 2026-12-12: rand 62 % „passt“).
  const arbeitsSchritt = () => currentStepRole === 'haupt' || currentStepRole === 'sicherung';
  const kooperationFehlt = (b: Baustein) =>
    currentStepRole === 'haupt' && currentKetteAnsatz.includes('kooperativ') && !(b.interaktion || []).some((i) => KOOPERATIVE_FORMEN.has(i));
  const handlungFremd = (b: Baustein): 'neben' | 'fremd' | undefined => {
    // Eine Kette mit kooperativem Ansatz verlangt im Hauptschritt Zusammenarbeit: eine Methode ohne Partner- oder
    // Gruppenform tut dort nicht, was der Schritt verlangt (Kettenfix 2026-12-17: ein Vortrag füllte „Kooperative Erarbeitung“).
    if (kooperationFehlt(b)) return 'fremd';
    if (!arbeitsSchritt() || !currentStepHandlung.size || !b.handlung?.length) return undefined;
    if (b.handlung.some((h) => currentStepHandlung.has(h))) return undefined;
    return b.handlungNeben?.some((h) => currentStepHandlung.has(h)) ? 'neben' : 'fremd';
  };
  const aufgabentypFremd = (b: Baustein) =>
    arbeitsSchritt() &&
    currentStepAufgabentyp.size > 0 && Boolean(b.aufgabentyp?.length) && !b.aufgabentyp!.some((t) => currentStepAufgabentyp.has(t));
  /** Place of a method in the step's list of typical methods: 0 for the first, below 1 for the others, 1 when unlisted. */
  const stepMethodenRang = (kennung: string) => {
    const i = [...currentStepMethoden].indexOf(kennung);
    return i < 0 ? 1 : i / currentStepMethoden.size;
  };
  /** Szenariotest Runde 2, Vorschlag 1: no method of the outside order (bevorzugt) is in the plan yet, at a main step. */
  let currentBevorzugtOffen = false;
  /** Goal kinds of the chain being planned (empty outside a chain). */
  let currentKetteZielarten: string[] = [];
  /** Ansatz der Kette, die gerade geplant wird (leer außerhalb einer Kette). */
  let currentKetteAnsatz: string[] = [];
  /** Grade 1 or 2 named in the text and no writing goal (Runde 2, Vorschlag 5). */
  let currentSchreibanfang = false;
  /** Minutes a check method should fill in the current step (graded test as the lesson); 0 otherwise. */
  let currentPruefMindestMin = 0;
  const mentionDetector = createMentionDetector(data);
  const hintDetector = createHintDetector(data);
  type Ranked = { b: Baustein; hard: number[]; soft: number; vorn?: boolean };
  const order = (items: Ranked[], tolerance?: number): Baustein[] =>
    pickOrder(
      items.map((x) => ({ item: x.b, id: x.b.kennung, hard: x.hard, soft: x.soft, ...(x.vorn ? { vorn: true } : {}) })),
      currentSeed,
      currentVariante,
      tolerance
    );
  /** The request rules the method out by name, or the only interaction form it has („keine Gruppenarbeit“). */
  const verneint = (b: Baustein): boolean =>
    currentNegatedMethods.has(b.kennung) ||
    ((b.interaktion || []).length > 0 && (b.interaktion || []).every((x) => currentNegatedInteractions.has(x)));
  /** A fit rule warns, or the method uses AI the request does not ask for. */
  const warnt = (b: Baustein, a: MatchRequest): boolean =>
    passung(b, a).some((m) => !regeln.regel(m.regel)?.keinTausch) || (!currentKiAsked && setztKiEin(b));
  const needsUnaskedTech = (b: Baustein) =>
    !currentTechAsked && (Boolean(b.internet) || setztKiEin(b) || (techRank.get(b.technik) ?? 0) >= (techRank.get('t-geteilt') ?? 2));

  function domainPenalty(b: Baustein): number {
    const raw = currentRawText;
    if (!raw) return 0;
    const dom = methodDomain.get(b.kennung);
    if (!dom) return 0;
    if (dom === 'language-text') {
      const isLanguageOrText =
        /\b(?:deutsch|lesen|lese\w*|fachtext|sachtext|schreib\w*|aufsatz|diktat|rechtschreib\w*|vokabel\w*|sprach\w*|englisch|franzosisch|spanisch|latein|daz|lekture|buch|gedicht|geschichte\s+schreiben|dialog\w*)\b/.test(
          raw
        );
      return isLanguageOrText ? 0 : 1;
    }
    if (dom === 'media-sources') {
      const isMediaOrHumanities =
        /\b(?:quelle\w*|medien\w*|fake|faktencheck|geschichte|politik|gesellschaft|sozialkunde|ethik|debatt\w*|argument\w*|journalis\w*|nachricht\w*|ki-?kompetenz|recherche|demokratie|gewaltenteilung|weimar)\b/.test(
          raw
        );
      return isMediaOrHumanities ? 0 : 1;
    }
    if (dom === 'drama-stage') {
      const isDramaRelevant =
        /\b(?:theater|darstell\w*|szene\w*|rolle\w*|rollenspiel|kommunikation|angehorig\w*|ethik|deutsch|englisch|politik|geschichte|sozial\w*|konflikt|demokratie|pflege)\b/.test(
          raw
        );
      return isDramaRelevant ? 0 : 1;
    }
    if (dom === 'icebreaker') {
      const isIcebreakerRelevant = /\b(?:kennenlern\w*|teambuild\w*|icebreaker|warm-?up|design\s+thinking|prototyp\w*)\b/.test(raw);
      return isIcebreakerRelevant ? 0 : 1;
    }
    return 0;
  }

  const PHYSISCHE_FLAECHEN = new Set(['bewegungsflaeche', 'stellflaeche', 'wandflaeche', 'werkbank', 'fachausstattung']);

  /**
   * Purely taxonomy-driven suitability check (zero hardcoded method IDs):
   * - distance/async-only methods (`b.raumzeit`) in synchronous in-class requests,
   * - physical space requirements (`b.raumbedarf`) in digital/online or fixed-seating rooms (`raum === 'digital' | 'hoersaal'`),
   * - cross-subject mismatch (`b.fachbereich` when a subject area is recognized).
   */
  function taxonomieKonflikt(b: Baustein, a: MatchRequest): number {
    // Counted, not only flagged: when every method of a step conflicts with an online room, the one that also does not
    // fit the stage comes last (Test 300, 273: a traffic-light game opened an adult workshop).
    let n = 0;
    const rz = b.raumzeit || [];
    const reqRz = list(a.raumzeit);
    const wantsDistanz = reqRz.includes('asynchron') || reqRz.includes('distanz') || a.raum === 'digital';
    if (rz.length > 0 && !rz.includes('praesenz') && !rz.includes('synchron') && !wantsDistanz) n++;
    const rb = b.raumbedarf || [];
    if (a.raum === 'digital' && (rb.some((x) => PHYSISCHE_FLAECHEN.has(x)) || (rz.length > 0 && !rz.includes('distanz') && !rz.includes('asynchron') && !rz.includes('digital')))) n++;
    if (a.raum === 'hoersaal' && rb.some((x) => x === 'bewegungsflaeche' || x === 'stellflaeche')) n++;
    if (given(a.bildungsstufe) && (b.ungeeignetBeiStufe || []).includes(String(a.bildungsstufe))) n++;
    if (b.termineMin != null && b.termineMin >= 2 && !given(a.termine) && typeof a.zeitMin === 'number' && a.zeitMin <= 120) n++;
    return n;
  }



  /**
   * A movement or practice method that needs what a classroom does not offer (a gym, special equipment): named in a
   * lesson without a stated room and without a movement goal, it is taken for an everyday word, not a wish.
   */
  const nurSonderraum = (b: Baustein) => {
    const klassenraum = raumBietet(data, 'klassenraum');
    return (b.aufgabe || []).includes('psychomotorik') && (b.raumbedarf || []).some((x) => !klassenraum.has(x));
  };

  /** Properties the lesson's room offers beyond a classroom (movement area, special equipment, a place outside). */
  const raumBesonders = () => {
    const klassenraum = raumBietet(data, 'klassenraum');
    return [...currentSituation.bietet].filter((x) => !klassenraum.has(x));
  };
  /** The room offers properties a classroom lacks, and the method needs none of them. */
  const raumUngenutzt = (b: Baustein) => {
    const besonders = raumBesonders();
    return besonders.length > 0 && !(b.raumbedarf || []).some((x) => besonders.includes(x));
  };
  /** Movement or hands-on method: carries the knowledge type psychomotorik or works enactively. */
  const praxisMethode = (b: Baustein) => wissensartenVon(b).includes('psychomotorik') || (b.repraesentation || []).includes('enaktiv');

  function rankOf(
    b: Baustein,
    a: MatchRequest,
    wantedFunctions: string[],
    extra = 0,
    maxStepMin?: number,
    varietyPenalty = 0,
    hardCapMin?: number
  ): Ranked {
    const misses = (wanted: string[], has: string[] | undefined) =>
      wanted.length === 0 || wanted.some((code) => (has || []).includes(code)) ? 0 : 1;
    const wantedGuidance = list(a.anleitung);
    const wantedRange = list(a.reichweite);
    const softFilterMisses =
      misses(wantedGuidance, b.anleitung) +
      (wantedGuidance.includes('explizit') && (b.interaktion || []).includes('kleingruppe-unstrukturiert') ? 1 : 0) +
      misses(list(a.interaktion), b.interaktion) +
      misses(list(a.engagement), b.engagement) +
      (wantedRange.length === 0 || wantedRange.includes(b.reichweite) ? 0 : 1);
    // A named method counts as a wish at the step reserved for it (or anywhere when no step is reserved).
    const genanntHier =
      currentMentions.has(b.kennung) && (!currentAnchorStep.has(b.kennung) || currentAnchorStep.get(b.kennung) === currentStepIndex);
    // Accompanying goal (Paket D): orders nearly equivalent methods only, never a hard tier.
    const begleitziel = list(a.begleitziel).some((z) => traegtBegleitziel(b, z));
    return {
      b,
      ...(begleitziel ? { vorn: true } : {}),
      // Hard tiers: reaching the step target / reuse, fit warnings, negative evidence, domain mismatch.
      // Last tier: the method's minimum duration does not fit into what is left of the lesson.
      hard: [
        extra + (kreativFremd(b, genanntHier) ? 2 : 0),
        // The request rules out the only interaction form the method has ("keine Gruppenarbeit").
        verneint(b) ? 1 : 0,
        // Runde 2, Vorschlag 2: a creativity technique outside a problem-solving or design chain comes after methods
        // with a fit warning (in primary school the forschend methods warn, the techniques did not and filled the step).
        // In a problem-solving step, a method that does not fit the step's share of the time is no better than such a
        // technique (the later tiers and the soft score decide between them).
        // Purely taxonomy-driven hard tier (raumzeit, raumbedarf vs room, fachbereich)
        !genanntHier ? taxonomieKonflikt(b, a) : 0,
        kreativFremd(b, genanntHier)
          ? 2
          : kreativNichtHier() &&
            wantedFunctions.includes('problemloesen') &&
            ((hardCapMin != null && b.dauerMin > hardCapMin) || (maxStepMin != null && b.dauerMin > maxStepMin + 5))
            ? 1
            : 0,
        // Runde 2, Vorschlag 5: in grade 1 or 2 without a writing goal, a method that asks learners to write comes after
        // methods with a fit warning.
        currentSchreibanfang && !genanntHier && (b.schriftbedarf || []).includes('schreibt') ? 1 : 0,
        // Warnings of fit rules and suitability, one tier for all (W9, also "ungeeignet im Fach"). A method the teacher
        // named comes before warnings (genannter-wunsch-bleibt): it keeps its warning but is not moved back by it.
        // A rule marked keinTausch warns only (schrift-niedriges-sprachniveau: help for the language, no other method).
        // An AI method the request does not ask for as a tool counts like a fit warning (test 300, KI as topic).
        !genanntHier && warnt(b, a) ? 1 : 0,
        hasNegativeEvidence(b) ? 1 : 0,
        // A method the teacher named is a wish: its domain does not demote it.
        (currentMentions.has(b.kennung) ? 0 : domainPenalty(b)) ||
        // A room need the room does not offer: excludes when the room is stated (rahmen), orders when it is assumed.
        // An assumed room never takes a named method away (genannter-wunsch-bleibt). Main name and synonym count alike
        // ("Schülerexperimente" names experiment): synonyms that may be everyday words are dropped by the mention filter.
        (raumFehlt(b, currentSituation).length && (currentSituation.raumGenannt || !currentMentions.has(b.kennung)) ? 1 : 0),
        // Graded: when nothing fits the rest of the lesson, the method that overshoots least comes first.
        hardCapMin != null && b.dauerMin > hardCapMin ? Math.ceil((b.dauerMin - hardCapMin) / 5) : 0,
        // Unasked tech (internet/AI/devices) comes after time-fitting analog methods.
        !genanntHier && needsUnaskedTech(b) ? 1 : 0,
        // At the first main step without a method of the outside order (learning action), such a method comes first
        // among those equal in all tiers above.
        // A whole arrangement (reichweite r3, e.g. Stationenlernen) is no phase to be pulled in this way.
        currentBevorzugtOffen && (bevorzugtRang(a, b.kennung) === 0 || (rang.get(b.reichweite) ?? 0) > 2 || fachfremd(b) || handlungFremd(b) === 'fremd') ? 1 : 0,
        // Test 300: a step that names its typical methods (experiment, speaking) takes one of them before other methods
        // that fit equally; a named method is a wish.
        // Graded by the order of the list: the first typical method comes before the later ones.
        currentStepMethoden.size && !genanntHier ? stepMethodenRang(b.kennung) : 0
      ],
      soft: softScore({
        ansatzMiss: !currentGuessedAnsatz && misses(list(a.ansatz), b.ansatz) === 1,
        softFilterMisses: softFilterMisses + (currentGuessedAnsatz ? misses(list(a.ansatz), b.ansatz) * 0.5 : 0),
        variety: varietyPenalty,
        overBudgetMin: maxStepMin != null ? b.dauerMin - maxStepMin : 0,
        underBudgetMin: maxStepMin != null ? maxStepMin - b.dauerMax : 0,
        techUnasked: needsUnaskedTech(b),
        fachbereich: !currentArea
          ? 'neutral'
          : areaFits(b)
            ? 'passt'
            : !b.fachbereich || b.fachbereich.includes('uebergreifend')
              ? 'neutral'
              : 'fremd',
        textRelevance: currentSemanticScores.get(b.kennung) ?? 0,
        // A typical method of the chain step (experiment, speaking) has its occasion in the step.
        spezialisiertOhneAnlass: Boolean(b.spezialisiert) && !genanntHier && !currentStepMethoden.has(b.kennung),
        evidence: rankingGrade(b.evidenz),
        draft: b.status !== 'kuratiert',
        functionPosition: wantedFunctions.length
          ? wantedFunctions.indexOf(b.lernfunktion[0]) + 1 || wantedFunctions.length + 1
          : 0,
        vorbereitungMin: b.vorbereitungMin,
        // Room need orders: in a room that offers more than a classroom, a method that uses it comes first.
        // In a bound step the knowledge type decides (Bindung); the room orders the other steps and single phases.
        raumUngenutzt: !currentStepGebunden && raumUngenutzt(b) ? (currentStepRole === 'haupt' ? 'haupt' : 'rand') : undefined,
        // Kept from praxisFremd (Abbau Zeile 2): in such a room a main step prefers movement or hands-on work, also when bound,
        // because a room need does not tell a demonstration from a talk (r2-x-draussen-45, n04).
        // A single phase (no chain step) counts like a main step.
        ohnePraxisImHauptschritt: (currentStepRole === 'haupt' || currentStepIndex < 0) && raumBesonders().length > 0 && !praxisMethode(b),
        // A named method gets its bonus at the step reserved for it, not at an earlier step it could also serve.
        mentioned: genanntHier,
        begleitziel,
        // A method of another subject area is no near equivalent: the outside order does not lift it over the subject's own
        // methods (WLO-Realtest 2026-12-11: Freihandexperiment opened politics lessons).
        // Nor where the method does nothing the step asks of the learners (Schrittpassung 2026-12-12).
        bevorzugt: fachfremd(b) || handlungFremd(b) === 'fremd' ? 0 : bevorzugtRang(a, b.kennung),
        // What the step asks the learners to do (Schrittpassung): a named or typical method of the step is exempt.
        handlungFremd: !genanntHier && !currentStepMethoden.has(b.kennung) ? handlungFremd(b) : undefined,
        aufgabentypFremd: !genanntHier && !currentStepMethoden.has(b.kennung) && aufgabentypFremd(b),
        taxonomiePassung: taxonomieSoftScore(b, a)
      })
    };
  }

  /**
   * Evaluates the 7 previously unused taxonomy dimensions as calibrated soft-ranking signals (negative = better fit):
   * 1) weltbezug (gegenstand/selbst/andere/gesellschaft)
   * 2) repraesentation / FMT 3.0 F24 (enaktiv/ikonisch/symbolisch, incl. vision & ohneSchrift accessibility)
   * 3) feedback / FMT 3.0 F31/F33 (peer, selbstkontrolle, unmittelbar, formativ)
   * 4) steuerung / FMT 3.0 F17 (organisation/lernweg vs. structure/autonomy needs)
   * 5) sequenz (instruktion-vor-problem / problem-vor-instruktion / verschachtelt / verteilt)
   * 6) rolle / FMT 3.0 F16 (moderator / coach / instrukteur)
   * 7) aufgabe / FMT 3.0 F10/F48 (AFB level vs. educational stage & fall/authentisch/simulation context)
   */
  /**
   * Ein ausdrücklich genanntes Merkmal (weltbezug, repraesentation, feedback, sequenz, rolle): Treffer und Fehlen
   * zusammen wiegen mehr als der Abstand Entwurf zu kuratiert (SOFT_WEIGHTS.draft) plus Gleichwertigkeitstoleranz,
   * sonst verdrängte eine kuratierte Methode ohne das genannte Merkmal einen passenden Entwurf (1,0 + 0,8 > 1,2 + 0,25 + Evidenzabstand).
   */
  const GENANNT_PASST = 1.5;
  const GENANNT_FEHLT = 1.0;
  function taxonomieSoftScore(b: Baustein, a: MatchRequest): number {
    let delta = 0;
    const raw = fold(currentRawText || '');
    const wb = b.weltbezug || [];
    const rep = b.repraesentation || [];
    const fb = b.feedback || [];
    const seq = b.sequenz || [];
    const rol = b.rolle || [];
    const auf = b.aufgabe || [];
    const st = b.steuerung;

    // 1. weltbezug (explicit request field or contextual cues)
    const reqWb = list(a.weltbezug);
    if (reqWb.length) {
      delta += reqWb.some((x) => wb.includes(x)) ? -GENANNT_PASST : GENANNT_FEHLT;
    } else if (raw) {
      if (/\b(?:empathie|gefuhl\w*|identitat|selbsteinschatz\w*|prufungsangst|eigene[rn]?\s+lernweg)\b/.test(raw) && wb.includes('selbst')) {
        delta -= 0.45;
      }
      if (/\b(?:streit\s+schlichten|konflikt\w*|teamarbeit|perspektivwechsel|gesprachsfuhrung|kommunikation)\b/.test(raw) && wb.includes('andere')) {
        delta -= 0.45;
      }
      if (/\b(?:demokratie|gesellschaft\w*|politik|nachhaltig\w*|ethik|menschenrecht\w*)\b/.test(raw) && wb.includes('gesellschaft')) {
        delta -= 0.35;
      }
    }

    // 2. repraesentation / F24 (explicit field, sensory inclusion, ohneSchrift, hands-on/visual cues)
    const reqRep = list(a.repraesentation);
    if (reqRep.length) {
      delta += reqRep.some((x) => rep.includes(x)) ? -GENANNT_PASST : GENANNT_FEHLT;
    }
    const hatSehbedarf = Boolean(raw) && /\b(?:blind\w*|sehbehindert\w*|sehbeeintracht\w*|braille|tastbar\w*)\b/.test(raw);
    if (hatSehbedarf) {
      const reinVisuell = (rep.length > 0 && rep.every((x) => x === 'ikonisch')) || b.kennung === 'stummer-impuls';
      if (reinVisuell) delta += 2.5;
      else if (rep.includes('enaktiv')) delta -= 0.5;
    }
    const ohneSchriftList = list(a.ohneSchrift);
    if (ohneSchriftList.length && (rep.includes('enaktiv') || rep.includes('ikonisch'))) {
      delta -= 0.5;
    }
    if (raw && !reqRep.length && !hatSehbedarf) {
      if (/\b(?:haptisch\w*|tastbar\w*|bauen|basteln|kneten|topfern|modell\s+bauen|experiment\w*|material\w*\s+nutzen)\b/.test(raw) && rep.includes('enaktiv')) {
        delta -= 0.45;
      }
      if (/\b(?:visuell\w*|skizz\w*|diagramm\w*|schaubild\w*|veranschaulich\w*|bildanalyse)\b/.test(raw) && rep.includes('ikonisch')) {
        delta -= 0.45;
      }
    }

    // 3. feedback / F31/F33
    const reqFb = list(a.feedback);
    if (reqFb.length) {
      delta += reqFb.some((x) => fb.includes(x)) ? -GENANNT_PASST : GENANNT_FEHLT;
    } else if (raw) {
      if (/\b(?:peer-?feedback|peer-?review|gegenseitig\w*\s+(?:ruckmeldung|feedback|helfen|korrigier\w*))\b/.test(raw) && fb.includes('peer')) {
        delta -= 0.55;
      }
      if (/\b(?:selbstkontrolle|selbst\s+uberpruf\w*|musterlosung|selbsttest)\b/.test(raw) && fb.includes('selbstkontrolle')) {
        delta -= 0.55;
      }
      if (/\b(?:unmittelbar\w*|sofortig\w*)\s+(?:ruckmeldung|feedback)\b/.test(raw) && fb.includes('unmittelbar')) {
        delta -= 0.4;
      }
    }

    // 4. steuerung / F17 (organisation & lernweg vs. structure/autonomy cues)
    if (st) {
      const anl = list(a.anleitung);
      const brauchtStruktur = anl.includes('explizit') || (Boolean(raw) && /\b(?:unruhig\w*\s+klasse|klare\s+struktur|adhs|starke\s+fuhrung|feste\s+regeln)\b/.test(raw));
      const willOffen = anl.includes('offen') || (Boolean(raw) && /\b(?:selbststandig\w*|eigenverantwortlich\w*|wahlfreiheit|freiarbeit|offenes\s+lernen)\b/.test(raw));
      if (brauchtStruktur && !willOffen) {
        if (st.organisation === 'lehrkraft') delta -= 0.4;
        else if (st.organisation === 'lernende') delta += 0.8;
      } else if (willOffen && !brauchtStruktur) {
        if (st.lernweg === 'lernende' || st.lernweg === 'geteilt') delta -= 0.45;
      }
    }

    // 5. sequenz (explicit field or prior-knowledge / exam-prep alignment)
    const reqSeq = list(a.sequenz);
    if (reqSeq.length) {
      delta += reqSeq.some((x) => seq.includes(x)) ? -GENANNT_PASST : GENANNT_FEHLT;
    } else {
      if (a.vorwissen === 'gering' && seq.includes('instruktion-vor-problem')) delta -= 0.4;
      if ((a.vorwissen === 'hoch' || (Boolean(raw) && /\b(?:erst\s+selbst|problem\s+zuerst)\b/.test(raw))) && seq.includes('problem-vor-instruktion')) {
        delta -= 0.5;
      }
      if (raw && /\b(?:wiederhol\w*\s+vor|klassenarbeit|prufungsvorbereit\w*|klausurvorbereit\w*|abiturvorbereit\w*)\b/.test(raw) && (seq.includes('verschachtelt') || seq.includes('verteilt'))) {
        delta -= 0.45;
      }
    }

    // 6. rolle / F16
    const reqRol = list(a.rolle);
    if (reqRol.length) {
      delta += reqRol.some((x) => rol.includes(x)) ? -GENANNT_PASST : GENANNT_FEHLT;
    } else if (raw) {
      if (/\b(?:workshop|seminar|debatte|stuhlkreis|retrospektive|moderation)\b/.test(raw) && rol.includes('moderator')) {
        delta -= 0.3;
      }
      if (/\b(?:projekt\w*|werkstatt|freiarbeit|coaching|lernbegleit\w*)\b/.test(raw) && rol.includes('coach')) {
        delta -= 0.3;
      }
    }

    // 7. aufgabe / F10 & F48 (AFB level vs. educational stage, complexity/structure, domain-specific level systems & fall/authentisch/simulation context)
    if (a.bildungsstufe === 'primar' && auf.includes('afb3') && !auf.includes('afb1') && !auf.includes('afb2')) {
      delta += 1.2;
    } else if ((a.bildungsstufe === 'sek2' || a.bildungsstufe === 'hochschule') && currentStepRole === 'haupt' && (auf.includes('afb2') || auf.includes('afb3'))) {
      delta -= 0.25;
    }
    if (a.komplexitaet === 'hoch' && (auf.includes('schlecht-strukturiert') || auf.includes('metakognitiv'))) {
      delta -= 0.3;
    } else if (a.komplexitaet === 'niedrig' && auf.includes('wohlstrukturiert')) {
      delta -= 0.3;
    }
    if (a.niveau?.system === 'affektiv_krathwohl' && auf.includes('einstellungen')) {
      delta -= 0.45;
    }
    if (
      a.niveau?.system &&
      /^(?:psychomotorisch_|motorik_)/.test(a.niveau.system) &&
      (auf.includes('psychomotorik') || rep.includes('enaktiv'))
    ) {
      delta -= 0.45;
    }
    if (raw && /\b(?:fallbeispiel|fallstudie|fallbesprechung|praxisfall|patient\w*|kund\w*gesprach|alltagssituation|simulation)\b/.test(raw)) {
      if (auf.includes('fall') || auf.includes('authentisch') || auf.includes('simulation')) {
        delta -= 0.55;
      }
    }

    // 8. lernzielniveau & niveau tuple (Entwurf 2026-12-04: 3-stage anspruchsband, asymmetric "höher geht nach unten",
    //    never excludes; abgeleitete Stufen wirken erst nach Bestätigung).
    const bloom = b.lernzielniveau || [];
    const reqBloom = list(a.lernzielniveau);
    let zielBaender: Anspruchsband[] = [];
    if (a.niveau && a.niveau.herkunft !== 'abgeleitet') {
      zielBaender = [...anspruchsbandAusNiveau(a.niveau)];
    } else if (reqBloom.length) {
      const bandSet = new Set<Anspruchsband>();
      for (const st of reqBloom) {
        for (const band of anspruchsbandAusNiveau({ system: 'bloom_revidiert', stufe: st })) bandSet.add(band);
      }
      zielBaender = [...bandSet];
    }
    if (zielBaender.length) {
      const mMax = methodenMaxBand(b.aufgabe, bloom);
      delta += bandPassungScore(zielBaender, mMax).delta;
    }
    if (reqBloom.length && bloom.length) {
      delta += reqBloom.some((x) => bloom.includes(x)) ? -0.35 : 0.25;
    } else if (raw && bloom.length && !zielBaender.length) {
      if (/\b(?:analysier\w*|untersuch\w*|strukturier\w*|vergleich\w*|zerleg\w*)\b/.test(raw) && bloom.includes('analysieren')) delta -= 0.35;
      if (/\b(?:bewert\w*|beurteil\w*|kritisier\w*|abwag\w*|stellung\s+bezieh\w*)\b/.test(raw) && bloom.includes('bewerten')) delta -= 0.35;
      if (/\b(?:erschaff\w*|entwerf\w*|entwickel\w*|gestalt\w*|komponier\w*|produzier\w*)\b/.test(raw) && bloom.includes('erschaffen')) delta -= 0.35;
      if (/\b(?:auswendig|reproduzier\w*|abruf\w*|einprag\w*)\b/.test(raw) && bloom.includes('erinnern')) delta -= 0.35;
    }

    // 9. dqr / eqr: seit FMT 4.0 keine Methodeneigenschaft mehr (Konstruktfehler). Ein genanntes DQR-Niveau
    //    bleibt Kontext der Anfrage (a.dqr) und wirkt nicht auf die Methodenwahl.

    // 10. adaptivitaet (Binnendifferenzierung / UDL / Heterogenität / Inklusion)
    const adap = b.adaptivitaet || [];
    if (adap.length) {
      const brauchtDiff =
        a.sprachniveau === 'gering' ||
        ohneSchriftList.length > 0 ||
        (Array.isArray(a.teilgruppen) && a.teilgruppen.length > 0) ||
        (Boolean(raw) &&
          /\b(?:heterogen\w*|inklusi\w*|differenzier\w*|leistungsstark\w*|leistungsschwach\w*|forderbedarf\w*|mehrsprachig\w*|daz|lerntempo|bilingual\w*|unterschiedlich\w*\s+(?:niveau|tempo|leistungsstand))\b/.test(
            raw
          ));
      if (brauchtDiff) {
        if (adap.includes('udl')) delta -= 0.5;
        else if (adap.some((x) => x.startsWith('diff-') || x === 'mikro')) delta -= 0.4;
        else if (adap.length === 1 && adap[0] === 'uniform') delta += 0.3;
      }
    }

    // 11. teamMin / teamMax Passung (kooperative Teamgröße vs. Gruppengröße)
    if (given(a.gruppe) && b.teamMin != null && b.teamMax != null) {
      const g = Number(a.gruppe);
      if (g >= b.teamMin && g <= b.teamMax) {
        delta -= 0.15;
      } else if (g >= b.teamMin * 2) {
        // Check whether the group can be partitioned into teams of size [teamMin..teamMax]
        const minTeams = Math.ceil(g / b.teamMax);
        const maxTeams = Math.floor(g / b.teamMin);
        if (minTeams > maxTeams) delta += 0.2;
      }
    }

    // Deckelung gegen Doppelgewichtung korrelierter Soft-Signale (Ausnahme: Sehbehinderung +2.5 bleibt voll wirksam)
    const clamped = hatSehbedarf ? Math.max(-2.0, Math.min(3.5, delta)) : Math.max(-1.8, Math.min(2.2, delta));
    return Math.round(clamped * 100) / 100;
  }

  /** Creativity technique for problem solving (approach kreativ and learning function problemloesen). */
  const kreativTechnik = (b: Baustein) => (b.ansatz || []).includes('kreativ') && b.lernfunktion.includes('problemloesen');
  /** Explicit ideation/creativity/design signal in the request or text (Ideation-Gate). */
  const hatIdeenSignal = () => {
    const raw = fold(currentRawText || '');
    return Boolean(raw) && /\b(?:ideen\s+(?:sammeln|finden|entwickeln|generier\w*)|ideenfindung|brainstorming|kreativ\w*|design\s+thinking|innovativ\w*|losungsideen|entwerf\w*)\b/.test(raw);
  };
  /**
   * Runde 2, Vorschlag 2 + Ideation-Gate: creativity techniques (Bisoziation, Osborn, Provokation, Synektik,
   * Methode 66, Reverse Brainstorming) belong only to design/ideation tasks — NOT to investigative/empirical
   * or diagnostic problem solving (e.g. physics density experiment or clinical POL) unless ideation is asked for.
   */
  const kreativNichtHier = () => {
    if (currentStepIndex < 0) return false;
    if (!currentKetteZielarten.some((z) => z === 'problemloesen' || z === 'gestalten' || z === 'handlung')) return true;
    // Inside problemloesen (without gestalten), require an explicit ideation/creativity signal
    if (currentKetteZielarten.includes('problemloesen') && !currentKetteZielarten.includes('gestalten') && !hatIdeenSignal()) {
      return true;
    }
    return false;
  };
  const kreativFremd = (b: Baustein, genannt: boolean) => !genannt && kreativTechnik(b) && kreativNichtHier();

  /** Place of the method in the outside order (1 = first, falling to 0 at the end; 0 when not listed). */
  /** The method belongs to other subject areas than the request's (neither its own nor cross-subject). */
  function fachfremd(b: Baustein): boolean {
    return Boolean(currentArea) && Boolean(b.fachbereich?.length) && !areaFits(b) && !b.fachbereich!.includes('uebergreifend');
  }

  function bevorzugtRang(a: MatchRequest, kennung: string): number {
    const liste = list(a.bevorzugt);
    const i = liste.indexOf(kennung);
    return i < 0 ? 0 : 1 - i / Math.max(liste.length, 1);
  }

  /** Text of a rule message for the text lists: the message plus its source in brackets. */
  const alsText = (m: Regelmeldung) => (m.quelle ? `${m.text} (${m.quelle})` : m.text);
  /** Warnings of a proposal: as text (warnungen) and as rule messages (regelmeldungen, only when there are any). */
  const mitMeldungen = (meldungen: Regelmeldung[]) => ({
    warnungen: meldungen.map(alsText),
    ...(meldungen.length ? { regelmeldungen: meldungen } : {})
  });

  const describe = (b: Baustein, a: MatchRequest, wanted: string[]): PhaseProposal => {
    const g = bestGrade(b);
    const reasons: string[] = [];
    const hit = b.lernfunktion.filter((f) => wanted.includes(f));
    if (hit.length) reasons.push('Lernfunktion: ' + hit.map((f) => label('lernfunktion', f)).join(', '));
    if ((b.nachbedingung || []).length) reasons.push('liefert: ' + states(b.nachbedingung).join(', '));
    if (currentMentions.has(b.kennung)) reasons.unshift('im Text genannt');
    reasons.push(g ? `Evidenzgrad ${g}` : 'ohne Wirksamkeitsbeleg');
    return {
      baustein: b.kennung,
      name: b.name,
      reichweite: b.reichweite,
      dauerMin: b.dauerMin,
      dauerMax: b.dauerMax,
      setztVoraus: states(b.vorbedingung),
      liefert: states(b.nachbedingung),
      evidenzgrad: g,
      ...mitMeldungen(passung(b, a)),
      gruende: reasons,
      ...(currentMentions.has(b.kennung) ? { genannt: true } : {})
    };
  };

  /**
   * `soft` names criteria that were only inferred from free text (topic words, semantic guess).
   * They still order the proposals but must not remove candidates.
   */
  function phase(
    a: MatchRequest,
    soft: { zielart?: boolean; lernfunktion?: boolean } = {}
  ): Omit<PhaseMatchResult, 'kriterien' | 'erkannt' | 'offen'> {
    const fn = list(a.lernfunktion);
    const filterFn = soft.lernfunktion ? [] : fn;
    const want = list(a.liefert);
    const art = soft.zielart ? [] : list(a.zielart).flatMap(wissensartenDerZielart);
    const have = a.vorhanden !== undefined ? closure(list(a.vorhanden)) : null;
    const out = {
      funktion: 0,
      rahmen: [] as Array<{ baustein: string; name: string; grund: string; merkmal?: string }>,
      anschluss: [] as Array<{ baustein: string; name: string; grund: string }>
    };
    const hits: Ranked[] = [];

    methoden.forEach((b) => {
      const gives = closure(b.nachbedingung || []);
      if (
        (filterFn.length && !filterFn.some((f) => b.lernfunktion.includes(f))) ||
        (want.length && !want.every((z) => gives.has(z))) ||
        (art.length && !art.some((z) => (b.aufgabe || []).includes(z)))
      ) {
        out.funktion++;
        return;
      }
      const luecke = rahmenLuecke(b, a);
      if (luecke) {
        out.rahmen.push({ baustein: b.kennung, name: b.name, grund: luecke.grund, merkmal: luecke.merkmal });
        return;
      }
      if (have) {
        const miss = (b.vorbedingung || []).filter((z) => !have.has(z));
        if (miss.length) {
          out.anschluss.push({ baustein: b.kennung, name: b.name, grund: 'setzt voraus: ' + states(miss).join(', ') });
          return;
        }
      }
      hits.push(rankOf(b, a, fn));
    });

    const ordered = order(hits, 0);
    const n = methoden.length;
    return {
      modus: 'phase',
      vorschlaege: ordered.map((b) => describe(b, a, fn)),
      ausgeschlossen: out,
      zaehler: {
        katalog: n,
        nachFunktion: n - out.funktion,
        nachRahmen: n - out.funktion - out.rahmen.length,
        nachAnschluss: hits.length,
        mitWarnung: hits.filter((h) => h.hard[2]).length
      }
    };
  }

  const OPENING_TOLERANCE = 1.5;
  /** Up to this budget an opening or closing step keeps its own time share (Ablaufprüfung, 2026-12-04). */
  const RAND_EIGEN_BIS_MIN = 120;
  /** From this budget on the hard budget clamp fits a plan into the lesson time (never below a method's minimum). */
  const KLEMME_AB_MIN = 25;
  /** Large forms proposed next to a plan. */
  const GROSSFORMEN_ANZAHL = 3;
  const midDuration = (b: Baustein) =>
    Math.max(b.dauerMin, Math.min(b.dauerMax, Math.round((b.dauerMin + b.dauerMax) / 2 / 5) * 5));
  const clone = <T>(o: T): T => JSON.parse(JSON.stringify(o)) as T;
  const slotSum = (n: EinsatzNode) => (n.belegung || []).reduce((s, x) => s + ((x.inhalt as EinsatzNode).dauerMin || 0), 0);
  /**
   * Least time a node can take without cutting any method below its minimum duration (decision 3, Jan, 2026-12-07):
   * a method with slots takes at least what its fillings take at their minimum.
   */
  const mindestDauer = (n: ArrangementNode): number => {
    if (n.typ === 'Einsatz') {
      const inner = (n.belegung || []).reduce((s, x) => s + mindestDauer(x.inhalt), 0);
      return Math.max(blocks.get(n.baustein)?.dauerMin ?? 0, inner);
    }
    if (n.typ === 'Wiederkehr') return n.ausserhalbBudget ? 0 : (n.dauerMin || 0) * (n.anzahl || 1);
    if (n.typ === 'Sequenz') return n.teile.reduce((s, t) => s + mindestDauer(t), 0);
    if (n.typ === 'Parallel') return mindestDauer(n.haupt);
    return 0;
  };

  /**
   * A method the data mark as unsuitable for the recognised stage is not planned unless the teacher names it; the step
   * stays open instead (Kettenfix 2026-12-16: stage-bound new methods filled steps a suitable method could not reach).
   */
  const stufeAusgeschlossen = (b: Baustein, a: MatchRequest) =>
    (currentStepNurTypisch && !currentStepMethoden.has(b.kennung) && !currentMentions.has(b.kennung)) ||
    given(a.bildungsstufe) && (b.ungeeignetBeiStufe || []).includes(String(a.bildungsstufe)) && !currentMentions.has(b.kennung);

  function candidates(
    functions: string[],
    maxRang: number,
    a: MatchRequest,
    used: Set<string> | null,
    target?: string,
    maxStepMin?: number,
    varietyPenaltyFn?: (b: Baustein) => number,
    hardCapMin?: number,
    schritt?: Pick<KettenSchritt, 'rolle' | 'wissensart' | 'funktion'>
  ): Baustein[] {
    const opening = currentStepRole === 'rand' && currentStepIndex === 0;
    const rankedAll = methoden
      .filter(
        (b) =>
          (rang.get(b.reichweite) ?? 0) <= maxRang &&
          b.lernfunktion.some((f) => functions.includes(f)) &&
          (!schritt || traegt(b, schritt)) &&
          !rahmen(b, a) &&
          !stufeAusgeschlossen(b, a)
      )
      .map((b) => {
        const reaches = !target || closure(b.nachbedingung || []).has(target);
        return rankOf(
          b,
          a,
          functions,
          (reaches ? 0 : 2) + (used && used.has(b.kennung) ? 1 : 0),
          maxStepMin,
          varietyPenaltyFn ? varietyPenaltyFn(b) : 0,
          hardCapMin
        );
      });
    // A graded test as the lesson: checks that can fill the step's main share come first.
    const ranked =
      currentStepRole === 'pruefung' && currentPruefMindestMin > 0
        ? rankedAll.map((x) => ({ ...x, hard: [x.b.dauerMax >= currentPruefMindestMin ? 0 : 1, ...x.hard] }))
        : rankedAll;
    // Openings are interchangeable within a wider margin: the topic decides among those that fit the opening's time,
    // so the same few do not open every lesson and a long opener does not take time from the main phases.
    // A check that opens the lesson is no exit ticket.
    if (currentStepRole === 'pruefung' && currentStepIndex === 0) {
      return order(ranked.map((x) => ({ ...x, hard: [...x.hard, /^exit-|ausstieg/.test(x.b.kennung) ? 1 : 0] })));
    }
    if (!opening) return order(ranked);
    const fitsTime = (b: Baustein) => maxStepMin == null || b.dauerMin <= maxStepMin;
    // The wider margin must not let a seated opener that ignores the room (a talk in the gym) past one that uses the room
    // or gets learners on their feet (movement, hands-on work, or a need for standing or moving space).
    const sitzendImRaum = (b: Baustein) =>
      raumUngenutzt(b) && !praxisMethode(b) && !(b.raumbedarf || []).some((x) => x === 'stellflaeche' || x === 'bewegungsflaeche');
    // Nor may it lift an opener of another subject (a rhythm warm-up from music in an Excel course) past the subject's own
    // or cross-subject ones.
    const fremdesFach = (b: Baustein) => Boolean(currentArea) && Boolean(b.fachbereich?.length) && !areaFits(b) && !b.fachbereich!.includes('uebergreifend');
    return order(
      ranked.map((x) => ({ ...x, hard: [...x.hard, fitsTime(x.b) ? 0 : 1, fremdesFach(x.b) ? 1 : 0, sitzendImRaum(x.b) ? 1 : 0] })),
      OPENING_TOLERANCE
    );
  }

  type PlanStep = Funktionskette['schritte'][number] & { pruefung?: boolean; zusatz?: boolean; hauptanteil?: boolean };

  /** Binding of the knowledge type: in main and securing steps only methods that carry the step's knowledge type. */
  const traegt = (b: Baustein, schritt: Pick<KettenSchritt, 'rolle' | 'wissensart' | 'funktion'>) =>
    traegtWissensart(b, schritt, schrittwahl.reflexionMetakognitiv);
  const gebunden = (schritt: Pick<KettenSchritt, 'rolle' | 'wissensart'>) =>
    (schritt.rolle === 'haupt' || schritt.rolle === 'sicherung') && Boolean(schritt.wissensart?.length);
  const wissensartLabel = (codes: string[]) => codes.map((c) => label('aufgabenstruktur', c)).join(' oder ');

  /**
   * Chain steps for this request. A requested check (liefert: lernstand-diagnostiziert) uses the chain's own
   * check step or gets an added step before the closing reflection.
   */
  /** The text puts the check before the rest of the lesson. */
  const checkFirst = (folded: string) => {
    const text = withoutNegated(folded);
    const m = LEISTUNGSKONTROLLE.exec(text);
    if (!m) return false;
    const before = text.slice(Math.max(0, m.index - 40), m.index);
    const after = text.slice(m.index + m[0].length, m.index + m[0].length + 40);
    // "am Ende ein Test, danach Hausaufgaben" or "Test zu Beginn der nächsten Stunde ankündigen" keep the check at the end.
    if (/\b(?:am\s+ende|zum\s+(?:schluss|abschluss)|am\s+schluss|abschliessend|schliesslich)\b/.test(before + ' ' + after)) return false;
    if (/\b(?:nachste\w*|kommende\w*)\s+(?:stunde|woche)|\bankundig/.test(after)) return false;
    const opener = /\b(?:zu\s+beginn|am\s+anfang|zum\s+(?:einstieg|start|stundenbeginn)|zuerst)\s+(?:(?:ein|eine|einen|einer|kurz\w*|schriftlich\w*|mundlich\w*)\s+){0,2}$/;
    const thenRest = /^\s*,?\s*(?:und\s+)?(?:danach|anschliessend|im\s+anschluss|dann)\b/;
    return opener.test(before) || thenRest.test(after);
  };

  /** Verbs of learning something in the lesson; a graded test without them is the lesson itself. */
  const LERNVERB = /\b(?:ub(?:en|t|ung\w*)|einuben|einfuhr\w*|erarbeit\w*|wiederhol\w*|lernen|erklar\w*|entdeck\w*|vertief\w*|festig\w*)\b/;
  /** A graded check in this lesson and no learning verb ("Test mit Note", "Klassenarbeit, benotet"): the test is the lesson. */
  const benoteterTestAlsStunde = (a: MatchRequest) =>
    a.bewertet === true && list(a.liefert).includes('lernstand-diagnostiziert') && !LERNVERB.test(withoutNegated(currentRawText));
  const NACHWEIS_ANNAHME = 'Nachweis „schriftlich“ angenommen, weil der Test benotet wird.';

  /** A check that opens a movement lesson still comes after the warm-up. */
  const firstAfterWarmUp = (kette: Funktionskette, steps: PlanStep[]) =>
    bewegungsKette(kette) && steps[0]?.rolle === 'rand' && steps[0].funktion.includes('orientierung') ? 1 : 0;

  function planSteps(kette: Funktionskette, a: MatchRequest): PlanStep[] {
    const zeit = given(a.zeitMin) ? Number(a.zeitMin) : null;
    // A short lesson leaves out the steps its chain marks as optional there (entfaelltBisMin), unless the request asks for
    // their learning state.
    let steps: PlanStep[] = kette.schritte
      .filter((st) => !(zeit != null && st.entfaelltBisMin != null && zeit <= st.entfaelltBisMin && !list(a.liefert).includes(st.ziel)))
      .map((st) => ({ ...st }));
    if (list(a.liefert).includes('lernstand-diagnostiziert')) {
      const own = steps.find((st) => st.ziel === 'lernstand-diagnostiziert');
      if (own) {
        own.pruefung = true;
        if (checkFirst(currentRawText)) {
          const rest = steps.filter((st) => st !== own);
          const at = firstAfterWarmUp(kette, rest);
          steps = [...rest.slice(0, at), own, ...rest.slice(at)];
        }
      } else {
        const check: PlanStep = {
          id: LEISTUNGSKONTROLLE_SCHRITT,
          label: 'Leistung oder Lernstand überprüfen',
          funktion: ['diagnose'],
          ziel: 'lernstand-diagnostiziert',
          rolle: 'haupt',
          zeitanteil: 20,
          pruefung: true,
          zusatz: true
        };
        const last = steps[steps.length - 1];
        const atEnd = last && last.rolle === 'rand' && last.funktion.includes('metakognition') ? steps.length - 1 : steps.length;
        // "Vokabeltest und danach neue Lektion" or "zu Beginn ein Test": the check opens the lesson.
        const at = checkFirst(currentRawText) ? firstAfterWarmUp(kette, steps) : atEnd;
        steps.splice(at, 0, check);
      }
      // A graded test is the lesson ("schriftlicher Test mit Note"): the check step holds the main share of the time.
      if (benoteterTestAlsStunde(a)) {
        const pruefSchritt = steps.find((st) => st.pruefung)!;
        const gewicht = (st: PlanStep) => (st.zeitanteil && st.zeitanteil > 0 ? st.zeitanteil : (FUNCTION_SHARE[st.funktion[0]] ?? 15));
        pruefSchritt.zeitanteil = steps.filter((st) => st !== pruefSchritt).reduce((sum, st) => sum + gewicht(st), 0);
        pruefSchritt.hauptanteil = true;
      }
    }
    return steps;
  }

  /**
   * Why a step stayed open: no method delivers its learning state (for the bound knowledge type) within the frame.
   * Names the needs that excluded the methods that would otherwise carry the step.
   */
  function offenGrund(step: PlanStep, a: MatchRequest): string {
    const zustand = label('lernzustand', step.ziel);
    const satz = gebunden(step)
      ? `Keine Methode im Katalog liefert ‚${zustand}‘ für ${wissensartLabel(step.wissensart!)} unter diesen Rahmenbedingungen.`
      : `Keine Methode im Katalog liefert ‚${zustand}‘ unter diesen Rahmenbedingungen.`;
    const gruende = new Map<string, number>();
    for (const b of methoden) {
      if ((rang.get(b.reichweite) ?? 0) > 3 || !closure(b.nachbedingung || []).has(step.ziel) || !traegt(b, step)) continue;
      const grund = rahmen(b, a);
      if (grund) gruende.set(grund, (gruende.get(grund) || 0) + 1);
    }
    if (!gruende.size) return satz;
    const haeufigste = [...gruende.entries()].sort((x, y) => y[1] - x[1]).slice(0, 3);
    return `${satz} Ausgeschlossen: ${haeufigste.map(([g, n]) => `${g} (${n} ${n === 1 ? 'Methode' : 'Methoden'})`).join('; ')}.`;
  }

  /**
   * Open step because the methods that would reach its target need more than the time left (decision 3). Other
   * candidates may have dropped out for other reasons, so the sentence speaks only of the suitable ones.
   */
  function zeitGrund(step: PlanStep): string {
    const zustand = label('lernzustand', step.ziel);
    return `Zeit reicht nicht: Die passenden Methoden, die ‚${zustand}‘ liefern, brauchen mehr Zeit, als nach den Mindestdauern der übrigen Schritte bleibt; keine Methode wird unter ihre Mindestdauer gekürzt.`;
  }

  type AblaufErgebnis = Omit<AblaufMatchResult, 'kriterien' | 'erkannt' | 'offen'> & { offen: string[] };
  /**
   * Decision 3 (Jan, 2026-12-07): no method is cut below its minimum duration. When a step stays open because every
   * method that reaches its target needs more time than is left, the plan is made again with that time reserved for the
   * step, so an earlier step takes a shorter method. The pass with fewer open steps wins (fewer open main steps on a tie,
   * else the earlier pass).
   */
  /**
   * What spoke for and against a method at the current chain step: the signals of rankOf that apply to it, in plain
   * words. Only tells what the ranking read; it decides nothing. Call it while the step's state (currentStep…) is set.
   */
  function gruendeFuer(b: Baustein, a: MatchRequest, step: PlanStep, nachweisPasst: boolean): Pick<MethodenBegruendung, 'dafuer' | 'dagegen'> {
    const dafuer: string[] = [];
    const dagegen: string[] = [];
    const genannt = currentMentions.has(b.kennung);
    const typisch = currentStepMethoden.has(b.kennung);
    const handlungen = (codes: string[] | undefined) =>
      (codes || []).filter((h) => currentStepHandlung.has(h)).map(handlungName);
    if (genannt) dafuer.push('im Text genannt');
    else if (currentHints.has(b.kennung)) dafuer.push(`ähnlicher Ausdruck im Text: „${currentHints.get(b.kennung)}“`);
    if (typisch) dafuer.push('typische Methode für diesen Schritt');
    if (closure(b.nachbedingung || []).has(step.ziel)) dafuer.push(`führt zum Ziel des Schritts: ${label('lernzustand', step.ziel)}`);
    else dagegen.push('führt selbst nicht zum Ziel des Schritts, das schon vorher erreicht ist');
    if (arbeitsSchritt()) {
      const kern = handlungen(b.handlung);
      if (kern.length) dafuer.push(`Lernende tun, was der Schritt verlangt: ${kern.join(', ')}`);
      if (!genannt && !typisch) {
        const h = handlungFremd(b);
        if (h === 'neben') dagegen.push('was der Schritt verlangt, tun die Lernenden hier nur nebenbei');
        if (!h && currentStepHandlung.size && !b.handlung?.length) dagegen.push('für die Methode ist keine Lernhandlung hinterlegt, die Passung zum Schritt blieb offen');
        if (h === 'fremd') dagegen.push('Lernende tun hier etwas anderes, als der Schritt verlangt');
        if (aufgabentypFremd(b)) dagegen.push('der Aufgabentyp ist ein anderer als im Schritt vorgesehen');
      }
    }
    const ansatz = list(a.ansatz);
    if (ansatz.length) {
      const treffer = ansatz.filter((x) => (b.ansatz || []).includes(x));
      if (treffer.length) dafuer.push(`passt zum Ansatz ${treffer.map((x) => label('ansatz', x)).join(', ')}`);
      else dagegen.push(`gehört nicht zum ${currentGuessedAnsatz ? 'vermuteten' : 'gewünschten'} Ansatz`);
    }
    if (currentArea && areaFits(b)) dafuer.push(`passt zum Fachbereich ${label('fachbereich', currentArea)}`);
    else if (fachfremd(b) && !genannt) dagegen.push('kommt aus einem anderen Fachbereich');
    if (!fachfremd(b) && handlungFremd(b) !== 'fremd' && bevorzugtRang(a, b.kennung) > 0) dafuer.push('passt zur Lernhandlung der Anfrage');
    if ((currentSemanticScores.get(b.kennung) ?? 0) > 0) dafuer.push('Beschreibung ähnelt dem Text');
    if (list(a.begleitziel).some((z) => traegtBegleitziel(b, z))) dafuer.push('trägt das Begleitziel');
    if (nachweisPasst) dafuer.push('liefert die gewünschte Form des Nachweises');
    const grad = rankingGrade(b.evidenz);
    if (grad) dafuer.push(`Evidenzgrad ${grad}`);
    if (hasNegativeEvidence(b)) dagegen.push('es gibt Belege gegen die Wirksamkeit');
    if (!genannt && passung(b, a).length) dagegen.push('eine Passungsregel warnt');
    return { dafuer, dagegen };
  }

  const istGrossform = (b: Baustein) => (rang.get(b.reichweite) ?? 0) >= 3;
  /** Mean contribution per feature among large forms and among all others, computed at the first plan with features. */
  const werteMittel = new Map<boolean, Record<string, number>>();
  /**
   * Lesson features under the names of the element features (elementgewichte.ts): stated request fields and merkmale,
   * otherwise what the reader read (merkmalsverteilung) with its probability.
   */
  function elementStunde(a: MatchRequest): Stundenwerte {
    const bekannt = data.elementwahl?.merkmale;
    const istMerkmal = (k: string) => !bekannt || Object.hasOwn(bekannt, merkmalAmElement(k));
    const angaben: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(a)) if (k !== 'merkmale' && bekannt && istMerkmal(k)) angaben[k] = v;
    Object.assign(angaben, a.merkmale ?? {});
    const verteilung = Object.fromEntries(Object.entries(a.merkmalsverteilung ?? {}).filter(([k]) => istMerkmal(k)));
    return stundenwerte(angaben, verteilung);
  }

  /**
   * Weitere Merkmale der Stunde für die Methodentabelle: die der Elemente und dazu das gelesene Fach. Das Fach ist kein Merkmal der
   * Elemente; die Tabelle gewichtet es so, wie der Stundenleser es liefert (OEH-Name, scripts/methodenwahl/alle_koepfe.py).
   */
  function tabellenStunde(a: MatchRequest, es: Stundenwerte): Stundenwerte {
    const fach = a.merkmalsverteilung?.fach;
    return fach && !es.fach ? { ...es, fach } : es;
  }

  /**
   * Request for the method table with the planning profile the plan uses: stated, else derived from the Bildungsstufe
   * (planungsprofil.ts). The table has rows for it; without this a derived profile carried no weight. A merely assumed
   * profile (no Bildungsstufe) stays out.
   */
  function mitProfil(a: MatchRequest): Record<string, unknown> {
    const angaben = a as unknown as Record<string, unknown>;
    return schrittwahl.profilAusStufe && currentProfil && !given(a.planungsprofil) ? { ...angaben, planungsprofil: currentProfil } : angaben;
  }

  /**
   * Gelernter Phasenteil für die Schrittwahl (FMT_PHASENTEIL=an): mit frei gewählter Sozialform die Tabelle, die sie kennt,
   * sonst die ohne; undefined, wenn er aus ist oder die Tabelle fehlt.
   */
  function phaseFuerWerte(sozialform: string | undefined, stelle: string) {
    if (!schrittwahl.phasenteil) return undefined;
    if (sozialform && data.phasenteilSf) return { teil: data.phasenteilSf, stelle, weitere: [`sf=${sozialform}`] };
    return data.phasenteil ? { teil: data.phasenteil, stelle } : undefined;
  }

  /** Part of a method's value from the features of the method (data/elementgewichte.json); 0 without the data. */
  const elementTeil = (b: Baustein, es: Stundenwerte) => (data.elementwahl ? elementteil(data.elementwahl.gewichte, data.elementwahl.profile[b.kennung], es) : 0);

  /** Features of the lesson that speak most for the method in the weight table (methodenwerte.ts), in plain words. */
  function merkmaleFuer(b: Baustein, stunde: readonly StundenEintrag[], es: Stundenwerte = {}): string[] {
    const gross = istGrossform(b);
    if (!werteMittel.has(gross)) werteMittel.set(gross, mittlereBeitraege(data.methodenwerte!, methoden.filter((m) => istGrossform(m) === gross)));
    const nachTabelle = methodenwertGruende(data.methodenwerte!, stunde, b, werteMittel.get(gross)).filter((g) => g.beitrag >= METHODENWERT_GRUND_MIN);
    const genannt = new Set(nachTabelle.map((g) => merkmalAmElement(g.feld)));
    const text = nachTabelle.map((g) =>
      g.feld === 'kette'
        ? `Ablauf „${chains.get(g.wert)?.label ?? g.wert}“`
        : g.feld === 'fach'
          ? `Fach „${g.wert}“`
          : data.elementwahl?.merkmale[g.feld] && !FELD_BEZEICHNUNG[g.feld]
          ? `${data.elementwahl.merkmale[g.feld].name} „${data.elementwahl.merkmale[g.feld].werte[g.wert] ?? g.wert}“`
          : `${FELD_BEZEICHNUNG[g.feld] ?? g.feld} „${g.feld === 'handlung' ? handlungName(g.wert) : label(g.feld, g.wert)}“`
    );
    // The method's own features that fit the lesson (data/elementmerkmale.json), as long as the table did not name the feature.
    const e = data.elementwahl;
    if (e)
      for (const g of elementGruende(e.gewichte, e.profile[b.kennung], es, 3)) {
        if (text.length >= 4 || genannt.has(g.merkmal) || g.beitrag < METHODENWERT_GRUND_MIN) continue;
        const m = e.merkmale[g.merkmal];
        text.push(`passt zum Merkmal ${m?.name ?? g.merkmal} „${m?.werte[g.wert] ?? g.wert}“`);
      }
    return text;
  }

  /**
   * Large forms (project, stations, WebQuest) that suit the lesson's features, best first. A proposal next to the plan:
   * they span more than a chain step, so no step takes them. Empty without at least three lesson features.
   */
  function grossformenFuer(a: MatchRequest, kette: Funktionskette, imPlan: ReadonlySet<string>): GrossformVorschlag[] {
    const es = elementStunde(a);
    const stunde = data.methodenwerte ? stundeFuerWerte(mitProfil(a), kette.id, tabellenStunde(a, es), schrittwahl.gelesen ? a.merkmalsverteilung : undefined) : null;
    if (!stunde) return [];
    // Without the lesson's time: a large form usually spans several lessons, its duration is stated instead.
    const ohneZeit: MatchRequest = { ...a, zeitMin: undefined };
    return methoden
      .filter((b) => istGrossform(b) && !imPlan.has(b.kennung) && !currentMentions.has(b.kennung))
      .filter((b) => !verneint(b) && !hasNegativeEvidence(b) && !fachfremd(b) && !rahmen(b, ohneZeit) && !stufeAusgeschlossen(b, a))
      .map((b) => ({ b, w: methodenwert(data.methodenwerte!, stunde, b) + elementTeil(b, es) }))
      .sort((x, y) => y.w - x.w)
      .slice(0, GROSSFORMEN_ANZAHL)
      .map(({ b }) => ({ baustein: b.kennung, name: b.name, dauerMin: b.dauerMin, dauerMax: b.dauerMax, gruende: merkmaleFuer(b, stunde, es) }));
  }

  /** Leitmethode des laufenden Versuchs: Sie kommt an ihrem Schritt zuerst dran und in keinem anderen vor. */
  let currentLeit: { kennung: string; schritt: string } | null = null;
  interface LeitSpur {
    /** Methoden, die an einem Hauptschritt höchstens an der Zeit scheitern, mit ihrem Wert dort. */
    vorschlaege: Array<{ kennung: string; schritt: string; wert: number }>;
    /** Wert der gewählten Methode je Schritt. */
    werte: Array<{ kennung: string; wert: number }>;
  }
  const leitSpuren = new WeakMap<AblaufErgebnis, LeitSpur>();

  function ablauf(a: MatchRequest, kette: Funktionskette): AblaufErgebnis {
    const basis = ablaufMitZeit(a, kette);
    const spur = leitSpuren.get(basis);
    if (schrittwahl.leitmethode === 'aus' || !spur?.vorschlaege.length) return basis;
    const dauer = (r: AblaufErgebnis) => r.pruefung?.dauerMin ?? Infinity;
    const budget = given(a.zeitMin) ? Number(a.zeitMin) : Infinity;
    const haelt = (r: AblaufErgebnis) =>
      r.offen.length <= basis.offen.length &&
      (r.pruefung?.gueltig === true || basis.pruefung?.gueltig !== true) &&
      (r.pruefung?.meldungen?.length ?? 0) <= (basis.pruefung?.meldungen?.length ?? 0) &&
      (r.ablaufBefunde?.length ?? 0) <= (basis.ablaufBefunde?.length ?? 0) &&
      dauer(r) <= Math.max(budget, dauer(basis));
    const planwert = (r: AblaufErgebnis) => {
      const ablaufTeil = r.arrangement?.ablauf;
      const teile = ablaufTeil && ablaufTeil.typ === 'Sequenz' ? ablaufTeil.teile : [];
      const minuten = (kennung: string) =>
        teile.reduce((s, n) => s + (n.typ === 'Einsatz' && n.baustein === kennung ? n.dauerMin || 0 : 0), 0);
      return (leitSpuren.get(r)?.werte || []).reduce((s, x) => s + x.wert * (schrittwahl.leitmethode === 'minuten' ? minuten(x.kennung) : 1), 0);
    };
    const gesehen = new Set<string>();
    const vorschlaege = [...spur.vorschlaege]
      .sort((x, y) => y.wert - x.wert)
      .filter((x) => !gesehen.has(x.kennung) && gesehen.add(x.kennung))
      .slice(0, schrittwahl.leitAnzahl);
    let best = basis;
    for (const v of vorschlaege) {
      // Steht sie an diesem Schritt schon im Plan, ist er der Versuch.
      const schonDa = (basis.schritte || []).some((s) => s.schritt === v.schritt && s.baustein === v.kennung);
      let r = basis;
      if (!schonDa) {
        currentLeit = v;
        try {
          r = ablaufMitZeit(a, kette);
        } finally {
          currentLeit = null;
        }
        if (!(r.schritte || []).some((s) => s.schritt === v.schritt && s.baustein === v.kennung) || !haelt(r)) continue;
      }
      if (schrittwahl.leitmethode === 'erste') return r;
      if (planwert(r) > planwert(best)) best = r;
    }
    return best;
  }

  function ablaufMitZeit(a: MatchRequest, kette: Funktionskette): AblaufErgebnis {
    const r = ablaufVersuche(a, kette, false);
    // A short lesson is planned without looking ahead, so early methods can take the time of the later steps. If the plan
    // runs over, plan again with the minimum of every later step kept free; a plan that then fits as completely wins.
    const budget = given(a.zeitMin) ? Number(a.zeitMin) : null;
    if (budget == null || budget >= KLEMME_AB_MIN || (r.pruefung?.dauerMin ?? 0) <= budget) return r;
    const knapp = ablaufVersuche(a, kette, true);
    const passt = (knapp.pruefung?.dauerMin ?? Infinity) <= budget && knapp.pruefung?.gueltig === true;
    return passt && knapp.offen.length <= r.offen.length ? knapp : r;
  }

  function ablaufVersuche(a: MatchRequest, kette: Funktionskette, zeitHalten: boolean): AblaufErgebnis {
    const reserve = new Map<string, number>();
    // The steps actually planned: with an added check step (zusatz), which kette.schritte does not hold.
    const steps = planSteps(kette, a);
    const offeneHaupt = (r: AblaufErgebnis) =>
      (r.offenGruende || []).filter((o) => steps.find((st) => st.id === o.schritt)?.rolle === 'haupt').length;
    let best: AblaufErgebnis | null = null;
    for (let pass = 0; pass < 3; pass++) {
      const bedarf = new Map<string, number>();
      const r = ablaufEinmal(a, kette, reserve, bedarf, zeitHalten);
      if (
        !best ||
        r.offen.length < best.offen.length ||
        (r.offen.length === best.offen.length && offeneHaupt(r) < offeneHaupt(best))
      )
        best = r;
      const neu = [...bedarf].filter(([id, min]) => Number.isFinite(min) && (reserve.get(id) ?? 0) < min);
      if (!neu.length) break;
      neu.forEach(([id, min]) => reserve.set(id, min));
    }
    return best!;
  }

  function ablaufEinmal(
    a: MatchRequest,
    kette: Funktionskette,
    zeitReserve: ReadonlyMap<string, number>,
    zeitBedarf: Map<string, number>,
    /** Keep the minimum of the later steps free also in a short lesson (below KLEMME_AB_MIN). */
    zeitHalten: boolean
  ): AblaufErgebnis {
    const kontext: Arrangement['kontext'] = {};
    currentKetteZielarten = kette.zielart || [];
    currentKetteAnsatz = kette.ansatz || [];
    // The validator checks R-06 with the same rule machine and the same situation as the ranking.
    for (const [feld, wert] of Object.entries(regelLage(a))) kontext[feld as keyof RegelSituation] = wert;
    // A check at the start tests what earlier lessons taught: the group brings first knowledge with it.
    const vorhanden = new Set(list(a.vorhanden));
    if (list(a.liefert).includes('lernstand-diagnostiziert') && checkFirst(currentRawText)) vorhanden.add('erstwissen-ungesichert');
    if (vorhanden.size) kontext.vorhanden = [...vorhanden];
    let ohneKette = false;
    const wrap = (teile: ArrangementNode[]): Arrangement => ({
      '@context': data.NS + 'context.jsonld',
      '@id': data.NS + 'plan/vorschlag',
      typ: 'Arrangement',
      name: `Vorschlag (${kette.label})`,
      reichweite: 'r3',
      // A named method as the main phase (Runde 2, Vorschlag 4) replaces the chain: the plan no longer claims its steps.
      ...(ohneKette ? {} : { zieltyp: kette.id }),
      kontext,
      ablauf: { typ: 'Sequenz', teile }
    });

    // abschluss: the last step of the chain; no securing step follows, so an open phase there (R-05) is an error now
    // and not one the plan carries while it is built (Kettenfix 2026-12-17: Freiarbeit closed a lab session unsecured).
    const judge = (teile: ArrangementNode[], abschluss = false) => {
      const r = validator.validate(wrap(teile));
      const rel = r.meldungen.filter((m) => !imAufbauErwartet(m) || (abschluss && m.regel === 'R-05'));
      return { fehler: rel.filter((m) => m.schwere === 'Fehler').length, warnungen: rel.length, zustand: new Set(r.endzustand) };
    };

    /**
     * Runde 2, Vorschlag 5: in primary school a talk by the teacher stays short (at most 10 minutes when learners only
     * listen, 15 with tasks), unless the method's own minimum is longer.
     */
    // Ablaufprüfung (Jan, 2026-12-04): a method is not stretched beyond what its own steps name (textdauer), and a
    // lecture by the teacher is not stretched beyond DARBIETUNG_MAX minutes at a stretch (except in higher education).
    // `streng` false: only the method's data and the primary-school limit, for filling a lesson that would else stay
    // below 90 % of its time (the Ablaufprüfung then says that the phase is longer than its steps).
    const obergrenze = (b: Baustein, streng = true) => {
      const primarDarbietung =
        a.bildungsstufe === 'primar' && (b.interaktion || [])[0] === 'plenum-lehrergeleitet' && (b.rolle || []).includes('instrukteur');
      let max = primarDarbietung ? Math.min(b.dauerMax, (b.engagement || []).includes('passiv') ? 10 : 15) : b.dauerMax;
      // A lecture by the teacher stays within DARBIETUNG_MAX also when filling a lesson (Test 300: a 32-minute talk filled
      // a history lesson); the minutes stay open instead.
      if (darbietung(b) && !LANGE_DARBIETUNG_STUFEN.has(String(a.bildungsstufe || ''))) max = Math.min(max, Math.max(b.dauerMin, DARBIETUNG_MAX));
      if (!streng) return max;
      const td = textdauer(b);
      if (td) max = Math.min(max, td.typisch);
      return Math.max(b.dauerMin, max);
    };
    /** Minutes a method needs at least: its minimum, raised to what its own steps name when the data allow it. */
    const richtMin = (b: Baustein) => Math.max(b.dauerMin, Math.min(b.dauerMax, textdauer(b)?.min ?? 0));
    const teile: ArrangementNode[] = [];
    const used = new Set<string>();
    const usedPictograms = new Map<string, number>();
    const usedClusters = new Map<string, number>();
    const clusterOf = (b: Baustein) => `${b.piktogramm || 'none'}:${(b.ansatz || [])[0] || 'any'}`;
    const varietyPenaltyOf = (b: Baustein): number => {
      const picCount = b.piktogramm ? usedPictograms.get(b.piktogramm) || 0 : 0;
      const clCount = usedClusters.get(clusterOf(b)) || 0;
      // Penalize repeating identical method cluster (e.g. 2 digital simulations) or 3+ identical pictograms
      return (clCount > 0 ? 1 : 0) + (picCount >= 2 ? 1 : 0);
    };
    const recordUsed = (id: string) => {
      used.add(id);
      const b = blocks.get(id);
      if (b) {
        if (b.piktogramm) usedPictograms.set(b.piktogramm, (usedPictograms.get(b.piktogramm) || 0) + 1);
        const cl = clusterOf(b);
        usedClusters.set(cl, (usedClusters.get(cl) || 0) + 1);
      }
    };
    const schritte: AblaufSchrittResult[] = [];
    const offen: string[] = [];
    const offenGruende: Array<{ schritt: string; grund: string }> = [];
    /** Steps where a practice method of the subject stands in for the bound knowledge type (kept after Tor D2). */
    const bindungsAnnahmen: string[] = [];

    const fill = (n: EinsatzNode, b: Baustein, onlyMandatory: boolean): EinsatzNode => {
      (b.slot || [])
        .filter((s) => !onlyMandatory || s.pflicht)
        .forEach((s) => {
          const cands = candidates(
            s.lernfunktion,
            Math.min(rang.get(s.reichweite) ?? 0, (rang.get(b.reichweite) ?? 0) - 1),
            a,
            used
          )
            .filter((c) => c.kennung !== b.kennung && !(c.slot || []).some((x) => x.pflicht))
            .slice(0, SLOT_CANDIDATES);
          let best: { score: number; trial: EinsatzNode } | null = null;
          cands.forEach((c) => {
            const trial = clone(n);
            trial.belegung = (trial.belegung || []).concat({
              slotKennung: s.kennung,
              inhalt: { typ: 'Einsatz', baustein: c.kennung, dauerMin: midDuration(c) }
            });
            const j = judge(teile.concat(trial));
            const score = j.fehler * 100 + j.warnungen;
            if (!best || score < best.score) best = { score, trial };
          });
          if (best) n.belegung = (best as { trial: EinsatzNode }).trial.belegung;
        });
      n.dauerMin = Math.max(n.dauerMin || 0, slotSum(n));
      return n;
    };

    const totalBudget = given(a.zeitMin) ? Number(a.zeitMin) : null;
    const steps = planSteps(kette, a);
    // A short budget (e.g. 20 minutes for five phases) lets phases shrink below five minutes, so the plan fits.
    const minStep = totalBudget != null && steps.length * 5 > totalBudget ? 3 : 5;
    const checkStepId = steps.find((st) => st.pruefung)?.id;
    let checkBaustein: string | undefined;
    const wantsRecurrence = steps.some((s) => s.ziel === 'wissen-konsolidiert');
    const usedDurationSoFar = () =>
      teile.reduce((sum, node) => sum + (node.typ === 'Einsatz' ? node.dauerMin || 0 : 0), 0);

    // Methods named in the request: reserve their minimum duration at the first chain step they can serve.
    const mentioned = [...currentMentions].map((id) => blocks.get(id)).filter((b): b is Baustein => Boolean(b));
    // Anchors belong to this chain's steps; a second planning pass with another chain starts afresh.
    currentAnchorStep = new Map();
    const floors: Array<number | undefined> = steps.map(() => undefined);
    for (const b of mentioned) {
      if (rahmen(b, a)) continue;
      // Prefer the step whose target the method delivers directly, main phases first; otherwise the first step it can serve.
      const fits = steps
        .map((st, i) => ({ st, i }))
        .filter(
          ({ st, i }) =>
            floors[i] == null &&
            b.lernfunktion.some((f) => st.funktion.includes(f)) &&
            closure(b.nachbedingung || []).has(st.ziel) &&
            traegt(b, st)
        );
      const direct = fits.filter(({ st }) => (b.nachbedingung || []).includes(st.ziel));
      // A named check ("Vokabeltest") belongs to the check step, wherever the request puts it.
      const checkFit = b.lernfunktion[0] === 'diagnose' ? fits.find(({ st }) => st.id === checkStepId) : undefined;
      const at = (checkFit || direct.find(({ st }) => st.rolle === 'haupt') || direct[0] || fits[0])?.i ?? -1;
      if (at >= 0) {
        floors[at] = b.dauerMin;
        currentAnchorStep.set(b.kennung, at);
      }
    }
    // Eine genannte Methode im Hauptteil (oder ein Wunsch) ist schon die Leitmethode; sonst reserviert der Versuch ihre Zeit.
    const leitFrei = !list(a.bevorzugt).length && ![...currentAnchorStep.values()].some((i) => steps[i].rolle === 'haupt');
    const leitAn = currentLeit ? steps.findIndex((st) => st.id === currentLeit!.schritt) : -1;
    if (leitAn >= 0 && totalBudget != null) {
      const andere = steps.reduce((x, _st, i) => x + (i === leitAn ? 0 : Math.max(minStep, floors[i] ?? 0)), 0);
      const braucht = blocks.get(currentLeit!.kennung)!.dauerMin;
      if (braucht + andere <= totalBudget) floors[leitAn] = Math.max(floors[leitAn] ?? 0, braucht);
    }
    const leitVorschlaege: LeitSpur['vorschlaege'] = [];
    const planWerte: LeitSpur['werte'] = [];
    // A single session cannot hold repetitions that are days apart: they are planned for later sessions.
    const recurrenceOutside = totalBudget != null && totalBudget <= SINGLE_SESSION_MAX_MIN;
    const reserveRec = wantsRecurrence && !recurrenceOutside && totalBudget != null && totalBudget >= 75 ? 15 : 0;
    // Rule nachweis-passt-zum-ziel: in the check step, checks that yield the wanted form of proof come first; the step
    // gets the minimum time of the first such check, so a practical test is not squeezed into a seated self-assessment.
    const nachweis = nachweisWunsch(a, kette);
    const formPasst = (b: Baustein) => Boolean(nachweis) && nachweisformen(b).some((f) => nachweis!.formen.includes(f));
    const checkAt = steps.findIndex((st) => st.id === checkStepId);
    if (checkAt >= 0 && floors[checkAt] == null && nachweis && totalBudget != null) {
      // Rank as the check step itself is ranked below (role, index and binding of the step).
      const vorher = { role: currentStepRole, index: currentStepIndex, gebunden: currentStepGebunden };
      currentStepRole = 'pruefung';
      currentStepIndex = checkAt;
      currentStepGebunden = gebunden(steps[checkAt]);
      const passend = methoden
        .filter(
          (b) =>
            b.lernfunktion[0] === 'diagnose' &&
            (b.nachbedingung || []).includes(steps[checkAt].ziel) &&
            traegt(b, steps[checkAt]) &&
            !rahmen(b, a) &&
            !passung(b, a).length &&
            formPasst(b)
        )
        .map((b) => rankOf(b, a, steps[checkAt].funktion));
      // A graded test as the lesson: the step holds at least half of the time, with a check that can fill it.
      const mindest = steps[checkAt].hauptanteil ? Math.ceil(totalBudget / 2) : 0;
      const fuellt = passend.filter((x) => x.b.dauerMax >= mindest);
      const first = order(fuellt.length ? fuellt : passend, 0)[0];
      currentStepRole = vorher.role;
      currentStepIndex = vorher.index;
      currentStepGebunden = vorher.gebunden;
      const need = first ? Math.max(first.dauerMin, fuellt.length ? mindest : 0) : 0;
      const others = steps.reduce((x, _st, i) => x + (i === checkAt ? 0 : Math.max(minStep, floors[i] ?? 0)), 0);
      if (need && need + others <= totalBudget - reserveRec) floors[checkAt] = need;
    }
    const budgets = totalBudget != null ? phaseBudgets(steps, totalBudget - reserveRec, floors, minStep) : null;
    const anchoredAt = new Map<string, string>();

    steps.forEach((step, idx) => {
      currentStepIndex = idx;
      currentStepRole = step.id === checkStepId ? 'pruefung' : step.rolle || '';
      currentStepGebunden = gebunden(step);
      currentStepMethoden = new Set(step.methoden || []);
      currentStepNurTypisch = Boolean(step.nurTypisch);
      currentStepHandlung = new Set(step.handlung || []);
      currentStepAufgabentyp = new Set(step.aufgabentyp || []);
      // A named learning action of the same goal kind specifies a practice or transfer step: speaking in a language is
      // how a procedure is practised there (act.communicate next to act.execute_procedure, Kettenfix 2026-12-17).
      if (currentStepAufgabentyp.has('uebung') || currentStepAufgabentyp.has('transfer')) {
        const arten = new Set([...currentStepHandlung].map((h) => ZIELART_NACH_HANDLUNG[h]?.zielart).filter(Boolean));
        const dazu = currentGenannteHandlungen.filter((h) => arten.has(ZIELART_NACH_HANDLUNG[h]?.zielart));
        if (dazu.length) currentStepHandlung = new Set([...currentStepHandlung, ...dazu]);
      }
      const bevorzugtListe = list(a.bevorzugt);
      currentBevorzugtOffen =
        step.rolle === 'haupt' &&
        bevorzugtListe.some((k) => (rang.get(blocks.get(k)?.reichweite ?? '') ?? 9) <= 2) &&
        !bevorzugtListe.some((k) => used.has(k));
      currentPruefMindestMin = step.hauptanteil && budgets ? Math.min(budgets[idx], Math.ceil((totalBudget ?? 0) / 2)) : 0;
      // Share of this step plus whatever earlier steps left unused.
      const plannedBefore = budgets ? budgets.slice(0, idx).reduce((x, y) => x + y, 0) : 0;
      // In a lesson of up to two school hours an opening or closing step does not take over time that earlier steps left
      // (Jan, 2026-12-04): it is ranked for its own share, so a long method does not become the closing reflection. A
      // longer session (lab, workshop day) still lets its last step take up the rest.
      const randEigen = step.rolle === 'rand' && (totalBudget ?? 0) <= RAND_EIGEN_BIS_MIN;
      const stepCap = budgets
        ? Math.max(minStep, randEigen ? budgets[idx] : budgets[idx] + Math.max(0, plannedBefore - usedDurationSoFar()))
        : undefined;
      const reservedAfter = steps.slice(idx + 1).reduce((x, _st, k) => x + Math.max(minStep, floors[idx + 1 + k] ?? 0), 0);
      const hardCap =
        totalBudget != null ? Math.max(minStep, totalBudget - reserveRec - usedDurationSoFar() - reservedAfter) : undefined;
      // Among equal choices, a method that is also the way to a later main step's goal is kept for that step
      // (Spielform is practice and application: with Teil-Ganz-Üben at hand, it waits for the application step).
      const laterGoals = new Set(steps.slice(idx + 1).filter((st) => st.rolle === 'haupt').map((st) => st.ziel));
      const keepForLater = (b: Baustein) =>
        step.rolle === 'haupt' && (b.nachbedingung || []).some((z) => z !== step.ziel && laterGoals.has(z)) ? 0.25 : 0;
      // Context malus (FMT 4.1): rule knowledge as data (kontextmalus.ts, situation signals in data/vocab.json).
      const signale = leseSignale({
        text: currentRawText,
        felder: a as Record<string, unknown>,
        bereich: currentArea,
        kettePruefung: Boolean(checkStepId),
        technikNichtGefragt: !currentTechAsked,
        schrittWissensart: step.wissensart || []
      });
      const malusKontext: MalusKontext = {
        bildungsstufe: String(a.bildungsstufe || ''),
        ohneInternet: Boolean(a.ohneInternet),
        idx,
        schritte: steps.length,
        verwendet: used,
        genannt: currentMentions,
        bausteine: blocks,
        signale,
        budget: totalBudget,
        bereich: currentArea,
        darbietung,
        werte: regelwerte,
        doppelteInstruktion: schrittwahl.doppelteInstruktion,
        schlussphase: schrittwahl.schlussphase && inSchlussphase(steps, idx)
      };
      const phaseAndContextPenalty = (b: Baustein) => kontextMalus(b, malusKontext);
      const fremdVorab = (b: Baustein) =>
        Boolean(currentArea) &&
        !currentMentions.has(b.kennung) &&
        !currentStepMethoden.has(b.kennung) &&
        (b.fachbereich || []).length > 0 &&
        !areaFits(b) &&
        !(b.fachbereich || []).includes('uebergreifend');
      // Zwei Darbietungen der Lehrkraft hintereinander (Impulsreferat, dann Vorlesung) machen eine lange passive Strecke;
      // die zweite tritt zurück, außer sie ist genannt (Idee „Anti-Doppel-Input“ aus ketten-fix-v2-sprint, dort als
      // Liste von Kennungen; hier über das Merkmal darbietung, Kettenfix 2026-12-17).
      const vorher = teile[teile.length - 1];
      const vorherDarbietung = vorher?.typ === 'Einsatz' && Boolean(blocks.get(vorher.baustein)) && darbietung(blocks.get(vorher.baustein)!);
      // Ist eine Darbietung genannt (z. B. „Vorlesung“), kommt keine zweite ungenannte dazu, wo auch immer sie stünde.
      const genannteDarbietung = [...currentMentions].some((k) => blocks.get(k) && darbietung(blocks.get(k)!));
      const doppelDarbietung = (b: Baustein) =>
        (vorherDarbietung || genannteDarbietung) && darbietung(b) && !currentMentions.has(b.kennung) ? DOPPEL_DARBIETUNG_MALUS : 0;
      // Lerngruppe (E50-Matrix): Methoden, die zum erkannten Lenkungs- und Hilfebedarf passen, leicht vor, unpassende zurück.
      const e50Passung = (b: Baustein): number => {
        if (!currentE50 || currentMentions.has(b.kennung)) return 0;
        const fit = scoreMethodForGroup(b, currentE50).fit;
        return fit >= 4 ? -0.45 : fit <= -2 ? 1.5 : 0;
      };
      const penaltyHere = (b: Baustein) => varietyPenaltyOf(b) + keepForLater(b) + phaseAndContextPenalty(b) + doppelDarbietung(b) + e50Passung(b);
      const rawPrimaryCands = candidates(step.funktion, 3, a, used, step.ziel, stepCap, penaltyHere, hardCap, step);
      const filteredPrimary = rawPrimaryCands.filter((c) => {
        const cb = blocks.get(c.kennung)!;
        return (schrittwahl.preisStattSperre ? kontextSperre(cb, malusKontext) : phaseAndContextPenalty(cb)) < 3.0 && !fremdVorab(cb);
      });
      // Fallback: if strict setting constraints (e.g. gruppe=180, distanz, asynchron) leave no primary-function method
      // reaching step.ziel, include any valid method that delivers step.ziel directly.
      const rawFallbackCands = order(
        methoden
          .filter(
            (b) =>
              (rang.get(b.reichweite) ?? 0) <= 3 &&
              traegt(b, step) &&
              !rahmen(b, a) &&
              !stufeAusgeschlossen(b, a) &&
              closure(b.nachbedingung || []).has(step.ziel) &&
              !rawPrimaryCands.some((p) => p.kennung === b.kennung)
          )
          .map((b) => rankOf(b, a, step.funktion, 1 + (used.has(b.kennung) ? 1 : 0), stepCap, penaltyHere(b), hardCap))
      );
      // FMT 4.1: the context filter only orders. Filtered-out primary candidates are tried after all others that fit
      // the time (see `versuche`), so a step that only they can fill (ampelspiel in an adult literacy course) is filled
      // rather than left open. Fallback candidates are no longer promoted to primary: that made steps without a carrying method get
      // a substitute and hid the foreign-subject handling further down.
      const primaryCands = filteredPrimary.length ? filteredPrimary : rawPrimaryCands;
      const zurueckgestellt = filteredPrimary.length ? rawPrimaryCands.filter((c) => !filteredPrimary.includes(c)) : [];
      const fallbackCands = rawFallbackCands;
      const isCheck = (b: Baustein) => b.lernfunktion[0] === 'diagnose';
      const passtZeit = (b: Baustein) => hardCap == null || b.dauerMin <= hardCap;
      // Few methods carry psychomotorik, and after Tor D2 only vier-stufen-methode of them names nawi-technik (it does not
      // deliver Erstwissen). In a bound step, carrying methods of the lesson's subject come first; when none of them fits
      // here, a practice method whose subject areas name the lesson's subject comes before a carrying method of another
      // subject, and the answer says so (annahmen). It never fills a step that no carrying method could fill. Kept in Task
      // B6 (r2-s1-technik-loeten-90), see docs/qualitaet/2026-11-27-fmt2-abbau.md.
      // A method the teacher named is a wish: its subject areas do not move it back.
      const fremd = (b: Baustein) =>
        Boolean(currentArea) &&
        !currentMentions.has(b.kennung) &&
        // A method the chain step names as typical (speaking, experiment) belongs to the step, whatever its subject areas.
        !currentStepMethoden.has(b.kennung) &&
        (b.fachbereich || []).length > 0 &&
        !areaFits(b) &&
        !(b.fachbereich || []).includes('uebergreifend');
      const fremdTragend = [...primaryCands, ...fallbackCands].filter(fremd);
      // The stand-in only reorders: it needs a carrying method of another subject that it moves ahead of, so a step
      // that W5 leaves open stays open. Only for psychomotorik, where the subject areas are known to be incomplete.
      const ersatzFach =
        gebunden(step) && currentArea && (step.wissensart || []).includes('psychomotorik') && fremdTragend.length
          ? order(
            methoden
              .filter(
                (b) =>
                  (rang.get(b.reichweite) ?? 0) <= 3 &&
                  !traegt(b, step) &&
                  areaFits(b) &&
                  praxisMethode(b) &&
                  !rahmen(b, a) &&
                  !stufeAusgeschlossen(b, a) &&
                  closure(b.nachbedingung || []).has(step.ziel)
              )
              .map((b) => {
                const extra = (b.lernfunktion.some((f) => step.funktion.includes(f)) ? 0 : 1) + (used.has(b.kennung) ? 1 : 0);
                return rankOf(b, a, step.funktion, extra, stepCap, penaltyHere(b), hardCap);
              })
          )
          : [];
      const ersatzIds = new Set(ersatzFach.map((b) => b.kennung));
      const pruefungPasst = (b: Baustein) => formPasst(b) && passtZeit(b) && !fremd(b);
      const cands =
        step.id === checkStepId
          ? [
            // A check of the wanted form comes first only if it fits the time left and the lesson's subject (W5: an
            // overlong test or a sports test in an electronics lesson is said, not planned).
            ...primaryCands.filter((b) => isCheck(b) && pruefungPasst(b)),
            ...primaryCands.filter((b) => isCheck(b) && !pruefungPasst(b)),
            ...primaryCands.filter((b) => !isCheck(b)),
            ...fallbackCands
          ]
          : gebunden(step) && currentArea
            ? [
              ...primaryCands.filter((b) => !fremd(b)),
              ...fallbackCands.filter((b) => !fremd(b)),
              ...ersatzFach,
              ...primaryCands.filter(fremd),
              ...fallbackCands.filter(fremd)
            ]
            : primaryCands.concat(fallbackCands);
      // Ablaufprüfung (Jan, 2026-12-04): a method comes last when its product is not made earlier (Textlupe without a
      // draft), when it leaves a work phase passive, when it shows no Lernstand in a step that asks for one, or when it
      // belongs to another subject. A method the teacher named is never moved back.
      const vorprodukte = erzeugteVorprodukte(teile, blocks);
      const schrittZeit = budgets ? budgets[idx] : 0;
      const kurzFuerArbeitsphase = (b: Baustein) =>
        step.rolle === 'haupt' &&
        step.id !== checkStepId &&
        schrittZeit >= ARBEITSPHASE_AB_MIN &&
        !currentStepMethoden.has(b.kennung) &&
        b.dauerMax <= KURZMETHODE_BIS_MIN &&
        b.dauerMax * 1.5 <= schrittZeit;
      const stark = (b: Baustein) => {
        if (currentMentions.has(b.kennung)) return false;
        const braucht = brauchtVorprodukt(b);
        if (braucht && !vorprodukte.has(braucht)) return true;
        if (step.rolle === 'haupt' && (b.engagement || []).length > 0 && (b.engagement || []).every((e) => e === 'passiv')) return true;
        // Realer WLO-Testsatz (2026-12-11): eine Kurzmethode füllt keine lange Arbeitsphase („Kontrovers diskutieren“ mit
        // einem 5-Minuten-Transfer). Eine Kurzmethode kommt zurück, wenn sie höchstens zwei Drittel der Schrittzeit tragen kann.
        if (kurzFuerArbeitsphase(b)) return true;
        return step.ziel === 'lernstand-diagnostiziert' && !zeigtLernstand(b);
      };
      // Another subject only moves back among methods that fit the step's time (the ranking already weighs the time).
      const schwach = (b: Baustein) => !currentMentions.has(b.kennung) && !gebunden(step) && fremd(b);
      const schrittzeitFrei = schrittwahl.hauptschrittFrei && step.rolle === 'haupt';
      const passtSchritt = (b: Baustein) => stepCap == null || schrittzeitFrei || b.dauerMin <= stepCap * schrittwahl.schrittFaktor;
      const geordnet = cands.some(schwach)
        ? [
          ...cands.filter((b) => !stark(b) && !schwach(b) && passtSchritt(b)),
          ...cands.filter((b) => !stark(b) && schwach(b) && passtSchritt(b)),
          ...cands.filter((b) => !stark(b) && !passtSchritt(b)),
          ...cands.filter(stark)
        ]
        : [...cands.filter((b) => !stark(b)), ...cands.filter(stark)];
      // Realer WLO-Testsatz (2026-12-11): eine spezialisierte Methode ohne Anlass (nicht genannt, nicht typisch für den
      // Schritt, kein Bezug im Text) füllt keine Arbeitsphase vor allgemeinen Methoden. Sonst wird sie zum Lückenfüller
      // (Schreiben mit Schreibrahmen als Transfer in Informatik, Mathematik, Sachunterricht).
      const spezialOhneAnlass = (b: Baustein) =>
        (schrittwahl.spezialRegel === 'an' || (schrittwahl.spezialRegel === 'eng' && SPEZIAL_NUR_MIT_ANLASS.has(b.kennung))) &&
        (step.rolle === 'haupt' || step.rolle === 'sicherung' || (step.rolle === 'rand' && idx > 0)) &&
        step.id !== checkStepId &&
        Boolean(b.spezialisiert) &&
        !currentMentions.has(b.kennung) &&
        !currentStepMethoden.has(b.kennung) &&
        (currentSemanticScores.get(b.kennung) ?? 0) < SPEZIAL_ANLASS_SCORE;
      const geordnetAnlass = [
        ...geordnet.filter((b) => !stark(b) && !spezialOhneAnlass(b)),
        ...geordnet.filter((b) => !stark(b) && spezialOhneAnlass(b)),
        ...geordnet.filter(stark)
      ];
      // A method longer than the time left after the minimum of the later steps comes last, so the plan stays within
      // the lesson (a shorter opening leaves more time to a step, and its ranking may then prefer a long method).
      const zeitGeordnet = [...geordnetAnlass.filter(passtZeit), ...geordnetAnlass.filter((b) => !passtZeit(b))];
      // Runde 2, Vorschlag 2: a method already in the plan comes back only when no other method can take the step.
      const nochNicht = (b: Baustein) => !used.has(b.kennung) || currentMentions.has(b.kennung);
      const reihenfolge = [...zeitGeordnet.filter(nochNicht), ...zeitGeordnet.filter((b) => !nochNicht(b))];
      // Added after the ordering above so that they never change its regime (a foreign candidate among them would
      // switch on the subject ordering for all). The lesson's time still comes first: a filtered-out method that fits
      // the time left is tried before one that would overrun the lesson.
      let werteStunde: StundenEintrag[] | null = null;
      let werteElemente: Stundenwerte = {};
      let werteFest: ReadonlySet<string> = new Set();
      let wertHier: ((b: Baustein) => number) | null = null;
      const platzNachRegeln = new Map(reihenfolge.map((b, i) => [b.kennung, i + 1]));
      if (messHaken.umordnen) {
        const neu = messHaken.umordnen({ text: currentRawText, kette: kette.id, schritt: step.id }, reihenfolge);
        reihenfolge.splice(0, reihenfolge.length, ...neu);
      } else if (data.methodenmodell) {
        // Gelerntes Methodenmodell (Kettenfix 2026-12-17): ordnet die ersten zehn Kandidaten nach Rangsumme aus Ranking
        // und Modell (Facetten der Methode, Passung von Lernhandlung, Aufgabentyp und Lernfunktion zum Schritt).
        // Genannte Methoden behalten ihren Platz.
        const kopf = reihenfolge.slice(0, METHODENMODELL_K);
        const frei = kopf.filter((b) => !currentMentions.has(b.kennung));
        const geordnet = modellUmordnen(data.methodenmodell, step, frei, METHODENMODELL_K, 1);
        let j = 0;
        const neu = kopf.map((b) => (currentMentions.has(b.kennung) ? b : geordnet[j++]));
        reihenfolge.splice(0, neu.length, ...neu);
      } else if (data.methodenwerte) {
        // Methodenwahl aus Merkmalen (2026-12-25): in Einstiegs- und Hauptschritten. An ihrem Platz bleiben genannte und für
        // den Schritt typische Methoden sowie alle, die nicht in die Zeit des Schritts passen (sie drücken sonst die
        // folgenden Schritte zusammen), eine fremde Handlung verlangen oder ohne Anlass spezialisiert sind.
        werteElemente = elementStunde(a);
        werteStunde = step.rolle === 'haupt' || step.rolle === 'rand' || schrittwahl.art === 'v3' ? stundeFuerWerte(mitProfil(a), kette.id, tabellenStunde(a, werteElemente), schrittwahl.gelesen ? a.merkmalsverteilung : undefined) : null;
        if (werteStunde) {
          const ohneZeit = new Set(
            reihenfolge
              .filter(
                (b) =>
                  currentMentions.has(b.kennung) ||
                  (currentStepMethoden.has(b.kennung) && (schrittwahl.art === 'heute' || schrittwahl.art === 'v1')) ||
                  stark(b) ||
                  spezialOhneAnlass(b) ||
                  (schrittwahl.handlungFrei ? kooperationFehlt(b) : handlungFremd(b) === 'fremd') ||
                  // What a hard tier of the ranking (rankOf) moved back, the features do not bring forward.
                  verneint(b) ||
                  warnt(b, a) ||
                  hasNegativeEvidence(b) ||
                  taxonomieKonflikt(b, a) > 0 ||
                  raumFehlt(b, currentSituation).length > 0 ||
                  needsUnaskedTech(b)
              )
              .map((b) => b.kennung)
          );
          werteFest = new Set(reihenfolge.filter((b) => ohneZeit.has(b.kennung) || !passtSchritt(b) || !passtZeit(b)).map((b) => b.kennung));
          const hinten = new Set(
            schrittwahl.zurueckHinten ? [...ohneZeit].filter((k) => !currentMentions.has(k) && !currentStepMethoden.has(k)) : []
          );
          const es = werteElemente;
          const phaseWert = phaseFuerWerte(a.sozialformSchritt?.[step.id], stelleImPlan(idx, steps.length));
          const stunde = werteStunde;
          const bisher = (b: Baustein) => wertAmSchritt(data.methodenwerte!, stunde, step.funktion, b, (x) => elementTeil(x, es), phaseWert);
          const sw = schrittwahl.schrittwerte ? data.schrittwerte : undefined;
          const zeilen = sw ? schrittZeilen(step, { kette: kette.id, index: idx, anzahl: steps.length, zeit: stepCap, stunde, elemente: es }) : [];
          // Was die Tabelle nicht kennt (neue Methoden vor dem nächsten Bauen), kommt danach in der bisherigen Ordnung.
          const UNBEKANNT = -1e6;
          const rf = schrittwahl.rollenFaktoren[step.rolle ?? ''];
          const ohneHinweis: (b: Baustein) => number = !sw
            ? bisher
            : (b) => {
                const sonst = bisher(b);
                const stundenwert = methodenwert(data.methodenwerte!, stunde, b) + elementTeil(b, es);
                const pw = phasenwert(data.methodenwerte!, step.funktion, b.kennung);
                let w = schrittwert(sw, zeilen, b.kennung, (rf?.stunde ?? 1) * stundenwert, schrittwahl.phasenwertFaktor * pw);
                if (rf && w != null) w += (rf.schritt - 1) * schrittwert(sw, zeilen, b.kennung, 0, 0)!;
                // Phasenteil und Sozialform der Phase (phaseWert) stecken nur in `sonst` und kommen unverändert dazu.
                return w == null ? UNBEKANNT + sonst : w + (sonst - stundenwert - pw);
              };
          const mitHinweis = (b: Baustein) =>
            ohneHinweis(b) +
            (currentHints.has(b.kennung) ? schrittwahl.hinweisGewicht : 0) +
            schrittwahl.textnaeheGewicht * (currentSemanticScores.get(b.kennung) ?? 0) -
            (schrittwahl.abzugImWert ? schrittwahl.abzugImWert * penaltyHere(b) : 0);
          wertHier = mitHinweis;
          if (schrittwahl.leitmethode !== 'aus' && leitFrei && step.rolle === 'haupt' && step.id !== checkStepId) {
            const form = a.sozialformSchritt?.[step.id];
            for (const b of reihenfolge)
              if (!ohneZeit.has(b.kennung) && !istGrossform(b) && (!form || passtSozialform(b, form)))
                leitVorschlaege.push({ kennung: b.kennung, schritt: step.id, wert: mitHinweis(b) });
          }
          reihenfolge.splice(
            0,
            reihenfolge.length,
            ...nachMethodenwert(data.methodenwerte, werteStunde, step.funktion, reihenfolge, werteFest, (b) => elementTeil(b, es), schrittwahl.art === 'heute' ? 'rangsumme' : 'wert',
              phaseWert, wertHier, hinten)
          );
        }
      }
      // Rahmen der Klasse: Gruppengröße der Methode und Raumbedarf (für die Wahl der Sozialform, 31.12.).
      const rahmenPasst = (b: Baustein) =>
        (!given(a.gruppe) || ((b.gruppeMin ?? 1) <= Number(a.gruppe) && (b.gruppeMax == null || b.gruppeMax >= Number(a.gruppe)))) &&
        raumFehlt(b, currentSituation).length === 0;
      // Frei gewählte Sozialform des Schritts: Methoden in dieser Form zuerst, darunter die, die in den Rahmen passen;
      // genannte bleiben an ihrem Platz.
      const sfWahl = a.sozialformSchritt?.[step.id];
      if (sfWahl) {
        const frei = reihenfolge.filter((b) => !currentMentions.has(b.kennung));
        const inForm = (b: Baustein) => passtSozialform(b, sfWahl);
        const geordnet = [
          ...frei.filter((b) => inForm(b) && rahmenPasst(b)),
          ...frei.filter((b) => inForm(b) && !rahmenPasst(b)),
          ...frei.filter((b) => !inForm(b))
        ];
        let j = 0;
        reihenfolge.splice(0, reihenfolge.length, ...reihenfolge.map((b) => (currentMentions.has(b.kennung) ? b : geordnet[j++])));
      }
      const nachOrdnung = [true, false].flatMap((neu) =>
        [true, false].flatMap((imZeitrahmen) =>
          [...reihenfolge, ...zurueckgestellt].filter((b) => nochNicht(b) === neu && passtZeit(b) === imZeitrahmen)
        )
      );
      // Die Leitmethode kommt an ihrem Schritt zuerst und wird für keinen anderen verbraucht.
      const leit = currentLeit;
      const istLeit = (b: Baustein) => b.kennung === leit?.kennung;
      const versuche = !leit
        ? nachOrdnung
        : [...(step.id === leit.schritt ? nachOrdnung.filter(istLeit) : []), ...nachOrdnung.filter((b) => !istLeit(b))];
      // Decision 3 (Jan, 2026-12-07): the budget clamp shortens a method at most to its minimum duration. A method that
      // fits only when it or a later step is cut below its minimum is not chosen; the next candidate is tried.
      // Later steps keep the least step time; a step that an earlier pass left open for lack of time keeps the minimum of
      // the shortest method that reached its target there (`zeitReserve`), so an early long method gives way to it. The
      // reserve of a named method (`floors`) is a wish, not a need: it orders, it does not exclude.
      const mindestVorher = teile.reduce((s, n) => s + mindestDauer(n), 0);
      const mindestNachher = steps
        .slice(idx + 1)
        .reduce((x, st) => x + Math.max(minStep, zeitReserve.get(st.id) ?? 0), 0);
      // Only where the budget clamp below works (from KLEMME_AB_MIN minutes): a shorter lesson was never clamped and keeps
      // its plan, even beyond the time, unless the second try (zeitHalten) finds one that fits.
      const passtMindest = (n: EinsatzNode) =>
        totalBudget == null || (totalBudget < KLEMME_AB_MIN && !zeitHalten) || mindestVorher + mindestDauer(n) + mindestNachher <= totalBudget;
      let zuLang = false;
      let bedarf = Infinity;
      let chosen: EinsatzNode | null = null;
      /** Why methods tried before the chosen one were not taken (begruendung). */
      const verworfen = new Map<string, string>();
      for (const b of versuche) {
        for (const onlyMandatory of [true, false]) {
          if (!onlyMandatory && !(b.slot || []).some((s) => !s.pflicht)) continue;
          // An opening or closing step keeps its method's minimum: the time goes to the work phases (Jan, 2026-12-04).
          const rand = step.rolle === 'rand' && !currentMentions.has(b.kennung);
          const initialDur =
            stepCap != null && hardCap != null
              ? rand
                ? Math.max(b.dauerMin, Math.min(Math.max(richtMin(b), minStep), obergrenze(b), hardCap))
                : Math.max(richtMin(b) <= Math.min(stepCap, hardCap) ? richtMin(b) : b.dauerMin, Math.min(obergrenze(b), stepCap, hardCap))
              : rand
                ? Math.max(b.dauerMin, Math.min(Math.max(richtMin(b), minStep), obergrenze(b)))
                : midDuration(b);
          const n = fill(
            // An added step (a check the chain does not have) carries no chain step id.
            { typ: 'Einsatz', baustein: b.kennung, dauerMin: initialDur, ...(step.zusatz ? {} : { kettenschritt: step.id }) },
            b,
            onlyMandatory
          );
          const j = judge(teile.concat(n), idx === steps.length - 1);
          if (j.fehler) {
            verworfen.set(b.kennung, 'verletzt an dieser Stelle eine Regel des Ablaufs');
            continue;
          }
          if (!j.zustand.has(step.ziel)) verworfen.set(b.kennung, 'erreicht hier das Ziel des Schritts nicht');
          else {
            if (!passtMindest(n)) {
              zuLang = true;
              verworfen.set(b.kennung, 'braucht zu viel Zeit');
              bedarf = Math.min(bedarf, mindestDauer(n));
              continue;
            }
            chosen = n;
            break;
          }
        }
        if (chosen) break;
      }
      if (!chosen) {
        offen.push(step.label);
        offenGruende.push({ schritt: step.id, grund: zuLang ? zeitGrund(step) : offenGrund(step, a) });
        if (zuLang) zeitBedarf.set(step.id, bedarf);
        return;
      }
      const gewaehlt = blocks.get(chosen.baustein)!;
      const folge = [...new Set(versuche)];
      const platz = folge.indexOf(gewaehlt);
      const gruende = gruendeFuer(gewaehlt, a, step, step.id === checkStepId && formPasst(gewaehlt));
      const merkmale = werteStunde && !werteFest.has(gewaehlt.kennung) ? merkmaleFuer(gewaehlt, werteStunde, werteElemente) : [];
      if (merkmale.length) gruende.dafuer.push(`nach ausgewerteten Unterrichtsbeispielen sprechen dafür: ${merkmale.join(', ')}`);
      const begruendung: MethodenBegruendung = {
        ...gruende,
        platz: platz + 1,
        kandidaten: folge.length,
        ...(platzNachRegeln.has(gewaehlt.kennung) ? { platzNachRegeln: platzNachRegeln.get(gewaehlt.kennung)! } : {}),
        davor: folge.slice(0, platz).slice(0, 3).map((b) => ({ name: b.name, grund: verworfen.get(b.kennung) ?? '' })),
        danach: folge.slice(platz + 1, platz + 4).map((b) => b.name)
      };
      if (wertHier) planWerte.push({ kennung: chosen.baustein, wert: wertHier(gewaehlt) });
      teile.push(chosen);
      if (step.id === checkStepId) checkBaustein = chosen.baustein;
      if (ersatzIds.has(chosen.baustein)) {
        bindungsAnnahmen.push(
          `Für „${step.label}“ gibt es im Fachbereich ${label('fachbereich', currentArea)} keine Methode, die genau auf „${wissensartLabel(step.wissensart!)}“ zielt. „${blocks.get(chosen.baustein)!.name}“ ist eine praktische Methode des Fachbereichs und steht hier vor Methoden aus anderen Fächern, die besser zu diesem Schritt passen.`
        );
      }
      if (currentMentions.has(chosen.baustein)) anchoredAt.set(chosen.baustein, step.label);
      recordUsed(chosen.baustein);
      (chosen.belegung || []).forEach((x) => {
        if (x.inhalt.typ === 'Einsatz') recordUsed(x.inhalt.baustein);
      });
      schritte.push({
        schritt: step.id,
        label: step.label,
        ziel: label('lernzustand', step.ziel),
        baustein: chosen.baustein,
        name: blocks.get(chosen.baustein)!.name,
        slots: (chosen.belegung || [])
          .filter((x) => x.inhalt.typ === 'Einsatz')
          .map((x) => {
            const inner = x.inhalt as EinsatzNode;
            return { slot: x.slotKennung, baustein: inner.baustein, name: blocks.get(inner.baustein)!.name };
          }),
        // In der Ordnung, in der der Schritt gewählt hat (Methodenwerte, Sozialform), nicht in der Regelreihenfolge (31.12.).
        alternativen: folge.slice(platz + 1, platz + 4).map((b) => b.name),
        rangfolge: folge.slice(platz + 1, platz + 11).map((b) => b.kennung),
        // Formen, die die Klasse zulässt und für die unter den Kandidaten eine Methode im Rahmen steht (oder die gewählte).
        sozialformen: SOZIALFORMEN_SCHRITT.filter(
          (f) =>
            (!given(a.gruppe) || Number(a.gruppe) >= MINDEST_LERNENDE_JE_SOZIALFORM[f]) &&
            (passtSozialform(gewaehlt, f) || folge.some((b) => passtSozialform(b, f) && rahmenPasst(b)))
        ),
        begruendung
      });
    });

    currentStepIndex = -1;
    currentStepMethoden = new Set();
    currentStepNurTypisch = false;
    currentStepHandlung = new Set();
    currentStepAufgabentyp = new Set();
    currentStepRole = '';
    currentStepGebunden = false;
    currentBevorzugtOffen = false;
    currentKetteZielarten = [];
    currentKetteAnsatz = [];
    currentPruefMindestMin = 0;
    if (wantsRecurrence) {
      // A repetition in later lessons with a method of its own brings variety (Jan, 2026-12-04).
      const recAlle = candidates(['konsolidierung'], 1, a, null, 'wissen-konsolidiert');
      // What only works right after the work itself (sequenz massiert, nicht verteilt: das Zusammentragen der Ergebnisse im
      // Plenum) is no spaced repetition. Blindvergleich 34 zu 8, Bericht 2026-12-25 Methodenwahl, 6.1.
      const nurDirekt = (c: Baustein) => Boolean(c.sequenz?.includes('massiert')) && !c.sequenz?.includes('verteilt');
      const recFrei = recAlle.filter((c) => !used.has(c.kennung));
      const recCands = [...recFrei.filter((c) => !nurDirekt(c)), ...recFrei.filter(nurDirekt), ...recAlle.filter((c) => used.has(c.kennung))];
      const rec =
        totalBudget == null || recurrenceOutside
          ? recCands[0]
          : recCands.find((c) => usedDurationSoFar() + c.dauerMin * RECURRENCE.anzahl <= totalBudget);
      if (rec) {
        teile.push(
          Object.assign(
            { typ: 'Wiederkehr' as const, baustein: rec.kennung, dauerMin: rec.dauerMin },
            RECURRENCE,
            recurrenceOutside ? { ausserhalbBudget: true } : {}
          )
        );
      }
    }

    // Named methods that no chain step could take: add them as an extra phase where the validator allows it.
    const verankert: Array<{ baustein: string; schritt: string }> = [];
    const nichtVerankert: Array<{ baustein: string; grund: string; merkmal?: string }> = [...currentDroppedMentions];
    const minTotal = (nodes: ArrangementNode[]) =>
      nodes.reduce((sum, n) => {
        if (n.typ === 'Einsatz') return sum + Math.max(blocks.get(n.baustein)!.dauerMin, slotSum(n));
        if (n.typ === 'Wiederkehr') return sum + (n.ausserhalbBudget ? 0 : (n.dauerMin || 0) * (n.anzahl || 1));
        return sum;
      }, 0);
    /**
     * Runde 2, Vorschlag 4: a named method that needs (nearly) the whole time ("Stationenlernen, 90 Minuten") becomes the
     * main phase of the lesson instead of being dropped; an opening and a closing step of the chain stay where time is left.
     * Repetitions in later lessons (Wiederkehr) belong to the chain's practice and go with it.
     */
    let hauptphaseGesetzt = false;
    let hauptphaseAnnahme = '';
    const alsHauptphase = (b: Baustein, node: EinsatzNode, budget: number): boolean => {
      // Only a method that needs most of the time; a shorter one is left to the search for another chain (planen).
      if (b.dauerMin > budget || b.dauerMin < 0.75 * budget) return false;
      // A check named in the text ("Wiederholung zur Klausur") is the occasion, not the lesson (a graded test as the
      // lesson has its own check step).
      if (b.lernfunktion[0] === 'diagnose') return false;
      // The method the chain is named after ("direkte Instruktion") is the chain, not a phase in it.
      if (b.kennung === kette.id || fold(kette.label).includes(fold(b.name.split(' (')[0]))) return false;
      const stepOf = (n: ArrangementNode) => (n.typ === 'Einsatz' ? steps.find((st) => st.id === n.kettenschritt) : undefined);
      const einsaetze = teile.filter((n): n is EinsatzNode => n.typ === 'Einsatz');
      const erster = einsaetze[0] && stepOf(einsaetze[0])?.rolle === 'rand' ? einsaetze[0] : undefined;
      const letzter = einsaetze.length > 1 && stepOf(einsaetze[einsaetze.length - 1])?.rolle === 'rand' ? einsaetze[einsaetze.length - 1] : undefined;
      const passt = (nodes: ArrangementNode[]) =>
        minTotal(nodes) <= budget && !validator.validate(wrap(nodes)).meldungen.some((m) => m.schwere === 'Fehler');
      ohneKette = true;
      const versuche: ArrangementNode[][] = [
        [...(erster ? [erster] : []), node, ...(letzter ? [letzter] : [])],
        ...(erster ? [[erster, node]] : []),
        ...(letzter ? [[node, letzter]] : []),
        [node]
      ];
      let neu = versuche.find(passt);
      // A method for practice or application assumes first knowledge from earlier lessons; as the main phase it says so.
      const vorher = kontext.vorhanden;
      const fehlt = (b.vorbedingung || []).filter((z) => !(vorher || []).includes(z));
      if (!neu && fehlt.length) {
        kontext.vorhanden = [...(vorher || []), ...fehlt];
        neu = versuche.find(passt);
        if (!neu) {
          if (vorher) kontext.vorhanden = vorher;
          else delete kontext.vorhanden;
        }
      }
      if (!neu) {
        ohneKette = false;
        return false;
      }
      const bleiben = new Set(neu.filter((n): n is EinsatzNode => n.typ === 'Einsatz' && n !== node));
      const bleibendeSchritte = schritte.filter((sch) => [...bleiben].some((n) => n.kettenschritt === sch.schritt));
      teile.splice(0, teile.length, ...neu);
      if (checkBaustein && ![...bleiben].some((n) => n.baustein === checkBaustein)) checkBaustein = undefined;
      // The node keeps no chain step: the steps it replaces are no longer open.
      offen.length = 0;
      offenGruende.length = 0;
      const pos = erster && bleiben.has(erster) ? 1 : 0;
      schritte.splice(0, schritte.length, ...bleibendeSchritte);
      schritte.splice(pos, 0, {
        schritt: 'zusatz',
        label: 'Hauptphase (im Text genannt)',
        ziel: states(b.nachbedingung).join(', '),
        baustein: b.kennung,
        name: b.name,
        slots: [],
        alternativen: []
      });
      recordUsed(b.kennung);
      verankert.push({ baustein: b.kennung, schritt: 'Hauptphase' });
      hauptphaseAnnahme = `„${b.name}“ braucht mindestens ${b.dauerMin} min und ist deshalb die Hauptphase für die ganze Zeit${bleiben.size ? ' (mit Einstieg oder Abschluss)' : ''
        }; die übrigen Schritte von „${kette.label}“ entfallen.${kontext.vorhanden !== vorher ? ` Vorausgesetzt wird, was die Methode verlangt: ${states(fehlt).join(', ')} (aus früheren Stunden).` : ''
        }`;
      return true;
    };
    for (const b of mentioned) {
      if (used.has(b.kennung)) {
        verankert.push({ baustein: b.kennung, schritt: anchoredAt.get(b.kennung) || 'Teil einer Phase' });
        continue;
      }
      // An uncovered need names the method's field (merkmal), e.g. raumbedarf in a stated lecture hall.
      const luecke = rahmenLuecke(b, a);
      if (luecke) {
        nichtVerankert.push({ baustein: b.kennung, grund: luecke.grund, merkmal: luecke.merkmal });
        continue;
      }
      if ((rang.get(b.reichweite) ?? 0) > 3) {
        nichtVerankert.push({ baustein: b.kennung, grund: 'Reichweite größer als ein einzelner Ablauf' });
        continue;
      }
      const node = fill({ typ: 'Einsatz', baustein: b.kennung, dauerMin: b.dauerMin }, b, true);
      if (totalBudget != null && minTotal(teile) + (node.dauerMin || 0) > totalBudget) {
        if (!hauptphaseGesetzt && alsHauptphase(b, node, totalBudget)) {
          hauptphaseGesetzt = true;
          continue;
        }
        nichtVerankert.push({ baustein: b.kennung, grund: `Zeitbudget reicht nicht (braucht mindestens ${b.dauerMin} min zusätzlich)` });
        continue;
      }
      let placed = false;
      for (let pos = 1; pos <= teile.length && !placed; pos++) {
        if (teile[pos - 1].typ === 'Wiederkehr') continue;
        const trial = [...teile.slice(0, pos), node, ...teile.slice(pos)];
        if (judge(trial).fehler === 0) {
          const before = teile[pos - 1];
          teile.splice(pos, 0, node);
          recordUsed(b.kennung);
          const prev = before.typ === 'Einsatz' ? blocks.get(before.baustein)?.name : undefined;
          verankert.push({ baustein: b.kennung, schritt: prev ? `Zusatzphase nach „${prev}“` : 'Zusatzphase' });
          schritte.splice(Math.min(pos, schritte.length), 0, {
            schritt: 'zusatz',
            label: 'Zusatzphase (im Text genannt)',
            ziel: states(b.nachbedingung).join(', '),
            baustein: b.kennung,
            name: b.name,
            slots: [],
            alternativen: []
          });
          placed = true;
        }
      }
      if (!placed) nichtVerankert.push({ baustein: b.kennung, grund: 'Voraussetzungen der Methode sind an keiner Stelle des Ablaufs erfüllt' });
    }

    let freiMin = 0;
    const arrangement = wrap(teile);
    if (checkBaustein) pruefBaustein.set(arrangement, checkBaustein);
    if (given(a.zeitMin)) {
      const budget = Number(a.zeitMin);
      arrangement.kontext!.zeitbudgetMin = budget;
      if (validator.validate(arrangement).dauerMin > budget) {
        const shrink = (n: ArrangementNode) => {
          if (n.typ === 'Einsatz') {
            (n.belegung || []).forEach((x) => shrink(x.inhalt));
            n.dauerMin = Math.max(blocks.get(n.baustein)!.dauerMin, slotSum(n));
          }
        };
        if (arrangement.ablauf.typ === 'Sequenz') arrangement.ablauf.teile.forEach(shrink);
      }
      // Use the lesson time: spread what is left over the chosen methods, up to what each method carries.
      const plain = teile.filter((n): n is EinsatzNode => n.typ === 'Einsatz' && !(n.belegung || []).length);
      // Hard budget clamp: if shrink still left a multi-step lesson (>= 25 min) over budget, scale plain steps down
      // proportionally to fit `budget` so we never accidentally fall back to unsequenced phase mode. Decision 3 (Jan,
      // 2026-12-07): no method goes below its minimum duration; the step selection already keeps the minimums within
      // the budget, so a plan that would need such a cut stays over budget and the check reports it.
      const overNow = validator.validate(arrangement).dauerMin - budget;
      if (overNow > 0 && budget >= KLEMME_AB_MIN && plain.length > 0) {
        const plainSum = plain.reduce((s, n) => s + (n.dauerMin || 5), 0);
        const nonPlainSum = validator.validate(arrangement).dauerMin - plainSum;
        const targetPlain = budget - nonPlainSum;
        const floorsMin = plain.map((n) => Math.max(5, blocks.get(n.baustein)!.dauerMin));
        if (targetPlain >= floorsMin.reduce((x, y) => x + y, 0)) {
          const scaled = plain.map((n, i) => Math.max(floorsMin[i], Math.floor(((n.dauerMin || 5) * targetPlain) / plainSum)));
          let rem = targetPlain - scaled.reduce((a, b) => a + b, 0);
          while (rem > 0) {
            let pick = 0;
            for (let i = 1; i < scaled.length; i++) if (scaled[i] > scaled[pick]) pick = i;
            scaled[pick] += 1;
            rem -= 1;
          }
          while (rem < 0) {
            let pick = -1;
            for (let i = 0; i < scaled.length; i++) if (scaled[i] > floorsMin[i] && (pick < 0 || scaled[i] > scaled[pick])) pick = i;
            if (pick < 0) break;
            scaled[pick] -= 1;
            rem += 1;
          }
          plain.forEach((n, i) => (n.dauerMin = scaled[i]));
        }
      }
      // Opening and closing steps are not stretched (Jan, 2026-12-04).
      const randSchritt = (n: EinsatzNode) =>
        !currentMentions.has(n.baustein) && steps.find((st) => st.id === n.kettenschritt)?.rolle === 'rand';
      // Main work phases grow first up to what the method carries (soft monolith cap of ~44% of budget in multi-step
      // lessons <= 90 min so one phase doesn't swallow the entire double period before other phases get time).
      const hauptSchritt = (n: EinsatzNode) => steps.find((st) => st.id === n.kettenschritt)?.rolle === 'haupt';
      const bm = (n: EinsatzNode) => blocks.get(n.baustein)!;
      const monolithSoftCap = plain.length >= 3 && budget <= 90 ? Math.round(budget * 0.42) : Infinity;
      const stufen: Array<{ max: (n: EinsatzNode, cur: number) => number; ziel: number }> = [
        { max: (n, cur) => (hauptSchritt(n) ? Math.max(cur, Math.min(obergrenze(bm(n)), monolithSoftCap)) : cur), ziel: budget },
        { max: (n, cur) => (randSchritt(n) ? cur : Math.max(cur, Math.min(obergrenze(bm(n)), monolithSoftCap))), ziel: budget },
        { max: (n, cur) => (randSchritt(n) ? cur : Math.max(cur, obergrenze(bm(n)))), ziel: budget },
        { max: (n, cur) => (randSchritt(n) ? Math.max(cur, Math.min(obergrenze(bm(n)), bm(n).dauerMin + RAND_SPIEL)) : cur), ziel: budget },
        { max: (n, cur) => (randSchritt(n) ? cur : Math.max(cur, obergrenze(bm(n), false))), ziel: budget },
        {
          max: (n, cur) =>
            randSchritt(n)
              ? Math.max(cur, Math.min(obergrenze(bm(n), false), Math.max(bm(n).dauerMin, Math.round(budget * 0.22))))
              : Math.max(cur, obergrenze(bm(n), false)),
          ziel: Math.ceil(budget * 0.9)
        }
      ];
      for (const st of stufen) {
        const jetzt = validator.validate(arrangement).dauerMin;
        if (jetzt >= st.ziel || !plain.length) continue;
        const cur = plain.map((n) => n.dauerMin || bm(n).dauerMin);
        const grown = stretch(
          plain.map((n, i) => ({ min: bm(n).dauerMin, max: st.max(n, cur[i]), cur: cur[i] })),
          cur.reduce((x, y) => x + y, 0) + (st.ziel - jetzt)
        );
        plain.forEach((n, i) => (n.dauerMin = grown[i]));
      }
      // Zeitdeckel (Testbranch ketten-fix-v2-sprint, generisch über Facetten): eine Darbietung der Lehrkraft nimmt
      // höchstens ein Viertel kurzer Stunden ein (Primarstufe höchstens 12 min), ein Gespräch im Plenum in Einheiten über
      // 120 min höchstens 35 min. Frei gewordene Minuten gehen an die übrigen Arbeitsschritte bis zu deren Datengrenze.
      if (!PACING_AUS && plain.length >= 2) {
        const langeStufe = LANGE_DARBIETUNG_STUFEN.has(String(a.bildungsstufe || ''));
        const deckel = (n: EinsatzNode): number => {
          const b = bm(n);
          let d = Infinity;
          if (darbietung(b) && !langeStufe) d = Math.min(a.bildungsstufe === 'primar' ? 12 : 20, Math.round(budget * 0.25));
          if (budget > 120 && String((b.interaktion || [])[0] || '').startsWith('plenum')) d = Math.min(d, 35);
          return Math.max(b.dauerMin, d);
        };
        const vorher = plain.map((n) => n.dauerMin || bm(n).dauerMin);
        const gekappt = plain.map((n, i) => Math.min(vorher[i], deckel(n)));
        const freiGeworden = vorher.reduce((x, y) => x + y, 0) - gekappt.reduce((x, y) => x + y, 0);
        if (freiGeworden > 0) {
          const empfaenger = (n: EinsatzNode, i: number) => !randSchritt(n) && gekappt[i] === vorher[i] && deckel(n) === Infinity;
          const grown = stretch(
            plain.map((n, i) => ({
              min: bm(n).dauerMin,
              max: empfaenger(n, i) ? Math.max(gekappt[i], obergrenze(bm(n), false)) : gekappt[i],
              cur: gekappt[i]
            })),
            vorher.reduce((x, y) => x + y, 0)
          );
          // Was die übrigen Schritte nicht aufnehmen, bleibt beim gekappten Schritt: der Deckel lässt keine Minuten offen.
          let rest = vorher.reduce((x, y) => x + y, 0) - grown.reduce((x, y) => x + y, 0);
          for (let i = 0; i < grown.length && rest > 0; i++) {
            const zurueck = Math.min(rest, vorher[i] - grown[i]);
            if (zurueck > 0) (grown[i] += zurueck), (rest -= zurueck);
          }
          plain.forEach((n, i) => (n.dauerMin = grown[i]));
        }
      }
      const frei = budget - validator.validate(arrangement).dauerMin;
      if (frei >= 5) freiMin = frei;
    }
    const istMehrsitzig = kette.id === 'pbl-siebensprung' || kette.id === 'projektlernen';
    const teilsitzungHinweis =
      istMehrsitzig && given(a.zeitMin) && Number(a.zeitMin) <= 90 && (a.termine == null || Number(a.termine) <= 1)
        ? `Teilsitzung (partial_of_pattern): „${kette.label}“ ist ein mehrsitziges Arrangement; dieser Plan bildet eine kohärente ${Number(a.zeitMin)}-Min.-Teilsitzung innerhalb des Gesamtzyklus ab.`
        : '';
    const altersUeberforderungHinweis =
      a.bildungsstufe === 'primar' &&
        Boolean(currentRawText) &&
        /\b(?:wissenschaftlich\w*\s+quellen|erorterung|eroerterung|literaturreview|facharbeit|hausarbeit|seminararbeit|quellenkritik)\b/i.test(
          currentRawText
        )
        ? 'Hinweis zur Altersangemessenheit: Die genannte Aufgabenform (z. B. wissenschaftliche Quellenanalyse oder Erörterung) liegt deutlich über dem typischen Anspruch der Primarstufe — Aufgabe stark vereinfachen oder mündlich/bildgestützt anleiten.'
        : '';
    const annahmen = [
      ...(currentTechAsked ? [] : ['Keine Angabe zur Ausstattung: Methoden ohne Internet, KI und Einzelgeräte werden bevorzugt.']),
      ...bindungsAnnahmen,
      ...(hauptphaseAnnahme ? [hauptphaseAnnahme] : []),
      ...(teilsitzungHinweis ? [teilsitzungHinweis] : []),
      ...(altersUeberforderungHinweis ? [altersUeberforderungHinweis] : []),
      ...(freiMin
        ? [
          `${freiMin} min der Stunde sind nicht verplant: Die Methoden werden nicht über ihre Dauer hinaus gestreckt. Nutze die Zeit für Übergänge, Aufräumen oder eine weitere Phase.`
        ]
        : [])
    ];

    const r = validator.validate(arrangement);
    const ergebnis: AblaufErgebnis = {
      modus: 'ablauf',
      kette: { id: kette.id, label: kette.label },
      schritte,
      offen,
      ...(offenGruende.length ? { offenGruende } : {}),
      verankert,
      nichtVerankert,
      annahmen,
      arrangement,
      // Ablaufprüfung (Jan, 2026-12-04): Vorprodukt, Dauer, fachfremde Vorlage, Wiederholung, Phasenpassung.
      ablaufBefunde: pruefeAblauf(arrangement, data),
      pruefung: {
        gueltig: r.gueltig,
        dauerMin: r.dauerMin,
        ...(r.dauerAusserhalbMin ? { dauerAusserhalbMin: r.dauerAusserhalbMin } : {}),
        endzustand: states(r.endzustand),
        meldungen: r.meldungen
      }
    };
    leitSpuren.set(ergebnis, { vorschlaege: leitVorschlaege, werte: planWerte });
    return ergebnis;
  }

  // Topic part of the request: numbers and framing words removed, so "45 Minuten" vs "90 Minuten" keeps the seed.
  const topicSeed = (folded: string) =>
    folded
      .replace(/[^a-z]+/g, ' ')
      .split(' ')
      .filter((w) => w.length > 2 && !FRAME_WORDS.has(w))
      .join(' ');

  /** Wishes that narrow the choice without changing the setting; relaxed in this order when no valid plan is possible. */
  const RELAXABLE: Array<[string, string]> = [
    ['maxVorbereitung', 'wenig Vorbereitung'],
    ['anleitung', 'Anleitungsgrad'],
    ['engagement', 'Aktivitätsform'],
    ['interaktion', 'Sozialform'],
    ['reichweite', 'Reichweite'],
    ['ansatz', 'didaktischer Ansatz']
  ];

  /** Situation of the lesson: the room (stated, or assumed from subject and goal) with what it offers, literacy, dates. */
  function setzeSituation(a: MatchRequest, psychomotor: boolean) {
    currentSituation = baueSituation(a, data, { ...currentSituationKontext, psychomotorisch: psychomotor });
  }

  /** Methods a result offers: the whole sequence, or the first six proposals of a single phase. */
  function chosenBlocks(r: MatchResult): string[] {
    if (r.modus === 'phase') return r.vorschlaege.slice(0, 6).map((v) => v.baustein);
    const out: string[] = [];
    const walk = (node: unknown) => {
      if (!node || typeof node !== 'object') return;
      const n = node as Record<string, unknown>;
      if (typeof n.baustein === 'string') out.push(n.baustein);
      for (const key of ['teile', 'begleitend', 'optionen']) if (Array.isArray(n[key])) (n[key] as unknown[]).forEach(walk);
      if (Array.isArray(n.belegung)) n.belegung.forEach((x) => walk((x as { inhalt?: unknown }).inhalt));
      if (n.haupt) walk(n.haupt);
    };
    walk(r.arrangement?.ablauf);
    return out;
  }

  /** Method placed at the check step of each plan, keyed by the plan's arrangement (the check step may carry no chain id). */
  const pruefBaustein = new WeakMap<object, string>();

  /**
   * Rule messages of the answer, and the text list of notes filled from them ("Text (Quelle)"):
   * - genannter-wunsch-bleibt for a named method in the result that a warning or an assumed room speaks against;
   * - each fit rule whose situation part holds and that sets back methods (not keinTausch), without a method: among the
   *   proposals of a single phase for the catalogue (why the order moved, n20), in a plan only when a chosen method is
   *   concerned (M4, Musterszenarien 2026-12-03);
   * - the warnings of the chosen methods (in a single phase they stand at each proposal, so the notes leave them out);
   * - nachweis-passt-zum-ziel when the plan's check step yields none of the wanted forms of proof (W5: said, not relaxed);
   * - one sicherheitshinweis per answer when methods work hands-on in a practical room or subject: it stands at the first
   *   such method, names up to two others and lists all of them in bausteine.
   */
  function mitRegelmeldungen(r: MatchResult, lage: { raum: string; area: string; mentions: Set<string>; situation: Situation; text?: string }): MatchResult {
    const a = r.kriterien as MatchRequest;
    const chosen = [...new Set(chosenBlocks(r))].map((id) => blocks.get(id)).filter((b): b is Baustein => Boolean(b));
    const genannt: Regelmeldung[] = [];
    const warnungen: Regelmeldung[] = [];
    const wo = r.modus === 'phase' ? 'unter den Vorschlägen' : 'im Ablauf';
    const wunsch = regeln.regel('genannter-wunsch-bleibt');
    for (const b of chosen) {
      const w = passung(b, a);
      warnungen.push(...w);
      const raumAngenommen = !lage.situation.raumGenannt && raumFehlt(b, lage.situation).length > 0;
      if (wunsch && lage.mentions.has(b.kennung) && (w.length || raumAngenommen)) {
        genannt.push(regeln.meldung(wunsch.id, b, wunsch.text.replace(/\{methode\}/g, b.name).replace('im Ablauf', wo))!);
      }
    }
    // The builders are shared with regelmeldungenNeuPruefen (regeln.ts), which checks an answer again after a change.
    // Runde 2 (Musterszenarien 2026-12-03): an assumed room is no source of danger; only the room the request names counts.
    const ausMethoden = sicherheitsRegelmeldung(regeln, chosen, lage.situation.raumGenannt ? lage.raum : '', lage.area, r.modus);
    // Test 300 (2026-12-05): the text itself can name the danger (Knallgas, Blutentnahme, Hallenbad …) when no chosen method
    // works hands-on; a text saying the safety equipment is missing always speaks.
    const ausText = textSicherheitsRegelmeldung(regeln, lage.text);
    const fehlendeAusstattung = (ausText[0]?.text || '').includes('So nicht durchführen');
    const sicherheit = fehlendeAusstattung || !ausMethoden.length ? ausText : ausMethoden;
    // M4 (Musterszenarien 2026-12-03): in a plan a situation rule speaks only when a chosen method is concerned; among the
    // proposals of a single phase it says why the catalogue order moved.
    const lageMeldungen = lageRegelmeldungen(regeln, r.modus === 'ablauf' ? chosen : methoden, regelLage(a));
    const pruefung = r.modus === 'ablauf' && r.arrangement ? pruefBaustein.get(r.arrangement) : undefined;
    const nachweisMeldung =
      r.modus === 'ablauf' ? nachweisRegelmeldung(regeln, pruefung ? blocks.get(pruefung) : undefined, r.nachweis?.formen || [], label) : [];
    const meldungen = [...genannt, ...lageMeldungen, ...warnungen, ...nachweisMeldung, ...sicherheit];
    if (!meldungen.length) return r;
    r.regelmeldungen = meldungen;
    // In a single phase the method warnings stand at each proposal; situation-level messages (no method) stay in the notes.
    const hinweise = (r.modus === 'phase' ? meldungen.filter((m) => m.wirkung !== 'warnt' || !m.baustein) : meldungen).map(alsText);
    const neu = [...(r.hinweise || [])];
    for (const h of hinweise) if (!neu.includes(h)) neu.push(h);
    if (neu.length) r.hinweise = neu;
    return r;
  }

  /**
   * Notes from the check of the plan (U7), so an incomplete or warned plan never goes out without a word:
   * - first, one sentence per open step with its reason (offenGruende), led by „Der Ablauf ist unvollständig.“ when the
   *   check fails;
   * - then every validator message the plan does not carry by design (imAufbauErwartet; the open step replaces R-04 at
   *   /ablauf) and no rule message says already (R-06 comes as fit rule), with its rule code and the phase it speaks about.
   */
  function mitPruefmeldungen(r: MatchResult): MatchResult {
    if (r.modus !== 'ablauf' || !r.pruefung || !r.arrangement) return r;
    const kette = r.kette ? chains.get(r.kette.id) : undefined;
    const schrittLabel = (id: string) => kette?.schritte.find((st) => st.id === id)?.label || (r.schritte || []).find((st) => st.schritt === id)?.label || id;
    const offen = (r.offenGruende || []).map((o) => `Der Schritt „${schrittLabel(o.schritt)}“ ist offen: ${o.grund}`);
    if (offen.length && !r.pruefung.gueltig) offen[0] = `Der Ablauf ist unvollständig. ${offen[0]}`;
    const teile = r.arrangement.ablauf.typ === 'Sequenz' ? r.arrangement.ablauf.teile : [r.arrangement.ablauf];
    // The phase a message speaks about: the top-level node of its path, named by its chain step (or the step the core
    // listed for it) and its method.
    const phase = (pfad: string): string | undefined => {
      const m = /^\/ablauf(?:\/teile\/(\d+))?/.exec(pfad);
      const node = m?.[1] != null ? teile[Number(m[1])] : r.arrangement!.ablauf.typ === 'Sequenz' ? undefined : r.arrangement!.ablauf;
      if (!node || (node.typ !== 'Einsatz' && node.typ !== 'Wiederkehr')) return undefined;
      const b = blocks.get(node.baustein);
      const name = b?.name || node.baustein;
      const label =
        node.typ === 'Wiederkehr'
          ? wiederkehrZeile(node, b).phaseLabel
          : (node.kettenschritt && schrittLabel(node.kettenschritt)) || (r.schritte || []).find((st) => st.baustein === node.baustein)?.label;
      return label ? `Phase „${label}“: ${name}` : `Methode „${name}“`;
    };
    const gesagt = [...(r.hinweise || []), ...(r.regelmeldungen || []).map((m) => m.text)];
    const pruef = r.pruefung.meldungen
      .filter((m) => !imAufbauErwartet(m) && m.regel !== 'R-06' && !gesagt.some((h) => h.includes(m.meldung)))
      .map((m) => {
        const wo = phase(m.pfad);
        return `${m.meldung} (Prüfregel ${m.regel}${wo ? `, ${wo}` : ''})`;
      });
    if (offen.length || pruef.length) r.hinweise = [...offen, ...(r.hinweise || []), ...pruef];
    return r;
  }

  function zuordnen(anfrage: MatchRequest = {}): MatchResult {
    const r = mitRegelmeldungen(planen(anfrage), {
      raum: lastRoom,
      area: lastArea,
      mentions: lastMentions,
      situation: lastSituation,
      text: typeof anfrage.text === 'string' ? anfrage.text : undefined
    });
    const fertig = mitLesehinweis(mitPruefmeldungen(mitSchrifthinweis(mitHilfen(mitBegleitzielen(r, lastSituation), lastNamedHelps), lastSituation)), anfrage.text, lastSituation);
    const datenschutz = datenschutzHinweis(typeof anfrage.text === 'string' ? anfrage.text : undefined);
    if (datenschutz && !(fertig.hinweise || []).includes(datenschutz)) fertig.hinweise = [datenschutz, ...(fertig.hinweise || [])];
    return fertig;
  }

  /**
   * Der Text sagt, dass Lesen noch unsicher ist („können noch nicht gut lesen“), ohne dass Lesen ganz ausgeschlossen
   * ist (ohneSchrift ohne „lesen“): kein Filter, nur ein schlichter Hinweis, die Lesemethoden zu prüfen.
   */
  function mitLesehinweis(r: MatchResult, text: unknown, situation: Situation): MatchResult {
    if (typeof text !== 'string' || !LESEN_UNSICHER.test(fold(text)) || situation.ohneSchrift.includes('lesen')) return r;
    const h = 'Lesen ist laut Text noch unsicher; prüfe bei den gewählten Methoden, ob sie Lesen verlangen und ob die Lerngruppe das schafft.';
    const neu = [...(r.hinweise || [])];
    if (!neu.includes(h)) neu.push(h);
    r.hinweise = neu;
    return r;
  }

  /**
   * The whole group cannot read or write (ohneSchrift of the request): methods whose schriftbedarf asks for it are
   * already left out (rahmen). The data state a literacy need for only part of the methods, so the answer says
   * - that the chosen methods without a stated need still have to be checked by the teacher, and
   * - clearly when the filter leaves no proposal at all.
   */
  function mitSchrifthinweis(r: MatchResult, situation: Situation): MatchResult {
    const ohne = situation.ohneSchrift.filter((x) => x === 'lesen' || x === 'schreiben');
    if (!ohne.length) return r;
    const kannNicht = ohne.length === 2 ? 'lesen und schreiben' : ohne[0];
    const verlangt = ohne.length === 2 ? 'Lesen oder Schreiben' : ohne[0] === 'lesen' ? 'Lesen' : 'Schreiben';
    const ohneWas = ohne.length === 2 ? 'Lesen und Schreiben' : verlangt;
    const neu = [...(r.hinweise || [])];
    const add = (h: string) => {
      if (!neu.includes(h)) neu.push(h);
    };
    if (r.modus === 'phase' && !r.vorschlaege.length) {
      const n = r.ausgeschlossen.rahmen.filter((x) => x.merkmal === 'schriftbedarf').length;
      if (n) {
        add(
          `Keine Methode übrig: ${n} ${n === 1 ? 'Methode scheidet' : 'Methoden scheiden'} aus, weil sie ${verlangt} verlang${n === 1 ? 't' : 'en'} und die Lerngruppe nicht ${kannNicht} kann.`
        );
      }
    }
    const ohneAngabe = [...new Set(chosenBlocks(r))].filter((id) => {
      const b = blocks.get(id);
      return b && !(b.schriftbedarf || []).length;
    });
    if (ohneAngabe.length) {
      add(
        `Die Lerngruppe kann nicht ${kannNicht}: Methoden, die laut Daten ${verlangt} verlangen, sind ausgeschlossen. Für die übrigen Methoden ist kein Schriftbedarf angegeben; prüfe vor dem Einsatz, ob sie ohne ${ohneWas} auskommen.`
      );
    }
    if (neu.length) r.hinweise = neu;
    return r;
  }

  /** Name of an accompanying goal inside a sentence ("soziales Lernen"). */
  const begleitzielImSatz = (code: string) => values(scheme('begleitziel')).find((w) => w.id === code)?.imSatz || label('begleitziel', code);
  const BEGLEITSTRANG_FOKUS: Record<string, string> = {
    selbstregulation: 'mit einer Frage nach dem eigenen Vorgehen beim Lernen',
    sozial: 'mit Blick auf die Zusammenarbeit in der Gruppe'
  };

  /**
   * Accompanying goals (Paket D, D3). They never choose the chain; here they add to the answer:
   * - per goal selbstregulation or sozial a short accompanying strand at the end (plans only): the shortest method with
   *   function metakognition, learning state lernen-reflektiert and at most 5 minutes that carries the goal, whose needs
   *   the situation covers and that no rule warns against; not placed in the plan, but proposed to take over;
   * - for sprache no strand, but the note on language helps in step 3;
   * - the rule begleitziel-braucht-termine when the request names no dates or only one.
   */
  function mitBegleitzielen(r: MatchResult, situation: Situation): MatchResult {
    const a = r.kriterien as MatchRequest;
    const ziele = list(a.begleitziel);
    if (!ziele.length) return r;
    const neu = [...(r.hinweise || [])];
    const add = (h: string) => {
      if (!neu.includes(h)) neu.push(h);
    };
    if (r.modus === 'ablauf' && r.arrangement) {
      const imPlan = new Set(chosenBlocks(r));
      const grade = (b: Baustein) => ['A', 'B', 'C'].indexOf(rankingGrade(b.evidenz) ?? 'D') + 1 || 4;
      // One method per strand entry: a later goal takes the next method, never one an earlier goal already proposed.
      const vergeben = new Set<string>();
      const strang = ziele
        .filter((z) => z !== 'sprache')
        .map((z) => {
          // Not in the plan, no rule warning, room need met: a proposal must not duplicate a planned method or carry a
          // warning, and "Bedarf gedeckt" covers the room (review D3).
          const b = methoden
            .filter(
              (m) =>
                m.lernfunktion.includes('metakognition') &&
                (m.nachbedingung || []).includes('lernen-reflektiert') &&
                m.dauerMin <= 5 &&
                traegtBegleitziel(m, z) &&
                !imPlan.has(m.kennung) &&
                !vergeben.has(m.kennung) &&
                !ungedeckterBedarf(m, a, situation, data) &&
                !raumFehlt(m, situation).length &&
                !passung(m, a).length
            )
            .sort(
              (x, y) =>
                x.dauerMin - y.dauerMin ||
                grade(x) - grade(y) ||
                Number(x.status !== 'kuratiert') - Number(y.status !== 'kuratiert') ||
                x.kennung.localeCompare(y.kennung)
            )[0];
          if (b) vergeben.add(b.kennung);
          return b
            ? {
              begleitziel: z,
              baustein: b.kennung,
              name: b.name,
              dauerMin: b.dauerMin,
              position: 'ende' as const,
              grund: `Trägt das Begleitziel ${begleitzielImSatz(z)}: ${b.name} am Ende der Stunde (${b.dauerMin} min), ${BEGLEITSTRANG_FOKUS[z]}. Ein Vorschlag zum Übernehmen; er steht nicht im Ablauf.`
            }
            : null;
        })
        .filter((x): x is NonNullable<typeof x> => x !== null);
      if (strang.length) r.begleitstrang = strang;
    }
    if (ziele.includes('sprache')) {
      add(`Begleitziel ${label('begleitziel', 'sprache')}: Hilfen für die Sprache (etwa Wortspeicher oder Satzanfänge) ordnest du in Schritt 3 den Phasen zu.`);
    }
    const termine = given(a.termine) ? Number(a.termine) : situation.termine;
    for (const m of begleitzielRegelmeldung(regeln, ziele, termine, begleitzielImSatz)) {
      r.regelmeldungen = [...(r.regelmeldungen || []), m];
      add(alsText(m));
    }
    if (neu.length) r.hinweise = neu;
    return r;
  }

  /** Named helps: listed under genannteHilfen and noted, never placed (they go to the phases in step 3). */
  function mitHilfen(r: MatchResult, hilfen: string[]): MatchResult {
    if (!hilfen.length) return r;
    r.genannteHilfen = [...hilfen];
    const neu = [...(r.hinweise || [])];
    for (const id of hilfen) {
      const h = `‚${blocks.get(id)?.name || id}‘ ist eine Hilfe und wird in Schritt 3 den Phasen zugeordnet`;
      if (!neu.includes(h)) neu.push(h);
    }
    r.hinweise = neu;
    return r;
  }

  /** Room, subject area, named methods and situation of the last planning run, kept past their reset for the notes. */
  let lastRoom = '';
  let lastArea = '';
  let lastMentions = new Set<string>();
  let lastNamedHelps: string[] = [];
  let lastSituation: Situation = keineSituation();

  const mitNachweis = (n: MatchResult['nachweis'] | null) => (n ? { nachweis: n } : {});

  function planen(anfrage: MatchRequest = {}): MatchResult {
    // Former name of the room field, still accepted: "lernort" is free for the institution (school, company).
    if ('lernort' in anfrage) {
      const { lernort, ...rest } = anfrage;
      anfrage = given(rest.raum) || !given(lernort) ? rest : { ...rest, raum: lernort };
    }
    anfrage = check(anfrage);
    // Accompanying goals leave the text before anything else reads it: with or without them the same chain, topic and
    // seed (Paket D, D3). Read from the text, they count like the field, unless the caller states the field.
    const begleitGelesen = given(anfrage.text) ? liesBegleitziele(String(anfrage.text)) : null;
    if (begleitGelesen?.codes.length) anfrage = { ...anfrage, text: begleitGelesen.rest };
    currentRawText = given(anfrage.text) ? fold(String(anfrage.text)) : '';
    currentProfil = undefined;
    currentE50 = E50_AUS || !given(anfrage.text) ? null : detectMatrixTraitsFromText(String(anfrage.text)).matrixScore;
    // Runde 2, Vorschlag 5: in grade 1 or 2 most learners cannot write yet; without a writing goal, writing methods come last.
    currentSchreibanfang =
      /\b(?:klasse|kl\.?|jahrgang(?:sstufe)?|jgst\.?)\s*[12]\b(?![.,]\d)|\b[12]\.\s*(?:klasse|schuljahr)\b|\b(?:erst|zweit)klass\w*|\bschulanfang\w*/.test(currentRawText) &&
      !/\b(?:(?:ab|auf|nach|mit|recht|vor|ver|grob|erst)?schreib|buchstab)|\bschrift\w*|\bdiktat\w*|\bwort(?:er)?\s+(?:auf|ab)schreib/.test(currentRawText);
    currentSemanticScores = new Map(
      // Text relevance is measured on the topic words only: "Klasse 8" or "45 Minuten" must not favour a method.
      given(anfrage.text)
        ? semantic
          .rankMethods(
            String(anfrage.text)
              .split(/[^\p{L}]+/u)
              .filter((w) => w.length > 2 && !FRAME_WORDS.has(fold(w)))
              .join(' '),
            35
          )
          .map((h) => [h.kennung, h.score] as [string, number])
        : []
    );
    if (anfrage.semanticScores) {
      for (const [k, s] of Object.entries(anfrage.semanticScores)) {
        if (typeof s === 'number' && s > 0) {
          const prev = currentSemanticScores.get(k) ?? 0;
          currentSemanticScores.set(k, Math.max(prev, Math.min(1, s)));
        }
      }
    }
    try {
      const gelesen: ReturnType<typeof lesen> = given(anfrage.text)
        ? lesen(String(anfrage.text), given(anfrage.bildungsstufe) ? String(anfrage.bildungsstufe) : undefined)
        : { kriterien: {}, erkannt: [], offen: [], typisierung: { zwecke: [] } };
      if (begleitGelesen?.codes.length) {
        gelesen.kriterien.begleitziel = begleitGelesen.codes;
        gelesen.erkannt.push({ feld: 'begleitziel', wert: begleitGelesen.codes, beleg: begleitGelesen.belege.join(', ') });
      }
      const a: MatchRequest = { ...gelesen.kriterien };
      Object.keys(anfrage).forEach((k) => {
        if (k !== 'text' && given(anfrage[k])) a[k] = anfrage[k];
      });
      // What the caller states beats what the text suggests: an explicit zielart drops a zieltyp read from the text.
      const zieltypFromText = !given(anfrage.zieltyp) && given(a.zieltyp);
      if (zieltypFromText && given(anfrage.zielart)) delete a.zieltyp;
      // Szenariotest Runde 2, Vorschlag 1: a stated learning action (FMT 3.0, F03) chooses the chain when the request
      // states no goal kind; it beats a goal kind read from the text, not a stated one or a goal type the text names.
      const nachHandlung = given(anfrage.handlung) ? ZIELART_NACH_HANDLUNG[String(anfrage.handlung)] : undefined;
      // A learning action read from the text chooses the chain only when the text names no goal kind of its own.
      const nachHandlungText =
        !given(anfrage.handlung) && typeof gelesen.kriterien.handlung === 'string' && !given(gelesen.kriterien.zielart)
          ? ZIELART_NACH_HANDLUNG[gelesen.kriterien.handlung]
          : undefined;
      let handlungAnnahme: Annahme | null = null;
      currentGenannteHandlungen = [anfrage.handlung, anfrage.handlung2, gelesen.kriterien.handlung, gelesen.kriterien.handlung2]
        .filter((h): h is string => typeof h === 'string' && h !== '');
      delete a.handlung;
      delete a.handlung2;
      // A project the text names ("Projektwoche") is a form of lesson, not a guess: it keeps its chain.
      const formAusText = VERB_CHAINS.some(([re, w]) => (w.ansatz || []).includes('offen') && re.test(withoutNegated(currentRawText)));
      // Vocational training in a practical room keeps its complete action (D5): carrying out, investigating or making
      // something is part of it.
      const vollstaendigeHandlung = a.bildungsstufe === 'berufsbildung' && PRAXISRAEUME.has(String(a.raum ?? ''));
      // "Wiederholung zur Klausur", "üben": a practice the text names leads to the practice chain (planen), whatever the action.
      const uebenAusText = gelesen.erkannt.some(
        (e) => e.feld === 'lernfunktion' && !String(e.beleg).startsWith('semantisch') && list(e.wert).includes('konsolidierung')
      );
      if (nachHandlung && !given(anfrage.zielart) && !given(anfrage.zieltyp) && !given(a.zieltyp) && !formAusText && !vollstaendigeHandlung && !uebenAusText) {
        a.zielart = nachHandlung.zielart;
        if (nachHandlung.ansatz && !given(anfrage.ansatz)) a.ansatz = nachHandlung.ansatz;
        handlungAnnahme = {
          feld: 'zielart',
          wert: nachHandlung.zielart,
          grund: `Zielart „${label('zielart', nachHandlung.zielart)}“ angenommen, weil die Lernhandlung „${nachHandlung.label}“ ist.`
        };
      } else if (nachHandlung?.ansatz && normZielart(String(a.zielart ?? '')) === nachHandlung.zielart && !given(anfrage.ansatz) && !given(a.zieltyp)) {
        a.ansatz = nachHandlung.ansatz;
      }
      currentVariante = given(a.variante) ? Number(a.variante) : 0;
      delete a.variante;
      // Methods named in a negated phrase ("keine Gruppenarbeit") are no wish for them.
      const detected = given(anfrage.text) ? mentionDetector.detect(withoutNegated(currentRawText)) : [];
      // A named help is never a phase: it leaves the mentions and is only named in the answer.
      currentNamedHelps = detected.filter((m) => m.hilfe).map((m) => m.kennung);
      currentMentions = new Set(detected.filter((m) => !m.hilfe).map((m) => m.kennung));
      const mainMentions = new Set(detected.filter((m) => m.main).map((m) => m.kennung));
      currentSeed = topicSeed(currentRawText);
      // The goal kind conditioning (stated, or the goal kind of the stated chain) is a sports goal: without a stated
      // subject, the subject area sport is assumed and named under pflichtangaben.angenommen; read from the text in
      // another subject ("Konditionstraining in Biologie"), it is the topic, not the chain.
      const zielartKette = given(a.zieltyp) ? chains.get(String(a.zieltyp))?.zielart || [] : [];
      const kondition = zielartKette.includes('kondition') || (!given(a.zieltyp) && a.zielart === 'kondition');
      const fachAnnahmen: Annahme[] = [];
      if (kondition && !given(a.fachbereich)) {
        a.fachbereich = 'sport';
        fachAnnahmen.push({
          feld: 'fachbereich',
          wert: 'sport',
          grund: 'Kein Fach angegeben: Sport angenommen, weil die Zielart Kondition ist.'
        });
      } else if (kondition && a.fachbereich !== 'sport') {
        if (zieltypFromText) delete a.zieltyp;
        if (a.zielart === 'kondition' && !given(anfrage.zielart)) delete a.zielart;
      }
      currentArea = given(a.fachbereich) ? String(a.fachbereich) : '';
      {
        const uri = given(anfrage.fach) ? subjects.schulfachUri(String(anfrage.fach)) : null;
        const id = uri ? uri.slice(uri.lastIndexOf('/') + 1) : gelesen.fach?.quelle === 'schulfach' ? gelesen.fach.id : '';
        currentFach = id && fachBereichVon.get(id) === currentArea ? id : '';
      }
      const themaUndFach = given(anfrage.text) ? extractSubjectAndTopic(String(anfrage.text)) : { fach: null, thema: null };
      if (given(anfrage.thema)) themaUndFach.thema = String(anfrage.thema);
      currentSituationKontext = {
        ...(themaUndFach.thema ? { thema: themaUndFach.thema } : {}),
        fachErkannt: Boolean(gelesen.fach || themaUndFach.fach),
        ...(fachAnnahmen.length ? { sportAusKondition: true } : {})
      };
      currentNegatedInteractions = negatedInteractions(currentRawText);
      currentNegatedMethods = negatedMethods(currentRawText);
      // A method named only to rule it out ("kein Lehrervortrag") is no wish for it.
      currentMentions = new Set([...currentMentions].filter((id) => !currentNegatedMethods.has(id)));
      currentHints = new Map(
        schrittwahl.hinweisGewicht && given(anfrage.text)
          ? [...hintDetector.detect(withoutNegated(currentRawText))].filter(([id]) => !currentMentions.has(id) && !currentNegatedMethods.has(id))
          : []
      );
      // A name that also has an everyday meaning ("Leistungsmessung" in maths) is no wish for a method that does not fit the subject or room.
      currentMentions = new Set(
        [...currentMentions].filter((id) => {
          const b = blocks.get(id);
          if (!b) return false;
          // The method's own name is a wish: it stays (subject to the checks below), keeps its warning and gets the rule
          // genannter-wunsch-bleibt. A synonym may be an everyday word.
          if (currentArea && (b.fachbereichUngeeignet || []).includes(currentArea) && !mainMentions.has(id)) {
            currentDroppedMentions.push({ baustein: id, grund: `im Fachbereich ${label('fachbereich', currentArea)} als ungeeignet markiert` });
            return false;
          }
          // "Vorbereitung auf die Klassenarbeit" names a test without asking for one.
          if (b.lernfunktion[0] === 'diagnose' && !list(a.liefert).includes('lernstand-diagnostiziert')) return false;
          // Kept (Abbau Zeile 9, bis Paket B), see docs/qualitaet/2026-11-27-fmt2-abbau.md.
          const roomOnly = nurSonderraum(b);
          const roomNamed = given(a.raum) && raumKlasse(a.raum) !== '';
          if (roomOnly && !(roomNamed || currentArea === 'sport' || BEWEGUNG_ZIELARTEN.has(String(a.zielart)))) return false;
          return true;
        })
      );
      // Equipment counts as "asked for" when the request states it, wants digital methods, runs online, or uses a PC room.
      const explicitNoPc = leseSignale({
        text: currentRawText,
        felder: {},
        bereich: '',
        kettePruefung: false,
        technikNichtGefragt: false,
        schrittWissensart: []
      }).gilt('kein-pc-text');
      currentTechAsked =
        given(a.maxTechnik) ||
        Boolean(a.ohneInternet) ||
        Boolean(a.ohneKI) ||
        (!explicitNoPc && (a.raum === 'computerraum' || a.raum === 'digital' || a.fachausstattungArt === 'rechner')) ||
        list(a.ansatz).includes('digital-ki') ||
        list(a.raumzeit).some((r) => r === 'distanz' || r === 'asynchron') ||
        /\b(?:digital\w*|online|internet|app|apps)\b/.test(currentRawText) ||
        KI_ALS_WERKZEUG.test(currentRawText);
      const fromText = (feld: string) => (given(anfrage[feld]) ? undefined : gelesen.erkannt.find((e) => e.feld === feld));
      const guessedFn = Boolean(fromText('lernfunktion')?.beleg.startsWith('semantisch'));
      // The topic names the subject only by a topic word: no subject in the request, none from the core's detector, no
      // subject word read by the rules.
      const fachText = fromText('fachbereich');
      const fachAusThema =
        Boolean(themaUndFach.fachAusThema) &&
        !gelesen.fach &&
        !given(anfrage.fachbereich) &&
        !given(anfrage.fach) &&
        !(fachText && !fachText.beleg.startsWith('Thema:'));
      currentGuessedAnsatz = Boolean(fromText('ansatz')?.beleg.startsWith('semantisch'));
      // Test 300 (2026-12-05): "Künstliche Intelligenz und Verantwortung" or "KI" as the topic planned AI methods without
      // devices. An AI method fills a step only when AI is asked for as a tool; an approach only guessed from the topic
      // words ("semantisch: Digitales & KI-gestütztes Lernen") does not ask for it.
      currentKiAsked = (list(a.ansatz).includes('digital-ki') && !currentGuessedAnsatz) || KI_ALS_WERKZEUG.test(currentRawText);
      // "… mit anschließender Leistungskontrolle, 45 Minuten" plans a lesson that ends with a check, not the check alone.
      const checkInLesson = Boolean(fromText('liefert')) && given(a.zeitMin) && Number(a.zeitMin) >= 30;
      // "Lesen üben, 45 min" names an activity for the whole lesson; only a phase word ("Einstieg", "Sicherung") asks for one phase.
      const fnBeleg = fromText('lernfunktion')?.beleg || '';
      const activityOnly =
        Boolean(fnBeleg) && fnBeleg.split(', ').every((w) => ACTIVITY_WORD.test(w)) && !PHASE_WORD.test(currentRawText.replace(STAGE_PHASE, ' '));
      const hasPhase =
        (list(a.lernfunktion).length && !guessedFn && !activityOnly) || (list(a.liefert).length && !checkInLesson);
      const isFullLessonBudget = given(a.zeitMin) && Number(a.zeitMin) >= 45;
      // A stated lesson length without an explicit phase word ("Einstieg", "Sicherung") means a whole lesson.
      const isLessonWithoutPhaseWord = given(anfrage.text) && given(a.zeitMin) && Number(a.zeitMin) >= 40 && !hasPhase;
      // W13: a text without time but with subject, stage or goal still becomes a plan (one assumed lesson, named under
      // pflichtangaben.angenommen); only a text that asks for one phase or one method stays a phase.
      const isPlanWithoutTime =
        given(anfrage.text) &&
        !given(a.zeitMin) &&
        !hasPhase &&
        !SINGLE_METHOD_WORD.test(currentRawText) &&
        // A subject guessed from the topic alone ("Fotosynthese") is no frame.
        ((given(a.fachbereich) && !fromText('fachbereich')?.beleg.startsWith('Thema:')) || given(a.bildungsstufe) || given(a.zielart));
      const modus =
        a.modus ||
        ((given(a.zieltyp) && !zieltypFromText) ||
          // A task chain read from the text (experiment, speaking) names the activity, not a whole lesson: with a phase
          // word ("Dialoge üben in der Sicherungsphase") the request stays one phase.
          ((a.zielart || (a.zieltyp && !(zieltypFromText && hasPhase && AUFGABEN_KETTEN.has(String(a.zieltyp))))) && (!hasPhase || isFullLessonBudget)) ||
          isLessonWithoutPhaseWord ||
          isPlanWithoutTime ||
          checkInLesson
          ? 'ablauf'
          : 'phase');
      // Planning profile of the draft: stated, from the Bildungsstufe (and company words in the text), else assumed.
      const profilWahl = data.planungsprofile?.profile?.length
        ? waehlePlanungsprofil(data.planungsprofile.profile, {
          planungsprofil: given(a.planungsprofil) ? String(a.planungsprofil) : undefined,
          bildungsstufe: given(a.bildungsstufe) ? String(a.bildungsstufe) : undefined,
          text: given(anfrage.text) ? String(anfrage.text) : undefined
        })
        : null;
      currentProfil = profilWahl && !profilWahl.angenommen ? profilWahl.profil.id : undefined;
      const profilAnnahme: Annahme[] = profilWahl?.angenommen
        ? [
          {
            feld: 'planungsprofil',
            wert: profilWahl.profil.id,
            grund: `Keine Bildungsstufe angegeben: Planungsprofil „${label('planungsprofil', profilWahl.profil.id)}“ angenommen.`
          }
        ]
        : [];
      const head = {
        kriterien: a,
        erkannt: gelesen.erkannt,
        offen: FIELDS.filter((f) => f.stufe && !given(a[f.feld])).map((f) => f.feld),
        ...(gelesen.fach ? { fach: gelesen.fach } : {}),
        ...(gelesen.typisierung && (gelesen.typisierung.zwecke.length || gelesen.typisierung.ebene)
          ? { typisierung: { ...gelesen.typisierung, hinweis: TYP_LESEN_HINWEIS } }
          : {}),
        ...(profilWahl ? { planungsprofil: profilWahl.profil.id } : {})
      };
      // Required details and what was assumed, read from the request as the caller sent it (before any assumed time).
      const anfrageSituation = { ...a };
      const pflichtangaben = (psychomotor: boolean, extra: Annahme[] = []): Situation['pflichtangaben'] => {
        const p = baueSituation(anfrageSituation, data, { ...currentSituationKontext, psychomotorisch: psychomotor }).pflichtangaben;
        // An assumed subject area still counts as missing (like an assumed room); the room follows from it (gym).
        let fehlt = fachAnnahmen.length && !currentSituationKontext.fachErkannt && !p.fehlt.includes('fach-und-thema') ? ['fach-und-thema' as const, ...p.fehlt] : p.fehlt;
        // A goal only guessed from the text (semantic reading) does not fill the gap "ziel"; it is named below (W13).
        const zielGeraten = guessedFn && !given(a.zielart) && !given(a.zieltyp) && !list(a.liefert).length;
        if (zielGeraten && !fehlt.includes('ziel')) fehlt = ['ziel', ...fehlt];
        // A subject guessed from a topic word only is assumed: like an assumed subject area it still counts as missing.
        if (fachAusThema && !fehlt.includes('fach-und-thema')) fehlt = ['fach-und-thema', ...fehlt];
        // The subject: guessed from a topic word only ("Klimawandel" → Geografie), or not recognised at all.
        const fachAnnahme: Annahme[] = fachAusThema
          ? [{ feld: 'fach', wert: themaUndFach.fach, grund: `Kein Fach genannt: ${themaUndFach.fach} angenommen aus dem Thema.` }]
          : fehlt.includes('fach-und-thema') && currentSituationKontext.thema && !given(a.fachbereich) && !currentSituationKontext.fachErkannt
            ? [{ feld: 'fach', wert: null, grund: 'Fach nicht erkannt: ohne Fachbezug geplant.' }]
            : [];
        // The guessed goal is named, so it can be corrected (W13).
        const zielVermutet: Annahme[] =
          // An assumed goal kind (listed in extra) is the goal of the plan: the guessed function is not listed as well.
          guessedFn && !given(a.zielart) && !given(a.zieltyp) && !list(a.liefert).length && list(a.lernfunktion).length && !extra.some((x) => x.feld === 'zielart')
            ? [
              {
                feld: 'lernfunktion',
                wert: list(a.lernfunktion)[0],
                grund: `Ziel „${label('lernfunktion', String(list(a.lernfunktion)[0]))}“ vermutet aus dem Text.`
              }
            ]
            : [];
        // The written form of a graded test as the lesson is assumed (nachweisWunsch), so it is named.
        const nachweisAnnahme: Annahme[] =
          !given(a.nachweis) && benoteterTestAlsStunde(a) ? [{ feld: 'nachweis', wert: 'schriftlich', grund: NACHWEIS_ANNAHME }] : [];
        return { fehlt, angenommen: [...fachAnnahmen, ...fachAnnahme, ...p.angenommen, ...zielVermutet, ...extra, ...nachweisAnnahme, ...profilAnnahme] };
      };
      if (modus === 'phase') {
        const psychomotor = BEWEGUNG_ZIELARTEN.has(String(a.zielart));
        setzeSituation(a, psychomotor);
        return Object.assign(head, phase(a, { zielart: Boolean(fromText('zielart')), lernfunktion: guessedFn }), {
          pflichtangaben: pflichtangaben(psychomotor),
          ...mitNachweis(nachweisWunsch(a))
        });
      }
      let chainGuessed = false;
      let chainInferred = false;
      const ansatzList = list(a.ansatz);
      /** Goal kind assumed because the request names none (sport → movement, otherwise concepts). */
      const zielAnnahmen: Annahme[] = handlungAnnahme ? [handlungAnnahme] : [];
      let wahl: Kettenwahl | null = a.zieltyp
        ? waehleKette(data.ketten, { zieltyp: String(a.zieltyp) })
        : given(a.zielart)
          ? waehleKette(data.ketten, { zielart: String(a.zielart), ansatz: ansatzList })
          : null;
      /** Woher die Regelkette kommt; die gelernte Kettenwahl überstimmt nur schwache Gründe (modellDarf). */
      let regelGrund = wahl
        ? a.zieltyp
          ? given(anfrage.zieltyp) ? 'zieltyp' : 'zieltyp-text'
          : given(anfrage.zielart) ? (anfrage.zielartAusText === true ? 'zielart-signal' : 'zielart') : 'zielart-leser'
        : '';
      const ohneZiel = !given(a.zieltyp) && !given(a.zielart);
      if (!wahl && (given(anfrage.text) || ohneZiel)) {
        chainInferred = given(anfrage.text);
        const nimmAn = (zielart: string, grund: string) => {
          zielAnnahmen.push({ feld: 'zielart', wert: zielart, grund });
          return waehleKette(data.ketten, { zielart, ansatz: ansatzList });
        };
        const practising = !guessedFn && list(a.lernfunktion)[0] === 'konsolidierung';
        const verb = given(anfrage.text) ? VERB_CHAINS.find(([re]) => re.test(withoutNegated(currentRawText)))?.[1] : undefined;
        // Sport assumes movement only where learners can move: no room named, or the room offers space to move.
        const raumLage = baueSituation(a, data, currentSituationKontext);
        if (a.fachbereich === 'sport' && (!raumLage.raumGenannt || raumLage.bietet.has('bewegungsflaeche'))) {
          regelGrund = 'sport';
          wahl = nimmAn(
            'bewegung',
            given(a.zielart)
              ? `Für die Zielart „${label('zielart', String(a.zielart))}“ gibt es keinen Ablauf: Bewegung angenommen, weil das Fach Sport ist.`
              : 'Keine Zielart angegeben: Bewegung angenommen, weil das Fach Sport ist.'
          );
        } else if (practising) {
          regelGrund = 'uebung';
          wahl = waehleKette(data.ketten, { zielart: 'prozeduren', ansatz: ['uebung'] });
        } else if (verb) {
          regelGrund = 'verb';
          wahl = waehleKette(data.ketten, verb);
          chainGuessed = Boolean(wahl);
        }
        // Like sport → movement: Ethik, Philosophie and Religion without a stated or text-read goal assume judging
        // (from secondary school on).
        // It wins over an approach the text only suggests (semantic guess), not over one it names.
        const urteilsFach = gelesen.fach ? URTEILS_FAECHER.get(gelesen.fach.id) : undefined;
        const zielAusText = list(a.lernfunktion).length > 0 && !guessedFn;
        // "bitte nicht diskutieren", "keine Diskussion": judging or discussing the text rules out speaks against the assumption.
        const verneint = (re: RegExp) => re.test(currentRawText) && !re.test(withoutNegated(currentRawText));
        const urteilenVerneint =
          VERB_CHAINS.some(([re, w]) => w.zielart === 'urteilen' && verneint(re)) || verneint(/\b(?:diskussion|diskutier|debatt)\w*/);
        // Not in primary school: Religion or Ethik lessons there mostly build concepts.
        if (!wahl && urteilsFach && a.bildungsstufe !== 'primar' && !given(a.zielart) && !zielAusText && !urteilenVerneint && (!ansatzList.length || currentGuessedAnsatz)) {
          regelGrund = 'urteilsfach';
          wahl = nimmAn('urteilen', `Ziel Urteilsbildung angenommen, weil das Fach ${urteilsFach} ist.`);
        }
        // Vocational education in a practical room (workshop, teaching kitchen, specialist room) without another goal works on a
        // complete action (FMT 2.0, Paket D, D5); assumed and named.
        if (!wahl && a.bildungsstufe === 'berufsbildung' && PRAXISRAEUME.has(String(a.raum ?? '')) && !zielAusText) {
          regelGrund = 'praxisraum';
          wahl = nimmAn(
            'handlung',
            `Keine Zielart angegeben: ${label('zielart', 'handlung')} angenommen, weil die Ausbildung im Praxisraum stattfindet.`
          );
        }
        // "Gruppenarbeit", "Partnerarbeit" or "kooperativ" in the text name a social form, not a sequence of goals: read
        // from the text, the cooperative approach does not choose the chain on its own (WLO-Realtest 2026-12-11: 3 of 20
        // such plans fit). A stated approach still does.
        const kettenAnsatz = fromText('ansatz') ? ansatzList.filter((x) => x !== 'kooperativ') : ansatzList;
        if (!wahl && kettenAnsatz.length) {
          wahl = waehleKette(data.ketten, { ansatz: kettenAnsatz });
          if (wahl) regelGrund = 'ansatz';
        }
        // The learning action the text names ("die Lernenden sollen untersuchen") chooses the chain where nothing else
        // in the text does (Lesetest 2026-12-04); a stated action does so earlier, before the text's own signals.
        if (!wahl && nachHandlungText && !formAusText && !vollstaendigeHandlung && !uebenAusText) {
          regelGrund = 'handlung';
          zielAnnahmen.push({
            feld: 'zielart',
            wert: nachHandlungText.zielart,
            grund: `Zielart „${label('zielart', nachHandlungText.zielart)}“ angenommen, weil die Lernenden laut Text „${nachHandlungText.label}“ sollen.`
          });
          wahl = waehleKette(data.ketten, { zielart: nachHandlungText.zielart, ansatz: nachHandlungText.ansatz ?? ansatzList });
        }
        // Elementarbereich: Angebote setzen am Spiel als Lernform an (Gemeinsamer Rahmen der Länder für die frühe Bildung,
        // JMK/KMK 2004). Ohne anderes Ziel ein spielbasiertes Angebot statt des Konzeptaufbaus mit Transfer, der in ein kurzes
        // Angebot ohne Schrift nicht passt.
        // Für Kinder unter drei das Angebot der Krippe. Passt das Angebot nicht in den Rahmen, folgt die Erkundung (general).
        const unterDrei = UNTER_DREI.test(currentRawText) || U3_ROH.test(given(anfrage.text) ? String(anfrage.text) : '');
        const elementarKette = chains.get(unterDrei ? 'angebot-unter-drei' : 'spielbasiert');
        if (!wahl && a.bildungsstufe === 'elementar' && elementarKette && !zielAusText) {
          regelGrund = 'elementar';
          zielAnnahmen.push({
            feld: 'zieltyp',
            wert: elementarKette.id,
            grund: `${given(a.zielart) ? `Die Zielart „${label('zielart', String(a.zielart))}“ hat keine eigene Kette` : 'Keine Zielart angegeben'}: im Elementarbereich ${unterDrei ? 'ein Angebot für Kinder unter drei' : 'ein spielbasiertes Angebot'} angenommen.`
          });
          wahl = { kette: elementarKette, grund: 'angenommen' };
          chainGuessed = true;
        }
        if (!wahl) {
          regelGrund = 'standard';
          // An old goal kind without a chain of its own (e.g. metakognitiv) was stated: say so instead of "none given".
          wahl = nimmAn(
            'konzepte',
            given(a.zielart)
              ? `Die Zielart „${label('zielart', String(a.zielart))}“ hat keine eigene Kette: Konzepte angenommen.`
              : 'Keine Zielart angegeben: Konzepte angenommen.'
          );
        }
      }
      // PS-I-Regel (Schrittpassung 2026-12-12, Sinha & Kapur 2021): erst erkunden, dann erklären hilft beim konzeptuellen
      // Lernen ab der Sekundarstufe, nicht in der Grundschule. Dort wird eine Erkunden-zuerst-Kette (5E, Problemlösen, PBL),
      // die nur aus der Zielart folgt, zum Konzeptaufbau. Als Ablauf oder Vorgehen gewünscht („forschend“, „untersuchen“,
      // „5E“, „PBL“, Feld zieltyp) bleibt sie (Lesetest: 7 Grundschulfälle mit „untersuchen“ verloren sonst das Erkunden).
      if (
        wahl &&
        ERKUNDEN_ZUERST.has(wahl.kette.id) &&
        a.bildungsstufe === 'primar' &&
        wahl.grund === 'zielart'
      ) {
        const konzept = data.ketten.find((k) => k.id === 'konzeptaufbau');
        if (konzept) {
          zielAnnahmen.push({
            feld: 'zieltyp',
            wert: 'konzeptaufbau',
            grund: `In der Grundschule Konzeptaufbau statt „${wahl.kette.label}“: Erkunden vor dem Erklären hilft dort nachweislich wenig.`
          });
          wahl = { kette: konzept, grund: wahl.grund };
          regelGrund = 'ps-i';
        }
      }
      // Wertebasierte Kettenwahl (Kettenfix 2026-12-17, Bericht 3.10/3.11): Sind mindestens drei Stundenmerkmale gesetzt
      // (etwa vom Sprachmodell der Nutzenden gelesen oder im Baukasten gewählt), wählt eine feste Gewichtstabelle die Kette
      // aus ihnen, der genannten Zielart und den genannten Lernhandlungen. Viele Werte dämpfen eine einzelne Fehlerkennung;
      // die tragenden Werte werden genannt. Ein genannter Zieltyp bleibt; eine aus dem Text gelesene Zielart zählt nicht mit.
      const angaben = {
        ...Object.fromEntries(STUNDENMERKMALE.map((m) => [m, given(anfrage[m]) ? String(anfrage[m]) : undefined])),
        ...Object.fromEntries(ZUSATZMERKMALE.map((m) => [m, anfrage[m]])),
        zielart: given(anfrage.zielart) && anfrage.zielartAusText !== true ? String(anfrage.zielart) : undefined,
        handlung: given(anfrage.handlung) ? String(anfrage.handlung) : undefined,
        handlung2: given(anfrage.handlung2) ? String(anfrage.handlung2) : undefined,
        merkmale: anfrage.merkmale
      };
      // Merkmale der Ketten (data/elementmerkmale.json) rechnen mit, wenn data/elementgewichte.json sie gewichtet (arten.kette).
      const ek = data.elementwahl?.kette;
      const esKette = ek ? elementStunde(anfrage) : undefined;
      const ketteZusatz =
        ek && esKette
          ? (id: string) => ({
              wert: elementteil(ek.gewichte, ek.profile[id], esKette),
              gruende: elementGruende(ek.gewichte, ek.profile[id], esKette, 3).map((g) => ({ feld: g.merkmal, wert: g.wert, beitrag: g.beitrag }))
            })
          : undefined;
      const nachMerkmalen = data.kettenwerte ? werteKette(data.kettenwerte, angaben, (id) => chains.has(id), anfrage.merkmalsverteilung, ketteZusatz) : null;
      const werteWahl = given(anfrage.zieltyp) ? null : nachMerkmalen;
      // Lernhandlungen tragen ihre Bezeichnung aus ZIELART_NACH_HANDLUNG (das Vokabular actions ist kein Schema hier).
      const grundText = ({ feld, wert }: { feld: string; wert: string }) => {
        // Das Fach liest der Stundenleser als Klartext, es hat kein Vokabular.
        if (feld === 'fach') return `Fach „${wert}“`;
        // Merkmale, die nur der Stundenleser mit 85 Köpfen liest, tragen ihre Bezeichnung aus data/elementmerkmale.json.
        const amElement = FELD_BEZEICHNUNG[feld] ? undefined : data.elementwahl?.merkmale[merkmalAmElement(feld)];
        if (amElement) return `${amElement.name} „${amElement.werte[wert] ?? wert}“`;
        return `${FELD_BEZEICHNUNG[feld] ?? feld} „${feld === 'handlung' || feld === 'handlung2' ? (ZIELART_NACH_HANDLUNG[wert]?.label ?? wert) : label(feld, wert)}“`;
      };
      const werteKetteGewaehlt = werteWahl ? chains.get(werteWahl.kette) : undefined;
      if (werteWahl && werteKetteGewaehlt) {
        const traeger = werteWahl.gruende.map(grundText);
        zielAnnahmen.push({
          feld: 'zieltyp',
          wert: werteKetteGewaehlt.id,
          grund: `Ablauf „${werteKetteGewaehlt.label}“ aus den Stundenmerkmalen gewählt (Gewichtstabelle, ${Math.round(werteWahl.p * 100)} %)${traeger.length ? `; tragend: ${traeger.join(', ')}` : ''}.`
        });
        wahl = { kette: werteKetteGewaehlt, grund: 'werte' };
        chainGuessed = true;
        regelGrund = 'werte';
      }
      // Gelernte Kettenwahl (Kettenfix 2026-12-16): wo die Kette aus dem Text erschlossen wird (keine genannte Kette, keine
      // genannte Zielart; eine vom Server aus dem Text gelesene Zielart zählt als erschlossen), wählt das Modell eine andere
      // Kette, wenn es sie mit Vorsprung vor der Regelkette sieht. Eine Kette, die der Rahmen nicht füllen kann, weicht wie
      // eine aus einem Verb geratene dem Konzeptaufbau.
      if (
        data.kettenmodell &&
        regelGrund !== 'werte' &&
        given(anfrage.text) &&
        !given(anfrage.zieltyp) &&
        (!given(anfrage.zielart) || anfrage.zielartAusText === true) &&
        (KETTENMODELL_ALLE || modellDarf(data.kettenmodell, regelGrund, wahl?.kette.id))
      ) {
        const m = modellKette(data.kettenmodell, String(anfrage.text), lesen(String(anfrage.text)).kriterien, wahl?.kette.id);
        const kette = m ? data.ketten.find((k) => k.id === m.kette) : undefined;
        if (m && kette) {
          zielAnnahmen.push({
            feld: 'zieltyp',
            wert: kette.id,
            grund: `Ablauf „${kette.label}“ aus dem Text geschätzt (gelernte Kettenwahl, ${Math.round(m.p * 100)} %).`
          });
          wahl = { kette, grund: 'modell' };
          chainGuessed = true;
          regelGrund = `modell:${regelGrund}`;
        }
      }
      // Other chains for the stated goal kind, for the caller to choose from.
      const art = normZielart(given(a.zielart) && !a.zieltyp ? String(a.zielart) : undefined);
      let ketten: Funktionskette[] = wahl
        ? [wahl.kette, ...(art ? data.ketten.filter((k) => k !== wahl!.kette && (k.zielart || []).includes(art)) : [])]
        : [];
      if (!ketten.length) {
        return Object.assign(head, {
          modus: 'ablauf' as const,
          hinweis: 'Kein Zieltyp bestimmbar. Bitte zieltyp angeben: ' + data.ketten.map((k) => k.id).join(', ') + '.',
          pflichtangaben: pflichtangaben(false)
        });
      }
      setzeSituation(a, bewegungsKette(ketten[0]));
      // Too little time for the chain's phases (at least five minutes each): offer methods for one phase instead.
      // Counted with all steps of the chain: a step a short lesson may leave out (entfaelltBisMin) does not make a
      // 20-minute slot a full sequence.
      const phasen = planSteps(ketten[0], { ...a, zeitMin: undefined }).length;
      if (!given(a.modus) && given(a.zeitMin) && phasen * 5 > Number(a.zeitMin)) {
        return Object.assign(head, phase(a, { zielart: Boolean(fromText('zielart')), lernfunktion: guessedFn }), {
          hinweis: `${Number(a.zeitMin)} Minuten reichen nicht für einen Ablauf „${ketten[0].label}“ mit ${phasen} Phasen. Vorschläge für eine einzelne Phase; für einen verkürzten Ablauf modus „ablauf“ angeben.`,
          pflichtangaben: pflichtangaben(bewegungsKette(ketten[0]), zielAnnahmen),
          ...mitNachweis(nachweisWunsch(a, ketten[0]))
        });
      }
      // Without a time frame a plan would take every method at full length; assume the usual session instead.
      const zeitAngenommen = !given(a.zeitMin);
      const angenommeneZeit = standardzeit(a.bildungsstufe);
      if (zeitAngenommen) a.zeitMin = angenommeneZeit;
      let res = ablauf(a, ketten[0]);
      res.kettenGrund = regelGrund || undefined;
      const einheit = a.bildungsstufe === 'elementar' ? 'ein Angebot' : angenommeneZeit === STANDARD_STUNDE_MIN ? 'eine Stunde' : 'eine Doppelstunde';
      const zeitAnnahme = `Keine Zeitangabe: ${einheit} von ${angenommeneZeit} Minuten angenommen.`;
      if (zeitAngenommen) res.annahmen = [...(res.annahmen || []), zeitAnnahme];
      // A chain guessed from a verb that the frame cannot fill (e.g. too few people) gives way to the general concept chain.
      // In the Elementarbereich the general chain is the exploration, which also fits short offers without writing (a
      // transfer step as in the concept chain does not; evaluation/elementarbereich/LIESMICH.md).
      const general = (a.bildungsstufe === 'elementar' && chains.get('erkundung')) || chains.get('konzeptaufbau');
      // A step that only a method of another subject fills counts as not planned (a hands-on physics demo is no opener
      // for a history lesson); the general chain gets its chance, and the guessed chain stays if that is no better.
      const fremdBesetzt = (r: typeof res) =>
        given(a.fachbereich) &&
        (r.schritte || []).some((s) => {
          const b = blocks.get(s.baustein);
          const fb = b?.fachbereich || [];
          return !!b && !currentMentions.has(b.kennung) && fb.length > 0 && !fb.includes(String(a.fachbereich)) && !fb.includes('uebergreifend');
        });
      // Im Elementarbereich zählt auch ein Ablauf über der Zeit als nicht planbar: kurze Angebote sind dort die Regel.
      const zuLang = (r: typeof res) => a.bildungsstufe === 'elementar' && given(a.zeitMin) && (r.pruefung?.dauerMin ?? 0) > Number(a.zeitMin);
      if (chainGuessed && general && (!res.pruefung?.gueltig || fremdBesetzt(res) || zuLang(res))) {
        const tried = ketten[0].label;
        const retry = ablauf(a, general);
        if (retry.pruefung?.gueltig && !zuLang(retry) && !(res.pruefung?.gueltig && !zuLang(res) && fremdBesetzt(retry))) {
          const grund = res.pruefung?.gueltig && !zuLang(res)
            ? `Ablauf „${tried}“ ließ sich hier nur mit einer Methode eines anderen Fachs füllen`
            : `Ablauf „${tried}“ war mit diesem Rahmen nicht vollständig planbar`;
          const zeitDazu = zeitAngenommen && !(retry.annahmen || []).includes(zeitAnnahme) ? [zeitAnnahme] : [];
          res = Object.assign(retry, { annahmen: [...(retry.annahmen || []), ...zeitDazu, `${grund}; stattdessen „${general.label}“.`] });
          ketten = [general];
        }
      }
      // A method the text names but the inferred chain has no time for: try a chain with a step it can fill.
      // A task chain read from the text (Test 300) is as open to this as an inferred chain.
      const crowdedOut = chainInferred || (zieltypFromText && AUFGABEN_KETTEN.has(String(a.zieltyp)))
        ? (res.nichtVerankert || []).filter((n) => n.grund.startsWith('Zeitbudget')).map((n) => blocks.get(n.baustein)!)
        : [];
      const triedChains = new Set<string>();
      const placedBefore = (res.verankert || []).map((v) => v.baustein);
      for (const b of crowdedOut) {
        const tried = ketten[0];
        triedChains.add(tried.id);
        // Only chains of the same kind of goal: a movement chain for a movement lesson, a classroom chain otherwise.
        const psychomotorTried = bewegungsKette(tried);
        const fitsChain = (k: Funktionskette) =>
          !triedChains.has(k.id) &&
          bewegungsKette(k) === psychomotorTried &&
          k.schritte.some((st) => b.lernfunktion.some((f) => st.funktion.includes(f)) && closure(b.nachbedingung || []).has(st.ziel));
        // The general concept chain first, then the others in catalogue order.
        const retryOrder = [...data.ketten].sort((x, y) => Number(y.id === 'konzeptaufbau') - Number(x.id === 'konzeptaufbau'));
        for (const k of retryOrder.filter(fitsChain)) {
          triedChains.add(k.id);
          setzeSituation(a, bewegungsKette(k));
          const retry = ablauf(a, k);
          const inTime = !given(a.zeitMin) || (retry.pruefung?.dauerMin ?? 0) <= Number(a.zeitMin);
          const placed = new Set((retry.verankert || []).map((v) => v.baustein));
          if (retry.pruefung?.gueltig && inTime && placed.has(b.kennung) && placedBefore.every((id) => placed.has(id))) {
            res = Object.assign(retry, {
              annahmen: [
                ...(retry.annahmen || []),
                `„${b.name}“ passte zeitlich nicht in den Ablauf „${tried.label}“; stattdessen „${k.label}“.`
              ]
            });
            ketten = [k];
            break;
          }
        }
        if (ketten[0] !== tried) break;
      }
      setzeSituation(a, bewegungsKette(ketten[0]));
      // Still no valid plan: relax one wish at a time that only narrows the choice, and say which one.
      // Only an uncovered function (R-04) can be helped this way; wishes the caller stated as fields stay.
      const uncovered = (res.pruefung?.meldungen || []).some((x) => x.regel === 'R-04' && x.schwere === 'Fehler');
      if (!res.pruefung?.gueltig && uncovered) {
        const placedBefore = (res.verankert || []).map((v) => v.baustein);
        for (const [feld, label] of RELAXABLE) {
          if (!given(a[feld]) || given(anfrage[feld])) continue;
          const relaxed: MatchRequest = { ...a };
          delete relaxed[feld];
          setzeSituation(relaxed, bewegungsKette(ketten[0]));
          const retry = ablauf(relaxed, ketten[0]);
          const inTime = !given(a.zeitMin) || (retry.pruefung?.dauerMin ?? 0) <= Number(a.zeitMin);
          const placed = new Set((retry.verankert || []).map((v) => v.baustein));
          if (retry.pruefung?.gueltig && inTime && placedBefore.every((id) => placed.has(id))) {
            setzeSituation(a, bewegungsKette(ketten[0]));
            res = Object.assign(retry, {
              annahmen: [
                ...(retry.annahmen || []),
                `Mit der Vorgabe „${label}“ (${feld}) war kein vollständiger Ablauf möglich; der Vorschlag hält sie nicht ein.`
              ]
            });
            break;
          }
        }
      }
      const geplant = new Set((res.schritte || []).map((s) => s.baustein));
      // The next best sequences of the value table, as far as their phases fit the time; beside a stated chain also the best.
      const passtInZeit = (k: Funktionskette) => planSteps(k, { ...a, zeitMin: undefined }).length * 5 <= Number(a.zeitMin);
      const naechste = (werteWahl ? werteWahl.weitere : nachMerkmalen ? [nachMerkmalen, ...nachMerkmalen.weitere] : []).flatMap((w) => {
        const k = chains.get(w.kette);
        if (!k || k.id === res.kette?.id || !passtInZeit(k)) return [];
        return [{ id: k.id, label: k.label, p: Math.round(w.p * 1000) / 1000, gruende: w.gruende.map(grundText) }];
      });
      const andere: NonNullable<AblaufMatchResult['weitereKetten']> = [...naechste, ...ketten.slice(1).filter((k) => !naechste.some((n) => n.id === k.id)).map((k) => ({ id: k.id, label: k.label }))];
      // The features decide; a chain the language model names instead comes second (evaluation/kettenfix/parameterlisten/DIREKTE-KETTE.md).
      const genannt = given(anfrage.zieltyp) ? undefined : chains.get(String(list(anfrage.kettennennung)[0]));
      const zweite = genannt && genannt.id !== res.kette?.id && passtInZeit(genannt) ? genannt : undefined;
      const weitereKetten = zweite
        ? [{ ...(andere.find((k) => k.id === zweite.id) ?? { id: zweite.id, label: zweite.label }), genannt: true as const }, ...andere.filter((k) => k.id !== zweite.id)]
        : andere;
      const grossformen = grossformenFuer(a, ketten.find((k) => k.id === res.kette?.id) ?? ketten[0], geplant);
      // Merkmale der Ansätze (data/elementmerkmale.json) ordnen mit (evaluation/elementwahl/ERGEBNIS.md).
      const ea = data.elementwahl?.ansatz;
      const esAnsatz = ea ? elementStunde(anfrage) : undefined;
      const ansatzZusatz =
        ea && esAnsatz
          ? (id: string) => {
              const profil = ea.profile[id.replace(/^approach\./, '')];
              return {
                wert: elementteil(ea.gewichte, profil, esAnsatz),
                gruende: elementGruende(ea.gewichte, profil, esAnsatz, 3).map((g) => ({ feld: g.merkmal, wert: g.wert, beitrag: g.beitrag }))
              };
            }
          : undefined;
      const ansaetze = data.ansatzwerte
        ? ansatzVorschlaege(data.ansatzwerte, angaben, anfrage.merkmalsverteilung, list(anfrage.ansatzfamilie).map(String), data.ansatzfamilien, ansatzZusatz)
        : [];
      return Object.assign(head, res, {
        ...(grossformen.length ? { grossformen } : {}),
        ...(ansaetze.length ? { ansatzVorschlaege: ansaetze.map((x) => ({ id: x.id, label: x.label, p: Math.round(x.p * 1000) / 1000, gruende: x.gruende.map(grundText), ...(x.genannt ? { genannt: true as const } : {}) })) } : {}),
        weitereKetten,
        ...(werteWahl?.knapp && res.kette?.id === werteWahl.kette && weitereKetten[0]?.id === werteWahl.weitere[0].kette ? { kettenWahlKnapp: true } : {}),
        ...mitNachweis(nachweisWunsch(a, ketten[0])),
        pflichtangaben: pflichtangaben(bewegungsKette(ketten[0]), [
          ...zielAnnahmen,
          ...(zeitAngenommen ? [{ feld: 'zeit', wert: angenommeneZeit, grund: zeitAnnahme }] : [])
        ])
      });
    } finally {
      lastRoom = raumKlasse(currentSituation.raum);
      lastArea = currentArea;
      lastMentions = currentMentions;
      lastNamedHelps = currentNamedHelps;
      lastSituation = currentSituation;
      currentRawText = '';
      currentProfil = undefined;
      currentSemanticScores = new Map();
      currentMentions = new Set();
      currentHints = new Map();
      currentNamedHelps = [];
      currentDroppedMentions = [];
      currentAnchorStep = new Map();
      currentStepIndex = -1;
      currentStepMethoden = new Set();
      currentStepNurTypisch = false;
      currentStepHandlung = new Set();
      currentGenannteHandlungen = [];
    currentStepAufgabentyp = new Set();
      currentSeed = '';
      currentVariante = 0;
      currentTechAsked = false;
      currentKiAsked = false;
      currentArea = '';
      currentFach = '';
      currentNegatedInteractions = new Set();
      currentNegatedMethods = new Set();
      currentGuessedAnsatz = false;
      currentSituation = keineSituation();
      currentSituationKontext = {};
      currentStepRole = '';
      currentStepGebunden = false;
      currentPruefMindestMin = 0;
    }
  }

  return { zuordnen, lesen, felder, schema, pruefeFeld };
}
