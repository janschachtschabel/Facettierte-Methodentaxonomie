import { istMethode } from './eintragsart.js';
import type { Baustein, Grundlage, MatchRequest, Passungsregel, Regelmeldung, Scheme, TeilgruppenRegelsatz } from './types.js';
import { TECH_RANK } from './technik.js';
import { ausgeschlosseneHilfen, mitWunsch, type Differenzierungswunsch } from './wuensche.js';
import { lernendeArbeiten, methodenHilfen } from './methodenHilfen.js';
import { mehrTechnikAls, setztKiEin } from './bedarf.js';
import {
  getPersonaValues,
  scoreDifferentiationMatrix,
  scoreMethodForGroup,
  suggestAlternativeMethodsForGroup,
  type MatrixScoreResult
} from './differentiationMatrix.js';
import { erstelleRegeln } from './regeln.js';
import { baueSituation } from './situation.js';
import {
  bereinigeProfil,
  entscheideTeilgruppe,
  erfuelltRichtung,
  genannteWerte,
  istGleichwertig,
  type TeilgruppenEntscheidung,
  type TeilgruppenProfil
} from './teilgruppen.js';

export interface MethodAdjustmentPhase {
  key: string;
  label?: string;
  block?: Baustein;
  durationMin?: number;
  /** Container methods with filled slots and accompanying strands keep their method for everyone. */
  locked?: boolean;
}

export interface MethodAdjustmentGroup {
  id: string;
  label: string;
  /** The main group keeps the plan as it is; only the other groups get parallel methods. */
  isMain?: boolean;
  personaId?: string;
  selectedValues?: Record<string, string>;
  /** The group cannot read or write (statement of the group, not a matrix trait). */
  ohneSchrift?: Array<'lesen' | 'schreiben'>;
  /** The group cannot move freely (statement of the group, not a matrix trait). */
  ohneBewegung?: boolean;
  /**
   * Values of selectedValues the teacher named (core values of a preset, traits read from the text). Only these decide
   * the table rows; the others only order the matrix. Undefined: every value of selectedValues counts.
   */
  genannt?: string[];
}

/** One help inside the method; the row's own help carries its basis and source. */
export interface Hilfe {
  id: string;
  name: string;
  /** When the help is no longer needed. */
  abbau: string;
  grundlage?: Grundlage;
  quelle?: string;
  /** 'methode': derived from what this method asks for (methodenHilfen); otherwise a general help of the matrix. */
  bezug?: 'methode';
  /** The teacher's text asks for this kind of help (wuensche.ts). */
  wunsch?: true;
}

export interface MethodAdjustmentConstraints {
  /** Goals and kinds of help the teacher's text asks for or rules out (wunschAusText). */
  wunsch?: Differenzierungswunsch;
  maxTechnik?: string;
  ohneInternet?: boolean;
  ohneKI?: boolean;
  bildungsstufe?: string;
  /** Subject area of the plan; methods marked unsuitable for it are never proposed. */
  fachbereich?: string;
  /** Request of the plan (room, time, devices …); a replacement has to cover its needs in the same frame. */
  anfrage?: MatchRequest;
  /** Number of teachers; with two, both methods may bind a teacher. */
  lehrende?: number;
  /** Fit of a help (matrix measure) to the features of the lesson (hilfePassung); orders helps of equal matrix score. */
  hilfePassung?: (id: string) => number;
}

/** What the subgroup decision reads: the table "Tausch oder Hilfe", the fit rules and the vocabularies. */
export interface TeilgruppenRegelwerk {
  teilgruppen: TeilgruppenRegelsatz;
  regeln: Passungsregel[];
  schemes: Scheme[];
}

export interface MethodAdjustment {
  stepKey: string;
  phaseLabel: string;
  groupId: string;
  groupLabel: string;
  vonKennung: string;
  vonName: string;
  zuKennung: string;
  zuName: string;
  grund: string;
  /** Row of the table "Tausch oder Hilfe" that asks for the swap. */
  merkmal: string;
  grundlage?: Grundlage;
  quelle?: string;
}

export interface SupportProposal {
  stepKey: string;
  groupId: string;
  groupLabel: string;
  antwort: 'hilfe';
  grund: string;
  grundlage?: Grundlage;
  quelle?: string;
  /** The row's own help (E, A, Recht) and measures of the matrix; each says when it is no longer needed. */
  hilfen: Hilfe[];
  /**
   * allgemein: the same for the group in every method (HILFE_ALLGEMEIN); methode: derived from what this method asks
   * for (HILFE_METHODE); gemischt: both kinds, each help says it in `bezug`.
   */
  geltung: HilfenGeltung;
}

export type HilfenGeltung = 'allgemein' | 'methode' | 'gemischt';

/** Whether a list of helps is general, derived from the method, or both. */
export function hilfenGeltung(hilfen: readonly Pick<Hilfe, 'bezug'>[]): HilfenGeltung {
  const methode = hilfen.filter((h) => h.bezug === 'methode').length;
  return methode === 0 ? 'allgemein' : methode === hilfen.length ? 'methode' : 'gemischt';
}

/** Limit of a help derived from the method (M6, Musterszenarien 2026-12-03). */
export const HILFE_METHODE =
  'Hilfe für diese Methode: Die App leitet sie aus dem ab, was die Methode verlangt (Lesen, Schreiben, Gespräch, Plenum, Tafel, Bewegung, Dauer), und aus dem Bedarf der Teilgruppe. Setzung der App, ungeprüft: vor dem Einsatz prüfen, ob sie zur Gruppe passt.';

