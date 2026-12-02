/**
 * Prüfer FMT 3.0: Portierung des begrenzten, deterministischen Vertragsprüfers (Referenz checker.py aus
 * FMT 0.6-feedback). Er prüft eine ausdrückliche operative Projektion; fehlendes Wissen ist nie „falsch“.
 * Keine Netz- oder Modellaufrufe, keine stille Änderung einer Anfrage.
 */
import { pyGleich, pyRepr, pyVergleich } from './pythonform.js';

export const PRUEFER_VERSION = '3.0.0';
const STATES = new Set(['known', 'unknown', 'conflicting', 'not_applicable']);
const TRUSTED = new Set(['reviewed', 'user_stated']);
const OPS = new Set(['eq', 'ne', 'contains', 'not_contains', 'in', 'not_in', 'ge', 'le']);
/** Projektionsschlüssel (keine neuen F-Merkmale) und ihre Werttypen. */
export const KEYS: Record<string, string> = {
  // Zugriff nur über hatKey(): geerbte Namen wie toString sind keine Prüfschlüssel.
  actions: 'actions', participants: 'positive_integer',
  devices: 'nonnegative_integer', network: 'boolean',
  available_time_seconds: 'positive_number',
  ai_use: 'boolean', duration_seconds: 'nonnegative_number',
  spatial_participation: 'string', temporal_participation: 'string',
  grouping: 'strings', language_tags: 'strings',
  license_identifiers: 'strings', accessibility_features: 'strings',
  evidence_attribution: 'strings', evidence_channels: 'strings',
  material_types: 'strings', resource_capabilities: 'strings',
  individual_evidence: 'boolean', choice_options: 'strings',
  education_context: 'string', subject: 'string',
  allowed_contexts: 'strings', excluded_contexts: 'strings',
  policy_authorized: 'boolean', safety_cleared: 'boolean',
  supports_reading: 'boolean', supports_writing: 'boolean',
  supports_hearing: 'boolean', supports_movement: 'boolean',
  scope_complete: 'boolean', equipment_places: 'nonnegative_integer',
  supervisors: 'nonnegative_integer', prior_knowledge: 'string',
  guidance: 'string', criteria: 'strings', methods: 'strings'
};
const hatKey = (k: unknown): k is string => typeof k === 'string' && Object.hasOwn(KEYS, k);
const SCOPE_KEYS = new Set([
  'activity_ref', 'participant_set_ref', 'time_window_ref', 'material_ref', 'path_ref', 'location_ref',
  'plan_ref', 'plan_revision', 'pattern_ref', 'variant_ref', 'pattern_occurrence_ref',
  'performance_ref', 'goal_ref', 'actor_ref', 'scope_ref', 'assessment_process'
]);

export type Kraft = 'hard' | 'soft' | 'unresolved' | 'context';
export type Ergebnis = 'pass' | 'fail' | 'unknown' | 'not_checked';
export type Status = 'feasible' | 'conditional' | 'unknown' | 'not_checked' | 'infeasible';
export type Geltung = Record<string, string>;

export interface Fakt {
  key: string;
  value: unknown;
  scope: Geltung;
  state: string;
  review: string;
  source_refs: string[];
  coverage: string;
  reason?: string;
}

export interface Anforderung {
  id: string;
  key: string;
  operator: string;
  expected: unknown;
  force: Kraft;
  scope: Geltung;
  subject: 'candidate' | 'context';
  source_refs: string[];
  description?: string;
}

export interface Befund {
  requirement_id: string;
  key: string;
  force: Kraft;
  scope: Geltung;
  source_refs: string[];
  fact_source_refs: string[];
  result: Ergebnis;
  reason: string;
  origin?: 'request' | 'catalog' | 'system';
}

export interface Kandidat {
  variant_id: string;
  pattern_id: string;
  label: string;
  granularity: string;
  facts: Fakt[];
  requirements: Anforderung[];
  coverage: Fakt;
  source_refs: string[];
}

export interface PrueferAnfrage {
  id: string;
  version: string;
  source_refs: string[];
  requirements: Anforderung[];
  facts: Fakt[];
  original_input?: unknown;
  projection_receipt?: unknown;
}

