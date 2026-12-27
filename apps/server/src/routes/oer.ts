import crypto from 'node:crypto';
import type { FastifyInstance } from 'fastify';
import type { ServerConfig } from '../config.js';
import { LruTtlCache } from '../llm/cache.js';

/**
 * Kachel-Format eines WLO-Treffers: alles, was eine Kachelanzeige braucht, einheitlich in REST, MCP und OpenAPI.
 * Fehlt ein Wert in WLO, steht null bzw. eine leere Liste; nichts wird ergänzt oder geraten.
 */
export interface WloKachel {
  /** Knoten-ID in WirLernenOnline (ersatzweise ein Hash der wwwurl). */
  id: string;
  titel: string;
  /** Beschreibung ohne HTML, auf höchstens 400 Zeichen gekürzt; null, wenn WLO keine nennt. */
  beschreibung: string | null;
  /** https-Link zum Vorschaubild in WLO; null ohne Bild oder bei einem bloßen Dateityp-Symbol. */
  vorschaubild: string | null;
  /** Schlagworte (cclom:general_keyword), ohne Doppelte. */
  schlagworte: string[];
  /** Lernressourcentyp im Klartext (ccm:oeh_lrt_aggregated_DISPLAYNAME), z. B. „Arbeitsblatt“. */
  inhaltstyp: string | null;
  /** Fächer im Klartext (ccm:taxonid_DISPLAYNAME). */
  fach: string[];
  /** Bildungsstufen im Klartext (ccm:educationalcontext_DISPLAYNAME). */
  bildungsstufe: string[];
  /** Lizenz als Kürzel mit Version, z. B. „CC BY-SA 4.0“ (ccm:commonlicense_key, ccm:commonlicense_cc_version). */
  lizenz: string | null;
  /** Direkter Link zum Inhalt (bevorzugt ccm:wwwurl, sonst die Ansicht in WLO). */
  wwwurl: string;
  quelle: 'WirLernenOnline';
}

/** Die Felder des Kachel-Formats, in dieser Reihenfolge. */
export const KACHEL_FELDER = [
  'id',
  'titel',
  'beschreibung',
  'vorschaubild',
  'schlagworte',
  'inhaltstyp',
  'fach',
  'bildungsstufe',
  'lizenz',
  'wwwurl',
  'quelle'
] as const satisfies ReadonlyArray<keyof WloKachel>;

/** Einordnung der WLO-Treffer; steht einmal je Antwort. */
export const WLO_EINORDNUNG = 'Treffer der WLO-Suche zu Thema, Fach und Bildungsstufe; nicht fachlich auf die Methode geprüft.';

/** Nur die Kachel-Felder eines Treffers (für kompakte Antworten). */
export function alsKachel(item: WloKachel): WloKachel {
  const out = {} as Record<string, unknown>;
  for (const f of KACHEL_FELDER) out[f] = item[f];
  return out as unknown as WloKachel;
}

/**
 * Ein WLO-Treffer: das Kachel-Format und die bisherigen Felder (title, description, url, previewUrl, license …),
 * die die Weboberfläche liest und die deshalb bleiben.
 */
export interface OerItem extends WloKachel {
  id: string;
  title: string;
  description: string;
  /** Primary target URL (always prefers ccm:wwwurl from WLO) */
  url: string;
  /** Explicit WLO ccm:wwwurl field (direct link to the educational resource) */
  wwwurl: string;
  /** Permalink to the WLO Prod metadata/render view */
  wloRenderUrl: string | null;
  previewUrl: string | null;
  license: string | null;
  resourceType: string | null;
  educationalContext: string[];
  keywords: string[];
  source: 'wlo';
}

export interface WloSearchParams {
  query: string;
  fach?: string;
  /** FMT subject area; filters by all OEH subjects of the area when no single subject is known. */
  fachbereich?: string;
  bildungsstufe?: string;
  /** Harter Filter auf einen Inhaltstyp (mit Lockerung bei zu wenig Treffern), etwa aus der Auswahl in der Oberfläche. */
  inhaltstyp?: string;
  /**
   * Weicher Vorrang: Inhaltstypen der Materialrolle einer Methode. Treffer dieser Typen stehen vorn, andere bleiben.
   * Wirkt nicht, wenn `inhaltstyp` gesetzt ist.
   */
  inhaltstypen?: string[];
  nurOffeneLizenz?: boolean;
  maxItems?: number;
}

export interface WloSearchResponse {
  quelle: 'wlo';
  instanz: string;
  gecacht: boolean;
  suchbegriff: string;
  /** Which subject filter the search started with: the named subject or the OEH subjects of the subject area. */
  fachfilter?: WloFachfilter;
  hinweis?: string;
  /** Nur bei Inhaltstyp-Vorrang: die Typen (Klartext) und wie viele Treffer davon in der Liste stehen. */
  vorrang?: { inhaltstypen: string[]; treffer: number; ids: string[] };
  /** Was die Treffer sind (WLO_EINORDNUNG). */
  einordnung: string;
  anzahl: number;
  ergebnisse: OerItem[];
}

/** Steuerung einer Suche von außen: Zeitlimit der ganzen Suche (Voreinstellung 9 s) und ein Abbruchsignal. */
export interface WloSuchOptionen {
  timeoutMs?: number;
  signal?: AbortSignal;
}

export interface WloFachfilter {
  art: 'fach' | 'fachbereich';
  fachbereich?: string;
  /** OEH discipline URIs sent as filter (one of them has to match). */
  faecher: string[];
}

export const WLO_PROD_ORIGIN = 'https://redaktion.openeduhub.net';
const WLO_ENDPOINT = `${WLO_PROD_ORIGIN}/edu-sharing/rest/search/v1/queries/-home-/mds_oeh/ngsearch`;