/**
 * Limit of every help: the helps come from the group's table row and the differentiation matrix and are the same in
 * every method; the method only filters out measures that contradict its social form. Said wherever a help is shown.
 */
export const HILFE_ALLGEMEIN =
  'Allgemeine Hilfe für die Teilgruppe: Sie kommt aus der Binnendifferenzierungsmatrix und ist für jede Methode gleich, nicht für die Methode ausgearbeitet. Geprüft ist nur, dass sie der Sozialform der Methode nicht widerspricht. Vor dem Einsatz an die Methode anpassen oder eine andere Methode wählen.';

/** Subgroups can only be checked when a persona, matrix values or own statements describe their needs. */
export function hasAdjustmentProfile(g: Pick<MethodAdjustmentGroup, 'personaId' | 'selectedValues' | 'ohneSchrift' | 'ohneBewegung'>): boolean {
  return Boolean(g.personaId) || Object.keys(g.selectedValues || {}).length > 0 || Boolean(g.ohneSchrift?.length) || Boolean(g.ohneBewegung);
}

/**
 * Profile of a group for the subgroup decision: persona values below the group's own values. Blocked categories of
 * the persona are dropped here (a persona is no statement of the teacher); blocked categories the group names itself
 * stay and are reported by the decision. Only the group's named values decide (genannt): its own values, or the
 * subset it names; persona values only order the matrix.
 */
export function teilgruppenProfil(g: MethodAdjustmentGroup, t: TeilgruppenRegelsatz): TeilgruppenProfil {
  const persona = Object.fromEntries(
    Object.entries(g.personaId ? getPersonaValues(g.personaId) : {}).filter(([k]) => !t.gesperrt.includes(k))
  );
  const eigene = Object.values(g.selectedValues || {});
  const genannt = g.genannt ? eigene.filter((w) => g.genannt!.includes(w)) : eigene;
  return {
    id: g.id,
    label: g.label,
    selectedValues: { ...persona, ...(g.selectedValues || {}) },
    genannt,
    ...(g.ohneSchrift?.length ? { ohneSchrift: g.ohneSchrift } : {}),
    ...(g.ohneBewegung ? { ohneBewegung: true } : {})
  };
}

/** Matrix result of a group, without the blocked categories of the table. */
export const matrixFuer = (g: MethodAdjustmentGroup, t: TeilgruppenRegelsatz, constraints: MethodAdjustmentConstraints, limit = 10) =>
  scoreDifferentiationMatrix({
    personaId: g.personaId,
    selectedValues: g.selectedValues,
    gesperrt: t.gesperrt,
    maxTechnik: constraints.maxTechnik,
    ohneInternet: constraints.ohneInternet,
    ohneKI: constraints.ohneKI,
    passung: constraints.hilfePassung,
    limit
  });

/** Fields of the plan's request the equivalence check takes: room, time and group size. */
const ANFRAGE_FELDER = ['raum', 'lernort', 'raumBietet', 'fachausstattungArt', 'zeitMin', 'gruppe'] as const;

/**
 * Request the equivalence check reads: the live frame (devices, internet, AI, level, subject area) always wins; the
 * request of step 1 only adds room, time and group size. Without a request no room is named, so an assumed room never
 * excludes a replacement.
 */
export function anfrageAus(constraints: MethodAdjustmentConstraints): MatchRequest {
  const a: MatchRequest = {};
  if (constraints.maxTechnik) a.maxTechnik = constraints.maxTechnik;
  if (constraints.ohneInternet) a.ohneInternet = true;
  if (constraints.ohneKI) a.ohneKI = true;
  if (constraints.bildungsstufe) a.bildungsstufe = constraints.bildungsstufe;
  if (constraints.fachbereich) a.fachbereich = constraints.fachbereich;
  for (const feld of ANFRAGE_FELDER) {
    const v = constraints.anfrage?.[feld];
    if (v != null && v !== '') (a as Record<string, unknown>)[feld] = v;
  }
  return a;
}

/** Social form of a measure that contradicts the interaction of the method (e.g. solo work in a group method). */
export function conflictsWithMethodInteraction(measureId: string, block?: Baustein): boolean {
  if (!block) return false;
  const inter = block.interaktion || [];
  const isSocial = inter.includes('kleingruppe-kooperativ') || inter.includes('partner') || inter.includes('plenum-lehrergeleitet') || inter.includes('plenum-lernendengeleitet');
  const isPureSolo = inter.includes('einzel') && !isSocial;
  if (isSocial && measureId === 'sozialform-einzel') return true;
  if (isPureSolo && (measureId === 'sozialform-gruppe' || measureId === 'sozialform-plenum')) return true;
  if (inter.includes('plenum-lehrergeleitet') && measureId === 'methodik-lernprozess-fachspezifisch') return true;
  return false;
}

/**
 * A parallel method must not ask for more than the method it replaces: no extra devices, internet or AI,
 * no method the subject area rules out, and no fully open method for a group that needs support.
 */
function staysWithinFrame(
  candidate: Baustein,
  current: Baustein,
  needsScaffolding: boolean,
  constraints: MethodAdjustmentConstraints
): boolean {
  if (mehrTechnikAls(candidate, current)) return false;
  if (constraints.fachbereich && (candidate.fachbereichUngeeignet || []).includes(constraints.fachbereich)) return false;
  if (needsScaffolding && !candidate.anleitung.some((a) => a === 'explizit' || a === 'geleitet')) return false;
  return true;
}

