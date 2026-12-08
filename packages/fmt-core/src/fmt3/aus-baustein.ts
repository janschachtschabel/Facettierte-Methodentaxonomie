/**
 * Abbildung eines Bausteins (FMT 2.1) auf Merkmale und Suchprojektion der FMT-3-Schicht, nach den Regeln der Referenz
 * (`fmt30/daten/methodendatenbank30.py`, Funktionen `baue` und `operativ_allgemein`, und
 * `migration/methodendatenbank_30_zu_31.py`). Rein, ohne Dateizugriff; der Adapter `fmt3DatenAusProfilen` (aus-profilen.ts)
 * und das Skript `scripts/fmt3-ergaenzung.ts` nutzen dieselben Funktionen.
 */

type Obj = Record<string, unknown>;
type Aussage = Obj & { merkmal: string; wert: unknown; rolle: string; review: 'unreviewed'; status: string; quelle: string };

/* ---------- Abbildungstabellen der Referenz (methodendatenbank30.py, methodendatenbank_30_zu_31.py) ---------- */
const RAUM_CAP: Record<string, string> = {
  schreibplatz: 'cap.work_surface', stellflaeche: 'cap.standing_surface', bewegungsflaeche: 'cap.movement_space',
  wandflaeche: 'lokal:wandflaeche', fachausstattung: 'lokal:fachausstattung', aussenort: 'lokal:aussenort'
};
const SCHRIFT_CAP: Record<string, string> = { schreibt: 'cap.create_text', liest: 'cap.read_content' };
const REPR: Record<string, string> = { enaktiv: 'repr.enactive', ikonisch: 'repr.iconic', symbolisch: 'repr.symbolic' };
const RAUMBEZUG: Record<string, string> = { praesenz: 'space.co_located', distanz: 'space.distributed' };
const ZEITBEZUG: Record<string, string> = { synchron: 'timing.simultaneous', asynchron: 'timing.independent' };
const WISSEN: Record<string, string> = {
  fakten: 'knowledge.factual', konzepte: 'knowledge.conceptual', prozeduren: 'knowledge.procedural', metakognitiv: 'knowledge.metacognitive'
};
const GRUPPIERUNG: Record<string, string> = {
  einzel: 'einzeln', partner: 'paar', 'kleingruppe-kooperativ': 'kleingruppe (kooperativ)', 'kleingruppe-unstrukturiert': 'kleingruppe (ohne Struktur)',
  'plenum-lehrergeleitet': 'plenum (lehrergeleitet)', 'plenum-lernendengeleitet': 'plenum (lernendengeleitet)'
};
const AUSTAUSCH = new Set(['partner', 'kleingruppe-kooperativ', 'plenum-lernendengeleitet']);
const GRANULARITAET: Record<string, string> = { r1: 'activity', r2: 'activity', r3: 'sequence', r4: 'programme' };
const LEGACY: [string, string][] = [
  ['lernfunktion', 'legacy_learning_functions'], ['engagement', 'icap'], ['weltbezug', 'world_reference'], ['anleitung', 'guidance_profile']
];
const STANDARD_OBERGRENZEN = new Set([30, 32, 35, 36]);
const BEREICH: [string, string][] = [
  ['organisation', 'decision.organization'], ['lernweg', 'decision.path'], ['inhalt', 'decision.content'], ['sozial', 'decision.social'],
  ['bewertung', 'decision.assessment']
];
const HALTER: Record<string, [string, string[]]> = {
  lehrkraft: ['authority.sole', ['lehrkraft']], lernende: ['authority.sole', ['lernende']], geteilt: ['authority.joint', ['lehrkraft', 'lernende']]
};
const DIFF: Record<string, string> = {
  makro: 'diff.macro', mikro: 'diff.micro', uniform: 'diff.uniform', 'diff-tempo': 'diff.pace', 'diff-inhalt': 'diff.content',
  'diff-produkt': 'diff.product', 'diff-prozess': 'diff.process', udl: 'diff.udl'
};
const SEQUENZ: Record<string, string> = {
  geblockt: 'seq.blocked', massiert: 'seq.massed', verteilt: 'seq.distributed', verschachtelt: 'seq.interleaved',
  'instruktion-vor-problem': 'seq.instruction_first', 'problem-vor-instruktion': 'seq.problem_first'
};
const ZUSTAND: Record<string, string> = {
  'vorwissen-aktiviert': 'state.prior_knowledge_activated', 'erstwissen-ungesichert': 'state.initial_unsecured',
  'problem-erschlossen': 'state.problem_explored', 'prozedur-gelaeufig': 'state.procedure_fluent', 'konzept-gesichert': 'state.concept_secured',
  loesungsversuche: 'state.solution_attempts', 'wissen-konsolidiert': 'state.knowledge_consolidated',
  'lernstand-diagnostiziert': 'state.learning_diagnosed', 'transfer-gezeigt': 'state.transfer_shown', 'lernen-reflektiert': 'state.learning_reflected',
  'fehlvorstellungen-sichtbar': 'state.misconceptions_visible', 'leistung-trainiert': 'state.performance_trained'
};
/** Rolle der KI-Merkmale wie in der KI-Kuration 3.2.3 des Bestands. */
export const KI_ROLLE: Record<string, string> = {
  F10: 'angebot', F20: 'bedingung', F21: 'angebot', F30: 'angebot', F31: 'angebot', F33: 'angebot', F39: 'hinweis', F49: 'angebot',
  F51: 'hinweis', F52: 'hinweis'
};