export interface Kandidatenergebnis {
  variant_id: string;
  pattern_id: string;
  label: string;
  status: Status;
  claim_scope: string;
  full_plan_validated: false;
  learning_effectiveness_validated: false;
  requirement_results: Befund[];
  coverage: Record<Ergebnis, number>;
  soft_preferences_met: number;
  open_requirements: string[];
}

export interface Prueferergebnis {
  version: string;
  input_status: 'valid' | 'invalid';
  errors: string[];
  candidates: Kandidatenergebnis[];
  ranking_policy?: string;
  no_candidates?: boolean;
  full_plan_validated: false;
}

// ------------------------------------------------------------------ Sprachkennungen (standards.language_tag, nur Wohlgeformtheit)
const GRANDFATHERED = new Set(
  `en-GB-oed i-ami i-bnn i-default i-enochian i-hak i-klingon i-lux i-mingo
i-navajo i-pwn i-tao i-tay i-tsu sgn-BE-FR sgn-BE-NL sgn-CH-DE
art-lojban cel-gaulish no-bok no-nyn zh-guoyu zh-hakka zh-min zh-min-nan zh-xiang`
    .toLowerCase()
    .split(/\s+/)
);

export function sprachkennungWohlgeformt(tag: unknown): boolean {
  if (typeof tag !== 'string' || !/^[A-Za-z0-9]+(?:-[A-Za-z0-9]+)*$/.test(tag)) return false;
  const lower = tag.toLowerCase();
  if (GRANDFATHERED.has(lower)) return true;
  const parts = lower.split('-');
  if (parts.some((x) => x.length > 8)) return false;
  const alpha = (x: string) => /^[a-z]+$/.test(x);
  const digit = (x: string) => /^[0-9]+$/.test(x);
  if (parts[0] === 'x') return parts.length >= 2;
  const primary = parts[0];
  if (!alpha(primary) || primary.length < 2 || primary.length > 8) return false;
  let i = 1;
  if (primary.length <= 3) {
    let count = 0;
    while (i < parts.length && parts[i].length === 3 && alpha(parts[i]) && count < 3) {
      i++;
      count++;
    }
  }
  if (i < parts.length && parts[i].length === 4 && alpha(parts[i])) i++;
  if (i < parts.length && ((parts[i].length === 2 && alpha(parts[i])) || (parts[i].length === 3 && digit(parts[i])))) i++;
  const variants = new Set<string>();
  while (i < parts.length && ((parts[i].length >= 5 && parts[i].length <= 8) || (parts[i].length === 4 && /^[0-9]/.test(parts[i])))) {
    if (variants.has(parts[i])) return false;
    variants.add(parts[i]);
    i++;
  }
  const singletons = new Set<string>();
  while (i < parts.length && parts[i].length === 1 && parts[i] !== 'x') {
    if (singletons.has(parts[i])) return false;
    singletons.add(parts[i]);
    i++;
    const start = i;
    while (i < parts.length && parts[i].length >= 2 && parts[i].length <= 8) i++;
    if (start === i) return false;
  }
  if (i < parts.length && parts[i] === 'x') {
    i++;
    if (i === parts.length) return false;
    i = parts.length;
  }
  return i === parts.length;
}

// ------------------------------------------------------------------ Eingabeprüfung
const istObjekt = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);
const istInt = (v: unknown): v is number => typeof v === 'number' && Number.isInteger(v);
const istZahl = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v);

function endlich(v: unknown): boolean {
  if (typeof v === 'number') return Number.isFinite(v);
  if (Array.isArray(v)) return v.every(endlich);
  if (istObjekt(v)) return Object.values(v).every(endlich);
  return true;
}

function gueltigerWert(key: unknown, v: unknown): boolean {
  if (typeof key !== 'string') return false;
  const t = hatKey(key) ? KEYS[key] : undefined;
  if (t === undefined) return true; // mitgeführte Erweiterung, nie als bekannte Prüfung ausgeführt
  switch (t) {
    case 'boolean':
      return typeof v === 'boolean';
    case 'positive_integer':
      return istInt(v) && v > 0;
    case 'nonnegative_integer':
      return istInt(v) && v >= 0;
    case 'nonnegative_number':
      return istZahl(v) && v >= 0;
    case 'positive_number':
      return istZahl(v) && v > 0;
    case 'string':
      return typeof v === 'string' && v.trim() !== '';
    case 'strings': {
      const ok = Array.isArray(v) && v.every((x) => typeof x === 'string' && x.trim() !== '') && new Set(v).size === v.length;
      return ok && (key !== 'language_tags' || (v as string[]).every(sprachkennungWohlgeformt));
    }
    case 'actions':
      return (
        Array.isArray(v) &&
        v.every(
          (x) =>
            istObjekt(x) &&
            Object.keys(x).length === 3 &&
            ['actor', 'action', 'object'].every((k) => k in x) &&
            Object.values(x).every((y) => typeof y === 'string' && y.trim() !== '')
        )
      );
    default:
      return false;
  }
}

