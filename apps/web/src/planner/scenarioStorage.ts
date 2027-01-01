import { GESPERRTE_MATRIX_KATEGORIEN, REGEL_LAGE_FELDER, SOZIALFORMEN_SCHRITT, regelLageAus, type Arrangement, type Begleitstrang, type MatchRequest, type MatchResult, type Regelmeldung, type RegelSituation } from '@fmt/core';
import { importArrangementJson } from './arrangementOps.js';
import type { AddedPhase } from './extraPhases.js';
import { MEHR_ANGABEN_CODEFELDER, type CodeFeld, type MehrAngaben } from './mehrAngaben.js';
import { safeExternalUrl, safeOerList } from './safeUrl.js';
import type {
  GeneratedMaterialItem,
  LearnerGroup,
  OerResource,
  StepDiffSuggestion,
  SubgroupMethodMap,
  ThematicPhaseRow
} from './scenarioModel.js';

export const SAVED_SCENARIOS_KEY = 'fmt_saved_scenarios_v1';
export const ACTIVE_PLANNER_DRAFT_KEY = 'fmt_active_planner_draft_v1';
export const DIFF_HANDOFF_KEY = 'fmt_diff_handoff_v1';

/** Schlüssel, die in einer Zuordnung aus dem Speicher nichts zu suchen haben (Prototyp-Verschmutzung). */
export const GEFAEHRLICHE_SCHLUESSEL: ReadonlySet<string> = new Set(['__proto__', 'constructor', 'prototype']);

export interface ActivePlannerDraft {
  updatedAt: string;
  title: string;
  fach: string;
  thema: string;
  scenarioText: string;
  bildungsstufe?: string;
  zeitMin?: number;
  maxTechnik: string;
  ohneInternet: boolean;
  ohneKI: boolean;
  arrangement: Arrangement;
  groups: LearnerGroup[];
  /** Request of step 1 as the matcher read it (room, time …); the subgroup check reads it. */
  anfrage?: MatchRequest;
  /** What step 1 states explicitly for the check of the subgroups (learning actions, class size, teachers). */
  suchkern?: { handlungen: string[]; anzahl?: number; lehrende?: number };
  /** Offener Schritt des Baukastens (1 bis 5); fehlt bei älteren Entwürfen. */
  schritt?: 1 | 2 | 3 | 4 | 5;
  /** Material je Phase (Schritt 4): zugeordnete OER. */
  oerByStep?: Record<string, OerResource[]>;
  /** Materialien: übernommene Hilfen und Begleitstränge, dazu von der KI erzeugte Materialien. */
  generatedMaterials?: GeneratedMaterialItem[];
  /** KI-Ausgestaltung (Schritt 5): thematische Tabelle und Ausarbeitung. */
  thematicRows?: ThematicPhaseRow[] | null;
  elaboration?: string | null;
  /** KI-Vorschläge zur Differenzierung je Phase. */
  aiDiffByStep?: Record<string, StepDiffSuggestion[]>;
  /** Der KI-Teil passte nicht in den Speicher und fehlt; der Baukasten sagt es nach dem Laden. */
  kiAusgelassen?: true;
  /** Entscheidungen aus Schritt 3: je Phase und Teilgruppe die gewählte Methode. */
  subgroupMethods?: SubgroupMethodMap;
  /** Frei gewählte Sozialform je Kettenschritt (Schritt 3, seit 31.12.). */
  sozialformSchritt?: Record<string, string>;
}

/** Material-Arten, die eine Zuordnung der Lehrkraft sind, wenn `herkunft` fehlt (ältere Entwürfe). */
export const ZUORDNUNGS_ARTEN: ReadonlySet<string> = new Set(['hilfe', 'begleitstrang']);

/** KI-Material: ausdrücklich gekennzeichnet; ohne Kennzeichen entscheidet die Art. */
export function istKiMaterial(m: GeneratedMaterialItem): boolean {
  if (m.herkunft === 'ki') return true;
  if (m.herkunft === 'zuordnung') return false;
  return !ZUORDNUNGS_ARTEN.has(m.materialType);
}

/** Der Entwurf ohne die Ergebnisse der KI; `kiAusgelassen` steht nur, wenn wirklich etwas wegfiel. */
export function entwurfOhneKi(draft: ActivePlannerDraft): ActivePlannerDraft {
  const { thematicRows, elaboration, aiDiffByStep, generatedMaterials, ...rest } = draft;
  const fiel =
    Boolean(thematicRows?.length) ||
    Boolean(elaboration) ||
    Object.values(aiDiffByStep ?? {}).some((l) => l?.length) ||
    Boolean(generatedMaterials?.some(istKiMaterial));
  return {
    ...rest,
    ...(generatedMaterials ? { generatedMaterials: generatedMaterials.filter((m) => !istKiMaterial(m)) } : {}),
    ...(fiel ? { kiAusgelassen: true as const } : {})
  };
}

/**
 * Schreibt den laufenden Entwurf in `sessionStorage` (je Tab). Passt er nicht, folgt ein zweiter Versuch ohne die
 * Ergebnisse der KI. Gibt zurück, was gespeichert wurde.
 */