const liste = (v: unknown): string[] => (Array.isArray(v) ? (v as string[]) : v == null ? [] : [v as string]);
const pyStr = (a: string, b: string) => (a < b ? -1 : a > b ? 1 : 0);

/** Richtung eines Evidenzbefunds wie `richtung` der Referenz. */
export function richtung(text: string): string {
  const t = (text || '').toLowerCase();
  if (/nicht schlechter|kein unterschied|vergleichbar wirksam/.test(t)) return 'kein Unterschied';
  if (/bleibt .*zur(ü|ue)ck|schlechter|geringe[mn]? lernerfolg|kein(e|en)? (signifikant|nachweisbar|positiv)|unwirksam|schadet/.test(t)) return 'gegen';
  if (/gemischt|uneinheitlich|heterogen|abhängig von|umstritten|nur bei/.test(t)) return 'gemischt';
  if (/übertrifft|verbessert|positive|wirksam|vorteil/.test(t)) return 'für';
  return 'unklar';
}

/**
 * Merkmale aus dem Baustein nach den Regeln der Referenz (3.0: F14, F37, F40, F15, F41, F44, F39, F18, F19, F24, F26, F27,
 * F48, F47, F46; 3.1: F17, F18 Gruppengröße, F47 Differenzierung, Sequenz, Lernstand). `quelle(feld)` nennt die Fundstelle.
 */
