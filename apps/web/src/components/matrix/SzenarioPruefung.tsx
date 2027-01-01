import { useEffect, useMemo, useState, type KeyboardEvent } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import {
  QUICK_LEARNER_GROUP_PROFILES,
  adaptScenario,
  anpassungsgruppen,
  detectLearnerGroupsFromText,
  gruppenAufloesen,
  type AdaptScenarioInput,
  type AdaptScenarioResult,
  type MeasureEffort,
  type MeasureLevel
} from '@fmt/core';
import { useCatalog } from '../../data/CatalogContext.js';
import { InfoKnopf } from '../InfoKnopf.js';
import { ANTWORT_TITEL, TeilgruppenEntscheidung } from '../TeilgruppenEntscheidung.js';
import { pruefungAusAnpassung } from '../../planner/differentiationFlow.js';
import { useSuchdaten } from '../../data/SuchdatenContext.js';
import { SuchkernTeilgruppen } from '../suchkern/Baukasten3.js';
import { pruefeTeilgruppen3 } from '../../planner/suchkernTeilgruppen.js';
import { klassenSchluessel } from '../suchkern/baukastenSuche.js';
import type { suchkern } from '@fmt/core';
import '../../styles/differenzierung.css';
import { regelZeile } from '../../planner/regelmeldung.js';
import { exportMarkdownToPrintableHtml } from '../../planner/arrangementOps.js';
import {
  DIFF_HANDOFF_KEY,
  loadActivePlannerDraft,
  loadSavedScenarios,
  printHtmlDocument,
  type ActivePlannerDraft,
  type SavedScenario
} from '../../planner/scenarioStorage.js';

export { DIFF_HANDOFF_KEY };

type InputMode = 'planner' | 'free' | 'saved';
type ResultTab = 'suchkern' | 'udl' | 'konflikte' | 'teilgruppen' | 'phasen' | 'alle';

interface QuickPreset {
  id: string;
  label: string;
  scenarioText: string;
  lerngruppenText: string;
  bildungsstufe: string;
  zeitMin: number;
  maxTechnik: string;
  ohneInternet: boolean;
}

interface GroupChip {
  id: string;
  label: string;
  snippet: string;
  match: RegExp;
}

const CHIP_MATCHERS: Record<string, RegExp> = {
  daz: /\bdaz\b|sprachsensib|sprachförder|mehrsprach/i,
  adhs: /\badhs\b|\bads\b|konzentration|aufmerksamkeit/i,
  lrs: /\blrs\b|legasthen|lese-?rechtschreib/i,
  'foerder-lernen': /förderbedarf\s*lernen|lernschwierigkeit|sonderpädagog/i,
  'vorwissen-gering': /gering(?:es|em)?\s+vorwissen|wenig\s+vorwissen|basisunterstütz/i,
  vertiefung: /leistungsstark|hochbegab|vertiefung|schnell/i,
  schuechtern: /schüchtern|zurückhalt|geringe\s+beteiligung|angst/i,
  sehen: /\bseh(?:beeintr|behind|schw[aä]ch)|blind/i,
  hoeren: /\bh[oö]r(?:beeintr|sch[aä]dig)|schwerh[oö]rig|geh[oö]rlos/i,
  motorik: /motorik|motorisch/i
};

const GROUP_CHIPS: GroupChip[] = QUICK_LEARNER_GROUP_PROFILES.map((p) => ({
  id: p.id,
  label: p.chipLabel,
  snippet: p.snippet,
  // Der eigene Textbaustein zählt immer, sonst ließe sich ein Knopf an-, aber nicht wieder abwählen.
  match: new RegExp([CHIP_MATCHERS[p.id]?.source, p.snippet].filter(Boolean).join('|'), 'i')
}));

const QUICK_PRESETS: QuickPreset[] = [
  {
    id: 'inklusion-mathe',
    label: 'Grundschule Mathe (Inklusion)',
    scenarioText: 'Mathematik Klasse 4: Bruchteile entdecken (Hälfte und Viertel) durch Papierfalten, Vergleichen und erste Aufgaben, 45 Minuten, ohne Geräte, ohne Internet.',
    lerngruppenText: '24 Kinder: 5 DaZ-Kinder, 2 Kinder mit ADHS und 4 sehr leistungsstarke Kinder',
    bildungsstufe: 'primar',
    zeitMin: 45,
    maxTechnik: 't-keine',
    ohneInternet: true
  },
  {
    id: 'daz-sek1',
    label: 'Sek I Bio (DaZ & LRS)',
    scenarioText: 'Biologie Klasse 7 Doppelstunde: Ökosystem Wald und Nahrungsketten anhand eines Sachtextes und Schaubildes erarbeiten, 90 Minuten.',
    lerngruppenText: '26 Lernende: 6 DaZ-Kinder, 3 mit LRS und 5 leistungsstarke Lernende',
    bildungsstufe: 'sek1',
    zeitMin: 90,
    maxTechnik: 't-projektion',
    ohneInternet: false
  },
  {
    id: 'adhs-foerder',
    label: 'Fördergruppe (ADHS & Lernen)',
    scenarioText: 'Fördergruppe Klasse 3: Leseverständnis an kurzen Alltagsgeschichten üben, 45 Minuten, analog ohne Geräte.',
    lerngruppenText: '6 Kinder mit ADHS, Förderbedarf Lernen und LRS',
    bildungsstufe: 'primar',
    zeitMin: 45,
    maxTechnik: 't-keine',
    ohneInternet: true
  },
  {
    id: 'sek2-diskurs',
    label: 'Oberstufe Geschichte (Vorwissen)',
    scenarioText: 'Geschichte Klasse 12 Doppelstunde: Quellenanalyse zur Weimarer Republik und kontroverse Debatte, 90 Minuten.',
    lerngruppenText: '22 Lernende: 4 mit geringem Vorwissen und Sprachunterstützungsbedarf, 6 sehr leistungsstarke Lernende',
    bildungsstufe: 'sek2',
    zeitMin: 90,
    maxTechnik: 't-einzeln',
    ohneInternet: false
  }
];

function formatLevelLabel(level: MeasureLevel): string {
  switch (level) {
    case 'unterricht-sofort':
      return 'Sofort im Unterricht';
    case 'material-planung':
      return 'In der Materialplanung';
    case 'organisation-system':
      return 'Schulorganisation';
  }
}

function formatEffortLabel(effort: MeasureEffort): string {
  switch (effort) {
    case 'sofort':
      return '0 Min. Vorbereitung';
    case 'kurz':
      return '~5–10 Min.';
    case 'mittel':
      return '>15 Min.';
  }
}

function formatGuidanceLabel(guidance: string): string {
  switch (guidance) {
    case 'explizit':
      return 'Klare Schritt-für-Schritt-Führung';
    case 'geleitet':
      return 'Geleitet mit Hilfestellungen';
    case 'offen':
      return 'Offen & selbstgesteuert';
    default:
      return guidance;
  }
}

function formatStageLabel(stage: string): string {
  const map: Record<string, string> = {
    elementar: 'Elementarbereich',
    primar: 'Primarstufe',
    sek1: 'Sekundarstufe I',
    sek2: 'Sekundarstufe II',
    berufsbildung: 'Berufsbildung',
    hochschule: 'Hochschule',
    erwachsenenbildung: 'Erwachsenenbildung'
  };
  return map[stage] || 'Stufe offen';
}

function formatTechSummary(maxTechnik: string, ohneInternet: boolean, ohneKI: boolean): string {
  const parts: string[] = [];
  if (maxTechnik === 't-keine') parts.push('Analog');
  else if (maxTechnik === 't-projektion') parts.push('Beamer/Tafel');
  else if (maxTechnik === 't-einzeln') parts.push('Endgeräte');
  if (ohneInternet) parts.push('Offline');
  if (ohneKI) parts.push('Ohne KI');
  return parts.length ? parts.join(' · ') : 'Technik frei';
}