export function saveActivePlannerDraft(draft: ActivePlannerDraft): 'voll' | 'ohneKi' | 'nicht' {
  let speicher: Storage;
  try {
    if (typeof window === 'undefined' || !window.sessionStorage) return 'nicht';
    speicher = window.sessionStorage;
  } catch {
    return 'nicht';
  }
  try {
    speicher.setItem(ACTIVE_PLANNER_DRAFT_KEY, JSON.stringify(draft));
    return 'voll';
  } catch {
    // meist: Speicher voll
  }
  try {
    speicher.setItem(ACTIVE_PLANNER_DRAFT_KEY, JSON.stringify(entwurfOhneKi(draft)));
    return 'ohneKi';
  } catch {
    return 'nicht';
  }
}

/** Löscht den laufenden Entwurf dieser Sitzung („Neu beginnen“); gespeicherte Szenarien bleiben. */
export function clearActivePlannerDraft(): void {
  try {
    if (typeof window !== 'undefined' && window.sessionStorage) {
      window.sessionStorage.removeItem(ACTIVE_PLANNER_DRAFT_KEY);
    }
  } catch {
    // ignore storage errors
  }
}

/** Entscheidungen je Phase und Gruppe: nur Objekte mit Text-Werten; gefährliche Schlüssel fallen weg. */
export function bereinigeSubgroupMethods(raw: unknown): SubgroupMethodMap {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return {};
  const aus: Record<string, Record<string, string>> = {};
  for (const [k, v] of Object.entries(raw as Record<string, unknown>)) {
    if (GEFAEHRLICHE_SCHLUESSEL.has(k) || !v || typeof v !== 'object' || Array.isArray(v)) continue;
    const je: Record<string, string> = {};
    for (const [g, w] of Object.entries(v as Record<string, unknown>)) {
      if (!GEFAEHRLICHE_SCHLUESSEL.has(g) && typeof w === 'string') je[g] = w;
    }
    aus[k] = je;
  }
  return aus as SubgroupMethodMap;
}

/** Sozialform je Kettenschritt aus dem Speicher: nur bekannte Formen unter harmlosen Schlüsseln. */
export function bereinigeSozialformSchritt(raw: unknown): Record<string, string> {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return {};
  const formen: ReadonlySet<string> = new Set(SOZIALFORMEN_SCHRITT);
  const aus: Record<string, string> = {};
  for (const [k, v] of Object.entries(raw as Record<string, unknown>)) {
    if (!GEFAEHRLICHE_SCHLUESSEL.has(k) && typeof v === 'string' && formen.has(v)) aus[k] = v;
  }
  return aus;
}