export interface GleichwertigerKandidat {
  kennung: string;
  name: string;
  reichweite: string;
  dauerMin: number;
  dauerMax: number;
  grund: string;
}

/** A candidate that fulfils the direction but is not equivalent, with the reasons from istGleichwertig. */
interface Abgelehnt {
  name: string;
  gruende: string[];
}

function pruefeKandidaten(
  allBlocks: Baustein[],
  geplant: Baustein,
  entscheidung: TeilgruppenEntscheidung,
  profil: TeilgruppenProfil,
  matrix: MatrixScoreResult,
  regelsatz: TeilgruppenRegelwerk,
  constraints: MethodAdjustmentConstraints,
  dauerMin: number | undefined,
  regeln: ReturnType<typeof erstelleRegeln>
): { kandidaten: GleichwertigerKandidat[]; abgelehnt: Abgelehnt[] } {
  if (entscheidung.antwort !== 'tausch' || !entscheidung.richtung) return { kandidaten: [], abgelehnt: [] };
  const richtung = entscheidung.richtung;
  const byKennung = new Map(allBlocks.map((b) => [b.kennung, b]));
  const anfrage = anfrageAus(constraints);
  const situation = baueSituation(anfrage, regelsatz);
  const abgelehnt: Abgelehnt[] = [];
  const kandidaten = suggestAlternativeMethodsForGroup(matrix, geplant, allBlocks, allBlocks.length, dauerMin, constraints)
    .map((c) => ({ c, block: byKennung.get(c.kennung) }))
    .filter((x): x is { c: GleichwertigerKandidat; block: Baustein } => Boolean(x.block))
    .filter((x) => staysWithinFrame(x.block, geplant, matrix.didacticProfile.needsScaffolding, constraints))
    .filter((x) => erfuelltRichtung(x.block, richtung))
    .filter((x) => {
      const g = istGleichwertig(x.block, geplant, {
        anfrage,
        situation,
        dauerMin,
        profil,
        lehrende: constraints.lehrende,
        data: regelsatz,
        regeln,
        t: regelsatz.teilgruppen
      });
      if (!g.ok) abgelehnt.push({ name: x.block.name, gruende: g.gruende });
      return g.ok;
    })
    .map((x, i) => ({ ...x, i, fit: scoreMethodForGroup(x.block, matrix).fit }))
    .sort((a, b) => b.fit - a.fit || a.i - b.i)
    .map((x) => x.c);
  return { kandidaten, abgelehnt };
}

/**
 * Parallel methods that may replace the planned one for a subgroup whose answer is the swap: candidates of
 * suggestAlternativeMethodsForGroup that fulfil the direction of the swap row and are equivalent (istGleichwertig).
 * The matrix fit only orders the equivalent candidates. Empty unless the decision is 'tausch'.
 */
export function gleichwertigeKandidaten(
  allBlocks: Baustein[],
  geplant: Baustein,
  entscheidung: TeilgruppenEntscheidung,
  profil: TeilgruppenProfil,
  matrix: MatrixScoreResult,
  regelsatz: TeilgruppenRegelwerk,
  constraints: MethodAdjustmentConstraints = {},
  dauerMin?: number,
  regeln: ReturnType<typeof erstelleRegeln> = erstelleRegeln(regelsatz.regeln)
): GleichwertigerKandidat[] {
  return pruefeKandidaten(allBlocks, geplant, entscheidung, profil, matrix, regelsatz, constraints, dauerMin, regeln).kandidaten;
}

/** Answer of one subgroup for one phase, after the search for a replacement. */
export interface PhasenAntwort {
  stepKey: string;
  groupId: string;
  groupLabel: string;
  /** 'tausch' only with an equivalent replacement (alternativen[0]); otherwise the help stands in for it. */
  antwort: 'passt' | 'hilfe' | 'tausch';
  grund: string;
  merkmal?: string;
  grundlage?: Grundlage;
  quelle?: string;
  hilfen: Hilfe[];
  /** With 'tausch': the help the group gets if the teacher keeps the planned method. */
  sonstHilfen?: Hilfe[];
  /** Equivalent replacements not planned elsewhere and not yet given to the group; the first one is proposed. */
  alternativen: GleichwertigerKandidat[];
}

/** Why no replacement was offered, in plain German and short: at most one rejected candidate with its first reason. */
function keinErsatzGrund(abgelehnt: Abgelehnt[], vergeben: string[], locked: boolean): string {
  if (locked) return 'Kein gleichwertiger Ersatz: Die Phase ist für alle festgelegt, die Methode bleibt.';
  const erster = abgelehnt[0];
  if (erster) {
    // Reasons read "Bereich: Satz."; the sentence alone, without the trailing dot.
    const grund = erster.gruende[0].replace(/^[^:]+:\s*/, '').replace(/\.$/, '');
    return `Kein gleichwertiger Ersatz: ${erster.name} passt nicht, weil: ${grund}.`;
  }
  if (vergeben.length) return `Kein gleichwertiger Ersatz: ${vergeben[0]} steht schon im Ablauf oder ist für die Gruppe vergeben.`;
  return 'Kein gleichwertiger Ersatz: Der Katalog hat keine Methode mit derselben Lernfunktion, die in diese Richtung geht.';
}

