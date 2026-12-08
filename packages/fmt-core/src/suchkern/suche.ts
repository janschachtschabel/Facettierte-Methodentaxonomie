/**
 * Methodensuche FMT 3.0: TypeScript-Portierung des Referenzkerns kern30.py (Entscheidung D4), Modus `streng` und
 * `kuratiert`. Reine Funktionen ohne Dateizugriff: Vertrag, Aktionsvokabular, operativer Katalog und Texte für die
 * Textnähe werden übergeben (Lader für Node: suche-laden.ts).
 *
 * Abweichungen von der Referenz nur in der Technik, nie im Ergebnis: Nachschlagen über Maps statt linearer Suche,
 * kein globaler Zustand (Kurationsmengen je Suche), Schlüssel je Kandidat einmal berechnet.
 */
import {
  SuchkernEingabeFehler,
  pruefeEingabe,
  type SuchkernEingabe,
  type SuchkernEingabevertrag,
  type SuchkernGepruefteEingabe,
  type SuchkernPaar,
  type SuchkernPruefOptionen
} from './vertrag.js';
import {
  aggregate,
  check,
  evaluate,
  PRUEFER_VERSION,
  type Anforderung,
  type Befund,
  type Fakt,
  type Geltung,
  type Kandidat,
  type Kandidatenergebnis,
  type Kraft,
  type PrueferAnfrage,
  type Status
} from './pruefer.js';
import { pyIstInt, pyRound, pySumme, pythonJson, pyVergleich } from './pythonform.js';
import { sha256Hex } from './sha256.js';

export const SUCHKERN_VERSION = '3.0.0';
export type SuchkernModus = 'streng' | 'kuratiert';
export type SuchkernKlasse = 'gestützt' | 'zu klären' | 'gestützt mit Vorbehalt' | 'Idee' | 'Konflikt';
const KLASSEN: SuchkernKlasse[] = ['gestützt', 'zu klären', 'gestützt mit Vorbehalt', 'Idee', 'Konflikt'];

/** Eingabe in Paarform (intern, Goldtests); nur mit der Option `paarform: true` zulässig. */
export interface SuchkernPaareingabe {
  id: string;
  text?: string;
  absicht?: string;
  angaben: SuchkernPaar[];
}

/** Operative Variante der Methodendatenbank (Feld `operativ`), samt Feldern mit `_`-Präfix wie `_vorbereitung`. */
export interface SuchkernVariante extends Kandidat {
  _vorbereitung?: number;
  [weiteres: string]: unknown;
}

/** Geprüfte Kurationsaussage (assertion_3.0); nur `review.status === 'reviewed'` wirkt. */
export interface SuchkernAussage {
  scope: { variant_ref?: string; [k: string]: unknown };
  subject_ref?: string;
  attribute_id: string;
  value: unknown;
  statement_role?: string;
  review?: { status?: string; [k: string]: unknown };
  [weiteres: string]: unknown;
}

export interface SuchkernKuration {
  katalogrevision: number | null;
  assertions: SuchkernAussage[];
}

export interface SuchkernSuchdaten {
  vertrag: SuchkernEingabevertrag;
  /** Kennungen des Vokabulars `actions` (oder das Vokabular selbst mit `terms`). */
  aktionen: Iterable<string> | { terms: { id: string }[] };
  /** Alle operativen Varianten in Datenbankreihenfolge. */
  katalog: SuchkernVariante[];
  /** Je variant_id der Text für die Textnähe (siehe `dokumentText`). */
  dokumente: Record<string, string>;
  /** Geprüfte Aussagen für den Modus `kuratiert` (heute leer). */
  kuratiert?: SuchkernKuration;
}

export interface SuchkernKatalogstand {
  modus: SuchkernModus;
  sha256: string;
  varianten: number;
  katalogrevision: number | null;
}

export interface SuchkernNachweis {
  anforderung: string;
  merkmal: string;
  kraft: Kraft;
  ergebnis: Befund['result'];
  herkunft: 'request' | 'catalog';
  quelle: string[];
  fakt_quelle: string[];
}

export interface SuchkernEntscheidungsbefund {
  ziel: string;
  befund: string;
  herkunft: string;
  kraft: Kraft;
  ergebnis: Befund['result'];
  wirkung: string;
}

export interface SuchkernEntscheidungsschritt {
  angabe: number;
  kategorie: string;
  wert: unknown;
  ziele: string[];
  befunde: SuchkernEntscheidungsbefund[];
  wirkung: string[];
}

export interface SuchkernListeneintrag {
  variant_id: string;
  status: Status;
  klasse: SuchkernKlasse;
  achsen: Record<'zielpassung' | 'durchfuehrbarkeit' | 'didaktik', string>;
  datengrundlage: 'geprüft' | 'teilweise geprüft' | 'ungeprüft';
  rang: Record<string, number | string>;
  entscheidungsnachweis: SuchkernEntscheidungsschritt[];
  nachweise: SuchkernNachweis[];
  praeferenzkonflikte: string[];
  katalogvorbehalte: string[];
  wuensche_unbelegt: string[];
  offen: string[];
}

export interface SuchkernNaechsteFrage {
  merkmal: string;
  geltung: Geltung;
  frage: string;
  haelt_offen: number;
  weitere: { merkmal: string; haelt_offen: number }[];
}

export interface SuchkernOriginalInput {
  text: string;
  angaben: SuchkernPaar[];
  absicht: string;
  vertrag: string;
}

interface SuchkernAntwortKopf {
  anfrage: string;
  anfrage_ref: string;
  original_input: SuchkernOriginalInput;
  version: string;
}

export interface SuchkernRueckfrage extends SuchkernAntwortKopf {
  ergebnis: 'rueckfrage';
  frage: string;
  liste: [];
}

export interface SuchkernListe extends SuchkernAntwortKopf {
  ergebnis: 'liste';
  naechste_frage: SuchkernNaechsteFrage | null;
  katalogstand: SuchkernKatalogstand;
  zusagegrenzen: typeof ZUSAGEGRENZEN;
  /** Nur mit optionen.vorlaeufig: Merkmale vorläufig verletzter harter Pflichten je Methode. */
  vorlaeufig_verletzt?: Record<string, string[]>;
  liste: SuchkernListeneintrag[];
}

export type SuchkernAntwort = SuchkernRueckfrage | SuchkernListe;

export interface SuchkernSuche {
  readonly vertrag: SuchkernEingabevertrag;
  readonly aktionen: ReadonlySet<string>;
  /** Von außen (REST, MCP) ohne Optionen: nur die Objektform nach eingabe_3.0.schema.json. */
  beantworten(eingabe: SuchkernEingabe | SuchkernPaareingabe, modus?: SuchkernModus, optionen?: SuchkernPruefOptionen): SuchkernAntwort;
}