export function merkmaleAusBaustein(b: Obj, quelle: (feld: string) => string, status = 'abgeleitet'): { merkmale: Aussage[]; offen: string[] } {
  const m: Aussage[] = [];
  const offen: string[] = [];
  const a = (merkmal: string, wert: unknown, rolle: string, feld: string, x: Obj = {}): void => {
    const e: Aussage = { merkmal, wert, rolle, review: 'unreviewed', status, quelle: quelle(feld) };
    for (const [k, v] of Object.entries(x)) if (v != null) e[k] = v;
    m.push(e);
  };
  const gmax = b.gruppeMax as number | null | undefined;
  const hinweis = gmax != null && STANDARD_OBERGRENZEN.has(gmax) ? 'Obergrenze entspricht einer üblichen Klassengröße (wahrscheinlich Standardwert)' : null;
  a('F14', { min: b.gruppeMin ?? null, max: gmax ?? null }, 'bedingung', 'gruppeMin/gruppeMax', { kraft: 'hart', hinweis });
  if (hinweis) offen.push('F14 Obergrenze prüfen (Verdacht Standardwert)');
  a('F37', { art: 'duration.active', min_s: Number(b.dauerMin) * 60, max_s: Number(b.dauerMax) * 60 }, 'bedingung', 'dauerMin/dauerMax', {
    kraft: 'hart', hinweis: 'Mindestdauer bindet; Höchstdauer ist typischer Wert'
  });
  for (const r of liste(b.raumbedarf)) {
    const cap = RAUM_CAP[r] ?? `lokal:${r}`;
    a('F40', cap, 'bedingung', 'raumbedarf', { kraft: 'hart', hinweis: cap.startsWith('lokal:') ? 'lokaler Begriff (Overlay)' : null });
  }
  for (const s of liste(b.schriftbedarf)) a('F15', SCHRIFT_CAP[s], 'bedingung', 'schriftbedarf', { kraft: 'hart' });
  if (b.technik === 't-einzeln') a('F41', { ressource: 'geraet', je: 'person' }, 'bedingung', 'technik', { kraft: 'hart' });
  else if (b.technik === 't-geteilt') a('F41', { ressource: 'geraet', je: 'gruppe' }, 'bedingung', 'technik', { kraft: 'hart' });
  else if (b.technik === 't-projektion') a('F40', 'cap.visual_output', 'bedingung', 'technik', { kraft: 'hart' });
  if (b.internet) a('F40', 'cap.network_access', 'bedingung', 'internet', { kraft: 'hart' });
  if (b.ki) a('F44', { bedingung: 'ki_nutzung', wert: true }, 'angebot', 'ki');
  if (b.termineMin)
    a('F39', { termine_min: b.termineMin }, 'hinweis', 'termineMin', { hinweis: 'Mindestzahl der Termine; ein notwendiger Abstand ist nicht belegt' });
  const inter = liste(b.interaktion);
  for (const i of inter) a('F18', GRUPPIERUNG[i] ?? i, 'angebot', 'interaktion');
  if (inter.some((i) => AUSTAUSCH.has(i)))
    a('F19', 'austausch', 'angebot', 'interaktion', {
      hinweis: 'aus der Interaktionsform abgeleitet; kooperative Kernbedingung (F20) bei der Kuration bestimmen'
    });
  for (const r of liste(b.repraesentation)) if (REPR[r]) a('F24', REPR[r], 'angebot', 'repraesentation');
  for (const r of liste(b.raumzeit)) {
    if (RAUMBEZUG[r]) a('F26', RAUMBEZUG[r], 'angebot', 'raumzeit');
    else if (ZEITBEZUG[r]) a('F27', ZEITBEZUG[r], 'angebot', 'raumzeit');
  }
  for (const x of liste(b.aufgabe)) if (WISSEN[x]) a('F48', WISSEN[x], 'angebot', 'aufgabe');
  for (const [feld, vok] of LEGACY)
    for (const w of liste(b[feld]))
      a('F47', { vokabular: vok, wert_2_1: w }, 'interpretation', feld, { hinweis: 'Altwert aus FMT 2.1; Kontrollwert, keine Suchbedingung' });
  const reichweite = b.reichweite as string;
  a('F46', { granularitaet: GRANULARITAET[reichweite] ?? 'activity', reichweite_2_1: reichweite }, 'angebot', 'reichweite');
  // 3.1
  const st = (b.steuerung ?? {}) as Record<string, string>;
  for (const [feld, bereich] of BEREICH) {
    const h = HALTER[st[feld]];
    if (!h) throw new Error(`${String(b.kennung)}: steuerung.${feld} fehlt oder ist unbekannt („${st[feld]}“)`);
    const [modus, halter] = h;
    a('F17', { bereich, modus, halter }, 'angebot', `steuerung.${feld}`);
  }
  if (b.teamMin)
    a('F18', { groesse: { min: b.teamMin, max: b.teamMax } }, 'angebot', 'teamMin/teamMax', {
      hinweis: 'Größe der Arbeitsgruppe; bindet nur, wenn die Lehrkraft sie festlegt oder sie geprüft ist'
    });
  for (const x of liste(b.adaptivitaet))
    a('F47', { vokabular: 'differentiation_dimensions', wert: DIFF[x], wert_2_1: x }, 'interpretation', 'adaptivitaet', {
      hinweis: 'Beschreibt, worin die Methode Unterschiede vorsieht; keine geprüfte Anpassung und keine Zusage für Teilgruppen'
    });
  for (const x of liste(b.sequenz)) a('F47', { vokabular: 'sequencing_patterns', wert: SEQUENZ[x], wert_2_1: x }, 'interpretation', 'sequenz');
  for (const [feld, lage] of [['vorbedingung', 'vorher'], ['nachbedingung', 'nachher']] as const)
    for (const x of liste(b[feld]))
      a('F47', { vokabular: 'learning_states', wert: ZUSTAND[x], wert_2_1: x, lage }, 'interpretation', feld, {
        hinweis: 'Erwartung über den Lernstand; kein Artefakt, kein Anschluss nach K4, keine Aussage über Lernwirkung'
      });
  return { merkmale: m, offen };
}