/**
 * The one decision path for subgroups (used by the proposals and by adaptScenario): for every group with a profile
 * (not the main group) and every phase with a method, the answer of entscheideTeilgruppe; a swap stands only with an
 * equivalent replacement that is neither planned nor already given to the group. A swap without one, or in a locked
 * phase, falls back to a help in the method (order passt, Hilfe, parallele Methode) and says why.
 */
export function teilgruppenAntworten(
  allBlocks: Baustein[],
  phases: MethodAdjustmentPhase[],
  groups: MethodAdjustmentGroup[],
  constraints: MethodAdjustmentConstraints,
  regelsatz: TeilgruppenRegelwerk
): PhasenAntwort[] {
  const out: PhasenAntwort[] = [];
  const t = regelsatz.teilgruppen;
  const regeln = erstelleRegeln(regelsatz.regeln);
  const planned = new Set(phases.map((p) => p.block?.kennung).filter(Boolean) as string[]);
  const ohne = ausgeschlosseneHilfen(constraints.wunsch);

  for (const g of groups) {
    if (g.isMain || !hasAdjustmentProfile(g)) continue;
    const profil = teilgruppenProfil(g, t);
    const matrix = matrixFuer(g, t, constraints);
    const usedForGroup = new Set<string>();

    for (const p of phases) {
      if (!p.block) continue;
      const e = entscheideTeilgruppe(p.block, profil, t);
      const beleg = {
        ...(e.merkmal ? { merkmal: e.merkmal } : {}),
        ...(e.grundlage ? { grundlage: e.grundlage } : {}),
        ...(e.quelle ? { quelle: e.quelle } : {})
      };
      const basis = { stepKey: p.key, groupId: g.id, groupLabel: g.label, ...beleg };
      if (e.antwort === 'passt') {
        // M6: a high-achieving group the method fits gets a deepening in the same method instead of „wie alle“;
        // a group with little prior knowledge gets a worked example where the learners work on their own.
        const genannt = genannteWerte(profil);
        const vertiefung = methodenHilfen(p.block, genannt.filter((w) => STARKE.includes(w)), p.durationMin, undefined, ohne);
        const stuetze = methodenHilfen(p.block, genannt.filter((w) => SCHWACHE.includes(w)), p.durationMin, undefined, ohne);
        const eigene = vertiefung.length ? vertiefung : stuetze;
        if (eigene.length) {
          const wozu = vertiefung.length ? 'Vertiefung in derselben Methode, damit die Gruppe gefordert bleibt.' : 'Eine Stütze in derselben Methode, damit die Gruppe den Einstieg schafft.';
          out.push({ ...basis, antwort: 'hilfe', grund: `${e.grund} ${wozu}`, hilfen: eigene, alternativen: [] });
          continue;
        }
        out.push({ ...basis, antwort: 'passt', grund: e.grund, hilfen: [], alternativen: [] });
        continue;
      }
      if (e.merkmal === ARBEITET_SCHNELL) {
        // Früh fertig sein kann nur, wer selbst arbeitet; und „mehr Aufgaben“ aus der Matrix wäre das Gegenteil der Zeile.
        const weiter = methodenHilfen(p.block, e.werte || [], p.durationMin, undefined, ohne);
        out.push(
          weiter.length
            ? { ...basis, antwort: 'hilfe', grund: e.grund, hilfen: weiter, alternativen: [] }
            : { ...basis, antwort: 'passt', grund: ohne.size && lernendeArbeiten(p.block) ? 'Weiterführende Aufgaben hast du im Text ausgeschlossen, etwas anderes ist für diese Gruppe nicht hinterlegt.' : 'In dieser Phase gehen alle im selben Takt, das Arbeitstempo spielt keine Rolle.', hilfen: [], alternativen: [] }
        );
        continue;
      }
      const hilfen = hilfenDerEntscheidung(p.block, e, profil, t, constraints, p.durationMin);
      if (e.antwort === 'tausch') {
        const { kandidaten, abgelehnt } = p.locked
          ? { kandidaten: [], abgelehnt: [] }
          : pruefeKandidaten(allBlocks, p.block, e, profil, matrix, regelsatz, constraints, p.durationMin, regeln);
        const frei = kandidaten.filter((c) => !planned.has(c.kennung) && !usedForGroup.has(c.kennung));
        if (frei.length) {
          usedForGroup.add(frei[0].kennung);
          // The helps for keeping the method stay the general ones: the swap is the answer, helps derived from the
          // replaced method would compete with it in the 3.0 check.
          out.push({ ...basis, antwort: 'tausch', grund: e.grund, hilfen: [], sonstHilfen: hilfen.filter((h) => h.bezug !== 'methode'), alternativen: frei.slice(0, 3) });
          continue;
        }
        const vergeben = kandidaten.map((c) => c.name);
        out.push({
          ...basis,
          antwort: 'hilfe',
          grund: `${keinErsatzGrund(abgelehnt, vergeben, Boolean(p.locked))} Die Methode bleibt und bekommt eine Hilfe. ${e.grund}`,
          hilfen,
          alternativen: []
        });
        continue;
      }
      out.push({ ...basis, antwort: 'hilfe', grund: e.grund, hilfen, alternativen: [] });
    }
  }
  if (!constraints.wunsch) return out;
  const blockVon = new Map(phases.map((p) => [p.key, p]));
  const werteVon = new Map(groups.map((g) => [g.id, genannteWerte(teilgruppenProfil(g, t))]));
  return out.map((a) => mitWunsch(a, blockVon.get(a.stepKey)?.block, werteVon.get(a.groupId) ?? [], constraints.wunsch!, t.abbau));
}

