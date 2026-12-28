import { STUNDENMERKMALE_MIN, handlungName, type Baustein, type Funktionskette, type MatchResult, type MethodenBegruendung } from '@fmt/core';
import { STUNDENMERKMAL_FELDER, STUNDENMERKMAL_TITEL } from './mehrAngaben.js';
import type { ModellLesung } from './textsignale.js';

/** Where the values of a proposal come from, kept when it is made. */
export interface LeseStand {
  /** The request without signals: what the user chose. */
  gewaehlt: Record<string, unknown>;
  /** Fields a language model answered with (AI path only). */
  ki?: Record<string, unknown>;
  lesung?: ModellLesung;
}

export interface MerkmalZeile {
  feld: string;
  titel: string;
  /** Value used for the sequence; null: none. */
  wert: string | null;
  herkunft: string;
  /** What the local model read instead of the used value, or too uncertainly. */
  nebenbei?: string;
}

/** One step of the proposed flow with the reasons of the ranking. */
export interface SchrittGrund {
  schritt: string;
  label: string;
  /** Method of the proposal; null: the step stayed open. */
  methode: string | null;
  /** The method is no longer in the flow: the reasons tell of the proposal, not of the choice made since. */
  ersetzt: boolean;
  /** For a step without ranking (named in the text, or open): why. */
  hinweis?: string;
  begruendung?: MethodenBegruendung;
}

/** Name and value labels of a feature, as GET /api/elementmerkmale gives them. */
export interface MerkmalName {
  name: string;
  werte: Record<string, string>;
}

/** Feature names for the further readings; an empty map when the server has none (the rows then show the ids). */
export async function ladeMerkmalNamen(abruf: typeof fetch = fetch): Promise<ReadonlyMap<string, MerkmalName>> {
  try {
    const r = await abruf('/api/elementmerkmale');
    if (!r.ok) return new Map();
    const { merkmale = [] } = (await r.json()) as { merkmale?: Array<{ id: string; name: string; werte?: Record<string, string> }> };
    return new Map(merkmale.map((m) => [m.id, { name: m.name, werte: m.werte ?? {} }]));
  } catch {
    return new Map();
  }
}

export interface Erkannt {
  /** kontrolle: the model's own estimate, when it is sure and names another sequence. It never decides. */
  ablauf?: { label: string; grund: string; kontrolle?: string };
  ansatz: string;
  schritte: SchrittGrund[];
  merkmale: MerkmalZeile[];
  /** Read by the model, not used for the sequence; readings without a value are only counted (ohneAngabe). */
  weitere: Array<{ feld: string; titel: string; wert: string; prozent: number; sicher: boolean }>;
  ohneAngabe: number;
  modell?: { name: string; schwelleProzent: number };
}

const TITEL: Record<string, string> = {
  ...STUNDENMERKMAL_TITEL,
  zielart: 'Zielart',
  handlung: 'Lernhandlung',
  kette: 'Ablauf nach Einschätzung des Modells',
  bildungsstufe: 'Bildungsstufe',
  fachbereich: 'Fachbereich',
  planungsprofil: 'Planungsprofil',
  fach: 'Fach',
  lernzielniveau: 'Lernzielniveau',
  weltbezug: 'Weltbezug',
  repraesentation: 'Darstellungsform',
  vorwissen: 'Vorwissen',
  ansatz: 'Didaktischer Ansatz',
  anleitung: 'Anleitung'
};

/** Fields the choice of the sequence reads (core kettenwerte.ts). */
const KETTENFELDER: readonly string[] = [...STUNDENMERKMAL_FELDER, 'zielart', 'handlung'];

/** Why the sequence was chosen, for the reasons the core gives no sentence for (kettenGrund). */
const GRUND_TEXT: Record<string, string> = {
  'zieltyp-text': 'Der Text nennt den Ablauf.',
  zielart: 'Aus der Zielart abgeleitet.',
  'zielart-signal': 'Aus der Zielart abgeleitet, die Wortregeln im Text gefunden haben.',
  'zielart-leser': 'Aus der Zielart abgeleitet, die der Text nennt.',
  uebung: 'Der Text beschreibt eine Übung.',
  verb: 'Aus einem Tätigkeitswort im Text abgeleitet.',
  ansatz: 'Aus dem didaktischen Ansatz abgeleitet.'
};

const prozent = (p: number) => Math.round(p * 100);
const gesetzt = (v: unknown): v is string => typeof v === 'string' && v !== '';