function gueltigeGeltung(scope: unknown): boolean {
  return istObjekt(scope) && Object.entries(scope).every(([k, v]) => SCOPE_KEYS.has(k) && typeof v === 'string' && v.trim() !== '');
}

function gueltigeQuellen(refs: unknown): boolean {
  return Array.isArray(refs) && refs.length > 0 && refs.every((x) => typeof x === 'string' && x.trim() !== '');
}

/** Python str(sorted(liste)) für Meldungen. */
const listeText = (xs: string[]) => pyRepr([...xs].sort(pyVergleich));

function pruefeEingabeIntern(request: unknown, catalog: unknown): string[] {
  const errors: string[] = [];
  if (!endlich([request, catalog])) return ['input: non-finite numeric value'];
  if (!istObjekt(request) || !Array.isArray(catalog)) return ['request must be object and catalog must be array'];
  const allowedR = new Set(['id', 'version', 'requirements', 'facts', 'source_refs', 'original_input', 'projection_receipt']);
  const fremd = Object.keys(request).filter((k) => !allowedR.has(k));
  if (fremd.length) errors.push('request: unknown top-level properties ' + listeText(fremd));
  if (typeof request.id !== 'string' || !request.id) errors.push('request.id required');
  if (request.version !== PRUEFER_VERSION) errors.push('request.version must be ' + PRUEFER_VERSION);
  if (!gueltigeQuellen(request.source_refs)) errors.push('request.source_refs required');

  const fact = (f: unknown, pfad: string, requireKey = true) => {
    if (!istObjekt(f)) {
      errors.push(pfad + ': fact must be object');
      return;
    }
    const allowed = new Set(['key', 'scope', 'state', 'value', 'review', 'source_refs', 'coverage', 'reason']);
    if (Object.keys(f).some((k) => !allowed.has(k))) errors.push(pfad + ': unknown fact properties');
    if (requireKey && typeof f.key !== 'string') errors.push(pfad + ': key required');
    if (!STATES.has(f.state as string)) errors.push(pfad + ': invalid state');
    if (!gueltigeGeltung(f.scope)) errors.push(pfad + ': explicit scope required');
    if (!(TRUSTED.has(f.review as string) || f.review === 'unreviewed')) errors.push(pfad + ': review required');
    if (!gueltigeQuellen(f.source_refs)) errors.push(pfad + ': source_refs required');
    if (f.coverage !== 'complete' && f.coverage !== 'partial') errors.push(pfad + ': coverage required');
    if (f.state === 'known') {
      if (!('value' in f) || !gueltigerWert(f.key, f.value)) errors.push(pfad + ': invalid known value for ' + (typeof f.key === 'string' ? f.key : String(f.key)));
    } else if (f.value !== null && f.value !== undefined) {
      errors.push(pfad + ': non-known fact must not assert a value');
    }
  };

  const requirement = (r: unknown, pfad: string) => {
    if (!istObjekt(r)) {
      errors.push(pfad + ': requirement must be object');
      return;
    }
    const allowed = new Set(['id', 'subject', 'key', 'operator', 'expected', 'force', 'scope', 'source_refs', 'description']);
    if (Object.keys(r).some((k) => !allowed.has(k))) errors.push(pfad + ': unknown requirement properties');
    if (typeof r.id !== 'string' || !r.id) errors.push(pfad + ': id required');
    if (r.subject !== 'candidate' && r.subject !== 'context') errors.push(pfad + ': subject must be candidate or context');
    if (typeof r.key !== 'string' || !('expected' in r)) errors.push(pfad + ': key and expected required');
    if (!OPS.has(r.operator as string)) errors.push(pfad + ': unsupported comparison operator');
    if (!['hard', 'soft', 'unresolved', 'context'].includes(r.force as string)) errors.push(pfad + ': explicit force required');
    if (!gueltigeGeltung(r.scope) || !gueltigeQuellen(r.source_refs)) errors.push(pfad + ': scope and source_refs required');
    const k = r.key as string;
    const op = r.operator;
    const v = r.expected;
    if (typeof k === 'string' && hatKey(k)) {
      let good: boolean;
      if (op === 'contains' || op === 'not_contains') good = (KEYS[k] === 'strings' || KEYS[k] === 'actions') && gueltigerWert(k, [v]);
      else if (op === 'in' || op === 'not_in') good = Array.isArray(v) && v.length > 0 && v.every((x) => gueltigerWert(k, x));
      else if (op === 'ge' || op === 'le')
        good = ['positive_integer', 'nonnegative_integer', 'nonnegative_number', 'positive_number'].includes(KEYS[k]) && gueltigerWert(k, v);
      else good = gueltigerWert(k, v);
      if (!good) errors.push(pfad + ': expected value/operator incompatible with ' + k);
    }
  };

  for (const fld of ['requirements', 'facts']) if (!Array.isArray(request[fld])) errors.push('request.' + fld + ' must be array');
  const rr = Array.isArray(request.requirements) ? request.requirements : [];
  rr.forEach((r, i) => requirement(r, `request.requirements[${i}]`));
  (Array.isArray(request.facts) ? request.facts : []).forEach((f, i) => fact(f, `request.facts[${i}]`));
  const ids = rr.filter((r) => istObjekt(r) && typeof r.id === 'string').map((r) => (r as { id: string }).id);
  if (new Set(ids).size !== ids.length) errors.push('request: duplicate requirement id');
  const candidateIds: string[] = [];
  catalog.forEach((c, i) => {
    const pfad = `catalog[${i}]`;
    if (!istObjekt(c)) {
      errors.push(pfad + ': candidate must be object');
      return;
    }
    const allowed = new Set(['variant_id', 'pattern_id', 'label', 'granularity', 'facts', 'requirements', 'coverage', 'source_refs']);
    if (Object.keys(c).some((k) => !allowed.has(k))) errors.push(pfad + ': unknown candidate properties');
    for (const fld of ['variant_id', 'pattern_id', 'label']) if (typeof c[fld] !== 'string' || !c[fld]) errors.push(pfad + ': ' + fld + ' required');
    if (typeof c.variant_id === 'string') candidateIds.push(c.variant_id);
    if (!['activity', 'sequence', 'programme', 'institution'].includes(c.granularity as string)) errors.push(pfad + ': granularity required');
    if (!gueltigeQuellen(c.source_refs)) errors.push(pfad + ': source_refs required');
    for (const fld of ['facts', 'requirements']) if (!Array.isArray(c[fld])) errors.push(pfad + ': ' + fld + ' must be array');
    (Array.isArray(c.facts) ? c.facts : []).forEach((f, j) => fact(f, pfad + `.facts[${j}]`));
    (Array.isArray(c.requirements) ? c.requirements : []).forEach((r, j) => requirement(r, pfad + `.requirements[${j}]`));
    const cr = Array.isArray(c.requirements) ? c.requirements : [];
    const cids = cr.filter((r) => istObjekt(r) && typeof r.id === 'string').map((r) => (r as { id: string }).id);
    if (new Set(cids).size !== cids.length) errors.push(pfad + ': duplicate candidate requirement id');
    fact(c.coverage, pfad + '.coverage');
    if (istObjekt(c.coverage) && c.coverage.key !== 'scope_complete') errors.push(pfad + ': coverage must describe scope_complete');
  });
  if (new Set(candidateIds).size !== candidateIds.length) errors.push('catalog: duplicate variant_id');
  return errors;
}