/**
 * Proposes parallel methods for learner subgroups where the subgroup decision asks for a swap (the trait's row in
 * teilgruppen.json says swap and the planned method sets off its reason, or a formal need is not covered) and the
 * catalogue holds an equivalent method that fulfils the direction. Deterministic; never changes the method of the
 * main group.
 */
export function proposeMethodAdjustments(
  allBlocks: Baustein[],
  phases: MethodAdjustmentPhase[],
  groups: MethodAdjustmentGroup[],
  constraints: MethodAdjustmentConstraints,
  regelsatz: TeilgruppenRegelwerk,
  antworten: PhasenAntwort[] = teilgruppenAntworten(allBlocks, phases, groups, constraints, regelsatz)
): MethodAdjustment[] {
  const phaseByKey = new Map(phases.map((p) => [p.key, p]));
  const out: MethodAdjustment[] = [];
  for (const a of antworten) {
    const p = phaseByKey.get(a.stepKey);
    const zu = a.alternativen[0];
    if (a.antwort !== 'tausch' || !p?.block || !zu || !a.merkmal) continue;
    out.push({
      stepKey: a.stepKey,
      phaseLabel: p.label || p.block.name,
      groupId: a.groupId,
      groupLabel: a.groupLabel,
      vonKennung: p.block.kennung,
      vonName: p.block.name,
      zuKennung: zu.kennung,
      zuName: zu.name,
      grund: a.grund,
      merkmal: a.merkmal,
      ...(a.grundlage ? { grundlage: a.grundlage } : {}),
      ...(a.quelle ? { quelle: a.quelle } : {})
    });
  }
  return out;
}

const MAX_HILFEN = 3;

/** Values of a high-achieving group (M6: deepening in the same method). */
const STARKE = ['vorwissen-hoch', 'leistungsniveau-hoch'];
/** Zeile der Tabelle für Gruppen, die früh fertig sind. */
const ARBEITET_SCHNELL = 'arbeitet-schnell';
/** Values of a group that lacks the basics for the topic. */
const SCHWACHE = ['vorwissen-gering', 'leistungsniveau-gering'];

/**
 * Matrix measures that say nothing a teacher can prepare for this group (an evaluation rhythm, an intensity, a medium
 * for everyone). They stay in the matrix; the short list of helps leaves them out. Setzung der App.
 */
const UNSPEZIFISCH: ReadonlySet<string> = new Set([
  'unterstuetzungsanpassung-kontinuierlich',
  'unterstuetzungsanpassung-schrittweise',
  'unterstuetzungsanpassung-flexibel',
  'unterstuetzungsintensitaet-basis',
  'unterstuetzungsintensitaet-moderat',
  'unterstuetzungsart-fachlich',
  'komplexitaet-struktur-mittel',
  'medienformate-audiovisuell',
  'medienformate-interaktiv',
  'medienformate-text',
  'lernwerkzeuge-digital'
]);
/** Models and objects to touch are a help of their own only where seeing is the need. */
const NUR_BEI_SEHBEDARF = 'medienformate-haptisch';
/** The need for something concrete is met by the help of the method (modell, bild, bruecke), which names what to do. */
const STATT_ANSCHAUUNG = 'medienformate-visuell';

/** Words of the table rows that name no kind of help (the method itself, hedges). */
const KEINE_HILFE = new Set(['method', 'dersel', 'diesel', 'vorsch', 'belegt', 'grenze', 'dafuer', 'gleich']);
const stems = (text: string) =>
  new Set(
    text
      .toLowerCase()
      .split(/[^a-zäöüß]+/)
      .filter((w) => w.length >= 6)
      .map((w) => w.slice(0, 6))
      .filter((w) => !KEINE_HILFE.has(w))
  );

/** Two helps are variants of each other when the word stems of one are all in the other. */
function aehnlich(a: string, b: string): boolean {
  const x = stems(a);
  const y = stems(b);
  if (!x.size || !y.size) return false;
  return [...x].every((w) => y.has(w)) || [...y].every((w) => x.has(w));
}

/**
 * Helps of the matrix for a group in one method: core measures that fit the interaction of the method, at most three
 * (with `erste`, the row's own help, in front). Order: measures that name what the table row asks for (shared word
 * stems with its `wohin`), then measures of the help areas (the areas teilgruppen.json gives a sentence on when the
 * help ends), then the order of the matrix. A measure whose word stems are all in an already picked help, or the
 * other way round, is left out.
 */
export function hilfenFuer(
  block: Baustein | undefined,
  matrix: MatrixScoreResult,
  t: TeilgruppenRegelsatz,
  wohin?: string,
  erste?: Hilfe,
  ohne: ReadonlySet<string> = new Set()
): Hilfe[] {
  const gesucht = stems(wohin || '');
  const nennt = (name: string) => [...stems(name)].some((w) => gesucht.has(w));
  const bereich = (id: string) => (id in t.abbau && id !== 'sonst' ? 0 : 1);
  const out: Hilfe[] = erste ? [erste] : [];
  const sortiert = matrix.topRecommendations
    .map((m, i) => ({ m, i }))
    .filter(({ m }) => m.relevanz === 'kern' && !ohne.has(m.id) && !UNSPEZIFISCH.has(m.id) && !conflictsWithMethodInteraction(m.id, block))
    .sort((a, b) => Number(nennt(b.m.name)) - Number(nennt(a.m.name)) || bereich(a.m.oberKategorieId) - bereich(b.m.oberKategorieId) || a.i - b.i);
  for (const { m } of sortiert) {
    if (out.length >= MAX_HILFEN) break;
    if (out.some((h) => aehnlich(h.name, m.name))) continue;
    out.push({ id: m.id, name: m.name, abbau: t.abbau[m.oberKategorieId] ?? t.abbau.sonst });
  }
  return out;
}