function ablaufGrund(r: MatchResult, stand: LeseStand): string {
  if (r.modus !== 'ablauf') return '';
  const angenommen = r.pflichtangaben?.angenommen ?? [];
  const satz = (feld: string, wert?: unknown) => angenommen.find((a) => a.feld === feld && (wert === undefined || a.wert === wert))?.grund;
  // The core gave up the first choice (frame not fillable, named method without room): its note says why.
  const ersatz = (r.annahmen ?? []).filter((t) => t.includes('stattdessen „'));
  if (ersatz.length) return ersatz.join(' ');
  if (r.kettenGrund === 'zieltyp') return gesetzt(stand.gewaehlt.zieltyp) ? 'Von dir gewählt.' : 'Vom Sprachmodell gewählt.';
  // The learned choice reads the text as a whole: say that no features carry it.
  if (r.kettenGrund?.startsWith('modell:')) {
    return `${satz('zieltyp', r.kette?.id) ?? 'Aus dem Text geschätzt.'} Dafür lagen weniger als ${STUNDENMERKMALE_MIN} sichere Stundenmerkmale vor, deshalb tragen hier keine Merkmale die Wahl.`;
  }
  return satz('zieltyp', r.kette?.id) ?? GRUND_TEXT[r.kettenGrund ?? ''] ?? satz('zielart') ?? 'Aus den Angaben abgeleitet.';
}

/** Where the didactic approach comes from and what it did. */
function ansatzGrund(
  r: MatchResult,
  stand: LeseStand,
  labelOf: (scheme: string, code: string) => string,
  ketten: ReadonlyArray<Funktionskette>,
  blocksById: ReadonlyMap<string, Baustein>
): string {
  const namen = (codes: readonly string[]) => codes.map((c) => `„${labelOf('ansatz', c)}“`).join(', ');
  const roh = (r.kriterien as Record<string, unknown>).ansatz;
  const codes = (Array.isArray(roh) ? roh : [roh]).filter(gesetzt);
  if (!codes.length) {
    const eigen = (r.modus === 'ablauf' && ketten.find((k) => k.id === r.kette?.id)?.ansatz) || [];
    return `Keiner angegeben und keiner im Text erkannt.${eigen.length ? ` Der Ablauf selbst steht für ${namen(eigen)}.` : ''}`;
  }
  const beleg = r.erkannt.find((e) => e.feld === 'ansatz')?.beleg;
  const nurVermutet = Boolean(beleg?.startsWith('semantisch'));
  const hat = (o?: Record<string, unknown>) => Array.isArray(o?.ansatz) && o.ansatz.length > 0;
  const woher = hat(stand.gewaehlt)
    ? 'von dir gewählt'
    : hat(stand.ki)
      ? 'vom Sprachmodell gelesen'
      : nurVermutet
        ? 'nur aus dem Text vermutet, zählt deshalb schwächer'
        : `aus dem Text${beleg ? `: „${beleg}“` : ''}`;
  if (r.modus !== 'ablauf') return `${namen(codes)}, ${woher}.`;
  const methoden = r.schritte ?? [];
  const treffer = methoden.filter((s) => blocksById.get(s.baustein)?.ansatz?.some((x) => codes.includes(x))).length;
  return `${namen(codes)}, ${woher}. ${r.kettenGrund === 'ansatz' ? 'Er hat den Ablauf bestimmt. ' : ''}${treffer} von ${methoden.length} Methoden des Vorschlags gehören dazu.`;
}

function schrittGruende(r: MatchResult, ketten: ReadonlyArray<Funktionskette>, imAblauf: ReadonlySet<string>): SchrittGrund[] {
  if (r.modus !== 'ablauf') return [];
  const kettenschritte = ketten.find((k) => k.id === r.kette?.id)?.schritte ?? [];
  return [
    ...(r.schritte ?? []).map((s) => ({
      schritt: s.schritt,
      label: s.label,
      methode: s.name,
      ersetzt: !imAblauf.has(s.baustein),
      ...(s.begruendung ? { begruendung: s.begruendung } : { hinweis: 'Im Text genannt und deshalb aufgenommen.' })
    })),
    ...(r.offenGruende ?? []).map((o) => ({
      schritt: o.schritt,
      label: kettenschritte.find((k) => k.id === o.schritt)?.label ?? o.schritt,
      methode: null,
      ersetzt: false,
      hinweis: o.grund
    }))
  ];
}

/**
 * What the app read from the request and what of it chose the sequence. Reads only the answer of the matcher and the
 * sources kept with it; changes nothing.
 */
