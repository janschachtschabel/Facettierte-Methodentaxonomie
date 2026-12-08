/**
 * Anzeigehelfer für FMT 3.0 (reine Funktionen, ohne fs; für Web und Server).
 * Die Methodenanzeige ordnet die Aussagen nach den sechs Sichten und gibt jeden Wert im Klartext aus (D10).
 */
import { personenspanne } from '../gruppe.js';
import {
  SICHT_REIHENFOLGE,
  type Aussage,
  type AussageStatus,
  type Begriff,
  type SuchkernAnzeigedaten,
  type Methode3Anzeige,
  type Review3,
  type Rolle3,
  type SichtId,
  type Suchfaehig,
  type Vokabular
} from './typen.js';

/* ---------- Begriffe ---------- */

const begriffsIndex = new WeakMap<Vokabular[], Map<string, Begriff>>();

/** Begriff nach Kennung über alle Vokabulare (Kennungen sind vokabularübergreifend eindeutig, Präfixe nicht immer). */
export function begriff(id: string, data: Pick<SuchkernAnzeigedaten, 'vokabulare'>): Begriff | undefined {
  let index = begriffsIndex.get(data.vokabulare);
  if (!index) {
    index = new Map(data.vokabulare.flatMap((v) => v.terms.map((t) => [t.id, t] as const)));
    begriffsIndex.set(data.vokabulare, index);
  }
  return index.get(id);
}

/** Label eines Begriffs; ohne Eintrag die Kennung selbst. */
export const begriffLabel = (id: string, data: Pick<SuchkernAnzeigedaten, 'vokabulare'>): string => begriff(id, data)?.pref_label_de ?? id;

/** Lokale Begriffe der Methodendatenbank („lokal:wandflaeche“): Label aus dem 2.1-Raumbedarf. */
const LOKAL_PRAEFIX = 'lokal:';

/* ---------- Werte in festen Formen ---------- */

/** F18 Arbeitsgruppierung, wie die Methodendatenbank sie aus der 2.1-Interaktion ableitet. */
export const GRUPPIERUNG_KLARTEXT: Record<string, string> = {
  einzeln: 'Einzelarbeit',
  paar: 'Partnerarbeit',
  'kleingruppe (kooperativ)': 'Kleingruppe, kooperativ strukturiert',
  'kleingruppe (ohne Struktur)': 'Kleingruppe ohne feste Struktur',
  'plenum (lehrergeleitet)': 'Plenum, lehrergeleitet',
  'plenum (lernendengeleitet)': 'Plenum, von Lernenden geleitet'
};

/** F19 Austausch. */
export const AUSTAUSCH_KLARTEXT: Record<string, string> = {
  austausch: 'Austausch unter den Lernenden'
};

/** F46 Granularität einer Musterverwendung. */
export const GRANULARITAET_KLARTEXT: Record<string, string> = {
  activity: 'Aktivität',
  sequence: 'Sequenz',
  programme: 'Programm'
};

/** F41 Kapazität: Ressource und Bezug. */
const RESSOURCE_KLARTEXT: Record<string, string> = { geraet: 'ein Gerät' };
const JE_KLARTEXT: Record<string, string> = { person: 'je Person', gruppe: 'je Gruppe' };

/** F44 prüfbare Bedingungen. */
const BEDINGUNG_KLARTEXT: Record<string, string> = { ki_nutzung: 'KI-Nutzung' };

/** F47: 3.0-Vokabular der Klassifikation → Schema der 2.1-Altwerte in data/vocab.json. */
export const ALTWERT_SCHEMA: Record<string, string> = {
  legacy_learning_functions: 'lernfunktion',
  icap: 'engagement',
  world_reference: 'weltbezug',
  guidance_profile: 'anleitung'
};

const zahl = (n: number) => n.toLocaleString('de-DE', { maximumFractionDigits: 1 });
const minuten = (s: number) => `${zahl(s / 60)} ${s === 60 ? 'Minute' : 'Minuten'}`;
const istObjekt = (w: unknown): w is Record<string, unknown> => Boolean(w) && typeof w === 'object' && !Array.isArray(w);
const hat = (w: Record<string, unknown>, ...k: string[]) => k.every((x) => x in w);