// ------------------------------------------------------------------ Konstanten der Referenz
/** Kuratiert (Setzung): Tätigkeiten, die über eine Reihe von Terminen wiederholt werden. */
const WIEDERHOLBAR = new Set(['lerntagebuch', 'reflexionsprompt', 'abrufquiz', 'exit-ticket', 'kugellager', 'tps', 'ki-tutor', 'textlupe']);
const VORWISSEN: Record<string, string> = { keins: 'none', solide: 'solid' };
const NETZ_ZUHAUSE: Record<string, boolean | null> = { ja: true, nein: false, teilweise: null };
const RAUM_VON: Record<string, string> = { 'cap.standing_surface': 'stellflaeche', 'cap.work_surface': 'schreibplatz' };
const STUFE = (w: unknown) => (String(w).startsWith('primar') ? 'primar' : String(w).split('-')[0]);

export const ZUSAGEGRENZEN = {
  profil: 'Methodensuche (Stufe 1)',
  plan: 'Es wird kein Ablauf und kein Gesamtplan zugesagt; Ablaufvorlagen sind ungeprüft (Stufe 2).',
  teilgruppen: 'Zugang je Teilgruppe wird geprüft; Anpassungen und ihre Zielwirkung werden nicht geplant (Stufe 2).',
  lernwirksamkeit: 'Keine Aussage über Lernwirksamkeit.',
  didaktik: 'Didaktische Hinweise und Vorbehalte, keine didaktische Eignungsprüfung.'
};
const RANGNAMEN = [
  'zusageklasse', 'konflikte_vorbehalte_und_unbelegte_wuensche', 'vorlaeufig_verletzte_pflichten', 'erfuellte_praeferenzen_negativ',
  'offene_klaerungen_anfrage', 'offene_klaerungen_nur_muster', 'vorlaeufig_erfuellte_pflichten_negativ', 'textnaehe_negativ',
  'vorbereitung', 'kennung'
];
const FRAGE_HANDLUNG = 'Welche Tätigkeit sollen die Lernenden selbst ausführen?';
const FRAGEN: Record<string, string> = {
  actions: FRAGE_HANDLUNG,
  participants: 'Wie viele Lernende nehmen teil?',
  available_time_seconds: 'Wie viel Zeit steht zur Verfügung?',
  resource_capabilities: 'Welche Raumausstattung gibt es (Schreibplätze, Stellfläche, Fachausstattung)?',
  devices: 'Wie viele Geräte stehen den Lernenden zur Verfügung?',
  network: 'Gibt es einen Internetzugang?',
  supports_writing: 'Können alle Lernenden schreiben?',
  supports_reading: 'Können alle Lernenden lesen?',
  safety_cleared: 'Sind die Sicherheitsvoraussetzungen (z. B. Unterweisung, Aufsicht) erfüllt?',
  supervisors: 'Wie viele Lehrende oder Aufsichtspersonen sind da?',
  prior_knowledge: 'Wie gut kennen die Lernenden den Gegenstand schon?',
  education_context: 'Welche Stufe oder welcher Bildungsbereich?'
};
const WIRKUNG: Record<string, string> = {
  'hard|fail': 'schliesst_aus', 'unresolved|fail': 'schliesst_aus', 'hard|unknown': 'haelt_offen',
  'hard|not_checked': 'haelt_offen', 'unresolved|unknown': 'haelt_offen', 'soft|fail': 'vorbehalt',
  'soft|pass': 'praeferenz_erfuellt', 'hard|pass': 'erfuellt', 'unresolved|pass': 'erfuellt'
};
const ACHSE: Record<'zielpassung' | 'durchfuehrbarkeit' | 'didaktik', Set<string>> = {
  zielpassung: new Set(['actions', 'methods', 'evidence_channels', 'choice_options', 'grouping']),
  durchfuehrbarkeit: new Set([
    'participants', 'available_time_seconds', 'resource_capabilities', 'devices', 'network', 'supports_reading',
    'supports_writing', 'supports_movement', 'supports_hearing', 'safety_cleared', 'allowed_contexts', 'ai_use',
    'material_types', 'granularity', 'supervisors'
  ]),
  didaktik: new Set(['prior_knowledge', 'education_context'])
};

// ------------------------------------------------------------------ Hilfen
const kopie = <T>(v: T): T => JSON.parse(JSON.stringify(v)) as T;
const ohneUnterstrich = <T extends object>(o: T): Record<string, unknown> =>
  Object.fromEntries(Object.entries(o).filter(([k]) => !k.startsWith('_')));
/** Identität einer Geltung wie json.dumps(scope, sort_keys=True). */
const geltungsText = (scope: Geltung | undefined | null) => pythonJson(scope ?? {}, { sortKeys: true });
const sortiert = (xs: Iterable<string>) => [...xs].sort(pyVergleich);
const offenOderUngeprueft = (r: Befund) => r.result === 'unknown' || r.result === 'not_checked';
const pflicht = (r: Befund) => r.force === 'hard' || r.force === 'unresolved';
export const basis = (variantId: string) => variantId.split(':')[0];

/**
 * Text einer Variante für die Textnähe wie in der Referenz: Label der operativen Variante, Kurzbeschreibung und
 * Durchführung des Bausteins `basis(variant_id)`; eine Durchführung, die kein Text ist, als JSON in Python-Form.
 */
export function dokumentText(label: string, baustein: { kurzbeschreibung?: unknown; durchfuehrung?: unknown }): string {
  const d = baustein.durchfuehrung;
  const kurz = baustein.kurzbeschreibung === undefined ? '' : baustein.kurzbeschreibung;
  return [label, kurz, typeof d === 'string' ? d : pythonJson(d ?? null)].join(' ');
}

// ------------------------------------------------------------------ Textnähe
const TOKEN = /[a-zäöüß]{3,}/g;
const NEG = new Set(['keine', 'kein', 'keinen', 'ohne', 'nicht', 'nie']);
const STOP = new Set(
  ('und oder der die das ein eine einer einem einen mit für von zu zum zur im in an am auf aus bei nach über unter vor als wie was wer ' +
    'sich sie sind ist auch noch nur alle jede jeder jedes min minuten klasse personen bitte').split(' ')
);

/** Wörter für die Textnähe; Wörter im Bereich einer Verneinung (bis zu zwei Wörter danach) entfallen. */
export function tokens(text: string, negation = true): string[] {
  const ws = text.toLowerCase().match(TOKEN) ?? [];
  const out: string[] = [];
  let sperre = 0;
  for (const w of ws) {
    if (negation && NEG.has(w)) {
      sperre = 2;
      continue;
    }
    if (sperre) {
      sperre -= 1;
      continue;
    }
    if (!STOP.has(w)) out.push(w);
  }
  return out;
}