export function erkannteMerkmale(
  r: MatchResult,
  stand: LeseStand,
  labelOf: (scheme: string, code: string) => string,
  ketten: ReadonlyArray<Funktionskette>,
  blocksById: ReadonlyMap<string, Baustein>,
  /** Methods in the flow as it is now. */
  imAblauf: ReadonlySet<string>,
  /** Names and value labels of the further features (GET /api/elementmerkmale), for the heads the vocabularies do not know. */
  merkmalNamen: ReadonlyMap<string, MerkmalName> = new Map()
): Erkannt {
  const wertLabel = (feld: string, code: string) => {
    if (code === 'keine-angabe') return 'keine Angabe';
    const eigen = merkmalNamen.get(feld)?.werte[code];
    if (eigen) return eigen;
    if (code === 'anderes-fach') return 'anderes Fach';
    if (feld === 'fach') return code;
    if (feld === 'handlung') return handlungName(code);
    if (feld === 'kette') return ketten.find((k) => k.id === code)?.label ?? code;
    return labelOf(feld, code);
  };
  const kriterien = r.kriterien as Record<string, unknown>;
  const lesung = stand.lesung;

  const merkmale = KETTENFELDER.map((feld): MerkmalZeile => {
    const titel = TITEL[feld];
    const gelesen = lesung?.merkmale[feld];
    const imText = r.erkannt.find((e) => e.feld === feld);
    // The core leaves the learning action out of kriterien, so its sources are read in the order they win.
    const genutzt =
      feld === 'handlung'
        ? [stand.gewaehlt[feld], stand.ki?.[feld], gelesen && lesung && gelesen.p >= lesung.schwelle ? gelesen.wert : undefined]
        : [kriterien[feld]];
    const code = [...genutzt, imText?.wert].find(gesetzt);
    const lesart = gelesen ? `${wertLabel(feld, gelesen.wert)}, ${prozent(gelesen.p)} %` : '';
    if (!code) {
      // The value table counts every reading with its probability, also below the threshold.
      const anteilig = r.modus === 'ablauf' && r.kettenGrund === 'werte' && Boolean((kriterien.merkmalsverteilung as Record<string, unknown> | undefined)?.[feld]);
      const unsicher = gelesen && lesung && gelesen.p < lesung.schwelle;
      return { feld, titel, wert: null, herkunft: !unsicher ? 'nicht erkannt' : anteilig ? 'unsicher, zählt nur anteilig' : 'zu unsicher, nicht verwendet', ...(lesart ? { nebenbei: `Modell: ${lesart}` } : {}) };
    }
    const vomModell = gelesen && lesung && gelesen.wert === code && gelesen.p >= lesung.schwelle;
    let herkunft: string;
    if (gesetzt(stand.gewaehlt[feld])) herkunft = 'von dir gewählt';
    else if (stand.ki && gesetzt(stand.ki[feld])) herkunft = 'Sprachmodell';
    else if (feld === 'zielart' && kriterien.zielartAusText === true) herkunft = 'Wortregeln im Text';
    // The reader's learning action goes before the one in the text; for every other field the text wins (mitTextsignalen).
    else if (vomModell && (feld === 'handlung' || !imText)) herkunft = `lokales Modell, ${prozent(gelesen.p)} %`;
    else if (imText) herkunft = `aus dem Text: „${imText.beleg}“`;
    else herkunft = 'lokales Modell';
    return { feld, titel, wert: wertLabel(feld, code), herkunft, ...(gelesen && gelesen.wert !== code ? { nebenbei: `Modell: ${lesart}` } : {}) };
  });

  const ohneWert = (m: { wert: string; werte?: string[] }) => (m.werte ? !m.werte.some((w) => w !== 'keine-angabe') : m.wert === 'keine-angabe');
  const sonst = Object.entries(lesung?.merkmale ?? {}).filter(([feld]) => !KETTENFELDER.includes(feld));
  const weitere = sonst
    .filter(([, m]) => !ohneWert(m))
    .map(([feld, m]) => ({
      feld,
      titel: TITEL[feld] ?? merkmalNamen.get(feld)?.name ?? feld,
      wert: (m.werte?.length ? m.werte.filter((c) => c !== 'keine-angabe') : [m.wert]).map((c) => wertLabel(feld, c)).join(', '),
      prozent: prozent(m.p),
      sicher: m.p >= lesung!.schwelle
    }))
    // The model's own sequence first: it is what a reader compares with the chosen one.
    .sort((a, b) => Number(b.feld === 'kette') - Number(a.feld === 'kette'));

  const schaetzung = lesung?.merkmale.kette;
  const kontrolle =
    r.modus === 'ablauf' && schaetzung && lesung && schaetzung.p >= lesung.schwelle && schaetzung.wert !== r.kette?.id
      ? `Zur Kontrolle: Direkt aus dem Text schätzt das Modell einen anderen Ablauf, „${wertLabel('kette', schaetzung.wert)}“ (${prozent(schaetzung.p)} %). Diese Schätzung entscheidet nicht mit.`
      : undefined;

  return {
    ...(r.modus === 'ablauf' && r.kette ? { ablauf: { label: r.kette.label, grund: ablaufGrund(r, stand), ...(kontrolle ? { kontrolle } : {}) } } : {}),
    ansatz: ansatzGrund(r, stand, labelOf, ketten, blocksById),
    schritte: schrittGruende(r, ketten, imAblauf),
    merkmale,
    weitere,
    ohneAngabe: sonst.length - weitere.length,
    ...(lesung ? { modell: { name: lesung.modell, schwelleProzent: prozent(lesung.schwelle) } } : {})
  };
}