/** Lesbare Kurzform für alles, was keine bekannte Form hat (nie „[object Object]“). */
function kurzform(w: unknown, data: Pick<SuchkernAnzeigedaten, 'vokabulare'>): string {
  if (w === null || w === undefined) return 'keine Angabe';
  if (typeof w === 'boolean') return w ? 'ja' : 'nein';
  if (typeof w === 'number') return zahl(w);
  if (typeof w === 'string') return begriff(w, data)?.pref_label_de ?? w;
  if (Array.isArray(w)) return w.map((x) => kurzform(x, data)).join(', ') || 'keine Angabe';
  return Object.entries(w as Record<string, unknown>)
    .map(([k, v]) => `${k}: ${kurzform(v, data)}`)
    .join(', ');
}

/** Klartext eines einzelnen Zeichenkettenwerts (Begriff, lokaler Begriff, Gruppierung, Austausch). */
function textwert(w: string, data: SuchkernAnzeigedaten): string {
  const b = begriff(w, data);
  if (b) return b.pref_label_de;
  if (w.startsWith(LOKAL_PRAEFIX)) {
    const id = w.slice(LOKAL_PRAEFIX.length);
    const label = data.altwerte.raumbedarf?.werte[id] ?? id.replace(/[_-]/g, ' ');
    return `${label} (lokaler Begriff)`;
  }
  return GRUPPIERUNG_KLARTEXT[w] ?? AUSTAUSCH_KLARTEXT[w] ?? w;
}

/* ---------- zusammengesetzte Werte 3.2 (F17, F18, F20, F31, F33, F49, F51, F52) ---------- */

const PERSONEN_NOM: Record<string, string> = { lehrkraft: 'Lehrkraft', lernende: 'Lernende', gruppe: 'die Gruppe' };
const QUELLE_DAT: Record<string, string> = {
  peer: 'Mitlernenden',
  lehrkraft: 'der Lehrkraft',
  selbst: 'sich selbst',
  software: 'einer Software',
  lernende: 'Lernenden',
  gruppe: 'der Gruppe',
  publikum: 'dem Publikum',
  fachperson: 'einer Fachperson'
};
const KOOPERATION: Record<string, string> = { positive_interdependence: 'Positive Abhängigkeit', individual_responsibility: 'Individuelle Verantwortlichkeit' };
/** Wörter mit Umlaut oder Bindestrich; sonst großgeschrieben, Unterstriche als Leerzeichen. */
const WORT: Record<string, string> = {
  ausfuehrung: 'Ausführung', begruendung: 'Begründung', erklaerung: 'Erklärung', erklaerungsentwurf: 'Erklärungsentwurf', loesung: 'Lösung',
  uebungsaufgabe: 'Übungsaufgabe', verstaendnis: 'Verständnis', buddy_book: 'Buddy Book', concept_map: 'Concept-Map', mind_map: 'Mind-Map',
  peer_aufgabe: 'Peer-Aufgabe', ergaenzung: 'Ergänzung', erneute_erprobung: 'Erneute Erprobung', fortfuehrung: 'Fortführung', klaerung: 'Klärung',
  ueberarbeitung: 'Überarbeitung', ueberpruefung: 'Überprüfung'
};
const wort = (w: string) => WORT[w] ?? (w.charAt(0).toUpperCase() + w.slice(1)).replace(/_/g, ' ');
const und = (xs: string[]) => (xs.length < 2 ? xs.join('') : `${xs.slice(0, -1).join(', ')} und ${xs[xs.length - 1]}`);