/** Codes der Bildungsstufe, nach denen die WLO-Suche filtern kann. */
export const WLO_BILDUNGSSTUFEN = ['primar', 'sek1', 'sek2', 'berufsbildung', 'hochschule', 'erwachsenenbildung'] as const;
/**
 * Inhaltstypen (OEH-Vokabular new_lrt_aggregated), nach denen die WLO-Suche filtern oder vorsortieren kann. Die ersten
 * zehn gibt es seit Beginn; die übrigen kamen mit den Materialrollen der Methoden (data/crosswalk/wlo-materialrollen.json).
 */
export const WLO_INHALTSTYPEN = [
  'arbeitsblatt', 'uebung', 'video', 'interaktiv', 'experiment', 'quiz', 'rollenspiel', 'fallstudie', 'handout', 'lernspiel',
  'bild', 'audio', 'artikel', 'quelle', 'daten', 'recherche', 'webseite', 'praesentation', 'entdeckend', 'buch', 'noten',
  'projekt', 'modell', 'kurs', 'wortliste', 'nachschlagewerk', 'tool'
] as const;
export type WloInhaltstyp = (typeof WLO_INHALTSTYPEN)[number];

export const STAGE_TO_WLO_CONTEXT: Record<string, string> = {
  primar: 'http://w3id.org/openeduhub/vocabs/educationalContext/grundschule',
  sek1: 'http://w3id.org/openeduhub/vocabs/educationalContext/sekundarstufe_1',
  sek2: 'http://w3id.org/openeduhub/vocabs/educationalContext/sekundarstufe_2',
  berufsbildung: 'http://w3id.org/openeduhub/vocabs/educationalContext/berufliche_bildung',
  hochschule: 'http://w3id.org/openeduhub/vocabs/educationalContext/hochschule',
  erwachsenenbildung: 'http://w3id.org/openeduhub/vocabs/educationalContext/fortbildung'
};

// Official OpenEduHub discipline URIs (virtual:taxonid)
const FACH_TO_TAXON_URI: Record<string, string> = {
  mathematik: 'http://w3id.org/openeduhub/vocabs/discipline/380',
  mathe: 'http://w3id.org/openeduhub/vocabs/discipline/380',
  physik: 'http://w3id.org/openeduhub/vocabs/discipline/460',
  biologie: 'http://w3id.org/openeduhub/vocabs/discipline/080',
  chemie: 'http://w3id.org/openeduhub/vocabs/discipline/100',
  deutsch: 'http://w3id.org/openeduhub/vocabs/discipline/120',
  daz: 'http://w3id.org/openeduhub/vocabs/discipline/28002',
  englisch: 'http://w3id.org/openeduhub/vocabs/discipline/20001',
  franzoesisch: 'http://w3id.org/openeduhub/vocabs/discipline/20002',
  spanisch: 'http://w3id.org/openeduhub/vocabs/discipline/20007',
  latein: 'http://w3id.org/openeduhub/vocabs/discipline/20005',
  geschichte: 'http://w3id.org/openeduhub/vocabs/discipline/240',
  geografie: 'http://w3id.org/openeduhub/vocabs/discipline/220',
  geographie: 'http://w3id.org/openeduhub/vocabs/discipline/220',
  erdkunde: 'http://w3id.org/openeduhub/vocabs/discipline/220',
  politik: 'http://w3id.org/openeduhub/vocabs/discipline/480',
  gemeinschaftskunde: 'http://w3id.org/openeduhub/vocabs/discipline/48005',
  gesellschaftskunde: 'http://w3id.org/openeduhub/vocabs/discipline/48005',
  wirtschaft: 'http://w3id.org/openeduhub/vocabs/discipline/700',
  informatik: 'http://w3id.org/openeduhub/vocabs/discipline/320',
  kunst: 'http://w3id.org/openeduhub/vocabs/discipline/060',
  musik: 'http://w3id.org/openeduhub/vocabs/discipline/420',
  sport: 'http://w3id.org/openeduhub/vocabs/discipline/600',
  ethik: 'http://w3id.org/openeduhub/vocabs/discipline/160',
  philosophie: 'http://w3id.org/openeduhub/vocabs/discipline/450',
  religion: 'http://w3id.org/openeduhub/vocabs/discipline/520',
  sachunterricht: 'http://w3id.org/openeduhub/vocabs/discipline/28010',
  paedagogik: 'http://w3id.org/openeduhub/vocabs/discipline/440',
  psychologie: 'http://w3id.org/openeduhub/vocabs/discipline/510',
  nachhaltigkeit: 'http://w3id.org/openeduhub/vocabs/discipline/64018',
  medienbildung: 'http://w3id.org/openeduhub/vocabs/discipline/900',
  mint: 'http://w3id.org/openeduhub/vocabs/discipline/04003'
};

