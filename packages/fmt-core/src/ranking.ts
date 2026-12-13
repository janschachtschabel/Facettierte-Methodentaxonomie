/**
 * Candidate ranking for the matcher: hard tiers first, then a weighted soft score,
 * then a topic-seeded order among candidates that are practically equivalent.
 * Everything here is pure and deterministic.
 */

export interface SoftScoreParts {
  /** Requested ansatz is not among the method's approaches. */
  ansatzMiss: boolean;
  /** Number of requested soft facets (anleitung, interaktion, engagement, reichweite …) the method misses. */
  softFilterMisses: number;
  /** How often the same kind of method is already in the sequence. */
  variety: number;
  /** Minutes by which the method's minimum duration exceeds the phase budget (0 when it fits). */
  overBudgetMin: number;
  /** Minutes by which the method's maximum duration stays below the phase budget (0 when it can fill the phase). */
  underBudgetMin?: number;
  /** Method needs internet, AI or one device per learner although the request says nothing about equipment. */
  techUnasked: boolean;
  /** Text relevance 0..1 (1 = method text matches the request well). */
  textRelevance: number;
  evidence: 'A' | 'B' | 'C' | null;
  draft: boolean;
  /** Position of the method's primary function among the wanted functions (0 = first / not applicable). */
  functionPosition: number;
  vorbereitungMin: number;
  /** Fit to the requested subject area: at home there, neutral (no area asked or method is cross-subject), or foreign. */
  fachbereich?: 'passt' | 'neutral' | 'fremd';
  /** The request names this method. */
  mentioned: boolean;
  /**
   * The room offers something a classroom does not (a gym's movement area, a lab's equipment, a place outside), and the
   * method needs none of it: in a main step or in a framing step.
   */
  raumUngenutzt?: 'haupt' | 'rand';
  /** A main step in such a room, and the method neither carries psychomotorik nor works enactively (kept rest of praxisFremd). */
  ohnePraxisImHauptschritt?: boolean;
  /**
   * The method carries an accompanying goal of the request (Paket D). Its weight is smaller than the equivalence
   * tolerance, so it only reorders methods that are nearly equivalent and never chooses the chain.
   */
  begleitziel?: boolean;
  /** Place in an outside order (1 = first, 0 = not listed). */
  bevorzugt?: number;
  /** Method is an occasion-bound specialist format without a matching trigger/mention/approach in the request. */
  spezialisiertOhneAnlass?: boolean;
  /**
   * Schrittpassung (2026-12-12): the chain step asks for learning actions and the method's core actions
   * (Baustein.handlung) share none of them. 'neben': only a side action of the method fits; 'fremd': none fits.
   */
  handlungFremd?: 'neben' | 'fremd';
  /** The step names task types (Leisen) and the method serves none of them. */
  aufgabentypFremd?: boolean;
  /** Combined soft adjustment from extended taxonomy facets (weltbezug, repraesentation, feedback, steuerung, sequenz, rolle, aufgabe AFB/context). Negative = better fit. */
  taxonomiePassung?: number;
}

export type SoftWeights = {
  ansatzMiss: number;
  softFilterMiss: number;
  variety: number;
  overBudgetPer5Min: number;
  overBudgetMax: number;
  underBudgetPer10Min: number;
  underBudgetMax: number;
  techUnasked: number;
  textDistance: number;
  evidence: { A: number; B: number; C: number; none: number };
  draft: number;
  functionPosition: number;
  vorbereitungPerMin: number;
  fachbereichPasst: number;
  fachbereichFremd: number;
  mentioned: number;
  raumUngenutztHaupt: number;
  raumUngenutztRand: number;
  ohnePraxisImHauptschritt: number;
  begleitziel: number;
  bevorzugt: number;
  spezialisiertOhneAnlass: number;
  handlungFremd: number;
  aufgabentypFremd: number;
  taxonomiePassungScale: number;
};