/** Eingabeprüfung des Prüfers: liefert Fehler; macht nie aus true eine Anzahl, aus 0 „fehlt“ oder aus NaN Daten. */
export function validateInput(request: unknown, catalog: unknown): string[] {
  try {
    return pruefeEingabeIntern(request, catalog);
  } catch (e) {
    return ['Invalid input shape or scalar type: ' + (e instanceof Error ? e.message : String(e))];
  }
}

// ------------------------------------------------------------------ Bewertung
/** Pythons True == 1 entscheidet nie einen Vertrag. */
function gleich(a: unknown, b: unknown): boolean {
  if (typeof a === 'boolean' || typeof b === 'boolean') return typeof a === typeof b && a === b;
  return pyGleich(a, b);
}

function kopie<T>(v: T): T {
  return JSON.parse(JSON.stringify(v)) as T;
}

/** Geltungsgleichheit (Python dict ==); Geltungen enthalten nur Zeichenketten. */
export function gleicheGeltung(a: Geltung, b: Geltung): boolean {
  const ka = Object.keys(a);
  if (ka.length !== Object.keys(b).length) return false;
  return ka.every((k) => Object.prototype.hasOwnProperty.call(b, k) && pyGleich(a[k], b[k]));
}

function sortiert(xs: Iterable<string>): string[] {
  return [...xs].sort((x, y) => (x < y ? -1 : x > y ? 1 : 0));
}