function zusammengesetzt32(w: Record<string, unknown>, data: SuchkernAnzeigedaten): string | null {
  // F17 Entscheidungsrecht: Bereich, Modus, wer entscheidet.
  if (hat(w, 'bereich', 'modus') && typeof w.bereich === 'string' && typeof w.modus === 'string') {
    const halter = Array.isArray(w.halter) ? und(w.halter.map((h) => PERSONEN_NOM[String(h)] ?? String(h))) : '';
    return `${kurzform(w.bereich, data)}: ${kurzform(w.modus, data)}${halter ? ` (${halter})` : ''}`;
  }
  // F18 Gruppengröße.
  if (hat(w, 'groesse') && istObjekt(w.groesse) && typeof w.groesse.min === 'number') {
    const { min, max } = w.groesse as { min: number; max?: number | null };
    if (max === null || max === undefined) return `Gruppen ab ${min} Personen`;
    return min === max ? `Gruppen von ${min} Personen` : `Gruppen von ${min} bis ${max} Personen`;
  }
  // F20 Kernbedingung kooperativer Struktur.
  if (hat(w, 'condition') && typeof w.condition === 'string') {
    const m = typeof w.mechanism === 'string' && w.mechanism ? `: ${w.mechanism}` : '';
    return `${KOOPERATION[w.condition] ?? kurzform(w.condition, data)}${m}`;
  }
  // F31 Rückmeldung: von wem, an wen, wozu.
  if (hat(w, 'source_ref', 'recipient_ref') && typeof w.source_ref === 'string' && typeof w.recipient_ref === 'string') {
    const ziel = typeof w.target_ref === 'string' ? `, zu: ${wort(w.target_ref)}` : '';
    return `von ${QUELLE_DAT[w.source_ref] ?? w.source_ref} an ${PERSONEN_NOM[w.recipient_ref] ?? w.recipient_ref}${ziel}`;
  }
  // F33 Nutzung der Rückmeldung (oder ausdrücklich keine).
  if (hat(w, 'activity_ref') && typeof w.activity_ref === 'string') {
    return `${wort(w.activity_ref)}${typeof w.purpose === 'string' && w.purpose ? `: ${w.purpose}` : ''}`;
  }
  if (hat(w, 'no_follow_up') && w.no_follow_up === true) {
    return `keine Weiterarbeit vorgesehen${typeof w.reason === 'string' && w.reason ? `: ${w.reason}` : ''}`;
  }
  // F49 Aufgabenrahmen und Bezugspraktik.
  if (hat(w, 'kind') && typeof w.kind === 'string') {
    const teile = [kurzform(w.kind, data)];
    if (typeof w.reference_practice === 'string' && w.reference_practice) teile.push(`Bezugspraxis: ${w.reference_practice}`);
    if (typeof w.relevant_deviations === 'string' && w.relevant_deviations) teile.push(`Abweichungen: ${w.relevant_deviations}`);
    return teile.join('; ');
  }
  // F51 Bildungskontext, F52 Fach- oder Themenbereich.
  if (hat(w, 'sectors') && Array.isArray(w.sectors)) return kurzform(w.sectors, data);
  if (hat(w, 'local_label') && typeof w.local_label === 'string') return w.local_label;
  return null;
}

/**
 * Deutscher Klartext für den Wert einer Aussage. Deckt jede Wertform der 314 Methodendateien ab:
 * Begriffe (pref_label_de), lokale Begriffe, F14 Anzahl, F37 Dauer, F39 Wiederholung, F41 Kapazität, F44 Bedingung,
 * F46 Granularität, F47 Altwert aus FMT 2.1, F18/F19. Unbekannte Formen fallen auf eine lesbare Kurzform zurück.
 * Mit `endnutzer` entfallen die Herkunftsangaben aus FMT 2.1 (Reichweite, Altwert).
 */