/** TF-IDF-Vektor wie kern30._vec (auch für die Namensnähe der Suche 3.2.8). */
export function vektor(ws: string[], df: Map<string, number>, n: number): Map<string, number> {
  const tf = new Map<string, number>();
  for (const w of ws) tf.set(w, (tf.get(w) ?? 0) + 1);
  const out = new Map<string, number>();
  for (const [w, k] of tf) out.set(w, (1 + Math.log(k)) * Math.log((n + 1) / ((df.get(w) ?? 0) + 1)));
  return out;
}

class Textnaehe {
  private readonly vektoren = new Map<string, { v: Map<string, number>; norm: number }>();
  private readonly df = new Map<string, number>();
  private readonly n: number;
  constructor(dokumente: Record<string, string>, reihenfolge: string[]) {
    const docs = new Map<string, string[]>();
    for (const vid of reihenfolge) {
      if (!(vid in dokumente)) throw new Error(`Text für die Textnähe fehlt: ${vid}`);
      docs.set(vid, tokens(dokumente[vid], false));
    }
    for (const ws of docs.values()) for (const w of new Set(ws)) this.df.set(w, (this.df.get(w) ?? 0) + 1);
    this.n = docs.size;
    for (const [vid, ws] of docs) {
      const v = vektor(ws, this.df, this.n);
      this.vektoren.set(vid, { v, norm: Math.sqrt(pySumme([...v.values()].map((x) => x * x))) });
    }
  }
  anfrage(text: string): { q: Map<string, number>; norm: number } {
    const q = vektor(tokens(text, true), this.df, this.n);
    return { q, norm: Math.sqrt(pySumme([...q.values()].map((x) => x * x))) };
  }
  naehe(a: { q: Map<string, number>; norm: number }, vid: string): number {
    const d = this.vektoren.get(vid)!;
    const num = pySumme([...a.q].map(([w, x]) => x * (d.v.get(w) ?? 0)));
    const den = a.norm * d.norm || 1;
    return num / den;
  }
}

// ------------------------------------------------------------------ Anfrage (Vertrag → Anforderungen, Fakten, Quittung)
interface Quittung {
  quelle: { index: number; kategorie: string; wert: unknown };
  ziele: string[];
  art: string;
  bedeutung: string;
}

interface Anfrage {
  id: string;
  version: string;
  source_refs: string[];
  requirements: Anforderung[];
  facts: Fakt[];
  original_input: SuchkernOriginalInput;
  projection_receipt: Quittung[];
  _groesse?: string;
  _groesse_force?: Kraft;
  _herkunft: Record<string, string>;
  _text: string;
  _absicht: string;
  _teilnehmende: number | null;
}

function bedeutung(vertrag: SuchkernEingabevertrag, k: string, w: unknown): string {
  const spec = vertrag.kategorien[k];
  if (k === 'geraete' && w === 'je_person') return 'abgeleitet';
  if (k === 'stufe') return 'verdichtet';
  if (k === 'termine') return 'nur_hinweis';
  if (spec.kraft === 'kontext') return 'kontext';
  if (spec.kraft === 'weich') return 'praeferenz';
  return 'genannt';
}

const istGanzzahlOhneBool = (v: unknown): v is number => typeof v === 'number' && pyIstInt(v);