// Official OpenEduHub content type URIs (ccm:oeh_lrt_aggregated) and their German labels
const LRT = 'http://w3id.org/openeduhub/vocabs/new_lrt_aggregated/';
export const WLO_INHALTSTYP_URI: Record<WloInhaltstyp, string> = {
  arbeitsblatt: LRT + 'c8e52242-361b-4a2a-b95d-25e516b28b45',
  uebung: LRT + '0b2d7dec-8eb1-4a28-9cf2-4f3a4f5a511b',
  video: LRT + '38774279-af36-4ec2-8e70-811d5a51a6a1',
  interaktiv: LRT + '05aa0f49-7e1b-498b-a7d5-c5fc8e73b2e2',
  experiment: LRT + 'ffe4d8e8-3cfd-4e9a-b025-83f129eb5c9d',
  quiz: LRT + '02bfd0fe-96ab-4dd6-a306-ec362ec25ea0',
  rollenspiel: LRT + 'd0c115e4-848d-4aea-8e31-23869e9add3e',
  fallstudie: LRT + '41eaccae-899b-4209-8a54-c793a3cdf538',
  handout: LRT + '9abf6ace-85bc-44e2-af4f-93a6bd255a21',
  lernspiel: LRT + 'ded96854-280a-45ac-ad3a-f5b9b8dd0a03',
  bild: LRT + 'b8fb5fb2-d8bf-4bbe-ab68-358b65a26bed',
  audio: LRT + '39197d6f-dfb1-4e82-92e5-79f906e9d2a9',
  artikel: LRT + 'c77df53a-2611-4029-9712-f9c0eeb032a3',
  quelle: LRT + '2e678af3-1026-4171-b88e-3b3a915d1673',
  daten: LRT + '620a3fee-ac87-40e6-8408-20b48b430eca',
  recherche: LRT + '90a082d8-ee5f-4b33-bd5c-f1738262c47d',
  webseite: LRT + '55761ec6-0cd4-4677-86ee-6f395934dae7',
  praesentation: LRT + '1e300ea3-a687-45a3-b215-9c240c1666dc',
  entdeckend: LRT + 'ec402e87-c623-47e2-8d2e-1c4ea6923409',
  buch: LRT + '3927fdb6-0477-422c-9f5a-6285948aeaf4',
  noten: LRT + '854e5bcf-d898-43ca-bc70-caf2a7e33673',
  projekt: LRT + '71c71f72-fc8d-4263-902f-abf1366a73ca',
  modell: LRT + '25957b6b-338e-4379-ba4f-67fc7654ef34',
  kurs: LRT + 'e10e9add-700e-4b57-a9c5-8f1088bb0545',
  wortliste: LRT + '9337a93e-777d-4d76-99a5-51f5e9935e63',
  nachschlagewerk: LRT + 'cf8929a7-d521-4f17-bbe3-96748c862486',
  tool: LRT + '37a3ad9c-727f-4b74-bbab-27d59015c695'
};
export const WLO_INHALTSTYP_LABEL: Record<WloInhaltstyp, string> = {
  arbeitsblatt: 'Arbeitsblatt',
  uebung: 'Übungsmaterial',
  video: 'Video',
  interaktiv: 'Interaktives Medium',
  experiment: 'Experiment',
  quiz: 'Tests / Fragebögen',
  rollenspiel: 'Rollenspiel',
  fallstudie: 'Fallstudie',
  handout: 'Handout',
  lernspiel: 'Lernspiel',
  bild: 'Bild',
  audio: 'Audio',
  artikel: 'Artikel',
  quelle: 'Quelle',
  daten: 'Daten',
  recherche: 'Recherche, Lernauftrag',
  webseite: 'Webseite',
  praesentation: 'Präsentation',
  entdeckend: 'Entdeckendes Lernen',
  buch: '(Lehr-)Buch',
  noten: 'Noten',
  projekt: 'Projekt-Material',
  modell: 'Modell / 3D',
  kurs: 'Kurs',
  wortliste: 'Wort-/Vokabelliste',
  nachschlagewerk: 'Nachschlagewerk',
  tool: 'Tool'
};
export const istInhaltstyp = (t: string): t is WloInhaltstyp => Object.hasOwn(WLO_INHALTSTYP_URI, t);

// Guard against edu-sharing Trap #2.8 ("Ein Rahmenwort ruiniert eine Anfrage"):
const DE_STOPWORDS = new Set([
  'der', 'die', 'das', 'den', 'dem', 'des', 'ein', 'eine', 'einen', 'einem', 'einer', 'eines',
  'und', 'oder', 'von', 'vom', 'zu', 'zum', 'zur', 'im', 'in', 'am', 'an', 'auf', 'mit', 'fuer',
  'für', 'ueber', 'über', 'bei', 'beim', 'als', 'aus', 'nach', 'durch', 'klasse', 'stunde',
  'doppelstunde', 'unterricht', 'thema', 'konzept', 'verstehen', 'lernen', 'einfuehrung',
  'einführung', 'erklaeren', 'erklären', 'ueben', 'üben', 'vertiefen', 'anwenden', 'grundlagen',
  'methoden', 'methode', 'schueler', 'schüler', 'lernende', 'einheit', 'reihe', 'projekt'
]);