export function loadActivePlannerDraft(): ActivePlannerDraft | null {
  try {
    if (typeof window === 'undefined' || !window.sessionStorage) return null;
    const raw = window.sessionStorage.getItem(ACTIVE_PLANNER_DRAFT_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<ActivePlannerDraft>;
    if (!parsed || typeof parsed !== 'object' || !parsed.arrangement || parsed.arrangement.typ !== 'Arrangement') {
      return null;
    }
    // Material und KI-Teil: nur wohlgeformte Werte; Links nur mit http(s)/mailto.
    const istObjekt = (v: unknown): v is Record<string, unknown> => Boolean(v) && typeof v === 'object' && !Array.isArray(v);
    const {
      oerByStep,
      generatedMaterials,
      thematicRows,
      elaboration,
      aiDiffByStep,
      kiAusgelassen,
      subgroupMethods,
      sozialformSchritt,
      ...rest
    } = parsed;
    return {
      ...(rest as ActivePlannerDraft),
      ...(istObjekt(oerByStep)
        ? { oerByStep: Object.fromEntries(Object.entries(oerByStep).map(([k, v]) => [k, safeOerList(v as OerResource[])])) }
        : {}),
      ...(Array.isArray(generatedMaterials)
        ? {
            generatedMaterials: generatedMaterials
              .filter(
                (m): m is GeneratedMaterialItem =>
                  istObjekt(m) && typeof m.id === 'string' && typeof m.stepKey === 'string' && typeof m.content === 'string' && typeof m.materialType === 'string'
              )
              .map((m) => {
                const { herkunft, ...ohne } = m;
                return herkunft === 'ki' || herkunft === 'zuordnung' ? { ...ohne, herkunft } : ohne;
              })
          }
        : {}),
      ...(Array.isArray(thematicRows) ? { thematicRows: thematicRows.filter((z) => istObjekt(z) && typeof z.key === 'string') } : {}),
      ...(typeof elaboration === 'string' ? { elaboration } : {}),
      ...(istObjekt(aiDiffByStep) ? { aiDiffByStep } : {}),
      ...(kiAusgelassen === true ? { kiAusgelassen } : {}),
      ...(istObjekt(subgroupMethods) ? { subgroupMethods: bereinigeSubgroupMethods(subgroupMethods) } : {}),
      ...(istObjekt(sozialformSchritt) ? { sozialformSchritt: bereinigeSozialformSchritt(sozialformSchritt) } : {})
    };
  } catch {
    return null;
  }
}

export interface SavedScenario {
  id: string;
  savedAt: string;
  title: string;
  fach: string;
  thema: string;
  hinweise: string;
  scenarioText?: string;
  ansatzCodes?: string[];
  customAnsatzText?: string;
  gruppeSize?: string;
  maxTechnik?: string;
  ohneInternet?: boolean;
  ohneKI?: boolean;
  raumzeitFilter?: string;
  /** Room type of the lesson (vocab raumtyp). Older entries name it raumFilter or lernort; see rahmenAusAltbestand. */
  raum?: string;
  /** Room properties the teacher set by hand (vocab raumbedarf); absent: what the room type offers. */
  raumBietet?: string[];
  /** What the learners cannot do yet: 'lesen', 'schreiben'. */
  ohneSchrift?: string[];
  /** Number of dates the unit runs over. */
  termine?: string;
  /** Accompanying goals chosen in step 1 (codes of the scheme begleitziel). */
  begleitziele?: string[];
  /** Optional details of "Mehr Angaben" (request fields); read back with mehrAngabenLesen, which checks the codes. */
  mehrAngaben?: MehrAngaben;
  lernziele?: string;
  problemstellung?: string;
  didaktischerAnsatz?: string;
  lehrkraefteInfo?: string;
  arrangement: Arrangement;
  groups: LearnerGroup[];
  aiDiffByStep: Record<string, StepDiffSuggestion[]>;
  oerByStep: Record<string, OerResource[]>;
  subgroupMethods?: SubgroupMethodMap;
  /** Frei gewählte Sozialform je Kettenschritt. */
  sozialformSchritt?: Record<string, string>;
  generatedMaterials?: GeneratedMaterialItem[];
  thematicRows?: ThematicPhaseRow[] | null;
  elaboration: string | null;
  /** What the draft in step 5 takes from the matcher's answer; kept so a loaded scenario keeps its draft. */
  entwurfAngaben?: EntwurfAngaben;
  /** Accompanying strands taken into the flow (step 2), so "Wieder entfernen" works after loading. */
  begleitPhasen?: AddedPhase[];
}

/**
 * The parts of the matcher's answer the draft (step 5) and the notes of step 2 read: planning profile, unit, form of
 * proof, rule notes, accompanying goals and strands. Saved with the scenario, because loading does not match again.
 */
export interface EntwurfAngaben {
  planungsprofil?: string;
  planungsprofilAngenommen?: boolean;
  /** The request stated the profile (chosen in step 1 or 5); clearing the choice then derives it again. */
  planungsprofilGewaehlt?: boolean;
  /** Whether the lesson is graded, as the request stated it; absent when not stated. */
  bewertet?: boolean;
  /**
   * Of einheit, bewertet, nachweis and the fields of "Mehr Angaben" the fit rules read (bildungsstufe, vorwissen,
   * sprachniveau, komplexitaet): those the request set as explicit field (not only read from the text). When such a
   * choice is cleared, the draft and the rule check must not keep the value from this answer.
   */
  gewaehlt?: GewaehltesFeld[];
  /** Room the matcher assumed (code), when the request names none. */
  raumAngenommen?: string;
  /** Room as the matcher read it (code). */
  raum?: string;
  einheit?: string;
  zielart?: string;
  /** Forms of proof (codes of nachweisform). */
  nachweis?: string[];
  regelmeldungen?: Regelmeldung[];
  /** Situation the fit rules read (prior knowledge, stage, complexity, language level, subject area), for a new check. */
  regelLage?: RegelSituation;
  /** Accompanying goals as the matcher read them (codes). */
  begleitziele?: string[];
  begleitstrang?: Begleitstrang[];
  hinweise?: string[];
}

type RegelMehrFeld = Extract<(typeof REGEL_LAGE_FELDER)[number], CodeFeld>;
/** Fields of "Mehr Angaben" that the fit rules read: the core's REGEL_LAGE_FELDER among the code fields of the details. */
export const REGEL_MEHR_FELDER: readonly RegelMehrFeld[] = REGEL_LAGE_FELDER.filter((f): f is RegelMehrFeld =>
  (MEHR_ANGABEN_CODEFELDER as readonly string[]).includes(f)
);
export type GewaehltesFeld = 'einheit' | 'bewertet' | 'nachweis' | RegelMehrFeld;
const GEWAEHLTE_FELDER: GewaehltesFeld[] = ['einheit', 'bewertet', 'nachweis', ...REGEL_MEHR_FELDER];

/** The draft's parts of a matcher answer. */
export function entwurfAngabenAus(r: MatchResult): EntwurfAngaben {
  const k = (r.kriterien || {}) as Record<string, unknown>;
  // A field counts as chosen when the request holds it but the text reading (erkannt) does not, or reads another value.
  const gewaehlt = GEWAEHLTE_FELDER.filter((f) => {
    if (k[f] === undefined || k[f] === null || k[f] === '') return false;
    const gelesen = (r.erkannt || []).find((e) => e.feld === f);
    return !gelesen || gelesen.wert !== k[f];
  });
  const str = (v: unknown) => (typeof v === 'string' && v ? v : undefined);
  const angenommenRaum = r.pflichtangaben?.angenommen.find((x) => x.feld === 'raum')?.wert;
  return {
    planungsprofil: r.planungsprofil,
    planungsprofilAngenommen: (r.pflichtangaben?.angenommen || []).some((x) => x.feld === 'planungsprofil'),
    planungsprofilGewaehlt: typeof k.planungsprofil === 'string' && k.planungsprofil !== '',
    bewertet: typeof k.bewertet === 'boolean' ? k.bewertet : undefined,
    gewaehlt,
    raumAngenommen: angenommenRaum ? String(angenommenRaum) : undefined,
    raum: str(k.raum),
    einheit: str(k.einheit),
    zielart: str(k.zielart),
    nachweis: r.nachweis?.formen,
    regelmeldungen: r.regelmeldungen,
    regelLage: regelLageAus(k),
    begleitziele: Array.isArray(k.begleitziel) ? (k.begleitziel as string[]) : [],
    begleitstrang: r.modus === 'ablauf' ? r.begleitstrang : undefined,
    hinweise: r.hinweise
  };
}

/** Reads saved or imported strands taken into the flow; malformed entries are dropped. */
export function begleitPhasenLesen(v: unknown): AddedPhase[] | undefined {
  if (!Array.isArray(v)) return undefined;
  return v
    .filter((y): y is Record<string, unknown> => Boolean(y) && typeof y === 'object')
    .filter((y) => typeof y.kennung === 'string' && typeof y.name === 'string' && typeof y.dauerMin === 'number')
    .map((y) => ({
      art: 'begleitstrang' as const,
      kennung: y.kennung as string,
      name: y.name as string,
      dauerMin: y.dauerMin as number,
      grund: typeof y.grund === 'string' ? y.grund : '',
      donors: (Array.isArray(y.donors) ? y.donors : [])
        .filter((d): d is { kennung: string; minutes: number } => Boolean(d) && typeof d.kennung === 'string' && typeof d.minutes === 'number')
        .map((d) => ({ kennung: d.kennung, minutes: d.minutes }))
    }));
}

/** Reads saved or imported draft parts; files may come from anyone, so only well-formed values are kept. */
export function entwurfAngabenLesen(v: unknown): EntwurfAngaben | undefined {
  if (!v || typeof v !== 'object' || Array.isArray(v)) return undefined;
  const o = v as Record<string, unknown>;
  const str = (x: unknown) => (typeof x === 'string' && x ? x : undefined);
  const strs = (x: unknown) => (Array.isArray(x) ? x.filter((y): y is string => typeof y === 'string') : undefined);
  const objs = <T>(x: unknown, ok: (y: Record<string, unknown>) => boolean) =>
    Array.isArray(x) ? (x.filter((y) => y && typeof y === 'object' && ok(y as Record<string, unknown>)) as T[]) : undefined;
  return {
    planungsprofil: str(o.planungsprofil),
    planungsprofilAngenommen: o.planungsprofilAngenommen === true,
    planungsprofilGewaehlt: o.planungsprofilGewaehlt === true,
    bewertet: typeof o.bewertet === 'boolean' ? o.bewertet : undefined,
    gewaehlt: strs(o.gewaehlt)?.filter((x): x is GewaehltesFeld => (GEWAEHLTE_FELDER as string[]).includes(x)),
    raumAngenommen: str(o.raumAngenommen),
    raum: str(o.raum),
    einheit: str(o.einheit),
    zielart: str(o.zielart),
    nachweis: strs(o.nachweis),
    regelmeldungen: objs<Regelmeldung>(o.regelmeldungen, (y) => typeof y.regel === 'string' && typeof y.text === 'string'),
    regelLage:
      o.regelLage && typeof o.regelLage === 'object' && !Array.isArray(o.regelLage)
        ? regelLageAus(Object.fromEntries(Object.entries(o.regelLage).filter(([, v]) => typeof v === 'string')))
        : undefined,
    begleitziele: strs(o.begleitziele),
    begleitstrang: objs<Begleitstrang>(
      o.begleitstrang,
      (y) => typeof y.begleitziel === 'string' && typeof y.baustein === 'string' && typeof y.name === 'string' && typeof y.dauerMin === 'number' && typeof y.grund === 'string'
    ),
    hinweise: strs(o.hinweise)
  };
}

/**
 * Room and writing details of a saved scenario. Entries from before FMT 2.0 carry the room as `lernort`
 * (former API field) or `raumFilter`, and reading as the flag `ohneLesen`; they are read into the new fields.
 */
export function rahmenAusAltbestand(p: Record<string, unknown>): Pick<SavedScenario, 'raum' | 'raumBietet' | 'ohneSchrift' | 'termine'> {
  const str = (v: unknown) => (typeof v === 'string' && v !== '' ? v : undefined);
  const strList = (v: unknown) => (Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string') : undefined);
  const raum = str(p.raum) || str(p.raumFilter) || str(p.lernort);
  const ohneSchrift = strList(p.ohneSchrift) ?? (p.ohneLesen === true ? ['lesen', 'schreiben'] : undefined);
  const termine = typeof p.termine === 'number' ? String(p.termine) : str(p.termine);
  const out: Pick<SavedScenario, 'raum' | 'raumBietet' | 'ohneSchrift' | 'termine'> = {};
  if (raum) out.raum = raum;
  const bietet = strList(p.raumBietet);
  if (bietet) out.raumBietet = bietet;
  if (ohneSchrift) out.ohneSchrift = ohneSchrift;
  if (termine) out.termine = termine;
  return out;
}

/**
 * Frame of an API/MCP plan (maschinenlesbar, FmtScenarioPlan since schemaVersion 1.5): stated room, accompanying goals,
 * planning profile and the assumptions. Version 1.4 carries none of them; then nothing is read. An assumed room or
 * profile stays an assumption in the draft parts, it does not become the room chosen in step 1.
 */
export function rahmenAusPlan(m: Record<string, unknown>): {
  raum?: string;
  begleitziele?: string[];
  entwurfAngaben?: EntwurfAngaben;
} {
  const str = (v: unknown) => (typeof v === 'string' && v !== '' ? v : undefined);
  const raum = str(m.raum);
  const begleitziele = Array.isArray(m.begleitziel) ? m.begleitziel.filter((x): x is string => typeof x === 'string') : undefined;
  const planungsprofil = str(m.planungsprofil);
  const pflicht = m.pflichtangaben && typeof m.pflichtangaben === 'object' ? (m.pflichtangaben as Record<string, unknown>) : undefined;
  const angenommen = (Array.isArray(pflicht?.angenommen) ? pflicht.angenommen : []).filter(
    (a): a is { feld: string; wert: unknown } => Boolean(a) && typeof a === 'object' && typeof (a as { feld?: unknown }).feld === 'string'
  );
  const angenommenWert = (feld: string) => str(angenommen.find((a) => a.feld === feld)?.wert);
  const raumAngenommen = raum ? undefined : angenommenWert('raum');
  const hatEntwurf = Boolean(planungsprofil || raumAngenommen || begleitziele?.length);
  return {
    ...(raum ? { raum } : {}),
    ...(begleitziele?.length ? { begleitziele } : {}),
    ...(hatEntwurf
      ? {
          entwurfAngaben: {
            planungsprofil,
            planungsprofilAngenommen: angenommen.some((a) => a.feld === 'planungsprofil'),
            ...(raum ? { raum } : {}),
            ...(raumAngenommen ? { raumAngenommen } : {}),
            begleitziele: begleitziele || []
          }
        }
      : {})
  };
}

/**
 * Blocked matrix categories (Lerntypen, data/teilgruppen.json `gesperrt`) are not evaluated. A saved scenario that
 * still names one loads; the value is dropped here, and `entfernt` tells step 3 to show the note once.
 */
export function ohneGesperrteMerkmale(
  groups: LearnerGroup[],
  gesperrt: readonly string[] = GESPERRTE_MATRIX_KATEGORIEN
): { groups: LearnerGroup[]; entfernt: boolean } {
  let entfernt = false;
  const out = groups.map((g) => {
    const werte = g.matrixValues || {};
    if (!Object.keys(werte).some((k) => gesperrt.includes(k))) return g;
    entfernt = true;
    return { ...g, matrixValues: Object.fromEntries(Object.entries(werte).filter(([k]) => !gesperrt.includes(k))) };
  });
  return { groups: out, entfernt };
}

export interface StorageAdapter {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
}

function getBrowserStorage(): StorageAdapter {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      return window.localStorage;
    }
  } catch {
    // Privacy mode fallback
  }
  const mem = new Map<string, string>();
  return {
    getItem: (k) => mem.get(k) ?? null,
    setItem: (k, v) => {
      mem.set(k, v);
    }
  };
}