/** Anfragevertrag 3.0 (Referenz `anfrage`); die Eingabe ist bereits gegen den Vertrag geprüft. */
function anfrage(sz: SuchkernGepruefteEingabe, vertrag: SuchkernEingabevertrag): Anfrage {
  const sid = sz.id;
  const reqs: Anforderung[] = [];
  const facts: Fakt[] = [];
  const receipt: Quittung[] = [];
  const herkunft: Record<string, string> = {};
  const src = [`scenario:${sz.id}`];
  const topic = `topic:${sz.id}`;
  const werte = new Map<string, unknown>(sz.paare);
  const zuhause = werte.has('handlung_zuhause');

  const req = (key: string, op: string, expected: unknown, o: { force?: Kraft; subject?: 'candidate' | 'context'; scope?: Geltung; art?: string } = {}) => {
    const rid = `${sid}:r${reqs.length + 1}`;
    reqs.push({ id: rid, key, operator: op, expected, force: o.force ?? 'hard', scope: o.scope ?? {}, subject: o.subject ?? 'candidate', source_refs: src });
    if (o.art) herkunft[rid] = o.art;
    return rid;
  };
  const fact = (key: string, value: unknown, scope?: Geltung, state = 'known') => {
    facts.push({ key, value, scope: scope ?? {}, state, review: 'user_stated', source_refs: src, coverage: state === 'known' ? 'complete' : 'partial' });
    return `fact:${facts.length}`;
  };

  sz.paare.forEach(([k, w], i) => {
    const ziele: string[] = [];
    let art = 'anforderung';
    if (k === 'handlung_zuhause') {
      ziele.push(req('actions', 'contains', { actor: 'learners', action: w, object: topic }, { scope: { time_window_ref: 'phase:zuhause' }, art: 'ausdruecklich' }));
    } else if (k === 'handlung' || k === 'handlung2') {
      ziele.push(req('actions', 'contains', { actor: 'learners', action: w, object: topic }, { art: 'ausdruecklich' }));
    } else if (k === 'zeit_zuhause') {
      ziele.push(fact('available_time_seconds', (w as number) * 60, { time_window_ref: 'phase:zuhause' }));
      art = 'fakt';
    } else if (k === 'lehrkraft_handlung') {
      ziele.push(req('actions', 'contains', { actor: 'instructor', action: 'act.execute_procedure', object: topic }, { art: 'ausdruecklich' }));
    } else if (k === 'anzahl') {
      ziele.push(fact('participants', w));
      art = 'fakt';
    } else if (k === 'zeit') {
      ziele.push(fact('available_time_seconds', (w as number) * 60));
      art = 'fakt';
      if (zuhause) ziele.push(fact('available_time_seconds', (w as number) * 60, { time_window_ref: 'phase:praesenz' }));
    } else if (k === 'raum') {
      ziele.push(fact('resource_capabilities', sortiert(w as string[])));
      art = 'fakt';
    } else if (k === 'austausch') {
      ziele.push(req('grouping', 'contains', 'austausch'));
    } else if (k === 'wahl') {
      ziele.push(req('choice_options', 'contains', w));
    } else if (k === 'faehigkeit_lesen' || k === 'faehigkeit_schreiben') {
      ziele.push(fact(k.endsWith('lesen') ? 'supports_reading' : 'supports_writing', w));
      art = 'fakt';
    } else if (k === 'teilnahme_zeit') {
      ziele.push(req('allowed_contexts', 'contains', 'asynchron'));
    } else if (k === 'teilnahme_ort') {
      ziele.push(req('allowed_contexts', 'contains', 'distanz'));
    } else if (k === 'ki') {
      ziele.push(req('ai_use', 'eq', w));
    } else if (k === 'geraete') {
      art = 'fakt';
      if (w === 'je_person') {
        const n = werte.get('anzahl');
        ziele.push(istGanzzahlOhneBool(n) ? fact('devices', n) : fact('devices', null, undefined, 'unknown'));
      } else if (w === null) {
        ziele.push(fact('devices', null, undefined, 'unknown'));
      } else {
        ziele.push(fact('devices', w));
      }
    } else if (k === 'geraete_nutzung') {
      ziele.push(req('material_types', 'contains', 'geraet'));
    } else if (k === 'netz') {
      ziele.push(w !== null ? fact('network', w) : fact('network', null, undefined, 'unknown'));
      art = 'fakt';
    } else if (k === 'netz_zuhause') {
      const wert = NETZ_ZUHAUSE[w as string];
      ziele.push(fact('network', wert, { time_window_ref: 'phase:zuhause' }, wert !== null ? 'known' : 'unknown'));
      art = 'fakt';
    } else if (k === 'ausschluss') {
      ziele.push(req('grouping', 'not_contains', 'nur-gruppe'));
    } else if (k === 'nachweis') {
      ziele.push(req('evidence_channels', 'contains', 'response'));
    } else if (k === 'nachweis_zweck') {
      ziele.push(req('methods', 'contains', 'zweck:diagnose', { force: 'soft' }));
    } else if (k === 'aufgabenrahmen') {
      ziele.push(req('methods', 'contains', 'rahmen:fall', { force: 'hard' }));
    } else if (k === 'struktur') {
      ziele.push(req('methods', 'contains', `struktur:${w}`));
    } else if (k === 'funktion' || k === 'darstellung') {
      ziele.push(req('methods', 'contains', `${k}:${w}`, { force: 'soft' }));
    } else if (k === 'vorwissen') {
      ziele.push(fact('prior_knowledge', VORWISSEN[w as string]));
      art = 'fakt';
    } else if (k === 'stufe') {
      ziele.push(fact('education_context', STUFE(w)));
      art = 'fakt';
    } else if (k === 'risiko') {
      ziele.push(req('safety_cleared', 'eq', true, { subject: 'context' }));
    } else if (k === 'teilgruppe_bewegung' || k === 'teilgruppe_hoeren') {
      const geltung = { participant_set_ref: `teilgruppe:${k.split('_')[1]}` };
      ziele.push(fact('participants', w, geltung));
      ziele.push(req(k.endsWith('bewegung') ? 'supports_movement' : 'supports_hearing', 'eq', true, { scope: geltung }));
    } else if (k === 'lehrende') {
      ziele.push(fact('supervisors', w));
      art = 'fakt';
    } else if (k === 'angebotsgroesse') {
      art = 'anforderung_groesse';
    } else if (k === 'termine') {
      art = 'groesse_hinweis';
    } else {
      // Kontextkategorien des Vertrags
      const spec = vertrag.kategorien[k];
      ziele.push(req('ext:' + k, 'eq', w, { force: spec.kraft === 'hart' ? 'hard' : 'context' }));
      art = 'kontext';
    }
    receipt.push({ quelle: { index: i, kategorie: k, wert: w }, ziele, art, bedeutung: bedeutung(vertrag, k, w) });
  });

  const a: Anfrage = {
    id: `request:${sid}`,
    version: PRUEFER_VERSION,
    source_refs: src,
    requirements: reqs,
    facts,
    original_input: { text: sz.text, angaben: sz.paare.map(([k, w]) => [k, w] as SuchkernPaar), absicht: sz.absicht, vertrag: vertrag.version },
    projection_receipt: receipt,
    _herkunft: herkunft,
    _text: sz.text,
    _absicht: sz.absicht,
    _teilnehmende: null
  };
  if (werte.has('angebotsgroesse')) {
    a._groesse = werte.get('angebotsgroesse') as string;
    a._groesse_force = 'hard';
  } else {
    const termine = (werte.get('termine') as number) || 1;
    const zeit = (werte.get('zeit') as number) || 0;
    const je = zeit / termine;
    if (je >= 180 || termine >= 3) {
      a._groesse = je >= 180 ? 'block' : 'reihe';
      a._groesse_force = 'soft';
    }
  }
  const n = werte.get('anzahl');
  a._teilnehmende = istGanzzahlOhneBool(n) ? n : null;
  return a;
}

/** Eine vom Planenden genannte Lernhandlung (nicht aus Werkzeugen abgeleitet, keine Lehrkrafthandlung). */
function hatHandlung(a: Anfrage): boolean {
  return a.requirements.some(
    (r) => r.key === 'actions' && a._herkunft[r.id] === 'ausdruecklich' && (r.expected as { actor?: string }).actor === 'learners'
  );
}

/** Anfrage ohne Felder mit `_`-Präfix, wie sie der Prüfer sieht. */
function sauber(a: Anfrage): PrueferAnfrage {
  return ohneUnterstrich(a) as unknown as PrueferAnfrage;
}

// ------------------------------------------------------------------ Bindung (praxistest07.binden + kern30.binden)
function binden(a: Anfrage, katalog: SuchkernVariante[]): Kandidat[] {
  const ersteHandlung = a.requirements.find((r) => r.key === 'actions');
  const obj = ersteHandlung ? (ersteHandlung.expected as { object: string }).object : null;
  const teilgruppen = new Map<string, [string, string]>();
  for (const r of a.requirements) {
    if (r.subject === 'candidate' && r.scope && 'participant_set_ref' in r.scope) {
      const ref = r.scope.participant_set_ref;
      teilgruppen.set(`${r.key}\u0000${ref}`, [r.key, ref]);
    }
  }
  return katalog.map((c) => {
    const c2 = kopie(ohneUnterstrich(c)) as unknown as Kandidat;
    for (const f of c2.facts) {
      if (f.key === 'actions' && obj) {
        for (const h of f.value as { object: string }[]) if (h.object === 'param:gegenstand') h.object = obj;
      }
    }
    for (const r of c2.requirements) {
      if (r.expected === 'param:teilnehmende') r.expected = a._teilnehmende !== null ? a._teilnehmende : 1;
    }
    // Teilgruppen-Geltung: die ungeltende Eigenschaft der Variante gilt für die genannte Teilgruppe
    for (const [key, ref] of teilgruppen.values()) {
      for (const f of c2.facts.filter((f) => f.key === key && (!f.scope || Object.keys(f.scope).length === 0))) {
        c2.facts.push({ ...f, scope: { participant_set_ref: ref } });
      }
    }
    return c2;
  });
}