export function wertKlartext(
  aussage: Pick<Aussage, 'merkmal' | 'wert'>,
  data: SuchkernAnzeigedaten,
  optionen: { endnutzer?: boolean } = {}
): string {
  const w = aussage.wert as unknown;
  if (typeof w === 'string') return textwert(w, data);
  if (!istObjekt(w)) return kurzform(w, data);

  // F14 Anzahl der Personen; max null heißt keine Obergrenze.
  if (hat(w, 'min', 'max') && typeof w.min === 'number' && (typeof w.max === 'number' || w.max === null)) {
    return personenspanne(w.min, w.max as number | null);
  }
  // F37 Dauer mit Bezugsgröße; die Mindestdauer bindet.
  if (hat(w, 'min_s', 'max_s') && typeof w.min_s === 'number' && typeof w.max_s === 'number') {
    const art = typeof w.art === 'string' ? `${begriffLabel(w.art, data)}: ` : '';
    const spanne = w.min_s === w.max_s ? minuten(w.min_s) : `${zahl(w.min_s / 60)} bis ${minuten(w.max_s)}`;
    return `${art}${spanne} (die Mindestdauer von ${minuten(w.min_s)} bindet)`;
  }
  // F39 Wiederholung.
  if (hat(w, 'termine_min') && typeof w.termine_min === 'number') {
    return `mindestens ${w.termine_min} ${w.termine_min === 1 ? 'Termin' : 'Termine'}`;
  }
  // F41 Kapazität.
  if (hat(w, 'ressource', 'je') && typeof w.ressource === 'string' && typeof w.je === 'string') {
    return `${RESSOURCE_KLARTEXT[w.ressource] ?? w.ressource} ${JE_KLARTEXT[w.je] ?? `je ${w.je}`}`;
  }
  // F44 prüfbare Bedingung.
  if (hat(w, 'bedingung', 'wert') && typeof w.bedingung === 'string') {
    return `${BEDINGUNG_KLARTEXT[w.bedingung] ?? w.bedingung}: ${kurzform(w.wert, data)}`;
  }
  // F46 Granularität mit Reichweite aus 2.1.
  if (hat(w, 'granularitaet') && typeof w.granularitaet === 'string') {
    const g = GRANULARITAET_KLARTEXT[w.granularitaet] ?? w.granularitaet;
    const r = typeof w.reichweite_2_1 === 'string' ? data.altwerte.reichweite?.werte[w.reichweite_2_1] ?? w.reichweite_2_1 : null;
    return r && !optionen.endnutzer ? `${g} (Reichweite des Bausteins: ${r})` : g;
  }
  // F47 Klassifikation mit Altwert aus 2.1.
  if (hat(w, 'vokabular', 'wert_2_1') && typeof w.vokabular === 'string' && typeof w.wert_2_1 === 'string') {
    const schema = data.altwerte[ALTWERT_SCHEMA[w.vokabular] ?? ''];
    const name = schema?.titel ?? data.vokabulare.find((v) => v.id === w.vokabular)?.label_de ?? w.vokabular;
    const wert = schema?.werte[w.wert_2_1] ?? w.wert_2_1;
    // Endnutzer brauchen die Herkunft nicht (Jan, 2026-12-03); sie steht in den Angaben zur Kuration.
    return optionen.endnutzer ? `${name}: ${wert}` : `${name} (Klassifikation des Bausteins): ${wert}`;
  }
  return zusammengesetzt32(w, data) ?? kurzform(w, data);
}

/* ---------- Rolle, Kraft, Status, Prüfstand, Suchfähigkeit ---------- */

const ROLLE: Record<Rolle3, string> = { bedingung: 'Bedingung', angebot: 'Angebot', interpretation: 'Interpretation', hinweis: 'Hinweis' };
export const rolleKlartext = (rolle: Rolle3 | string): string => (Object.hasOwn(ROLLE, rolle) ? (ROLLE as Record<string, string>)[rolle] : rolle);

const KRAFT: Record<string, string> = { hart: 'hart', weich: 'weich' };
export const kraftKlartext = (kraft: string): string => (Object.hasOwn(KRAFT, kraft) ? (KRAFT as Record<string, string>)[kraft] : kraft);

const STATUS: Record<AussageStatus, string> = {
  migriert: 'aus dem Baustein übernommen',
  korrigiert: 'korrigiert (Datenkorrektur)',
  abgeleitet: 'abgeleitet',
  'setzung (Pilot)': 'Setzung (Pilot)',
  vorschlag: 'Vorschlag, ungeprüft',
  ki_geprueft: 'vorläufig (von einer KI geprüft, nicht fachlich)'
};
export const statusKlartext = (status: AussageStatus | string): string => (Object.hasOwn(STATUS, status) ? (STATUS as Record<string, string>)[status] : status);

const REVIEW: Record<Review3, string> = { unreviewed: 'ungeprüft', reviewed: 'geprüft' };
export const reviewKlartext = (review: Review3 | string): string => (Object.hasOwn(REVIEW, review) ? (REVIEW as Record<string, string>)[review] : review);

const SUCHFAEHIG: Record<Suchfaehig, string> = {
  pilot: 'suchfähig (Pilot, Lernhandlung gesetzt)',
  vorschlag: 'Lernhandlung nur als Vorschlag',
  nein: 'keine Lernhandlung, noch nicht suchfähig'
};
export const suchfaehigKlartext = (s: Suchfaehig | string): string => (Object.hasOwn(SUCHFAEHIG, s) ? (SUCHFAEHIG as Record<string, string>)[s] : s);

/**
 * Stand der Lernhandlung nach den Aussagen (3.2.7), nicht nach dem gelieferten Feld `suchfaehig`: das stammt aus 3.0 und
 * nennt 241 Methoden „nein“, obwohl die KI-Kuration 3.2.2 ihnen eine Lernhandlung gibt. Setzung vor vorläufig vor
 * Vorschlag; ohne F03 „nein“ (bei bekannt leerer Lernhandlung „keine“).
 */