export function loadSavedScenarios(storage: StorageAdapter = getBrowserStorage()): SavedScenario[] {
  try {
    const raw = storage.getItem(SAVED_SCENARIOS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter(
        (item): item is SavedScenario =>
          Boolean(item) &&
          typeof item === 'object' &&
          typeof item.id === 'string' &&
          typeof item.title === 'string' &&
          Boolean(item.arrangement) &&
          item.arrangement.typ === 'Arrangement'
      )
      .map((item) => {
        const { raumFilter: _r, lernort: _l, ohneLesen: _o, ...rest } = item as SavedScenario & Record<string, unknown>;
        return { ...rest, ...rahmenAusAltbestand(item as unknown as Record<string, unknown>) } as SavedScenario;
      });
  } catch {
    return [];
  }
}

export function saveScenarioToStorage(
  scenario: Omit<SavedScenario, 'id' | 'savedAt'> & { id?: string },
  storage: StorageAdapter = getBrowserStorage()
): { saved: SavedScenario; list: SavedScenario[] } {
  const list = loadSavedScenarios(storage);
  const id = scenario.id || `sc_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
  const saved: SavedScenario = {
    ...scenario,
    id,
    savedAt: new Date().toISOString()
  };
  const next = [saved, ...list.filter((x) => x.id !== id)].slice(0, 40);
  try {
    storage.setItem(SAVED_SCENARIOS_KEY, JSON.stringify(next));
  } catch {
    // Ignore storage quota exceeded
  }
  return { saved, list: next };
}

export function deleteSavedScenario(
  id: string,
  storage: StorageAdapter = getBrowserStorage()
): SavedScenario[] {
  const next = loadSavedScenarios(storage).filter((x) => x.id !== id);
  try {
    storage.setItem(SAVED_SCENARIOS_KEY, JSON.stringify(next));
  } catch {
    // Ignore
  }
  return next;
}

export function exportScenarioProjectJson(scenario: Omit<SavedScenario, 'id' | 'savedAt'>): string {
  return JSON.stringify(
    {
      '@type': 'FmtScenarioProject',
      schemaVersion: '1.4',
      exportedAt: new Date().toISOString(),
      ...scenario
    },
    null,
    2
  );
}

function extractEmbeddedJsonFromHtml(raw: string): string | null {
  const trimmed = raw.trim();
  if (!trimmed.startsWith('<')) return null;
  const projectMatch = trimmed.match(/<script[^>]*id=["']fmt-scenario-project["'][^>]*>([\s\S]*?)<\/script>/i);
  if (projectMatch?.[1]?.trim()) return projectMatch[1].trim();
  const ldMatch = trimmed.match(/<script[^>]*type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/i);
  if (ldMatch?.[1]?.trim()) return ldMatch[1].trim();
  return null;
}

const GRUPPEN_FOKUS = new Set<LearnerGroup['focus']>(['basis', 'regel', 'vertiefung', 'sprachsensibel', 'custom']);
const istObjekt = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v);
const nurText = (v: unknown): Record<string, string> =>
  istObjekt(v)
    ? Object.fromEntries(Object.entries(v).filter(([k, x]) => !GEFAEHRLICHE_SCHLUESSEL.has(k) && typeof x === 'string') as Array<[string, string]>)
    : {};

/**
 * Code-Audit 1.1.2027: Gruppen aus fremden Dateien. Die Oberfläche zeigt label und profile als Text; ein Objekt dort
 * brächte die Seite zum Absturz. Einträge ohne Objekt fallen weg, fehlende Texte werden leer oder nummeriert.
 */
function bereinigeGruppen(raw: unknown[]): LearnerGroup[] {
  return raw.filter(istObjekt).map((g, i) => ({
    ...(g as unknown as LearnerGroup),
    id: typeof g.id === 'string' && g.id ? g.id : `grp-${i}`,
    label: typeof g.label === 'string' && g.label ? g.label : `Gruppe ${i + 1}`,
    profile: typeof g.profile === 'string' ? g.profile : '',
    focus: GRUPPEN_FOKUS.has(g.focus as LearnerGroup['focus']) ? (g.focus as LearnerGroup['focus']) : 'custom',
    active: g.active !== false,
    count: typeof g.count === 'number' && Number.isFinite(g.count) ? g.count : undefined,
    personaId: typeof g.personaId === 'string' ? g.personaId : undefined,
    matrixValues: istObjekt(g.matrixValues) ? nurText(g.matrixValues) : undefined
  }));
}

/** Phasenzeilen aus fremden Dateien: nur Zeilen mit Schlüssel, Texte als Text, Dauer als Zahl. */
function bereinigeZeilen(raw: unknown[]): ThematicPhaseRow[] {
  const text = (v: unknown) => (typeof v === 'string' ? v : '');
  return raw
    .filter((z): z is Record<string, unknown> => istObjekt(z) && typeof z.key === 'string')
    .map((z) => ({
      ...(z as unknown as ThematicPhaseRow),
      key: z.key as string,
      orderLabel: text(z.orderLabel),
      phaseLabel: text(z.phaseLabel),
      durationMin: typeof z.durationMin === 'number' && Number.isFinite(z.durationMin) ? z.durationMin : 0,
      methodId: text(z.methodId),
      methodName: text(z.methodName),
      methodProcedure: text(z.methodProcedure),
      teacherAction: text(z.teacherAction),
      learnerAction: text(z.learnerAction),
      groupAdaptations: nurText(z.groupAdaptations),
      materialsAndOer: text(z.materialsAndOer)
    }));
}

export function importScenarioProjectJson(
  raw: string
):
  | { ok: true; project: Partial<SavedScenario> & { arrangement: Arrangement } }
  | { ok: false; fehler: string } {
  try {
    const jsonSource = extractEmbeddedJsonFromHtml(raw) ?? raw;
    const parsed = JSON.parse(jsonSource) as Record<string, unknown>;
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      return { ok: false, fehler: 'Datei enthält kein gültiges JSON-Objekt.' };
    }
    // Accept full FmtScenarioProject, API/MCP FmtScenarioPlan (maschinenlesbar), NeutralLearningScenario, HTML handout, or plain FMT Arrangement JSON-LD
    const maschinenlesbar =
      parsed.maschinenlesbar && typeof parsed.maschinenlesbar === 'object'
        ? (parsed.maschinenlesbar as Record<string, unknown>)
        : null;
    const arrCandidate =
      parsed.typ === 'Arrangement'
        ? parsed
        : parsed.arrangement && typeof parsed.arrangement === 'object'
          ? parsed.arrangement
          : maschinenlesbar?.arrangement && typeof maschinenlesbar.arrangement === 'object'
            ? maschinenlesbar.arrangement
            : parsed.fmt_arrangement && typeof parsed.fmt_arrangement === 'object'
              ? parsed.fmt_arrangement
              : null;
    if (!arrCandidate) {
      return { ok: false, fehler: 'Kein gültiges FMT-Arrangement in der Datei gefunden.' };
    }
    const checked = importArrangementJson(JSON.stringify(arrCandidate));
    if (!checked.ok) return checked;

    const meta = (parsed.metadata && typeof parsed.metadata === 'object' ? parsed.metadata : {}) as Record<
      string,
      unknown
    >;

    // Normalize groups from either SavedScenario.groups OR API/MCP lerngruppenUndMatrix
    let groups: LearnerGroup[] | undefined = Array.isArray(parsed.groups) ? bereinigeGruppen(parsed.groups) : undefined;
    if (!groups && Array.isArray(parsed.lerngruppenUndMatrix)) {
      groups = (parsed.lerngruppenUndMatrix as Array<Record<string, unknown>>).map((g, i) => ({
        id: String(g.id || `grp-${i}`),
        label: String(g.label || `Gruppe ${i + 1}`),
        focus: i === 0 ? 'basis' : i === 2 ? 'vertiefung' : 'regel',
        profile: String(
          g.profile ||
            (g.didacticProfile && typeof g.didacticProfile === 'object'
              ? (g.didacticProfile as Record<string, unknown>).summary || ''
              : '') ||
            (Array.isArray(g.matrixTop) ? g.matrixTop.join('; ') : '')
        ),
        active: true,
        count: typeof g.count === 'number' ? g.count : undefined,
        personaId: typeof g.personaId === 'string' ? g.personaId : undefined,
        matrixValues:
          g.selectedValues && typeof g.selectedValues === 'object'
            ? (g.selectedValues as Record<string, string>)
            : undefined,
        ...(Array.isArray(g.genannt) ? { genannt: g.genannt.filter((x): x is string => typeof x === 'string') } : {}),
        ...(Array.isArray(g.ohneSchrift)
          ? { ohneSchrift: g.ohneSchrift.filter((x): x is 'lesen' | 'schreiben' => x === 'lesen' || x === 'schreiben') }
          : {}),
        ...(g.ohneBewegung === true ? { ohneBewegung: true } : {})
      }));
    }

    // Normalize thematicRows from either thematicRows, thematischeTabelle (API/MCP), or maschinenlesbar.thematicRows
    const rohZeilen = Array.isArray(parsed.thematicRows)
      ? parsed.thematicRows
      : Array.isArray(parsed.thematischeTabelle)
        ? parsed.thematischeTabelle
        : Array.isArray(maschinenlesbar?.thematicRows)
          ? (maschinenlesbar!.thematicRows as unknown[])
          : null;
    const thematicRows = rohZeilen ? bereinigeZeilen(rohZeilen) : null;

    // Normalize OER from either oerByStep OR API/MCP wloOerRessourcen
    // Imported files may come from anyone: keep only OER entries with http(s)/mailto links.
    let oerByStep: Record<string, OerResource[]> | undefined =
      parsed.oerByStep && typeof parsed.oerByStep === 'object' && !Array.isArray(parsed.oerByStep)
        ? Object.fromEntries(
            Object.entries(parsed.oerByStep as Record<string, OerResource[]>).map(([k, v]) => [k, safeOerList(v)])
          )
        : undefined;
    if (!oerByStep && Array.isArray(parsed.wloOerRessourcen) && parsed.wloOerRessourcen.length > 0) {
      const firstKey = thematicRows?.[0]?.key || 'step-0';
      oerByStep = {
        [firstKey]: (parsed.wloOerRessourcen as Array<Record<string, unknown>>)
          .filter((o) => !!o && typeof o === 'object' && !!safeExternalUrl(o.wwwurl || o.url))
          .map((o, i) => {
            const href = safeExternalUrl(o.wwwurl || o.url);
            return {
              id: `imported-oer-${i}`,
              title: String(o.titel || o.title || 'WLO-OER'),
              description: '',
              url: href,
              wwwurl: href,
              wloRenderUrl: safeExternalUrl(o.wloRenderUrl) || null,
              license: typeof o.lizenz === 'string' ? o.lizenz : null,
              resourceType: typeof o.medientyp === 'string' ? o.medientyp : null,
              source: 'wlo'
            };
          })
      };
    }

    const strOrUndef = (v: unknown) => (typeof v === 'string' ? v : undefined);
    const ausPlan = maschinenlesbar ? rahmenAusPlan(maschinenlesbar) : {};

    return {
      ok: true,
      project: {
        title:
          strOrUndef(parsed.title) ||
          strOrUndef(maschinenlesbar?.title) ||
          strOrUndef(meta.title) ||
          checked.arrangement.name,
        fach: strOrUndef(parsed.fach) || strOrUndef(maschinenlesbar?.fach) || strOrUndef(meta.subject),
        thema: strOrUndef(parsed.thema) || strOrUndef(maschinenlesbar?.thema) || strOrUndef(meta.topic),
        hinweise: strOrUndef(parsed.hinweise),
        scenarioText: strOrUndef(parsed.scenarioText) || strOrUndef(maschinenlesbar?.scenarioText),
        ansatzCodes: Array.isArray(parsed.ansatzCodes) ? parsed.ansatzCodes.map(String) : undefined,
        customAnsatzText: strOrUndef(parsed.customAnsatzText),
        gruppeSize: strOrUndef(parsed.gruppeSize),
        maxTechnik: strOrUndef(parsed.maxTechnik),
        ohneInternet: typeof parsed.ohneInternet === 'boolean' ? parsed.ohneInternet : undefined,
        ohneKI: typeof parsed.ohneKI === 'boolean' ? parsed.ohneKI : undefined,
        raumzeitFilter: strOrUndef(parsed.raumzeitFilter),
        ...(ausPlan.raum ? { raum: ausPlan.raum } : {}),
        ...rahmenAusAltbestand(parsed),
        begleitziele: Array.isArray(parsed.begleitziele) ? parsed.begleitziele.filter((x): x is string => typeof x === 'string') : ausPlan.begleitziele,
        mehrAngaben:
          parsed.mehrAngaben && typeof parsed.mehrAngaben === 'object' && !Array.isArray(parsed.mehrAngaben)
            ? (parsed.mehrAngaben as MehrAngaben)
            : undefined,
        lernziele: strOrUndef(parsed.lernziele) || strOrUndef(maschinenlesbar?.lernziele),
        problemstellung: strOrUndef(parsed.problemstellung),
        didaktischerAnsatz: strOrUndef(parsed.didaktischerAnsatz) || strOrUndef(maschinenlesbar?.didaktischerAnsatz),
        lehrkraefteInfo: strOrUndef(parsed.lehrkraefteInfo),
        groups,
        aiDiffByStep:
          parsed.aiDiffByStep && typeof parsed.aiDiffByStep === 'object' && !Array.isArray(parsed.aiDiffByStep)
            ? (parsed.aiDiffByStep as Record<string, StepDiffSuggestion[]>)
            : undefined,
        oerByStep,
        subgroupMethods:
          parsed.subgroupMethods && typeof parsed.subgroupMethods === 'object' && !Array.isArray(parsed.subgroupMethods)
            ? bereinigeSubgroupMethods(parsed.subgroupMethods)
            : undefined,
        sozialformSchritt: parsed.sozialformSchritt === undefined ? undefined : bereinigeSozialformSchritt(parsed.sozialformSchritt),
        generatedMaterials: Array.isArray(parsed.generatedMaterials)
          ? (parsed.generatedMaterials as GeneratedMaterialItem[])
          : undefined,
        thematicRows,
        elaboration: strOrUndef(parsed.elaboration) || strOrUndef(parsed.ausarbeitung) || null,
        entwurfAngaben: entwurfAngabenLesen(parsed.entwurfAngaben) ?? ausPlan.entwurfAngaben,
        begleitPhasen: begleitPhasenLesen(parsed.begleitPhasen),
        arrangement: checked.arrangement
      }
    };
  } catch (e) {
    return { ok: false, fehler: 'Ungültige Projektdatei: ' + (e instanceof Error ? e.message : String(e)) };
  }
}

/**
 * Prints a self-contained HTML document cleanly via an invisible iframe
 * (works without popup blockers and yields crisp vector A4 PDFs via browser Print-to-PDF).
 */
export function printHtmlDocument(html: string): void {
  if (typeof document === 'undefined') return;
  const iframe = document.createElement('iframe');
  iframe.style.position = 'fixed';
  iframe.style.right = '0';
  iframe.style.bottom = '0';
  iframe.style.width = '0';
  iframe.style.height = '0';
  iframe.style.border = '0';
  iframe.setAttribute('aria-hidden', 'true');
  document.body.appendChild(iframe);

  const cleanup = () => {
    setTimeout(() => {
      if (iframe.parentNode) iframe.parentNode.removeChild(iframe);
    }, 1500);
  };

  const doc = iframe.contentDocument || iframe.contentWindow?.document;
  if (!doc || !iframe.contentWindow) {
    cleanup();
    window.print();
    return;
  }

  doc.open();
  doc.write(html);
  doc.close();

  const triggerPrint = () => {
    try {
      iframe.contentWindow?.focus();
      iframe.contentWindow?.print();
    } finally {
      cleanup();
    }
  };

  // Wait a short tick so fonts & inline SVGs lay out before opening the print/PDF dialog
  setTimeout(triggerPrint, 180);
}