// ------------------------------------------------------------------ Kuration (Modus kuratiert)
interface Kurationsstand {
  katalog: SuchkernVariante[];
  kuratiertIds: Set<string>;
  eignungIds: Set<string>;
}

/** Eine geprüfte Kurationsaussage hat nicht die Form, die ihr Merkmal verlangt. Sie wird nie still umgedeutet. */
export class SuchkernKurationFehler extends Error {
  constructor(meldung: string) {
    super(meldung);
    this.name = 'SuchkernKurationFehler';
  }
}

const VARIANT_REF = /^variant:[^:]+:[^:]+$/;

/**
 * Formprüfung einer geprüften Aussage vor der Anwendung. Die Referenz bricht bei solchen Aussagen mit einem
 * Laufzeitfehler ab; hier ist es ein benannter Fehler, damit nie eine Aussage in einen falschen Zweig fällt.
 */
function pruefeKurationsaussage(a: SuchkernAussage, i: number): void {
  const wo = `Kurationsaussage ${i + 1} (${String(a?.attribute_id)})`;
  const istObj = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);
  const fehler = (m: string): never => {
    throw new SuchkernKurationFehler(`${wo}: ${m}`);
  };
  if (!istObj(a.scope) || typeof a.scope.variant_ref !== 'string' || !VARIANT_REF.test(a.scope.variant_ref)) {
    fehler('scope.variant_ref muss die Form variant:<methode>:<variante> haben');
  }
  const w = a.value;
  switch (a.attribute_id) {
    case 'F03':
      if (typeof w !== 'string') fehler('Wert muss die Kennung einer Lernhandlung sein');
      break;
    case 'F05':
      if (typeof w !== 'string' || !w.includes(':')) fehler('Wert muss eine Kennung der Form <vokabular>:<begriff> sein');
      break;
    case 'F44': {
      if (!istObj(w) || !istObj(w.left) || typeof w.left.attribute_id !== 'string') fehler('Wert muss eine Beziehung mit left.attribute_id sein');
      const links = ((w as Record<string, unknown>).left as Record<string, unknown>).attribute_id as string;
      if (['F14', 'F37'].includes(links) && (!istObj((w as Record<string, unknown>).right) || !('literal' in ((w as Record<string, unknown>).right as object)))) {
        fehler('Beziehung zu F14 oder F37 braucht right.literal');
      }
      break;
    }
    case 'F40':
      if (typeof w === 'string') {
        if (!Object.hasOwn(RAUM_VON, w)) fehler(`unbekannter Raumbegriff ${JSON.stringify(w)}`);
      } else if (!istObj(w) || typeof w.local_term_ref !== 'string') fehler('Wert muss ein Raumbegriff oder ein Objekt mit local_term_ref sein');
      break;
    case 'F15':
      if (!istObj(w) || typeof w.capability !== 'string') fehler('Wert muss ein Objekt mit capability sein');
      break;
    default:
      break;
  }
}

/** Wendet geprüfte Aussagen auf den (ungeprüften) Katalog an (Referenz `kuration_anwenden`). */
export function kurationAnwenden(katalog: SuchkernVariante[], assertions: SuchkernAussage[]): Kurationsstand {
  const kat = kopie(katalog);
  const kuratiertIds = new Set<string>();
  const eignungIds = new Set<string>();
  const aussagen = assertions.filter((a) => a.review?.status === 'reviewed'); // ungeprüfte Daten heben nie hoch
  const jeVariante = new Map<string, SuchkernAussage[]>();
  aussagen.forEach(pruefeKurationsaussage);
  for (const a of aussagen) {
    const vref = (a.scope.variant_ref as string | undefined) ?? '';
    const teile = vref.split(':');
    const [pid, varName] = [teile[1], teile[2]];
    const vid = varName === 'grundform' ? pid : `${pid}:${varName}`;
    if (!jeVariante.has(vid)) jeVariante.set(vid, []);
    jeVariante.get(vid)!.push(a);
  }
  for (const c of kat) {
    const liste = jeVariante.get(c.variant_id) ?? [];
    if (!liste.length) continue;
    const akteur = new Map<unknown, string>();
    for (const a of liste) if (a.attribute_id === 'F05') akteur.set(a.subject_ref, (a.value as string).split(':').slice(1).join(':'));
    const aktionen = liste
      .filter((a) => a.attribute_id === 'F03')
      .map((a) => ({ actor: akteur.get(a.subject_ref) ?? 'learners', action: a.value as string, object: 'param:gegenstand' }));
    for (const f of c.facts) {
      if (f.key === 'actions' && (!f.scope || Object.keys(f.scope).length === 0) && aktionen.length) {
        const geprueft = new Set(aktionen.map((x) => `${x.actor}\u0000${x.action}`));
        const bisher = (f.value as { actor: string; action: string }[]).map((x) => `${x.actor}\u0000${x.action}`);
        if (bisher.every((x) => geprueft.has(x))) {
          f.value = aktionen;
          f.review = 'reviewed';
        }
      }
    }
    for (const a of liste) {
      const wert = a.value;
      const w = (typeof wert === 'object' && wert !== null ? wert : {}) as Record<string, unknown>;
      let r: Anforderung | undefined;
      const links = w.left as { attribute_id?: string } | undefined;
      if (a.attribute_id === 'F44' && links && ['F14', 'F37'].includes(links.attribute_id ?? '')) {
        const key = links.attribute_id === 'F14' ? 'participants' : 'available_time_seconds';
        r = c.requirements.find((x) => x.key === key && x.operator === w.op && (!x.scope || Object.keys(x.scope).length === 0));
        if (r) r.expected = (w.right as { literal: unknown }).literal;
      } else if (a.attribute_id === 'F44' && links && ['F51', 'F53'].includes(links.attribute_id ?? '')) {
        const key = links.attribute_id === 'F53' ? 'prior_knowledge' : 'education_context';
        r = c.requirements.find((x) => x.key === key && x.force === 'soft');
        if (r && a.statement_role === 'offer') eignungIds.add(r.id);
      } else if (a.attribute_id === 'F40') {
        const slug = typeof wert === 'string' ? RAUM_VON[wert] : String((w.local_term_ref as string | undefined) ?? '').split(':').pop();
        r = c.requirements.find((x) => x.key === 'resource_capabilities' && x.expected === slug);
      } else if (a.attribute_id === 'F41') {
        r = c.requirements.find((x) => x.key === 'devices');
      } else if (a.attribute_id === 'F15') {
        const key = w.capability === 'cap.create_text' ? 'supports_writing' : 'supports_reading';
        r = c.requirements.find((x) => x.key === key);
      }
      if (r) kuratiertIds.add(r.id);
    }
  }
  return { katalog: kat, kuratiertIds, eignungIds };
}

