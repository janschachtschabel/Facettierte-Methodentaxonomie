export * from './types.js';
export * from './rules.js';
export { createValidator } from './validate.js';
export { datenFuerStufe, methodenJeStufe, type Stufendauern } from './stufendauer.js';
export { sucheZweitenPlan, zweiterPlan, type OffeneMerkmale, type ZweiterPlan } from './zweiter-plan.js';
export type { FmtValidator } from './validate.js';
export { createSearch, locate } from './suche.js';
export type { FmtSearch } from './suche.js';
export { createMatcher, FmtRequestError, ZAHL_GRENZEN, unbekannterWert, zahlFehler } from './zuordnung.js';
export { kettenMerkmale, kettenWahrscheinlichkeiten, modellDarf, modellKette } from './kettenmodell.js';
export type { Kettenmodell } from './kettenmodell.js';
export { STUNDENMERKMALE, ZUSATZMERKMALE, STUNDENMERKMALE_MIN, stundenmerkmaleGesetzt, werteKette, KNAPPER_VORSPRUNG } from './kettenwerte.js';
export type { Kettenwerte, WerteGrund, WerteWahl } from './kettenwerte.js';
export { ansatzVorschlaege } from './ansatzwerte.js';
export type { Ansatzfamilie, Ansatzwerte, AnsatzWahl } from './ansatzwerte.js';
export { ansatzElement, elementAngaben, elementKennung } from './elementmerkmale.js';
export type { ElementAngabe, Elementmerkmal, Elementmerkmale, ElementWert } from './elementmerkmale.js';
export { methodenMerkmale, methodenScore, modellUmordnen } from './methodenmodell.js';
export type { Methodenmodell } from './methodenmodell.js';
export { METHODENWERTE_FELDER, methodenmerkmaleFuerWerte, methodenwert, methodenwertGruende, mittlereBeitraege, nachMethodenwert, phasenwert, stundeFuerWerte } from './methodenwerte.js';
export type { Methodenwerte, MethodenwertGrund, StundenEintrag } from './methodenwerte.js';
export { elementGruende, elementteil, elementwahlAus, hilfePassung, merkmalAmElement, merkmaleFehler, stundenwerte } from './elementgewichte.js';
export type { ElementGrund, Elementgewichte, Elementwahl, Stundenwerte } from './elementgewichte.js';
export { mitTextsignalen, planeAblauf, planungsDaten } from './planung.js';
export type { GeplanterAblauf, TextsignaleEingang } from './planung.js';
export type { FeldFehler, FmtMatcher, ZahlGrenze } from './zuordnung.js';
export * from './differentiationMatrix.js';
export * from './adaptScenario.js';
export { BELEG_STUNDENLESER, leseDifferenzierung } from './lerngruppe.js';
export type { Bedarfsvorlage, DifferenzierungsAngaben, Differenzierungsform, GeleseneMerkmale, Unterschiedsdimension } from './lerngruppe.js';
export * from './wuensche.js';
export * from './methodAdjustments.js';
export * from './methodenHilfen.js';
export * from './systematikMerkmale.js';
export * from './semantic.js';
export { createHintDetector, createMentionDetector, METHODENHINWEISE } from './mentions.js';
export type { FmtHintDetector, FmtMentionDetector, MethodMention } from './mentions.js';
export { extractSubjectAndTopic } from './thema.js';
export { createBegriffsaufloesung } from './begriffe.js';
export type { Aufloesung, Begriff, Begriffsaufloesung, Kandidat } from './begriffe.js';
export { liesBegleitziele } from './begleitziel.js';
export { liesTypisierung, TYP_LESEN_HINWEIS } from './typLesen.js';
export type { GeleseneTypisierung } from './typLesen.js';
export { createSubjectDetector, oehDisciplinesForFachbereich } from './fach.js';
export type { DetectedSubject, FmtSubjectDetector, OehSubject, OehSubjectCrosswalk } from './fach.js';
export * from './kennung.js';
export { wloInhaltstypenFuerMethode } from './wlo-materialrollen.js';
export * from './phasenmaterial.js';
export * from './materialentwurf.js';
export * from './ausgestaltung.js';
export * from './technik.js';
export * from './gruppe.js';
export { raumBietet, raumFehlt, nutztRaum, schriftFehlt, setztKiEin, ungedeckterBedarf, mehrTechnikAls } from './bedarf.js';
export type { BedarfLuecke } from './bedarf.js';
export * from './zielart.js';
export * from './niveau.js';
export { explainSoftScore, softScore, SOFT_WEIGHTS } from './ranking.js';
export type { SoftScoreParts, SoftScoreTrace } from './ranking.js';
export { baueSituation } from './situation.js';
export type { Situation, Annahme, Pflichtangabe } from './situation.js';
export * from './raster.js';
export {
  EIGNUNG_REGEL_NAMEN,
  GRUNDLAGE_KLARTEXT,
  MELDUNG_LAGE_FELDER,
  REGEL_LAGE_FELDER,
  WIRKUNG_KLARTEXT,
  bausteineImArrangement,
  erstelleRegeln,
  grundlageKlartext,
  passungImArrangement,
  passungNeuPruefen,
  regelmeldungenNeuPruefen,
  regelLageAus,
  regelName,
  regelmeldungenFuerEntwurf
} from './regeln.js';
export * from './teilgruppen.js';
export { wiederkehrZeile } from './wiederkehr.js';
export type { WiederkehrZeile } from './wiederkehr.js';
export { waehlePlanungsprofil } from './planungsprofil.js';
export { ENTWURF_LEITPLANKEN, LEISTUNGSKONTROLLE_SCHRITT, OHNE_BILDUNGSSTUFE, baueEntwurf, entwurfMarkdown, istPruefschritt, profilBegriffe } from './entwurf.js';
export type { Entwurf, EntwurfEingabe, EntwurfKernfeld, EntwurfPhase, EntwurfRegelmeldung, ProfilBegriffe } from './entwurf.js';
export { istHilfe, istMethode, nurMethoden } from './eintragsart.js';
export {
  GLEICHWERTIG_GEPRUEFT,
  OHNE_GLEICHWERTIGKEITSPRUEFUNG,
  alternativenFuerTeilgruppe,
  ausschlussInSituation,
  kettenSchritt,
  pruefeAlternativen
} from './alternativen.js';
export type { AlternativenKontext, AlternativenPruefung, GepruefteAlternative, KandidatAusschluss, TeilgruppenAlternative } from './alternativen.js';
export { KI_OPTIONALE_ANGABEN, KI_PFLICHTANGABEN, MCP_HINWEISE, PFLICHTANGABEN_NAMEN } from './kiHinweise.js';
// FMT 3.0 als Namensraum: der Name Merkmal ist im Bestand für das W-Raster aus 2.0 vergeben.
export * as suchkern from './suchkern/index.js';
export * as fmt4 from './fmt4/index.js';
export * from './ablaufpruefung.js';
export { mehrheitDerKlauseln, zielklauseln } from './zielklauseln.js';
export { liesLernhandlungen } from './lernhandlung.js';
export { PHASENTEXT_PRAEFIX, STUFE_JE_BEREICH, eingabeText, mitMaterialzeile, ohneWerbung, phasentextQuelle, stufeFuerPhasentext } from './phasentext.js';
export type { Material as PhasentextMaterial, Phase as PhasentextPhase, Rahmen as PhasentextRahmen } from './phasentext.js';
export * from './phasenteil.js';
export * from './schrittwerte.js';
export { MINDEST_LERNENDE_JE_SOZIALFORM, passtSozialform, SOZIALFORMEN_SCHRITT } from './zuordnung.js';