export type Suchstand = 'pilot' | 'vorlaeufig' | 'vorschlag' | 'keine' | 'nein';
export function suchstand(methode: Pick<Methode3Anzeige, 'merkmale' | 'ki_kuration'>): Suchstand {
  const st = new Set(lernhandlungen(methode).map((l) => l.status));
  if (st.has('setzung')) return 'pilot';
  if (st.has('vorlaeufig')) return 'vorlaeufig';
  if (st.has('vorschlag')) return 'vorschlag';
  return lernhandlungLeerBekannt(methode) ? 'keine' : 'nein';
}
const SUCHSTAND: Record<Suchstand, string> = {
  pilot: 'Lernhandlung gesetzt (Pilot)',
  vorlaeufig: 'Lernhandlung vorläufig (von einer KI geprüft, nicht fachlich)',
  vorschlag: 'Lernhandlung nur als Vorschlag',
  keine: 'bekannt ohne Lernhandlung (etwa Gruppenbildung)',
  nein: 'keine Lernhandlung, noch nicht suchfähig'
};
export const SUCHSTAENDE = Object.keys(SUCHSTAND) as Suchstand[];
export const suchstandKlartext = (s: Suchstand | string): string => (Object.hasOwn(SUCHSTAND, s) ? (SUCHSTAND as Record<string, string>)[s] : s);

/* ---------- Gruppierung nach Sichten ---------- */

export interface MerkmalAussagen {
  id: string;
  label: string;
  aussagen: Aussage[];
}

export interface SichtAussagen {
  sicht: SichtId;
  label: string;
  w: string[];
  merkmale: MerkmalAussagen[];
}

/**
 * Die Aussagen einer Methode nach der Standardsicht ihres Merkmals, in der Reihenfolge der sechs Sichten,
 * innerhalb nach Merkmalsnummer; Sichten ohne Aussage fehlen. Aussagen zu unbekannten Merkmalen fallen nicht weg,
 * sondern stehen am Ende unter „Ohne Sicht“ (kommt in den gelieferten Daten nicht vor).
 */
export function aussagenNachSicht(methode: Pick<Methode3Anzeige, 'merkmale'>, data: Pick<SuchkernAnzeigedaten, 'merkmale' | 'sichten'>): SichtAussagen[] {
  const sichtVon = new Map(data.sichten.assignments.map((z) => [z.attribute_id, z.default_view]));
  const labelVon = new Map(data.merkmale.map((m) => [m.id, m.label_de]));
  const nr = (id: string) => Number(id.replace(/\D/g, '')) || Number.MAX_SAFE_INTEGER;
  const je = new Map<string, Map<string, Aussage[]>>();
  for (const a of methode.merkmale) {
    const s = sichtVon.get(a.merkmal) ?? 'ohne';
    if (!je.has(s)) je.set(s, new Map());
    const m = je.get(s)!;
    if (!m.has(a.merkmal)) m.set(a.merkmal, []);
    m.get(a.merkmal)!.push(a);
  }
  const gruppe = (s: string, label: string, w: string[]): SichtAussagen | null => {
    const m = je.get(s);
    if (!m) return null;
    return {
      sicht: s as SichtId,
      label,
      w,
      merkmale: [...m.entries()].sort(([x], [y]) => nr(x) - nr(y)).map(([id, aussagen]) => ({ id, label: labelVon.get(id) ?? id, aussagen }))
    };
  };
  const out = SICHT_REIHENFOLGE.map((s) => gruppe(s, data.sichten.views[s].label, data.sichten.views[s].w));
  out.push(gruppe('ohne', 'Ohne Sicht', []));
  return out.filter((x): x is SichtAussagen => x !== null);
}

/* ---------- Lernhandlungen ---------- */

export interface Lernhandlung {
  /** Begriff aus dem Vokabular actions (act.*). */
  handlung: string;
  /**
   * Setzung (Pilot), Vorschlag (aus 2.3, wirkt nie als Filter) oder vorläufig (KI-Kuration 3.2.2, von einer KI geprüft,
   * nicht fachlich; Status ki_geprueft). Alle drei sind ungeprüft.
   */
  status: 'setzung' | 'vorschlag' | 'vorlaeufig';
}