// ------------------------------------------------------------------ Prüfen (ein Einstieg, symmetrisches Vertrauen)
/** Der Prüfer weist die aus Anfrage und Katalog gebaute Eingabe ab: ein Fehler in den Katalogdaten, kein Eingabefehler. */
export class SuchkernPrueferFehler extends Error {
  constructor(meldung: string) {
    super(meldung);
    this.name = 'SuchkernPrueferFehler';
  }
}
const PruefFehler = SuchkernPrueferFehler;

function pruefen(a: Anfrage, kandidaten: Kandidat[], modus: SuchkernModus, kuratiertIds: Set<string>): Kandidatenergebnis[] {
  const res = check(sauber(a), kandidaten);
  if (res.input_status !== 'valid') throw new PruefFehler(`${a.id}: Prüfer weist die Eingabe ab: ${JSON.stringify(res.errors.slice(0, 3))}`);
  const cands = res.candidates;
  if (a._groesse) {
    const gran = new Map(kandidaten.map((c) => [c.variant_id, c.granularity]));
    const kraft = a._groesse_force ?? 'hard';
    const quellen = sortiert(new Set([...a.source_refs, 'regel:suche_regeln_3.0#angebotsgroesse']));
    for (const c of cands) {
      const g = gran.get(c.variant_id);
      const ok = g === 'sequence' || g === 'programme' || (a._groesse === 'reihe' && WIEDERHOLBAR.has(c.variant_id));
      c.requirement_results.push({
        requirement_id: `${a.id}:groesse`,
        key: 'granularity',
        force: kraft,
        origin: kraft === 'hard' ? 'catalog' : 'request',
        source_refs: [...quellen],
        fact_source_refs: [`repo:${basis(c.variant_id)}.json#granularity`],
        result: ok ? 'pass' : 'fail',
        reason: 'Angebotsgröße ' + (kraft === 'hard' ? 'genannt' : 'erschlossen, Hinweis')
      } as Befund);
      c.status = aggregate(c.requirement_results);
    }
  }
  for (const c of cands) {
    for (const r of c.requirement_results) {
      if (modus === 'kuratiert' && kuratiertIds.has(r.requirement_id)) continue; // geprüfte Katalogbedingung darf ausschließen
      if (r.origin === 'catalog' && r.result === 'fail' && r.force === 'hard') r.result = 'unknown';
    }
    c.status = aggregate(c.requirement_results);
  }
  return cands;
}

// ------------------------------------------------------------------ Zusageklassen, Achsen
function ursachen(c: Kandidatenergebnis) {
  const softFail = c.requirement_results.filter((r) => r.force === 'soft' && r.result === 'fail');
  return {
    praeferenzkonflikt: softFail.filter((r) => r.origin !== 'catalog'),
    katalogvorbehalt: softFail.filter((r) => r.origin === 'catalog'),
    wunsch_unbelegt: c.requirement_results.filter((r) => r.force === 'soft' && r.origin === 'request' && offenOderUngeprueft(r))
  };
}

function achsen(c: Kandidatenergebnis): SuchkernListeneintrag['achsen'] {
  const out = {} as SuchkernListeneintrag['achsen'];
  for (const [name, keys] of Object.entries(ACHSE) as [keyof typeof ACHSE, Set<string>][]) {
    let rows = c.requirement_results.filter((r) => keys.has(r.key) || (name === 'didaktik' && r.origin === 'catalog' && r.force === 'soft'));
    if (name !== 'didaktik') rows = rows.filter((r) => !(r.origin === 'catalog' && r.force === 'soft'));
    if (!rows.length) out[name] = 'ohne_befund';
    else if (rows.some((r) => r.result === 'fail' && pflicht(r))) out[name] = 'verletzt';
    else if (rows.some((r) => r.result === 'fail')) out[name] = 'vorbehalt';
    else if (rows.some((r) => offenOderUngeprueft(r) && (pflicht(r) || name === 'didaktik'))) out[name] = 'offen';
    else out[name] = name === 'didaktik' ? 'kein_bekannter_vorbehalt' : 'erfüllt';
  }
  return out;
}

function klasse(c: Kandidatenergebnis, handlung: boolean): SuchkernKlasse {
  if (c.status === 'infeasible') return 'Konflikt';
  if (!handlung) return 'Idee'; // ohne genannte Lernhandlung keine Eignungsaussage
  if (c.status === 'feasible') {
    const handlungGeprueft = c.requirement_results.some((r) => r.key === 'actions' && r.result === 'pass');
    if (!handlungGeprueft) return 'zu klären';
    const u = ursachen(c);
    return u.praeferenzkonflikt.length || u.katalogvorbehalt.length || u.wunsch_unbelegt.length ? 'gestützt mit Vorbehalt' : 'gestützt';
  }
  return 'zu klären';
}

function datengrundlage(cand: Kandidat): SuchkernListeneintrag['datengrundlage'] {
  const st = new Set(cand.facts.map((f) => f.review));
  if ([...st].every((x) => x === 'reviewed')) return 'geprüft';
  return st.has('reviewed') ? 'teilweise geprüft' : 'ungeprüft';
}

