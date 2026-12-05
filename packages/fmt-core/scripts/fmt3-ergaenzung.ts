/**
 * Ergänzungen der Methodendatenbank: neue Methoden, die die App nach der Lieferung 3.2.7 aufnimmt.
 *
 * Aus einem Entwurf je Methode (2.x-Baustein, KI-Teil, Typisierung) entstehen
 * - `data/bausteine/<kennung>.json` (der Baustein wie im Bestand),
 * - `data/fmt3/ergaenzungen/methoden/<kennung>.json` (Eintrag im Modell FMT 3, Format der gelieferten Methodendateien),
 * - Einträge in `data/fmt3/typisierung/typisierung_3.2.9.json`,
 * - die Reihenfolge in `data/fmt3/ergaenzungen/ergaenzungen.json`.
 *
 * Die gelieferte Methodendatenbank bleibt unverändert (Prüfsumme). Die Regeln der Abbildung Baustein → Merkmale und
 * Suchprojektion sind die der Referenz (`fmt30/daten/methodendatenbank30.py`, Funktionen `baue` und
 * `operativ_allgemein`, und `migration/methodendatenbank_30_zu_31.py`), hier mit Status `abgeleitet` und der Quelle
 * `app-ergaenzung@<stand>:<kennung>.json#<feld>`. Lernhandlung, Schritte und die übrigen KI-Merkmale kommen aus dem
 * Entwurf (von einer KI verfasst, von einer zweiten KI geprüft, keine Fachperson): Status `ki_geprueft`, alles `unreviewed`.
 *
 * Aufruf: npx tsx packages/fmt-core/scripts/fmt3-ergaenzung.ts <entwurf-ordner> [dataDir]
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const STAND = '2026-12-04';
export const KI_QUELLE = `ki_ergaenzung_${STAND}`;
export const KI_PRUEFUNG = `ki_pruefung_${STAND}`;
export const PRUEFER = 'KI (keine Fachperson, K-3)';

type Obj = Record<string, unknown>;
type Aussage = Obj & { merkmal: string; wert: unknown; rolle: string; review: 'unreviewed'; status: string; quelle: string };

export interface Entwurf {
  kennung: string;
  baustein: Obj & { kennung: string; name: string };
  ki: {
    handlungen: string[];
    braucht?: string[];
    sozialform?: string[];
    gruppe?: { min: number; max: number };
    dauer?: { min: number; typisch: number };
    ressourcen?: Obj;
    granularitaet: string;
    gruppierung?: Obj;
    produziert?: unknown[];
    schritte: { nr: number; text: string; akteur: string; handlungen: string[]; afb: number }[];
    merkmale: { merkmal: string; wert: unknown }[];
    suche?: { zweck_bewertung: boolean; feine_lernhandlungen: string[] };
  };
  typisierung: {
    klasse: string;
    klasse_grund: string;
    zwecke: string[];
    zweck_grund: string;
    ebene: string;
    dauer_typisch_min?: number;
    ansatz: string | null;
  };
}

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

/** Werte an einen Fakt anhängen, den `projektion` angelegt hat (anders als `ergaenze` der Suche 3.2.8 legt sie keinen neuen an). */
function ergaenze(v: Obj, key: string, werte: unknown[], quelle: string): void {
  if (!werte.length) return;
  const facts = v.facts as Obj[];
  const f = facts.find((x) => x.key === key);
  if (!f) throw new Error(`Fakt ${key} fehlt in der Projektion`);
  const bisher = (f.value as unknown[]) ?? [];
  const neu = werte.filter((w) => !bisher.some((x) => JSON.stringify(x) === JSON.stringify(w)));
  if (neu.length) {
    f.value = [...bisher, ...neu];
    f.source_refs = [...new Set([...(f.source_refs as string[]), quelle])].sort(pyStr);
  }
}

