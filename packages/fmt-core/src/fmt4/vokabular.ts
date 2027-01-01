/**
 * FMT 4.1 – Vokabulardienst: die Werte jedes Anfragefelds, jeder Facette und jedes Vokabulars mit Bezeichnung,
 * Definition, altLabels und Verweisen; für eine unbekannte Eingabe die nächsten Treffer. REST (/api/vocabularies) und
 * MCP (describe_vocabulary, Fehlermeldungen mit Vorschlägen) lesen ihn. Ohne Dateizugriff.
 */
import type { Begriffsaufloesung } from '../begriffe.js';
import { ZAHL_GRENZEN, type ZahlGrenze } from '../zuordnung.js';
import type { Facette, Fmt4Data, Vokabular, Wert } from './typen.js';

/**
 * Anfragefelder, deren Facette nicht im Register steht oder deren Feld mehr Werte annimmt als die Facette (rolle,
 * feedback, sequenz nehmen das ganze Schema): Bezeichnung, Vokabular und Typ, wie der Matcher das Feld liest.
 */
const FELDER: Record<string, { label?: string; vokabular?: string; typ?: Feldtyp }> = {
  text: { label: 'Anfrage in freiem Text' },
  modus: { label: 'Planungsmodus', vokabular: 'anfrage:modus' },
  zieltyp: { label: 'Zieltyp (Ablaufmuster)', vokabular: 'ablaufmuster' },
  kettennennung: { label: 'Vom Sprachmodell genannter Ablauf', vokabular: 'ablaufmuster' },
  liefert: { label: 'Lernzustand, den die Methode liefern soll', vokabular: 'lernzustand' },
  begleitziel: { label: 'Begleitziel', vokabular: 'begleitziel' },
  handlung: { label: 'Lernhandlung', vokabular: 'actions' },
  handlung2: { label: 'Zweite Lernhandlung', vokabular: 'actions' },
  feedback: { vokabular: 'feedback' },
  sequenz: { vokabular: 'sequenzlogik' },
  rolle: { vokabular: 'agentenrolle' },
  termine: { label: 'Anzahl der Termine' },
  raumzeit: { label: 'Ort und Zeit', vokabular: 'raumzeit' },
  gruppe: { label: 'Größe der Lerngruppe' },
  lehrende: { label: 'Anzahl der Lehrenden' },
  vorwissen: { label: 'Vorwissen', vokabular: 'vorwissen' },
  vorhanden: { label: 'Erreichte Lernzustände', vokabular: 'lernzustand' },
  komplexitaet: { label: 'Komplexität des Inhalts', vokabular: 'komplexitaet' },
  sprachniveau: { label: 'Sprachniveau der Lerngruppe', vokabular: 'sprachniveau' },
  ohneSchrift: { label: 'Was die Lernenden noch nicht können', vokabular: 'anfrage:ohneSchrift' },
  thema: { label: 'Thema' },
  einheit: { label: 'Einheit' },
  maxTechnik: { label: 'Höchstens verfügbare Geräte', vokabular: 'technikbedarf' },
  ohneInternet: { label: 'Ohne Internet', typ: 'bool' },
  ohneKI: { label: 'Ohne KI', typ: 'bool' },
  maxVorbereitung: { label: 'Vorbereitungszeit in Minuten' },
  raum: { label: 'Raumtyp', vokabular: 'raumtyp' },
  raumBietet: { label: 'Raumeigenschaften über den Raumtyp hinaus', vokabular: 'raumbedarf' },
  fachausstattungArt: { label: 'Art der Fachausstattung', vokabular: 'fachausstattungart' },
  nachweis: { label: 'Nachweisform', vokabular: 'nachweisform' },
  bewertet: { label: 'Wird benotet oder bewertet', typ: 'bool' },
  variante: { label: 'Nummer des alternativen Vorschlags' },
  bevorzugt: { label: 'Bevorzugte Methoden (Kennungen)', typ: 'kennungen' },
  planungsprofil: { label: 'Planungsprofil', vokabular: 'planungsprofil' }
};

export type Feldtyp = 'code' | 'zahl' | 'bool' | 'text' | 'kennungen';

export interface AnfragefeldUebersicht {
  feld: string;
  facette?: string;
  label: string;
  typ: Feldtyp;
  werte: number;
  vokabular?: string;
  grenzen?: ZahlGrenze;
}

export interface FacettenUebersicht {
  id: string;
  label: string;
  traeger: string;
  aussageart?: string;
  w_felder?: string[];
  vokabular?: string;
  werte: number;
}