// ------------------------------------------------------------------ Suche
export function erstelleSuche(daten: SuchkernSuchdaten): SuchkernSuche {
  const vertrag = daten.vertrag;
  const aktionen: ReadonlySet<string> = new Set(
    'terms' in (daten.aktionen as object) ? (daten.aktionen as { terms: { id: string }[] }).terms.map((t) => t.id) : (daten.aktionen as Iterable<string>)
  );
  const grundkatalog = kopie(daten.katalog);
  const ids = grundkatalog.map((c) => c.variant_id);
  const textnaehe = new Textnaehe(daten.dokumente, [...new Set(ids)]);

  const standCache = new Map<SuchkernModus, { kat: Kurationsstand; stand: SuchkernKatalogstand }>();
  const fuerModus = (modus: SuchkernModus) => {
    let e = standCache.get(modus);
    if (!e) {
      const kat: Kurationsstand =
        modus === 'kuratiert'
          ? kurationAnwenden(grundkatalog, daten.kuratiert?.assertions ?? [])
          : { katalog: grundkatalog, kuratiertIds: new Set(), eignungIds: new Set() };
      // Katalogstand vor der Bindung: darf nicht von der Anfrage abhängen
      const roh = pythonJson(kat.katalog.map((c) => ohneUnterstrich(c)), { sortKeys: true });
      const stand: SuchkernKatalogstand = {
        modus,
        sha256: sha256Hex(roh),
        varianten: kat.katalog.length,
        katalogrevision: modus === 'kuratiert' ? daten.kuratiert?.katalogrevision ?? null : null
      };
      e = { kat, stand };
      standCache.set(modus, e);
    }
    return e;
  };

  function beantworten(eingabe: SuchkernEingabe | SuchkernPaareingabe, modus: SuchkernModus = 'streng', optionen: SuchkernPruefOptionen = {}): SuchkernAntwort {
    if (modus !== 'streng' && modus !== 'kuratiert') throw new SuchkernEingabeFehler(`Modus ${String(modus)} wird nicht angeboten (zulässig: streng, kuratiert); pilot gibt es nur in Tests der Referenz`, 'modus');
    const geprueft = pruefeEingabe(eingabe, vertrag, aktionen, optionen);
    const a = anfrage(geprueft, vertrag);
    const handlung = hatHandlung(a);
    if (!handlung && a._absicht === 'zielpassung') {
      return { anfrage: geprueft.id, anfrage_ref: a.id, original_input: a.original_input, version: SUCHKERN_VERSION, ergebnis: 'rueckfrage', frage: FRAGE_HANDLUNG, liste: [] };
    }
    const { kat: kurStand, stand } = fuerModus(modus);
    const geb = binden(a, kurStand.katalog);
    // kat: Varianten mit gebundenen Fakten und Anforderungen, aber mit `_`-Feldern (Vorbereitung)
    const kat = new Map<string, SuchkernVariante>();
    for (const c of kurStand.katalog) kat.set(c.variant_id, c);
    const gebunden = new Map<string, SuchkernVariante>();
    for (const c of geb) gebunden.set(c.variant_id, { ...kat.get(c.variant_id)!, facts: c.facts, requirements: c.requirements });
    const cands = pruefen(a, geb, modus, kurStand.kuratiertIds);

    const anfrageReqs = new Map(a.requirements.map((r) => [r.id, r]));
    const katReqs = new Map<string, Map<string, Anforderung>>();
    for (const [vid, c] of gebunden) katReqs.set(vid, new Map(c.requirements.map((r) => [r.id, r])));
    const tq = textnaehe.anfrage(a._text);

    /** Merkmale vorläufig verletzter harter Pflichten je Methode (nur mit optionen.vorlaeufig ausgegeben). */
    const verletzt = new Map<string, string[]>();
    // Ordnungsschlüssel (Referenz `schluessel`, Variante 'klassen'), je Kandidat einmal
    const schluesselVon = (c: Kandidatenergebnis): (number | string)[] => {
      const cand = gebunden.get(c.variant_id)!;
      const cReqs = katReqs.get(c.variant_id)!;
      // vorlaeufig: Entwurfsbewertung offener Zeilen mit ungeprüften Daten, als wären sie geprüft
      const sk = { request: new Set<string>(), catalog: new Set<string>(), soft_pass: new Set<string>(), soft_fail: new Set<string>() };
      let vPass = 0;
      let vFail = 0;
      const alsGeprueft = (facts: Fakt[]) => facts.map((f) => ({ ...f, review: 'reviewed' }));
      for (const r of c.requirement_results) {
        if (r.result !== 'unknown' || r.origin === 'system') continue;
        if (r.force === 'soft') {
          if (r.origin !== 'request') continue;
          const src = anfrageReqs.get(r.requirement_id);
          if (src) {
            const facts = src.subject === 'candidate' ? cand.facts : a.facts;
            const res = evaluate(src, alsGeprueft(facts)).result;
            if (res === 'pass') sk.soft_pass.add(r.requirement_id);
            else if (res === 'fail') sk.soft_fail.add(r.requirement_id);
          }
          continue;
        }
        if (r.force !== 'hard') continue;
        const src = r.origin === 'catalog' ? cReqs.get(r.requirement_id) : anfrageReqs.get(r.requirement_id);
        if (!src) continue; // zählt als offen; die Zahl der offenen geht nicht in den Schlüssel ein
        const facts = src.subject === 'candidate' ? cand.facts : a.facts;
        const res = evaluate(src, alsGeprueft(facts)).result;
        if (res === 'fail') {
          vFail += 1;
          const liste = verletzt.get(c.variant_id) ?? [];
          if (!liste.includes(r.key)) liste.push(r.key);
          verletzt.set(c.variant_id, liste);
        }
        else if (res === 'pass') vPass += 1;
        else {
          const ident = `${r.key}\u0000${src.subject}\u0000${geltungsText(src.scope)}`;
          (r.origin === 'catalog' ? sk.catalog : sk.request).add(ident);
        }
      }
      const u = ursachen(c);
      const prefPass = c.requirement_results.filter(
        (r) => r.force === 'soft' && r.result === 'pass' && (r.origin !== 'catalog' || kurStand.eignungIds.has(r.requirement_id))
      ).length;
      const nKonflikt = u.praeferenzkonflikt.length + u.katalogvorbehalt.length;
      const t = -pyRound(textnaehe.naehe(tq, c.variant_id), 3);
      const nurKatalog = [...sk.catalog].filter((x) => !sk.request.has(x)).length;
      const unbelegt = c.requirement_results.filter(
        (r) =>
          r.force === 'soft' && r.origin === 'request' && offenOderUngeprueft(r) && !sk.soft_fail.has(r.requirement_id) && !sk.soft_pass.has(r.requirement_id)
      ).length;
      return [
        KLASSEN.indexOf(klasse(c, handlung)),
        nKonflikt + sk.soft_fail.size + unbelegt,
        vFail,
        0 - (prefPass + sk.soft_pass.size), // Python-int: kein -0
        sk.request.size,
        nurKatalog,
        0 - vPass,
        t,
        cand._vorbereitung as number,
        c.variant_id
      ];
    };
    const schluessel = new Map(cands.map((c) => [c.variant_id, schluesselVon(c)]));
    const vergleiche = (x: (number | string)[], y: (number | string)[]) => {
      for (let i = 0; i < x.length; i++) {
        const p = x[i];
        const q = y[i];
        if (typeof p === 'string' || typeof q === 'string') {
          const v = pyVergleich(String(p), String(q));
          if (v) return v;
        } else if (p !== q) return p < q ? -1 : 1;
      }
      return 0;
    };
    const liste = [...cands].sort((x, y) => vergleiche(schluessel.get(x.variant_id)!, schluessel.get(y.variant_id)!));

    const frage = naechsteFrage(a, liste, katReqs, anfrageReqs);
    return {
      anfrage: geprueft.id,
      anfrage_ref: a.id,
      original_input: a.original_input,
      version: SUCHKERN_VERSION,
      ergebnis: 'liste',
      naechste_frage: frage,
      katalogstand: { ...stand },
      zusagegrenzen: { ...ZUSAGEGRENZEN },
      ...(optionen.vorlaeufig ? { vorlaeufig_verletzt: Object.fromEntries([...verletzt].sort(([x], [y]) => pyVergleich(x, y))) } : {}),
      liste: liste.map((c) => {
        const u = ursachen(c);
        const t = schluessel.get(c.variant_id)!;
        const rang = Object.fromEntries(RANGNAMEN.map((n, i) => [n, t[i]]));
        return {
          variant_id: c.variant_id,
          status: c.status,
          klasse: klasse(c, handlung),
          achsen: achsen(c),
          datengrundlage: datengrundlage(gebunden.get(c.variant_id)!),
          rang,
          entscheidungsnachweis: entscheidungsnachweis(a, c, katReqs.get(c.variant_id)!, anfrageReqs),
          nachweise: c.requirement_results
            .filter((r) => r.origin === 'request' || r.origin === 'catalog')
            .map((r) => ({
              anforderung: r.requirement_id,
              merkmal: r.key,
              kraft: r.force,
              ergebnis: r.result,
              herkunft: r.origin as 'request' | 'catalog',
              quelle: sortiert(r.source_refs ?? []),
              fakt_quelle: sortiert(r.fact_source_refs ?? [])
            })),
          praeferenzkonflikte: u.praeferenzkonflikt.map((r) => r.requirement_id),
          katalogvorbehalte: u.katalogvorbehalt.map((r) => r.requirement_id),
          wuensche_unbelegt: u.wunsch_unbelegt.map((r) => r.requirement_id),
          offen: c.requirement_results.filter((r) => pflicht(r) && offenOderUngeprueft(r)).map((r) => r.requirement_id)
        };
      })
    };
  }

  return { vertrag, aktionen, beantworten };
}

