import { APP_NAME, APP_UNTERZEILE } from '../appName.js';
import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import {
  detectMatrixTraitsFromText,
  FMT_GUARDRAILS,
  hasAdjustmentProfile,
  migrateKennungen,
  mitTextsignalen,
  planeAblauf,
  resolveKennung,
  proposeAdditionalPhases,
  regelmeldungenNeuPruefen,
  type AdditionalPhaseProposal,
  type Arrangement,
  type Begleitstrang,
  type MethodAdjustment,
  type MatchRequest,
  type MatchResult,
  type PhasenAntwort,
  waehlePlanungsprofil,
  suchkern,
  datenFuerStufe,
  methodenJeStufe,
  pruefeAblauf,
  sucheZweitenPlan,
  brauchtVorlage,
  wunschAusText
} from '@fmt/core';
import { useCatalog } from '../data/CatalogContext.js';
import { holeTextsignale, type Textsignale } from '../planner/textsignale.js';
import { erkannteMerkmale, ladeMerkmalNamen, type LeseStand, type MerkmalName } from '../planner/erkannt.js';
import { AnsatzVorschlaege } from '../components/baukasten/AnsatzVorschlaege.js';
import { ErkannteMerkmale } from '../components/baukasten/ErkannteMerkmale.js';
import { KnappeWahl } from '../components/baukasten/KnappeWahl.js';
import { GrossformVorschlaege } from '../components/baukasten/GrossformVorschlaege.js';
import { PartiturView } from '../components/PartiturView.js';
import { VerlaufsplanView } from '../components/VerlaufsplanView.js';
import { ScenarioStudioPanel, type StudioTab } from '../components/ScenarioStudioPanel.js';
import { TimelineBandSvg } from '../components/TimelineBandSvg.js';
import { TeilgruppenEntscheidung } from '../components/TeilgruppenEntscheidung.js';
import { useSuchdaten } from '../data/SuchdatenContext.js';
import {
  ABLAUF_TITEL,
  SuchkernAblaufHinweis,
  SuchkernBaukastenPruefung,
  SuchkernDatenschutz,
  SuchkernKlassenEtikett,
  SuchkernSchritt1,
  SuchkernTeilgruppen,
  type SuchkernSchritt1Werte
} from '../components/suchkern/Baukasten3.js';
import { methodeVon, SUCHE_URL, useSuchkernSuche } from '../components/suchkern/baukastenSuche.js';
import { abbildungSuchkern, FELD, SPRUNGZIEL } from '../planner/suchkernEingabe.js';
import { Abschnitt } from '../components/baukasten/Abschnitt.js';
import { Alternativen } from '../components/baukasten/Alternativen.js';
import { Blatt } from '../components/baukasten/Blatt.js';
import { MehrAngabenFelder } from '../components/baukasten/MehrAngabenFelder.js';
import { KlassenMarke } from '../components/baukasten/KlassenMarke.js';
import { MethodenPruefung3 } from '../components/baukasten/MethodenPruefung3.js';
import { Schrittleiste, type Station, type StationId } from '../components/baukasten/Schrittleiste.js';
import { WeiterLeiste } from '../components/baukasten/WeiterLeiste.js';
import { StandMelden, type BaukastenStand } from '../planner/BaukastenStand.js';
import { MaterialSchritt, type MaterialPhase } from '../components/baukasten/MaterialSchritt.js';
import { useAutoMaterial, type VorlagenWeg } from '../components/baukasten/autoMaterial.js';
import { AnlagenListe, PlanTabelle } from '../components/baukasten/PlanTabelle.js';
import { InfoKnopf } from '../components/InfoKnopf.js';
import { Seitenleiste, type TauschZustand } from '../components/baukasten/Seitenleiste.js';
import { DruckKnoepfe, Vorschau } from '../components/baukasten/Vorschau.js';
import { Zeitleiste, type SpurEintrag } from '../components/baukasten/Zeitleiste.js';
import { TeilgruppenBahnen } from '../components/baukasten/TeilgruppenBahnen.js';
import { useSchmal } from '../components/baukasten/useSchmal.js';
import { ablaufNachRollen, rollenZeilen } from '../planner/ablaufRollen.js';
import { alsZusammenstellung, alternativeZusammenstellungen, inSchritten, type Zusammenstellung } from '../planner/alternativen.js';
import { angebotStattSprung, ausTextWerte, eineRueckfrage, klassenUebersicht, type SucheKurz } from '../planner/rueckfrage.js';
import { rangfolgeFuer, sozialformenFuer, tauschKandidaten, type TauschKandidat } from '../planner/tauschKandidaten.js';
import { methodeFuerSozialform, schrittIdFuer, SOZIALFORM_LABEL } from '../planner/sozialformSchritt.js';
import { ablehnSchluessel, teilgruppenSpur, zellenAn, type SpurZelle } from '../planner/teilgruppenSpur.js';
import { zeitleistenModell, zeitSummen } from '../planner/zeitleiste.js';
import { planModell, planModellHtml } from '../planner/planTabelle.js';
import '../styles/baukasten.css';
import { pruefeTeilgruppen3 } from '../planner/suchkernTeilgruppen.js';
import { buildServerByokHeaders, isUserLlmConfigured, runDirectMaterial, runDirectTranslate } from '../lib/directLlm.js';
import { usePhasentextModell } from '../lib/phasentextModell.js';
import { usePhasentextLauf } from '../lib/phasentextLauf.js';
import { baueAusarbeitungsPayload } from '../planner/ausarbeitungPayload.js';
import { Wartebalken, sekundenText } from '../components/Wartebalken.js';
import {
  appendBlockToArrangement,
  collectUsedBlocks,
  createEmptyArrangement,
  exportArrangementHtmlHandout,
  exportArrangementOnePageSheet,
  getMainSequence,
  replaceNodeAtPath
} from '../planner/arrangementOps.js';
import { explainValidationMessage } from '../planner/validationHelpers.js';
import { AblaufPruefung } from '../components/baukasten/AblaufPruefung.js';
import { addExtraPhase, removeExtraPhase, shiftAdjustmentKeys, shiftStepKeys, type AddedPhase } from '../planner/extraPhases.js';
import { begleitstrangAlsMaterial, begleitstrangAlsPhase, begleitstrangMaterialId, begleitzielHinweise } from '../planner/begleitziele.js';
import {
  activeSubgroups,
  adjustmentGroups,
  adjustmentPhases,
  adjustmentSignature,
  adjustmentsInForce,
  applyAdjustments,
  hilfeAlsMaterial,
  isMainGroup,
  mainGroupOnly,
  nachErneuterPruefung,
  outdatedAdjustments,
  pruefeTeilgruppen,
  teilgruppenRahmen,
  verschiebePruefung,
  type TeilgruppenPruefung
} from '../planner/differentiationFlow.js';
import { fachbereichFromField } from '../planner/fachFeld.js';
import { verstandenAus } from '../planner/pflichtangaben.js';
import { meldungenImAblauf, regelZeile } from '../planner/regelmeldung.js';
import {
  buildDefaultThematicRows,
  mitAktuellemMaterial,
  buildNeutralLearningScenario,
  buildScenarioRows,
  buildStructuredLessonText,
  extractSubjectAndTopic,
  getOerWwwUrl,
  gruppenAusText,
  STANDARD_LEARNER_GROUPS,
  type GeneratedMaterialItem,
  type LearnerGroup,
  type OerResource,
  type StepDiffSuggestion,
  type SubgroupMethodMap,
  type ThematicPhaseRow,
  type EntwurfMeta,
  entwurfBegriffe,
  lehrendeInfo
} from '../planner/scenarioModel.js';
import { TeilgruppenAusText } from '../components/TeilgruppenAusText.js';
import {
  deleteSavedScenario,
  DIFF_HANDOFF_KEY,
  exportScenarioProjectJson,
  importScenarioProjectJson,
  bereinigeSozialformSchritt,
  bereinigeSubgroupMethods,
  clearActivePlannerDraft,
  GEFAEHRLICHE_SCHLUESSEL,
  loadActivePlannerDraft,
  loadSavedScenarios,
  ohneGesperrteMerkmale,
  rahmenAusAltbestand,
  printHtmlDocument,
  saveActivePlannerDraft,
  saveScenarioToStorage,
  entwurfAngabenAus,
  type ActivePlannerDraft,
  type EntwurfAngaben,
  REGEL_MEHR_FELDER,
  type GewaehltesFeld,
  type SavedScenario
} from '../planner/scenarioStorage.js';
import { RAUM_EIGENSCHAFT_KLARTEXT, raumEigenschaftLabel, SCHRIFT_ORDER, toggleRaumEigenschaft } from '../planner/rahmen.js';
import { STUNDENMERKMAL_FELDER, STUNDENMERKMAL_TITEL, mehrAngabenAusKontext, mehrAngabenInAnfrage, mehrAngabenLesen, ohneText, type CodeFeld, type MehrAngaben } from '../planner/mehrAngaben.js';
import { BEISPIEL_ANFRAGEN, type BeispielAnfrage } from '../planner/beispiele.js';
import { ausschlussZeilen, genannteHilfenNamen } from '../planner/ausschluesse.js';
import { evidenzBezugBeiGrad } from '../planner/evidenz.js';
import { situationsAnfrage, type KandidatenRahmen } from '../planner/kandidaten.js';

/** Fünf Stationen, je eine Aufgabe: 1 Vorhaben, 2 Methoden, 3 Teilgruppen, 4 Material, 5 Szenario. */
type PlannerStep = StationId;
/** Überschrift je Schritt; sie bekommt nach einem Schrittwechsel den Fokus. */
const SCHRITT_TITEL: Record<StationId, string> = { 1: 'bk-einstieg-titel', 2: 'bk-ablauf-titel', 3: 'bk-tg-titel', 4: 'bk-mat-titel', 5: 'bk-vorschau-titel' };
/** Ziel jedes Schritts für „Du bist hier“ (die Schrittleiste zeigt dort, solange nichts gezählt ist, denselben Text). */
const SCHRITT_ZIEL: Record<StationId, string> = {
  1: 'Was du unterrichten willst',
  2: 'Ablauf für die ganze Klasse',
  3: 'Anpassen, wo es nötig ist (freiwillig)',
  4: 'Je Phase zuordnen',
  5: 'Plan, Anlagen, Druck'
};

interface DidacticApproachOption {
  id: string;
  label: string;
  ansatz: string[];
  anleitung?: string[];
  engagement?: string[];
  interaktion?: string[];
  featured?: boolean;
}

const DIDACTIC_APPROACH_OPTIONS: DidacticApproachOption[] = [
  // 12 Kern-Ansätze direkt sichtbar in Schritt 1 (ohne Aufklappen)
  { id: 'problemorientiert', label: 'Problemorientiertes Lernen', ansatz: ['forschend'], engagement: ['konstruktiv'], featured: true },
  { id: 'forschend', label: 'Forschendes Lernen', ansatz: ['forschend'], engagement: ['konstruktiv'], featured: true },
  { id: 'entdeckend', label: 'Entdeckendes Lernen', ansatz: ['forschend', 'offen'], anleitung: ['geleitet', 'offen'], featured: true },
  { id: 'handlungsorientiert', label: 'Handlungsorientiertes Lernen', ansatz: ['spiel-simulation', 'forschend'], engagement: ['aktiv', 'konstruktiv'], featured: true },
  { id: 'kooperativ', label: 'Kooperatives Lernen', ansatz: ['kooperativ'], interaktion: ['partner', 'kleingruppe-kooperativ'], featured: true },
  { id: 'lernen-durch-lehren', label: 'Lernen durch Lehren', ansatz: ['kooperativ', 'offen'], engagement: ['interaktiv', 'konstruktiv'], interaktion: ['kleingruppe-kooperativ', 'plenum-lernendengeleitet'], featured: true },
  { id: 'projektorientiert', label: 'Projektorientiertes Lernen', ansatz: ['offen'], engagement: ['konstruktiv'], featured: true },
  { id: 'selbstgesteuert', label: 'Selbstgesteuertes Lernen', ansatz: ['offen', 'reflexion'], anleitung: ['offen'], featured: true },
  { id: 'diskursiv', label: 'Diskursives Lernen', ansatz: ['diskurs'], engagement: ['interaktiv'], featured: true },
  { id: 'spielerisch', label: 'Spielerisches Lernen', ansatz: ['spiel-simulation'], engagement: ['aktiv', 'interaktiv'], featured: true },
  { id: 'individualisiert', label: 'Individualisiertes Lernen', ansatz: ['offen', 'diagnose-feedback'], featured: true },
  { id: 'instruktionsorientiert', label: 'Instruktionsorientiertes Lernen', ansatz: ['instruktion', 'uebung'], anleitung: ['explizit'], featured: true },
  // 10 weitere wichtige didaktische Ansätze (1 Klick direkt daneben)
  { id: 'kollaborativ', label: 'Kollaboratives Lernen', ansatz: ['kooperativ'], engagement: ['interaktiv'], interaktion: ['kleingruppe-kooperativ'] },
  { id: 'selbstreguliert', label: 'Selbstreguliertes Lernen', ansatz: ['reflexion', 'diagnose-feedback'] },
  { id: 'erfahrungsbasiert', label: 'Erfahrungsbasiertes Lernen', ansatz: ['spiel-simulation', 'reflexion'], engagement: ['aktiv'] },
  { id: 'situationsorientiert', label: 'Situationsorientiertes Lernen', ansatz: ['forschend', 'spiel-simulation'] },
  { id: 'kompetenzorientiert', label: 'Kompetenzorientiertes Lernen', ansatz: ['forschend', 'diagnose-feedback'], engagement: ['konstruktiv'] },
  { id: 'konstruktivistisch', label: 'Konstruktivistisches Lernen', ansatz: ['forschend', 'kooperativ'], engagement: ['konstruktiv', 'interaktiv'] },
  { id: 'dialogisch', label: 'Dialogisches Lernen', ansatz: ['diskurs', 'kooperativ'], interaktion: ['partner', 'plenum-lernendengeleitet'] },
  { id: 'simulationsbasiert', label: 'Simulationsbasiertes Lernen', ansatz: ['spiel-simulation'], engagement: ['aktiv', 'interaktiv'] },
  { id: 'reflexiv', label: 'Reflexives Lernen', ansatz: ['reflexion'] },
  { id: 'digital-ki', label: 'Digitales & KI-gestütztes Lernen', ansatz: ['digital-ki'] }
];

const APPROACH_BY_ID = new Map(DIDACTIC_APPROACH_OPTIONS.map((o) => [o.id, o]));

/** Value of the chain select that only takes the chain off the current flow. */
const FREIER_ABLAUF = '__frei';

/** How long a proposal waits for the server's reading of the text. */
const SIGNAL_FRIST_MS = 4000;

/** A proposal of the core asked for by an example (Beispiel) or by the chain select (Funktionskette). */
interface MatchAuftrag {
  nr: number;
  art: 'beispiel' | 'kette';
  label: string;
}

/** Context with one detail set, or removed when empty, so that an empty field is not sent. */
function mitKontext<K extends keyof NonNullable<Arrangement['kontext']>>(
  kontext: Arrangement['kontext'],
  key: K,
  wert: NonNullable<Arrangement['kontext']>[K] | undefined
): Arrangement['kontext'] {
  const next = { ...(kontext || {}) } as NonNullable<Arrangement['kontext']>;
  if (wert === undefined || wert === '') delete next[key];
  else next[key] = wert;
  return next;
}

/**
 * Der Baukasten. „Neu beginnen“ löscht den Entwurf dieser Sitzung und baut den Baukasten neu auf: So steht jeder
 * Wert wieder auf seinem Anfang, ohne dass eine Liste von Rücksetzern vollständig sein muss.
 */
export function PlannerPage() {
  const [lauf, setLauf] = useState(0);
  return (
    <PlannerBaukasten
      key={lauf}
      neuBegonnen={lauf > 0}
      onNeuBeginnen={() => {
        clearActivePlannerDraft();
        setLauf((n) => n + 1);
      }}
    />
  );
}