/**
 * Measures of special-needs support: a help only where a deciding value is a marked special need (the stronger levels
 * of foerderbedarf-*, see STARKER_FOERDERBEDARF), never for e.g. second-language learners, whose language level alone
 * scores them in the matrix, nor for an occasional or slight need.
 */
const NUR_BEI_FOERDERBEDARF: ReadonlySet<string> = new Set([
  'unterstuetzungsintensitaet-intensiv',
  'unterstuetzungsintensitaet-kontinuierlich',
  'lernwerkzeuge-assistiv'
]);

/** Stronger levels of the special-need categories (not occasional, slight, inconspicuous or none). */
const STARKER_FOERDERBEDARF: ReadonlySet<string> = new Set([
  'foerderbedarf-lernen-umfassend',
  'foerderbedarf-sprache-erheblich',
  'foerderbedarf-emotional-sozial-deutlich',
  'foerderbedarf-geistig-deutlich',
  'foerderbedarf-koerperlich-deutlich',
  'foerderbedarf-hoeren-beeintraechtigung',
  'foerderbedarf-hoeren-taub',
  'foerderbedarf-sehen-deutlich',
  'foerderbedarf-autismus-deutlich'
]);

/** Bases whose row sentence names a help the teacher can use as it stands (not U, S or formal). */
const BELEGTE_HILFE: ReadonlySet<Grundlage> = new Set<Grundlage>(['E', 'A', 'Recht']);

/** The row's own help: its `wohin`, with basis and source, when the row rests on evidence, an analogy or law. */
export function zeilenHilfe(e: Pick<TeilgruppenEntscheidung, 'merkmal'>, t: TeilgruppenRegelsatz): Hilfe | undefined {
  const m = e.merkmal && e.merkmal !== 'sonst' ? t.merkmale.find((x) => x.id === e.merkmal) : undefined;
  if (!m || !BELEGTE_HILFE.has(m.grundlage)) return undefined;
  return { id: `teilgruppe:${m.id}`, name: m.wohin, abbau: t.abbau.sonst, grundlage: m.grundlage, ...(m.quelle ? { quelle: m.quelle } : {}) };
}

/**
 * Helps for a decision: the row's own help first (E, A, Recht), then matrix measures scored only with the group's
 * values in the deciding row (for sonst: that one value). Persona values and extras of a preset play no part here.
 */
export function hilfenDerEntscheidung(
  block: Baustein | undefined,
  e: Pick<TeilgruppenEntscheidung, 'merkmal' | 'werte'>,
  profil: Pick<TeilgruppenProfil, 'selectedValues'>,
  t: TeilgruppenRegelsatz,
  constraints: MethodAdjustmentConstraints = {},
  dauerMin?: number
): Hilfe[] {
  const erste = zeilenHilfe(e, t);
  const werte = new Set(e.werte || []);
  // M6 (Musterszenarien 2026-12-03): helps derived from what the method asks for come first.
  // Formal needs (cannot read, write, move) carry no matrix value; their direction counts as a need of its own.
  const formal = { 'kann-nicht-lesen': 'ohne-lesen', 'kann-nicht-schreiben': 'ohne-schreiben', 'kann-sich-nicht-bewegen': 'ohne-bewegung' } as Record<string, string>;
  const richtung = (e.merkmal && (t.merkmale.find((m) => m.id === e.merkmal)?.richtung ?? formal[e.merkmal])) || '';
  const ausgeschlossen = ausgeschlosseneHilfen(constraints.wunsch);
  const eigene = block ? methodenHilfen(block, richtung.startsWith('ohne-') ? [...werte, richtung] : werte, dauerMin, undefined, ausgeschlossen) : [];
  // The row's own help (with its source) stays first; then the helps for this method, then the matrix.
  const mitEigenen = (allgemein: Hilfe[]) => {
    const zeile = erste && allgemein[0]?.id === erste.id ? [allgemein[0]] : [];
    return [...zeile, ...eigene, ...allgemein.slice(zeile.length)].slice(0, Math.max(MAX_HILFEN, zeile.length + eigene.length));
  };
  const selectedValues = Object.fromEntries(Object.entries(profil.selectedValues || {}).filter(([, w]) => werte.has(w)));
  if (!Object.keys(selectedValues).length) return mitEigenen(erste ? [erste] : []);
  const matrix = scoreDifferentiationMatrix({
    selectedValues,
    gesperrt: t.gesperrt,
    maxTechnik: constraints.maxTechnik,
    ohneInternet: constraints.ohneInternet,
    ohneKI: constraints.ohneKI,
    passung: constraints.hilfePassung,
    limit: 50
  });
  const foerderbedarf = [...werte].some((w) => STARKER_FOERDERBEDARF.has(w));
  const ohne = new Set([...ausgeschlossen, ...(foerderbedarf ? [] : NUR_BEI_FOERDERBEDARF)]);
  if (![...werte].some((w) => w.startsWith('foerderbedarf-sehen-'))) ohne.add(NUR_BEI_SEHBEDARF);
  if (werte.has('anschauung-noetig')) ohne.add(STATT_ANSCHAUUNG);
  return mitEigenen(hilfenFuer(block, matrix, t, wohinVon(e, t), erste, ohne));
}