/** Der Eintrag im Modell FMT 3 zu einem Entwurf. */
export function methodeAusEntwurf(e: Entwurf): Obj {
  const k = e.kennung;
  const b = e.baustein;
  const quelle = (feld: string) => `app-ergaenzung@${STAND}:${k}.json#${feld}`;
  const { merkmale: abgeleitet, offen } = merkmaleAusBaustein(b, quelle);
  // Die KI-Prüfung hat die abgeleitete Steuerung mitgeprüft (wie ki_bestaetigt im Bestand); die Suche liest F17 nur so.
  for (const a of abgeleitet) if (a.merkmal === 'F17') a.ki_bestaetigt = KI_PRUEFUNG;
  const ki = (merkmal: string, wert: unknown, rolle: string): Aussage => ({
    merkmal, wert, rolle, review: 'unreviewed', status: 'ki_geprueft', quelle: KI_QUELLE, pruefung: KI_PRUEFUNG, ki_bestaetigt: KI_PRUEFUNG
  });
  const handlungen = [...new Set(e.ki.handlungen)];
  const kiMerkmale = e.ki.merkmale.map((x) => ki(x.merkmal, x.wert, KI_ROLLE[x.merkmal]));
  const merkmale = [...abgeleitet, ...handlungen.map((h) => ki('F03', h, 'angebot')), ...kiMerkmale];

  const variante = projektion(k, b, handlungen, [KI_QUELLE]);
  for (const x of kiMerkmale) {
    const w = x.wert as Obj | string;
    if (x.merkmal === 'F30' && typeof w === 'string') ergaenze(variante, 'evidence_channels', [w.slice(w.indexOf('.') + 1)], KI_QUELLE);
    else if (x.merkmal === 'F49' && typeof w === 'object' && w.kind === 'context.simulated') ergaenze(variante, 'methods', ['rahmen:fall'], KI_QUELLE);
  }
  for (const a of abgeleitet.filter((x) => x.merkmal === 'F17')) {
    const w = a.wert as { bereich: string; halter: string[] };
    const wahl = ({ 'decision.path': 'reihenfolge', 'decision.content': 'thema' } as Record<string, string>)[w.bereich];
    if (wahl && w.halter.includes('lernende')) ergaenze(variante, 'choice_options', [wahl], KI_QUELLE);
  }
  if (e.ki.suche?.zweck_bewertung) ergaenze(variante, 'methods', ['zweck:bewertung'], KI_QUELLE);

  const evidenz = liste(b.evidenz as never).map((x) => {
    const ev = x as unknown as Obj;
    return { grad: ev.grad, befund: ev.befund, geltung: ev.geltung, quelle: ev.quelle, richtung_vorschlag: richtung(String(ev.befund ?? '')), review: 'unreviewed' };
  });
  const kurationOffen = [
    `Neu aufgenommen am ${STAND}: Beschreibung von einer KI verfasst und von einer zweiten KI geprüft, fachlich noch nicht geprüft`,
    ...offen,
    ...(evidenz.length ? ['Evidenz: Richtung, Vergleich und Geltung prüfen (Q-K06)'] : []),
    'Komposition: konstitutive Felder sowie verbrauchte und erzeugte Artefakte (F36) festlegen'
  ];
  const baustein322: Obj = {
    handlungen,
    braucht: e.ki.braucht ?? [],
    sozialform: e.ki.sozialform ?? [],
    gruppe: e.ki.gruppe ?? { min: b.gruppeMin, max: b.gruppeMax },
    dauer: e.ki.dauer ?? { min: b.dauerMin, typisch: b.dauerMax },
    ...(e.ki.ressourcen && Object.keys(e.ki.ressourcen).length ? { ressourcen: e.ki.ressourcen } : {}),
    granularitaet: e.ki.granularitaet,
    ...(e.ki.gruppierung ? { gruppierung: e.ki.gruppierung } : {}),
    ...(e.ki.produziert?.length ? { produziert: e.ki.produziert } : {})
  };
  return {
    kennung: k,
    name: b.name,
    alternativnamen: liste(b.alternativname),
    kurzbeschreibung: b.kurzbeschreibung,
    status_2_1: b.status,
    suchfaehig: 'nein',
    korrekturen: [],
    zusammenfuehrung: null,
    merkmale,
    vorschlaege_2_2: null,
    evidenz,
    operativ: [variante],
    kuration_offen: kurationOffen,
    komposition: {
      konstitutiv: [],
      kernkomponenten_vorschlag: (liste(b.kernkomponente as never) as unknown as Obj[]).map((x) => ({ ...x, review: 'unreviewed' })),
      plaetze: [],
      rahmen: null,
      schritte_2_1: liste(b.durchfuehrung),
      variantennamen_2_1: liste(b.variante)
    },
    ki_kuration: {
      status: 'ki_geprueft',
      review: 'unreviewed',
      pruefung: KI_PRUEFUNG,
      pruefer: PRUEFER,
      baustein_3_2_2: baustein322,
      schritte_3_2_5: e.ki.schritte.map((s) => ({ ...s, review: 'unreviewed', quelle: KI_QUELLE })),
      suche_3_2_6: e.ki.suche ?? { zweck_bewertung: false, feine_lernhandlungen: [] }
    },
    ergaenzung: {
      stand: STAND,
      grund: 'Fehlte im Katalog (Abgleich mit einer Methodenliste von 500 Begriffen); Aufnahme entschieden von Jan Schachtschabel am 2026-12-04',
      verfasst: 'KI (keine Fachperson)',
      pruefung: KI_PRUEFUNG
    }
  };
}