export const SOFT_WEIGHTS: SoftWeights = {
  ansatzMiss: 3,
  softFilterMiss: 2,
  variety: 2,
  overBudgetPer5Min: 1,
  overBudgetMax: 4,
  underBudgetPer10Min: 1,
  underBudgetMax: 3,
  techUnasked: 3,
  textDistance: 1.5,
  evidence: { A: 0, B: 0.5, C: 1, none: 1.5 },
  draft: 1.2,
  functionPosition: 0.3,
  vorbereitungPerMin: 0.005,
  fachbereichPasst: -1.5,
  fachbereichFremd: 5,
  mentioned: -10,
  raumUngenutztHaupt: 4,
  raumUngenutztRand: 1.5,
  ohnePraxisImHauptschritt: 2.5,
  begleitziel: -0.5,
  bevorzugt: -5,
  spezialisiertOhneAnlass: 4.0,
  // Schrittpassung (2026-12-12), kalibriert am Phasenurteil (Stufen 1,5/2,5/5): 5 gewann knapp. A penalty for social
  // forms, tools and aids in work steps lost in the blind judgement (Partnerarbeit as securing step was judged fitting).
  handlungFremd: 5,
  aufgabentypFremd: 3,
  taxonomiePassungScale: 1
};

/**
 * Evidence grade as it counts for ranking: a grade A that is only derived from the underlying principle, or that
 * stems from whole programmes rather than the single phase, counts like B. The displayed grade stays unchanged.
 */
export function rankingGrade(
  entries: Array<{ grad: 'A' | 'B' | 'C'; evidenzBezug?: 'methode' | 'prinzip' | 'programm' }> | undefined
): 'A' | 'B' | 'C' | null {
  const abgeleitet = (b?: string) => b === 'prinzip' || b === 'programm';
  const grades = (entries || []).map((e) => (e.grad === 'A' && abgeleitet(e.evidenzBezug) ? 'B' : e.grad));
  return (['A', 'B', 'C'] as const).find((g) => grades.includes(g)) || null;
}

/** Candidates within this distance of the best soft score count as equivalent (calibrated on Stage 2 Method Gold: +3.5 Pp Exact-1, 95% CI [+0.8, +6.2] Pp). */
export const EQUIVALENCE_TOLERANCE = 0.25;

export interface SoftScoreTrace {
  gesamt: number;
  beitraege: {
    ansatzMiss: number;
    softFilterMisses: number;
    variety: number;
    overBudget: number;
    underBudget: number;
    techUnasked: number;
    textDistance: number;
    evidence: number;
    draft: number;
    functionPosition: number;
    vorbereitung: number;
    fachbereich: number;
    mentioned: number;
    raumUngenutzt: number;
    ohnePraxisImHauptschritt: number;
    begleitziel: number;
    bevorzugt: number;
    spezialisiertOhneAnlass: number;
    handlungFremd: number;
    aufgabentypFremd: number;
    taxonomiePassung: number;
  };
}

/** Transparent breakdown of softScore() into individual, inspectable contributions (lower is better). */
export function explainSoftScore(p: SoftScoreParts, overrides?: Partial<SoftWeights>): SoftScoreTrace {
  const w: SoftWeights = overrides
    ? { ...SOFT_WEIGHTS, ...overrides, evidence: overrides.evidence ? { ...SOFT_WEIGHTS.evidence, ...overrides.evidence } : SOFT_WEIGHTS.evidence }
    : SOFT_WEIGHTS;
  const beitraege: SoftScoreTrace['beitraege'] = {
    ansatzMiss: p.ansatzMiss ? w.ansatzMiss : 0,
    softFilterMisses: p.softFilterMisses * w.softFilterMiss,
    variety: p.variety * w.variety,
    overBudget: Math.min(w.overBudgetMax, Math.ceil(Math.max(0, p.overBudgetMin) / 5) * w.overBudgetPer5Min),
    underBudget: Math.min(w.underBudgetMax, Math.floor(Math.max(0, p.underBudgetMin ?? 0) / 10) * w.underBudgetPer10Min),
    techUnasked: p.techUnasked ? w.techUnasked : 0,
    textDistance: (1 - Math.max(0, Math.min(1, p.textRelevance))) * w.textDistance,
    evidence: w.evidence[p.evidence ?? 'none'],
    draft: p.draft ? w.draft : 0,
    functionPosition: p.functionPosition * w.functionPosition,
    vorbereitung: Math.min(60, Math.max(0, p.vorbereitungMin)) * w.vorbereitungPerMin,
    fachbereich: p.fachbereich === 'passt' ? w.fachbereichPasst : p.fachbereich === 'fremd' ? w.fachbereichFremd : 0,
    mentioned: p.mentioned ? w.mentioned : 0,
    raumUngenutzt: p.raumUngenutzt === 'haupt' ? w.raumUngenutztHaupt : p.raumUngenutzt === 'rand' ? w.raumUngenutztRand : 0,
    ohnePraxisImHauptschritt: p.ohnePraxisImHauptschritt ? w.ohnePraxisImHauptschritt : 0,
    begleitziel: p.begleitziel ? w.begleitziel : 0,
    bevorzugt: (p.bevorzugt ?? 0) * w.bevorzugt,
    spezialisiertOhneAnlass: p.spezialisiertOhneAnlass ? w.spezialisiertOhneAnlass : 0,
    handlungFremd: p.handlungFremd === 'fremd' ? w.handlungFremd : p.handlungFremd === 'neben' ? w.handlungFremd / 2 : 0,
    aufgabentypFremd: p.aufgabentypFremd ? w.aufgabentypFremd : 0,
    taxonomiePassung: (p.taxonomiePassung ?? 0) * w.taxonomiePassungScale
  };
  const gesamt = Object.values(beitraege).reduce((sum, v) => sum + v, 0);
  return { gesamt, beitraege };
}