// ------------------------------------------------------------------ Nächste Frage
/** Die fehlende Angabe, die die meisten Varianten offen hält; nur, was der Planende nicht genannt hat. */
function naechsteFrage(
  a: Anfrage,
  cands: Kandidatenergebnis[],
  katReqs: Map<string, Map<string, Anforderung>>,
  anfrageReqs: Map<string, Anforderung>
): SuchkernNaechsteFrage | null {
  const gegeben = new Set(a.facts.filter((f) => f.state === 'known').map((f) => `${f.key}\u0000${geltungsText(f.scope)}`));
  const zaehler = new Map<string, { key: string; geltung: string; scope: Geltung; n: number }>();
  for (const c of cands) {
    if (c.status === 'infeasible') continue;
    const fehlend = new Map<string, { key: string; geltung: string; scope: Geltung }>();
    for (const r of c.requirement_results) {
      if (!offenOderUngeprueft(r) || !pflicht(r)) continue;
      const src = katReqs.get(c.variant_id)?.get(r.requirement_id) ?? anfrageReqs.get(r.requirement_id);
      if (!src || src.subject !== 'context') continue;
      const geltung = geltungsText(src.scope);
      const ident = `${src.key}\u0000${geltung}`;
      if (!gegeben.has(ident) && src.key in FRAGEN) fehlend.set(ident, { key: src.key, geltung, scope: src.scope ?? {} });
    }
    for (const [ident, x] of fehlend) {
      const z = zaehler.get(ident);
      if (z) z.n += 1;
      else zaehler.set(ident, { ...x, n: 1 });
    }
  }
  if (!zaehler.size) return null;
  const sortiertZ = [...zaehler.values()].sort((x, y) => y.n - x.n || pyVergleich(x.key, y.key) || pyVergleich(x.geltung, y.geltung));
  const [erste, ...rest] = sortiertZ;
  return {
    merkmal: erste.key,
    geltung: JSON.parse(JSON.stringify(erste.scope)) as Geltung,
    frage: FRAGEN[erste.key],
    haelt_offen: erste.n,
    weitere: rest.slice(0, 3).map((z) => ({ merkmal: z.key, haelt_offen: z.n }))
  };
}

// ------------------------------------------------------------------ Entscheidungsnachweis
/**
 * Vollständige Kette je genannter Angabe: Paar → Vertragsziel (Anforderung oder Fakt) → jede Prüfzeile, die es nutzt →
 * Ergebnis → Wirkung auf den Status. Angaben ohne nutzende Zeile: 'ohne_wirkung'.
 */
function entscheidungsnachweis(
  a: Anfrage,
  c: Kandidatenergebnis,
  candReqs: Map<string, Anforderung>,
  anfrageReqs: Map<string, Anforderung>
): SuchkernEntscheidungsschritt[] {
  const zeilen = c.requirement_results.map((r) => {
    const src = candReqs.get(r.requirement_id) ?? anfrageReqs.get(r.requirement_id);
    return { r, subj: src?.subject, sc: geltungsText(src?.scope) };
  });
  const out: SuchkernEntscheidungsschritt[] = [];
  for (const e of a.projection_receipt) {
    const befunde: SuchkernEntscheidungsbefund[] = [];
    for (const ziel of e.ziele) {
      let treffer: Befund[];
      if (ziel.startsWith('fact:')) {
        const f = a.facts[Number(ziel.split(':')[1]) - 1];
        const geltung = geltungsText(f.scope);
        treffer = zeilen.filter((z) => z.r.key === f.key && z.subj === 'context' && z.sc === geltung).map((z) => z.r);
      } else {
        treffer = zeilen.filter((z) => z.r.requirement_id === ziel).map((z) => z.r);
      }
      for (const r of treffer) {
        befunde.push({
          ziel,
          befund: r.requirement_id,
          herkunft: r.origin as string,
          kraft: r.force,
          ergebnis: r.result,
          wirkung: WIRKUNG[`${r.force}|${r.result}`] ?? 'ohne_wirkung'
        });
      }
    }
    const wirkungen = sortiert(new Set(befunde.map((b) => b.wirkung)));
    out.push({
      angabe: e.quelle.index,
      kategorie: e.quelle.kategorie,
      wert: e.quelle.wert,
      ziele: e.ziele,
      befunde,
      wirkung: wirkungen.length ? wirkungen : ['ohne_wirkung']
    });
  }
  return out;
}