/** Eintrag der Typisierung 3.2.9 zu einem Entwurf. */
export function typisierungAusEntwurf(e: Entwurf): Obj {
  const t = e.typisierung;
  return {
    kennung: e.kennung,
    name: e.baustein.name,
    klasse: t.klasse,
    klasse_grund: t.klasse_grund,
    zwecke: t.zwecke,
    zweck_quelle: 'ergaenzung',
    // Die Begründung im Entwurf gilt für alle Zwecke zusammen.
    zweck_gruende: Object.fromEntries(t.zwecke.map((z) => [z, [t.zweck_grund]])),
    ebene: t.ebene,
    dauer_typisch_min: t.dauer_typisch_min ?? e.ki.dauer?.typisch ?? null,
    ansatz: t.ansatz,
    pattern: false,
    probleme: [],
    review: 'unreviewed',
    status: 'ki_vorschlag',
    quelle: KI_QUELLE
  };
}

const json = (x: unknown) => JSON.stringify(x, null, 2) + '\n';

/** Schreibt alles aus dem Entwurfsordner nach `dataDir`; gibt die Kennungen in Reihenfolge zurück. */
export function schreibeErgaenzungen(entwurfOrdner: string, dataDir: string): string[] {
  const entwuerfe = fs
    .readdirSync(entwurfOrdner)
    .filter((f) => f.endsWith('.json'))
    .sort()
    .map((f) => JSON.parse(fs.readFileSync(path.join(entwurfOrdner, f), 'utf8')) as Entwurf);
  const ziel = path.join(dataDir, 'fmt3', 'ergaenzungen');
  fs.mkdirSync(path.join(ziel, 'methoden'), { recursive: true });
  const typPfad = path.join(dataDir, 'fmt3', 'typisierung', 'typisierung_3.2.9.json');
  const typ = JSON.parse(fs.readFileSync(typPfad, 'utf8')) as { methoden: Record<string, Obj> };
  const listePfad = path.join(ziel, 'ergaenzungen.json');
  const bisher = fs.existsSync(listePfad) ? ((JSON.parse(fs.readFileSync(listePfad, 'utf8')) as { reihenfolge: string[] }).reihenfolge ?? []) : [];
  const geliefert = new Set(
    (JSON.parse(fs.readFileSync(path.join(dataDir, 'fmt3', 'methodendatenbank.kopf.json'), 'utf8')) as { reihenfolge: string[] }).reihenfolge
  );
  // Erst alles prüfen, dann schreiben: ein Fehler lässt die Daten unverändert.
  for (const e of entwuerfe) {
    if (geliefert.has(e.kennung)) throw new Error(`${e.kennung} gehört zur gelieferten Datenbank`);
    if (!bisher.includes(e.kennung) && fs.existsSync(path.join(dataDir, 'bausteine', `${e.kennung}.json`)))
      throw new Error(`${e.kennung}: Baustein besteht schon und ist keine Ergänzung`);
    methodeAusEntwurf(e);
  }
  for (const e of entwuerfe) {
    fs.writeFileSync(path.join(dataDir, 'bausteine', `${e.kennung}.json`), json(e.baustein));
    fs.writeFileSync(path.join(ziel, 'methoden', `${e.kennung}.json`), json(methodeAusEntwurf(e)));
    typ.methoden[e.kennung] = typisierungAusEntwurf(e);
  }
  fs.writeFileSync(typPfad, JSON.stringify(typ, null, 1) + '\n');
  // Frühere Ergänzungen bleiben; neue kommen hinten dazu.
  const reihenfolge = [...bisher, ...entwuerfe.map((e) => e.kennung).filter((k) => !bisher.includes(k))];
  fs.writeFileSync(
    path.join(ziel, 'ergaenzungen.json'),
    json({
      id: 'fmt-methodendatenbank-ergaenzungen',
      stand: STAND,
      bedeutung:
        'Methoden, die die App nach der Lieferung der Methodendatenbank 3.2.7 aufgenommen hat. Format wie data/fmt3/methoden; ' +
        'die gelieferte Datenbank bleibt unverändert. Beschreibung von einer KI verfasst und von einer zweiten KI geprüft, alles ungeprüft (unreviewed).',
      erzeugt_mit: 'packages/fmt-core/scripts/fmt3-ergaenzung.ts',
      reihenfolge
    })
  );
  return reihenfolge;
}

const istHaupt = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (istHaupt) {
  const [entwurf, data] = process.argv.slice(2);
  if (!entwurf) throw new Error('Aufruf: fmt3-ergaenzung.ts <entwurf-ordner> [dataDir]');
  const dataDir = data ?? path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..', '..', 'data');
  console.log(schreibeErgaenzungen(entwurf, dataDir).join('\n'));
}