export interface VokabularSeite {
  id: string;
  label: string;
  definition?: string;
  quelle: Vokabular['quelle'];
  werte: Wert[];
  /** Werte insgesamt (nach der Suche). */
  gesamt: number;
  seite: number;
  proSeite?: number;
}

export interface VokabularOptionen {
  /** Seite ab 1 (mit proSeite). */
  seite?: number;
  /** Werte je Seite; ohne Angabe alle. */
  proSeite?: number;
  /** Nur Werte, deren Code, Bezeichnung, altLabel oder Definition den Text enthält (Groß-/Kleinschreibung und Akzente egal). */
  suche?: string;
}

const fold = (s: string) =>
  String(s)
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/ß/g, 'ss')
    .trim();
/** Gefaltet und ohne Zeichen außer Buchstaben und Ziffern: „Sek 1“ und „sek1“ sind gleich. */
const kompakt = (s: string) => fold(s).replace(/[^a-z0-9]/g, '');

function levenshtein(a: string, b: string): number {
  if (a === b) return 0;
  let vorher = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const jetzt = [i];
    for (let j = 1; j <= b.length; j++) jetzt[j] = Math.min(vorher[j] + 1, jetzt[j - 1] + 1, vorher[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    vorher = jetzt;
  }
  return vorher[b.length];
}

/** Ähnlichkeit zweier kompakter Texte zwischen 0 und 1 (Editierabstand im Verhältnis zur Länge). */
function aehnlichkeit(a: string, b: string): number {
  if (!a || !b) return 0;
  if (a === b) return 1;
  return 1 - levenshtein(a, b) / Math.max(a.length, b.length);
}

/** Ab dieser Ähnlichkeit gilt ein Wert als Vorschlag für eine unbekannte Eingabe. */
const SCHWELLE = 0.6;

/**
 * Ähnlichkeit einer kompakten Eingabe zu einem kompakten Text: gleich 1, Präfix (einer beginnt mit dem anderen) 0,9,
 * Teilwort (einer enthält den anderen) 0,75 bis 0,95 je nach Längenverhältnis, sonst der Editierabstand. Ein Text ist
 * erst ab drei Zeichen Teilwort der Eingabe, damit kurze Codes („a“) nicht in jeder Eingabe stecken.
 */
function treffer(e: string, t: string): number {
  if (!e || !t) return 0;
  if (e === t) return 1;
  const kurz = Math.min(e.length, t.length) / Math.max(e.length, t.length);
  if (t.startsWith(e) || (t.length >= 3 && e.startsWith(t))) return Math.max(0.9, 0.9 + 0.09 * kurz);
  if (t.includes(e) || (t.length >= 3 && e.includes(t))) return 0.75 + 0.2 * kurz;
  return aehnlichkeit(e, t);
}

/** Die n besten Einträge nach Punkten; über der Schwelle, sonst (nie leer) die ähnlichsten überhaupt. */
function beste<T>(eintraege: Array<{ x: T; punkte: number }>, n: number): T[] {
  const sortiert = eintraege.map((e, i) => ({ ...e, i })).sort((a, b) => b.punkte - a.punkte || a.i - b.i);
  const gut = sortiert.filter((e) => e.punkte >= SCHWELLE);
  return (gut.length ? gut : sortiert).slice(0, n).map((e) => e.x);
}

/** Texte eines Werts, mit denen eine Eingabe verglichen wird: Code, Bezeichnung, altLabels und kurze Teile der Definition. */
const vergleichstexte = (w: Wert): string[] => [
  w.code,
  w.label,
  ...w.altLabels,
  ...(w.definition || '')
    .split(/[,;]/)
    .map((t) => t.trim())
    .filter((t) => t && t.split(/\s+/).length <= 3)
];

/**
 * Dateiname (ohne `.ttl`) und Pfadsegment unter `vocab/` für ein Vokabular: `/` und `:` werden zu `__`
 * (`agentenrolle/lehrkraftrolle` → `agentenrolle__lehrkraftrolle`, `crosswalk:oeh-faecher` → `crosswalk__oeh-faecher`).
 */
export const vokabularDatei = (id: string): string => id.replace(/[/:]/g, '__');

/** Lesbare Seiten der veröffentlichten Vokabulare (Repo Szenariobaukasten-Vokabulare). Die Begriffe selbst heißen `<NS>vocab/…`. */
export const VOKABULAR_SEITEN = 'https://vocabs.szenariobaukasten.de/';

/** Gruppen mit eigenem veröffentlichtem Vokabular; die übrigen `gruppe__teil` stehen dort nur im Vokabular der Gruppe. */
const EIGENE_TEILE = ['typisierung', 'anfrage'];

/**
 * Seite eines Vokabulars oder Begriffs (`datei` wie in {@link vokabularDatei}) auf {@link VOKABULAR_SEITEN}; undefined für
 * Crosswalks, die dort durch Kopien der OpenEduHub-Vokabulare ersetzt sind.
 */
export function vokabularSeite(datei: string, code?: string): string | undefined {
  const [gruppe, teil] = datei.split('__');
  if (gruppe === 'crosswalk') return undefined;
  const ordner = teil && !EIGENE_TEILE.includes(gruppe) ? gruppe : datei;
  return `${VOKABULAR_SEITEN}${ordner}/${code ? encodeURIComponent(code) : ''}`;
}

export function createVokabulardienst(data: Fmt4Data, aufloesung: Pick<Begriffsaufloesung, 'aufloesen'>) {
  const facetten = new Map<string, Facette>([...data.facetten, ...data.szenarioFacetten].map((f) => [f.id, f]));
  const felder = new Map(data.anfragevertrag.map((a) => [a.feld, a]));
  /** Anfragefeld je Facette (erstes Feld des Vertrags, das sie trägt). */
  const feldVonFacette = new Map<string, string>();
  for (const a of data.anfragevertrag) if (!feldVonFacette.has(a.facette)) feldVonFacette.set(a.facette, a.feld);

  const feldVokabular = (feld: string): string | undefined => {
    const a = felder.get(feld);
    if (!a) return undefined;
    return FELDER[feld]?.vokabular ?? data.vokabularVon[a.facette];
  };

  /** Vokabular und Anfragefeld zu einem Anfragefeld, einer Facetten-ID oder einer Vokabular-ID. */
  const finde = (schluessel: string): { vokabular?: Vokabular; feld?: string } => {
    // lernort ist der frühere Name von raum (die Anfrage nimmt beide).
    if (schluessel === 'lernort' && !felder.has('lernort')) return finde('raum');
    if (felder.has(schluessel)) {
      const id = feldVokabular(schluessel);
      return { feld: schluessel, ...(id ? { vokabular: data.vokabulare[id] } : {}) };
    }
    if (facetten.has(schluessel)) {
      const id = data.vokabularVon[schluessel];
      const feld = feldVonFacette.get(schluessel);
      return { ...(feld ? { feld } : {}), ...(id ? { vokabular: data.vokabulare[id] } : {}) };
    }
    // Nur eigene Schlüssel: „constructor“ ist kein Vokabular, auch wenn das Objekt ihn erbt.
    return Object.hasOwn(data.vokabulare, schluessel) ? { vokabular: data.vokabulare[schluessel] } : {};
  };

  const typVon = (feld: string, facette?: Facette): Feldtyp => {
    if (FELDER[feld]?.typ) return FELDER[feld].typ!;
    if (feld in ZAHL_GRENZEN || facette?.werttyp === 'zahl') return 'zahl';
    if (facette?.werttyp === 'bool') return 'bool';
    return feldVokabular(feld) ? 'code' : 'text';
  };

  return {
    /** Anfragefelder und Facetten mit Vokabular-ID und Anzahl der Werte, ohne die Werte selbst. */
    uebersicht(): { anfragefelder: AnfragefeldUebersicht[]; facetten: FacettenUebersicht[] } {
      const anfragefelder = data.anfragevertrag.map((a): AnfragefeldUebersicht => {
        const f = facetten.get(a.facette);
        const vokabular = feldVokabular(a.feld);
        const grenzen = (ZAHL_GRENZEN as Record<string, ZahlGrenze>)[a.feld];
        return {
          feld: a.feld,
          facette: a.facette,
          label: FELDER[a.feld]?.label ?? f?.label ?? a.feld,
          typ: typVon(a.feld, f),
          werte: vokabular ? data.vokabulare[vokabular].werte.length : 0,
          ...(vokabular ? { vokabular } : {}),
          ...(grenzen ? { grenzen: { ...grenzen } } : {})
        };
      });
      const liste = [...facetten.values()].map((f): FacettenUebersicht => {
        const vokabular = data.vokabularVon[f.id];
        return {
          id: f.id,
          label: f.label,
          traeger: f.traeger,
          ...(f.aussageart ? { aussageart: f.aussageart } : {}),
          ...(f.w_felder ? { w_felder: f.w_felder } : {}),
          ...(vokabular ? { vokabular } : {}),
          werte: vokabular ? data.vokabulare[vokabular].werte.length : 0
        };
      });
      return { anfragefelder, facetten: liste };
    },

    /** Werte zu einem Anfragefeld, einer Facetten-ID oder einer Vokabular-ID, auf Wunsch gefiltert und seitenweise. */
    vokabular(schluessel: string, opt: VokabularOptionen = {}): VokabularSeite | undefined {
      const v = finde(schluessel).vokabular;
      if (!v) return undefined;
      const gesucht = opt.suche ? fold(opt.suche) : '';
      const treffer = gesucht ? v.werte.filter((w) => [w.code, w.label, ...w.altLabels, w.definition || ''].some((t) => fold(t).includes(gesucht))) : v.werte;
      const seite = Math.max(1, Math.floor(opt.seite ?? 1));
      const proSeite = opt.proSeite != null ? Math.max(1, Math.floor(opt.proSeite)) : undefined;
      const werte = proSeite ? treffer.slice((seite - 1) * proSeite, seite * proSeite) : treffer;
      return {
        id: v.id,
        label: v.label,
        ...(v.definition ? { definition: v.definition } : {}),
        quelle: v.quelle,
        werte,
        gesamt: treffer.length,
        seite: proSeite ? seite : 1,
        ...(proSeite ? { proSeite } : {})
      };
    },

    /**
     * Die nächsten Werte zu einer Eingabe, die kein Wert des Felds ist: zuerst die Begriffsauflösung (Bezeichnung,
     * altLabel, URI, Textregeln der Anfrage), sonst Präfix, Teilwort und Zeichenähnlichkeit auf gefalteten Codes,
     * Bezeichnungen und altLabels. `feld` ist ein Anfragefeld, eine Facetten-ID oder eine Vokabular-ID. Ist nichts
     * ähnlich genug, kommen die n ähnlichsten Werte; leer nur, wenn das Feld kein Vokabular mit Werten hat.
     */
    naechste(feld: string, eingabe: string, n = 3): Array<{ code: string; label: string }> {
      const { vokabular, feld: anfragefeld } = finde(feld);
      if (!vokabular || !eingabe?.trim()) return [];
      const nachCode = new Map(vokabular.werte.map((w) => [w.code, w]));
      const out: Array<{ code: string; label: string }> = [];
      const nimm = (w: Wert) => {
        if (out.length < n && !out.some((x) => x.code === w.code)) out.push({ code: w.code, label: w.label });
      };
      if (anfragefeld) {
        for (const a of aufloesung.aufloesen([{ begriff: eingabe, feld: anfragefeld }])) {
          for (const k of a.kandidaten) for (const c of [k.wert].flat()) if (typeof c === 'string' && nachCode.has(c)) nimm(nachCode.get(c)!);
        }
        if (out.length) return out;
      }
      const e = kompakt(eingabe);
      beste(
        vokabular.werte.map((w) => ({ x: w, punkte: Math.max(...vergleichstexte(w).map((t) => treffer(e, kompakt(t)))) })),
        n
      ).forEach(nimm);
      return out;
    },

    /**
     * Die nächsten Anfragefelder, Facetten-IDs und Vokabular-IDs zu einer unbekannten ID (für eine 404 oder einen
     * Fehler von describe_vocabulary), mit Bezeichnung; nie leer.
     */
    naechsteVokabulare(eingabe: string, n = 3): Array<{ code: string; label: string }> {
      const namen = new Map<string, string>();
      for (const a of data.anfragevertrag) if (!namen.has(a.feld)) namen.set(a.feld, FELDER[a.feld]?.label ?? facetten.get(a.facette)?.label ?? a.feld);
      for (const f of facetten.values()) if (!namen.has(f.id)) namen.set(f.id, f.label);
      for (const v of Object.values(data.vokabulare)) if (!namen.has(v.id)) namen.set(v.id, v.label);
      const e = kompakt(eingabe ?? '');
      return beste(
        [...namen].map(([code, label]) => ({ x: { code, label }, punkte: Math.max(treffer(e, kompakt(code)), treffer(e, kompakt(label))) })),
        n
      );
    }
  };
}

export type Vokabulardienst = ReturnType<typeof createVokabulardienst>;