export function sanitizeWloSearchWord(raw: string): string {
  const tokens = raw
    .replace(/[,;:!?()[\]„“"']/g, ' ')
    .split(/\s+/)
    .map((t) => t.trim())
    .filter((t) => t.length >= 2 && !DE_STOPWORDS.has(t.toLowerCase()));
  return (tokens.length ? tokens.join(' ') : raw.trim()).slice(0, 120);
}

/** Prefixes that form school subject compounds: Schulsport, Wahlpflichtinformatik, Leistungskursmathematik … */
const SUBJECT_PREFIXES = ['schul', 'wahlpflicht', 'wahl', 'leistungskurs', 'grundkurs', 'profil', 'zusatz', 'fach'];

/** Looks a subject name up in the OEH discipline vocabulary; set once at start from the catalogue. */
let subjectLookup: ((name: string) => string | null) | null = null;
export function setWloSubjectLookup(lookup: (name: string) => string | null): void {
  subjectLookup = lookup;
}

/** OEH discipline URI for a subject name: the vocabulary first, the short built-in list as fallback. */
export function resolveFachUri(fach: string, lookup: ((name: string) => string | null) | null = subjectLookup): string | null {
  const viaVocabulary = fach.trim() && lookup ? lookup(fach) : null;
  if (viaVocabulary) return viaVocabulary;
  const norm = fach
    .trim()
    .toLowerCase()
    .replace(/ä/g, 'ae')
    .replace(/ö/g, 'oe')
    .replace(/ü/g, 'ue')
    .replace(/ß/g, 'ss');
  if (!norm) return null;
  if (Object.hasOwn(FACH_TO_TAXON_URI, norm)) return FACH_TO_TAXON_URI[norm];
  // A key must start a word ("Mathematikdidaktik" → mathe) or follow a school prefix ("Schulsport" → sport),
  // but must not sit anywhere inside a word ("Transport" ≠ sport).
  const words = norm.split(/[^a-z]+/).filter(Boolean);
  const startsAfterPrefix = (w: string, k: string) => SUBJECT_PREFIXES.some((p) => w.startsWith(p + k));
  const hit = Object.keys(FACH_TO_TAXON_URI).find((k) => words.some((w) => w.startsWith(k) || startsAfterPrefix(w, k)));
  return hit ? FACH_TO_TAXON_URI[hit] : null;
}

/** OEH discipline URIs of an FMT subject area; set once at start from the catalogue. */
let areaLookup: ((fachbereich: string) => string[]) | null = null;
export function setWloAreaLookup(lookup: (fachbereich: string) => string[]): void {
  areaLookup = lookup;
}

/**
 * Subject filter of a WLO search: the named subject if the vocabulary knows it, otherwise every OEH subject
 * of the plan's subject area (WLO matches one of them). No filter for 'uebergreifend' and unknown areas.
 */
export function wloSubjectFilter(fach: string, fachbereich: string | undefined): { art: 'fach' | 'fachbereich' | null; uris: string[] } {
  const fachUri = resolveFachUri(fach);
  if (fachUri) return { art: 'fach', uris: [fachUri] };
  const uris = fachbereich && areaLookup ? areaLookup(fachbereich) : [];
  return uris.length ? { art: 'fachbereich', uris } : { art: null, uris: [] };
}

interface WloNode {
  ref?: { id?: string };
  name?: string;
  preview?: { url?: string; isIcon?: boolean };
  properties?: Record<string, string[] | undefined>;
}

function firstProp(props: Record<string, string[] | undefined> | undefined, ...keys: string[]): string {
  if (!props) return '';
  for (const k of keys) {
    const v = props[k];
    if (Array.isArray(v) && v.length && typeof v[0] === 'string' && v[0].trim()) {
      return v[0].trim();
    }
  }
  return '';
}

function firstExternalHttpUrl(props: Record<string, string[] | undefined> | undefined, ...keys: string[]): string {
  if (!props) return '';
  for (const k of keys) {
    const v = props[k];
    if (!Array.isArray(v)) continue;
    for (const candidate of v) {
      if (typeof candidate !== 'string') continue;
      const trimmed = candidate.trim();
      if (/^https?:\/\//i.test(trimmed) && !trimmed.startsWith(WLO_PROD_ORIGIN)) {
        return trimmed;
      }
    }
  }
  return '';
}

/** Alle nicht leeren Textwerte einer Eigenschaft, ohne Doppelte. */
function allProps(props: Record<string, string[] | undefined>, key: string): string[] {
  const v = props[key];
  if (!Array.isArray(v)) return [];
  return [...new Set(v.filter((x): x is string => typeof x === 'string').map((x) => x.trim()).filter(Boolean))];
}

const ENTITAETEN: Record<string, string> = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ' };

/** Beschreibung für die Kachel: ohne HTML, Entitäten aufgelöst, an einer Wortgrenze auf höchstens `max` Zeichen gekürzt. */
export function kachelBeschreibung(raw: string, max = 400): string | null {
  const text = raw
    .replace(/<[^>]*>/g, ' ')
    .replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (m, e: string) => {
      if (e[0] === '#') {
        const code = e[1] === 'x' || e[1] === 'X' ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10);
        return Number.isFinite(code) && code > 0 && code < 0x110000 ? String.fromCodePoint(code) : ' ';
      }
      return ENTITAETEN[e.toLowerCase()] ?? m;
    })
    .replace(/[<>]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  if (!text) return null;
  if (text.length <= max) return text;
  const cut = text.slice(0, max - 1);
  const space = cut.lastIndexOf(' ');
  return `${(space > max * 0.6 ? cut.slice(0, space) : cut).replace(/[\s,;:.–-]+$/, '')}…`;
}

/**
 * Lizenz als Kürzel mit Version: CC_BY_SA + 4.0 → „CC BY-SA 4.0“, CC_0 → „CC0“.
 * Andere Schlüssel (CUSTOM, COPYRIGHT_FREE …) sagen als Kachelbeschriftung nichts: dann der Anzeigename aus WLO,
 * und bleibt auch der ein bloßer Schlüssel, bei CUSTOM der Klartext „Eigene Lizenzangabe (siehe Quelle)“.
 */
export function kachelLizenz(props: Record<string, string[] | undefined>): string | null {
  const key = firstProp(props, 'ccm:commonlicense_key');
  const version = firstProp(props, 'ccm:commonlicense_cc_version');
  const anzeige = firstProp(props, 'ccm:commonlicense_key_DISPLAYNAME');
  if (key === 'CC_0') return version ? `CC0 ${version}` : 'CC0';
  if (key && /^CC_/.test(key)) {
    const kuerzel = `CC ${key.slice(3).replace(/_/g, '-')}`;
    return version ? `${kuerzel} ${version}` : kuerzel;
  }
  if (key !== 'PDM' && anzeige && anzeige !== key) return anzeige;
  if (key === 'CUSTOM') return 'Eigene Lizenzangabe (siehe Quelle)';
  return key || anzeige || null;
}

export function normalizeWloNodes(nodes: WloNode[]): OerItem[] {
  const externalItems: OerItem[] = [];
  const repoFallbackItems: OerItem[] = [];
  const seenUrls = new Set<string>();
  const seenTitles = new Set<string>();
  for (const n of nodes) {
    const props = n.properties || {};
    const id = n.ref?.id || '';
    const title = firstProp(props, 'cclom:title', 'cm:title', 'cm:name') || n.name || '';
    const normTitle = title.toLowerCase().replace(/\s+/g, ' ').trim();
    const wloRenderUrl = id ? `${WLO_PROD_ORIGIN}/edu-sharing/components/render/${id}` : null;
    // Prefer real external wwwurl from WLO metadata (ccm:wwwurl -> cclom:location -> ccm:replicationsourceid)
    const externalUrl = firstExternalHttpUrl(props, 'ccm:wwwurl', 'cclom:location', 'ccm:replicationsourceid');
    const wwwurl = externalUrl || wloRenderUrl || '';
    if (!title || !wwwurl || !/^https?:\/\//i.test(wwwurl)) continue;
    if (seenUrls.has(wwwurl) || (normTitle && seenTitles.has(normTitle))) continue;
    seenUrls.add(wwwurl);
    if (normTitle) seenTitles.add(normTitle);
    const description = firstProp(props, 'cclom:general_description', 'cm:description').slice(0, 320);
    const license = firstProp(props, 'ccm:commonlicense_key_DISPLAYNAME', 'ccm:commonlicense_key') || null;
    const resourceType = firstProp(props, 'ccm:oeh_lrt_aggregated_DISPLAYNAME', 'ccm:oeh_lrt_aggregated') || null;
    const educationalContext = (props['ccm:educationalcontext_DISPLAYNAME'] || props['ccm:educationalcontext'] || []).slice(0, 3);
    const keywords = (props['cclom:general_keyword'] || []).slice(0, 6);
    const previewUrl = n.preview?.url && /^https?:\/\//i.test(n.preview.url) ? n.preview.url : null;
    const item: OerItem = {
      id: id || crypto.createHash('sha1').update(wwwurl).digest('hex').slice(0, 12),
      // Kachel-Format
      titel: title,
      beschreibung: kachelBeschreibung(firstProp(props, 'cclom:general_description', 'cm:description')),
      // Nur https und kein bloßes Dateityp-Symbol.
      vorschaubild: previewUrl && /^https:\/\//i.test(previewUrl) && n.preview?.isIcon !== true ? previewUrl : null,
      schlagworte: allProps(props, 'cclom:general_keyword').slice(0, 12),
      inhaltstyp: firstProp(props, 'ccm:oeh_lrt_aggregated_DISPLAYNAME', 'ccm:oeh_lrt_DISPLAYNAME') || null,
      fach: allProps(props, 'ccm:taxonid_DISPLAYNAME'),
      bildungsstufe: allProps(props, 'ccm:educationalcontext_DISPLAYNAME'),
      lizenz: kachelLizenz(props),
      quelle: 'WirLernenOnline',
      // Bisherige Felder (Weboberfläche)
      title,
      description,
      url: wwwurl,
      wwwurl,
      wloRenderUrl,
      previewUrl,
      license,
      resourceType,
      educationalContext,
      keywords,
      source: 'wlo'
    };
    if (externalUrl) externalItems.push(item);
    else repoFallbackItems.push(item);
  }
  // Always prioritize items that carry a genuine external ccm:wwwurl over internal repo-render URLs
  return [...externalItems, ...repoFallbackItems];
}

const wloCache = new LruTtlCache<{ items: OerItem[]; hinweis?: string; fachfilter?: WloFachfilter; vorrang?: WloSearchResponse['vorrang'] }>(300, 10 * 60 * 1000);

/**
 * Gleiche Anfragen an edu-sharing laufen nur einmal: eine laufende oder kurz zurückliegende Anfrage mit denselben
 * Kriterien wird geteilt (mehrere Phasen eines Plans teilen sich die Suche ohne Inhaltstyp). Die geteilte Anfrage hat
 * ein eigenes Zeitlimit; jeder Aufrufer wartet nur so lange, wie sein eigenes Signal es erlaubt. Fehler werden nicht gemerkt.
 */
const anfrageCache = new LruTtlCache<Promise<OerItem[]>>(300, 2 * 60 * 1000);
const ANFRAGE_LIMIT_MS = 9000;

/** Leert die Zwischenspeicher der WLO-Suche (für Tests). */
export function leereWloCaches(): void {
  anfrageCache.clear();
  wloCache.clear();
}

function queryEduSharing(
  criteria: Array<{ property: string; values: string[] }>,
  maxItems: number,
  signal: AbortSignal
): Promise<OerItem[]> {
  const key = JSON.stringify([criteria, maxItems]);
  let anfrage = anfrageCache.get(key);
  if (!anfrage) {
    const neu = fetchEduSharing(criteria, maxItems, AbortSignal.timeout(ANFRAGE_LIMIT_MS));
    anfrage = neu;
    anfrageCache.set(key, neu);
    neu.catch(() => {
      if (anfrageCache.get(key) === neu) anfrageCache.delete(key);
    });
  }
  return mitSignal(anfrage, signal);
}

/** Wartet auf das Promise, längstens bis das Signal abbricht (dann AbortError); das Promise selbst läuft weiter. */
function mitSignal<T>(p: Promise<T>, signal: AbortSignal): Promise<T> {
  if (signal.aborted) return Promise.reject(abbruchFehler());
  return new Promise<T>((resolve, reject) => {
    const ab = () => reject(abbruchFehler());
    signal.addEventListener('abort', ab, { once: true });
    p.then(resolve, reject).finally(() => signal.removeEventListener('abort', ab));
  });
}

function abbruchFehler(): Error {
  const e = new Error('Die Anfrage wurde abgebrochen.');
  e.name = 'AbortError';
  return e;
}

async function fetchEduSharing(
  criteria: Array<{ property: string; values: string[] }>,
  maxItems: number,
  signal: AbortSignal
): Promise<OerItem[]> {
  const params = new URLSearchParams({
    contentType: 'FILES',
    maxItems: String(maxItems),
    skipCount: '0',
    propertyFilter: '-all-'
  });
  const res = await fetch(`${WLO_ENDPOINT}?${params.toString()}`, {
    method: 'POST',
    headers: {
      Accept: 'application/json',
      'Content-Type': 'application/json',
      'User-Agent': 'FMT-Methodendatenbank/1.5'
    },
    body: JSON.stringify({ criteria }),
    signal
  });
  if (!res.ok) {
    throw new Error(`HTTP ${res.status}`);
  }
  const data = (await res.json()) as { nodes?: WloNode[] };
  return normalizeWloNodes(Array.isArray(data.nodes) ? data.nodes : []);
}

/** Kleinschreibung, Umlaute ausgeschrieben, „ph“ als „f“ (Photosynthese = Fotosynthese), nur Buchstaben und Ziffern. */
export function vergleichsform(text: string): string {
  return text
    .toLowerCase()
    .replace(/ä/g, 'ae')
    .replace(/ö/g, 'oe')
    .replace(/ü/g, 'ue')
    .replace(/ß/g, 'ss')
    .replace(/ph/g, 'f')
    .replace(/[^a-z0-9]+/g, ' ');
}

/**
 * Ordnet WLO-Treffer nach (0) Treffern der strengen Anfrage vor solchen, die erst eine Lockerung (Fach, Stufe, gewählter
 * Medientyp) brachte, sofern `streng` angegeben ist, (1) wie viele Suchwörter im Titel oder in den Schlagworten stehen, (2) ob der Treffer zum
 * Inhaltstyp-Vorrang gehört, (3) Treffer mit eigenem Link vor bloßen WLO-Ansichten, (4) der Reihenfolge von WLO.
 * Die Volltextsuche von WLO wertet Beschreibungen so hoch wie Titel; das holt Treffer zum Thema nach vorn.
 */
export function sortiereWloTreffer(
  items: OerItem[],
  suchbegriff: string,
  vorrang: ReadonlySet<string> = new Set(),
  streng?: ReadonlySet<string>
): OerItem[] {
  const woerter = [...new Set(vergleichsform(suchbegriff).split(' ').filter((w) => w.length >= 3))];
  const wertung = items.map((item, index) => {
    const ort = ` ${vergleichsform([item.titel, ...item.schlagworte].join(' '))} `;
    return {
      item,
      index,
      // Kurze Wörter nur am Wortanfang („eis“ nicht in „Kreis“), längere auch im Wortinneren (Komposita).
      thema: woerter.filter((w) => ort.includes(w.length <= 4 ? ` ${w}` : w)).length,
      streng: streng && !streng.has(item.id) ? 1 : 0,
      typ: vorrang.has(item.id) ? 0 : 1,
      link: item.wwwurl.startsWith(WLO_PROD_ORIGIN) ? 1 : 0
    };
  });
  wertung.sort((a, b) => a.streng - b.streng || b.thema - a.thema || a.typ - b.typ || a.link - b.link || a.index - b.index);
  return wertung.map((w) => w.item);
}

export async function searchWloOer(params: WloSearchParams, optionen: WloSuchOptionen = {}): Promise<WloSearchResponse> {
  const rawQuery = (params.query || '').trim();
  const fach = (params.fach || '').trim();
  const fachbereich = (params.fachbereich || '').trim();
  const bildungsstufe = (params.bildungsstufe || '').trim();
  const inhaltstyp = (params.inhaltstyp || '').trim().toLowerCase();
  // Vorrang nur ohne ausdrücklichen Filter; unbekannte Typen fallen weg.
  const vorrangTypen = inhaltstyp
    ? []
    : [...new Set((params.inhaltstypen || []).map((t) => String(t).trim().toLowerCase()).filter(istInhaltstyp))];
  // Für Anfrage und Zwischenspeicher zählt nur die Menge der Typen, nicht ihre Reihenfolge.
  const vorrangUris = vorrangTypen.map((t) => WLO_INHALTSTYP_URI[t]).sort();
  const nurOffeneLizenz = Boolean(params.nurOffeneLizenz);
  const maxItems = Math.max(1, Math.min(16, Number(params.maxItems) || 8));
  const rawFetchLimit = Math.min(24, Math.max(16, maxItems * 2));

  const cleanWord = sanitizeWloSearchWord(rawQuery || fach);
  if (!cleanWord) {
    throw new Error('Bitte Suchbegriff oder Thema für die WLO-OER-Suche angeben.');
  }

  const subject = wloSubjectFilter(fach, fachbereich);
  const fachUris = subject.uris;
  const fachfilter: WloFachfilter | undefined = subject.art
    ? { art: subject.art, ...(subject.art === 'fachbereich' ? { fachbereich } : {}), faecher: fachUris }
    : undefined;
  const ctxUri = Object.hasOwn(STAGE_TO_WLO_CONTEXT, bildungsstufe) ? STAGE_TO_WLO_CONTEXT[bildungsstufe] : null;
  const lrtUri = istInhaltstyp(inhaltstyp) ? WLO_INHALTSTYP_URI[inhaltstyp] : null;

  const cacheKey = crypto
    .createHash('sha256')
    .update(JSON.stringify(['v5', cleanWord.toLowerCase(), fachUris, ctxUri, lrtUri, vorrangUris, nurOffeneLizenz, maxItems]))
    .digest('hex');

  const cached = wloCache.get(cacheKey);
  if (cached) {
    return {
      quelle: 'wlo',
      instanz: WLO_PROD_ORIGIN,
      gecacht: true,
      suchbegriff: cleanWord,
      fachfilter: cached.fachfilter,
      hinweis: cached.hinweis,
      ...(cached.vorrang ? { vorrang: cached.vorrang } : {}),
      einordnung: WLO_EINORDNUNG,
      anzahl: cached.items.length,
      ergebnisse: cached.items
    };
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), optionen.timeoutMs ?? 9000);
  const abbrechen = () => controller.abort();
  if (optionen.signal?.aborted) controller.abort();
  else optionen.signal?.addEventListener('abort', abbrechen, { once: true });
  try {
    const buildCriteria = (word: string, useLrt: boolean, useCtx: boolean, useFach: boolean, lrtUris: string[] = lrtUri ? [lrtUri] : []) => {
      const c: Array<{ property: string; values: string[] }> = [{ property: 'ngsearchword', values: [word] }];
      if (useFach && fachUris.length) c.push({ property: 'virtual:taxonid', values: fachUris });
      if (useCtx && ctxUri) c.push({ property: 'ccm:educationalcontext', values: [ctxUri] });
      if (useLrt && lrtUris.length) c.push({ property: 'ccm:oeh_lrt_aggregated', values: lrtUris });
      if (nurOffeneLizenz) {
        c.push({ property: 'ccm:commonlicense_key', values: ['CC_0', 'CC_BY', 'CC_BY_SA', 'PDM'] });
      }
      return c;
    };

    const mergeUnique = (base: OerItem[], extra: OerItem[]) => {
      const seenU = new Set(base.map((x) => x.wwwurl));
      const seenT = new Set(base.map((x) => x.title.toLowerCase().trim()));
      const merged = [...base];
      for (const it of extra) {
        const nt = it.title.toLowerCase().trim();
        if (seenU.has(it.wwwurl) || seenT.has(nt)) continue;
        seenU.add(it.wwwurl);
        seenT.add(nt);
        merged.push(it);
      }
      // Keep external wwwurl items ahead of repo-render fallbacks
      const ext = merged.filter((x) => !x.wwwurl.startsWith(WLO_PROD_ORIGIN));
      const repo = merged.filter((x) => x.wwwurl.startsWith(WLO_PROD_ORIGIN));
      return [...ext, ...repo].slice(0, maxItems);
    };

    const minWanted = Math.min(4, maxItems);
    let hinweis: string | undefined;
    // The subject filter only counts as applied while no query had to drop it.
    let fachGelockert = false;
    let vorrangAusgefallen = false;
    // Inhaltstyp-Vorrang: eine zusätzliche Anfrage mit allen Typen der Materialrolle (ODER), parallel zur üblichen.
    // Fällt sie aus, bleibt es bei der üblichen Suche.
    const vorrangAnfrage: Promise<OerItem[]> = vorrangTypen.length
      ? queryEduSharing(buildCriteria(cleanWord, true, true, true, vorrangUris), rawFetchLimit, controller.signal).catch(() => {
          vorrangAusgefallen = true;
          return [];
        })
      : Promise.resolve([]);
    let items = await queryEduSharing(buildCriteria(cleanWord, true, true, true), rawFetchLimit, controller.signal);
    // Treffer der strengen Anfrage (alle Filter) bleiben vor solchen, die erst eine Lockerung bringt.
    const strengIds = new Set(items.map((x) => x.id));

    // Progressive relaxation if strict URI combination yields fewer than 4 hits
    if (items.length < minWanted && lrtUri) {
      const more = await queryEduSharing(buildCriteria(cleanWord, false, true, true), rawFetchLimit, controller.signal);
      items = mergeUnique(items, more);
      if (items.length >= minWanted) hinweis = 'Medientyp-Filter wurde für eine breitere Auswahl gelockert.';
    }
    if (items.length < minWanted && ctxUri) {
      const more = await queryEduSharing(buildCriteria(cleanWord, false, false, true), rawFetchLimit, controller.signal);
      items = mergeUnique(items, more);
      if (items.length >= minWanted) hinweis = 'Bildungsstufen-Filter wurde für mehr Treffer gelockert.';
    }
    if (items.length < minWanted && fachUris.length) {
      fachGelockert = true;
      const more = await queryEduSharing(buildCriteria(cleanWord, false, false, false), rawFetchLimit, controller.signal);
      items = mergeUnique(items, more);
      if (items.length >= minWanted) hinweis = 'Fach- und Stufenfilter wurden gelockert (offene Stichwortsuche in WLO Prod).';
    }
    // If a multi-word query still yields < 4 hits, retry with the strongest single core noun
    const words = cleanWord.split(/\s+/).filter(Boolean);
    if (items.length < minWanted && words.length > 1) {
      const coreWord = [...words].sort((a, b) => b.length - a.length)[0];
      const more = await queryEduSharing(buildCriteria(coreWord, false, false, fachUris.length > 0), rawFetchLimit, controller.signal);
      items = mergeUnique(items, more);
      if (items.length > 0) hinweis = `Auswahl um Treffer zum Kernbegriff „${coreWord}“ erweitert.`;
    }
    const getypt = await vorrangAnfrage;
    const vorrangIds = new Set(getypt.map((x) => x.id));
    for (const id of vorrangIds) strengIds.add(id);
    // Getypte Treffer zuerst zusammenführen, damit sie Doppelte gewinnen; dann nach Thema und Vorrang ordnen.
    const alle = getypt.length ? [...getypt, ...items] : items;
    const seenU = new Set<string>();
    const seenT = new Set<string>();
    const eindeutig = alle.filter((it) => {
      const nt = it.title.toLowerCase().trim();
      if (seenU.has(it.wwwurl) || seenT.has(nt)) return false;
      seenU.add(it.wwwurl);
      seenT.add(nt);
      return true;
    });
    items = sortiereWloTreffer(eindeutig, cleanWord, vorrangIds, strengIds).slice(0, maxItems);
    const ids = items.filter((x) => vorrangIds.has(x.id)).map((x) => x.id);
    const vorrang = vorrangTypen.length
      ? { inhaltstypen: vorrangTypen.map((t) => WLO_INHALTSTYP_LABEL[t]), treffer: ids.length, ids }
      : undefined;
    if (vorrang && vorrang.treffer > 0) {
      const satz = `Nach Materialart der Methode vorsortiert (${vorrang.inhaltstypen.join(', ')}).`;
      hinweis = hinweis ? `${satz} ${hinweis}` : satz;
    } else if (vorrangAusgefallen) {
      const satz = 'Vorsortierung nach Materialart derzeit nicht möglich.';
      hinweis = hinweis ? `${satz} ${hinweis}` : satz;
    }

    const appliedFilter = fachGelockert ? undefined : fachfilter;
    // Ein Ergebnis ohne die ausgefallene Vorrang-Anfrage wird nicht gemerkt.
    if (!vorrangAusgefallen) wloCache.set(cacheKey, { items, hinweis, fachfilter: appliedFilter, vorrang });
    return {
      quelle: 'wlo',
      instanz: WLO_PROD_ORIGIN,
      gecacht: false,
      suchbegriff: cleanWord,
      fachfilter: appliedFilter,
      hinweis,
      ...(vorrang ? { vorrang } : {}),
      einordnung: WLO_EINORDNUNG,
      anzahl: items.length,
      ergebnisse: items
    };
  } finally {
    clearTimeout(timer);
    controller.abort();
    optionen.signal?.removeEventListener('abort', abbrechen);
  }
}

/** Only preview images of the WLO production instance are passed through; nothing else can be fetched. */
export function isWloPreviewUrl(raw: string): boolean {
  try {
    const u = new URL(raw);
    return u.origin === WLO_PROD_ORIGIN && u.pathname.startsWith('/edu-sharing/') && !u.username && !u.password;
  } catch {
    return false;
  }
}

const PREVIEW_MAX_BYTES = 2 * 1024 * 1024;
// Thumbnails are small; a short cache keeps repeated views from reaching WLO again.
const previewCache = new LruTtlCache<{ type: string; buf: Buffer }>(200, 60 * 60 * 1000);

/** Reads a response body but stops as soon as it grows past `max` bytes (returns null then). */
async function readCapped(res: Response, max: number): Promise<Buffer | null> {
  const declared = Number(res.headers.get('content-length') || 0);
  if (declared > max) {
    await res.body?.cancel().catch(() => {});
    return null;
  }
  if (!res.body) return Buffer.alloc(0);
  const reader = res.body.getReader();
  const chunks: Uint8Array[] = [];
  let total = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    total += value.byteLength;
    if (total > max) {
      await reader.cancel().catch(() => {});
      return null;
    }
    chunks.push(value);
  }
  return Buffer.concat(chunks);
}