function PlannerBaukasten({ neuBegonnen, onNeuBeginnen }: { neuBegonnen: boolean; onNeuBeginnen: () => void }) {
  const {
    bundle,
    meta,
    blocksById: katalogMethoden,
    validator,
    search,
    matcher,
    exampleRegistry,
    labelOf,
    valuesOf,
    pendingPlannerBlock,
    consumePendingPlannerBlock,
    byok,
    setLlmSettingsOpen
  } = useCatalog();

  const [step, setStep] = useState<PlannerStep>(1);
  // Besuchte Schritte: nur sie können als erledigt gelten.
  const [besucht, setBesucht] = useState<Set<StationId>>(() => new Set([1]));
  useEffect(() => setBesucht((b) => (b.has(step) ? b : new Set(b).add(step))), [step]);
  // Nach einem Schrittwechsel über Leiste oder Weiter-Leiste: Fokus auf die Überschrift des neuen Schritts.
  const [fokusAuf, setFokusAuf] = useState<StationId | null>(null);
  useEffect(() => {
    if (fokusAuf === null || fokusAuf !== step) return;
    setFokusAuf(null);
    // Die Seite steht schon am Anfang des Schritts (zuStation); der Fokus soll sie nicht noch einmal verschieben.
    document.getElementById(SCHRITT_TITEL[step])?.focus({ preventScroll: true });
  }, [fokusAuf, step]);
  // Sprung zum ersten offenen Punkt des Schritts, sobald er gezeichnet ist (die Prüfung klappt dafür erst auf).
  const [offenerSprung, setOffenerSprung] = useState<'fehler' | 'vorschlag' | null>(null);
  useEffect(() => {
    if (!offenerSprung) return;
    setOffenerSprung(null);
    const el =
      offenerSprung === 'fehler'
        ? document.getElementById('bk-erster-fehler')
        : (document.querySelector<HTMLElement>('.bk-bahn-zelle[data-zustand="offen"]') ?? document.getElementById('bk-offene-vorschlaege'));
    el?.scrollIntoView?.({ block: 'center' });
  }, [offenerSprung]);
  const [arrangement, setArrangement] = useState<Arrangement | null>(null);
  // Methoden mit den Mindestdauern der Bildungsstufe: In der Kita gelten kürzere Zeiten als im Katalog.
  const stufe = arrangement?.kontext?.bildungsstufe;
  const stufenKatalog = useMemo(() => (bundle ? datenFuerStufe(bundle, stufe) : bundle), [bundle, stufe]);
  const blocksById = useMemo(() => (stufenKatalog ? methodenJeStufe(stufenKatalog, stufe) : katalogMethoden), [stufenKatalog, stufe, katalogMethoden]);
  // Details der Live-Prüfung: null heißt „von selbst“ (offen, solange es Fehler gibt); ein Klick legt es fest.
  const [showValidationDetails, setShowValidationDetails] = useState<boolean | null>(null);
  const [viewMode, setViewMode] = useState<'verlaufsplan' | 'partitur'>('verlaufsplan');
  const [resourceTab, setResourceTab] = useState<StudioTab>('oer');
  const [focusedStepKey, setFocusedStepKey] = useState<string | null>(null);

  // The Baukasten opens empty: no sample text, no preselected approach, no flow.
  const [scenarioText, setScenarioText] = useState('');
  const [matchResult, setMatchResult] = useState<MatchResult | null>(null);
  const [matchNotice, setMatchNotice] = useState<string | null>(null);
  /** What the last proposal was read from (choices, language model, local reader), for the control view. */
  const [leseStand, setLeseStand] = useState<LeseStand | null>(null);
  // Names of the further features the local model reads (GET /api/elementmerkmale), loaded once a reading is there.
  const [merkmalNamen, setMerkmalNamen] = useState<ReadonlyMap<string, MerkmalName>>(new Map());
  const mitLesung = Boolean(leseStand?.lesung);
  useEffect(() => {
    if (!mitLesung || merkmalNamen.size) return;
    let aktiv = true;
    void ladeMerkmalNamen().then((m) => aktiv && setMerkmalNamen(m));
    return () => {
      aktiv = false;
    };
  }, [mitLesung, merkmalNamen.size]);
  // A proposal asked for by an example or the chain select: it runs once the fields of step 1 are set (next render).
  const [matchAuftrag, setMatchAuftrag] = useState<MatchAuftrag | null>(null);
  const runMatchRef = useRef<((a?: MatchAuftrag) => void) | null>(null);
  const vorschlagenRef = useRef<((a?: MatchAuftrag) => Promise<void>) | null>(null);
  const [busyAi, setBusyAi] = useState(false);
  const [listening, setListening] = useState(false);

  // Optional structured context fields (aligned with Lernpfadeditor & directly wired to Matcher, Matrix, WLO & KI!)
  const [fach, setFach] = useState('');
  // Wurde das Fach aus dem Szenariotext gelesen? Dann gilt es nur, solange der Text es nennt.
  const fachAusText = useRef(false);
  const setFachVonHand = (v: string) => {
    fachAusText.current = false;
    setFach(v);
  };
  const [thema, setThema] = useState('');
  const [ansatzCodes, setAnsatzCodes] = useState<string[]>([]);
  const [showAllApproaches, setShowAllApproaches] = useState(false);
  const [presetContextSource, setPresetContextSource] = useState<string | null>(null);
  const [customAnsatzText, setCustomAnsatzText] = useState('');
  const [lehrkraefteInfo, setLehrkraefteInfo] = useState('1 Lehrkraft');
  const [lernziele, setLernziele] = useState('');
  const [problemstellung, setProblemstellung] = useState('');
  const [hinweise, setHinweise] = useState('');
  const [gruppeSize, setGruppeSize] = useState<string>('');
  const [maxTechnik, setMaxTechnik] = useState<string>('');
  const [ohneInternet, setOhneInternet] = useState(false);
  const [ohneKI, setOhneKI] = useState(false);
  const [raumzeitFilter, setRaumzeitFilter] = useState<string>('');
  // Room of the lesson (vocab raumtyp), no preselection; raumBietet is set only once the teacher changes a property.
  const [raum, setRaum] = useState<string>('');
  const [raumBietet, setRaumBietet] = useState<string[] | null>(null);
  const [ohneSchrift, setOhneSchrift] = useState<string[]>([]);
  const [termine, setTermine] = useState<string>('');
  // Accompanying goals (D3): nothing preselected; they only order equivalent methods and add a proposed strand.
  const [begleitziele, setBegleitziele] = useState<string[]>([]);
  // Optional details of "Mehr Angaben" (request fields of the core); empty means not given. The planning profile is
  // the same state in step 1 and step 5.
  const [mehr, setMehr] = useState<MehrAngaben>({});
  // Values of a request field as the core lists them (matcher.felder()), for the selects of "Mehr Angaben".
  const feldWerte = useMemo(() => new Map((matcher?.felder() || []).map((f) => [f.feld, f.werte || []])), [matcher]);
  const werteVon = (feld: string) => feldWerte.get(feld) || [];
  /** Sets one detail of "Mehr Angaben"; an empty value removes it, so that it is not sent. */
  const setMehrFeld = <K extends keyof MehrAngaben>(key: K, wert: MehrAngaben[K] | undefined) => {
    setPresetContextSource(null);
    setMehr((prev) => {
      const next = { ...prev };
      if (wert === undefined || wert === '' || (typeof wert === 'number' && !(wert > 0))) delete next[key];
      else next[key] = wert;
      return next;
    });
  };
  // Missing required details completed in the line "Fehlt noch" (step 1); empty means not given, nothing is preset.
  const [zielErg, setZielErg] = useState('');
  const [stufeErg, setStufeErg] = useState('');
  const [zeitErg, setZeitErg] = useState('');
  const [themaErg, setThemaErg] = useState('');
  /** Completions belong to the text they were made for: a new text, a loaded example or scenario starts without them. */
  const clearErgaenzungen = () => {
    setZielErg('');
    setStufeErg('');
    setZeitErg('');
    setThemaErg('');
  };

  const [groups, setGroups] = useState<LearnerGroup[]>(STANDARD_LEARNER_GROUPS);
  const [aiDiffByStep, setAiDiffByStep] = useState<Record<string, StepDiffSuggestion[]>>({});
  const [subgroupMethods, setSubgroupMethods] = useState<SubgroupMethodMap>({});
  // Step 3 "Vorgehen anpassen": the proposals of the last run and the group selection they were made for.
  const [autoAdjustments, setAutoAdjustments] = useState<MethodAdjustment[]>([]);
  const [adjustedFor, setAdjustedFor] = useState<string | null>(null);
  // Step 3: answers per subgroup and phase of the last check, with the hints per group.
  const [pruefung, setPruefung] = useState<TeilgruppenPruefung | null>(null);
  // Set after "Alle Anpassungen zurücknehmen"; a new check or a new swap clears it.
  const [allesZurueck, setAllesZurueck] = useState(false);
  /** One line after a new check that took back (or brought up to date) something the teacher had taken over. */
  const [pruefStatus, setPruefStatus] = useState<string | null>(null);
  // A loaded scenario named a blocked trait (Lerntypen): step 3 shows the note once ('offen' → 'gezeigt' → gone).
  const [gesperrtHinweis, setGesperrtHinweis] = useState<'offen' | 'gezeigt' | null>(null);
  // Step 3: short phases for the whole class, proposed by the last check and taken over by the teacher.
  const [extraProposals, setExtraProposals] = useState<AdditionalPhaseProposal[]>([]);
  const [addedPhases, setAddedPhases] = useState<AddedPhase[]>([]);
  // Accompanying strands the teacher took into the flow in step 2 (D3).
  const [begleitPhasen, setBegleitPhasen] = useState<AddedPhase[]>([]);
  // The draft's parts of the matcher answer, as saved with a loaded scenario (loading does not match again).
  const [geladeneAngaben, setGeladeneAngaben] = useState<EntwurfAngaben | null>(null);
  const [oerByStep, setOerByStep] = useState<Record<string, OerResource[]>>({});
  const [generatedMaterials, setGeneratedMaterials] = useState<GeneratedMaterialItem[]>([]);
  const [thematicRows, setThematicRows] = useState<ThematicPhaseRow[] | null>(null);
  const [elaboration, setElaboration] = useState<string | null>(null);
  /** Letzter Schritt: Plan und Druck ohne die Texte zum Thema, nur was die Methoden vorsehen (Jan, 31.12.). */
  const [nurMethodisch, setNurMethodisch] = useState(false);
  const texteZumThema = !nurMethodisch && thematicRows?.length ? thematicRows : null;
  const ausarbeitungZumThema = nurMethodisch ? null : elaboration;

  const [savedScenarios, setSavedScenarios] = useState<SavedScenario[]>(() => loadSavedScenarios());
  const [activeSavedId, setActiveSavedId] = useState<string | null>(null);
  const [showSavedDrawer, setShowSavedDrawer] = useState(false);
  const [showJsonImport, setShowJsonImport] = useState(false);
  const [jsonImportDraft, setJsonImportDraft] = useState('');
  const [saveNotice, setSaveNotice] = useState<string | null>(() =>
    neuBegonnen ? 'Neu begonnen. Deine gespeicherten Szenarien bleiben erhalten.' : null
  );
  useEffect(() => {
    if (!neuBegonnen) return;
    const t = setTimeout(() => setSaveNotice(null), 4000);
    return () => clearTimeout(t);
  }, []);
  // „Neu beginnen“ fragt im Menü nach, bevor der Entwurf gelöscht wird.
  const [neuFrage, setNeuFrage] = useState(false);
  // FMT 3.0 in step 1: nothing preselected; a jump from a question of step 2 targets one field.
  const [suchkernWerte, setSuchkernWerte] = useState<SuchkernSchritt1Werte>({ handlung: '', handlung2: '', pruef: {} });
  // M1 (Musterszenarien 2026-12-03): methods whose learning action fits (FMT 3.0) come first in each step of the flow.
  const [bevorzugt, setBevorzugt] = useState<string[]>([]);
  // Without a chosen action, the text signals of the server bring the methods that fit the action the text names.
  const { handlung: handlungA, handlung2: handlungB } = suchkernWerte;
  useEffect(() => {
    if (!handlungA) {
      setBevorzugt([]);
      return;
    }
    const ctrl = new AbortController();
    const angaben: Record<string, string> = { handlung: handlungA };
    if (handlungB && handlungB !== handlungA) angaben.handlung2 = handlungB;
    fetch(SUCHE_URL, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ id: 'baukasten-ablauf', angaben }), signal: ctrl.signal })
      .then((r) => (r.ok ? r.json() : null))
      .then((j) => setBevorzugt(suchkern.bevorzugtAusSuche(j)))
      .catch(() => {});
    return () => ctrl.abort();
  }, [handlungA, handlungB]);
  const [suchkernSprung, setSuchkernSprung] = useState<string | null>(null);

  const svgRef = useRef<SVGSVGElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  // Snapshot of the template flow as loaded. Only a flow that still equals it is cleared on own input,
  // so imported, saved or hand-edited flows are never wiped.
  const templateFlowRef = useRef<string | null>(null);
  // Core answer for the current request, kept while the request is unchanged (draft parts after a cleared choice).
  const aktuelleAntwortRef = useRef<{ key: string; angaben: EntwurfAngaben } | null>(null);
  // Signals of the server for the current text (verb rules, text model when loaded), fetched shortly after typing stops;
  // a proposal uses them only while the text is the same. Without a server the Baukasten works as before.
  const textsignaleRef = useRef<Textsignale | null>(null);
  // Lesung des Stundenlesers zum Text, für die Binnendifferenzierung (wie im Briefing für API und MCP); gilt nur für ihren Text.
  const [lesungFuerText, setLesungFuerText] = useState<{ text: string; merkmale: Record<string, Record<string, number>> } | null>(null);
  const lesung = lesungFuerText?.text === scenarioText ? lesungFuerText.merkmale : undefined;
  const signalAbrufRef = useRef<{ key: string; lauf: Promise<Textsignale | null> } | null>(null);
  const [liestText, setLiestText] = useState(false);
  /** Asks the server once per text and subject; a second caller (the button) gets the running request. */
  const signaleLaden = (text: string, fachFeld: string): Promise<Textsignale | null> => {
    const key = JSON.stringify([text, fachFeld.trim()]);
    if (signalAbrufRef.current?.key !== key) {
      const lauf = holeTextsignale(text, fachFeld, (url, init) => fetch(url, init)).then((sig) => {
        if (signalAbrufRef.current?.key === key) {
          if (sig) textsignaleRef.current = sig;
          if (sig?.merkmalsverteilung) setLesungFuerText({ text, merkmale: sig.merkmalsverteilung });
          else signalAbrufRef.current = null;
        }
        return sig;
      });
      signalAbrufRef.current = { key, lauf };
    }
    return signalAbrufRef.current.lauf;
  };
  useEffect(() => {
    if (!scenarioText.trim() || typeof fetch !== 'function') return;
    const warte = setTimeout(() => void signaleLaden(scenarioText, fach), 400);
    return () => clearTimeout(warte);
  }, [scenarioText, fach]);
  // Arbeitsfläche (Paket 7): Blätter, Auswahl, Alternativen, Tausch und Entscheidungen zu Abweichungen.
  const [detailBlatt, setDetailBlatt] = useState(false);
  const schmal = useSchmal();
  const [alternativen, setAlternativen] = useState<Zusammenstellung[] | 'sucht' | null>(null);
  const alternativenLauf = useRef(0);
  const [tauschFuer, setTauschFuer] = useState<string | null>(null);
  // Freiwillige Sozialform je Phase (Kettenschritt → Sozialform), geht in jede Anfrage an den Kern mit.
  const [sozialformJeSchritt, setSozialformJeSchritt] = useState<Record<string, string>>({});
  // Der letzte Tausch über „Methode tauschen“: zurücknehmbar, solange der Ablauf genau der nach dem Tausch ist.
  const [letzterTausch, setLetzterTausch] = useState<{ vorher: Arrangement; nachher: Arrangement; text: string } | null>(null);
  const [abgelehnt, setAbgelehnt] = useState<Set<string>>(() => new Set());
  const [entwurfAuf, setEntwurfAuf] = useState(false);
  // Small model for the phase texts on the server (no KI); the planner offers it first.
  const phasentextModell = usePhasentextModell();
  // Ein Lauf des kleinen Modells, geteilt vom ersten Knopf im letzten Schritt und vom Entwurfsstudio.
  const phasentextLauf = usePhasentextLauf({ onTabelle: setThematicRows, onText: setElaboration, onOhneModell: phasentextModell.nichtBereit });
  // Eine eingeschaltete Spur wird gleich geprüft (nach dem Rendern mit den neuen Gruppen).
  const [autoPruefen, setAutoPruefen] = useState(0);
  const pruefRef = useRef<(() => void) | null>(null);
  // Volle Druckfassung: Ablauf nach Rollen und Anpassungen der Teilgruppen, aus dem letzten Rendern.
  const rollenFuerDruck = useRef<
    (() => { planHtml: string; anlagenHtml: string; rollenAblauf: Array<{ titel: string; zeilen: string[] }>; teilgruppenAnpassungen: string[] }) | null
  >(null);

  // Der Entwurf dieser Sitzung, wie er beim Öffnen vorlag: Wer den Baukasten verlässt (Katalog, Matrix) und
  // wiederkommt, findet seinen Stand. Liegt eine Übergabe aus der Matrix vor, bringt diese den Stand zurück.
  const [entwurfBeimStart] = useState<ActivePlannerDraft | null>(() => {
    try {
      return window.sessionStorage.getItem(DIFF_HANDOFF_KEY) ? null : loadActivePlannerDraft();
    } catch {
      return null;
    }
  });
  // Der wiederhergestellte Entwurf kam ohne seinen KI-Teil (zu groß für den Speicher).
  const [kiNichtGespeichert, setKiNichtGespeichert] = useState(false);
  // Die Anfrage aus einem wiederhergestellten Entwurf: Sie bleibt im Entwurf, bis ein neuer Vorschlag eine eigene bringt.
  const [entwurfAnfrage, setEntwurfAnfrage] = useState<MatchRequest | undefined>(undefined);

  /** Stellt den gespeicherten Stand her (Ablauf, Angaben, Teilgruppen, Schritt); gibt den Ablauf zurück. */
  const entwurfHerstellen = (draft: ActivePlannerDraft): Arrangement => {
    const ablauf = migrateKennungen(draft.arrangement, bundle?.weiterleitungen);
    setArrangement(ablauf);
    setFachVonHand(draft.fach || '');
    setThema(draft.thema || '');
    setScenarioText(draft.scenarioText || '');
    clearErgaenzungen();
    setMaxTechnik(draft.maxTechnik || '');
    setOhneInternet(Boolean(draft.ohneInternet));
    setOhneKI(Boolean(draft.ohneKI));
    if (Array.isArray(draft.groups) && draft.groups.length > 0) setGroups(draft.groups);
    setEntwurfAnfrage(draft.anfrage);
    const kern = draft.suchkern;
    if (kern) {
      const [handlung = '', handlung2 = ''] = Array.isArray(kern.handlungen) ? kern.handlungen : [];
      setSuchkernWerte((w) => ({ ...w, handlung, handlung2 }));
      setGruppeSize(kern.anzahl ? String(kern.anzahl) : '');
      if (kern.lehrende) setMehr((m) => ({ ...m, lehrende: kern.lehrende }));
    }
    // Ältere Entwürfe kennen keinen Schritt: mit Ablauf geht es bei den Methoden weiter, sonst beim Vorhaben.
    // Material und KI-Ergebnisse; war der KI-Teil zu groß für den Speicher, sagt ein Hinweis, dass er fehlt.
    if (draft.oerByStep) setOerByStep(draft.oerByStep);
    if (draft.generatedMaterials) setGeneratedMaterials(draft.generatedMaterials);
    if (draft.thematicRows !== undefined) setThematicRows(draft.thematicRows);
    if (draft.elaboration !== undefined) setElaboration(draft.elaboration);
    if (draft.aiDiffByStep) setAiDiffByStep(draft.aiDiffByStep);
    // Entscheidungen aus Schritt 3: frühere Kennungen werden aufgelöst, unbekannte Methoden fallen weg.
    const entscheidungen: SubgroupMethodMap = {};
    for (const [stepKey, je] of Object.entries(draft.subgroupMethods ?? {})) {
      if (GEFAEHRLICHE_SCHLUESSEL.has(stepKey)) continue;
      for (const [groupId, kennung] of Object.entries(je)) {
        if (GEFAEHRLICHE_SCHLUESSEL.has(groupId)) continue;
        // Der Entwurf kann eine frühere Kennung tragen; resolveKennung folgt den Weiterleitungen des Bündels.
        const b = blocksById.get(kennung) ?? blocksById.get(resolveKennung(kennung, bundle?.weiterleitungen));
        if (b) (entscheidungen[stepKey] ??= {})[groupId] = b.kennung;
      }
    }
    setSubgroupMethods(entscheidungen);
    setSozialformJeSchritt(draft.sozialformSchritt ?? {});
    setAutoAdjustments([]);
    setAdjustedFor(null);
    setPruefung(null);
    setKiNichtGespeichert(draft.kiAusgelassen === true);
    const mitAblauf = collectUsedBlocks(ablauf, blocksById).length > 0;
    const schritt = draft.schritt;
    setStep(mitAblauf && typeof schritt === 'number' && schritt >= 1 && schritt <= 5 ? schritt : mitAblauf ? 2 : 1);
    return ablauf;
  };

  useEffect(() => {
    if (!bundle) return;
    if (!arrangement) {
      let initial = entwurfBeimStart ? entwurfHerstellen(entwurfBeimStart) : createEmptyArrangement(bundle);
      if (pendingPlannerBlock) {
        const queued = consumePendingPlannerBlock();
        const b = queued ? blocksById.get(queued) : null;
        if (b) {
          initial = appendBlockToArrangement(initial, b);
          setStep(2);
          setViewMode('partitur');
        }
      }
      setArrangement(initial);
    } else if (pendingPlannerBlock) {
      const queued = consumePendingPlannerBlock();
      const b = queued ? blocksById.get(queued) : null;
      if (b) {
        setArrangement((prev) => (prev ? appendBlockToArrangement(prev, b) : prev));
        setStep(2);
        setViewMode('partitur');
      }
    }
  }, [bundle, arrangement, pendingPlannerBlock, blocksById, consumePendingPlannerBlock]);

  // Consume optional handoff from /differenzierung ("In den Baukasten übernehmen")
  useEffect(() => {
    try {
      const raw = sessionStorage.getItem(DIFF_HANDOFF_KEY);
      if (!raw) return;
      sessionStorage.removeItem(DIFF_HANDOFF_KEY);
      const h = JSON.parse(raw) as {
        scenarioText?: string;
        maxTechnik?: string;
        ohneInternet?: boolean;
        ohneKI?: boolean;
        returnToStep3?: boolean;
        groups?: Array<{
          id: string;
          label: string;
          count?: number;
          personaId?: string;
          matrixValues?: Record<string, string>;
          genannt?: string[];
          beleg?: string;
          ohneSchrift?: Array<'lesen' | 'schreiben'>;
          ohneBewegung?: boolean;
        }>;
      };
      // Rückkehr: erst der Stand aus dem Entwurf, dann gilt, was die Matrix mitbringt.
      const draft = h.returnToStep3 ? loadActivePlannerDraft() : null;
      if (draft) entwurfHerstellen(draft);
      if (h.scenarioText && !h.returnToStep3) setScenarioText(h.scenarioText);
      if (typeof h.maxTechnik === 'string') setMaxTechnik(h.maxTechnik);
      if (typeof h.ohneInternet === 'boolean') setOhneInternet(h.ohneInternet);
      if (typeof h.ohneKI === 'boolean') setOhneKI(h.ohneKI);
      if (Array.isArray(h.groups) && h.groups.length > 0) {
        const geprueft = ohneGesperrteMerkmale(
          h.groups.map((g) => ({
            id: g.id,
            label: g.label,
            profile: g.label,
            focus: g.id === 'vertiefung' ? 'vertiefung' : g.id === 'regel' ? 'regel' : 'basis',
            active: true,
            count: g.count,
            personaId: g.personaId,
            matrixValues: g.matrixValues || {},
            ...(Array.isArray(g.genannt) ? { genannt: g.genannt } : {}),
            ...(typeof g.beleg === 'string' && g.beleg ? { beleg: g.beleg } : {}),
            ...(g.ohneSchrift?.length ? { ohneSchrift: g.ohneSchrift } : {}),
            ...(g.ohneBewegung ? { ohneBewegung: true } : {})
          })),
          bundle?.teilgruppen.gesperrt
        );
        setGroups(geprueft.groups);
        if (geprueft.entfernt) setGesperrtHinweis('offen');
      }
      if (h.returnToStep3) {
        // The page was left for /differenzierung and mounts anew: the flow came back from the live draft above.
        if (draft) {
          setStep(3);
          setResourceTab('diff');
          setMatchNotice('Aktualisierte Teilgruppen & Rahmenbedingungen aus „Differenzierung“ übernommen; du findest sie im Schritt „Teilgruppen“.');
        } else {
          setStep(1);
        }
      } else {
        setMatchNotice('Differenzierungsprofil & Rahmenbedingungen aus „Differenzierung“ übernommen.');
        setStep(1);
      }
    } catch {
      // ignore invalid handoff payload
    }
  }, []);

  // Keep live Baukasten draft synced in sessionStorage so /differenzierung can open it immediately without saving first
  useEffect(() => {
    if (!arrangement) return;
    const title = [fach.trim(), thema.trim()].filter(Boolean).join(' · ') || arrangement.name || 'Aktuelles Baukasten-Szenario';
    saveActivePlannerDraft({
      updatedAt: new Date().toISOString(),
      title,
      fach,
      thema,
      scenarioText,
      bildungsstufe: arrangement.kontext?.bildungsstufe || arrangement.kontext?.stufe || undefined,
      zeitMin: arrangement.kontext?.zeitbudgetMin || undefined,
      maxTechnik,
      ohneInternet,
      ohneKI,
      arrangement,
      groups,
      ...(matchResult?.kriterien ? { anfrage: matchResult.kriterien as MatchRequest } : entwurfAnfrage ? { anfrage: entwurfAnfrage } : {}),
      // FMT 3.0: only what step 1 states explicitly (learning action, class size, teachers) for the subgroup check.
      suchkern: {
        handlungen: [suchkernWerte.handlung, suchkernWerte.handlung2].filter(Boolean),
        ...(Number(gruppeSize) > 0 && Number.isInteger(Number(gruppeSize)) ? { anzahl: Number(gruppeSize) } : {}),
        ...(mehr.lehrende ? { lehrende: mehr.lehrende } : {})
      },
      schritt: step,
      oerByStep,
      generatedMaterials,
      thematicRows,
      elaboration,
      aiDiffByStep,
      subgroupMethods,
      ...(Object.keys(sozialformJeSchritt).length ? { sozialformSchritt: sozialformJeSchritt } : {})
    });
  }, [arrangement, fach, thema, scenarioText, maxTechnik, ohneInternet, ohneKI, groups, matchResult, entwurfAnfrage, suchkernWerte, gruppeSize, mehr.lehrende, step, oerByStep, generatedMaterials, thematicRows, elaboration, aiDiffByStep, subgroupMethods, sozialformJeSchritt]);

  useEffect(() => {
    if (matchAuftrag) void vorschlagenRef.current?.(matchAuftrag);
  }, [matchAuftrag]);

  useEffect(() => {
    if (autoPruefen) pruefRef.current?.();
  }, [autoPruefen]);

  // Schritt „Teilgruppen“: die Vorschläge kommen von selbst, einmal je Stand von Ablauf und Gruppen. Übernommen wird
  // dabei nichts; die Lehrkraft entscheidet in den Bahnen.
  const autoVorschlag = useRef<{ bedarf: string | null; zuletzt: string | null }>({ bedarf: null, zuletzt: null });
  useEffect(() => {
    const { bedarf, zuletzt } = autoVorschlag.current;
    if (step !== 3 || !bedarf || bedarf === zuletzt) return;
    autoVorschlag.current.zuletzt = bedarf;
    pruefRef.current?.();
  });
  useEffect(() => {
    if (step !== 3) autoVorschlag.current.zuletzt = null;
  }, [step]);

  const validation = useMemo(() => {
    if (!validator || !arrangement) return null;
    return validator.validate(arrangement, exampleRegistry);
  }, [validator, arrangement, exampleRegistry]);

  // Prüfung des Ablaufs (Jan, 2026-12-04), auch nach eigenen Änderungen; mit dem Feld Fach auch der Titel.
  const ablaufBefunde = useMemo(() => {
    if (!arrangement || !bundle) return [];
    const titelFachbereich = matcher && fach.trim() ? (matcher.lesen(fach).kriterien.fachbereich as string | undefined) : undefined;
    return pruefeAblauf(arrangement, bundle, { ...(titelFachbereich ? { titelFachbereich, titelFach: fach.trim() } : {}) });
  }, [arrangement, bundle, matcher, fach]);
  const explainedMessages = useMemo(() => {
    if (!validation || !arrangement || !bundle) return [];
    return validation.meldungen.map((m) =>
      explainValidationMessage(m, arrangement, blocksById, stufenKatalog ?? bundle, validation.dauerMin)
    );
  }, [validation, arrangement, blocksById, bundle, stufenKatalog]);
  const ersterFehler = explainedMessages.find((x) => x.raw.schwere === 'Fehler');

  const usedBlocks = useMemo(() => {
    if (!arrangement) return [];
    return collectUsedBlocks(arrangement, blocksById);
  }, [arrangement, blocksById]);

  const scenarioRows = useMemo(() => {
    if (!arrangement || !bundle) return [];
    const baseUrl = typeof window !== 'undefined' ? window.location.origin : '';
    return buildScenarioRows(
      arrangement,
      bundle,
      blocksById,
      labelOf,
      groups,
      aiDiffByStep,
      oerByStep,
      baseUrl,
      subgroupMethods,
      generatedMaterials,
      thema
    );
  }, [arrangement, bundle, blocksById, labelOf, groups, aiDiffByStep, oerByStep, subgroupMethods, generatedMaterials, thema]);

  const didaktischerAnsatzLabel = useMemo(() => {
    const labels = ansatzCodes.map((c) => APPROACH_BY_ID.get(c)?.label || labelOf('ansatz', c));
    if (customAnsatzText.trim()) labels.push(customAnsatzText.trim());
    return labels.join(', ');
  }, [ansatzCodes, customAnsatzText, labelOf]);

  // Subject area of the plan: from the proposal, otherwise read from subject and topic (examples, saved plans).
  const planFachbereich = useMemo(() => {
    const fromMatch = matchResult?.kriterien?.fachbereich;
    if (typeof fromMatch === 'string' && fromMatch) return fromMatch;
    const read = matcher && `${fach} ${thema}`.trim() ? matcher.lesen(`${fach}, ${thema}`).kriterien.fachbereich : undefined;
    return typeof read === 'string' && read ? read : undefined;
  }, [matchResult, matcher, fach, thema]);

  // Plans stored before a method was merged or renamed: rewrite former ids once the catalogue is there.
  useEffect(() => {
    if (!bundle?.weiterleitungen) return;
    setArrangement((prev) => (prev ? migrateKennungen(prev, bundle.weiterleitungen) : prev));
  }, [bundle, arrangement]);

  // An edited flow moves or replaces phases; proposals made for the old phase are taken out again.
  useEffect(() => {
    const stale = outdatedAdjustments(scenarioRows, adjustmentsInForce(subgroupMethods, autoAdjustments));
    if (stale.length > 0) setSubgroupMethods((prev) => applyAdjustments(prev, stale, []));
  }, [scenarioRows, subgroupMethods, autoAdjustments]);

  // The note on a removed blocked trait stands with the subgroups until the teacher closes them once.
  useEffect(() => {
    if (step === 3 && gesperrtHinweis === 'offen') setGesperrtHinweis('gezeigt');
    if (step !== 3 && gesperrtHinweis === 'gezeigt') setGesperrtHinweis(null);
  }, [step, gesperrtHinweis]);

  // FMT 3.0 (D8): Lernhandlung und Prüfangaben aus Schritt 1, ihre Abbildung auf den Eingabevertrag und die Suche.
  const f3 = useSuchdaten();
  const suchkernAktionen = useMemo(
    () => new Map((f3.suchkern?.vokabulare.find((v) => v.id === 'actions')?.terms ?? []).map((t) => [t.id, t.pref_label_de] as const)),
    [f3.suchkern]
  );
  const suchkernAbbildung = useMemo(() => {
    const raumAngebot = valuesOf('raumtyp').find((w) => w.id === raum)?.bietet || [];
    const sonstige = [
      { feld: 'Fach', wert: fach },
      { feld: 'Thema', wert: thema },
      { feld: 'Didaktischer Ansatz', wert: didaktischerAnsatzLabel },
      { feld: 'Lernziele', wert: lernziele },
      { feld: 'Ausgangslage', wert: problemstellung },
      { feld: 'Lehrkraft / Begleitung', wert: lehrkraefteInfo.trim() === '1 Lehrkraft' ? '' : lehrkraefteInfo },
      { feld: 'Komplexität des Inhalts', wert: mehr.komplexitaet || '' },
      { feld: 'Funktionskette', wert: mehr.zieltyp || '' },
      { feld: 'Nachweis', wert: mehr.nachweis || '' },
      { feld: 'Bewertung', wert: mehr.bewertet === undefined ? '' : String(mehr.bewertet) },
      { feld: 'Übergeordnete Einheit', wert: mehr.einheit || '' },
      { feld: 'Planungsprofil', wert: mehr.planungsprofil || '' },
      { feld: 'Art der Fachausstattung', wert: mehr.fachausstattungArt || '' },
      { feld: 'Raum-Zeit-Modus', wert: raumzeitFilter },
      { feld: 'Begleitziele', wert: begleitziele.join(',') },
      ...STUNDENMERKMAL_FELDER.map((f) => ({ feld: STUNDENMERKMAL_TITEL[f], wert: mehr[f] || '' }))
    ];
    return abbildungSuchkern(
      {
        text: scenarioText,
        handlung: suchkernWerte.handlung,
        handlung2: suchkernWerte.handlung2,
        klassengroesse: gruppeSize,
        zeitMin: mehr.zeitMin,
        zeitErgaenzt: zeitErg,
        termine,
        lehrende: mehr.lehrende,
        raum,
        raumBietet: raum ? (raumBietet ?? raumAngebot) : undefined,
        raumLabel: (c) => raumEigenschaftLabel(c, labelOf),
        ohneInternet,
        ohneKI,
        ohneSchrift,
        technik: maxTechnik,
        bildungsstufe: mehr.bildungsstufe,
        sprachniveau: mehr.sprachniveau,
        vorwissen: mehr.vorwissen,
        pruef: suchkernWerte.pruef,
        sonstige,
        ausText: ausTextWerte(matchResult)
      },
      { aktionen: suchkernAktionen }
    );
  }, [
    suchkernWerte, scenarioText, gruppeSize, mehr, zeitErg, termine, raum, raumBietet, ohneInternet, ohneKI, ohneSchrift, maxTechnik,
    fach, thema, didaktischerAnsatzLabel, lernziele, problemstellung, lehrkraefteInfo, raumzeitFilter, begleitziele, suchkernAktionen,
    valuesOf, labelOf, matchResult
  ]);
  const suchkernSuche = useSuchkernSuche(suchkernAbbildung.eingabe, Boolean(f3.suchkern) && (step === 2 || step === 3));

  // Sprung aus einer Rückfrage zum Feld in Schritt 1: aufgeklappt, sichtbar und fokussiert.
  useEffect(() => {
    if (step !== 1 || !suchkernSprung) return;
    const el = document.getElementById(suchkernSprung);
    setSuchkernSprung(null);
    if (!el) return;
    for (let d = el.closest('details'); d; d = d.parentElement?.closest('details') ?? null) d.open = true;
    el.scrollIntoView?.({ block: 'center' });
    el.focus();
  }, [step, suchkernSprung]);

  // „Automatisch zuordnen“ im Schritt Material; vor der frühen Rückgabe, damit die Zahl der Hooks gleich bleibt.
  // Leere Vorlagen von der KI gibt es nur mit hinterlegtem Sprachmodell; gesetzt wird der Weg weiter unten.
  const vorlagenRef = useRef<VorlagenWeg | null>(null);
  const autoMaterial = useAutoMaterial({
    vorlagen: vorlagenRef,
    scenarioRows,
    thema,
    fach,
    fachbereich: planFachbereich,
    bildungsstufe: arrangement?.kontext?.bildungsstufe || '',
    oerByStep,
    onOerByStepChange: setOerByStep
  });

  if (!bundle || !validator || !search || !matcher || !arrangement || !validation) {
    return <div className="page-section">Lade Szenariobaukasten…</div>;
  }

  const springeZuFeld = (feld: string) => {
    setStep(1);
    setSuchkernSprung(feld);
  };

  const byokHeaders = (): Record<string, string> => buildServerByokHeaders(byok);

  const toggleAnsatzCode = (id: string) => {
    setPresetContextSource(null);
    setAnsatzCodes((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  /**
   * When the user previously loaded a starter preset (or the initial sample) and now edits the
   * free-text prompt above, automatically clear stale preset-populated optional fields so old
   * Fach/Thema/Lernziele/Ansätze never contaminate the new scenario.
   */
  const handleScenarioTextChange = (nextText: string) => {
    // Completions stay while typing: buildRequest sends a completion only for a gap the text leaves open.
    setScenarioText(nextText);
    if (templateFlowRef.current && JSON.stringify(arrangement) === templateFlowRef.current) {
      // The untouched template flow belongs to the template text; an own description starts from an empty flow.
      templateFlowRef.current = null;
      setArrangement(createEmptyArrangement(bundle));
      setMatchResult(null);
      resetFlowDerived();
      setMatchNotice('Der Ablauf des Beispiels wurde für deine eigene Eingabe geleert.');
    }
    if (presetContextSource) {
      setPresetContextSource(null);
      setFachVonHand('');
      setThema('');
      setAnsatzCodes([]);
      setCustomAnsatzText('');
      setLernziele('');
      setProblemstellung('');
      setGruppeSize('');
      setMaxTechnik('');
      setOhneInternet(false);
      setOhneKI(false);
      setRaumzeitFilter('');
      setMehr({});
      setGroups(STANDARD_LEARNER_GROUPS);
      setMatchNotice('Das Beispiel wurde für deine eigene Eingabe zurückgesetzt.');
    }
  };

  /** Everything that is keyed by the steps of the current flow; a new flow starts without it. */
  /** Blendet „Anderer Vorschlag“ aus und bricht eine laufende Suche ab. */
  const schliesseAlternativen = () => {
    alternativenLauf.current++;
    setAlternativen(null);
  };
  const resetFlowDerived = () => {
    setThematicRows(null);
    setEntwurfAnfrage(undefined);
    setElaboration(null);
    setOerByStep({});
    setGeneratedMaterials([]);
    setAiDiffByStep({});
    setSubgroupMethods({});
    setAutoAdjustments([]);
    setAdjustedFor(null);
    setPruefung(null);
    setAllesZurueck(false);
    setPruefStatus(null);
    setExtraProposals([]);
    setAddedPhases([]);
    setBegleitPhasen([]);
    setGeladeneAngaben(null);
    setAbgelehnt(new Set());
    setTauschFuer(null);
    schliesseAlternativen();
  };

  const subgroups = activeSubgroups(groups);
  // The request of step 1 as the matcher read it (room, time …): a parallel method must cover its needs in that frame.
  const checkConstraints = teilgruppenRahmen(
    {
      maxTechnik: maxTechnik || undefined,
      ohneInternet,
      ohneKI,
      bildungsstufe: arrangement.kontext?.bildungsstufe || undefined,
      fachbereich: planFachbereich,
      wunsch: wunschAusText(scenarioText, lesung)
    },
    matchResult?.kriterien
  );
  const groupSignature = adjustmentSignature(scenarioRows, groups, checkConstraints);
  // Subgroups without persona or matrix values cannot be checked; the result says so.
  const uncheckedSubgroups = subgroups.filter(
    (g) => !hasAdjustmentProfile({ personaId: g.personaId, selectedValues: g.matrixValues, ohneSchrift: g.ohneSchrift, ohneBewegung: g.ohneBewegung })
  );
  const adjustmentsNow = adjustmentsInForce(subgroupMethods, autoAdjustments);
  // Added phases the teacher removed again in step 2 no longer count.
  const addedPhasesNow = addedPhases.filter((a) => scenarioRows.some((r) => r.methodId === a.kennung));

  const signatureOf = (rows: typeof scenarioRows) => adjustmentSignature(rows, groups, checkConstraints);

  const regelsatz = { teilgruppen: bundle.teilgruppen, regeln: bundle.regeln, schemes: bundle.schemes };


  /**
   * Step 3: one answer per subgroup and phase (fits, help in the method, other method) and short phases the plan
   * lacks. Nothing is entered by itself: the teacher takes over a swap or a help on its card.
   */
  const phaseLabelIn = (rows: typeof scenarioRows) => (stepKey: string) => {
    const r = rows.find((x) => x.key === stepKey);
    return r ? `${r.orderLabel} · ${r.methodName}` : stepKey;
  };

  const runMethodAdjustment = () => {
    const phases = adjustmentPhases(scenarioRows);
    const res = pruefeTeilgruppen(stufenKatalog!.bausteine, scenarioRows, groups, checkConstraints, regelsatz);
    const nach = nachErneuterPruefung(subgroupMethods, autoAdjustments, res, generatedMaterials, phaseLabelIn(scenarioRows));
    setSubgroupMethods(nach.subgroupMethods);
    setGeneratedMaterials(nach.materials);
    setPruefStatus(nach.status);
    setAutoAdjustments(res.vorschlaege);
    setPruefung(res);
    setAllesZurueck(false);
    setExtraProposals(proposeAdditionalPhases(stufenKatalog!.bausteine, phases, adjustmentGroups(groups), checkConstraints));
    setAdjustedFor(signatureOf(scenarioRows));
  };
  pruefRef.current = runMethodAdjustment;

  /**
   * A phase was inserted (delta 1) or removed (delta -1) at `index`: everything stored per phase moves with it.
   * Method swaps stay exactly as the teacher left them (taken-back ones are not entered again); only the list
   * of additional phases is brought up to date. A result that was already out of date stays marked as such.
   */
  const applyFlowChange = (nextArrangement: Arrangement, index: number, delta: 1 | -1) => {
    const rows = buildScenarioRows(nextArrangement, bundle, blocksById, labelOf, groups, {}, {}, '', {}, []);
    const upToDate = adjustedFor !== null && adjustedFor === groupSignature;
    setArrangement(nextArrangement);
    // Everything stored per phase moves with it first.
    const methods = shiftStepKeys(subgroupMethods, index, delta);
    const previous = shiftAdjustmentKeys(autoAdjustments, index, delta);
    const materials = generatedMaterials.flatMap((m) => {
      const key = Object.keys(shiftStepKeys({ [m.stepKey]: true }, index, delta))[0];
      return key ? [{ ...m, stepKey: key }] : [];
    });
    if (upToDate) {
      // The cards follow the new flow: every phase, the added one too, gets its answer; what was taken over stays
      // only while the new check still gives it, as after "Erneut prüfen".
      const res = pruefeTeilgruppen(stufenKatalog!.bausteine, rows, groups, checkConstraints, regelsatz);
      const nach = nachErneuterPruefung(methods, previous, res, materials, phaseLabelIn(rows));
      setSubgroupMethods(nach.subgroupMethods);
      setGeneratedMaterials(nach.materials);
      setPruefStatus(nach.status);
      setAutoAdjustments(res.vorschlaege);
      setPruefung(res);
      setExtraProposals(proposeAdditionalPhases(stufenKatalog!.bausteine, adjustmentPhases(rows), adjustmentGroups(groups), checkConstraints));
      setAdjustedFor(signatureOf(rows));
    } else {
      setSubgroupMethods(methods);
      setGeneratedMaterials(materials);
      setAutoAdjustments(previous);
      setPruefung((prev) => verschiebePruefung(prev, index, delta));
    }
    setOerByStep((prev) => shiftStepKeys(prev, index, delta));
    setAiDiffByStep((prev) => shiftStepKeys(prev, index, delta));
    // Topic rows keep their texts and move with their phases, like after any other edit of the flow.
    setThematicRows((prev) =>
      prev
        ? prev.flatMap((r) => {
            const key = Object.keys(shiftStepKeys({ [r.key]: true }, index, delta))[0];
            return key ? [{ ...r, key }] : [];
          })
        : prev
    );
    setFocusedStepKey((prev) => (prev ? (Object.keys(shiftStepKeys({ [prev]: true }, index, delta))[0] ?? null) : prev));
  };

  const addProposedPhase = (p: AdditionalPhaseProposal) => {
    const res = addExtraPhase(arrangement, blocksById, p);
    applyFlowChange(res.arrangement, res.index, 1);
    setAddedPhases((prev) => [...prev.filter((a) => a.kennung !== res.added.kennung), res.added]);
  };

  const removeAddedPhase = (a: AddedPhase) => {
    const res = removeExtraPhase(arrangement, a);
    setAddedPhases((prev) => prev.filter((x) => x.kennung !== a.kennung));
    if (res) applyFlowChange(res.arrangement, res.index, -1);
  };

  /** Takes the proposed accompanying strand into the flow as the last phase (D3); undone with removeBegleitstrang. */
  const takeOverBegleitstrang = (st: Begleitstrang) => {
    const res = addExtraPhase(arrangement, blocksById, begleitstrangAlsPhase(st));
    applyFlowChange(res.arrangement, res.index, 1);
    setBegleitPhasen((prev) => [...prev.filter((a) => a.kennung !== res.added.kennung), res.added]);
    // A strand in the flow is a phase, not material as well.
    setGeneratedMaterials((prev) => prev.filter((m) => m.id !== begleitstrangMaterialId(st)));
  };

  const removeBegleitstrang = (a: AddedPhase) => {
    const res = removeExtraPhase(arrangement, a);
    setBegleitPhasen((prev) => prev.filter((x) => x.kennung !== a.kennung));
    if (res) applyFlowChange(res.arrangement, res.index, -1);
  };

  const undoAdjustments = (list: MethodAdjustment[]) => {
    setSubgroupMethods((prev) => applyAdjustments(prev, list, []));
  };

  const takeOverAdjustment = (a: MethodAdjustment) => {
    handleSubgroupMethodChange(a.stepKey, a.groupId, a.zuKennung);
    setAllesZurueck(false);
  };

  /** A help taken over goes into step 4 as material of its phase. */
  const takeOverSupport = (a: PhasenAntwort, phaseLabel: string) => {
    const m = hilfeAlsMaterial(a, phaseLabel);
    setGeneratedMaterials((prev) => [...prev.filter((x) => !(x.materialType === 'hilfe' && x.stepKey === a.stepKey && x.groupId === a.groupId)), m]);
  };

  const undoSupport = (a: Pick<PhasenAntwort, 'stepKey' | 'groupId'>) => {
    setGeneratedMaterials((prev) => prev.filter((x) => !(x.materialType === 'hilfe' && x.stepKey === a.stepKey && x.groupId === a.groupId)));
  };

  const updateGroup = (id: string, patch: Partial<LearnerGroup>) => {
    setGroups((prev) => prev.map((g) => (g.id === id ? { ...g, ...patch } : g)));
  };

  const handleSubgroupMethodChange = (stepKey: string, groupId: string, methodId: string | null) => {
    setSubgroupMethods((prev) => {
      const nextStep = { ...(prev[stepKey] || {}) };
      if (!methodId) delete nextStep[groupId];
      else nextStep[groupId] = methodId;
      return { ...prev, [stepKey]: nextStep };
    });
  };

  const handleEditDiffMeasure = (stepKey: string, groupId: string, groupLabel: string, measure: string) => {
    setAiDiffByStep((prev) => {
      const row = scenarioRows.find((r) => r.key === stepKey);
      const baseList = prev[stepKey]?.length ? [...prev[stepKey]] : row ? [...row.differentiation] : [];
      const exists = baseList.some((d) => d.groupId === groupId);
      const updated: StepDiffSuggestion[] = exists
        ? baseList.map((d) => (d.groupId === groupId ? { ...d, measure, source: 'manuell' } : d))
        : [...baseList, { groupId, groupLabel, measure, source: 'manuell' }];
      return { ...prev, [stepKey]: updated };
    });
  };

  const buildStructuredMatchRequest = ({ mitSignalen = true } = {}): MatchRequest => {
    const req: MatchRequest = { text: scenarioText };
    if (ansatzCodes.length) {
      const fmtAnsatz = new Set<string>();
      const fmtAnleitung = new Set<string>();
      const fmtEngagement = new Set<string>();
      const fmtInteraktion = new Set<string>();
      for (const id of ansatzCodes) {
        const opt = APPROACH_BY_ID.get(id);
        if (opt) {
          opt.ansatz.forEach((a) => fmtAnsatz.add(a));
          opt.anleitung?.forEach((a) => fmtAnleitung.add(a));
          opt.engagement?.forEach((a) => fmtEngagement.add(a));
          opt.interaktion?.forEach((a) => fmtInteraktion.add(a));
        } else {
          fmtAnsatz.add(id);
        }
      }
      if (fmtAnsatz.size) req.ansatz = [...fmtAnsatz];
      if (fmtAnleitung.size && ansatzCodes.length === 1) req.anleitung = [...fmtAnleitung];
      if (fmtEngagement.size && ansatzCodes.length === 1) req.engagement = [...fmtEngagement];
      if (fmtInteraktion.size && ansatzCodes.length === 1) req.interaktion = [...fmtInteraktion];
    }
    // Only send explicit class size so we NEVER overwrite group sizes written in scenarioText (e.g. "6 Kinder", "120 Studierende")
    const explicitGroup = Number(gruppeSize);
    if (explicitGroup > 0) req.gruppe = explicitGroup;
    if (maxTechnik) req.maxTechnik = maxTechnik;
    if (ohneInternet) req.ohneInternet = true;
    if (ohneKI) req.ohneKI = true;
    if (raumzeitFilter) req.raumzeit = [raumzeitFilter];
    if (raum) req.raum = raum;
    if (raum && raumBietet) req.raumBietet = raumBietet;
    if (ohneSchrift.length) req.ohneSchrift = SCHRIFT_ORDER.filter((x) => ohneSchrift.includes(x));
    if (Number(termine) > 0) req.termine = Number(termine);
    if (bevorzugt.length) req.bevorzugt = bevorzugt;
    // A completion only fills a gap: what the text itself states wins (explicit fields would beat the text).
    const ausText = matcher ? matcher.lesen(scenarioText).kriterien : {};
    // Accompanying goals: the boxes of step 1 together with those the text names (the field alone would drop them).
    if (begleitziele.length) {
      const gewaehlt = new Set([...begleitziele, ...((ausText.begleitziel as string[] | undefined) || [])]);
      req.begleitziel = valuesOf('begleitziel').map((w) => w.id).filter((id) => gewaehlt.has(id));
    }
    if (zielErg && !ausText.zielart && !ausText.zieltyp) req.zielart = zielErg;
    if (stufeErg && !ausText.bildungsstufe) req.bildungsstufe = stufeErg;
    if (Number(zeitErg) > 0 && !ausText.zeitMin) req.zeitMin = Number(zeitErg);
    if (themaErg.trim() && !extractSubjectAndTopic(scenarioText).thema) req.thema = themaErg.trim();
    // The optional "Fach" field counts like in the AI mode and in /api/plan, unless the text names a subject.
    const fbFeld = matcher ? fachbereichFromField(matcher, scenarioText, fach) : undefined;
    if (fbFeld) req.fachbereich = fbFeld;
    // "Mehr Angaben" are explicit choices of the teacher: they win over the text and over a completion.
    Object.assign(req, mehrAngabenInAnfrage(mehr));
    if (Object.keys(sozialformJeSchritt).length) req.sozialformSchritt = sozialformJeSchritt;
    return mitSignalen ? mitTextsignalen(req, textsignaleRef.current, ausText) : req;
  };

  /**
   * The sources of the current request, kept with a proposal: `ki` holds the fields a language model answered with. The
   * server's reader counts next to it in every path, also when the browser asks the user's language model itself.
   */
  const leseStandJetzt = (ki?: Record<string, unknown>): LeseStand => {
    const sig = textsignaleRef.current;
    return {
      gewaehlt: buildStructuredMatchRequest({ mitSignalen: false }) as unknown as Record<string, unknown>,
      ...(ki ? { ki } : {}),
      ...(sig?.text === scenarioText && sig.lesung ? { lesung: sig.lesung } : {})
    };
  };

  /**
   * Text for the AI path: the description plus the free-text details that have no request field. Everything with a
   * field (room, size, completions of "Fehlt noch", "Mehr Angaben" …) goes as structured field next to the text.
   */
  const buildEnrichedAiText = (): string => {
    const extras: string[] = [];
    if (fach.trim()) extras.push(`Fach: ${fach.trim()}`);
    if (thema.trim()) extras.push(`Thema: ${thema.trim()}`);
    if (didaktischerAnsatzLabel) extras.push(`Didaktischer Ansatz: ${didaktischerAnsatzLabel}`);
    if (lehrkraefteInfo.trim() && lehrkraefteInfo.trim() !== '1 Lehrkraft') {
      extras.push(`Lehrkräfte/Begleitung: ${lehrkraefteInfo.trim()}`);
    }
    if (lernziele.trim()) extras.push(`Lernziele: ${lernziele.trim()}`);
    return extras.length ? `${scenarioText.trim()}\n\nZusatzangaben: ${extras.join('; ')}` : scenarioText;
  };

  /**
   * An example is a request: it fills the fields of step 1 (with "Mehr Angaben") and asks the core for a proposal, so
   * the chain, the methods and every check come from the matcher. What was set before is replaced by the example.
   */
  const applyBeispiel = (ex: BeispielAnfrage) => {
    setFachVonHand(ex.fach);
    setThema(ex.thema);
    setScenarioText(ex.text);
    setAnsatzCodes([...ex.ansatz]);
    setCustomAnsatzText('');
    setLernziele(ex.lernziele);
    setProblemstellung(ex.problemstellung);
    setMaxTechnik('');
    setOhneInternet(/ohne\s+internet/i.test(ex.text));
    setOhneKI(false);
    setGruppeSize('');
    setRaumzeitFilter('');
    setRaum('');
    setRaumBietet(null);
    setOhneSchrift([]);
    setTermine('');
    setBegleitziele([]);
    setMehr({ ...ex.mehr });
    setGroups(STANDARD_LEARNER_GROUPS);
    setPresetContextSource(ex.label);
    clearErgaenzungen();
    setMatchNotice(null);
    setMatchAuftrag({ nr: Date.now(), art: 'beispiel', label: ex.label });
  };

  const syncTopicFromScenarioText = (serverFach?: string | null, serverThema?: string | null, themaBehalten = false) => {
    const local = themaBehalten ? { fach: '', thema: '' } : extractSubjectAndTopic(scenarioText);
    const nextFach = (serverFach || local.fach || '').trim();
    const nextThema = (serverThema || local.thema || '').trim();
    const topicChanged =
      (nextThema && nextThema.toLowerCase() !== thema.trim().toLowerCase()) ||
      (nextFach && nextFach.toLowerCase() !== fach.trim().toLowerCase());
    if (nextFach) {
      setFach(nextFach);
      fachAusText.current = true;
    } else if (!themaBehalten && fachAusText.current && fach) {
      // Der neue Text nennt kein Fach: das aus dem alten Text gelesene gilt nicht mehr (sonst „Kunst:“ über Erdkunde).
      setFach('');
      fachAusText.current = false;
    }
    if (nextThema) setThema(nextThema);
    if (topicChanged) {
      setThematicRows(null);
      setElaboration(null);
      setOerByStep({});
      setGeneratedMaterials([]);
      setAiDiffByStep({});
    }
    // Teilgruppen nur, wenn der Text welche nennt; sonst bleibt die Auswahl der Lehrkraft stehen.
    const genannteGruppen = gruppenAusText(scenarioText);
    if (genannteGruppen) setGroups(genannteGruppen);
    return detectMatrixTraitsFromText(scenarioText).signals.map((s) => s.trigger).slice(0, 3);
  };

  /**
   * Asks the core for a proposal for the request of step 1. `auftrag`: the run comes from an example or from the chain
   * select; then step 1 stays open and the notice says where the flow is. An example keeps its subject and topic.
   */
  const runDeterministicMatch = (auftrag?: MatchAuftrag) => {
    setMatchNotice(null);
    const detectedMatrixTriggers = syncTopicFromScenarioText(undefined, undefined, auftrag?.art === 'beispiel');
    const geplant = planeAblauf(matcher, buildStructuredMatchRequest());
    const res = geplant.ergebnis;
    setMatchResult(res);
    setLeseStand(leseStandJetzt());
    // Detected subgroups get their own notice in step 2; only the single-phase result mentions them here.
    const matrixHint = detectedMatrixTriggers.length
      ? ` Erkannte Teilgruppen (${[...new Set(detectedMatrixTriggers)].join(', ')}) kommen im Schritt Teilgruppen dazu.`
      : '';
    if (res.modus === 'ablauf' && res.arrangement) {
      setArrangement(res.arrangement);
      resetFlowDerived();
      // The untouched flow of an example belongs to its text: an own description starts from an empty flow again.
      templateFlowRef.current = auftrag?.art === 'beispiel' ? JSON.stringify(res.arrangement) : null;
      if (auftrag?.art === 'beispiel') {
        setMatchNotice(
          `Beispiel „${auftrag.label}“ geladen: Vorschlag für deinen Ablauf: ${res.kette?.label}. Sieh ihn dir im Schritt Methoden an oder überschreibe den Text mit deinem eigenen Vorhaben.`
        );
      } else if (auftrag?.art === 'kette') {
        setMatchNotice(`Neuer Vorschlag mit der Kette ${res.kette?.label}. Deine Angaben bleiben; sieh dir den Ablauf im Schritt Methoden an.`);
      } else {
        setMatchNotice(`Vorschlag für deinen Ablauf: ${res.kette?.label}. Du kannst ihn hier ansehen und anpassen.`);
        setStep(2);
      }
    } else if (res.modus === 'phase') {
      setMatchNotice(
        `${
          geplant.phase?.grund === 'zeit' && !geplant.phase.zeitAngenommen
            ? `${geplant.phase.budget} Minuten reichen nicht für einen ganzen Ablauf`
            : 'Das klingt nach einer einzelnen Phase'
        }: ${res.vorschlaege.length} ${res.vorschlaege.length === 1 ? 'Methode' : 'Methoden'} gefunden. Klicke unten eine an, um sie zu übernehmen.${matrixHint}`
      );
    }
  };

  /**
   * Proposal without AI: waits briefly for the signals of the current text, so a quick click plans the same flow as the API.
   * An answer that is already there is used at once. Without one (offline, slow server) the core plans alone. The run uses the latest render (runMatchRef).
   */
  const vorschlagen = async (auftrag?: MatchAuftrag): Promise<void> => {
    if (scenarioText.trim() && typeof fetch === 'function') {
      setLiestText(true);
      let frist: ReturnType<typeof setTimeout> | undefined;
      await Promise.race([signaleLaden(scenarioText, fach), new Promise((r) => (frist = setTimeout(r, SIGNAL_FRIST_MS)))]);
      clearTimeout(frist);
      setLiestText(false);
    }
    runMatchRef.current?.(auftrag);
  };

  runMatchRef.current = runDeterministicMatch;
  vorschlagenRef.current = vorschlagen;

  const runAiTranslate = async () => {
    setBusyAi(true);
    setMatchNotice(null);
    try {
      let json: {
        quelle?: string;
        gecacht?: boolean;
        hinweis?: string;
        fehler?: string;
        erkanntesFach?: string | null;
        erkanntesThema?: string | null;
        anfrage?: Record<string, unknown>;
        ergebnis?: MatchResult;
      };
      // The structured fields win over what the language model reads (server and browser path alike).
      // Guesses of the server's own readers stay out: they would beat what the language model understood.
      const felder = ohneText(buildStructuredMatchRequest({ mitSignalen: false }));
      if (byok.enabled && byok.directBrowser) {
        json = await runDirectTranslate(byok, buildEnrichedAiText(), felder);
      } else {
        const res = await fetch('/api/assistant/translate', {
          method: 'POST',
          headers: byokHeaders(),
          body: JSON.stringify({ ...felder, text: buildEnrichedAiText() })
        });
        json = await res.json();
        if (!res.ok) {
          setMatchNotice(`Hinweis: ${json.fehler || 'Anfrage fehlgeschlagen.'}`);
          return;
        }
      }
      if (json.quelle !== 'llm') {
        // Without an answer of the language model the rules plan, with the same signals as "Ohne KI vorschlagen".
        await vorschlagen();
        if (json.hinweis) setMatchNotice(json.hinweis);
        return;
      }
      syncTopicFromScenarioText(json.erkanntesFach, json.erkanntesThema);
      if (json.ergebnis) {
        setMatchResult(json.ergebnis);
        setLeseStand(leseStandJetzt(json.anfrage ?? {}));
      }
      if (json.ergebnis?.modus === 'ablauf' && json.ergebnis?.arrangement) {
        setArrangement(json.ergebnis.arrangement as Arrangement);
        resetFlowDerived();
        setStep(2);
      }
      setMatchNotice('Vorschlag für deinen Ablauf: von der KI verstanden, mit den Regeln des Methodenkatalogs geprüft.');
    } catch (e) {
      await vorschlagen();
      // After the run, which sets its own notice.
      setMatchNotice(`KI-Anfrage fehlgeschlagen (${e instanceof Error ? e.message : 'Fehler'}). Der Vorschlag kommt aus den Regeln des Methodenkatalogs.`);
    } finally {
      setBusyAi(false);
    }
  };

  const toggleDictation = () => {
    const w = window as unknown as {
      SpeechRecognition?: new () => {
        lang: string;
        interimResults: boolean;
        onresult: (e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void;
        onend: () => void;
        onerror: () => void;
        start: () => void;
      };
      webkitSpeechRecognition?: new () => {
        lang: string;
        interimResults: boolean;
        onresult: (e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void;
        onend: () => void;
        onerror: () => void;
        start: () => void;
      };
    };
    const SR = w.SpeechRecognition || w.webkitSpeechRecognition;
    if (!SR) {
      setMatchNotice('Spracheingabe wird von diesem Browser leider nicht unterstützt (Chrome/Edge empfohlen).');
      return;
    }
    const rec = new SR();
    rec.lang = 'de-DE';
    rec.interimResults = false;
    setListening(true);
    rec.onresult = (e) => {
      const transcript = e.results?.[0]?.[0]?.transcript || '';
      if (transcript) setScenarioText((prev) => (prev.trim() ? `${prev.trim()} ${transcript}` : transcript));
    };
    rec.onend = () => setListening(false);
    rec.onerror = () => setListening(false);
    rec.start();
  };

  const jumpToResources = (tab: StudioTab, stepKey: string) => {
    setFocusedStepKey(stepKey);
    setDetailBlatt(false);
    if (tab === 'diff') {
      setStep(3);
    } else {
      setResourceTab(tab);
      setStep(4);
    }
  };

  const downloadFile = (filename: string, content: string, mime: string) => {
    const blob = new Blob([content], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
  };

  const resolveTimelineSvgString = (): string | null => {
    if (!svgRef.current) return null;
    const cs = getComputedStyle(document.documentElement);
    const vars = ['--dA', '--dB', '--dC', '--dD', '--paper', '--surface', '--ink', '--ink-2', '--rule', '--on-domain', '--display'];
    let xml = new XMLSerializer().serializeToString(svgRef.current);
    for (const v of vars) {
      const resolved = cs.getPropertyValue(v).trim();
      if (resolved) xml = xml.split(`var(${v})`).join(resolved);
    }
    return xml;
  };

  const exportSvg = () => {
    const xml = resolveTimelineSvgString();
    if (!xml) return;
    downloadFile('fmt-szenario-zeitband.svg', xml, 'image/svg+xml;charset=utf-8');
  };

  const handlePrintPdf = () => {
    const effThematic = texteZumThema ? mitAktuellemMaterial(texteZumThema, scenarioRows) : buildDefaultThematicRows(scenarioRows, groups, fach, thema);
    const effNarrative =
      ausarbeitungZumThema && ausarbeitungZumThema.trim()
        ? ausarbeitungZumThema
        : buildStructuredLessonText(arrangement, scenarioRows, effThematic, groups, {
            fach,
            thema,
            didaktischerAnsatz: didaktischerAnsatzLabel,
            lehrkraefteInfo: lehrendeZeile,
            lernziele,
            problemstellung,
            hinweise,
            totalDurationMin: validation.dauerMin,
            labelOf,
            ...entwurfMeta
          });
    const sc = buildNeutralLearningScenario(arrangement, scenarioRows, groups, {
      fach,
      thema,
      didaktischerAnsatz: didaktischerAnsatzLabel,
      lehrkraefteInfo: lehrendeZeile,
      lernziele,
      problemstellung,
      hinweise,
      thematicRows: effThematic,
      elaboration: effNarrative,
      generatedMaterials,
      totalDurationMin: validation.dauerMin,
      labelOf,
      ...entwurfMeta
    });
    const html = exportArrangementHtmlHandout(arrangement, blocksById, validation, {
      fach,
      thema,
      didaktischerAnsatz: didaktischerAnsatzLabel,
      lehrkraefteInfo: lehrendeZeile,
      profil: exportProfil,
      lernziele,
      problemstellung,
      kiAusarbeitung: effNarrative,
      timelineSvg: resolveTimelineSvgString(),
      groups,
      thematicRows: effThematic,
      generatedMaterials,
      scenarioRows,
      ...(rollenFuerDruck.current?.() ?? {}),
      machineReadableJson: JSON.stringify(sc, null, 2)
    });
    printHtmlDocument(html);
  };

  const handlePrintOnePage = () => {
    const effThematic = texteZumThema ? mitAktuellemMaterial(texteZumThema, scenarioRows) : buildDefaultThematicRows(scenarioRows, groups, fach, thema);
    const html = exportArrangementOnePageSheet(arrangement, blocksById, validation, {
      fach,
      thema,
      didaktischerAnsatz: didaktischerAnsatzLabel,
      lehrkraefteInfo: lehrendeZeile,
      profil: exportProfil,
      lernziele,
      timelineSvg: resolveTimelineSvgString(),
      groups,
      thematicRows: effThematic,
      generatedMaterials,
      scenarioRows
    });
    printHtmlDocument(html);
  };

  const buildCurrentScenarioSnapshot = (title: string) => ({
    title,
    fach,
    thema,
    hinweise,
    scenarioText,
    ansatzCodes,
    customAnsatzText,
    gruppeSize,
    maxTechnik,
    ohneInternet,
    ohneKI,
    raumzeitFilter,
    raum,
    raumBietet: raumBietet ?? undefined,
    ohneSchrift,
    termine,
    begleitziele,
    mehrAngaben: Object.keys(mehr).length ? mehr : undefined,
    lernziele,
    problemstellung,
    didaktischerAnsatz: didaktischerAnsatzLabel,
    lehrkraefteInfo,
    arrangement,
    groups,
    aiDiffByStep,
    oerByStep,
    subgroupMethods,
    sozialformSchritt: Object.keys(sozialformJeSchritt).length ? sozialformJeSchritt : undefined,
    generatedMaterials,
    thematicRows,
    elaboration,
    entwurfAngaben: angaben || undefined,
    begleitPhasen: begleitPhasen.length ? begleitPhasen : undefined
  });

  const handleSaveBrowser = (asNew = false) => {
    const title = thema ? `${fach ? `${fach}: ` : ''}${thema}` : arrangement.name;
    const { saved, list } = saveScenarioToStorage({
      id: asNew ? undefined : activeSavedId || undefined,
      ...buildCurrentScenarioSnapshot(title)
    });
    setActiveSavedId(saved.id);
    setSavedScenarios(list);
    setSaveNotice(`Szenario „${saved.title}“ im Browser gespeichert (${list.length} insgesamt).`);
    setTimeout(() => setSaveNotice(null), 4000);
  };

  const applyImportedScenario = (p: Partial<SavedScenario> & { arrangement: Arrangement }, label: string, savedId: string | null = null) => {
    // Plans saved before a method was merged or renamed keep working.
    setArrangement(migrateKennungen(p.arrangement, bundle?.weiterleitungen));
    if (p.fach !== undefined) setFachVonHand(p.fach);
    if (p.thema !== undefined) setThema(p.thema);
    if (p.hinweise !== undefined) setHinweise(p.hinweise);
    if (p.scenarioText !== undefined) setScenarioText(p.scenarioText);
    if (p.ansatzCodes !== undefined) setAnsatzCodes(p.ansatzCodes);
    if (p.customAnsatzText !== undefined) setCustomAnsatzText(p.customAnsatzText);
    if (p.gruppeSize !== undefined) setGruppeSize(p.gruppeSize);
    if (p.maxTechnik !== undefined) setMaxTechnik(p.maxTechnik);
    if (p.ohneInternet !== undefined) setOhneInternet(p.ohneInternet);
    if (p.ohneKI !== undefined) setOhneKI(p.ohneKI);
    if (p.raumzeitFilter !== undefined) setRaumzeitFilter(p.raumzeitFilter);
    // Old entries carry lernort, raumFilter or ohneLesen; storage and import read them into these fields.
    const rahmen = rahmenAusAltbestand(p as Record<string, unknown>);
    setRaum(rahmen.raum ?? '');
    setRaumBietet(rahmen.raumBietet ?? null);
    setOhneSchrift(rahmen.ohneSchrift ?? []);
    setTermine(rahmen.termine ?? '');
    setBegleitziele(Array.isArray(p.begleitziele) ? p.begleitziele.filter((x) => typeof x === 'string') : []);
    // Files may come from anyone: only codes the core offers for the field are kept.
    // Saved before "Mehr Angaben" existed: the selects show what the arrangement's context still holds.
    const erlaubtFuer = (feld: CodeFeld) => werteVon(feld).map((w) => w.code);
    setMehr(
      p.mehrAngaben === undefined
        ? mehrAngabenAusKontext(p.arrangement.kontext, erlaubtFuer)
        : mehrAngabenLesen(p.mehrAngaben, erlaubtFuer) || {}
    );
    if (p.lernziele !== undefined) setLernziele(p.lernziele);
    if (p.problemstellung !== undefined) setProblemstellung(p.problemstellung);
    if (p.lehrkraefteInfo !== undefined) setLehrkraefteInfo(p.lehrkraefteInfo);
    if (p.groups?.length) {
      // A blocked trait (Lerntypen) is not evaluated: the value is dropped and step 3 says so once.
      const geprueft = ohneGesperrteMerkmale(p.groups, bundle?.teilgruppen.gesperrt);
      setGroups(geprueft.groups);
      setGesperrtHinweis(geprueft.entfernt ? 'offen' : null);
    }
    if (p.aiDiffByStep) setAiDiffByStep(p.aiDiffByStep);
    if (p.oerByStep) setOerByStep(p.oerByStep);
    setSubgroupMethods(bereinigeSubgroupMethods(p.subgroupMethods));
    setSozialformJeSchritt(bereinigeSozialformSchritt(p.sozialformSchritt));
    setAutoAdjustments([]);
    setAdjustedFor(null);
    setPruefung(null);
    setAllesZurueck(false);
    setPruefStatus(null);
    setExtraProposals([]);
    setAddedPhases([]);
    setBegleitPhasen(p.begleitPhasen || []);
    setGeladeneAngaben(p.entwurfAngaben || null);
    if (p.generatedMaterials) setGeneratedMaterials(p.generatedMaterials);
    if (p.thematicRows !== undefined) setThematicRows(p.thematicRows);
    if (p.elaboration !== undefined) setElaboration(p.elaboration);
    setMatchResult(null);
    // Die Anfrage eines früheren Entwurfs gehört nicht zum geladenen Szenario.
    setEntwurfAnfrage(undefined);
    clearErgaenzungen();
    setActiveSavedId(savedId);
    setShowSavedDrawer(false);
    setShowJsonImport(false);
    // A finished thematic scenario opens on the step „Szenario“, everything else on „Methoden“.
    setStep(p.elaboration || (p.thematicRows && p.thematicRows.length > 0) ? 5 : 2);
    setSaveNotice(label);
    setTimeout(() => setSaveNotice(null), 4000);
  };

  const handleLoadSaved = (sc: SavedScenario) => {
    applyImportedScenario(sc, `Szenario „${sc.title}“ geladen.`, sc.id);
  };

  const handleDownloadProjectFile = () => {
    const title = thema ? `${fach ? `${fach}: ` : ''}${thema}` : arrangement.name;
    const json = exportScenarioProjectJson(buildCurrentScenarioSnapshot(title));
    const slug = (thema || arrangement.name).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'szenario';
    downloadFile(`fmt-${slug}.fmt.json`, json, 'application/json;charset=utf-8');
  };

  const handleImportRawProject = (raw: string, fallbackName: string) => {
    const res = importScenarioProjectJson(raw);
    if (!res.ok) {
      setSaveNotice(`Import fehlgeschlagen: ${res.fehler}`);
      return;
    }
    applyImportedScenario(res.project, `Szenario „${res.project.title || fallbackName}“ vollständig importiert.`);
    setJsonImportDraft('');
  };

  const handleUploadProjectFile = (file: File) => {
    file.text().then((raw) => handleImportRawProject(raw, file.name));
  };

  const nErr = validation.meldungen.filter((m) => m.schwere === 'Fehler').length;
  const nWarn = validation.meldungen.length - nErr;
  const pruefDetailsOffen = (showValidationDetails ?? nErr > 0) && explainedMessages.length > 0;
  const pruefZeile = `${validation.gueltig ? '✓ Ablauf stimmig' : `✕ ${nErr} zu prüfen`}${nWarn > 0 ? ` · ${nWarn} ${nWarn === 1 ? 'Hinweis' : 'Hinweise'}` : ''}`;
  const userLlmActive = isUserLlmConfigured(byok);
  const llmAvailable = Boolean(meta?.llmConfigured || userLlmActive);
  const totalAttachedOer = Object.values(oerByStep).reduce((s, list) => s + list.length, 0);
  const hasFlow = scenarioRows.length > 0;
  const canPropose = scenarioText.trim().length > 0;
  // Class size as typed in "Mehr Angaben", else as recognised in the description.
  // What the matcher assumed because the request left it open (pflichtangaben.angenommen), the other notes on the
  // sequence (annahmen of the plan), and why chain steps stayed open (shown above the flow).
  const annahmenListe = [...new Set((matchResult?.pflichtangaben?.angenommen || []).map((x) => x.grund))];
  const ablaufHinweise = [...new Set((matchResult?.modus === 'ablauf' && matchResult.annahmen) || [])].filter((t) => !annahmenListe.includes(t));
  const offeneSchritte =
    matchResult?.modus === 'ablauf'
      ? (matchResult.offenGruende || []).map((o) => ({
          ...o,
          label: bundle?.ketten.find((k) => k.id === matchResult.kette?.id)?.schritte.find((st) => st.id === o.schritt)?.label || o.schritt
        }))
      : [];
  // The line "Verstanden" and "Fehlt noch" read back from the last proposal (W13).
  const verstanden = matchResult ? verstandenAus(matchResult, labelOf, extractSubjectAndTopic(scenarioText).thema || undefined) : null;
  const erkannt = matchResult && leseStand ? erkannteMerkmale(matchResult, leseStand, labelOf, bundle?.ketten ?? [], blocksById, new Set(scenarioRows.map((r) => r.methodId)), merkmalNamen) : null;
  // Rule messages: only for methods in the arrangement (a proposal not taken or a method swapped out says nothing).
  // Method messages stand at their row in step 2; situation-level ones (no method) and those of a method in the
  // arrangement without a row of its own (e.g. in a slot) stand under "Hinweise zum Ablauf".
  // A message about several methods (the safety note) stays while any of them is in the arrangement.
  // The answer's parts the draft reads: from the last proposal, else as saved with a loaded scenario.
  const angaben: EntwurfAngaben | null = matchResult ? entwurfAngabenAus(matchResult) : geladeneAngaben;
  // A choice of "Mehr Angaben" sent with the last proposal and cleared since: that answer still holds the old value, so
  // the draft and the rule check read the core's answer for the current request instead (computed once per request).
  const mehrJetzt = mehrAngabenInAnfrage(mehr);
  const geleert = (f: GewaehltesFeld) => mehrJetzt[f] === undefined && Boolean(angaben?.gewaehlt?.includes(f));
  const aktuelleAngaben = (): EntwurfAngaben => {
    const req = buildStructuredMatchRequest();
    const key = JSON.stringify(req);
    if (aktuelleAntwortRef.current?.key !== key) aktuelleAntwortRef.current = { key, angaben: entwurfAngabenAus(planeAblauf(matcher, req).ergebnis) };
    return aktuelleAntwortRef.current.angaben;
  };
  const quelleFuer = (f: GewaehltesFeld) => (geleert(f) ? aktuelleAngaben() : angaben);
  // Rule messages for the flow as it is now (core regelmeldungenNeuPruefen): every method in it is checked again in
  // the plan's situation (the last answer, a choice of "Mehr Angaben" made since wins), and so are the messages of the
  // situation (fit rules without a method, safety note, accompanying goal without dates, form of proof). A method
  // swapped in by hand gets its warning, one swapped out loses it, and a cleared choice leaves no old message: the
  // field then holds what the core reads from the current request (e.g. the stage from the text), or nothing.
  // Dates, accompanying goals and room as the current request holds them (a field of step 1, else the reading of the
  // text), so a value changed or cleared since the last proposal leaves no old begleitziel-braucht-termine or safety
  // note: no dates means one lesson, as the core reads it.
  const anfrageJetzt: Record<string, unknown> = buildStructuredMatchRequest();
  const textJetzt = matcher ? matcher.lesen(scenarioText).kriterien : {};
  const jetzt = (f: 'termine' | 'begleitziel' | 'raum') => anfrageJetzt[f] ?? textJetzt[f];
  const regelAnfrage: Record<string, unknown> = {
    bildungsstufe: arrangement.kontext?.bildungsstufe,
    vorwissen: arrangement.kontext?.vorwissen,
    fachbereich: planFachbereich,
    ...(angaben?.regelLage || {}),
    ...(matchResult?.kriterien || {}),
    ...mehrJetzt,
    ...Object.fromEntries(REGEL_MEHR_FELDER.filter(geleert).map((f) => [f, aktuelleAngaben().regelLage?.[f] ?? ''])),
    termine: jetzt('termine'),
    begleitziel: jetzt('begleitziel'),
    raum: jetzt('raum'),
    lernort: undefined,
    // The request text can name the danger itself (tools, machines): the core then keeps its safety note.
    text: scenarioText || undefined
  };
  const nachweisJetzt = mehr.nachweis ? [mehr.nachweis] : quelleFuer('nachweis')?.nachweis;
  const regelmeldungen = meldungenImAblauf(
    regelmeldungenNeuPruefen(angaben?.regelmeldungen || [], usedBlocks, regelAnfrage, bundle, {
      raum: (jetzt('raum') as string | undefined) || angaben?.raumAngenommen || undefined,
      modus: matchResult?.modus,
      ...(nachweisJetzt ? { nachweis: nachweisJetzt } : {})
    }),
    usedBlocks,
    bundle?.regeln
  );
  const zeilenMethoden = new Set(scenarioRows.map((r) => r.methodId));
  const ablaufRegelmeldungen = regelmeldungen.filter((m) => !m.baustein || !zeilenMethoden.has(m.baustein));
  const classSize = Number(gruppeSize) || Number(matchResult?.kriterien?.gruppe) || undefined;
  // Minuten, um die der Ablauf das angegebene Zeitbudget überschreitet.
  const ueberZeit = Math.max(0, (validation?.dauerMin ?? 0) - (arrangement.kontext?.zeitbudgetMin || Infinity));
  // Zahlen, die der Vorschlag im Freitext erkannt hat und die noch in keinem Feld stehen (Angebot zum Übernehmen).
  // Nur, was der Text wirklich nennt: ein vom Kern angenommener Wert (pflichtangaben.angenommen) oder ein fehlender
  // (pflichtangaben.fehlt) wird nicht angeboten.
  const ausTextAngebot: Array<{ label: string; setzen: () => void }> = [];
  {
    const { gruppe: g, zeitMin: z } = ausTextWerte(matchResult);
    if (!gruppeSize && g) ausTextAngebot.push({ label: `${g} Lernende`, setzen: () => setGruppeSize(String(g)) });
    if (!zeitErg && !mehr.zeitMin && z) ausTextAngebot.push({ label: `${z} Minuten`, setzen: () => setZeitErg(String(z)) });
  }
  // Draft (step 5): planning profile from the core answer, room, size, unit, proof and the plan's notes.
  const angenommenRaum = angaben?.raumAngenommen;
  const raumCode = raum || angaben?.raum || angenommenRaum || '';
  const zielCode = angaben?.zielart;
  // Accompanying goals as the matcher read them (boxes and text), the strands it proposes and those taken into the flow.
  const begleitzielCodes = angaben?.begleitziele || begleitziele;
  const begleitstraenge: Begleitstrang[] = angaben?.begleitstrang || [];
  const begleitPhasenNow = begleitPhasen.filter((a) => scenarioRows.some((r) => r.methodId === a.kennung));
  const begleitImAblauf = (st: Begleitstrang) => begleitPhasenNow.find((a) => a.kennung === st.baustein);
  const begleitHinweise = begleitzielHinweise(angaben?.hinweise);
  // Planning profile of the draft: chosen in step 1 or 5, else the core's. When the last proposal had a chosen profile
  // that is cleared now, the core derives it again from the Bildungsstufe and the text (no new proposal needed).
  const profilAbgeleitet =
    !mehr.planungsprofil && angaben?.planungsprofilGewaehlt && bundle?.planungsprofile?.profile?.length
      ? waehlePlanungsprofil(bundle.planungsprofile.profile, { bildungsstufe: arrangement.kontext?.bildungsstufe, text: scenarioText })
      : null;
  vorlagenRef.current = llmAvailable
    ? {
        braucht: (row) => Boolean(row.block && brauchtVorlage(bundle, row.block.kennung)),
        hat: (row) => generatedMaterials.some((m) => m.stepKey === row.key && m.materialType !== 'hilfe'),
        erzeuge: async (row) => {
          const payload = {
            baustein: row.methodId,
            phaseLabel: row.phaseLabel,
            dauerMin: row.durationMin,
            fach,
            thema,
            bildungsstufe: arrangement.kontext?.bildungsstufe ? labelOf('bildungsstufe', arrangement.kontext.bildungsstufe) : undefined,
            materialTyp: 'vorlage',
            mode: 'ki'
          };
          let json: { fehler?: string; material?: string };
          if (byok.enabled && byok.directBrowser) json = await runDirectMaterial(byok, payload);
          else {
            const res = await fetch('/api/assistant/material', { method: 'POST', headers: byokHeaders(), body: JSON.stringify(payload) });
            json = await res.json();
            if (!res.ok) throw new Error(json.fehler || 'Vorlage fehlgeschlagen.');
          }
          if (json.fehler || !json.material) throw new Error(json.fehler || 'Vorlage fehlgeschlagen.');
          return {
            id: `mat-${Date.now()}-${row.key}`,
            stepKey: row.key,
            title: `${row.methodName} – Vorlage`,
            materialType: 'vorlage',
            content: String(json.material),
            createdAt: new Date().toISOString(),
            herkunft: 'ki'
          };
        },
        onNeu: (items) => setGeneratedMaterials((prev) => [...prev, ...items])
      }
    : null;
  const entwurfMeta: EntwurfMeta = {
    planungsprofile: bundle?.planungsprofile,
    planungsprofil: mehr.planungsprofil || profilAbgeleitet?.profil.id || angaben?.planungsprofil,
    planungsprofilAngenommen: mehr.planungsprofil ? false : profilAbgeleitet ? profilAbgeleitet.angenommen : Boolean(angaben?.planungsprofilAngenommen),
    raum: raumCode ? `${labelOf('raumtyp', raumCode)}${!raum && !angaben?.raum && angenommenRaum ? ' (angenommen)' : ''}` : undefined,
    anzahl: classSize,
    // Unit, proof and grading as chosen in "Mehr Angaben" count at once; otherwise as the last proposal read them, or,
    // for a choice cleared since, as the core answers the current request.
    einheit: mehrJetzt.einheit || quelleFuer('einheit')?.einheit,
    nachweis: (mehr.nachweis ? [mehr.nachweis] : quelleFuer('nachweis')?.nachweis)?.map((f) => labelOf('nachweisform', f)).join(' oder ') || undefined,
    bewertet: mehrJetzt.bewertet ?? quelleFuer('bewertet')?.bewertet,
    hauptziel: zielCode ? labelOf('zielart', zielCode) : bundle?.ketten.find((k) => k.id === arrangement.zieltyp)?.label,
    begleitziele: begleitzielCodes.length ? begleitzielCodes.map((c) => labelOf('begleitziel', c)) : undefined,
    // A strand taken into the flow is a phase of the plan now, no longer a proposal.
    begleitstrang: begleitstraenge
      .filter((st) => !begleitImAblauf(st))
      .map((st) => ({ begleitziel: labelOf('begleitziel', st.begleitziel), methode: st.name, dauerMin: st.dauerMin, baustein: st.baustein })),
    regelmeldungen: regelmeldungen.length ? regelmeldungen : undefined,
    regeln: bundle?.regeln
  };
  const exportProfil = entwurfBegriffe(entwurfMeta, arrangement.kontext?.bildungsstufe);
  const verlaufSpalten = exportProfil?.spalten;
  // The untouched default "1 Lehrkraft" is not shown outside the school terms.
  const lehrendeZeile = lehrendeInfo(lehrkraefteInfo, entwurfMeta, arrangement.kontext?.bildungsstufe);
  const step2Groups = mainGroupOnly(groups, classSize);
  const adjustmentStale = adjustedFor !== null && adjustedFor !== groupSignature;
  // Neu geholt wird beim Betreten des Schritts und wenn eine Teilgruppe dazukommt oder wegfällt; andere Änderungen
  // (Kästchen, Anzahl) melden sich als veraltet, damit die Meldung der letzten Prüfung stehen bleibt.
  autoVorschlag.current.bedarf = hasFlow && subgroups.length > 0 && adjustedFor !== groupSignature ? subgroups.map((g) => g.id).join('|') : null;
  // Step 3 after FMT 3.0 (D7): the answers of the last check through the adapter, only for the subgroups the teacher
  // set up, with group size and learning action only as stated in step 1.
  const suchkernHandlungen = suchkernAbbildung.uebertragen.filter((u) => u.kategorie === 'handlung' || u.kategorie === 'handlung2').map((u) => String(u.wert));
  const suchkernTeilgruppen =
    step === 3 && f3.suchkern && pruefung && !adjustmentStale
      ? pruefeTeilgruppen3({
          bundle: f3.suchkern,
          regelsatz: bundle.teilgruppen,
          phasen: adjustmentPhases(scenarioRows),
          gruppen: adjustmentGroups(groups).map((g) => ({ ...g, anzahl: groups.find((x) => x.id === g.id)?.count })),
          antworten: pruefung.antworten,
          baustein: (k) => blocksById.get(k),
          anzahl: Number(gruppeSize) > 0 ? Number(gruppeSize) : undefined,
          handlungen: suchkernHandlungen,
          lehrende: mehr.lehrende,
          gestuetzt: (k) =>
            suchkernSuche.art === 'liste' && suchkernSuche.antwort.liste.some((e) => e.variant_id.split(':')[0] === k && e.klasse === 'gestützt')
        })
      : null;
  // In step 2 another proposal is only offered while it cannot discard own work:
  // the flow is still the proposed one and nothing has been built on it yet.
  const otherProposalSafe =
    matchResult?.modus === 'ablauf' &&
    Boolean(matchResult.arrangement) &&
    JSON.stringify(matchResult.arrangement) === JSON.stringify(arrangement) &&
    totalAttachedOer === 0 &&
    generatedMaterials.length === 0 &&
    Object.keys(subgroupMethods).length === 0 &&
    !elaboration;

  // Frame for every picker of another method (replacement in step 2, parallel method in step 3): the request as the
  // core read it, else the fields of step 1, with the chain and the number of teachers. The core filters the candidates.
  const kandidatenRahmen: KandidatenRahmen = {
    constraints: { ...checkConstraints, anfrage: checkConstraints.anfrage ?? (ohneText(buildStructuredMatchRequest()) as MatchRequest) },
    zieltyp: arrangement.zieltyp,
    lehrende: mehr.lehrende,
    ketten: bundle.ketten,
    regelwerk: regelsatz
  };
  // What the core left out and why (with the method's field), and the helps the request named (no phase).
  const ausschluesse = ausschlussZeilen(matchResult, blocksById, bundle);
  const hilfenNamen = genannteHilfenNamen(matchResult, blocksById);
  const AUSSCHLUSS_SICHTBAR = 8;
  const ausschlussBlock = () =>
    ausschluesse.length > 0 ? (
      <section aria-label="Nicht eingeplant" className="card" style={{ padding: '10px 14px', marginTop: 10, borderLeft: '4px solid var(--grid)' }}>
        <strong style={{ fontFamily: 'var(--display)', fontSize: 14 }}>
          {matchResult?.modus === 'ablauf' ? 'Genannt, aber nicht eingeplant' : 'Nicht vorgeschlagen, weil der Bedarf nicht gedeckt ist'}
        </strong>
        <ul style={{ margin: '4px 0 0', paddingLeft: 20, fontSize: 14 }}>
          {ausschluesse.slice(0, AUSSCHLUSS_SICHTBAR).map((z) => (
            <li key={z.baustein}>
              <strong>{z.name}</strong> {z.grund}.
              {z.merkmal && (
                <div className="muted bk-klein">
                  Merkmal: {z.merkmal}
                  {z.wfeld ? ` · W-Feld: ${z.wfeld}` : ''}
                </div>
              )}
            </li>
          ))}
        </ul>
        {ausschluesse.length > AUSSCHLUSS_SICHTBAR && (
          <p className="muted" style={{ fontSize: 13, margin: '4px 0 0' }}>
            Dazu {ausschluesse.length - AUSSCHLUSS_SICHTBAR} weitere Methoden.
          </p>
        )}
      </section>
    ) : null;

  // ------------------------------------------------------------------ Arbeitsfläche (Paket 7)
  const zeitModell = zeitleistenModell(scenarioRows);
  // Kopfzeile und Prüfung zählen Begleitstrang und Wiederkehr mit, Spur, Lineal und Vorschau den Hauptablauf: beschriftet.
  const summen = zeitSummen(zeitModell, validation.dauerMin);
  const ausgewaehlterKey =
    focusedStepKey && scenarioRows.some((r) => r.key === focusedStepKey) ? focusedStepKey : (zeitModell.haupt[0]?.key ?? scenarioRows[0]?.key ?? null);
  const ausgewaehlteRow = scenarioRows.find((r) => r.key === ausgewaehlterKey) ?? null;
  const ausgewaehlterBlock = ausgewaehlteRow ? blocksById.get(ausgewaehlteRow.methodId) : undefined;
  const begriffe = { lehrende: exportProfil?.lehrende || 'Lehrkraft', lernende: exportProfil?.lernende || 'Lernende' };
  const methodName = (k: string) => blocksById.get(k)?.name ?? k;
  const pruefungJetzt = adjustmentStale ? null : pruefung;
  const phasenKeys = zeitModell.haupt.map((p) => p.key);
  // Eingebettete Methoden und weitere Zweige stehen gebündelt an ihrer Phase; Begleitstrang und Wiederkehr zählen mit.
  const unterKeys = Object.fromEntries(zeitModell.haupt.map((p) => [p.key, [...p.eingebettet, ...p.zweige]]));
  const nebenKeys = zeitModell.neben.map((n) => n.key);
  const ortName = (k: string) => {
    const r = scenarioRows.find((x) => x.key === k);
    if (!r || phasenKeys.includes(k) || nebenKeys.includes(k)) return undefined;
    return r.isNestedSlot ? `Eingebettet: ${r.methodName}` : `Zweig: ${r.methodName}`;
  };
  const ohneProfil = new Set(uncheckedSubgroups.map((g) => g.id));
  const spuren: SpurEintrag[] = groups
    .filter((g) => !isMainGroup(g))
    .map((g) => {
      if (!g.active) return { gruppe: g, spur: null };
      const geprueft = Boolean(pruefungJetzt?.antworten.some((a) => a.groupId === g.id));
      return {
        gruppe: g,
        ...(ohneProfil.has(g.id) ? { hinweis: 'Für diese Teilgruppe fehlt ein Profil; ohne Profil gibt es nichts zu prüfen.' } : {}),
        spur: teilgruppenSpur({
          groupId: g.id,
          phasen: phasenKeys,
          unter: unterKeys,
          neben: nebenKeys,
          ortName,
          pruefung: geprueft ? pruefungJetzt : null,
          subgroupMethods,
          generatedMaterials,
          abgelehnt,
          methodName
        })
      };
    });
  const klasseVon = (k: string) => (suchkernSuche.art === 'liste' ? suchkernSuche.antwort.liste.find((e) => methodeVon(e.variant_id) === k)?.klasse : undefined);
  const klassenLabel = (k: string) => f3.suchkern?.uiTexte.klassen[k]?.label ?? k;
  const klassen = klassenUebersicht(zeitModell.haupt.map((p) => klasseVon(p.methodId)));
  const markeVon = (m: string) => {
    const k = klasseVon(m);
    return k && klassen.haeufigste && k !== klassen.haeufigste ? <KlassenMarke klasse={k} label={klassenLabel(k)} /> : null;
  };
  const rueckfrage =
    step === 2
      ? eineRueckfrage({
          suchkern: Boolean(f3.suchkern),
          handlung: suchkernWerte.handlung,
          handlungsFrage: f3.suchkern?.uiTexte.rueckfragen.actions ?? '',
          suche: suchkernSuche as SucheKurz,
          fehlt: verstanden?.fehlt ?? []
        })
      : null;
  const suchkernAktionsliste = f3.suchkern?.vokabulare.find((v) => v.id === 'actions')?.terms ?? [];
  const planTitel = thema ? `${fach ? `${fach}: ` : ''}${thema}` : arrangement.name;
  const materialZahl = (k: string) => (oerByStep[k]?.length || 0) + generatedMaterials.filter((m) => m.stepKey === k).length;
  // Was die Lehrkraft sofort angehen sollte: Fehler im Ablauf und offene Schritte (Hinweiszeile).
  const offenePunkte = nErr + offeneSchritte.length;
  const zeigeAngaben = () => {
    const d = document.getElementById('bk-angaben') as HTMLDetailsElement | null;
    if (!d) return;
    d.open = true;
    d.scrollIntoView?.({ block: 'start' });
    d.querySelector<HTMLElement>('summary')?.focus();
  };
  /** Nach Tausch oder Übernahme bleibt der Fokus in der Zeitleiste: auf der gewählten Phase, sonst auf der ersten. */
  const fokusAufPhase = () => {
    requestAnimationFrame(() => {
      (document.querySelector<HTMLElement>('.bk-strecke .bk-block[aria-pressed="true"]') ?? document.querySelector<HTMLElement>('.bk-strecke .bk-block'))?.focus();
    });
  };
  /** Auswahl bewegen (Pfeiltasten, Pos1, Ende): öffnet in der schmalen Ansicht kein Blatt. */
  const bewegePhase = (key: string) => {
    setFocusedStepKey(key);
    if (tauschFuer && tauschFuer !== key) setTauschFuer(null);
  };
  /** Phase wählen (Klick, Enter, Leertaste): in der schmalen Ansicht öffnet sich das Blatt. */
  const waehlePhase = (key: string) => {
    bewegePhase(key);
    if (schmal) setDetailBlatt(true);
  };

  /** Eingeschaltete Spuren nach einer Änderung des Ablaufs gleich neu prüfen (nach dem Rendern, wie beim Einschalten). */
  const spurenNeuPruefen = () => {
    if (subgroups.length) setAutoPruefen((n) => n + 1);
  };

  /** „Methode tauschen“: Ersatzkandidaten des Kerns, nur die, die in den Rahmen dieser Phase gehen. */
  const tauschPfad = (row: typeof ausgewaehlteRow) => {
    const m = row ? /^step-(\d+)$/.exec(row.key) : null;
    return m ? `${getMainSequence(arrangement).prefix}/teile/${m[1]}` : null;
  };
  const tauschZustand: TauschZustand = (() => {
    if (!ausgewaehlteRow) return { offen: false, kandidaten: null };
    if (!tauschPfad(ausgewaehlteRow))
      return {
        offen: false,
        kandidaten: null,
        nichtHier: 'Diese Methode ist eingebettet, ein Zweig oder läuft neben dem Hauptablauf. Tauschen kannst du sie unter „Ablauf als Tabelle und Methoden umstellen“.'
      };
    if (tauschFuer !== ausgewaehlteRow.key) return { offen: false, kandidaten: null };
    let roh: ReturnType<typeof search.ersatz> = [];
    try {
      roh = search.ersatz(arrangement, tauschPfad(ausgewaehlteRow)!, exampleRegistry, situationsAnfrage(kandidatenRahmen.constraints));
    } catch {
      roh = [];
    }
    return {
      offen: true,
      kandidaten: ausgewaehlterBlock
        ? tauschKandidaten(roh, {
          aktuell: ausgewaehlterBlock,
          blocksById,
          dauerMin: ausgewaehlteRow.durationMin,
          klassengroesse: classSize,
          klasseVon,
          rangfolge: rangfolgeFuer(
            matchResult,
            Number(/^step-(\d+)$/.exec(ausgewaehlteRow.key)![1]),
            getMainSequence(arrangement).seq.teile.length
          )
        })
        : []
    };
  })();
  const tausche = (k: TauschKandidat) => {
    const pfad = tauschPfad(ausgewaehlteRow);
    if (!pfad || !ausgewaehlteRow) return;
    const nachher = replaceNodeAtPath(arrangement, pfad, k.baustein, k.dauerMin);
    setArrangement(nachher);
    setLetzterTausch({ vorher: arrangement, nachher, text: `${ausgewaehlteRow.methodName} wieder in Phase ${ausgewaehlteRow.orderLabel}` });
    setTauschFuer(null);
    setMatchNotice(`${k.name} statt ${ausgewaehlteRow.methodName} in Phase ${ausgewaehlteRow.orderLabel} eingesetzt, ${k.dauerMin} Minuten.`);
    spurenNeuPruefen();
    fokusAufPhase();
  };

  /** Sozialform der gewählten Phase: der Kern plant mit ihr, nur diese Phase bekommt seine Methode. */
  const sozialformFuer = (row: typeof ausgewaehlteRow) => {
    const m = row ? /^step-(\d+)$/.exec(row.key) : null;
    if (!m || !tauschPfad(row)) return null;
    const id = schrittIdFuer(matchResult, Number(m[1]), getMainSequence(arrangement).seq.teile.length);
    return id ? { id, index: Number(m[1]) } : null;
  };
  const sozialformWaehlen = (wert: string) => {
    const ort = sozialformFuer(ausgewaehlteRow);
    const pfad = tauschPfad(ausgewaehlteRow);
    if (!ort || !pfad || !ausgewaehlteRow || !matcher) return;
    const wahl = { ...sozialformJeSchritt };
    if (wert) wahl[ort.id] = wert;
    else delete wahl[ort.id];
    setSozialformJeSchritt(wahl);
    if (!wert) {
      setMatchNotice(`Sozialform in Phase ${ausgewaehlteRow.orderLabel} wieder frei; die Methode bleibt.`);
      return;
    }
    const label = SOZIALFORM_LABEL[wert] ?? wert;
    const b = methodeFuerSozialform(matcher, { ...buildStructuredMatchRequest(), sozialformSchritt: wahl }, wahl, ort.id, blocksById);
    if (!b) {
      setMatchNotice(`Für Phase ${ausgewaehlteRow.orderLabel} passt keine Methode in ${label}; die Methode bleibt.`);
      return;
    }
    if (b.kennung === ausgewaehlteRow.methodId) {
      setMatchNotice(`${ausgewaehlteRow.methodName} läuft schon in ${label}.`);
      return;
    }
    const dauer = Math.max(b.dauerMin, Math.min(b.dauerMax, ausgewaehlteRow.durationMin));
    const nachher = replaceNodeAtPath(arrangement, pfad, b.kennung, dauer);
    setArrangement(nachher);
    setLetzterTausch({ vorher: arrangement, nachher, text: `${ausgewaehlteRow.methodName} wieder in Phase ${ausgewaehlteRow.orderLabel}` });
    setMatchNotice(`${b.name} statt ${ausgewaehlteRow.methodName} in Phase ${ausgewaehlteRow.orderLabel}, weil du ${label} gewählt hast, ${dauer} Minuten.`);
    spurenNeuPruefen();
    fokusAufPhase();
  };
  const sozialformOrt = sozialformFuer(ausgewaehlteRow);

  /** Rückweg für den letzten Tausch, bis zur nächsten Änderung des Ablaufs (dann ist der Ablauf ein anderer). */
  const tauschRueckweg = letzterTausch && letzterTausch.nachher === arrangement ? letzterTausch : null;
  const tauschZuruecknehmen = () => {
    if (!tauschRueckweg) return;
    setArrangement(tauschRueckweg.vorher);
    setLetzterTausch(null);
    setMatchNotice(`Tausch zurückgenommen: ${tauschRueckweg.text}.`);
    spurenNeuPruefen();
    fokusAufPhase();
  };

  /**
   * Anderer Vorschlag: der Plan, an dem eine angenommene, in der Anfrage offene Angabe am meisten ändert. Ohne einen solchen
   * bis zu drei gleichwertige Abläufe des Kerns.
   */
  const zeigeAlternativen = async () => {
    if (alternativen) return schliesseAlternativen();
    const nr = ++alternativenLauf.current;
    const request = buildStructuredMatchRequest();
    setAlternativen('sucht');
    const zweiter = matchResult ? await inSchritten(sucheZweitenPlan(matcher, bundle, request, matchResult), () => nr !== alternativenLauf.current) : null;
    if (nr !== alternativenLauf.current) return;
    const liste = alsZusammenstellung(zweiter, arrangement);
    setAlternativen(liste.length ? liste : alternativeZusammenstellungen((v) => planeAblauf(matcher, { ...request, variante: v }).ergebnis, arrangement));
  };
  const uebernimmZusammenstellung = (z: Zusammenstellung) => {
    setMatchResult(z.result);
    setLeseStand(leseStandJetzt());
    setArrangement(z.arrangement);
    resetFlowDerived();
    setFocusedStepKey(null);
    setMatchNotice(
      z.annahme ? `Anderer Vorschlag übernommen. Angenommen: ${z.annahme.merkmal} „${z.annahme.wert}“.` : `Anderer Vorschlag übernommen (Variante ${z.variante + 1}) für dieselben Angaben.`
    );
    spurenNeuPruefen();
    fokusAufPhase();
  };

  /** Entscheidungen zu einer Abweichung in der Seitenleiste. */
  const abweichungUebernehmen = (z: SpurZelle, g: LearnerGroup) => {
    setAbgelehnt((prev) => {
      const n = new Set(prev);
      n.delete(ablehnSchluessel(z.stepKey, g.id));
      return n;
    });
    if (z.art === 'hilfe' && z.antwort) takeOverSupport(z.antwort, phaseLabelIn(scenarioRows)(z.stepKey));
    if (z.art === 'tausch' && z.vorschlag) takeOverAdjustment(z.vorschlag);
  };
  const abweichungAblehnen = (z: SpurZelle, g: LearnerGroup) => setAbgelehnt((prev) => new Set(prev).add(ablehnSchluessel(z.stepKey, g.id)));
  const abweichungZuruecknehmen = (z: SpurZelle, g: LearnerGroup) => {
    if (z.status === 'abgelehnt') {
      setAbgelehnt((prev) => {
        const n = new Set(prev);
        n.delete(ablehnSchluessel(z.stepKey, g.id));
        return n;
      });
      return;
    }
    // Auch ohne aktuelle Prüfung (Hilfe nur aus dem übernommenen Material bekannt) lässt sich die Hilfe zurücknehmen.
    if (z.art === 'hilfe') undoSupport({ stepKey: z.stepKey, groupId: g.id });
    if (z.art === 'tausch' && z.vorschlag) undoAdjustments([z.vorschlag]);
    if (z.art === 'eigen') handleSubgroupMethodChange(z.stepKey, g.id, null);
  };


  const offeneGruppenVorschlaege = spuren.reduce((n, s) => n + (s.spur?.offen ?? 0), 0);
  /** „Alle offenen Vorschläge übernehmen“: jede offene Hilfe und jeden offenen Tausch der aktuellen Prüfung. */
  const alleVorschlaegeUebernehmen = () => {
    for (const s of spuren) {
      if (!s.spur?.geprueft) continue;
      for (const z of s.spur.alle) if (z.status === 'offen' && (z.art === 'hilfe' || z.art === 'tausch')) abweichungUebernehmen(z, s.gruppe);
    }
  };
  // Vorschau und Druck: nur, was für eine Teilgruppe entschieden ist (übernommen oder von Hand eingetragen); offene
  // Vorschläge bleiben auf der Arbeitsfläche, bis die Lehrkraft entscheidet. Übernommene Hilfen stehen auch ohne
  // aktuelle Prüfung darin (die Spur liest sie dann aus dem übernommenen Material).
  const gruppenZeilen = (stepKey: string) =>
    spuren
      .filter((s) => s.spur)
      .flatMap((s) =>
        zellenAn(s.spur!, stepKey)
          .filter((z) => z.art !== 'gleich' && z.status === 'uebernommen')
          .map((z) => ({ gruppe: s.gruppe.label, text: z.ort ? `${z.ort}: ${z.text}` : z.text }))
      );
  // Der fertige Plan „Wer macht was in welcher Phase“ (Schritt Szenario, volle Druckfassung) samt Anlagen.
  const plan = planModell({
    haupt: zeitModell.haupt,
    neben: zeitModell.neben,
    rows: scenarioRows,
    bahnen: spuren,
    subgroupMethods,
    blocksById,
    oerByStep,
    generatedMaterials,
    begriffe,
    ...(texteZumThema
      ? { themaTexte: new Map(texteZumThema.map((t) => [t.key, { ablauf: t.methodProcedure, lehrkraft: t.teacherAction, lernende: t.learnerAction }])) }
      : {})
  });
  /** Erster Knopf im letzten Schritt: die Texte zum Thema vom kleinen Modell, ohne KI. */
  const schreibeTexteOhneKi = () => {
    setNurMethodisch(false);
    void phasentextLauf.starte(
      baueAusarbeitungsPayload({
        arrangement,
        thema,
        fach,
        didaktischerAnsatz: didaktischerAnsatzLabel,
        lernziele,
        problemstellung,
        hinweise,
        groups,
        scenarioRows,
        generatedMaterials,
        lehrendeZeile,
        exportProfil,
        maxTechnik: maxTechnik || undefined,
        ohneInternet,
        ohneKI,
        entwurfMeta
      }),
      phasentextModell.schaetzungMs(scenarioRows.length)
    );
  };
  const planSpalten = { lehrende: begriffe.lehrende, lernende: `${begriffe.lernende === 'Lernende' ? 'Lerngruppe' : begriffe.lernende} (alle)` };
  rollenFuerDruck.current = () => ({
    ...(() => {
      const h = planModellHtml(plan, planSpalten);
      return { planHtml: h.plan, anlagenHtml: h.anlagen };
    })(),
    rollenAblauf: zeitModell.haupt.map((p) => {
      const b = blocksById.get(p.methodId);
      return {
        titel: `${p.nr} · ${p.phaseLabel}: ${p.name} (${p.minuten} min)`,
        zeilen: rollenZeilen(
          ablaufNachRollen(
            b?.durchfuehrung,
            gruppenZeilen(p.key).map((g) => ({ gruppe: g.gruppe, art: 'eigen' as const, text: g.text, uebernommen: true }))
          ),
          begriffe
        )
      };
    }),
    teilgruppenAnpassungen: [
      ...zeitModell.haupt.flatMap((p) => gruppenZeilen(p.key).map((g) => `Phase ${p.nr} · ${p.name}: ${g.gruppe}: ${g.text}`)),
      ...zeitModell.neben.flatMap((n) =>
        gruppenZeilen(n.key).map((g) => `${n.art === 'wiederkehr' ? 'Wiederkehr' : 'Begleitstrang'} · ${n.name}: ${g.gruppe}: ${g.text}`)
      )
    ]
  });

  /** Eine Änderung aus Schritt 1 löst die Verbindung zur geladenen Vorlage (wie bisher an jedem Feld). */
  const mitVorlage =
    <T,>(setze: (v: T) => void) =>
    (v: T) => {
      setPresetContextSource(null);
      setze(v);
    };
  /** „Funktionskette / Zieltyp“ in „Mehr Angaben“: unverändert aus der früheren Auswahl übernommen. */
  const waehleKette = (v: string) => {
    if (v === FREIER_ABLAUF) {
      // Only takes the chain off the current flow; no method is chosen or changed.
      setMehrFeld('zieltyp', undefined);
      setArrangement({ ...arrangement, zieltyp: undefined, name: 'Freier Ablauf' });
      return;
    }
    // The chain goes into the request; the core proposes again with everything else of step 1.
    setMehrFeld('zieltyp', v || undefined);
    const label = bundle.ketten.find((k) => k.id === v)?.label || 'aus der Zielart';
    // Same rule as "Anderer Vorschlag": a new proposal must not discard own work (hand edits,
    // subgroup methods, OER, materials, elaboration). Then the wish waits for the next proposal.
    if (hasFlow && !otherProposalSafe) {
      setMatchNotice(
        v
          ? `Die Kette „${label}“ gilt beim nächsten Vorschlag („Ablauf vorschlagen“). Dein Ablauf mit deinen Änderungen bleibt bis dahin, wie er ist.`
          : 'Die Kette aus der Zielart gilt beim nächsten Vorschlag („Ablauf vorschlagen“). Dein Ablauf mit deinen Änderungen bleibt bis dahin, wie er ist.'
      );
      return;
    }
    if (v || canPropose || matchResult) setMatchAuftrag({ nr: Date.now(), art: 'kette', label });
  };

  // Schritt Material: je Phase des Hauptablaufs (mit eingebetteten Methoden und Zweigen) und außerhalb davon eine Zeile.
  const materialPhasen: MaterialPhase[] = plan.zeilen.map((z) => {
    const p = zeitModell.haupt.find((x) => x.key === z.key);
    return {
      key: z.key,
      nr: z.nr,
      phaseLabel: z.phaseLabel,
      methode: z.methode,
      minuten: z.minuten,
      unter: p ? [...p.eingebettet, ...p.zweige] : [],
      ...(z.neben ? { neben: true } : {}),
      gruppen: plan.gruppen.flatMap((g) =>
        (z.gruppen[g.id] || []).filter((e) => e.art === 'methode' && !e.offen).map((e) => `${g.label}: ${e.ort ? `${e.ort}: ` : ''}${e.titel}`)
      )
    };
  });
  const materialAktiv =
    materialPhasen.find((p) => focusedStepKey && (p.key === focusedStepKey || p.unter.includes(focusedStepKey)))?.key ?? materialPhasen[0]?.key ?? null;
  const materialZiel = focusedStepKey && scenarioRows.some((r) => r.key === focusedStepKey) ? focusedStepKey : materialAktiv;
  const gesperrt = hasFlow ? {} : { gesperrt: 'Erst im Schritt Vorhaben einen Ablauf vorschlagen lassen' };
  const materialGesamt = totalAttachedOer + generatedMaterials.length;
  const stationen: Station[] = [
    { id: 1, label: 'Vorhaben', sub: SCHRITT_ZIEL[1] },
    {
      id: 2,
      label: 'Methoden',
      sub: hasFlow ? `${zeitModell.haupt.length} ${zeitModell.haupt.length === 1 ? 'Phase' : 'Phasen'} für die ganze Klasse` : SCHRITT_ZIEL[2]
    },
    {
      id: 3,
      label: 'Teilgruppen',
      sub: subgroups.length
        ? `${subgroups.length} ${subgroups.length === 1 ? 'Teilgruppe' : 'Teilgruppen'}${
            adjustmentsNow.length ? ` · ${adjustmentsNow.length} ${adjustmentsNow.length === 1 ? 'Methode' : 'Methoden'} angepasst` : ''
          }${offeneGruppenVorschlaege ? ` · ${offeneGruppenVorschlaege} offen` : ''}`
        : 'Freiwillig',
      ...gesperrt
    },
    { id: 4, label: 'Material', sub: materialGesamt ? `${materialGesamt} zugeordnet` : SCHRITT_ZIEL[4], ...gesperrt },
    { id: 5, label: 'Szenario', sub: SCHRITT_ZIEL[5], ...gesperrt }
  ];
  const zuStation = (id: StationId) => {
    setDetailBlatt(false);
    // Wer den Schritt Material betritt, beginnt bei der ersten Phase (Jan, 31.12.2026); ein Sprung zu einer bestimmten Phase geht über jumpToResources.
    if (id === 4 && step !== 4) setFocusedStepKey(null);
    setStep(id);
    setFokusAuf(id);
    // Ein neuer Schritt beginnt oben (nicht in jsdom, das scrollTo nicht kennt).
    if (typeof window !== 'undefined' && !/jsdom/.test(navigator.userAgent)) window.scrollTo({ top: 0 });
  };
  /** Offene Punkte je Schritt: Fehler und offene Schritte im Ablauf, offene Vorschläge für Teilgruppen. */
  const offenIn = (id: StationId) => (id === 2 ? offenePunkte : id === 3 ? offeneGruppenVorschlaege : 0);
  const zuOffenemPunkt = () => {
    if (step === 2 && nErr > 0) {
      setShowValidationDetails(true);
      setOffenerSprung('fehler');
    } else if (step === 2 && offeneSchritte.length > 0) zeigeAngaben();
    else if (step === 3 && offeneGruppenVorschlaege > 0) setOffenerSprung('vorschlag');
  };
  const standStationen: BaukastenStand['stationen'] = stationen.map((s) => {
    const offen = offenIn(s.id);
    const zustand = s.gesperrt
      ? 'gesperrt'
      : (s.id === 1 && hasFlow) || (s.id !== step && besucht.has(s.id) && offen === 0)
        ? 'erledigt'
        : s.id === step
          ? 'aktuell'
          : 'offen';
    return { id: s.id, label: s.label, sub: s.sub, zustand, offen, ...(s.gesperrt ? { grund: s.gesperrt } : {}) };
  });
  /** „Du bist hier“ über dem Schritttitel: Nummer, Name und Ziel des Schritts. */
  const duBistHier = (id: StationId) => (
    <p className="bk-hier">
      Schritt {id} von {stationen.length} · {stationen[id - 1].label}: {SCHRITT_ZIEL[id]}
    </p>
  );
  const naechsteStation = hasFlow ? stationen.find((s) => s.id === step + 1 && !s.gesperrt) : undefined;
  /** Fuß jedes Schritts: rechts genau ein Hauptknopf zum nächsten Schritt, davor ein ruhiges „Zurück“, dazwischen die offenen Punkte. */
  const schrittFuss = (opts: { zurueck?: StationId; weiter?: { zu: StationId; text: string; gesperrt?: boolean }; neben?: ReactNode }) => (
    <WeiterLeiste {...opts} offen={offenIn(step)} onOffen={zuOffenemPunkt} onWahl={zuStation} />
  );
  const blattOffen = detailBlatt;

  /** Gemeinsame Angaben für die Studio-Teile (Teilgruppen, Material, Entwurf). */
  const studioProps = {
    onResourceTabChange: setResourceTab,
    focusedStepKey: focusedStepKey || scenarioRows[0]?.key || null,
    arrangement,
    allBlocks: stufenKatalog!.bausteine,
    blocksById,
    usedBlocks,
    validation,
    scenarioRows,
    labelOf,
    fach,
    fachbereich: planFachbereich,
    thema,
    didaktischerAnsatz: didaktischerAnsatzLabel,
    lehrkraefteInfo,
    lernziele,
    problemstellung,
    hinweise,
    onFachChange: setFachVonHand,
    onThemaChange: setThema,
    onHinweiseChange: setHinweise,
    groups,
    onGroupsChange: setGroups,
    aiDiffByStep,
    onAiDiffChange: setAiDiffByStep,
    onEditDiffMeasure: handleEditDiffMeasure,
    subgroupMethods,
    onSubgroupMethodChange: handleSubgroupMethodChange,
    oerByStep,
    onOerByStepChange: setOerByStep,
    generatedMaterials,
    onGeneratedMaterialsChange: setGeneratedMaterials,
    thematicRows,
    onThematicRowsChange: setThematicRows,
    elaboration,
    onElaborationChange: setElaboration,
    onPrintPdf: handlePrintPdf,
    onPrintOnePage: handlePrintOnePage,
    onSaveBrowser: () => handleSaveBrowser(false),
    onDownloadProject: handleDownloadProjectFile,
    getTimelineSvg: resolveTimelineSvgString,
    byok,
    byokHeaders,
    llmAvailable,
    maxTechnik: maxTechnik || undefined,
    ohneInternet,
    ohneKI,
    entwurfMeta
  };

  const seitenleiste = (
    <Seitenleiste
      row={ausgewaehlteRow}
      block={ausgewaehlterBlock}
      begriffe={begriffe}
      blocksById={blocksById}
      pruefung3={
        ausgewaehlteRow ? (
          <MethodenPruefung3
            zustand={suchkernSuche}
            kennung={ausgewaehlteRow.methodId}
            abbildung={suchkernAbbildung}
            onSprung={springeZuFeld}
            lernhandlungWahl={
              <label className="bk-antwort">
                <span className="bk-lbl" style={{ margin: 0 }}>
                  Lernhandlung des Vorhabens
                </span>
                <select className="bk-feld" style={{ width: 'auto' }} value="" onChange={(e) => setSuchkernWerte({ ...suchkernWerte, handlung: e.target.value })}>
                  <option value="">bitte wählen</option>
                  {suchkernAktionsliste.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.pref_label_de}
                    </option>
                  ))}
                </select>
              </label>
            }
          />
        ) : null
      }
      gruppen={[]}
      nurKlasse
      materialZahl={ausgewaehlteRow ? materialZahl(ausgewaehlteRow.key) : 0}
      tausch={tauschZustand}
      onTauschOeffnen={() => setTauschFuer((t) => (t === ausgewaehlteRow?.key ? null : (ausgewaehlteRow?.key ?? null)))}
      onTauschen={tausche}
      sozialform={
        sozialformOrt
          ? {
              wert: sozialformJeSchritt[sozialformOrt.id] ?? '',
              onWahl: sozialformWaehlen,
              // Hinweis nur zu selbst eingegebener Anzahl oder selbst gewähltem Raum, nie zu aus dem Text gelesenen.
              moeglich: sozialformenFuer(matchResult, sozialformOrt.index, getMainSequence(arrangement).seq.teile.length, {
                eingegeben: Boolean(Number(gruppeSize) || raum)
              }),
              rahmen: [Number(gruppeSize) ? `${Number(gruppeSize)} Lernende` : '', raum ? labelOf('raumtyp', raum) : ''].filter(Boolean).join(', ') || undefined
            }
          : undefined
      }
      onUebernehmen={abweichungUebernehmen}
      onNichtUebernehmen={abweichungAblehnen}
      onZuruecknehmen={abweichungZuruecknehmen}
      onMaterial={() => ausgewaehlteRow && jumpToResources('oer', ausgewaehlteRow.key)}
      onTeilgruppen={() => zuStation(3)}
      klassenLabel={klassenLabel}
    />
  );

  return (
    <div className="page-section bk">
      <div aria-hidden={blattOffen || undefined} inert={blattOffen || undefined}>
        <div className="bk-kopfzeile">
          <div>
            <h1 style={{ margin: 0 }}>{APP_NAME}</h1>
            {step === 1 && <p className="bk-unterzeile">{APP_UNTERZEILE}</p>}
          </div>
          <div className="bk-werkzeuge no-print">
            <button type="button" className="bk-btn bk-btn--klein" disabled={!hasFlow} onClick={() => handleSaveBrowser(false)}>
              Speichern
            </button>
            <button type="button" className="bk-btn bk-btn--klein" aria-expanded={showSavedDrawer} onClick={() => setShowSavedDrawer((s) => !s)}>
              Gespeichert ({savedScenarios.length})
            </button>
            <details className="bk-mehr">
              <summary className="bk-btn bk-btn--klein">Mehr</summary>
              <div className="bk-mehr-menue">
                <button type="button" className="bk-btn bk-btn--klein" disabled={!hasFlow} onClick={handlePrintPdf}>
                  Als PDF drucken (vollständig)
                </button>
                <button
                  type="button"
                  className="bk-btn bk-btn--klein"
                  disabled={!hasFlow}
                  onClick={handlePrintOnePage}
                  title="Kompakte Pultvorlage auf höchstens einer A4-Seite (Querformat)"
                >
                  Kurzablauf auf einer Seite
                </button>
                <button
                  type="button"
                  className="bk-btn bk-btn--klein"
                  disabled={!hasFlow}
                  onClick={handleDownloadProjectFile}
                  title="Vollständiges Szenario als Datei sichern (.fmt.json, wieder importierbar)"
                >
                  Als Datei sichern
                </button>
                <button
                  type="button"
                  className="bk-btn bk-btn--klein"
                  onClick={() => fileInputRef.current?.click()}
                  title="Gesicherte .fmt.json, API/MCP-Plan-JSON, JSON-LD oder HTML-Handout laden"
                >
                  Datei laden
                </button>
                <button
                  type="button"
                  className="bk-btn bk-btn--klein"
                  onClick={() => setShowJsonImport((v) => !v)}
                  title="Maschinenlesbares Szenario-JSON (z. B. aus MCP, API oder .fmt.json) direkt einfügen"
                >
                  JSON einfügen
                </button>
                <button type="button" className="bk-btn bk-btn--klein" onClick={() => setLlmSettingsOpen(true)}>
                  {userLlmActive ? `KI (${byok.model || byok.provider})` : 'KI verbinden'}
                </button>
                {neuFrage ? (
                  <div className="bk-mehr-frage" role="group" aria-label="Neu beginnen bestätigen">
                    <p>Wirklich neu beginnen? Text, Ablauf und Teilgruppen werden geleert. Gespeicherte Szenarien bleiben.</p>
                    <button type="button" className="bk-btn bk-btn--klein" onClick={onNeuBeginnen}>
                      Ja, alles leeren
                    </button>
                    <button type="button" className="bk-btn bk-btn--klein" autoFocus onClick={() => setNeuFrage(false)}>
                      Abbrechen
                    </button>
                  </div>
                ) : (
                  <button type="button" className="bk-btn bk-btn--klein" onClick={() => setNeuFrage(true)}>
                    Neu beginnen
                  </button>
                )}
              </div>
            </details>
            <input
              ref={fileInputRef}
              type="file"
              accept=".json,.jsonld,.html,.htm"
              style={{ display: 'none' }}
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) handleUploadProjectFile(f);
                e.target.value = '';
              }}
            />
          </div>
        </div>

        {saveNotice && (
          <p className="bk-meldung no-print" role="status">
            ✓ {saveNotice}
          </p>
        )}

        {showJsonImport && (
          <section className="card no-print" style={{ padding: 'var(--s4)', marginTop: 'var(--s3)' }} aria-label="JSON einfügen">
            <div className="bk-kopfzeile">
              <strong>Maschinenlesbares Szenario einfügen (.fmt.json, API-/MCP-Antwort, JSON-LD oder HTML-Handout)</strong>
              <button type="button" className="bk-btn bk-btn--klein" onClick={() => setShowJsonImport(false)}>
                Schließen
              </button>
            </div>
            <textarea
              rows={5}
              className="bk-feld"
              style={{ fontFamily: 'var(--mono)', fontSize: 14, marginTop: 'var(--s2)' }}
              aria-label="Szenario-JSON"
              value={jsonImportDraft}
              onChange={(e) => setJsonImportDraft(e.target.value)}
              placeholder='{"@type":"FmtScenarioProject", ...} oder Ausgabe aus POST /api/plan bzw. MCP plan_scenario hier einfügen…'
            />
            <div className="bk-aktionen">
              <button
                type="button"
                className="bk-btn bk-btn--klein"
                disabled={!jsonImportDraft.trim()}
                onClick={() => handleImportRawProject(jsonImportDraft, 'Eingefügtes JSON')}
              >
                Szenario laden und anzeigen
              </button>
              <button type="button" className="bk-btn bk-btn--klein" onClick={() => fileInputRef.current?.click()}>
                Stattdessen Datei wählen (.fmt.json / .html)
              </button>
            </div>
          </section>
        )}

        {showSavedDrawer && (
          <section className="card no-print" style={{ padding: 'var(--s4)', marginTop: 'var(--s3)' }} aria-label="Gespeicherte Szenarien">
            <div className="bk-kopfzeile">
              <strong>Meine gespeicherten Szenarien ({savedScenarios.length})</strong>
              <div className="bk-werkzeuge">
                <button type="button" className="bk-btn bk-btn--klein" onClick={() => handleSaveBrowser(true)}>
                  Als Kopie speichern
                </button>
                <button type="button" className="bk-btn bk-btn--klein" onClick={() => setShowSavedDrawer(false)}>
                  Schließen
                </button>
              </div>
            </div>
            {savedScenarios.length === 0 ? (
              <p className="muted" style={{ marginTop: 'var(--s2)' }}>
                Noch keine Szenarien im Browser gespeichert. Klicke oben auf „Speichern“.
              </p>
            ) : (
              <ul className="bk-kandidaten">
                {savedScenarios.map((sc) => (
                  <li key={sc.id}>
                    <span>
                      <strong>{sc.title}</strong>
                      {activeSavedId === sc.id ? <span className="muted"> · geöffnet</span> : null}
                      <small>
                        {new Date(sc.savedAt).toLocaleString('de-DE')}
                        {sc.elaboration ? ' · mit KI-Entwurf' : ''}
                      </small>
                    </span>
                    <span className="bk-werkzeuge">
                      <button type="button" className="bk-btn bk-btn--klein" onClick={() => handleLoadSaved(sc)}>
                        Laden
                      </button>
                      <button
                        type="button"
                        className="bk-btn bk-btn--klein"
                        aria-label={`${sc.title} löschen`}
                        onClick={() => {
                          setSavedScenarios(deleteSavedScenario(sc.id));
                          if (activeSavedId === sc.id) setActiveSavedId(null);
                        }}
                      >
                        Löschen
                      </button>
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </section>
        )}

        <Schrittleiste
          stationen={stationen.map((s, i) => (standStationen[i].zustand === 'erledigt' ? { ...s, erledigt: true } : s))}
          aktuell={step}
          onWahl={zuStation}
        />
        <StandMelden
          stationen={standStationen}
          aktuell={step}
          naechster={naechsteStation ? { label: naechsteStation.label, sub: naechsteStation.sub } : undefined}
          zuStation={zuStation}
          zuOffenemPunkt={zuOffenemPunkt}
        />
        {kiNichtGespeichert && (
          <p className="bk-meldung no-print" role="status">
            Die Ergebnisse der KI (Ausgestaltung, Materialien, Vorschläge) waren zu groß zum Zwischenspeichern und müssen neu erzeugt werden.{' '}
            <button type="button" className="bk-btn bk-btn--klein" onClick={() => setKiNichtGespeichert(false)}>
              Ausblenden
            </button>
          </p>
        )}

        {hasFlow && (
          <div style={{ position: 'absolute', left: -9999, top: -9999, width: 1000, pointerEvents: 'none' }} aria-hidden="true">
            <TimelineBandSvg arrangement={arrangement} blocksById={blocksById} svgRef={svgRef} groups={groups} subgroupMethods={subgroupMethods} ketten={bundle.ketten} />
          </div>
        )}

        {/* ================================================================ 1 · VORHABEN (Einstieg) */}
        {step === 1 && (
          <section className="bk-einstieg" aria-labelledby="bk-einstieg-titel">
            <div className="bk-einstieg-raster">
            <div className="bk-einstieg-haupt">
            {duBistHier(1)}
            <h2 id="bk-einstieg-titel" tabIndex={-1}>Was möchtest du unterrichten?</h2>
            <p className="muted bk-measure" style={{ margin: 'var(--s2) 0 var(--s4)' }}>
              Ein bis zwei Sätze mit Fach, Thema, Klasse und Zeit reichen. Daraus schlägt dir der Baukasten einen Ablauf mit Methoden vor.
            </p>
            <textarea
              id={FELD.text}
              className="bk-feld"
              aria-label="Unterrichtsvorhaben beschreiben"
              rows={3}
              value={scenarioText}
              onChange={(e) => handleScenarioTextChange(e.target.value)}
              placeholder="z. B. Mathematik Klasse 6, Brüche addieren, Doppelstunde mit 90 Minuten, 26 Lernende"
            />
            <SuchkernDatenschutz />

            <fieldset className="bk-ansatz">
              <legend>
                Didaktischer Ansatz <span className="muted">(freiwillig{ansatzCodes.length ? `, ${ansatzCodes.length} gewählt` : ''})</span>
              </legend>
              <p className="muted bk-klein">
                {ansatzCodes.length === 0 && !customAnsatzText.trim()
                  ? 'Nichts ausgewählt: Die Methoden folgen allein deiner Beschreibung.'
                  : 'Deine Auswahl lenkt die Methodenwahl in diese Richtung. Ein weiterer Klick nimmt sie heraus.'}
              </p>
              <div className="bk-marken">
                <div className="bk-marken-gruppe" role="group" aria-label="Didaktische Ansätze auswählen">
                {DIDACTIC_APPROACH_OPTIONS.filter((opt) => showAllApproaches || opt.featured || ansatzCodes.includes(opt.id)).map((opt) => {
                  const active = ansatzCodes.includes(opt.id);
                  return (
                    <button key={opt.id} type="button" aria-pressed={active} className="bk-marke" onClick={() => toggleAnsatzCode(opt.id)}>
                      <span aria-hidden="true">{active ? '✓' : '+'}</span>
                      {opt.label}
                    </button>
                  );
                })}
                </div>
                <button type="button" className="bk-link bk-klein bk-marken-mehr" aria-expanded={showAllApproaches} onClick={() => setShowAllApproaches((x) => !x)}>
                  {showAllApproaches ? 'Weniger Ansätze' : `${DIDACTIC_APPROACH_OPTIONS.filter((o) => !o.featured).length} weitere Ansätze`}
                </button>
              </div>
              {showAllApproaches && (
                <input
                  type="text"
                  className="bk-feld bk-ansatz-eigen"
                  aria-label="Optional eigener didaktischer Ansatz"
                  value={customAnsatzText}
                  onChange={(e) => {
                    setPresetContextSource(null);
                    setCustomAnsatzText(e.target.value);
                  }}
                  placeholder="Eigener Ansatz (z. B. Service Learning, Flipped Classroom, Montessori)"
                />
              )}
            </fieldset>

            <div className="bk-einstieg-aktionen">
              {/* Without KI is the main way; the KI is an extra button (Jan, 2026-12-28). */}
              <button
                type="button"
                className={hasFlow ? 'bk-btn' : 'bk-btn bk-btn--haupt'}
                disabled={liestText || busyAi || !canPropose}
                onClick={() => void vorschlagen()}
                title="Nutzt die Regeln des Methodenkatalogs und die lokalen Modelle, ohne KI"
              >
                {liestText ? 'Text wird gelesen…' : 'Ablauf vorschlagen'}
              </button>
              {llmAvailable && (
                <button type="button" className="bk-btn" disabled={busyAi || liestText || !canPropose} onClick={() => void runAiTranslate()}>
                  {busyAi ? 'KI erstellt den Vorschlag…' : 'Mit KI vorschlagen'}
                </button>
              )}
              <button type="button" className="bk-btn bk-btn--klein" aria-pressed={listening} onClick={toggleDictation}>
                {listening ? 'Aufnahme läuft …' : 'Diktieren'}
              </button>
              <button
                type="button"
                className="bk-link bk-klein"
                onClick={() => setLlmSettingsOpen(true)}
                title="KI-Einstellungen öffnen. Der Baukasten funktioniert auch ganz ohne KI."
              >
                {llmAvailable ? `KI aktiv (${userLlmActive ? byok.model || byok.provider : meta?.llmModel || 'Server'})` : 'Arbeitet ohne KI · KI verbinden'}
              </button>
            </div>
            {!canPropose && !hasFlow && (
              <p className="muted bk-klein" style={{ marginTop: 'var(--s2)' }}>
                Schreib zuerst kurz, was du vorhast, oder starte unten mit einem Beispiel.
              </p>
            )}
            {matchNotice && (
              <p className="bk-meldung" role="status">
                {matchNotice}
              </p>
            )}

            <div className="bk-einstieg-block">
            {verstanden && (
              <section aria-label="Verstanden und fehlt noch" className="planner-verstanden" style={{ marginTop: 8, fontSize: 14 }}>
                <p style={{ margin: 0 }}>
                  <strong>Verstanden:</strong> {verstanden.verstanden.length ? verstanden.verstanden.join(' · ') : 'noch nichts'}
                </p>
                {(verstanden.fehlt.length > 0 || verstanden.zielVermutet) && (
                  <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '6px 12px', marginTop: 4 }}>
                    {verstanden.fehlt.length > 0 && (
                      <span>
                        <strong>Fehlt noch:</strong> {verstanden.fehlt.map((f) => f.label).join(', ')}
                      </span>
                    )}
                    {/* A guessed goal can be corrected like a missing one; nothing is preselected (W13). */}
                    {verstanden.zielVermutet && !verstanden.fehlt.some((f) => f.feld === 'ziel') && (
                      <select aria-label="Ziel ergänzen" style={{ fontSize: 13, padding: '2px 6px' }} value={zielErg} onChange={(e) => setZielErg(e.target.value)}>
                        <option value="">Ziel …</option>
                        {valuesOf('zielart').map((w) => (
                          <option key={w.id} value={w.id}>
                            {w.label}
                          </option>
                        ))}
                      </select>
                    )}
                    {verstanden.fehlt.map((f) => {
                      const feldStil = { fontSize: 13, padding: '2px 6px' };
                      if (f.feld === 'ziel')
                        return (
                          <select key={f.feld} aria-label="Ziel ergänzen" style={feldStil} value={zielErg} onChange={(e) => setZielErg(e.target.value)}>
                            <option value="">Ziel …</option>
                            {valuesOf('zielart').map((w) => (
                              <option key={w.id} value={w.id}>
                                {w.label}
                              </option>
                            ))}
                          </select>
                        );
                      if (f.feld === 'fach-und-thema')
                        return (
                          <span key={f.feld} style={{ display: 'inline-flex', gap: 6 }}>
                            {f.teil !== 'thema' && (
                              <input
                                type="text"
                                aria-label="Fach ergänzen"
                                placeholder="Fach"
                                style={{ ...feldStil, width: 130 }}
                                value={fach}
                                onChange={(e) => {
                                  setPresetContextSource(null);
                                  setFachVonHand(e.target.value);
                                }}
                              />
                            )}
                            {f.teil !== 'fach' && (
                              <input
                                type="text"
                                aria-label="Thema ergänzen"
                                placeholder="Thema"
                                style={{ ...feldStil, width: 150 }}
                                value={themaErg}
                                onChange={(e) => {
                                  setThemaErg(e.target.value);
                                  setThema(e.target.value.trim());
                                }}
                              />
                            )}
                          </span>
                        );
                      if (f.feld === 'bildungsstufe')
                        return (
                          <select key={f.feld} aria-label="Bildungsstufe ergänzen" style={feldStil} value={stufeErg} onChange={(e) => setStufeErg(e.target.value)}>
                            <option value="">Bildungsstufe …</option>
                            {valuesOf('bildungsstufe').map((w) => (
                              <option key={w.id} value={w.id}>
                                {w.label}
                              </option>
                            ))}
                          </select>
                        );
                      if (f.feld === 'anzahl')
                        return (
                          <input
                            key={f.feld}
                            type="number"
                            min={1}
                            aria-label="Anzahl der Lernenden ergänzen"
                            placeholder="Lernende"
                            style={{ ...feldStil, width: 100 }}
                            value={gruppeSize}
                            onChange={(e) => setGruppeSize(e.target.value)}
                          />
                        );
                      if (f.feld === 'raum')
                        return (
                          <select
                            key={f.feld}
                            aria-label="Raum ergänzen"
                            style={feldStil}
                            value={raum}
                            onChange={(e) => {
                              setPresetContextSource(null);
                              setRaum(e.target.value);
                              setRaumBietet(null);
                            }}
                          >
                            <option value="">Raum …</option>
                            {valuesOf('raumtyp').map((w) => (
                              <option key={w.id} value={w.id}>
                                {w.label}
                              </option>
                            ))}
                          </select>
                        );
                      return (
                        <input
                          key={f.feld}
                          type="number"
                          min={1}
                          aria-label="Zeit in Minuten ergänzen"
                          placeholder="Minuten"
                          style={{ ...feldStil, width: 100 }}
                          value={zeitErg}
                          onChange={(e) => setZeitErg(e.target.value)}
                        />
                      );
                    })}
                  </div>
                )}
                {verstanden.fehlt.length > 0 && (
                  <p className="muted bk-klein" style={{ margin: '4px 0 0' }}>
                    Der Ablauf entsteht auch mit Lücken. Was du ergänzt, gilt beim nächsten Vorschlag.
                  </p>
                )}
              </section>
            )}
            {matchResult?.modus === 'ablauf' && <AnsatzVorschlaege vorschlaege={matchResult.ansatzVorschlaege ?? []} />}
            {matchResult?.modus === 'ablauf' && <GrossformVorschlaege vorschlaege={matchResult.grossformen ?? []} />}
            {erkannt && <ErkannteMerkmale erkannt={erkannt} />}
            {matchResult && matchResult.modus === 'phase' && matchResult.vorschlaege.length > 0 && (
              <div style={{ marginTop: 14, paddingTop: 12, borderTop: '1px solid var(--grid)' }}>
                <div style={{ fontFamily: 'var(--display)', fontSize: 14, fontWeight: 600, marginBottom: 6 }}>
                  Methoden für diese Phase (Klick übernimmt sie in den Ablauf):
                </div>
                {annahmenListe.length > 0 && (
                  <p className="muted" style={{ fontSize: 13, margin: '0 0 6px' }}>
                    Angenommen: {annahmenListe.join(' ')}
                  </p>
                )}
                <ul className="chips">
                  {matchResult.vorschlaege.slice(0, 12).map((v) => (
                    <li key={v.baustein}>
                      <button
                        type="button"
                        className="btn btn-sm"
                        onClick={() => {
                          const b = blocksById.get(v.baustein);
                          if (b) {
                            setArrangement(appendBlockToArrangement(arrangement, b));
                            setStep(2);
                          }
                        }}
                      >
                        + {v.name} ({v.dauerMin}–{v.dauerMax} min
                        {v.evidenzgrad
                          ? `, Grad ${v.evidenzgrad}${evidenzBezugBeiGrad(blocksById.get(v.baustein), v.evidenzgrad).map((t) => `, ${t}`).join('')}`
                          : ''}
                        )
                      </button>
                    </li>
                  ))}
                </ul>
                {ausschlussBlock()}
              </div>
            )}
            </div>

            </div>
            <aside className="bk-einstieg-seite" aria-label="Lernhandlung und Raum">
            <SuchkernSchritt1 werte={suchkernWerte} onChange={setSuchkernWerte} abbildung={suchkernAbbildung} />
            {/* Room: a required detail, visible in step 1 (spec §8), with the properties it offers. */}
            <div className="planner-raum bk-einstieg-raum">
              <span className="bk-feldkopf">
                <label htmlFor={FELD.raum}>Raum</label>
                {!raum && (
                  <InfoKnopf thema="Raum" rechts>
                    Steht der Raum nicht im Text, nimmt der Baukasten einen Raum an (meist den Klassenraum, im Fach Sport die Sporthalle) und sagt es dir.
                  </InfoKnopf>
                )}
              </span>
                <select
                  id={FELD.raum}
                  className="bk-feld"
                  style={{ width: '100%' }}
                  value={raum}
                  onChange={(e) => {
                    setPresetContextSource(null);
                    setRaum(e.target.value);
                    setRaumBietet(null);
                  }}
                >
                  <option value="">nicht angegeben</option>
                  {valuesOf('raumtyp').map((w) => (
                    <option key={w.id} value={w.id}>
                      {w.label}
                    </option>
                  ))}
                </select>
              {raum ? (
                <fieldset style={{ border: 0, padding: 0, margin: '8px 0 0' }}>
                  <legend className="muted" style={{ fontSize: 13, padding: 0, marginBottom: 4 }}>
                    Was der Raum bietet (nimm weg, was fehlt):
                  </legend>
                  <div style={{ display: 'flex', gap: '6px 18px', flexWrap: 'wrap', fontSize: 14 }}>
                    {Object.keys(RAUM_EIGENSCHAFT_KLARTEXT).map((code) => {
                      const offered = valuesOf('raumtyp').find((w) => w.id === raum)?.bietet || [];
                      const checked = (raumBietet ?? offered).includes(code);
                      return (
                        <label key={code} style={{ display: 'inline-flex', alignItems: 'center', gap: 6, cursor: 'pointer' }}>
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={(e) => {
                              setPresetContextSource(null);
                              setRaumBietet(toggleRaumEigenschaft(raumBietet, offered, code, e.target.checked));
                            }}
                          />
                          {raumEigenschaftLabel(code, labelOf)}
                        </label>
                      );
                    })}
                  </div>
                </fieldset>
              ) : null}
            </div>
            </aside>
            </div>

            <div className="bk-einstieg-gruppen">
              <details className="bk-auf">
                <summary>Mit einem Beispiel starten</summary>
                <div className="bk-auf-inhalt">
              <p className="muted" style={{ fontSize: 13, margin: '0 0 8px' }}>
                Ein Beispiel füllt die Angaben oben aus. Den Ablauf schlägt der Baukasten dann so vor wie für deine eigene
                Beschreibung.
              </p>
              <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                {BEISPIEL_ANFRAGEN.map((ex) => (
                  <button key={ex.id} type="button" className="btn btn-sm" onClick={() => applyBeispiel(ex)}>
                    {ex.label}
                  </button>
                ))}
                {bundle.beispiele.map((ex) => {
                  const slug = ex['@id']?.split('/').pop() || ex.name;
                  return (
                    <button
                      key={slug}
                      type="button"
                      className="btn btn-sm btn-ghost"
                      onClick={() => {
                        setArrangement(JSON.parse(JSON.stringify(ex)) as Arrangement);
                        templateFlowRef.current = null;
                        setMatchResult(null);
                        clearErgaenzungen();
                        setMatchNotice(null);
                        resetFlowDerived();
                        setStep(2);
                      }}
                    >
                      Musterablauf: {ex.name}
                    </button>
                  );
                })}
              </div>
                </div>
              </details>
          {/* Optional Expandable Structured Inputs */}
          <details className="bk-auf">
            <summary>
              Mehr Angaben (freiwillig)
              <small>
                Fach, Stufe, Vorwissen, Sprachniveau, Komplexität, Funktionskette, Lernziele, Klassengröße, Lehrende, Fachausstattung, Technik,
                Lesen und Schreiben, Termine, Nachweis, Bewertung, Einheit, Planungsprofil, Begleitziel
              </small>
            </summary>

            <MehrAngabenFelder
              werte={{
                fach,
                thema,
                mehr,
                kette: mehr.zieltyp || (!arrangement.zieltyp && hasFlow ? FREIER_ABLAUF : ''),
                reichweite: arrangement.reichweite,
                lernziele,
                problemstellung,
                gruppeSize,
                lehrkraefteInfo,
                maxTechnik,
                termine,
                raumzeitFilter,
                ohneInternet,
                ohneKI,
                ohneSchrift,
                begleitziele
              }}
              aendern={{
                fach: mitVorlage(setFach),
                thema: mitVorlage(setThema),
                kontext: (feld, v) => {
                  setMehrFeld(feld, v);
                  setArrangement({ ...arrangement, kontext: mitKontext(arrangement.kontext, feld, v) });
                },
                zeit: (min) => {
                  setMehrFeld('zeitMin', min);
                  setArrangement({ ...arrangement, kontext: mitKontext(arrangement.kontext, 'zeitbudgetMin', min) });
                },
                kette: waehleKette,
                reichweite: (v) => {
                  setPresetContextSource(null);
                  setArrangement({ ...arrangement, reichweite: v });
                },
                lernziele: mitVorlage(setLernziele),
                problemstellung: mitVorlage(setProblemstellung),
                gruppeSize: (v) => {
                  setPresetContextSource(null);
                  setGruppeSize(v);
                  const num = Number(v);
                  if (groups.length === 1 && groups[0].id === 'regel') setGroups([{ ...groups[0], count: num > 0 ? num : undefined }]);
                },
                lehrkraefteInfo: setLehrkraefteInfo,
                mehr: setMehrFeld,
                maxTechnik: mitVorlage(setMaxTechnik),
                termine: mitVorlage(setTermine),
                raumzeit: mitVorlage(setRaumzeitFilter),
                ohneInternet: mitVorlage(setOhneInternet),
                ohneKI: mitVorlage(setOhneKI),
                ohneSchrift: (was, an) => {
                  setPresetContextSource(null);
                  setOhneSchrift((prev) => (an ? [...prev.filter((x) => x !== was), was] : prev.filter((x) => x !== was)));
                },
                begleitziel: (id, an) => {
                  setPresetContextSource(null);
                  setBegleitziele((prev) => (an ? [...prev.filter((x) => x !== id), id] : prev.filter((x) => x !== id)));
                }
              }}
              werteVon={werteVon}
              valuesOf={valuesOf}
              ketten={bundle.ketten}
              freierAblauf={FREIER_ABLAUF}
              felder={{ sprachniveau: FELD.sprachniveau, zeit: FELD.zeit, klassengroesse: FELD.klassengroesse, lehrende: FELD.lehrende, termine: FELD.termine, ki: FELD.ki }}
            />
          </details>
            </div>
            {hasFlow ? schrittFuss({ weiter: { zu: 2, text: 'Weiter zu Methoden' } }) : null}
          </section>
        )}

        {/* ================================================================ 2 · METHODEN (Ablauf für die ganze Klasse) */}
        {step === 2 && (
          <section aria-labelledby="bk-ablauf-titel">
            <div className="bk-arbeitskopf">
              <div className="bk-arbeitskopf-titel">
                {duBistHier(2)}
                <h2 id="bk-ablauf-titel" tabIndex={-1}>{hasFlow ? planTitel : 'Noch kein Ablauf'}</h2>
                <div className="bk-kernzeile">
                  {verstanden && (
                    <section aria-label="Verstanden">
                      <p>Verstanden: {verstanden.verstanden.length ? verstanden.verstanden.join(' · ') : 'noch nichts'}</p>
                    </section>
                  )}
                  {hasFlow && (
                    <span className="bk-num">
                      {summen.text}
                      {arrangement.kontext?.zeitbudgetMin ? ` (angegeben: ${arrangement.kontext.zeitbudgetMin} min)` : ''}
                    </span>
                  )}
                  {hasFlow && (
                    <span className="bk-stempel" title="Der Ablauf ist eine Vorlage; seine Methoden sind einzeln geprüft, der Ablauf als Ganzes nicht.">
                      {ABLAUF_TITEL}
                    </span>
                  )}
                </div>
              </div>
              <div className="bk-kopffelder no-print">
                <label>
                  <span className="bk-lbl">Lernende gesamt</span>
                  <input
                    className="bk-feld bk-feld--zahl bk-num"
                    type="number"
                    min={1}
                    inputMode="numeric"
                    placeholder={classSize ? String(classSize) : '–'}
                    title={!gruppeSize && classSize ? 'Aus deiner Beschreibung übernommen; hier überschreibst du die Zahl.' : undefined}
                    value={gruppeSize}
                    onChange={(e) => setGruppeSize(e.target.value)}
                  />
                </label>
                {f3.suchkern && suchkernWerte.handlung && (
                  <label>
                    <span className="bk-lbl">Lernhandlung</span>
                    <select
                      className="bk-feld"
                      value={suchkernWerte.handlung}
                      onChange={(e) => setSuchkernWerte({ ...suchkernWerte, handlung: e.target.value, handlung2: e.target.value === suchkernWerte.handlung2 ? '' : suchkernWerte.handlung2 })}
                    >
                      <option value="">nicht angegeben</option>
                      {suchkernAktionsliste.map((t) => (
                        <option key={t.id} value={t.id}>
                          {t.pref_label_de}
                        </option>
                      ))}
                    </select>
                  </label>
                )}
              </div>
            </div>

            {matchNotice && (
              <p className="bk-meldung" role="status">
                {matchNotice}
              </p>
            )}
            {tauschRueckweg && (
              <div className="bk-aktionen no-print">
                <button type="button" className="bk-btn bk-btn--klein" onClick={tauschZuruecknehmen}>
                  Tausch zurücknehmen
                </button>
              </div>
            )}

            {rueckfrage && (
              <section className="bk-zeile-rueckfrage" aria-label="Offene Rückfrage" data-suchkern-bereich="rueckfrage">
                {rueckfrage.art === 'pflicht' ? (
                  <p>
                    Fehlt noch: {verstanden?.fehlt.map((f) => f.label).join(', ')}.{' '}
                    <button type="button" className="bk-link" onClick={() => zuStation(1)}>
                      Im Schritt Vorhaben ergänzen
                    </button>
                  </p>
                ) : rueckfrage.art === 'handlung' ? (
                  <>
                    <p>
                      <strong>Rückfrage:</strong> {rueckfrage.frage}
                    </p>
                    <label className="bk-antwort">
                      <span className="bk-lbl" style={{ margin: 0 }}>
                        Lernhandlung
                      </span>
                      <select className="bk-feld" style={{ width: 'auto' }} value="" onChange={(e) => setSuchkernWerte({ ...suchkernWerte, handlung: e.target.value })}>
                        <option value="">bitte wählen</option>
                        {suchkernAktionsliste.map((t) => (
                          <option key={t.id} value={t.id}>
                            {t.pref_label_de}
                          </option>
                        ))}
                      </select>
                    </label>
                  </>
                ) : (
                  <>
                    <p>
                      <strong>Rückfrage:</strong> {rueckfrage.frage}
                    </p>
                    {/* Die Prüfung liest nichts aus dem Freitext; Zahlen aus dem Text gehen erst auf Klick in die Felder. Das Angebot
                        steht anstelle von „Jetzt angeben“ nur, wenn die Rückfrage Teilnehmerzahl oder Zeit betrifft. */}
                    {ausTextAngebot.length > 0 && (
                      <button
                        type="button"
                        className="bk-btn bk-btn--klein"
                        onClick={() => {
                          for (const a of ausTextAngebot) a.setzen();
                        }}
                      >
                        Aus deinem Text übernehmen: {ausTextAngebot.map((a) => a.label).join(' · ')}
                      </button>
                    )}
                    {ausTextAngebot.length > 0 && angebotStattSprung(rueckfrage.merkmal) ? null : SPRUNGZIEL[rueckfrage.merkmal] ? (
                      <button type="button" className="bk-btn bk-btn--klein" onClick={() => springeZuFeld(SPRUNGZIEL[rueckfrage.merkmal]!)}>
                        Jetzt angeben
                      </button>
                    ) : (
                      <span className="muted bk-klein">Für diese Rückfrage gibt es kein Feld; sie bleibt bei den betroffenen Methoden offen.</span>
                    )}
                  </>
                )}
              </section>
            )}

            {hasFlow && <AblaufPruefung befunde={ablaufBefunde} />}
            {hasFlow && (
              <div className="bk-hinweiszeile no-print">
                <div className="bk-hinweiszeile-kopf">
                  {explainedMessages.length > 0 ? (
                    // Echtes Auf- und Zuklappen: bei Fehlern zunächst offen, ein Klick klappt zu und wieder auf.
                    <button
                      type="button"
                      className="bk-btn bk-btn--klein"
                      aria-expanded={pruefDetailsOffen}
                      aria-controls="bk-pruefdetails"
                      style={{ color: validation.gueltig ? 'var(--dC)' : 'var(--err)' }}
                      onClick={() => setShowValidationDetails(!pruefDetailsOffen)}
                    >
                      {pruefZeile}
                    </button>
                  ) : (
                    <span className="bk-status" style={{ color: validation.gueltig ? 'var(--dC)' : 'var(--err)' }}>
                      {pruefZeile}
                    </span>
                  )}
                  {ueberZeit > 0 && (
                    <span role="status" style={{ color: 'var(--err)' }}>
                      Der Ablauf braucht {summen.gleich ? '' : summen.zusatz ? `mit ${summen.zusatz} ` : 'insgesamt '}
                      {validation.dauerMin} Minuten, angegeben sind {arrangement.kontext?.zeitbudgetMin}. Phasen kürzen oder streichen, oder mehr Zeit angeben.
                    </span>
                  )}
                  {offenePunkte > 0 && (
                    <>
                      <span>
                        {offenePunkte} {offenePunkte === 1 ? 'Punkt braucht' : 'Punkte brauchen'} deine Entscheidung
                        {offeneSchritte.length ? ` · ${offeneSchritte.length} ${offeneSchritte.length === 1 ? 'Schritt bleibt' : 'Schritte bleiben'} offen` : ''}
                      </span>
                      <button type="button" className="bk-link bk-klein" onClick={zeigeAngaben}>
                        Anzeigen
                      </button>
                    </>
                  )}
                </div>
                {pruefDetailsOffen && (
                  <div id="bk-pruefdetails" style={{ marginTop: 'var(--s3)' }}>
                    <strong>
                      Live-Prüfung (R-00 bis R-12): {nErr} Fehler, {nWarn} Hinweise
                    </strong>
                    <ul className="msgs" style={{ margin: 'var(--s2) 0 0' }}>
                      {explainedMessages.map((em, i) => (
                        <li
                          key={i}
                          className={em.raw.schwere === 'Fehler' ? 'err' : ''}
                          id={em === ersterFehler ? 'bk-erster-fehler' : undefined}
                        >
                          <div className="bk-kopfzeile">
                            <div>
                              <span className="basis-tag">
                                {em.raw.regel} · {em.raw.grundlage === 'formal' ? 'formal' : `[${em.raw.grundlage}]`}
                              </span>{' '}
                              <strong>{em.location}:</strong> {em.raw.meldung}
                            </div>
                            {em.quickFix && (
                              <button type="button" className="bk-btn bk-btn--klein no-print" onClick={() => setArrangement(em.quickFix!.apply(arrangement))}>
                                {em.quickFix.label}
                              </button>
                            )}
                          </div>
                          <div className="muted bk-klein">
                            <strong>Behebung:</strong> {em.howToFix}
                          </div>
                        </li>
                      ))}
                    </ul>
                    <details className="guardrails" style={{ marginTop: 'var(--s2)' }}>
                      <summary>Die vier Leitplanken</summary>
                      <ul>
                        {FMT_GUARDRAILS.map((g, i) => (
                          <li key={i}>{g}</li>
                        ))}
                      </ul>
                    </details>
                  </div>
                )}
              </div>
            )}

            {hasFlow ? (
              <div className="bk-flaeche">
                <div style={{ minWidth: 0 }}>
                  <div className="bk-katalogzeile" data-suchkern-bereich="katalog">
                    {f3.suchkern ? (
                      suchkernSuche.art === 'liste' ? (
                        <span>
                          Katalogangaben ungeprüft ·{' '}
                          {klassen.haeufigste
                            ? klassen.alleGleich
                              ? `Prüfung für alle Methoden: „${klassenLabel(klassen.haeufigste)}“`
                              : `Prüfung für die meisten Methoden: „${klassenLabel(klassen.haeufigste)}“; Abweichungen stehen am Block`
                            : 'keine Methode des Ablaufs ist in der Methodensuche'}
                          .
                        </span>
                      ) : suchkernSuche.art === 'leer' || suchkernSuche.art === 'rueckfrage' ? (
                        // Steht die Rückfrage nach der Lernhandlung schon darüber, sagt sie dasselbe.
                        rueckfrage?.art === 'handlung' ? null : <span>Prüfung: wartet auf die Lernhandlung.</span>
                      ) : suchkernSuche.art === 'fehler' || suchkernSuche.art === 'eingabefehler' ? (
                        <span>Prüfung: gerade nicht erreichbar; der Ablauf bleibt ungeprüft.</span>
                      ) : (
                        <span role="status">Prüfung läuft …</span>
                      )
                    ) : null}
                  </div>
                  <Zeitleiste
                    modell={zeitModell}
                    ausgewaehlt={ausgewaehlterKey}
                    onWahl={waehlePhase}
                    onBewegen={bewegePhase}
                    markeVon={f3.suchkern ? markeVon : undefined}
                    spuren={[]}
                    veraltet={false}
                    onSchalten={() => {}}
                    onAnzahl={() => {}}
                    onZelle={() => {}}
                    onPruefen={() => {}}
                  />
                  {matchResult?.modus === 'ablauf' && matchResult.kette && (
                    <KnappeWahl knapp={matchResult.kettenWahlKnapp} gewaehlt={matchResult.kette.label} weitere={matchResult.weitereKetten ?? []} onWaehle={waehleKette} />
                  )}
                  {matchResult?.modus === 'ablauf' && (
                    <div className="bk-aktionen" style={{ marginTop: 'var(--s5)' }}>
                      <button type="button" className="bk-btn bk-btn--klein" aria-expanded={Boolean(alternativen)} onClick={zeigeAlternativen}>
                        Anderen Vorschlag zeigen
                      </button>
                    </div>
                  )}
                  {alternativen && (
                    <Alternativen
                      aktuell={arrangement}
                      liste={alternativen}
                      name={methodName}
                      verwirft={!otherProposalSafe}
                      onUebernehmen={uebernimmZusammenstellung}
                      onSchliessen={schliesseAlternativen}
                    />
                  )}
                </div>
                {schmal ? (
                  <p className="muted bk-klein">Tippe eine Phase an: Ablauf nach Rollen, Prüfung und „Methode tauschen“ öffnen sich als Blatt.</p>
                ) : (
                  seitenleiste
                )}
              </div>
            ) : (
              <p className="bk-measure" style={{ marginTop: 'var(--s5)' }}>
                Lass dir im Schritt Vorhaben einen Ablauf vorschlagen oder stelle unten unter „Ablauf als Tabelle und Methoden umstellen“ selbst Methoden zusammen.
              </p>
            )}

            <div style={{ marginTop: 'var(--s7)' }}>
              <Abschnitt titel="Ablauf als Tabelle und Methoden umstellen" zusatz="Übersicht, Rollen, Hinweise je Phase, Methoden ersetzen und verschieben" offen={!hasFlow}>
                <div className="bk-werkzeuge no-print" style={{ marginBottom: 'var(--s3)' }}>
                  <button type="button" className="bk-btn bk-btn--klein" aria-pressed={viewMode === 'verlaufsplan' && hasFlow} disabled={!hasFlow} onClick={() => setViewMode('verlaufsplan')}>
                    Übersicht
                  </button>
                  <button type="button" className="bk-btn bk-btn--klein" aria-pressed={viewMode === 'partitur' || !hasFlow} onClick={() => setViewMode('partitur')}>
                    Methoden tauschen und umstellen
                  </button>
                </div>
                {viewMode === 'verlaufsplan' && hasFlow ? (
                  <VerlaufsplanView
                    rows={scenarioRows}
                    groups={step2Groups}
                    etikett={f3.suchkern ? (kennung) => <SuchkernKlassenEtikett zustand={suchkernSuche} kennung={kennung} /> : undefined}
                    lehrkraefteInfo={lehrendeZeile}
                    spalten={verlaufSpalten}
                    allBlocks={stufenKatalog!.bausteine}
                    regelmeldungen={regelmeldungen}
                    regeln={bundle.regeln}
                    schemes={bundle.schemes}
                    zielart={zielCode}
                    kandidaten={kandidatenRahmen}
                    subgroupMethods={{}}
                    onSubgroupMethodChange={handleSubgroupMethodChange}
                    onEditDiffMeasure={handleEditDiffMeasure}
                    onOpenResourcesForStep={(tab, k) => jumpToResources(tab, k)}
                    maxTechnik={maxTechnik || undefined}
                    ohneInternet={ohneInternet}
                    ohneKI={ohneKI}
                  />
                ) : (
                  <PartiturView
                    arrangement={arrangement}
                    onChange={setArrangement}
                    bundle={stufenKatalog ?? bundle}
                    blocksById={blocksById}
                    search={search}
                    registry={exampleRegistry}
                    labelOf={labelOf}
                    explainedMessages={explainedMessages}
                    onOpenOerForStep={(k) => jumpToResources('oer', k)}
                    onOpenMaterialForStep={(k) => jumpToResources('material', k)}
                    situation={situationsAnfrage(kandidatenRahmen.constraints)}
                    kandidaten={kandidatenRahmen}
                  />
                )}
              </Abschnitt>
              {hasFlow && (
                <Abschnitt titel="Zeitband" zusatz="Grafik des Ablaufs, als SVG speicherbar" spaet>
                  <TimelineBandSvg
                    arrangement={arrangement}
                    blocksById={blocksById}
                    groups={groups}
                    subgroupMethods={subgroupMethods}
                    ketten={bundle.ketten}
                    selectedStepKey={ausgewaehlterKey}
                    onSelectStep={(k) => setFocusedStepKey(k)}
                  />
                  <div className="bk-aktionen">
                    <button type="button" className="bk-btn bk-btn--klein" onClick={exportSvg}>
                      Zeitband als SVG speichern
                    </button>
                  </div>
                </Abschnitt>
              )}
              {f3.suchkern || f3.loading || f3.error ? (
                <Abschnitt titel="Prüfung für alle Methoden" zusatz="Zusageklassen, offene Punkte, Zusagegrenzen">
                  {hasFlow && <SuchkernAblaufHinweis />}
                  <SuchkernBaukastenPruefung
                    zustand={suchkernSuche}
                    abbildung={suchkernAbbildung}
                    geplant={hasFlow ? scenarioRows.filter((r) => r.methodId).map((r) => ({ methodId: r.methodId, methodName: r.methodName, orderLabel: r.orderLabel })) : []}
                    onSprung={springeZuFeld}
                  />
                </Abschnitt>
              ) : null}
              {matchResult?.modus === 'ablauf' && <AnsatzVorschlaege vorschlaege={matchResult.ansatzVorschlaege ?? []} />}
              {matchResult?.modus === 'ablauf' && <GrossformVorschlaege vorschlaege={matchResult.grossformen ?? []} />}
              {erkannt && <ErkannteMerkmale erkannt={erkannt} />}
              <Abschnitt
                id="bk-angaben"
                titel="Angaben und Hinweise"
                zusatz={[
                  annahmenListe.length ? `${annahmenListe.length} angenommen` : '',
                  ablaufHinweise.length + ablaufRegelmeldungen.length ? `${ablaufHinweise.length + ablaufRegelmeldungen.length} ${ablaufHinweise.length + ablaufRegelmeldungen.length === 1 ? 'Hinweis' : 'Hinweise'}` : '',
                  offeneSchritte.length ? `${offeneSchritte.length} offen` : '',
                  begleitstraenge.length ? 'Begleitziele' : ''
                ]
                  .filter(Boolean)
                  .join(' · ')}
              >
                {annahmenListe.length > 0 && (
                  <section aria-label="Angenommen" className="bk-hinweis" style={{ marginBottom: 'var(--s4)' }}>
                    <strong>Angenommen, weil die Angabe fehlte</strong>
                    <ul style={{ margin: 'var(--s1) 0 var(--s2)', paddingLeft: '1.2em' }}>
                      {annahmenListe.map((t) => (
                        <li key={t}>{t}</li>
                      ))}
                    </ul>
                    <button type="button" className="bk-link bk-klein" onClick={() => zuStation(1)}>
                      ← Angaben im Schritt Vorhaben ändern
                    </button>
                  </section>
                )}
                {(ablaufHinweise.length > 0 || ablaufRegelmeldungen.length > 0) && (
                  <section aria-label="Hinweise zum Ablauf" style={{ marginBottom: 'var(--s4)' }}>
                    <strong>Hinweise zum Ablauf</strong>
                    <ul style={{ margin: 'var(--s1) 0 0', paddingLeft: '1.2em' }}>
                      {ablaufRegelmeldungen.map((m, i) => (
                        <li key={`r${i}`}>
                          {m.text}
                          <div className="muted bk-klein">{regelZeile(m, bundle?.regeln)}</div>
                        </li>
                      ))}
                      {ablaufHinweise.map((t) => (
                        <li key={t}>{t}</li>
                      ))}
                    </ul>
                  </section>
                )}
                {hasFlow && (begleitstraenge.length > 0 || begleitHinweise.length > 0) && (
                  <section aria-label="Begleitziele" style={{ marginBottom: 'var(--s4)' }}>
                    <strong>Begleitziele: {begleitzielCodes.map((c) => labelOf('begleitziel', c)).join(', ')}</strong>
                    <ul className="planner-adjust-list" style={{ margin: 'var(--s2) 0 0' }}>
                      {begleitstraenge.map((st) => {
                        const drin = begleitImAblauf(st);
                        return (
                          <li key={st.begleitziel}>
                            <div>
                              <div>
                                <strong>
                                  Vorschlag: {st.name}, {st.dauerMin} min am Ende
                                </strong>{' '}
                                <span className="muted">({labelOf('begleitziel', st.begleitziel)})</span>
                              </div>
                              <div className="muted bk-klein">{drin ? `${st.name} steht jetzt als letzte Phase im Ablauf.` : st.grund}</div>
                            </div>
                            {drin ? (
                              <button type="button" className="bk-btn bk-btn--klein" aria-label={`${st.name} wieder entfernen`} onClick={() => removeBegleitstrang(drin)}>
                                Wieder entfernen
                              </button>
                            ) : (
                              <button type="button" className="bk-btn bk-btn--klein" aria-label={`${st.name} am Ende übernehmen`} onClick={() => takeOverBegleitstrang(st)}>
                                Übernehmen
                              </button>
                            )}
                          </li>
                        );
                      })}
                    </ul>
                    {begleitHinweise.map((h) => (
                      <p key={h} className="bk-klein" style={{ marginTop: 'var(--s2)' }}>
                        {h}
                      </p>
                    ))}
                  </section>
                )}
                {offeneSchritte.length > 0 && (
                  <section aria-label="Offene Schritte" style={{ marginBottom: 'var(--s4)' }}>
                    <strong>{offeneSchritte.length === 1 ? 'Ein Schritt bleibt offen' : `${offeneSchritte.length} Schritte bleiben offen`}</strong>
                    <ul style={{ margin: 'var(--s1) 0 0', paddingLeft: '1.2em' }}>
                      {offeneSchritte.map((o) => (
                        <li key={o.schritt}>
                          <strong>{o.label}:</strong> {o.grund}
                        </li>
                      ))}
                    </ul>
                  </section>
                )}
                {ausschlussBlock()}
                {hilfenNamen.length > 0 && (
                  <section aria-label="Genannte Hilfen" style={{ marginTop: 'var(--s4)' }}>
                    <strong>Genannte Hilfen: {hilfenNamen.join(', ')}</strong>
                    <p className="bk-klein" style={{ marginTop: 'var(--s1)' }}>
                      Eine Hilfe ist keine eigene Phase. Du ordnest sie im Schritt Teilgruppen den Phasen zu, für die ganze Klasse oder für eine Teilgruppe.
                    </p>
                  </section>
                )}
                {!annahmenListe.length && !ablaufHinweise.length && !ablaufRegelmeldungen.length && !offeneSchritte.length && !ausschluesse.length && !hilfenNamen.length && !begleitstraenge.length && (
                  <p className="muted">Keine Annahmen und keine Hinweise zu diesem Ablauf.</p>
                )}
              </Abschnitt>
            </div>
            {schrittFuss({
              zurueck: 1,
              weiter: { zu: 3, text: 'Weiter zu Teilgruppen', gesperrt: !hasFlow },
              neben: hasFlow ? <p className="muted bk-fuss-satz">Braucht ein Teil der Klasse etwas anderes? Das legst du im nächsten Schritt fest.</p> : null
            })}
          </section>
        )}

        {/* ================================================================ 3 · TEILGRUPPEN (Schwimmbahnen, Vorschlag und Auswahl) */}
        {step === 3 && (
          <section className="bk-teilgruppen" aria-labelledby="bk-tg-titel">
            <div className="bk-teilgruppen-kopf">
              <div>
                {duBistHier(3)}
                <h2 id="bk-tg-titel" tabIndex={-1}>Teilgruppen</h2>
                <p>
                  Braucht ein Teil deiner Lerngruppe etwas anderes? Wähle unten die Teilgruppen. Der Baukasten schlägt dann je Phase vor, ob die
                  Gruppe wie alle arbeitet, eine Hilfe in derselben Methode bekommt oder eine andere Methode parallel zur Klasse. In jeder Bahn
                  wählst du aus der Liste, was gilt. Arbeiten alle gleich, geh einfach weiter.
                </p>
              </div>
            </div>
            {gesperrtHinweis && bundle.teilgruppen.gesperrtText && (
              <p className="bk-hinweis" role="status">
                {bundle.teilgruppen.gesperrtText}
              </p>
            )}
            <TeilgruppenAusText
              text={scenarioText}
              gelesen={lesung}
              groups={groups}
              onHinzufuegen={(g) =>
                setGroups((alt) => [...(alt.some((x) => x.focus === 'regel') ? alt : [STANDARD_LEARNER_GROUPS[0]]).map((x) => (x.id === 'regel' ? { ...x, label: 'Regelgruppe' } : x)), g])
              }
            />
            <ScenarioStudioPanel
              mode="diff"
              kandidaten={kandidatenRahmen}
              diffMiddleSlot={
                subgroups.length > 0 ? (
                <>
                  <section className="planner-stage" aria-labelledby="planner-stage-adjust">
                    <strong id="planner-stage-adjust" className="planner-stage-title">
                      Methodisches Vorgehen je Phase
                    </strong>
                    <p className="muted" style={{ fontSize: 14, margin: '4px 0 12px', maxWidth: 820 }}>
                      Je Teilgruppe eine Bahn. Der Baukasten schlägt je Phase vor, was reicht: wie alle, eine Hilfe in derselben Methode oder
                      eine andere Methode parallel zur Klasse. Eine Hilfe geht vor, weil die Gruppe so in der gemeinsamen Arbeit bleibt. Eine andere
                      Methode schlägt er nur vor, wenn die Methode der Klasse etwas verlangt, das keine Hilfe ausgleicht. In jeder Zelle nimmst du den
                      Vorschlag an oder wählst selbst eine andere Methode (★ heißt: für diese Gruppe gleichwertig geprüft).
                    </p>
                    <div className="bk-bahnen-leiste no-print" id="bk-offene-vorschlaege">
                      <button type="button" className="bk-btn bk-btn--klein" onClick={runMethodAdjustment}>
                        {adjustedFor === null ? 'Vorschläge holen' : 'Erneut prüfen'}
                      </button>
                      {offeneGruppenVorschlaege > 0 && !adjustmentStale && (
                        <button type="button" className="bk-btn bk-btn--klein" onClick={alleVorschlaegeUebernehmen}>
                          Alle {offeneGruppenVorschlaege} offenen Vorschläge übernehmen
                        </button>
                      )}
                      {adjustmentsNow.length > 0 && (
                        <button
                          type="button"
                          className="bk-btn bk-btn--klein"
                          onClick={() => {
                            undoAdjustments(adjustmentsNow);
                            setAllesZurueck(true);
                          }}
                        >
                          Alle Anpassungen zurücknehmen
                        </button>
                      )}
                    </div>
                    <TeilgruppenBahnen
                      haupt={zeitModell.haupt}
                      neben={zeitModell.neben}
                      rows={scenarioRows}
                      bahnen={spuren}
                      subgroupMethods={subgroupMethods}
                      veraltet={adjustmentStale}
                      allBlocks={stufenKatalog!.bausteine}
                      kandidaten={kandidatenRahmen}
                      maxTechnik={maxTechnik || undefined}
                      ohneInternet={ohneInternet}
                      ohneKI={ohneKI}
                      methodName={methodName}
                      onUebernehmen={abweichungUebernehmen}
                      onAblehnen={abweichungAblehnen}
                      onZuruecknehmen={abweichungZuruecknehmen}
                      onMethode={handleSubgroupMethodChange}
                      onPruefen={runMethodAdjustment}
                      onProfil={() => document.getElementById('bk-tg-titel')?.scrollIntoView?.({ block: 'start' })}
                    />
                    <div role="status" aria-live="polite">
                      {!adjustmentStale && pruefStatus && (
                        <p className="planner-notice" style={{ marginTop: 10 }}>
                          {pruefStatus}
                        </p>
                      )}
                      {adjustmentStale && adjustedFor !== null && (
                        <p className="planner-notice" style={{ marginTop: 10 }}>
                          Teilgruppen, Ablauf oder Rahmen haben sich geändert. Klicke auf „Erneut prüfen“, damit das Vorgehen dazu passt.
                        </p>
                      )}
                      {adjustedFor !== null && !adjustmentStale && adjustmentsNow.length === 0 && (allesZurueck || autoAdjustments.length === 0) && (
                        <p className="planner-notice" style={{ marginTop: 10 }}>
                          {allesZurueck
                            ? 'Alle Anpassungen sind zurückgenommen. Es gilt wieder eine Methode je Phase für alle.'
                            : 'Geprüft: Für die geprüften Teilgruppen muss keine Methode getauscht werden. Die Bahnen zeigen, wo eine Hilfe in der Methode reicht; eine andere Methode kannst du trotzdem je Zelle wählen.'}
                        </p>
                      )}
                      {adjustedFor !== null && uncheckedSubgroups.length > 0 && (
                        <p className="planner-notice" style={{ marginTop: 10 }}>
                          Nicht geprüft: {uncheckedSubgroups.map((g) => g.label).join(', ')}. Für diese Teilgruppe fehlt ein Profil. Wähle es unter
                          „Mehr Details“ bei der Feinjustierung aus oder kreuze unter „Begründungen und Belege“ an, was sie noch nicht kann.
                        </p>
                      )}
                      {!adjustmentStale && extraProposals.length > 0 && (
                        <>
                          <p style={{ fontFamily: 'var(--display)', fontWeight: 600, fontSize: 14, margin: '12px 0 6px' }}>
                            {extraProposals.length === 1
                              ? 'Vorschlag: 1 zusätzliche Phase für alle'
                              : `Vorschlag: ${extraProposals.length} zusätzliche Phasen für alle`}
                          </p>
                          <ul className="planner-adjust-list">
                            {extraProposals.map((p) => (
                              <li key={p.kennung}>
                                <div>
                                  <span className="muted">
                                    {p.position === 'anfang' ? 'Am Anfang' : 'Am Ende'} · {p.dauerMin} Minuten
                                  </span>
                                  <div>
                                    <strong>{p.name}</strong> mit der ganzen Klasse
                                  </div>
                                  <div className="muted" style={{ fontSize: 13 }}>
                                    Warum: {p.grund}
                                  </div>
                                </div>
                                <button
                                  type="button"
                                  className="btn btn-sm"
                                  aria-label={`${p.name} ${p.position === 'anfang' ? 'am Anfang' : 'am Ende'} hinzufügen`}
                                  onClick={() => addProposedPhase(p)}
                                >
                                  Hinzufügen
                                </button>
                              </li>
                            ))}
                          </ul>
                        </>
                      )}
                      {addedPhasesNow.length > 0 && (
                        <>
                          <p style={{ fontFamily: 'var(--display)', fontWeight: 600, fontSize: 14, margin: '12px 0 6px' }}>
                            {addedPhasesNow.length === 1 ? '1 Phase hinzugefügt:' : `${addedPhasesNow.length} Phasen hinzugefügt:`}
                          </p>
                          <ul className="planner-adjust-list">
                            {addedPhasesNow.map((a) => {
                              const given = a.donors.reduce((sum, d) => sum + d.minutes, 0);
                              const from = a.donors.map((d) => `„${blocksById.get(d.kennung)?.name || d.kennung}“`).join(' und ');
                              return (
                                <li key={a.kennung}>
                                  <div>
                                    <div>
                                      <strong>{a.name}</strong> für alle, {a.art === 'vorwissen' ? 'am Anfang' : 'am Ende'}
                                    </div>
                                    <div className="muted" style={{ fontSize: 13 }}>
                                      {given >= a.dauerMin
                                        ? `Die ${a.dauerMin} Minuten kommen aus ${a.donors.length === 1 ? 'der Phase' : 'den Phasen'} ${from}. Die Gesamtzeit bleibt gleich.`
                                        : given > 0
                                          ? `${given} Minuten kommen aus ${from}. Der Ablauf ist dadurch ${a.dauerMin - given} Minuten länger.`
                                          : `Keine Phase kann Zeit abgeben. Der Ablauf ist dadurch ${a.dauerMin} Minuten länger.`}
                                    </div>
                                  </div>
                                  <button
                                    type="button"
                                    className="btn btn-sm"
                                    aria-label={`${a.name} wieder entfernen`}
                                    onClick={() => removeAddedPhase(a)}
                                  >
                                    Wieder entfernen
                                  </button>
                                </li>
                              );
                            })}
                          </ul>
                        </>
                      )}
                    </div>
                  </section>

                  <Abschnitt titel="Begründungen und Belege je Teilgruppe" zusatz="Was die Gruppen noch nicht können, Hilfen mit Abbau, Belege, Prüfung">
                    <TeilgruppenEntscheidung
                      subgroups={subgroups}
                      onGroupChange={updateGroup}
                      pruefung={adjustmentStale ? null : pruefung}
                      rows={scenarioRows}
                      subgroupMethods={subgroupMethods}
                      generatedMaterials={generatedMaterials}
                      regeln={bundle.regeln}
                      onTauschUebernehmen={takeOverAdjustment}
                      onTauschZuruecknehmen={(a) => undoAdjustments([a])}
                      onHilfeUebernehmen={takeOverSupport}
                      onHilfeZuruecknehmen={undoSupport}
                    />
                    {f3.suchkern && (
                      <SuchkernTeilgruppen
                        pruefung={suchkernTeilgruppen}
                        phaseLabel={phaseLabelIn(scenarioRows)}
                        hinweis={
                          adjustmentStale
                            ? 'Teilgruppen, Ablauf oder Rahmen haben sich geändert. Nach „Erneut prüfen“ steht hier die Prüfung.'
                            : undefined
                        }
                      />
                    )}
                  </Abschnitt>

                  <Abschnitt titel="Ablauf mit allen Teilgruppen als Tabelle" zusatz="Je Teilgruppe eine Spalte mit Hinweisen; Hinweise von Hand ändern">
                    <SuchkernAblaufHinweis />
                    <div style={{ marginTop: 8 }}>
                      <TimelineBandSvg
                        arrangement={arrangement}
                        blocksById={blocksById}
                        groups={groups}
                        subgroupMethods={subgroupMethods}
                        ketten={bundle.ketten}
                        selectedStepKey={focusedStepKey || scenarioRows[0]?.key || null}
                        onSelectStep={(k) => setFocusedStepKey(k)}
                      />
                    </div>
                    <VerlaufsplanView
                      rows={scenarioRows}
                      groups={groups}
                      lehrkraefteInfo={lehrendeZeile}
                      spalten={verlaufSpalten}
                      allBlocks={stufenKatalog!.bausteine}
                      schemes={bundle.schemes}
                      zielart={zielCode}
                      kandidaten={kandidatenRahmen}
                      subgroupMethods={subgroupMethods}
                      onSubgroupMethodChange={handleSubgroupMethodChange}
                      onEditDiffMeasure={handleEditDiffMeasure}
                      onOpenResourcesForStep={(tab, k) => jumpToResources(tab, k)}
                      maxTechnik={maxTechnik || undefined}
                      ohneInternet={ohneInternet}
                      ohneKI={ohneKI}
                      heading="Ablauf mit allen Teilgruppen"
                      lead="Je Teilgruppe eine Spalte: Hinweise zur Anpassung und, wo eingetragen, eine eigene Methode. Mit dem Stift an einer Phase änderst du Hinweise oder wählst selbst eine andere Methode."
                      editLabel="Hinweise und Methoden bearbeiten"
                    />
                  </Abschnitt>
                </>
                ) : undefined
              }
              activeResourceTab={resourceTab}
              totalClassSize={classSize}
              onSelectStepKey={(k) => setFocusedStepKey(k)}
              {...studioProps}
            />
            {schrittFuss({ zurueck: 2, weiter: { zu: 4, text: subgroups.length ? 'Weiter zu Material' : 'Ohne Teilgruppen weiter' } })}
          </section>
        )}

        {/* ================================================================ 4 · MATERIAL (je Phase zuordnen) */}
        {step === 4 && (
          <section className="bk-material" aria-labelledby="bk-mat-titel">
            <div className="bk-schrittkopf">
              {duBistHier(4)}
              <h2 id="bk-mat-titel" tabIndex={-1}>Material</h2>
              <p className="muted bk-measure">Material, das du einer Phase zuordnest, steht im Szenario als Anlage des Plans.</p>
            </div>
            <MaterialSchritt
              mitVorlagen={llmAvailable}
              phasen={materialPhasen}
              aktiv={materialAktiv}
              art={resourceTab === 'material' ? 'material' : 'oer'}
              oerByStep={oerByStep}
              generatedMaterials={generatedMaterials}
              gruppeVon={(id) => groups.find((g) => g.id === id)?.label}
              onWahl={(k, art) => {
                setFocusedStepKey(k);
                setResourceTab(art);
              }}
              onOerEntfernen={(k, href) => setOerByStep((prev) => ({ ...prev, [k]: (prev[k] || []).filter((x) => getOerWwwUrl(x) !== href) }))}
              onMaterialEntfernen={(id) => setGeneratedMaterials((prev) => prev.filter((m) => m.id !== id))}
              schmal={schmal}
              auto={autoMaterial}
              onUebernehmen={(k, item) =>
                setOerByStep((prev) => (prev[k] || []).some((x) => getOerWwwUrl(x) === getOerWwwUrl(item)) ? prev : { ...prev, [k]: [...(prev[k] || []), { ...item, wwwurl: getOerWwwUrl(item) }] })
              }
              panel={
                <ScenarioStudioPanel
                  mode="resources"
                  activeResourceTab={resourceTab === 'material' ? 'material' : 'oer'}
                  onSelectStepKey={(k) => setFocusedStepKey(k)}
                  {...studioProps}
                  focusedStepKey={materialZiel}
                />
              }
            />
            {begleitstraenge.length > 0 && (
              <section aria-label="Begleitstrang für Begleitziele" className="bk-mat-begleit no-print">
                <h3>Begleitstrang für Begleitziele</h3>
                <ul className="planner-adjust-list" style={{ margin: 'var(--s2) 0 0' }}>
                  {begleitstraenge.map((st) => {
                    const ziel = labelOf('begleitziel', st.begleitziel);
                    const angehaengt = generatedMaterials.some((m) => m.id === begleitstrangMaterialId(st));
                    const letzte = scenarioRows[scenarioRows.length - 1]?.key;
                    const imAblauf = !!begleitImAblauf(st);
                    return (
                      <li key={st.begleitziel}>
                        <div>
                          <div>
                            <strong>{st.name}</strong> ({ziel}, {st.dauerMin} min am Ende)
                          </div>
                          <div className="muted bk-klein">{imAblauf ? `${st.name} steht als letzte Phase im Ablauf; als Material entfällt er.` : st.grund}</div>
                        </div>
                        {imAblauf ? null : angehaengt ? (
                          <button
                            type="button"
                            className="bk-btn bk-btn--klein"
                            aria-label={`Material zu ${st.name} zurücknehmen`}
                            onClick={() => setGeneratedMaterials((prev) => prev.filter((m) => m.id !== begleitstrangMaterialId(st)))}
                          >
                            Zurücknehmen
                          </button>
                        ) : (
                          <button
                            type="button"
                            className="bk-btn bk-btn--klein"
                            aria-label={`${st.name} als Material anhängen`}
                            disabled={!letzte}
                            onClick={() =>
                              letzte &&
                              setGeneratedMaterials((prev) => [...prev.filter((m) => m.id !== begleitstrangMaterialId(st)), begleitstrangAlsMaterial(st, ziel, letzte)])
                            }
                          >
                            Als Material anhängen
                          </button>
                        )}
                      </li>
                    );
                  })}
                </ul>
              </section>
            )}
            {hasFlow && (
              <Abschnitt titel="Zeitband mit Material" zusatz="Grafik des Ablaufs; Phasen mit Material sind markiert" spaet>
                <TimelineBandSvg
                  arrangement={arrangement}
                  blocksById={blocksById}
                  groups={groups}
                  subgroupMethods={subgroupMethods}
                  ketten={bundle.ketten}
                  selectedStepKey={materialZiel}
                  onSelectStep={(k) => setFocusedStepKey(k)}
                  oerByStep={oerByStep}
                  generatedMaterials={generatedMaterials}
                />
              </Abschnitt>
            )}
            {schrittFuss({ zurueck: 3, weiter: { zu: 5, text: 'Weiter zum Szenario' } })}
          </section>
        )}

        {/* ================================================================ 5 · SZENARIO (Plan, Anlagen, Druck, Export) */}
        {step === 5 && (
          <section>
            {duBistHier(5)}
            <Vorschau
              titel={planTitel}
              kernzeile={
                <>
                  <span className="bk-num">{summen.text}</span>
                  <span>
                    {zeitModell.haupt.length} Phasen{subgroups.length ? ` · ${subgroups.length} ${subgroups.length === 1 ? 'Teilgruppe' : 'Teilgruppen'}` : ''}
                  </span>
                  <span className="bk-stempel">{ABLAUF_TITEL}</span>
                  {offeneGruppenVorschlaege > 0 && (
                    <span>
                      {offeneGruppenVorschlaege} {offeneGruppenVorschlaege === 1 ? 'Vorschlag' : 'Vorschläge'} für Teilgruppen noch offen ·{' '}
                      <button type="button" className="bk-link" onClick={() => zuStation(3)}>
                        Im Schritt Teilgruppen entscheiden
                      </button>
                    </span>
                  )}
                </>
              }
              rows={scenarioRows}
              spalten={verlaufSpalten || { lehrende: `Tätigkeit ${begriffe.lehrende}`, lernende: `Tätigkeit ${begriffe.lernende}` }}
              gruppenZeilen={gruppenZeilen}
              oben={
              <>
              <section className="bk-ki-karte no-print" aria-labelledby="bk-ki-titel">
                <div>
                  <h3 id="bk-ki-titel">{phasentextModell.bereit ? 'Phasen zum Thema ausformulieren' : 'Feinschliff mit KI'}</h3>
                  <p>
                    {phasentextModell.bereit
                      ? `Ein kleines Modell schreibt den Ablauf jeder Phase zu ${thema ? `„${thema}“` : 'deinem Thema'} und zum Material, ohne KI. Danach druckst du den Plan.${llmAvailable ? ' Die KI ergänzt auf Wunsch Aufgaben und Beispiele.' : ''}`
                      : llmAvailable
                        ? `Schneidet Aufgaben, Impulse und Beispiele auf ${thema ? `„${thema}“` : 'dein Thema'} zu, auch für Teilgruppen. Die Methoden bleiben dieselben.`
                        : `Der Plan steht auch ohne KI. Verbunden ergänzt sie Aufgaben und Beispiele zu ${thema ? `„${thema}“` : 'deinem Thema'}.`}
                  </p>
                </div>
                <div className="bk-aktionen">
                  {phasentextModell.bereit && (
                    <button
                      type="button"
                      className={`bk-btn${thematicRows?.length ? ' bk-btn--klein' : ' bk-btn--haupt bk-btn--gross'}`}
                      disabled={phasentextLauf.laeuft}
                      onClick={schreibeTexteOhneKi}
                    >
                      {phasentextLauf.laeuft
                        ? 'Kleines Modell schreibt…'
                        : `Texte zum Thema ${thematicRows?.length ? 'neu ' : ''}schreiben (ohne KI, ca. ${sekundenText(phasentextModell.schaetzungMs(scenarioRows.length))})`}
                    </button>
                  )}
                  {(llmAvailable || !phasentextModell.bereit) && (llmAvailable || phasentextModell.bereit) && (
                    <button
                      type="button"
                      className="bk-btn bk-btn--klein"
                      onClick={() => {
                        setEntwurfAuf(true);
                        requestAnimationFrame(() => document.getElementById('bk-entwurf')?.scrollIntoView?.({ block: 'start' }));
                      }}
                    >
                      {phasentextModell.bereit ? 'Mit KI ausarbeiten' : 'Phasen inhaltlich ausarbeiten'}
                    </button>
                  )}
                  <button
                    type="button"
                    className="bk-btn bk-btn--klein"
                    onClick={() => {
                      setResourceTab('material');
                      zuStation(4);
                    }}
                  >
                    Material erstellen
                  </button>
                  {!llmAvailable && (
                    <button type="button" className="bk-btn bk-btn--klein" onClick={() => setLlmSettingsOpen(true)}>
                      KI verbinden
                    </button>
                  )}
                </div>
                {phasentextLauf.stand && (
                  <Wartebalken art="modell" fertig={phasentextLauf.stand.fertig} gesamt={phasentextLauf.stand.gesamt} restMs={phasentextLauf.stand.restMs} />
                )}
                {phasentextLauf.fehler && (
                  <p className="bk-hinweis bk-klein" role="alert">
                    {phasentextLauf.fehler}
                  </p>
                )}
                {phasentextLauf.status && !phasentextLauf.fehler && !phasentextLauf.laeuft && (
                  <p className="bk-klein" role="status">
                    {phasentextLauf.status}
                  </p>
                )}
              </section>
              {thematicRows?.length ? (
                <div className="bk-ansicht no-print">
                  <label className="bk-ansicht-wahl">
                    <input type="checkbox" checked={nurMethodisch} onChange={(e) => setNurMethodisch(e.target.checked)} />
                    <span>Nur methodische Info zeigen</span>
                  </label>
                  <span className="muted bk-klein">
                    {nurMethodisch
                      ? 'Plan und Druck zeigen, was die Methoden vorsehen, ohne die Texte zum Thema.'
                      : 'Plan und Druck zeigen die Texte zum Thema. Angehakt nur, was die Methoden vorsehen.'}
                  </span>
                </div>
              ) : null}
              </>
              }
              plan={
                <>
                  {subgroups.length > 0 && !pruefungJetzt && (
                    <p className="bk-hinweis bk-klein" role="note">
                      Für {subgroups.map((g) => g.label).join(', ')} gibt es noch keine aktuelle Prüfung. Die Spalten zeigen nur, was du schon übernommen
                      hast.{' '}
                      <button type="button" className="bk-link bk-klein" onClick={() => zuStation(3)}>
                        Vorschläge im Schritt Teilgruppen holen
                      </button>
                    </p>
                  )}
                  <PlanTabelle modell={plan} begriffe={{ lehrende: planSpalten.lehrende, lernende: begriffe.lernende }} schmal={schmal} onTeilgruppen={() => zuStation(3)} />
                  <AnlagenListe anlagen={plan.anlagen} onMaterial={() => zuStation(4)} />
                </>
              }
              material={
                <>
                  <Abschnitt id="bk-entwurf" titel="Ausarbeitung, Entwurf und Export" zusatz="Phasen inhaltlich ausarbeiten (ohne KI oder mit KI), Planungsprofil, ausführlicher Entwurf, Word, Moodle, JSON" offen={entwurfAuf}>
                    <div className="no-print bk-aktionen" style={{ marginBottom: 'var(--s4)' }}>
                      <label>
                        <span className="bk-lbl">Planungsprofil</span>
                        <select className="bk-feld" style={{ width: 'auto' }} value={mehr.planungsprofil || ''} onChange={(e) => setMehrFeld('planungsprofil', e.target.value || undefined)}>
                          <option value="">aus der Bildungsstufe</option>
                          {werteVon('planungsprofil').map((w) => (
                            <option key={w.code} value={w.code}>
                              {w.label}
                            </option>
                          ))}
                        </select>
                      </label>
                      <span className="muted bk-klein">
                        {(() => {
                          const p = bundle.planungsprofile?.profile?.find((x) => x.id === entwurfMeta.planungsprofil);
                          return p ? `Der Entwurf folgt dem Profil „${labelOf('planungsprofil', p.id)}“: ${p.dokument}.` : 'Der Entwurf folgt der Bildungsstufe.';
                        })()}
                      </span>
                    </div>
                    <ScenarioStudioPanel mode="export" activeResourceTab={resourceTab} {...studioProps} focusedStepKey={focusedStepKey} modellLauf={phasentextLauf} />
                  </Abschnitt>
                </>
              }
            />
            {schrittFuss({
              zurueck: 4,
              neben: <DruckKnoepfe onKurz={handlePrintOnePage} onVoll={handlePrintPdf} haupt={!phasentextModell.bereit || Boolean(thematicRows?.length)} />
            })}
          </section>
        )}
      </div>

      {detailBlatt && schmal && ausgewaehlteRow && step === 2 && (
        <Blatt titel={`Phase ${ausgewaehlteRow.orderLabel}`} onSchliessen={() => setDetailBlatt(false)}>
          {seitenleiste}
        </Blatt>
      )}
    </div>
  );
}