/** Eine Anforderung gegen Fakten in genau ihrer Geltung (Referenz `_evaluate`). */
export function evaluate(req: Anforderung, facts: Fakt[]): Befund {
  const out: Befund = {
    requirement_id: req.id,
    key: req.key,
    force: req.force,
    scope: kopie(req.scope),
    source_refs: kopie(req.source_refs),
    fact_source_refs: [],
    result: 'not_checked',
    reason: ''
  };
  if (req.force === 'context') {
    out.reason = 'Context metadata retained; it is not an eligibility constraint.';
    return out;
  }
  if (!hatKey(req.key)) {
    out.reason = 'No implemented checker for this requirement; preserved unchanged.';
    return out;
  }
  if (req.force === 'unresolved') {
    out.result = 'unknown';
    out.reason = 'Requirement force has not been resolved.';
    return out;
  }
  // Eine gruppenweite Angabe deckt nicht still eine Teilgruppe, einen anderen Ort oder Zeitraum.
  const matches = facts.filter((f) => f.key === req.key && gleicheGeltung(f.scope, req.scope));
  if (!matches.length) {
    out.result = 'unknown';
    out.reason = 'No assertion for the exact required scope.';
    return out;
  }
  out.fact_source_refs = sortiert(new Set(matches.flatMap((f) => f.source_refs)));
  const trusted = matches.filter((f) => TRUSTED.has(f.review));
  if (!trusted.length) {
    out.result = 'unknown';
    out.reason = 'Only unreviewed assertions; no confirmed match or exclusion.';
    return out;
  }
  if (trusted.some((f) => f.state !== 'known')) {
    out.result = 'unknown';
    out.reason = 'Required assertion is unknown, conflicting or not applicable.';
    return out;
  }
  const values = trusted.map((f) => f.value);
  if (values.slice(1).some((v) => !gleich(values[0], v))) {
    out.result = 'unknown';
    out.reason = 'Different trusted values in the same scope; resolve conflict.';
    return out;
  }
  let actual = values[0];
  let wanted = req.expected;
  const op = req.operator;
  if (req.key === 'language_tags') {
    const klein = (v: unknown): unknown => (Array.isArray(v) ? v.map(klein) : (v as string).toLowerCase());
    actual = klein(actual);
    wanted = klein(wanted);
  }
  const complete = trusted.some((f) => f.coverage === 'complete');
  let passed: boolean;
  if (op === 'contains') {
    passed = (actual as unknown[]).some((x) => gleich(x, wanted));
    if (!passed && !complete) {
      out.result = 'unknown';
      out.reason = 'Item absent from a partial list, not confirmed absent.';
      return out;
    }
  } else if (op === 'not_contains') {
    passed = !(actual as unknown[]).some((x) => gleich(x, wanted));
    if (passed && !complete) {
      out.result = 'unknown';
      out.reason = 'Absence cannot be proved from a partial list.';
      return out;
    }
  } else if (op === 'eq' || op === 'ne') {
    if (Array.isArray(actual) && !complete) {
      out.result = 'unknown';
      out.reason = 'Exact list comparison requires complete coverage.';
      return out;
    }
    passed = op === 'eq' ? gleich(actual, wanted) : !gleich(actual, wanted);
  } else if (op === 'in' || op === 'not_in') {
    if (Array.isArray(actual) && !complete) {
      out.result = 'unknown';
      out.reason = 'Membership of a whole list requires complete coverage.';
      return out;
    }
    passed = (wanted as unknown[]).some((x) => gleich(actual, x));
    if (op === 'not_in') passed = !passed;
  } else if (op === 'ge') {
    passed = (actual as number) >= (wanted as number);
  } else {
    passed = (actual as number) <= (wanted as number);
  }
  out.result = passed ? 'pass' : 'fail';
  out.reason = 'Explicit comparison in the declared scope.';
  return out;
}