/**
 * @param materialrolle WLO-Inhaltstypen der Materialrolle einer Methode (Kennung); leer für Methoden ohne Rolle oder
 * unbekannte Kennungen. Der Parameter `methode` der Suche setzt damit den Inhaltstyp-Vorrang.
 */
export function registerOerRoutes(app: FastifyInstance, config: ServerConfig, materialrolle: (kennung: string) => string[] = () => []) {
  // Preview images of WLO hits travel through this server: the visitor's browser never contacts WLO itself.
  app.get(
    '/api/oer/vorschau',
    { config: { rateLimit: { max: 120, timeWindow: '1 minute' } } },
    async (req, reply) => {
      const raw = String((req.query as { u?: unknown })?.u ?? '');
      if (!isWloPreviewUrl(raw)) return reply.code(400).send({ fehler: 'Nur Vorschaubilder von WirLernenOnline.' });
      const send = (img: { type: string; buf: Buffer }) =>
        reply
          .header('Content-Type', img.type)
          .header('Cache-Control', 'public, max-age=86400')
          .header('X-Content-Type-Options', 'nosniff')
          // SVG may carry scripts; it is only ever shown as an image, never as a document.
          .header('Content-Security-Policy', "default-src 'none'; style-src 'unsafe-inline'; sandbox")
          .send(img.buf);
      const cached = previewCache.get(raw);
      if (cached) return send(cached);
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 8000);
      try {
        const res = await fetch(raw, { signal: controller.signal, redirect: 'error', headers: { Accept: 'image/*' } });
        const type = res.headers.get('content-type') || '';
        if (!res.ok || !/^image\/(png|jpe?g|gif|webp|svg\+xml)\b/i.test(type)) {
          await res.body?.cancel().catch(() => {});
          return reply.code(404).send({ fehler: 'Kein Vorschaubild.' });
        }
        const buf = await readCapped(res, PREVIEW_MAX_BYTES);
        if (!buf) return reply.code(404).send({ fehler: 'Vorschaubild zu groß.' });
        const img = { type, buf };
        previewCache.set(raw, img);
        return send(img);
      } catch {
        return reply.code(502).send({ fehler: 'Vorschaubild nicht erreichbar.' });
      } finally {
        clearTimeout(timer);
      }
    }
  );

  app.post(
    '/api/oer/wlo-search',
    {
      config: {
        rateLimit: {
          max: Math.max(40, config.llmRateLimitPerMin * 3),
          timeWindow: '1 minute'
        }
      }
    },
    async (req, reply) => {
      const body = req.body as (Partial<WloSearchParams> & { methode?: unknown }) | null;
      const rawQuery = typeof body?.query === 'string' ? body.query.trim() : '';
      const fach = typeof body?.fach === 'string' ? body.fach.trim() : '';
      if (!rawQuery && !fach) {
        return reply.code(400).send({ fehler: 'Bitte Suchbegriff oder Thema für die WLO-OER-Suche angeben.' });
      }
      try {
        const result = await searchWloOer({
          query: rawQuery,
          fach,
          fachbereich: typeof body?.fachbereich === 'string' ? body.fachbereich : undefined,
          bildungsstufe: typeof body?.bildungsstufe === 'string' ? body.bildungsstufe : undefined,
          inhaltstyp: typeof body?.inhaltstyp === 'string' ? body.inhaltstyp : undefined,
          inhaltstypen: typeof body?.methode === 'string' ? materialrolle(body.methode.trim()) : undefined,
          nurOffeneLizenz: Boolean(body?.nurOffeneLizenz),
          maxItems: typeof body?.maxItems === 'number' ? body.maxItems : 9
        });
        return reply.send(result);
      } catch (e) {
        req.log.warn({ err: e }, 'WirLernenOnline-Suche fehlgeschlagen');
        return reply.code(502).send({
          fehler:
            e instanceof Error && e.name === 'AbortError'
              ? 'Zeitüberschreitung bei der WirLernenOnline-Suche (9 s).'
              : 'WirLernenOnline ist gerade nicht erreichbar. Versuch es später noch einmal oder ergänze einen eigenen Link.'
        });
      }
    }
  );
}