/** FMT 3.0 prüft nur ausdrücklich genannte Teilgruppen (E10), nie die drei Standardgruppen. */
export const STANDARDGRUPPEN_3 =
  'Keine Teilgruppe ausdrücklich genannt. Die drei Standardgruppen oben sind ein Vorschlag der App; geprüft werden nur Teilgruppen, die du nennst (mit Anzahl und Bedarf).';

/** Ohne Ablauf mit Methoden gibt es nichts, was FMT 3.0 je Teilgruppe prüfen könnte. */
export const OHNE_PLAN_3 = 'Die Prüfung braucht einen Ablauf mit Methoden je Phase.';

/** Einordnung der Prozentwerte: einmal je Abschnitt und im Export. */
export const MATRIX_HINWEIS =
  'Die Prozentwerte stammen aus der Differenzierungsmatrix. Sie sind keine geprüfte Eignung.';

/** Erklärtext der Marke „Matrixwert“ (Info-Knopf). */
export const MATRIX_TITEL =
  'Normalisierter Passungswert aus der Differenzierungsmatrix (-100 % bis +100 %), keine empirische Effektstärke.';

/** Wortlaut des Stands einer Teilgruppe in einer Phase, wie ihn die Karte der 3.0-Prüfung nennt. */
export function standWort(t: suchkern.TeilgruppenPruefung): string {
  if (t.anzeige && t.ergebnis) return t.ergebnis.stand;
  return t.status === 'ausserhalb' ? 'außerhalb der Prüfung' : t.status === 'keine_anpassung' ? 'keine Anpassung vorgeschlagen' : 'nicht prüfbar';
}

export interface StandJeTeilgruppe {
  groupId: string;
  groupLabel: string;
  staende: Array<{ wort: string; schluessel: string; phasen: number }>;
}

/** Je Teilgruppe (in der Reihenfolge des ersten Auftretens) die Stände über alle Phasen, mit Zahl der Phasen. */
export function standJeTeilgruppe(p: suchkern.PlanPruefung): StandJeTeilgruppe[] {
  const je = new Map<string, { groupId: string; groupLabel: string; staende: Map<string, StandJeTeilgruppe['staende'][number]> }>();
  for (const t of p.teilgruppen) {
    const g = je.get(t.groupId) ?? { groupId: t.groupId, groupLabel: t.groupLabel, staende: new Map() };
    je.set(t.groupId, g);
    const wort = standWort(t);
    const st = g.staende.get(wort) ?? { wort, schluessel: t.anzeige && t.ergebnis ? klassenSchluessel(wort) : 'offen', phasen: 0 };
    st.phasen++;
    g.staende.set(wort, st);
  }
  return [...je.values()].map((g) => ({ groupId: g.groupId, groupLabel: g.groupLabel, staende: [...g.staende.values()] }));
}

/** Shown instead of the decision cards while no method is planned (the core flags these answers ohneMethode). */
export const OHNE_METHODE_TEXT =
  'Noch keine Methode geplant: Plane zuerst im Baukasten, dann siehst du hier je Phase, ob die Methode passt, eine Hilfe reicht oder getauscht wird.';

/** Short form of a decision for a phase box and the checklist; without a planned method it says so. */
const antwortKurz = (ti: { antwort: 'passt' | 'hilfe' | 'tausch'; ohneMethode?: true }) =>
  ti.ohneMethode ? 'Noch keine Methode geplant' : ANTWORT_TITEL[ti.antwort];

function buildMarkdownChecklist(res: AdaptScenarioResult, scenarioText: string, pruefung3?: suchkern.PlanPruefung | null): string {
  const lines: string[] = [
    '# Binnendifferenzierungs- & Anpassungsplan',
    '',
    `- **Kontext:** ${res.kontext.fach || 'Fach offen'} · ${res.kontext.thema || 'Szenario'} · ${res.kontext.zeitMin ? `${res.kontext.zeitMin} min` : 'Zeit offen'} · ${res.kontext.anzahlTeilgruppen} Teilgruppen`,
    `- **Rahmen:** Technik=${res.kontext.maxTechnik || 'frei'}, Offline=${res.kontext.ohneInternet ? 'ja' : 'nein'}, Ebenen=${res.kontext.aktiveEbenen.join(', ')}`,
    ''
  ];
  if (scenarioText.trim()) {
    lines.push('## Ausgangsszenario', scenarioText.trim(), '');
  }
  if (pruefung3 && pruefung3.teilgruppen.length) {
    lines.push('## Prüfung je Teilgruppe');
    for (const g of standJeTeilgruppe(pruefung3)) {
      lines.push(`- **${g.groupLabel}:** ${g.staende.map((st) => `${st.wort} (${st.phasen} ${st.phasen === 1 ? 'Phase' : 'Phasen'})`).join(', ')}`);
    }
    lines.push('');
  }
  lines.push('## 1. Gemeinsame Basis für alle (UDL)', `*${MATRIX_HINWEIS}*`);
  for (const u of res.udlBasis) {
    lines.push(`- **${u.name}** (Matrixwert ≥ +${u.minNormalizedScore} %, ${formatEffortLabel(u.meta.aufwand)}): ${u.meta.umsetzungsimpuls}`);
  }
  lines.push('');
  if (res.konflikte.length) {
    lines.push('## 2. Zielkonflikte & Auflösungsstrategien', `*${MATRIX_HINWEIS}*`);
    for (const k of res.konflikte) {
      lines.push(
        `- **${k.measureName}** (hilft: ${k.staerkendFuer.map((x) => `${x.label} +${x.normalizedScore}%`).join(', ')} · hemmt: ${k.hemmendFuer.map((x) => `${x.label} ${x.ausgeschlossen ? 'ausgeschlossen (Zugang)' : `${x.normalizedScore}%`}`).join(', ')})  \n  → *Lösung:* ${k.aufloesungsstrategie}`
      );
    }
    lines.push('');
  }
  lines.push('## 3. Teilgruppen-Anpassungen', `*${MATRIX_HINWEIS}*`);
  for (const tg of res.teilgruppen) {
    lines.push(`### ${tg.label}${tg.count ? ` (${tg.count})` : ''}`);
    for (const m of tg.spezifischeMassnahmen) {
      lines.push(`- **${m.name}** (+${m.normalizedScore} %): ${m.meta.umsetzungsimpuls}`);
    }
    if (tg.vermeiden.length) {
      lines.push(`- *Vermeiden:* ${tg.vermeiden.map((v) => `${v.name} (${v.relevanz === 'ausgeschlossen' ? 'ausgeschlossen: Zugang' : `${v.normalizedScore} %`})`).join('; ')}`);
    }
    lines.push('');
  }
  lines.push('## 4. Phasen-Anpassungen', `*${MATRIX_HINWEIS}*`);
  for (const p of res.phasenAnpassungen) {
    lines.push(`### ${p.orderLabel}. ${p.phaseLabel}${p.durationMin ? ` (${p.durationMin} min)` : ''}${p.bausteinName ? ` – ${p.bausteinName}` : ''}`);
    if (p.passendeFmtMethoden.length) {
      lines.push(`- **Methoden mit dieser Lernfunktion (ungeprüft):** ${p.passendeFmtMethoden.map((m) => `${m.name} (${m.dauerMin}–${m.dauerMax} min${m.evidenzgrad ? `, Grad ${m.evidenzgrad}` : ''})`).join(' · ')}`);
    }
    for (const ti of p.teilgruppenImpulse) {
      const hilfen = ti.hilfen.length ? ` Hilfen: ${ti.hilfen.map((h) => `${h.name} (entfällt: ${h.abbau})`).join('; ')}.` : '';
      lines.push(ti.ohneMethode ? `- **${ti.groupLabel}:** ${antwortKurz(ti)}.${hilfen}` : `- **${ti.groupLabel}:** ${antwortKurz(ti)}. Beleg: ${ti.beleg.grund}${hilfen}`);
      if (ti.massnahmen.length) lines.push(`  - Maßnahmen aus der Matrix: ${ti.massnahmen.map((m) => m.name).join(', ')}`);
    }
    lines.push('');
  }
  if (res.gesperrt.length) {
    lines.push('## Nicht ausgewertet');
    for (const g of res.gesperrt) lines.push(`- ${g.gruppe}: ${g.text}`);
    lines.push('');
  }
  if (res.regelmeldungen.length) {
    lines.push('## Hinweise zur Gruppierung');
    for (const m of res.regelmeldungen) lines.push(`- ${m.text}`);
    lines.push('');
  }
  lines.push(`> ${res.epistemischerHinweis}`);
  return lines.join('\n');
}