/** The table row's `wohin` behind a decision (for the order of the helps). */
export function wohinVon(e: Pick<TeilgruppenEntscheidung, 'merkmal'>, t: TeilgruppenRegelsatz): string | undefined {
  return e.merkmal === 'sonst' ? t.sonst.wohin : t.merkmale.find((m) => m.id === e.merkmal)?.wohin;
}

/**
 * Inputs proposeSupports needs for the full decision: the answers of teilgruppenAntworten, or the catalogue (and
 * the frame) to compute them. Without the catalogue a swap could not find its replacement.
 */
export type SupportEingaben = { antworten: PhasenAntwort[] } | { allBlocks: Baustein[]; constraints?: MethodAdjustmentConstraints };

/**
 * Helps inside the planned method for subgroups whose answer is 'hilfe' (also where a swap found no equivalent
 * replacement). The method stays; the help is laid on it and names when it is no longer needed. Locked phases get
 * helps as well, since a help does not change the method.
 */
export function proposeSupports(
  phases: MethodAdjustmentPhase[],
  groups: MethodAdjustmentGroup[],
  regelsatz: TeilgruppenRegelwerk,
  eingaben: SupportEingaben
): SupportProposal[] {
  const liste =
    'antworten' in eingaben
      ? eingaben.antworten
      : teilgruppenAntworten(eingaben.allBlocks, phases, groups, eingaben.constraints ?? {}, regelsatz);
  return liste
    .filter((a) => a.antwort === 'hilfe' && a.hilfen.length > 0)
    .map((a) => ({
      stepKey: a.stepKey,
      groupId: a.groupId,
      groupLabel: a.groupLabel,
      antwort: 'hilfe' as const,
      grund: a.grund,
      ...(a.grundlage ? { grundlage: a.grundlage } : {}),
      ...(a.quelle ? { quelle: a.quelle } : {}),
      hilfen: a.hilfen,
      geltung: hilfenGeltung(a.hilfen)
    }));
}

/** Named values of low prior knowledge or performance; a special need in learning counts as well. */
const GERINGE_LEISTUNG = ['vorwissen-gering', 'leistungsniveau-gering', 'foerderbedarf-lernen-leicht', 'foerderbedarf-lernen-umfassend'];

/**
 * Hints on grouping (built-in rules): a subgroup that gets neither a swap nor a help (gruppierung-nur-mit-anpassung),
 * and a group with low prior knowledge or performance in a method that works in cooperative small groups
 * (leistungsschwache-nicht-unter-sich, once per method). Groups that name nothing (only a persona, or only blocked
 * categories, which the blocked note explains) are left out.
 */
export function teilgruppenHinweise(
  phases: MethodAdjustmentPhase[],
  groups: MethodAdjustmentGroup[],
  adjustments: Pick<MethodAdjustment, 'groupId'>[],
  supports: Pick<SupportProposal, 'groupId' | 'hilfen'>[],
  regelsatz: TeilgruppenRegelwerk
): Regelmeldung[] {
  const t = regelsatz.teilgruppen;
  const regeln = erstelleRegeln(regelsatz.regeln);
  const out: Regelmeldung[] = [];
  const kooperativGemeldet = new Set<string>();
  for (const g of groups) {
    if (g.isMain || !hasAdjustmentProfile(g)) continue;
    const { profil } = bereinigeProfil(teilgruppenProfil(g, t), t);
    // Without named values (only a persona, or only blocked traits) and without own statements there is nothing to
    // adapt: no hint. The hint is for groups with named needs that end without swap and without help.
    const nichtsGenannt = !genannteWerte(profil).length && !profil.ohneSchrift?.length && !profil.ohneBewegung;
    if (nichtsGenannt) continue;
    const bekommt = adjustments.some((a) => a.groupId === g.id) || supports.some((s) => s.groupId === g.id && s.hilfen.length > 0);
    if (!bekommt) {
      const r = regeln.regel('gruppierung-nur-mit-anpassung');
      const m = r && regeln.meldung(r.id, undefined, `${g.label}: ${r.text}`);
      if (m) out.push(m);
    }
    if (genannteWerte(profil).some((w) => GERINGE_LEISTUNG.includes(w))) {
      for (const p of phases) {
        if (!p.block || kooperativGemeldet.has(p.block.kennung)) continue;
        if (!(p.block.interaktion || []).includes('kleingruppe-kooperativ')) continue;
        const m = regeln.meldung('leistungsschwache-nicht-unter-sich', p.block);
        if (m) {
          kooperativGemeldet.add(p.block.kennung);
          out.push(m);
        }
      }
    }
  }
  return out;
}

export interface AdditionalPhaseProposal {
  /** 'vorwissen': guided start that activates prior knowledge; 'lernstand': short check at the end. */
  art: 'vorwissen' | 'lernstand';
  position: 'anfang' | 'ende';
  kennung: string;
  name: string;
  dauerMin: number;
  grund: string;
  /** Subgroups the phase is proposed for; it is held with the whole class. */
  groupIds: string[];
  groupLabels: string[];
}

/** Extra phases stay short so the rest of the lesson keeps its time. */
const EXTRA_PHASE_MAX_MIN = 5;

const listLabels = (labels: string[]) =>
  labels.length <= 1 ? labels.join('') : `${labels.slice(0, -1).join(', ')} und ${labels[labels.length - 1]}`;