/** Status aus den Pflichtzeilen (hard, unresolved). */
export function aggregate(results: Pick<Befund, 'force' | 'result'>[]): Status {
  const mandatory = results.filter((x) => x.force === 'hard' || x.force === 'unresolved').map((x) => x.result);
  if (!mandatory.length) return 'not_checked';
  if (mandatory.includes('fail')) return 'infeasible';
  if (mandatory.every((x) => x === 'pass')) return 'feasible';
  if (mandatory.every((x) => x === 'not_checked')) return 'not_checked';
  if (!mandatory.some((x) => x === 'pass') && mandatory.includes('unknown')) return 'unknown';
  return 'conditional';
}

const PRIORITY: Record<Status, number> = { feasible: 0, conditional: 1, unknown: 2, not_checked: 3, infeasible: 4 };

/** Prüft jede Variante des Katalogs gegen die Anfrage; jede eingehende Anforderung bleibt im Ergebnis. */
export function check(request: PrueferAnfrage, catalog: Kandidat[]): Prueferergebnis {
  const errors = validateInput(request, catalog);
  if (errors.length) return { version: PRUEFER_VERSION, input_status: 'invalid', errors, candidates: [], full_plan_validated: false };
  const results: Kandidatenergebnis[] = [];
  for (const candidate of catalog) {
    const rows: Befund[] = [];
    for (const [owner, reqs] of [
      ['request', request.requirements],
      ['catalog', candidate.requirements]
    ] as const) {
      for (const req of reqs) {
        const facts = req.subject === 'candidate' ? candidate.facts : request.facts;
        const row = evaluate(req, facts);
        row.origin = owner;
        rows.push(row);
      }
    }
    const coverageReq: Anforderung = {
      id: 'system:catalog_scope_coverage', key: 'scope_complete', force: 'hard', scope: {}, subject: 'candidate',
      operator: 'eq', expected: true, source_refs: ['profile:operational-0.6-feedback']
    };
    const coverage = evaluate(coverageReq, [candidate.coverage]);
    // Ein ausdrücklich unvollständiger Katalog beweist keine physische Unmöglichkeit.
    if (coverage.result === 'fail') {
      coverage.result = 'unknown';
      coverage.reason = 'The catalog explicitly declares incomplete requirements.';
    }
    coverage.origin = 'system';
    rows.push(coverage);
    let status = aggregate(rows);
    if (!rows.some((r) => (r.force === 'hard' || r.force === 'unresolved') && r.origin !== 'system')) status = 'not_checked';
    results.push({
      variant_id: candidate.variant_id,
      pattern_id: candidate.pattern_id,
      label: candidate.label,
      status,
      claim_scope: 'Only the explicit operational requirements and catalog needs listed below.',
      full_plan_validated: false,
      learning_effectiveness_validated: false,
      requirement_results: rows,
      coverage: {
        pass: rows.filter((r) => r.result === 'pass').length,
        fail: rows.filter((r) => r.result === 'fail').length,
        unknown: rows.filter((r) => r.result === 'unknown').length,
        not_checked: rows.filter((r) => r.result === 'not_checked').length
      },
      soft_preferences_met: rows.filter((r) => r.force === 'soft' && r.result === 'pass').length,
      open_requirements: rows
        .filter((r) => (r.force === 'hard' || r.force === 'unresolved') && (r.result === 'unknown' || r.result === 'not_checked'))
        .map((r) => r.requirement_id)
    });
  }
  results.sort(
    (a, b) =>
      PRIORITY[a.status] - PRIORITY[b.status] ||
      b.soft_preferences_met - a.soft_preferences_met ||
      (a.variant_id < b.variant_id ? -1 : a.variant_id > b.variant_id ? 1 : 0)
  );
  return {
    version: PRUEFER_VERSION,
    input_status: 'valid',
    errors: [],
    candidates: results,
    ranking_policy: 'Feasibility in scope, then count of explicit soft matches, then stable variant ID; no evidence scalar.',
    no_candidates: !results.length,
    full_plan_validated: false
  };
}