/**
 * Bisherige Funktion der Seite „Differenzierung“: ein Unterrichtsszenario (Freitext, gespeichert oder live aus dem
 * Baukasten) mit Teilgruppen prüfen, Anpassungsplan je Teilgruppe und Phase, Prüfung, Checkliste/PDF/JSON.
 * Steht auf der Seite „Binnendifferenzierungsmatrix“ hinter dem Aufklapper „Szenario prüfen (bisherige Funktion)“,
 * solange der Baukasten nicht alles davon gleichwertig kann (Freitext ohne Ablauf, max. Vorbereitung, Exporte).
 */
export function SzenarioPruefung() {
  const { bundle } = useCatalog();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  const livePlannerDraft: ActivePlannerDraft | null = useMemo(() => loadActivePlannerDraft(), []);
  const savedScenarios: SavedScenario[] = useMemo(() => {
    try {
      return loadSavedScenarios();
    } catch {
      return [];
    }
  }, []);

  const preferPlanner = Boolean(livePlannerDraft && searchParams.get('source') === 'planner');

  const [inputMode, setInputMode] = useState<InputMode>(preferPlanner ? 'planner' : 'free');
  const [activePresetId, setActivePresetId] = useState<string>(preferPlanner ? '' : QUICK_PRESETS[0].id);
  const [scenarioText, setScenarioText] = useState(
    preferPlanner && livePlannerDraft ? livePlannerDraft.scenarioText || livePlannerDraft.title : QUICK_PRESETS[0].scenarioText
  );
  const [lerngruppenText, setLerngruppenText] = useState(preferPlanner ? '' : QUICK_PRESETS[0].lerngruppenText);
  const [bildungsstufe, setBildungsstufe] = useState(
    preferPlanner && livePlannerDraft ? livePlannerDraft.bildungsstufe || '' : QUICK_PRESETS[0].bildungsstufe
  );
  const [zeitMin, setZeitMin] = useState<string>(
    preferPlanner && livePlannerDraft?.zeitMin ? String(livePlannerDraft.zeitMin) : String(QUICK_PRESETS[0].zeitMin)
  );
  const [maxTechnik, setMaxTechnik] = useState(
    preferPlanner && livePlannerDraft ? livePlannerDraft.maxTechnik || '' : QUICK_PRESETS[0].maxTechnik
  );
  const [ohneInternet, setOhneInternet] = useState(
    preferPlanner && livePlannerDraft ? livePlannerDraft.ohneInternet : QUICK_PRESETS[0].ohneInternet
  );
  const [ohneKI, setOhneKI] = useState(preferPlanner && livePlannerDraft ? livePlannerDraft.ohneKI : false);
  const [maxAufwand, setMaxAufwand] = useState<MeasureEffort | ''>('');
  const [includeSystemMeasures, setIncludeSystemMeasures] = useState(false);
  const [selectedSavedId, setSelectedSavedId] = useState<string>('');
  const [gewaehlterTab, setActiveTab] = useState<ResultTab>('suchkern');
  const [sprungZiel, setSprungZiel] = useState<string | null>(null);
  const [copyNotice, setCopyNotice] = useState<string | null>(null);

  const activeSaved = useMemo(
    () => savedScenarios.find((s) => s.id === selectedSavedId) || savedScenarios[0] || null,
    [savedScenarios, selectedSavedId]
  );

  const switchMode = (mode: InputMode) => {
    setInputMode(mode);
    if (mode === 'planner' && livePlannerDraft) {
      setBildungsstufe(livePlannerDraft.bildungsstufe || '');
      if (livePlannerDraft.zeitMin) setZeitMin(String(livePlannerDraft.zeitMin));
      setMaxTechnik(livePlannerDraft.maxTechnik || '');
      setOhneInternet(livePlannerDraft.ohneInternet);
      setOhneKI(livePlannerDraft.ohneKI);
      setLerngruppenText('');
    }
  };

  // Input of the adaptation; the result and the check after FMT 3.0 (same groups) both read it.
  const anpassungsEingabe: AdaptScenarioInput | null = useMemo(() => {
    if (!bundle) return null;
    if (inputMode === 'planner' && livePlannerDraft) {
      return {
        arrangement: livePlannerDraft.arrangement,
        scenarioText: livePlannerDraft.scenarioText || livePlannerDraft.title,
        lerngruppenText: lerngruppenText.trim() || undefined,
        gruppen: !lerngruppenText.trim() && livePlannerDraft.groups?.length
          ? livePlannerDraft.groups
              .filter((g) => g.active)
              .map((g) => ({
                id: g.id,
                label: g.label,
                count: g.count,
                personaId: g.personaId,
                selectedValues: g.matrixValues,
                ...(g.genannt ? { genannt: g.genannt } : {}),
                ...(g.ohneSchrift?.length ? { ohneSchrift: g.ohneSchrift } : {}),
                ...(g.ohneBewegung ? { ohneBewegung: true } : {})
              }))
          : undefined,
        fach: livePlannerDraft.fach,
        thema: livePlannerDraft.thema,
        ...(livePlannerDraft.anfrage ? { anfrage: livePlannerDraft.anfrage } : {}),
        bildungsstufe: bildungsstufe || undefined,
        zeitMin: Number(zeitMin) || undefined,
        maxTechnik: maxTechnik || undefined,
        ohneInternet,
        ohneKI,
        maxAufwand: maxAufwand || undefined,
        includeSystemMeasures
      };
    }
    if (inputMode === 'saved' && activeSaved) {
      return {
        arrangement: activeSaved.arrangement,
        scenarioText: activeSaved.scenarioText || activeSaved.title,
        lerngruppenText: lerngruppenText.trim() || undefined,
        gruppen: !lerngruppenText.trim() && activeSaved.groups?.length
          ? activeSaved.groups
              .filter((g) => g.active)
              .map((g) => ({
                id: g.id,
                label: g.label,
                count: g.count,
                personaId: g.personaId,
                selectedValues: g.matrixValues,
                ...(g.genannt ? { genannt: g.genannt } : {}),
                ...(g.ohneSchrift?.length ? { ohneSchrift: g.ohneSchrift } : {}),
                ...(g.ohneBewegung ? { ohneBewegung: true } : {})
              }))
          : undefined,
        fach: activeSaved.fach,
        thema: activeSaved.thema,
        bildungsstufe: bildungsstufe || undefined,
        zeitMin: Number(zeitMin) || undefined,
        maxTechnik: maxTechnik || undefined,
        ohneInternet,
        ohneKI,
        maxAufwand: maxAufwand || undefined,
        includeSystemMeasures
      };
    }
    return {
      scenarioText,
      lerngruppenText,
      bildungsstufe: bildungsstufe || undefined,
      zeitMin: Number(zeitMin) || undefined,
      maxTechnik: maxTechnik || undefined,
      ohneInternet,
      ohneKI,
      maxAufwand: maxAufwand || undefined,
      includeSystemMeasures
    };
  }, [
    bundle,
    inputMode,
    livePlannerDraft,
    activeSaved,
    scenarioText,
    lerngruppenText,
    bildungsstufe,
    zeitMin,
    maxTechnik,
    ohneInternet,
    ohneKI,
    maxAufwand,
    includeSystemMeasures
  ]);

  const result: AdaptScenarioResult | null = useMemo(
    () => (bundle && anpassungsEingabe ? adaptScenario(bundle, anpassungsEingabe) : null),
    [bundle, anpassungsEingabe]
  );

  // The same cards as step 3 of the planner (passt, Hilfe, Tausch with Beleg, Grundlage and abbau), read-only here.
  const entscheidung = useMemo(() => (result ? pruefungAusAnpassung(result) : null), [result]);

  // FMT 3.0 (D7): the same answers through the adapter, for the groups of the adaptation; standard groups are not
  // checked. Learning action, class size and teachers only as step 1 of the planner states them.
  const f3 = useSuchdaten();
  const teilgruppen3 = useMemo(() => {
    if (!f3.suchkern || !bundle || !result || !anpassungsEingabe || !entscheidung) return null;
    const { resolvedGroups, gruppenQuelle } = gruppenAufloesen(anpassungsEingabe);
    if (gruppenQuelle === 'standard-heterogenitaet') return { pruefung: null, hinweis: STANDARDGRUPPEN_3 };
    // Entwürfe von vor der Umbenennung tragen die Angaben noch unter `fmt3`.
    const entwurf = livePlannerDraft as (ActivePlannerDraft & { fmt3?: ActivePlannerDraft['suchkern'] }) | null;
    const plan = inputMode === 'planner' ? entwurf?.suchkern ?? entwurf?.fmt3 : undefined;
    const handlungen = Array.isArray(plan?.handlungen) ? plan.handlungen.filter((h): h is string => typeof h === 'string') : [];
    const ganz = (n: unknown) => (typeof n === 'number' && Number.isInteger(n) && n > 0 ? n : undefined);
    const anzahl = new Map(resolvedGroups.map((g) => [g.id, g.count] as const));
    const bausteine = new Map(bundle.bausteine.map((b) => [b.kennung, b] as const));
    return {
      pruefung: pruefeTeilgruppen3({
        bundle: f3.suchkern,
        regelsatz: bundle.teilgruppen,
        phasen: result.phasenAnpassungen.map((p) => ({
          key: p.key,
          label: p.phaseLabel,
          ...(p.baustein && bausteine.get(p.baustein) ? { block: bausteine.get(p.baustein)! } : {}),
          ...(p.durationMin ? { durationMin: p.durationMin } : {})
        })),
        gruppen: anpassungsgruppen(bundle.teilgruppen, resolvedGroups).gruppen.map((g) => ({ ...g, anzahl: anzahl.get(g.id) })),
        antworten: entscheidung.pruefung.antworten,
        baustein: (k) => bausteine.get(k),
        anzahl: ganz(plan?.anzahl),
        handlungen,
        lehrende: ganz(plan?.lehrende)
      }),
      hinweis: undefined
    };
  }, [f3.suchkern, bundle, result, anpassungsEingabe, entscheidung, inputMode, livePlannerDraft]);

  // Ohne FMT-3.0-Daten gibt es den Reiter der Prüfung nicht; dann öffnet die Basis für alle.
  const activeTab: ResultTab = gewaehlterTab === 'suchkern' && !teilgruppen3 ? 'udl' : gewaehlterTab;
  const staende3 = useMemo(() => (teilgruppen3?.pruefung ? standJeTeilgruppe(teilgruppen3.pruefung) : []), [teilgruppen3]);

  // Sprung zu den Befunden einer Teilgruppe: erst den Reiter zeigen, dann zur ersten Karte der Gruppe.
  useEffect(() => {
    if (!sprungZiel) return;
    const bereich = document.querySelector<HTMLElement>('[data-suchkern-bereich="teilgruppen"]');
    const karte = bereich
      ? [...bereich.querySelectorAll<HTMLElement>('article[aria-label]')].find((a) => a.getAttribute('aria-label')?.startsWith(`${sprungZiel}, `))
      : undefined;
    const ziel = karte ?? bereich;
    if (ziel) {
      ziel.setAttribute('tabindex', '-1');
      ziel.scrollIntoView?.({ block: 'start' });
      ziel.focus({ preventScroll: true });
    }
    setSprungZiel(null);
  }, [sprungZiel]);

  const zuDenBefunden = (groupLabel: string) => {
    if (activeTab !== 'alle') setActiveTab('suchkern');
    setSprungZiel(groupLabel);
  };

  const applyPreset = (p: QuickPreset) => {
    setInputMode('free');
    setActivePresetId(p.id);
    setScenarioText(p.scenarioText);
    setLerngruppenText(p.lerngruppenText);
    setBildungsstufe(p.bildungsstufe);
    setZeitMin(String(p.zeitMin));
    setMaxTechnik(p.maxTechnik);
    setOhneInternet(p.ohneInternet);
  };

  const toggleGroupChip = (chip: GroupChip) => {
    setActivePresetId('');
    const current = lerngruppenText.trim();
    if (chip.match.test(current)) {
      const parts = current
        .split(/,|;|\bund\b/i)
        .map((s) => s.trim())
        .filter((s) => s.length > 0 && !chip.match.test(s));
      setLerngruppenText(parts.join(', '));
    } else {
      setLerngruppenText(current ? `${current}, ${chip.snippet}` : chip.snippet);
    }
  };

  const activeScenarioTitle =
    inputMode === 'planner' && livePlannerDraft
      ? livePlannerDraft.title
      : inputMode === 'saved' && activeSaved
        ? activeSaved.title
        : scenarioText;

  const handleCopyMarkdown = async () => {
    if (!result) return;
    const md = buildMarkdownChecklist(result, activeScenarioTitle, teilgruppen3?.pruefung);
    try {
      await navigator.clipboard.writeText(md);
      setCopyNotice('Checkliste als Markdown kopiert.');
      setTimeout(() => setCopyNotice(null), 3000);
    } catch {
      setCopyNotice('Kopieren nicht möglich – nutze bitte den JSON-Download.');
    }
  };

  const handleDownloadJson = () => {
    if (!result) return;
    const blob = new Blob([JSON.stringify(result, null, 2)], { type: 'application/json;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'fmt-differenzierungsplan.json';
    a.click();
    URL.revokeObjectURL(url);
  };

  const handlePrintPdf = () => {
    if (!result) return;
    const md = buildMarkdownChecklist(result, activeScenarioTitle, teilgruppen3?.pruefung);
    const html = exportMarkdownToPrintableHtml(
      `Binnendifferenzierungsplan · ${result.kontext.thema || activeScenarioTitle || 'Szenario'}`,
      md
    );
    printHtmlDocument(html);
  };

  const handleSendToPlanner = () => {
    const returnToStep3 = inputMode === 'planner' && Boolean(livePlannerDraft);
    const det = lerngruppenText.trim()
      ? detectLearnerGroupsFromText(lerngruppenText)
      : returnToStep3 && livePlannerDraft
        ? {
            groups: livePlannerDraft.groups
              .filter((g) => g.active)
              .map((g) => ({
                id: g.id,
                label: g.label,
                count: g.count,
                personaId: g.personaId,
                selectedValues: g.matrixValues || {},
                genannt: g.genannt,
                ohneSchrift: g.ohneSchrift,
                ohneBewegung: g.ohneBewegung
              }))
          }
        : detectLearnerGroupsFromText(scenarioText);

    const handoff = {
      scenarioText: [scenarioText.trim(), lerngruppenText.trim()].filter(Boolean).join(' · '),
      maxTechnik,
      ohneInternet,
      ohneKI,
      returnToStep3,
      groups: det.groups.map((g) => ({
        id: g.id,
        label: g.label,
        count: g.count,
        personaId: 'personaId' in g ? g.personaId : undefined,
        matrixValues: g.selectedValues || {},
        ...(g.genannt ? { genannt: g.genannt } : {}),
        // What the group cannot do yet is the teacher's statement in the planner; it goes back unchanged.
        ...('ohneSchrift' in g && g.ohneSchrift?.length ? { ohneSchrift: g.ohneSchrift } : {}),
        ...('ohneBewegung' in g && g.ohneBewegung ? { ohneBewegung: true } : {})
      }))
    };
    try {
      sessionStorage.setItem(DIFF_HANDOFF_KEY, JSON.stringify(handoff));
    } catch {
      // ignore storage errors
    }
    navigate('/?from=diff');
  };

  const showSection = (tab: Exclude<ResultTab, 'alle'>) => activeTab === 'alle' || activeTab === tab;
  const tabOrder: ResultTab[] = teilgruppen3 ? ['suchkern', 'udl', 'konflikte', 'teilgruppen', 'phasen', 'alle'] : ['udl', 'konflikte', 'teilgruppen', 'phasen', 'alle'];

  const filterSummary = [
    formatStageLabel(bildungsstufe),
    zeitMin ? `${zeitMin} Min.` : 'Zeit offen',
    formatTechSummary(maxTechnik, ohneInternet, ohneKI),
    maxAufwand ? `Aufwand: ${formatEffortLabel(maxAufwand)}` : null,
    includeSystemMeasures ? 'inkl. Schulorganisation' : 'nur Unterricht & Material'
  ]
    .filter(Boolean)
    .join(' · ');

  return (
    <div className="diff-seite mx-alt">
      <p className="diff-einleitung">
        Lege für einen Unterrichtsentwurf oder dein Szenario aus dem Baukasten die Teilgruppen fest und bekomme je Teilgruppe
        und Phase Hinweise aus der Differenzierungsmatrix. Die Prüfung sagt dazu je Teilgruppe,
        ob eine Anpassung geprüft, zu klären oder nicht gedeckt ist, und nennt die Gründe.
      </p>

      {/* Unified Input Card: Step 1 (Scenario) + Step 2 (Learner Groups) + Collapsible Constraints */}
      <section className="card" style={{ padding: 22, marginBottom: 20 }} aria-label="Eingaben für die Differenzierung">
        {/* Source Selector */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, flexWrap: 'wrap', marginBottom: 18 }}>
          <div className="diff-segmented" role="group" aria-label="Quelle auswählen">
            {livePlannerDraft && (
              <button
                type="button"
                className={`diff-segmented-btn ${inputMode === 'planner' ? 'is-active' : ''}`}
                onClick={() => switchMode('planner')}
              >
                Aktuelles Baukasten-Szenario
              </button>
            )}
            <button
              type="button"
              className={`diff-segmented-btn ${inputMode === 'free' ? 'is-active' : ''}`}
              onClick={() => switchMode('free')}
            >
              Eigenes Szenario
            </button>
            <button
              type="button"
              className={`diff-segmented-btn ${inputMode === 'saved' ? 'is-active' : ''}`}
              disabled={savedScenarios.length === 0}
              onClick={() => switchMode('saved')}
            >
              Gespeichert ({savedScenarios.length})
            </button>
            <InfoKnopf thema="Gespeichert">
              {savedScenarios.length === 0
                ? 'Lädt ein im Baukasten gespeichertes Szenario. Noch ist keins gespeichert, darum ist die Wahl gesperrt.'
                : 'Lädt ein im Baukasten gespeichertes Szenario.'}
            </InfoKnopf>
          </div>
          {!livePlannerDraft && (
            <Link to="/" className="muted" style={{ fontSize: 13 }}>
              Oder direkt im Szenariobaukasten planen →
            </Link>
          )}
        </div>

        {/* Step 1: Scenario */}
        <div style={{ marginBottom: 18 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 8 }}>
            <span className="diff-section-num" aria-hidden="true">1</span>
            <label htmlFor="diff-scenario-input" style={{ fontSize: 15, fontWeight: 600, fontFamily: 'var(--display)' }}>
              Unterrichtsszenario
            </label>
          </div>

          {inputMode === 'planner' && livePlannerDraft ? (
            <div className="diff-live-banner">
              <div>
                <strong style={{ fontSize: 15 }}>{livePlannerDraft.title}</strong>
                <div className="muted" style={{ fontSize: 13, marginTop: 2 }}>
                  Live aus dem Szenariobaukasten · {result ? result.phasenAnpassungen.length : 0} Phasen ·{' '}
                  {livePlannerDraft.groups.filter((g) => g.active).length} Teilgruppen voreingestellt
                </div>
              </div>
              <Link to="/" className="btn btn-sm">
                Im Baukasten bearbeiten →
              </Link>
            </div>
          ) : inputMode === 'saved' && activeSaved ? (
            <select
              id="diff-scenario-input"
              className="diff-field-input"
              value={activeSaved.id}
              onChange={(e) => setSelectedSavedId(e.target.value)}
            >
              {savedScenarios.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.title} ({s.fach || 'ohne Fach'})
                </option>
              ))}
            </select>
          ) : (
            <>
              <textarea
                id="diff-scenario-input"
                className="diff-field-textarea"
                rows={3}
                value={scenarioText}
                onChange={(e) => {
                  setActivePresetId('');
                  setScenarioText(e.target.value);
                }}
                placeholder="Fach, Klasse/Stufe, Thema und geplante Aktivitäten kurz beschreiben …"
              />
              <div style={{ display: 'flex', alignItems: 'center', gap: 4, flexWrap: 'wrap', marginTop: 6, fontSize: 13 }}>
                <span className="muted">Beispiel laden:</span>
                {QUICK_PRESETS.map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    className={`diff-preset-link ${activePresetId === p.id ? 'is-active' : ''}`}
                    onClick={() => applyPreset(p)}
                  >
                    {p.label}
                  </button>
                ))}
              </div>
            </>
          )}
        </div>

        {/* Step 2: Learner Groups */}
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 8, flexWrap: 'wrap' }}>
            <span className="diff-section-num" aria-hidden="true">2</span>
            <label htmlFor="diff-groups-input" style={{ fontSize: 15, fontWeight: 600, fontFamily: 'var(--display)' }}>
              Lerngruppe &amp; Voraussetzungen
            </label>
            <span className="muted" style={{ fontSize: 13 }}>
              {inputMode === 'planner' && !lerngruppenText.trim()
                ? '(Nutzt aktuell die Teilgruppen aus dem Baukasten – Klick zum Überschreiben)'
                : '(Per Klick auswählen oder unten frei ergänzen)'}
            </span>
          </div>

          <div style={{ display: 'flex', gap: 7, flexWrap: 'wrap', marginBottom: 10 }} role="group" aria-label="Häufige Lernvoraussetzungen auswählen">
            {GROUP_CHIPS.map((chip) => {
              const active = chip.match.test(lerngruppenText);
              return (
                <button
                  key={chip.id}
                  type="button"
                  aria-pressed={active}
                  className={`diff-chip-toggle ${active ? 'is-active' : ''}`}
                  onClick={() => toggleGroupChip(chip)}
                >
                  <span>{active ? '✓' : '+'}</span>
                  {chip.label}
                </button>
              );
            })}
          </div>

          <input
            id="diff-groups-input"
            type="text"
            className="diff-field-input"
            value={lerngruppenText}
            onChange={(e) => {
              setActivePresetId('');
              setLerngruppenText(e.target.value);
            }}
            placeholder={
              inputMode === 'planner'
                ? 'Leer lassen für die Baukasten-Teilgruppen – oder hier gezielt ergänzen (z. B. 5 DaZ-Kinder, 2 ADHS)'
                : 'Optional genauer beschreiben, z. B. 24 Kinder: 5 DaZ-Kinder, 2 mit ADHS, 4 sehr leistungsstarke Kinder'
            }
          />
        </div>

        {/* Collapsible Constraints Drawer */}
        <details className="diff-filters-details">
          <summary className="diff-filters-summary">
            <span>
              <strong>Rahmenbedingungen:</strong> {filterSummary}
            </span>
            <span style={{ fontFamily: 'var(--display)', fontWeight: 600, color: 'var(--dA)' }}>
              Filter anpassen ▾
            </span>
          </summary>

          <div className="diff-constraints-grid">
            <label>
              Bildungsstufe
              <select value={bildungsstufe} onChange={(e) => setBildungsstufe(e.target.value)}>
                <option value="">Alle Stufen</option>
                <option value="elementar">Elementarbereich</option>
                <option value="primar">Primarstufe</option>
                <option value="sek1">Sekundarstufe I</option>
                <option value="sek2">Sekundarstufe II</option>
                <option value="berufsbildung">Berufsbildung</option>
                <option value="hochschule">Hochschule</option>
                <option value="erwachsenenbildung">Erwachsenenbildung</option>
              </select>
            </label>
            <label>
              Unterrichtszeit (Min.)
              <input
                type="number"
                min={10}
                max={360}
                value={zeitMin}
                onChange={(e) => setZeitMin(e.target.value)}
              />
            </label>
            <label>
              Verfügbare Technik
              <select value={maxTechnik} onChange={(e) => setMaxTechnik(e.target.value)}>
                <option value="">Keine Einschränkung</option>
                <option value="t-keine">Analog (ohne Geräte)</option>
                <option value="t-projektion">Nur Beamer / Projektion</option>
                <option value="t-einzeln">Endgeräte für Lernende</option>
              </select>
            </label>
            <label>
              Max. Vorbereitung
              <select
                value={maxAufwand}
                onChange={(e) => setMaxAufwand(e.target.value as MeasureEffort | '')}
              >
                <option value="">Alle Aufwände</option>
                <option value="sofort">Nur sofort (0 Min.)</option>
                <option value="kurz">Bis kurz (~5–10 Min.)</option>
                <option value="mittel">Bis mittel (&gt;15 Min.)</option>
              </select>
            </label>
          </div>

          <div style={{ display: 'flex', gap: 18, flexWrap: 'wrap', alignItems: 'center', marginTop: 12, fontSize: 14 }}>
            <label style={{ display: 'inline-flex', alignItems: 'center', gap: 6, cursor: 'pointer' }}>
              <input type="checkbox" checked={ohneInternet} onChange={(e) => setOhneInternet(e.target.checked)} />
              Ohne Internet
            </label>
            <label style={{ display: 'inline-flex', alignItems: 'center', gap: 6, cursor: 'pointer' }}>
              <input type="checkbox" checked={ohneKI} onChange={(e) => setOhneKI(e.target.checked)} />
              Ohne KI
            </label>
            <span style={{ display: 'inline-flex', alignItems: 'center' }}>
              <label style={{ display: 'inline-flex', alignItems: 'center', gap: 6, cursor: 'pointer' }}>
                <input
                  type="checkbox"
                  checked={includeSystemMeasures}
                  onChange={(e) => setIncludeSystemMeasures(e.target.checked)}
                />
                Auch Schul-/Systemmaßnahmen anzeigen
              </label>
              <InfoKnopf thema="Schul- und Systemmaßnahmen">
                Zeigt zusätzlich schulorganisatorische Maßnahmen (z. B. Förderstunden, Notenvergabe), die über eine Einzelstunde hinausgehen.
              </InfoKnopf>
            </span>
          </div>
        </details>
      </section>

      {/* Step 3: Unified Results Card */}
      {result && (
        <section className="card" style={{ padding: 22 }} aria-label="Anpassungsplan">
          {/* Header + Export / Handoff Actions */}
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 12, flexWrap: 'wrap', marginBottom: 14 }}>
            <div style={{ display: 'flex', alignItems: 'flex-start', gap: 10 }}>
              <span className="diff-section-num" style={{ marginTop: 3 }} aria-hidden="true">3</span>
              <div>
                <h2 style={{ margin: 0, fontSize: 22, fontFamily: 'var(--display)' }}>
                  Dein Anpassungsplan
                </h2>
                <div className="muted" style={{ fontSize: 13, marginTop: 2 }}>
                  Aktiv für:{' '}
                  {result.teilgruppen.map((tg) => `${tg.label}${tg.count ? ` (${tg.count})` : ''}`).join(' · ')}
                </div>
              </div>
            </div>

            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              <button type="button" className="btn btn-primary" onClick={handleSendToPlanner}>
                {inputMode === 'planner' && livePlannerDraft
                  ? 'In Baukasten übernehmen (Ablauf, Teilgruppen) →'
                  : 'Im Szenariobaukasten weiterplanen →'}
              </button>
              <button type="button" className="btn" onClick={handlePrintPdf}>
                Drucken / PDF
              </button>
              <button type="button" className="btn" onClick={() => void handleCopyMarkdown()}>
                Checkliste kopieren
              </button>
              <button type="button" className="btn" onClick={handleDownloadJson}>
                JSON
              </button>
            </div>
          </div>

          {teilgruppen3 && (
            <div className="diff-suchkern-stand" data-suchkern-bereich="stand-kurz" role="region" aria-label="Stand je Teilgruppe">
              <h3 className="diff-suchkern-stand-titel">Prüfung je Teilgruppe</h3>
              {staende3.length === 0 ? (
                <p className="diff-suchkern-stand-leer">
                  {teilgruppen3.hinweis ? (
                    'Keine Teilgruppe ausdrücklich genannt; geprüft werden nur Teilgruppen mit Anzahl und Bedarf.'
                  ) : (
                    <>
                      <strong>Noch keine Prüfung</strong> für {result.teilgruppen.map((tg) => tg.label).join(', ')}: {OHNE_PLAN_3}{' '}
                      <button type="button" className="diff-link-btn" onClick={handleSendToPlanner}>
                        Ablauf im Baukasten planen
                      </button>
                    </>
                  )}
                </p>
              ) : (
                <ul className="diff-suchkern-stand-liste">
                  {staende3.map((g) => (
                    <li key={g.groupId}>
                      <span className="diff-suchkern-stand-name">{g.groupLabel}</span>
                      <span className="diff-suchkern-stand-marken">
                        {g.staende.map((st) => (
                          <span key={st.wort} className={`suchkern-bk-klasse suchkern-klasse-${st.schluessel}`}>
                            {st.wort}
                            <span className="diff-suchkern-stand-zahl">
                              {' '}
                              · {st.phasen} {st.phasen === 1 ? 'Phase' : 'Phasen'}
                            </span>
                          </span>
                        ))}
                      </span>
                      <button type="button" className="diff-link-btn" onClick={() => zuDenBefunden(g.groupLabel)}>
                        Befunde ansehen<span className="sr-only"> für {g.groupLabel}</span>
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}

          {copyNotice && (
            <div className="diff-pill diff-pill-pos" style={{ marginBottom: 12 }}>
              {copyNotice}
            </div>
          )}

          {/* View Tabs (Focused default: 1. Basis für alle, WCAG arrow-key navigable) */}
          <div
            className="diff-tabs"
            role="tablist"
            aria-label="Bereiche des Anpassungsplans"
            onKeyDown={(e: KeyboardEvent<HTMLDivElement>) => {
              const order = tabOrder;
              const idx = order.indexOf(activeTab);
              if (e.key === 'ArrowRight') {
                e.preventDefault();
                setActiveTab(order[(idx + 1) % order.length]);
              } else if (e.key === 'ArrowLeft') {
                e.preventDefault();
                setActiveTab(order[(idx - 1 + order.length) % order.length]);
              }
            }}
          >
            {teilgruppen3 && (
              <button
                id="diff-tab-suchkern"
                type="button"
                role="tab"
                aria-selected={activeTab === 'suchkern'}
                aria-controls="diff-panel-content"
                className={`diff-tab ${activeTab === 'suchkern' ? 'is-active' : ''}`}
                onClick={() => setActiveTab('suchkern')}
              >
                Prüfung{staende3.length ? ` (${staende3.length})` : ''}
              </button>
            )}
            <button
              id="diff-tab-udl"
              type="button"
              role="tab"
              aria-selected={activeTab === 'udl'}
              aria-controls="diff-panel-content"
              className={`diff-tab ${activeTab === 'udl' ? 'is-active' : ''}`}
              onClick={() => setActiveTab('udl')}
            >
              1. Basis für alle ({result.udlBasis.length})
            </button>
            <button
              id="diff-tab-konflikte"
              type="button"
              role="tab"
              aria-selected={activeTab === 'konflikte'}
              aria-controls="diff-panel-content"
              className={`diff-tab ${activeTab === 'konflikte' ? 'is-active' : ''}`}
              onClick={() => setActiveTab('konflikte')}
            >
              2. Zielkonflikte ({result.konflikte.length})
            </button>
            <button
              id="diff-tab-teilgruppen"
              type="button"
              role="tab"
              aria-selected={activeTab === 'teilgruppen'}
              aria-controls="diff-panel-content"
              className={`diff-tab ${activeTab === 'teilgruppen' ? 'is-active' : ''}`}
              onClick={() => setActiveTab('teilgruppen')}
            >
              3. Nach Teilgruppe ({result.teilgruppen.length})
            </button>
            <button
              id="diff-tab-phasen"
              type="button"
              role="tab"
              aria-selected={activeTab === 'phasen'}
              aria-controls="diff-panel-content"
              className={`diff-tab ${activeTab === 'phasen' ? 'is-active' : ''}`}
              onClick={() => setActiveTab('phasen')}
            >
              4. Nach Phase ({result.phasenAnpassungen.length})
            </button>
            <button
              id="diff-tab-alle"
              type="button"
              role="tab"
              aria-selected={activeTab === 'alle'}
              aria-controls="diff-panel-content"
              className={`diff-tab ${activeTab === 'alle' ? 'is-active' : ''}`}
              onClick={() => setActiveTab('alle')}
            >
              Gesamtansicht
            </button>
          </div>

          <div
            id="diff-panel-content"
            role="tabpanel"
            aria-labelledby={`diff-tab-${activeTab}`}
            style={{ display: 'flex', flexDirection: 'column', gap: 26 }}
          >
            {/* Prüfung je Teilgruppe (D7) */}
            {teilgruppen3 && showSection('suchkern') && (
              <SuchkernTeilgruppen
                pruefung={teilgruppen3.pruefung}
                hinweis={teilgruppen3.hinweis ?? (staende3.length ? undefined : OHNE_PLAN_3)}
                phaseLabel={(k) => {
                  const p = result.phasenAnpassungen.find((x) => x.key === k);
                  return p ? `${p.orderLabel}. ${p.phaseLabel}${p.bausteinName ? ` – ${p.bausteinName}` : ''}` : k;
                }}
              />
            )}

            {/* 1. UDL Basis */}
            {showSection('udl') && (
              <div>
                <h3 style={{ margin: 0, fontSize: 19, fontFamily: 'var(--display)' }}>
                  1. Gemeinsame Basis für alle (UDL – Universal Design for Learning)
                </h3>
                <p className="diff-section-lead">
                  Laut Matrix für alle {result.kontext.anzahlTeilgruppen} Teilgruppen zugleich hilfreich – einmal einplanen, gilt für die ganze Klasse.
                </p>
                <p className="diff-matrix-hinweis">
                  {MATRIX_HINWEIS}
                  <InfoKnopf thema="Matrixwert">{MATRIX_TITEL}</InfoKnopf>
                </p>

                {result.udlBasis.length === 0 ? (
                  <p className="muted" style={{ marginTop: 12 }}>
                    Keine gemeinsame Überschneidung unter den aktuellen Filtern – wechsle auf „3. Nach Teilgruppe“ oder lockere die Rahmenbedingungen.
                  </p>
                ) : (
                  <div className="diff-grid-2">
                    {result.udlBasis.map((u) => (
                      <article key={u.id} className="diff-item-card">
                        <div className="diff-item-head">
                          <strong style={{ fontSize: 15, lineHeight: 1.3 }}>{u.name}</strong>
                          <span className="diff-pill">
                            Matrixwert ≥ +{u.minNormalizedScore} %
                          </span>
                        </div>
                        <div className="muted" style={{ fontSize: 13 }}>
                          {formatLevelLabel(u.meta.ebene)} · {formatEffortLabel(u.meta.aufwand)} · {u.oberKategorieName}
                        </div>
                        <p style={{ margin: 0, fontSize: 14, lineHeight: 1.5 }}>{u.meta.umsetzungsimpuls}</p>
                      </article>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* 2. Zielkonflikte */}
            {showSection('konflikte') && (
              <div>
                <h3 style={{ margin: 0, fontSize: 19, fontFamily: 'var(--display)' }}>
                  2. Zielkonflikte zwischen Teilgruppen &amp; Auflösungsstrategien
                </h3>
                <p className="diff-section-lead">
                  Wo dieselbe Maßnahme einer Gruppe hilft, aber eine andere bremst – mit konkretem Vorschlag, wie beides im selben Unterricht klappt.
                </p>
                <p className="diff-matrix-hinweis">{MATRIX_HINWEIS}</p>

                {result.konflikte.length === 0 ? (
                  <p className="muted" style={{ marginTop: 12 }}>
                    Für diese Gruppenkombination wurden keine starken Zielkonflikte erkannt.
                  </p>
                ) : (
                  <div className="diff-grid-2">
                    {result.konflikte.map((k) => (
                      <article key={k.measureId} className="diff-item-card">
                        <div className="diff-item-head">
                          <div>
                            <strong style={{ fontSize: 15 }}>{k.measureName}</strong>
                            <div className="muted" style={{ fontSize: 13 }}>{k.kategorieName}</div>
                          </div>
                          <span className="diff-pill diff-pill-warn">Zielkonflikt</span>
                        </div>
                        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                          <span className="diff-pill diff-pill-pos">
                            ✓ Hilft: {k.staerkendFuer.map((x) => `${x.label} (+${x.normalizedScore} %)`).join(', ')}
                          </span>
                          <span className="diff-pill diff-pill-neg">
                            ⚠ Hemmt: {k.hemmendFuer.map((x) => `${x.label} (${x.ausgeschlossen ? 'ausgeschlossen: Zugang' : `${x.normalizedScore} %`})`).join(', ')}
                          </span>
                        </div>
                        <p style={{ margin: 0, fontSize: 14, lineHeight: 1.5 }}>
                          <strong>Auflösung:</strong> {k.aufloesungsstrategie}
                        </p>
                      </article>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* 3. Teilgruppen */}
            {showSection('teilgruppen') && (
              <div>
                <h3 style={{ margin: 0, fontSize: 19, fontFamily: 'var(--display)' }}>
                  3. Gezielte Anpassungen pro Teilgruppe
                </h3>
                <p className="diff-section-lead">
                  Was jede Teilgruppe laut Matrix zusätzlich zur gemeinsamen Basis braucht – und was du für diese Gruppe eher weglässt.
                </p>
                <p className="diff-matrix-hinweis">{MATRIX_HINWEIS}</p>

                <div className="diff-grid-2">
                  {result.teilgruppen.map((tg) => (
                    <article key={tg.id} className="diff-item-card">
                      <div className="diff-item-head">
                        <strong style={{ fontSize: 15 }}>
                          {tg.label}
                          {tg.count ? ` (${tg.count})` : ''}
                        </strong>
                        <span className="diff-pill diff-pill-info">
                          {formatGuidanceLabel(tg.didacticProfile.preferredGuidance)}
                        </span>
                      </div>

                      <ul style={{ margin: '2px 0 0', paddingLeft: 18, fontSize: 14, display: 'flex', flexDirection: 'column', gap: 7 }}>
                        {tg.spezifischeMassnahmen.map((m) => (
                          <li key={m.id}>
                            <strong>{m.name}</strong>{' '}
                            <span className="muted" style={{ fontSize: 13 }}>
                              (+{m.normalizedScore} % · {formatEffortLabel(m.meta.aufwand)})
                            </span>
                            <div className="muted" style={{ fontSize: 13, marginTop: 1 }}>{m.meta.umsetzungsimpuls}</div>
                          </li>
                        ))}
                      </ul>

                      {tg.vermeiden.length > 0 && (
                        <div style={{ marginTop: 4, paddingTop: 8, borderTop: '1px solid var(--rule)', fontSize: 13, color: 'var(--err)' }}>
                          <strong>Eher vermeiden:</strong>{' '}
                          {tg.vermeiden.map((v) => `${v.name} (${v.relevanz === 'ausgeschlossen' ? 'ausgeschlossen: Zugang' : `${v.normalizedScore} %`})`).join(' · ')}
                        </div>
                      )}
                    </article>
                  ))}
                </div>
              </div>
            )}

            {/* 4. Phasen-Anpassungen */}
            {showSection('phasen') && (
              <div>
                <h3 style={{ margin: 0, fontSize: 19, fontFamily: 'var(--display)' }}>
                  4. Phasen-Anpassungen &amp; Methoden mit derselben Lernfunktion
                </h3>
                <p className="diff-section-lead">
                  Konkrete Umsetzung entlang der Unterrichtsphasen – mit direkt verlinkten Methodenbausteinen.
                </p>
                <p className="diff-matrix-hinweis">{MATRIX_HINWEIS}</p>

                <div role="region" aria-label="Passt, Hilfe oder andere Methode" style={{ marginTop: 14 }}>
                  <h4 style={{ margin: '0 0 4px', fontFamily: 'var(--display)' }}>Passt, Hilfe oder andere Methode</h4>
                  <p className="muted" style={{ margin: '0 0 10px', fontSize: 13, maxWidth: 'var(--prosa)' }}>
                    Je Teilgruppe und Phase entscheidet der Kern nach der Tabelle „Tausch oder Hilfe“: zuerst passt die
                    Methode, sonst eine Hilfe in derselben Methode, nur mit Beleg eine andere Methode. Jede Hilfe sagt, wann
                    sie entfällt. Übernehmen kannst du im Baukasten unter „Ablauf“ im Bereich „Teilgruppen“.
                  </p>
                  {result.gesperrt.length > 0 && (
                    <ul className="tg-hinweise" aria-label="Nicht ausgewertete Merkmale">
                      {result.gesperrt.map((g, i) => (
                        <li key={i}>
                          <strong>{g.gruppe}:</strong> {g.text}
                        </li>
                      ))}
                    </ul>
                  )}
                  {result.regelmeldungen.length > 0 && (
                    <ul className="tg-hinweise" aria-label="Hinweise zur Gruppierung">
                      {result.regelmeldungen.map((m, i) => (
                        <li key={i}>
                          {m.text}
                          <div className="muted tg-klein">{regelZeile(m, bundle?.regeln)}</div>
                        </li>
                      ))}
                    </ul>
                  )}
                  {entscheidung && entscheidung.ohneMethode.length > 0 && (
                    <div role="note" aria-label="Noch keine Methode geplant">
                      <p style={{ margin: '0 0 8px', fontSize: 14 }}>
                        <strong>{OHNE_METHODE_TEXT}</strong>
                      </p>
                      <ul className="tg-hinweise" aria-label="Hilfen der Matrix je Teilgruppe">
                        {entscheidung.ohneMethode.filter((g) => g.hilfen.length > 0).map((g) => (
                          <li key={g.groupId}>
                            <strong>{g.groupLabel}:</strong> Hilfen der Matrix für die Gruppe
                            <ul className="tg-hilfen">
                              {g.hilfen.map((h) => (
                                <li key={h.id}>
                                  {h.name}
                                  <div className="muted tg-klein">Wann die Hilfe entfällt: {h.abbau}</div>
                                </li>
                              ))}
                            </ul>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                  {entscheidung && entscheidung.gruppen.length > 0 ? (
                    <TeilgruppenEntscheidung
                      subgroups={entscheidung.gruppen}
                      pruefung={entscheidung.pruefung}
                      rows={entscheidung.rows}
                      subgroupMethods={{}}
                      generatedMaterials={[]}
                      regeln={bundle?.regeln}
                    />
                  ) : entscheidung && entscheidung.ohneMethode.length > 0 ? null : (
                    <p className="muted">Keine Teilgruppe mit eigener Entscheidung erkannt.</p>
                  )}
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: 14, marginTop: 14 }}>
                  {result.phasenAnpassungen.map((p) => (
                    <article key={p.key} className="diff-item-card">
                      <div className="diff-item-head">
                        <strong style={{ fontSize: 15 }}>
                          {p.orderLabel}. {p.phaseLabel}
                          {p.bausteinName ? ` – ${p.bausteinName}` : ''}
                        </strong>
                        <span className="diff-pill">
                          {p.lernfunktion}{p.durationMin ? ` · ca. ${p.durationMin} Min.` : ''}
                        </span>
                      </div>

                      {p.methodenKontext && (
                        <div
                          style={{
                            padding: '8px 10px',
                            borderRadius: 6,
                            background: 'var(--surface)',
                            borderLeft: '3px solid var(--dA)',
                            fontSize: 13,
                            lineHeight: 1.45
                          }}
                        >
                          <strong>Methoden-Kontext ({p.bausteinName}):</strong>{' '}
                          {p.methodenKontext.methodenAnpassungshinweis}
                        </div>
                      )}

                      {p.passendeFmtMethoden.length > 0 && (
                        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', alignItems: 'center', fontSize: 13 }}>
                          <span className="muted" style={{ fontWeight: 600, display: 'inline-flex', alignItems: 'center' }}>
                            Methoden mit dieser Lernfunktion (ungeprüft)
                            <InfoKnopf thema={`Methoden für ${p.phaseLabel}`}>
                              {p.passendeFmtMethoden.map((m) => `${m.name}: ${m.grund}`).join(' · ')}
                            </InfoKnopf>
                            :
                          </span>
                          {p.passendeFmtMethoden.map((m) => (
                            <Link
                              key={m.kennung}
                              to={`/methoden/${m.kennung}`}
                              className="diff-pill diff-pill-info"
                              style={{ textDecoration: 'none' }}
                            >
                              {m.name} ({m.dauerMin}–{m.dauerMax} Min.{m.evidenzgrad ? `, Grad ${m.evidenzgrad}` : ''})
                            </Link>
                          ))}
                        </div>
                      )}

                      <div className="diff-grid-2" style={{ marginTop: 4 }}>
                        {p.teilgruppenImpulse.map((ti) => (
                          <div
                            key={ti.groupId}
                            style={{
                              fontSize: 13,
                              padding: '10px 12px',
                              background: 'var(--surface)',
                              borderRadius: 6,
                              border: '1px solid var(--rule)'
                            }}
                          >
                            <strong>{ti.groupLabel}</strong>: {antwortKurz(ti)}
                            {ti.massnahmen.length > 0 && (
                              <div style={{ marginTop: 3 }}>
                                <span className="muted">Maßnahmen aus der Matrix:</span>{' '}
                                {ti.massnahmen.map((m) => `${m.name} (+${m.normalizedScore} %)`).join(' · ')}
                              </div>
                            )}
                            {ti.alternativeMethoden.length > 0 && (
                              <div className="muted" style={{ fontSize: 13, marginTop: 5 }}>
                                Gleichwertige andere Methode: {ti.alternativeMethoden.slice(0, 2).map((a) => a.name).join(', ')}
                              </div>
                            )}
                          </div>
                        ))}
                      </div>
                    </article>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Quiet Methodological Footer */}
          <div style={{ marginTop: 22, paddingTop: 14, borderTop: '1px solid var(--rule)', fontSize: 13, color: 'var(--ink-2)' }}>
            <strong>Einordnung:</strong> {result.epistemischerHinweis}{' '}
            Auch per REST-API (<code>POST /api/adapt</code>) und MCP-Werkzeug (<code>differentiate_plan</code>) direkt im Chat nutzbar.
          </div>
        </section>
      )}
    </div>
  );
}