/**
 * Proposes short additional phases for the whole class where the plan lacks something the subgroups depend on:
 * a clearly guided start that activates prior knowledge (groups that need support) and a short check at the end
 * that shows whether everyone reached the goal. Deterministic; at most one proposal per kind.
 */
export function proposeAdditionalPhases(
  allBlocks: Baustein[],
  phases: MethodAdjustmentPhase[],
  groups: MethodAdjustmentGroup[],
  constraints: MethodAdjustmentConstraints = {}
): AdditionalPhaseProposal[] {
  const profiled = groups
    .filter((g) => !g.isMain && hasAdjustmentProfile(g))
    .map((g) => ({
      g,
      matrix: scoreDifferentiationMatrix({
        personaId: g.personaId,
        selectedValues: g.selectedValues,
        maxTechnik: constraints.maxTechnik,
        ohneInternet: constraints.ohneInternet,
        ohneKI: constraints.ohneKI,
        passung: constraints.hilfePassung,
        limit: 10
      })
    }));
  if (!profiled.length) return [];

  const plannedBlocks = phases.map((p) => p.block).filter((b): b is Baustein => Boolean(b));
  const used = new Set(plannedBlocks.map((b) => b.kennung));
  const maxTech = Math.min(1, constraints.maxTechnik ? (TECH_RANK[constraints.maxTechnik] ?? 1) : 1);

  const inFrame = (b: Baustein) =>
    istMethode(b) &&
    b.dauerMin <= EXTRA_PHASE_MAX_MIN &&
    b.anleitung.includes('explizit') &&
    (TECH_RANK[b.technik] ?? 0) <= maxTech &&
    !b.internet &&
    !setztKiEin(b) &&
    !b.komposit &&
    !(b.slot || []).length &&
    !(constraints.fachbereich && (b.fachbereichUngeeignet || []).includes(constraints.fachbereich)) &&
    !(constraints.bildungsstufe && (b.ungeeignetBeiStufe || []).includes(constraints.bildungsstufe)) &&
    // Movement and play methods only fit where the subject calls for them.
    !(b.aufgabe || []).includes('psychomotorik') &&
    !(b.ansatz || []).includes('spiel-simulation');

  const pick = (candidates: Baustein[], forGroups: typeof profiled): Baustein | undefined =>
    candidates
      .filter((b) => !used.has(b.kennung) && inFrame(b))
      .map((b) => ({ b, fit: forGroups.reduce((sum, x) => sum + scoreMethodForGroup(b, x.matrix).fit, 0) }))
      .sort(
        (a, b) =>
          b.fit - a.fit ||
          Number(b.b.status === 'kuratiert') - Number(a.b.status === 'kuratiert') ||
          a.b.dauerMin - b.b.dauerMin ||
          a.b.kennung.localeCompare(b.b.kennung)
      )[0]?.b;

  const out: AdditionalPhaseProposal[] = [];
  const add = (art: AdditionalPhaseProposal['art'], b: Baustein, forGroups: typeof profiled, grund: (labels: string, min: number) => string) => {
    used.add(b.kennung);
    const dauerMin = Math.min(Math.max(EXTRA_PHASE_MAX_MIN, b.dauerMin), b.dauerMax);
    out.push({
      art,
      position: art === 'vorwissen' ? 'anfang' : 'ende',
      kennung: b.kennung,
      name: b.name,
      dauerMin,
      grund: grund(listLabels(forGroups.map((x) => x.g.label)), dauerMin),
      groupIds: forGroups.map((x) => x.g.id),
      groupLabels: forGroups.map((x) => x.g.label)
    });
  };

  // 1. Guided start: groups that need support depend on prior knowledge being made explicit first.
  const needSupport = profiled.filter((x) => x.matrix.didacticProfile.needsScaffolding);
  // Such a start activates prior knowledge and shows it: learners answer, the teacher sees where they stand.
  const showsPriorKnowledge = (b: Baustein) =>
    (b.nachbedingung || []).includes('vorwissen-aktiviert') && b.lernfunktion.includes('diagnose') && ['orientierung', 'diagnose'].includes(b.lernfunktion[0]);
  const hasGuidedStart = plannedBlocks.some((b) => b.anleitung.includes('explizit') && showsPriorKnowledge(b));
  if (needSupport.length && !hasGuidedStart) {
    const b = pick(allBlocks.filter(showsPriorKnowledge), needSupport);
    if (b) {
      add('vorwissen', b, needSupport, (labels) => `${labels}: Ein klar angeleiteter Einstieg klärt vorab für alle, was schon bekannt ist und worauf die Stunde aufbaut.`);
    }
  }

  // 2. Check at the end: with subgroups in the room the plan should show whether everyone reached the goal.
  // Methods made for the start of a lesson (entry ticket, daily review) are no check at its end.
  const checksGoal = (b: Baustein) =>
    (b.nachbedingung || []).includes('lernstand-diagnostiziert') && !(b.nachbedingung || []).includes('vorwissen-aktiviert');
  if (!plannedBlocks.some(checksGoal)) {
    const b = pick(
      allBlocks.filter((x) => checksGoal(x) && x.lernfunktion[0] === 'diagnose'),
      profiled
    );
    if (b) {
      add('lernstand', b, profiled, (labels, min) => `Bisher zeigt der Ablauf am Ende nicht, ob auch ${labels} das Ziel erreicht haben. Das wird hier in ${min} Minuten für alle sichtbar.`);
    }
  }
  return out;
}