/** Die Lernhandlungen (F03) einer Methode mit ihrem Status. */
export function lernhandlungen(methode: Pick<Methode3Anzeige, 'merkmale'>): Lernhandlung[] {
  return methode.merkmale
    .filter((a) => a.merkmal === 'F03' && typeof a.wert === 'string')
    .map((a) => ({
      handlung: a.wert as string,
      // Ein Vorschlag, den die KI-Prüfung 3.2.7 bestätigt hat, ist vorläufig wie eine KI-Kuration (beides nicht fachlich geprüft).
      status: a.status === 'ki_geprueft' || (a.status === 'vorschlag' && a.ki_bestaetigt) ? 'vorlaeufig' : a.status === 'vorschlag' ? 'vorschlag' : 'setzung'
    }));
}

/**
 * true, wenn die Methode bekannt keine Lernhandlung hat (etwa Gruppenbildung): keine F03-Aussage und die KI-Kuration 3.2.2
 * nennt ausdrücklich eine leere Liste. Das ist eine Angabe, keine Lücke; die App zeigt sie nicht als „offen“.
 */
export function lernhandlungLeerBekannt(methode: Pick<Methode3Anzeige, 'merkmale' | 'ki_kuration'>): boolean {
  const h = methode.ki_kuration?.baustein_3_2_2?.handlungen;
  return Array.isArray(h) && h.length === 0 && !methode.merkmale.some((a) => a.merkmal === 'F03');
}

/* ---------- Operative Merkmale der Suche ---------- */

/**
 * Namen der operativen Merkmale (Schlüssel der Bedingungen in Antworten der Suche: `nachweise[].merkmal`,
 * `naechste_frage.merkmal`) im Klartext, für „Noch offen: {bedingung}“ und Vorbehalte (MCP und Baukasten).
 */
export const MERKMAL_KLARTEXT: Record<string, string> = {
  actions: 'Lernhandlung',
  methods: 'Methode oder Darstellungsform',
  evidence_channels: 'Nachweis',
  choice_options: 'Wahlmöglichkeit',
  grouping: 'Sozialform',
  granularity: 'Angebotsgröße',
  participants: 'Anzahl der Lernenden',
  available_time_seconds: 'Zeit',
  resource_capabilities: 'Raumausstattung',
  devices: 'Geräte',
  network: 'Internetzugang',
  supports_writing: 'Schreiben',
  supports_reading: 'Lesen',
  supports_hearing: 'Hören',
  supports_movement: 'Bewegung',
  safety_cleared: 'Sicherheitsvoraussetzungen',
  supervisors: 'Lehrende oder Aufsicht',
  prior_knowledge: 'Vorwissen',
  education_context: 'Stufe oder Bildungsbereich',
  ai_use: 'KI-Einsatz',
  allowed_contexts: 'Teilnahme nach Zeit und Ort',
  material_types: 'Materialart',
  'system:catalog_scope_coverage': 'Abdeckung des Katalogs für diese Anfrage'
};

/** Klartext eines operativen Merkmals; unbekannte ohne Präfix ext:. */
export const merkmalKlartext = (k: string): string => MERKMAL_KLARTEXT[k] ?? k.replace(/^ext:/, '');

/**
 * Methods of a 3.0 answer asked only for a learning action whose action fits (zielpassung erfüllt, or the duty met
 * preliminarily while the data is unreviewed), in the order of the answer: the outside order `bevorzugt` of the
 * planner (Musterszenarien 2026-12-03, M1). Empty for a question back or an answer without list.
 */
export function bevorzugtAusSuche(antwort: unknown): string[] {
  const liste = (antwort as { liste?: unknown } | null)?.liste;
  if (!Array.isArray(liste)) return [];
  const ids: string[] = [];
  for (const e of liste as Array<{ variant_id?: string; achsen?: { zielpassung?: string }; rang?: { vorlaeufig_erfuellte_pflichten_negativ?: number } }>) {
    if (typeof e.variant_id !== 'string') continue;
    const k = e.variant_id.split(':')[0];
    const passt = e.achsen?.zielpassung === 'erfüllt' || (e.rang?.vorlaeufig_erfuellte_pflichten_negativ ?? 0) < 0;
    if (passt && !ids.includes(k)) ids.push(k);
  }
  return ids;
}