/** Suchprojektion wie `operativ_allgemein` der Referenz; Lernhandlungen mit eigener Quelle. */
export function projektion(k: string, b: Obj, aktionen: string[], aktionsQuelle: string[], src = [`repo:${k}.json`]): Obj {
  const fact = (key: string, value: unknown, refs = src) => ({ key, value, scope: {}, state: 'known', review: 'unreviewed', source_refs: refs, coverage: 'complete' });
  const need = (rid: string, key: string, operator: string, expected: unknown) => ({
    id: `${k}:${rid}`, key, operator, expected, force: 'hard', scope: {}, subject: 'context', source_refs: src
  });
  const inter = new Set(liste(b.interaktion));
  const gruppen = new Set(inter);
  if ([...inter].some((i) => AUSTAUSCH.has(i))) gruppen.add('austausch');
  if (!inter.has('einzel') && [...inter].some((i) => i.startsWith('kleingruppe'))) gruppen.add('nur-gruppe');
  const schrift = new Set(liste(b.schriftbedarf));
  const facts: Obj[] = [];
  if (aktionen.length) facts.push(fact('actions', aktionen.map((action) => ({ actor: 'learners', action, object: 'param:gegenstand' })), aktionsQuelle));
  facts.push(
    fact('grouping', [...gruppen].sort(pyStr)),
    fact('allowed_contexts', [...liste(b.raumzeit)].sort(pyStr)),
    fact('methods', [...liste(b.lernfunktion).map((x) => `funktion:${x}`), ...liste(b.repraesentation).map((x) => `darstellung:${x}`)]),
    fact('choice_options', []),
    fact('ai_use', Boolean(b.ki)),
    fact('evidence_channels', schrift.has('schreibt') ? ['response'] : []),
    fact('scope_complete', true),
    fact('material_types', b.technik === 't-einzeln' || b.technik === 't-geteilt' ? ['geraet'] : [])
  );
  const reqs: Obj[] = [need('zeit', 'available_time_seconds', 'ge', Number(b.dauerMin) * 60)];
  if (b.gruppeMax != null) reqs.push(need('gruppe-max', 'participants', 'le', b.gruppeMax));
  if (Number(b.gruppeMin ?? 1) > 1 && !inter.has('einzel')) reqs.push(need('gruppe-min', 'participants', 'ge', b.gruppeMin));
  for (const r of [...liste(b.raumbedarf)].sort(pyStr)) reqs.push(need(`raum-${r}`, 'resource_capabilities', 'contains', r));
  if (schrift.has('schreibt')) reqs.push(need('schreiben', 'supports_writing', 'eq', true));
  if (schrift.has('liest')) reqs.push(need('lesen', 'supports_reading', 'eq', true));
  if (b.technik === 't-einzeln') reqs.push(need('geraete', 'devices', 'ge', 'param:teilnehmende'));
  if (b.internet) reqs.push(need('netz', 'network', 'eq', true));
  return {
    variant_id: k, pattern_id: k, granularity: GRANULARITAET[b.reichweite as string] ?? 'activity', source_refs: src, label: b.name, facts, requirements: reqs,
    coverage: { key: 'scope_complete', value: true, scope: {}, state: 'known', review: 'unreviewed', source_refs: ['methodendatenbank:3.0'], coverage: 'complete' },
    _vorbereitung: b.vorbereitungMin ?? 0
  };
}