/** Lower is better. */
export function softScore(p: SoftScoreParts, overrides?: Partial<SoftWeights>): number {
  return explainSoftScore(p, overrides).gesamt;
}

/** 32-bit FNV-1a mapped to [0, 1). Stable across platforms and runs. */
export function stableHash(seed: string, id: string): number {
  let h = 0x811c9dc5;
  const s = `${seed}\u0000${id}`;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  // Final avalanche so that similar ids do not end up next to each other.
  h ^= h >>> 15;
  h = Math.imul(h, 0x2c1b3c6d);
  h ^= h >>> 12;
  return (h >>> 0) / 0x100000000;
}

export interface Rankable<T> {
  item: T;
  id: string;
  hard: number[];
  soft: number;
  /**
   * Carries an accompanying goal: `soft` includes SOFT_WEIGHTS.begleitziel. Membership in the equivalent group is
   * decided without it; inside the group such candidates come first. Hard tiers and scores outside the group still rule.
   */
  vorn?: boolean;
}

const compareHard = (a: number[], b: number[]) => {
  for (let i = 0; i < Math.max(a.length, b.length); i++) {
    const d = (a[i] ?? 0) - (b[i] ?? 0);
    if (d) return d;
  }
  return 0;
};

/**
 * Orders candidates: hard tiers ascending; inside the best hard tier, all candidates whose soft score is
 * within `tolerance` of the best are ordered by a hash of (seed, variante, id) – so a different topic or a
 * different `variante` yields a different but equally suitable pick; candidates marked `vorn` lead that group (the
 * hash still orders them among themselves). Everything else follows by soft score.
 * `tolerance: 0` gives a plain best-first list (used for single-phase proposals).
 */
export function pickOrder<T>(items: Array<Rankable<T>>, seed: string, variante = 0, tolerance = EQUIVALENCE_TOLERANCE): T[] {
  const key = `${seed}#${variante}`;
  const plain = (a: Rankable<T>, b: Rankable<T>) =>
    compareHard(a.hard, b.hard) || a.soft - b.soft || stableHash(key, a.id) - stableHash(key, b.id) || a.id.localeCompare(b.id);
  const sorted = [...items].sort(plain);
  if (!sorted.length || tolerance <= 0) return sorted.map((x) => x.item);
  // Who is equivalent is decided without the accompanying-goal weight, so a goal only acts inside the tolerance
  // (spec: "Ein Begleitziel wirkt nur innerhalb der Toleranz"); `vorn` marks a soft score that includes that weight.
  const ohneBegleitziel = (x: Rankable<T>) => (x.vorn ? x.soft - SOFT_WEIGHTS.begleitziel : x.soft);
  const tier = sorted.filter((x) => compareHard(x.hard, sorted[0].hard) === 0);
  const bestBase = Math.min(...tier.map(ohneBegleitziel));
  const equivalent = tier.filter((x) => ohneBegleitziel(x) <= bestBase + tolerance);
  const rest = sorted.filter((x) => !equivalent.includes(x));
  equivalent.sort(
    (a, b) => Number(Boolean(b.vorn)) - Number(Boolean(a.vorn)) || stableHash(key, a.id) - stableHash(key, b.id) || a.id.localeCompare(b.id)
  );
  return [...equivalent, ...rest].map((x) => x.item);
}
