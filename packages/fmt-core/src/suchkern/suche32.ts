/**
 * Suche 3.2.8: Schicht über dem Kern 3.0 (`erstelleSuche`), portiert aus `baukasten/suche32.py` des Entwicklerpakets 3.2.8.
 *
 * Was die Schicht dazu bringt (Wortlaut der Referenz):
 *  1. Katalog: Die KI-Kurationen gehen in die Suche ein (Methodendatenbank 3.2.7). Alles bleibt ungeprüft (K-3) und wirkt
 *     nur als vorläufige Angabe oder als Rangmerkmal, nie als Zusage.
 *  2. Eingabevertrag 3.2: Lernort mit Ortsprofil, Zweck der Einheit, feinere Lernhandlungen (Schreiben, Übersetzen),
 *     Risiko Maschine, Nachweiszweck Bewertung, Verbindlichkeit je Angabe.
 *  3. Rangfolge: Prüfergebnisse und Zusageklassen des Kerns bleiben; die Reihenfolge innerhalb gleicher Prüfergebnisse
 *     nutzt Passung (Zweck, feine Lernhandlung, Bildungsbereich), Fach, Wünsche und Namensnähe; Gleichstände werden ausgewiesen.
 *
 * Zustandslos (Design 2026-12-04, E3): Die Referenz stellt den globalen Zustand des Python-Kerns je Aufruf um und schützt das
 * mit einer Sperre. Hier bekommt die Schicht bei der Konstruktion einen eigenen Kern mit erweitertem Vertrag und Katalog 3.2;
 * je Aufruf wird nichts Gemeinsames verändert. Gleichzeitige Aufrufe sind damit ohne Sperre sicher.
 *
 * Browsertauglich (ohne node:fs). Die Daten kommen als `SuchkernSuchdatenQuelle` (wie für den Kern) samt Merkmalen je Methode;
 * die Bausteine (Name, Alternativnamen, Kurzbeschreibung, Durchführung, Fachbereich, ungeeignete Stufen, Lernfunktionen)
 * liefert der Aufrufer.
 */
import { erstelleSuche, tokens, vektor, basis, type SuchkernAntwort, type SuchkernModus, type SuchkernSuche, type SuchkernVariante } from './suche.js';
import { suchdatenAusSuchkern, type SuchkernSuchdatenQuelle, type SuchkernSuchdatenOptionen } from './suche-daten.js';
import { SuchkernEingabeFehler, pruefeEingabe, type SuchkernEingabevertrag, type SuchkernPaar, type SuchkernPruefOptionen } from './vertrag.js';
import { pyRepr, pyRound, pySumme, pyVergleich } from './pythonform.js';

export const SUCHE32_VERSION = '3.2.8';

// ------------------------------------------------------------------ Eingabevertrag 3.2 (Ergänzungen zu 3.0)
const RAUM_ERWEITERT = ['bewegungsflaeche', 'aussenort', 'wandflaeche'];
type Ortsprofil = { name: string; raum: string[] | null; dazu?: [string, unknown][] };
/** Ortsprofil: was an diesem Ort üblicherweise vorhanden ist. Fachlich gesetzt (Referenz), nicht aus dem Benchmark abgeleitet. */
export const LERNORTE: Record<string, Ortsprofil> = {
  klassenraum: { name: 'Klassenraum', raum: ['schreibplatz', 'wandflaeche', 'stellflaeche'] },
  seminarraum: { name: 'Seminarraum', raum: ['schreibplatz', 'wandflaeche', 'stellflaeche'] },
  hoersaal: { name: 'Hörsaal', raum: ['schreibplatz', 'wandflaeche'] },
  fachraum: { name: 'Fachraum', raum: ['schreibplatz', 'fachausstattung', 'wandflaeche'] },
  labor: { name: 'Labor', raum: ['schreibplatz', 'fachausstattung', 'stellflaeche'] },
  computerraum: { name: 'Computerraum', raum: ['schreibplatz', 'wandflaeche'], dazu: [['geraete', 'je_person'], ['netz', true]] },
  kunstraum: { name: 'Kunstraum', raum: ['schreibplatz', 'fachausstattung', 'wandflaeche'] },
  musikraum: { name: 'Musikraum', raum: ['stellflaeche', 'fachausstattung', 'bewegungsflaeche'] },
  werkstatt: { name: 'Werkstatt oder Lehrküche', raum: ['schreibplatz', 'stellflaeche', 'fachausstattung'] },
  betrieb: { name: 'Arbeitsplatz im Betrieb', raum: ['schreibplatz', 'stellflaeche', 'fachausstattung'] },
  turnhalle: { name: 'Turnhalle', raum: ['stellflaeche', 'bewegungsflaeche'] },
  sportplatz: { name: 'Sportplatz', raum: ['stellflaeche', 'bewegungsflaeche', 'aussenort'] },
  bewegungsraum: { name: 'Bewegungsraum', raum: ['stellflaeche', 'bewegungsflaeche'] },
  stuhlkreis: { name: 'Stuhl- oder Morgenkreis', raum: ['stellflaeche'] },
  aussen: { name: 'außerschulischer Ort (Natur, Museum, Gedenkstätte)', raum: ['aussenort', 'stellflaeche', 'bewegungsflaeche'] },
  online: { name: 'online', raum: null, dazu: [['teilnahme_ort', 'verteilt'], ['netz', true], ['geraete', 'je_person']] }
};
/** Zweck der Einheit → Lernfunktionen der Bausteine (2.1); 'bewertung' über die eigene Liste ZWECK_BEWERTUNG. */
export const ZWECKE: Record<string, string[]> = {
  einfuehren: ['orientierung', 'erwerb'],
  erarbeiten: ['erwerb', 'verstehen', 'problemloesen'],
  ueben: ['konsolidierung', 'anwendung'],
  wiederholen: ['konsolidierung'],
  anwenden: ['anwendung'],
  reflektieren: ['metakognition'],
  diagnose: ['diagnose'],
  bewertung: []
};
/** Feine Lernhandlungen: für den Kern auf die bisherige Handlung abgebildet, als Präferenz in der Rangfolge. */
export const FEINE_HANDLUNGEN: Record<string, string> = { 'act.write': 'act.create', 'act.translate': 'act.describe' };
const RISIKO_NEU = ['maschine'];
/** Vertrag 3.0: 'funktion' kennt Werte, für die der Katalog keine Daten hat (Katalog: erwerb, metakognition, problemloesen). */
const FUNKTION_ALIAS: Record<string, string> = { erarbeitung: 'erwerb', reflexion: 'metakognition', transfer: 'anwendung' };

// ------------------------------------------------------------------ Verbindlichkeit je Angabe (seit 3.2.8)
export const VERBINDLICHKEITEN = ['bedingung', 'wunsch', 'kontext', 'rueckfrage'] as const;
export type Verbindlichkeit = (typeof VERBINDLICHKEITEN)[number];
/** Voreinstellung nach Lauf M (04.12.2026): Gerätenutzung Kontext, Funktion Wunsch. */
export const VERBINDLICHKEIT_STANDARD: Record<string, Verbindlichkeit> = { geraete_nutzung: 'kontext', funktion: 'wunsch' };
/** Angaben, die als Wunsch wirken können: Katalogfakt und gesuchter Wert. Angaben über die Lerngruppe wirken nur als Bedingung. */
const WUNSCH_PRUEFUNG: Record<string, (w: unknown) => [string, string]> = {
  geraete_nutzung: () => ['material_types', 'geraet'],
  funktion: (w) => ['methods', 'funktion:' + ((Object.hasOwn(FUNKTION_ALIAS, String(w)) ? FUNKTION_ALIAS[String(w)] : undefined) ?? String(w))],
  darstellung: (w) => ['methods', 'darstellung:' + String(w)],
  aufgabenrahmen: () => ['methods', 'rahmen:fall'],
  struktur: (w) => ['methods', 'struktur:' + String(w)],
  nachweis_zweck: (w) => ['methods', 'zweck:' + String(w)],
  austausch: () => ['grouping', 'austausch'],
  nachweis: () => ['evidence_channels', 'response'],
  wahl: (w) => ['choice_options', String(w)]
};
export const WUNSCH_MOEGLICH = Object.keys(WUNSCH_PRUEFUNG);

// ------------------------------------------------------------------ eigene Kuration 3.2.6 (KI, ungeprüft)
const ZWECK_BEWERTUNG = new Set(['klassenarbeit-summativ', 'muendliche-leistungsabfrage', 'multiple-choice-test', 'vokabeltest-kurzkontrolle',
  'sportmotorischer-test', 'diktat-klassisch', 'fall-simulation-osce', 'vorfuehrung-rueckmeldung', 'referat', 'lernportfolio', 'team-based-learning']);
const FEIN_HANDLUNG: Record<string, Set<string>> = {
  'act.write': new Set(['freewriting', 'kreatives-schreiben', 'schreiben-mit-schreibrahmen', 'schreibkonferenz', 'textlupe', 'schreibgespraech',
    'ecriture-automatique', 'freinet-druckerei', 'lerntagebuch', 'lesetagebuch', 'brainwriting-635', 'one-minute-paper', 'clustering-schreiben',
    'klassenarbeit-summativ', 'diktat-klassisch', 'laufdiktat', 'tafelabschrift-abschreiben', 'cornell-methode', 'text-exzerpieren',
    'wiki-kollaboration', 'buddy-book', 'wandzeitung', 'collective-notebook', 'brain-dump']),
  'act.translate': new Set(['sprachvergleich', 'tandem-lernen'])
};

// ------------------------------------------------------------------ Fach und Bildungsbereich
const FACHBEREICH: Record<string, string> = {};
const setze = (bereich: string, faecher: string[]) => faecher.forEach((f) => (FACHBEREICH[f] = bereich));
setze('sprachen', ['deutsch', 'englisch', 'franzoesisch', 'latein', 'spanisch', 'sprache', 'rhetorik']);
setze('mathe-informatik', ['mathematik', 'informatik', 'statistik', 'edv']);
setze('nawi-technik', ['biologie', 'chemie', 'physik', 'sachunterricht', 'naturwissen', 'natur', 'technik', 'maschinenbau', 'architektur']);
setze('gesellschaft', ['geschichte', 'erdkunde', 'politik', 'wirtschaft', 'religion', 'ethik', 'philosophie', 'bwl']);
setze('aesthetik', ['kunst', 'musik']);
setze('sport', ['sport', 'bewegung']);
setze('beruf-praxis', ['kfz', 'metall', 'pflege', 'gastronomie', 'einzelhandel', 'bank', 'lernfeld', 'elektrotechnik', 'arbeitssicherheit',
  'berufsorientierung', 'arbeitslehre', 'erste_hilfe', 'medizin']);
/** Fach der Anfrage → Unterrichtsfächer der KI-Kuration 3.2.3 (F52). */
const FACH_F52: Record<string, string[]> = {
  deutsch: ['Deutsch', 'Deutsch als Zweitsprache'], englisch: ['Englisch', 'Fremdsprachen'], franzoesisch: ['Fremdsprachen'], latein: ['Fremdsprachen'],
  spanisch: ['Fremdsprachen'], sprache: ['Fremdsprachen', 'Deutsch als Zweitsprache'], erdkunde: ['Geographie'], politik: ['Politik', 'Gesellschaftslehre'],
  sachunterricht: ['Sachunterricht', 'Naturwissenschaften'], naturwissen: ['Naturwissenschaften', 'Sachunterricht'], natur: ['Naturwissenschaften', 'Biologie'],
  technik: ['Technik', 'Werken'], sport: ['Sport', 'Tanz'], bewegung: ['Sport', 'Tanz']
};
const pyCapitalize = (s: string) => (s ? s[0].toUpperCase() + s.slice(1).toLowerCase() : s);
/** Stufe → Sektor (F51) und → Stufenbezeichnung von 'ungeeignetBeiStufe' (2.1). */
function sektor(stufe: string | null): [string | null, string | null] {
  if (!stufe) return [null, null];
  for (const [p, s, u] of [['primar', 'sector.school', 'primar'], ['sek1', 'sector.school', 'sek1'], ['sek2', 'sector.school', 'sek2'],
    ['beruf', 'sector.vocational', 'berufsbildung'], ['hochschule', 'sector.higher', 'hochschule'], ['erwachsene', 'sector.adult', 'erwachsenenbildung'],
    ['elementar', 'sector.early', 'elementar']]) if (stufe.startsWith(p)) return [s, u];
  return [null, null];
}

// ------------------------------------------------------------------ Typen
/** Felder eines Bausteins (App 2.1), die die Suche 3.2.8 liest. */
export interface Baustein32 {
  name?: string | null;
  alternativname?: string | string[] | null;
  kurzbeschreibung?: string | null;
  durchfuehrung?: unknown;
  fachbereich?: string | string[] | null;
  ungeeignetBeiStufe?: string[] | null;
  lernfunktion?: string[] | null;
}

/** Methode mit Merkmalen (Datenbank 3.2.7), soweit die Schicht sie liest. */
type MethodeQuelle = SuchkernSuchdatenQuelle['methoden'][number] & {
  merkmale?: { merkmal: string; wert: unknown; quelle?: string; ki_bestaetigt?: string }[];
};
export type SuchkernSuchdaten32Quelle = Omit<SuchkernSuchdatenQuelle, 'methoden'> & { methoden: MethodeQuelle[] };

/** Eingabe der Suche 3.2.8 (schemas/suche_eingabe_3.2.8.schema.json). */
export interface SuchkernEingabe32 {
  id: string;
  text?: string;
  absicht?: string;
  angaben: Record<string, unknown>;
  verbindlichkeit?: Record<string, Verbindlichkeit>;
}

export interface SuchkernQuittung32 {
  kategorie: string;
  wert: unknown;
  wirkung: string;
}

/** Antwort der Suche 3.2.8 (schemas/suche_antwort_3.2.8.schema.json): Antwort 3.0 plus Platz, Gleichstand, Quittung. */
export type SuchkernAntwort32 = SuchkernAntwort & {
  suche_version: string;
  anfrage_3_0: SuchkernPaar[];
  quittung_3_2: SuchkernQuittung32[];
  gleichstand_spitze: number;
  rueckfragen: string[];
  hinweis_gleichstand: string | null;
};

export interface SuchkernSuche32 {
  /** Kern 3.0 mit Katalog und Vertrag 3.2 (für Prüfungen, die die Schicht nicht braucht). */
  readonly kern: SuchkernSuche;
  /** `optionen.vorlaeufig` reicht der Kern durch (Merkmale vorläufig verletzter Pflichten, Erweiterung der App). */
  sucheJson(eingabe: SuchkernEingabe32, modus?: SuchkernModus, optionen?: Pick<SuchkernPruefOptionen, 'vorlaeufig'>): SuchkernAntwort32;
}

export const RANG_32 = ['zusageklasse', 'konflikte_ohne_erschlossene_groesse', 'vorlaeufig_verletzte_pflichten', 'erfuellte_praeferenzen_negativ',
  'vorlaeufig_erfuellte_pflichten_negativ', 'offene_klaerungen_anfrage', 'passung_negativ', 'fachpassung_negativ', 'wuensche_negativ', 'namensnaehe_negativ',
  'offene_klaerungen_nur_muster', 'vorbereitung', 'kennung'] as const;
/** Vorbereitungsaufwand und Kennung entscheiden keinen echten Rang. */
const GLEICH_BIS = RANG_32.length - 2;
export const RANG_TEXT_32: Record<string, string> = {
  passung_negativ: 'Zweck, feine Lernhandlung oder Bildungsbereich passen schlechter',
  fachpassung_negativ: 'Fach passt schlechter (Unterrichtsfach 3.2.3 vor Fachbereich 2.1)',
  wuensche_negativ: 'weniger Wünsche im Katalog belegt (Angaben mit Verbindlichkeit wunsch)',
  namensnaehe_negativ: 'Name, Alternativnamen und Kurzbeschreibung ähneln der Anfrage weniger'
};

// ------------------------------------------------------------------ Katalog 3.2
type Fakt = { key: string; value: unknown; scope?: Record<string, unknown> | null; source_refs?: string[]; [k: string]: unknown };
const faktVon = (c: SuchkernVariante, key: string): Fakt | undefined =>
  (c.facts as unknown as Fakt[]).find((f) => f.key === key && !(f.scope && Object.keys(f.scope).length));
const gleich = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);

/** Werte an einen Fakt anhängen (ergänzen, nie ersetzen); fehlt der Fakt, wird er ungeprüft angelegt. */
function ergaenze(c: SuchkernVariante, key: string, werte: unknown[], quelle: string): void {
  if (!werte.length) return;
  const f = faktVon(c, key);
  if (!f) {
    (c.facts as unknown as Fakt[]).push({ key, value: [...werte], scope: {}, state: 'known', review: 'unreviewed', source_refs: [quelle], coverage: 'complete' });
    return;
  }
  const bisher = (f.value as unknown[] | null) ?? [];
  const neu = werte.filter((w) => !bisher.some((x) => gleich(x, w)));
  if (neu.length) {
    f.value = [...bisher, ...neu];
    f.source_refs = [...new Set([...(f.source_refs ?? []), quelle])].sort(pyVergleich);
  }
}

type Merkmal323 = { merkmal: string; wert: unknown };
/** Geprüfte Merkmale 3.2.3 aus der Methodendatenbank 3.2.7 (ohne F03; die Lernhandlungen stehen schon im Katalog). */
function merkmale323(methoden: MethodeQuelle[]): Map<string, Merkmal323[]> {
  return new Map(
    methoden.map((m) => [
      m.kennung,
      (m.merkmale ?? []).filter((x) => x.merkmal !== 'F03' && (x.quelle === 'ki_kuration_merkmale_3.2.3' || x.ki_bestaetigt))
    ])
  );
}

/** Katalog 3.0 + 3.2.3 (Nachweis F30, Aufgabenrahmen F49, Wahl F17) + eigene Listen 3.2.6; tiefe Kopie, das Original bleibt. */
function katalog32(gross: SuchkernVariante[], m323: Map<string, Merkmal323[]>): SuchkernVariante[] {
  const out = JSON.parse(JSON.stringify(gross)) as SuchkernVariante[];
  for (const c of out) {
    const m = basis(c.variant_id);
    for (const x of m323.get(m) ?? []) {
      const w = x.wert as Record<string, unknown> | string;
      if (x.merkmal === 'F30' && typeof w === 'string') ergaenze(c, 'evidence_channels', [w.slice(w.indexOf('.') + 1)], 'ki_kuration_3.2.3');
      else if (x.merkmal === 'F49' && typeof w === 'object' && w && w.kind === 'context.simulated') ergaenze(c, 'methods', ['rahmen:fall'], 'ki_kuration_3.2.3');
      else if (x.merkmal === 'F17' && typeof w === 'object' && w && ((w.halter as string[] | undefined) ?? []).includes('lernende')) {
        const wahl = ({ 'decision.path': 'reihenfolge', 'decision.content': 'thema' } as Record<string, string>)[String(w.bereich)];
        if (wahl) ergaenze(c, 'choice_options', [wahl], 'ki_kuration_3.2.3');
      }
    }
    if (ZWECK_BEWERTUNG.has(m)) ergaenze(c, 'methods', ['zweck:bewertung'], 'ki_kuration_3.2.6');
    for (const [a, ms] of Object.entries(FEIN_HANDLUNG))
      if (ms.has(m)) ergaenze(c, 'actions', [{ actor: 'learners', action: a, object: 'param:gegenstand' }], 'ki_kuration_3.2.6');
  }
  return out;
}

interface Profil {
  fachbereich: Set<string>;
  faecher: Set<string>;
  sektoren: Set<string>;
  ungeeignet: Set<string>;
  funktionen: Set<string>;
}
const alsListe = (v: string | string[] | null | undefined): string[] => (Array.isArray(v) ? v : v ? [v] : []);

function profil32(b: Baustein32 | undefined, m323: Merkmal323[]): Profil {
  return {
    fachbereich: new Set(alsListe(b?.fachbereich ?? null)),
    faecher: new Set(m323.filter((y) => y.merkmal === 'F52').map((y) => (y.wert as { local_label: string }).local_label)),
    sektoren: new Set(m323.filter((y) => y.merkmal === 'F51').flatMap((y) => (y.wert as { sectors: string[] }).sectors)),
    ungeeignet: new Set(b?.ungeeignetBeiStufe ?? []),
    funktionen: new Set(b?.lernfunktion ?? [])
  };
}

// ------------------------------------------------------------------ Rangmerkmale
/** 2 = Unterrichtsfach passt (F52), 1 = Fachbereich passt (2.1), 0 = übergreifend oder ohne Angabe, -1 = anderer Fachbereich. */
function fachpassung(fach: string | null, pr: Profil | undefined): number {
  if (!fach || !pr) return 0;
  if (pr.faecher.size && ((Object.hasOwn(FACH_F52, fach) ? FACH_F52[fach] : undefined) ?? [pyCapitalize(fach)]).some((f) => pr.faecher.has(f))) return 2;
  const ziel = Object.hasOwn(FACHBEREICH, fach) ? FACHBEREICH[fach] : undefined;
  if (!ziel || !pr.fachbereich.size) return 0;
  return pr.fachbereich.has(ziel) ? 1 : pr.fachbereich.has('uebergreifend') ? 0 : -1;
}
/** -1, wenn die Methode für den Bildungsbereich als ungeeignet gilt (2.1) oder nur andere Sektoren nennt (F51); sonst 0. */
function stufenpassung(stufe: string | null, pr: Profil | undefined): number {
  const [s, u] = sektor(stufe);
  if (!s || !pr) return 0;
  return pr.ungeeignet.has(u!) || (pr.sektoren.size && !pr.sektoren.has(s)) ? -1 : 0;
}
function zweckpassung(zweck: string | null, vid: string, pr: Profil | undefined): number {
  if (!zweck || !pr) return 0;
  if (zweck === 'bewertung') return ZWECK_BEWERTUNG.has(basis(vid)) ? 1 : 0;
  return ZWECKE[zweck].some((f) => pr.funktionen.has(f)) ? 1 : 0;
}
const feinpassung = (fein: string[], vid: string) => fein.filter((a) => FEIN_HANDLUNG[a].has(basis(vid))).length;

/** Python-Tupelvergleich für die Rangschlüssel (Zahlen, zuletzt die Kennung). */
function vergleicheSchluessel(a: unknown[], b: unknown[]): number {
  for (let i = 0; i < Math.min(a.length, b.length); i++) {
    const x = a[i];
    const y = b[i];
    if (typeof x === 'string' && typeof y === 'string') {
      const v = pyVergleich(x, y);
      if (v) return v;
    } else if ((x as number) !== (y as number)) return (x as number) < (y as number) ? -1 : 1;
  }
  return a.length - b.length;
}

// ------------------------------------------------------------------ Suche
type Rang32 = { fein: string[]; zweck: string | null; stufe: string | null; fach: string | null; wuensche: [string, string][]; rueckfragen: string[]; zweck_funktion?: string };
type Anfrage30 = { id: string; text: string; anf: SuchkernPaar[]; absicht: string };
const OBERSTE_32 = new Set(['id', 'text', 'absicht', 'angaben', 'verbindlichkeit']);
const istObjekt = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);
const sortiertWenn = (k: string, w: unknown) => (k === 'raum' && Array.isArray(w) ? [...w].sort(pyVergleich) : w);

/**
 * Baut die Suche 3.2.8. `quelle` wie für den Kern (Vertrag, Vokabulare, Methoden mit `operativ`) und dazu die Merkmale je
 * Methode; `baustein(kennung)` liefert die Felder des Bausteins. `mitAufgegangenen` wie beim Kern (nur für die Abnahme).
 */
export function erstelleSuche32(
  quelle: SuchkernSuchdaten32Quelle,
  baustein: (kennung: string) => Baustein32 | undefined,
  optionen: SuchkernSuchdatenOptionen = {}
): SuchkernSuche32 {
  const grund = suchdatenAusSuchkern(quelle, (k) => (baustein(k) ?? {}) as never, optionen);
  const m323 = merkmale323(quelle.methoden);
  const katalog = katalog32(grund.katalog, m323);
  // Vertrag 3.2: Raum- und Risikowerte erweitert (eigene tiefe Kopie, die Daten des Aufrufers bleiben unverändert).
  const vertrag = JSON.parse(JSON.stringify(grund.vertrag)) as SuchkernEingabevertrag & { kategorien: Record<string, { werte?: unknown }> };
  const erweitere = (k: string, neu: string[]) => {
    const alt = (vertrag.kategorien[k].werte as string[]) ?? [];
    vertrag.kategorien[k].werte = [...alt, ...neu.filter((w) => !alt.includes(w))];
  };
  erweitere('raum', RAUM_ERWEITERT);
  erweitere('risiko', RISIKO_NEU);
  const kategorien = new Set([...Object.keys(vertrag.kategorien), 'lernort', 'zweck']);
  const kern = erstelleSuche({ ...grund, vertrag, katalog });

  const nachId = new Map(katalog.map((c) => [c.variant_id, c]));
  const ids = grund.katalog.map((c) => c.variant_id);
  const profil = new Map(ids.map((vid) => [vid, profil32(baustein(basis(vid)), m323.get(basis(vid)) ?? [])]));
  // Namensnähe: Name, Alternativnamen und Kurzbeschreibung des Bausteins
  const docs = new Map<string, string[]>();
  for (const vid of ids) {
    const b = baustein(basis(vid));
    docs.set(vid, tokens([b?.name ?? '', alsListe(b?.alternativname ?? null).join(' '), b?.kurzbeschreibung ?? ''].join(' '), false));
  }
  const df = new Map<string, number>();
  for (const ws of docs.values()) for (const w of new Set(ws)) df.set(w, (df.get(w) ?? 0) + 1);
  const n = docs.size;
  const dvek = new Map([...docs].map(([vid, ws]) => [vid, vektor(ws, df, n)]));

  function naehe(qv: Map<string, number>, vid: string): number {
    const d = dvek.get(vid)!;
    const num = pySumme([...qv].map(([w, x]) => x * (d.get(w) ?? 0)));
    const den = Math.sqrt(pySumme([...qv.values()].map((x) => x * x))) * Math.sqrt(pySumme([...d.values()].map((x) => x * x))) || 1;
    return pyRound(num / den, 3);
  }

  function verbindlichkeitVon(e: SuchkernEingabe32, anf: SuchkernPaar[]): Record<string, Verbindlichkeit> {
    const v = e.verbindlichkeit ?? {};
    if (!istObjekt(v)) throw new SuchkernEingabeFehler(`${e.id}: verbindlichkeit muss ein Objekt sein`, 'verbindlichkeit');
    const falsch = Object.fromEntries(Object.entries(v).filter(([, x]) => !(VERBINDLICHKEITEN as readonly unknown[]).includes(x)));
    if (Object.keys(falsch).length)
      throw new SuchkernEingabeFehler(`${e.id}: Verbindlichkeit unbekannt ${pyRepr(falsch)} (zulässig: ${pyRepr([...VERBINDLICHKEITEN])})`, 'verbindlichkeit');
    const fremd = Object.keys(v).filter((k) => !kategorien.has(k));
    if (fremd.length) throw new SuchkernEingabeFehler(`${e.id}: Verbindlichkeit für unbekannte Kategorie ${pyRepr(fremd)}`, 'verbindlichkeit');
    return Object.fromEntries(anf.map(([k]) => [k, (v as Record<string, Verbindlichkeit>)[k] ?? VERBINDLICHKEIT_STANDARD[k] ?? 'bedingung']));
  }

  /** Anfrage 3.2 → Anfrage 3.0 für den Kern und Merkmale für die Rangfolge; Quittung je neuer Angabe. */
  function projizieren(e: SuchkernEingabe32): { a30: Anfrage30; rang: Rang32; quittung: SuchkernQuittung32[] } {
    const anf = Object.entries(e.angaben) as SuchkernPaar[];
    const anf30: SuchkernPaar[] = [];
    const quittung: SuchkernQuittung32[] = [];
    const rang: Rang32 = { fein: [], zweck: null, stufe: null, fach: null, wuensche: [], rueckfragen: [] };
    const verb = verbindlichkeitVon(e, anf);
    const zweckGenannt = anf.some(([k]) => k === 'zweck');
    const paare: SuchkernPaar[] = [];
    for (const [k, w] of anf) {
      const v = verb[k];
      if (k === 'funktion' && zweckGenannt && v !== 'bedingung') {
        quittung.push({ kategorie: k, wert: w, wirkung: 'nicht gezählt: Zweck der Einheit ist genannt und deckt die Lernfunktion ab (keine Doppelzählung)' });
      } else if (v === 'wunsch' && Object.hasOwn(WUNSCH_PRUEFUNG, k)) {
        rang.wuensche.push(WUNSCH_PRUEFUNG[k](w));
        quittung.push({ kategorie: k, wert: w, wirkung: 'Wunsch: nicht im Kern geprüft; Rangfolge nach Passung und Fach bevorzugt Methoden, bei denen der Katalog es belegt' });
      } else if (v === 'kontext' && k !== 'lernort' && k !== 'zweck') {
        quittung.push({ kategorie: k, wert: sortiertWenn(k, w), wirkung: 'Kontext: weitergegeben, nicht geprüft' });
      } else if (v === 'rueckfrage') {
        rang.rueckfragen.push(k);
        quittung.push({ kategorie: k, wert: sortiertWenn(k, w), wirkung: 'Rückfrage: noch offen, nicht geprüft' });
      } else {
        if (v === 'wunsch') quittung.push({ kategorie: k, wert: sortiertWenn(k, w), wirkung: 'kann nicht als Wunsch wirken, als Bedingung geprüft' });
        paare.push([k, w]);
      }
    }
    const genannt = new Set(paare.map(([k]) => k));
    const raum = new Set<string>();
    for (const [k, w] of paare) {
      if (k === 'lernort') {
        const p = typeof w === 'string' && Object.hasOwn(LERNORTE, w) ? LERNORTE[w] : undefined;
        if (!p) throw new SuchkernEingabeFehler(`${e.id}: lernort = ${pyRepr(w)} ist kein zulässiger Wert (zulässig: ${pyRepr(Object.keys(LERNORTE).sort(pyVergleich))})`, 'lernort');
        for (const r of p.raum ?? []) raum.add(r);
        for (const [k2, w2] of p.dazu ?? []) {
          if (!genannt.has(k2)) {
            anf30.push([k2, w2]);
            genannt.add(k2);
          }
        }
        const dazu = `[${(p.dazu ?? []).map(([a, b]) => `(${pyRepr(a)}, ${pyRepr(b)})`).join(', ')}]`;
        quittung.push({ kategorie: k, wert: w, wirkung: `Ortsprofil ${p.name}: Raum ${pyRepr([...(p.raum ?? [])].sort(pyVergleich))}, dazu ${dazu}` });
      } else if (k === 'raum') {
        if (!Array.isArray(w)) {
          kern.beantworten({ id: e.id, angaben: { raum: w } } as never); // wirft mit der Meldung des Kerns
          throw new SuchkernEingabeFehler(`${e.id}: raum muss eine Liste sein`, 'raum');
        }
        for (const r of w) raum.add(r as string);
      } else if ((k === 'handlung' || k === 'handlung2') && typeof w === 'string' && Object.hasOwn(FEINE_HANDLUNGEN, w)) {
        anf30.push([k, FEINE_HANDLUNGEN[w]]);
        rang.fein.push(w);
        quittung.push({ kategorie: k, wert: w, wirkung: `Prüfung als ${FEINE_HANDLUNGEN[w]}, Rangfolge bevorzugt Methoden mit ${w}` });
      } else if (k === 'zweck' || (k === 'nachweis_zweck' && w === 'bewertung')) {
        if (k === 'zweck' && !(typeof w === 'string' && Object.hasOwn(ZWECKE, w)))
          throw new SuchkernEingabeFehler(`${e.id}: zweck = ${pyRepr(w)} ist kein zulässiger Wert (zulässig: ${pyRepr(Object.keys(ZWECKE).sort(pyVergleich))})`, 'zweck');
        rang.zweck = w as string;
        if (w === 'diagnose') anf30.push(['nachweis_zweck', 'diagnose']);
        quittung.push({ kategorie: k, wert: w, wirkung: 'Rangfolge nach Zweck der Einheit' });
      } else if (k === 'funktion' && typeof w === 'string' && Object.hasOwn(FUNKTION_ALIAS, w)) {
        anf30.push([k, w]);
        rang.zweck_funktion = FUNKTION_ALIAS[w];
        quittung.push({ kategorie: k, wert: w, wirkung: `Katalog führt diese Lernfunktion als ${FUNKTION_ALIAS[w]}; Rangfolge nutzt diese` });
      } else {
        anf30.push([k, w]);
        if (k === 'stufe') rang.stufe = w as string;
        else if (k === 'fach') rang.fach = w as string;
        else if (k === 'risiko' && RISIKO_NEU.includes(w as string)) quittung.push({ kategorie: k, wert: w, wirkung: 'Sicherheitsfreigabe für Maschinen als Vorbehalt' });
      }
    }
    if (raum.size) anf30.push(['raum', [...raum].sort(pyVergleich)]); // in der Referenz eine Menge (Ausgabe sortiert)
    return { a30: { id: e.id, text: e.text ?? '', anf: anf30, absicht: e.absicht ?? 'zielpassung' }, rang, quittung };
  }

  function wuensche(ws: [string, string][], vid: string): number {
    const c = nachId.get(vid);
    if (!c || !ws.length) return 0;
    return ws.filter(([key, wert]) => {
      const f = faktVon(c, key);
      return !!f && Array.isArray(f.value) && f.value.includes(wert);
    }).length;
  }

  type Eintrag = Record<string, unknown> & { variant_id: string; rang: Record<string, number>; nachweise: { merkmal: string; kraft: string; ergebnis: string }[] };
  function schluessel(c: Eintrag, a30: Anfrage30, rang: Rang32, qv: Map<string, number>): unknown[] {
    const r = c.rang;
    const vid = c.variant_id;
    const pr = profil.get(vid);
    const erschlossen =
      !a30.anf.some(([k]) => k === 'angebotsgroesse') && c.nachweise.some((x) => x.merkmal === 'granularity' && x.kraft === 'soft' && x.ergebnis === 'fail');
    const passung =
      feinpassung(rang.fein, vid) +
      zweckpassung(rang.zweck, vid, pr) +
      (rang.zweck_funktion && pr && pr.funktionen.has(rang.zweck_funktion) ? 1 : 0) +
      stufenpassung(rang.stufe, pr);
    const neg = (x: number) => 0 - x; // Ganzzahlen ohne -0 (Python-int)
    return [
      r.zusageklasse,
      r.konflikte_vorbehalte_und_unbelegte_wuensche - (erschlossen ? 1 : 0),
      r.vorlaeufig_verletzte_pflichten,
      r.erfuellte_praeferenzen_negativ,
      r.vorlaeufig_erfuellte_pflichten_negativ,
      r.offene_klaerungen_anfrage,
      neg(passung),
      neg(fachpassung(rang.fach, pr)),
      neg(wuensche(rang.wuensche, vid)),
      -naehe(qv, vid), // Gleitkommazahl wie in Python (auch -0.0)
      r.offene_klaerungen_nur_muster,
      r.vorbereitung,
      vid
    ];
  }

  function sucheJson(e: SuchkernEingabe32, modus: SuchkernModus = 'streng', optionen: Pick<SuchkernPruefOptionen, 'vorlaeufig'> = {}): SuchkernAntwort32 {
    if (!istObjekt(e)) {
      kern.beantworten(e as never, modus); // wirft mit der Meldung des Kerns
      throw new SuchkernEingabeFehler('Eingabe muss ein Objekt sein');
    }
    const fremd = Object.keys(e).filter((k) => !OBERSTE_32.has(k));
    if (fremd.length || !istObjekt(e.angaben)) {
      // Struktur prüft der Kern (gleiche Meldungen wie die Suche 3.0); verbindlichkeit ist hier schon herausgenommen.
      const { verbindlichkeit: _v, ...rest } = e;
      kern.beantworten(rest as never, modus);
      throw new SuchkernEingabeFehler(`${String(e.id)}: Eingabe ungültig`);
    }
    // Werte prüft der Kern nach dem Vertrag 3.2 für alle Angaben, auch für Wunsch, Kontext und Rückfrage, die er dann nicht
    // anwendet (die Referenz verlässt sich hier auf das Schema suche_eingabe_3.2.8; die App prüft selbst, Prüfbericht 2026-12-04).
    // Lernort und Zweck prüft die Projektion; feine Handlungen gelten als ihre bisherige Handlung.
    const pruefbar = Object.entries(e.angaben)
      .filter(([k, w]) => k !== 'lernort' && k !== 'zweck' && !(k === 'nachweis_zweck' && w === 'bewertung'))
      .map(([k, w]) => [k, (k === 'handlung' || k === 'handlung2') && typeof w === 'string' && Object.hasOwn(FEINE_HANDLUNGEN, w) ? FEINE_HANDLUNGEN[w] : w]);
    if (pruefbar.length) pruefeEingabe({ id: e.id, ...(e.text !== undefined ? { text: e.text } : {}), ...(e.absicht !== undefined ? { absicht: e.absicht } : {}), angaben: Object.fromEntries(pruefbar) }, vertrag, kern.aktionen);
    const { a30, rang, quittung } = projizieren(e);
    const antwort = kern.beantworten({ id: a30.id, text: a30.text, absicht: a30.absicht, angaben: a30.anf }, modus, { ...(optionen.vorlaeufig ? { vorlaeufig: true } : {}), paarform: true }) as unknown as Record<string, unknown>;
    const liste = ((antwort.liste as Eintrag[] | undefined) ?? []).slice();
    const qv = vektor(tokens(a30.text), df, n);
    const schl = new Map(liste.map((c) => [c.variant_id, schluessel(c, a30, rang, qv)]));
    liste.sort((x, y) => vergleicheSchluessel(schl.get(x.variant_id)!, schl.get(y.variant_id)!));
    const gruppeVon = (vid: string) => JSON.stringify(schl.get(vid)!.slice(0, GLEICH_BIS));
    const gruppen = new Map<string, number>();
    for (const c of liste) gruppen.set(gruppeVon(c.variant_id), (gruppen.get(gruppeVon(c.variant_id)) ?? 0) + 1);
    let platz = 0;
    let vorher: string | null = null;
    const neu = liste.map((c, i) => {
      const g = gruppeVon(c.variant_id);
      if (g !== vorher) {
        platz = i + 1;
        vorher = g;
      }
      const s = schl.get(c.variant_id)!;
      return { ...c, rang: Object.fromEntries(RANG_32.map((k, j) => [k, s[j]])), platz, gleichrang: gruppen.get(g)! };
    });
    const spitze = neu.length ? neu[0].gleichrang : 0;
    return {
      ...antwort,
      liste: neu,
      suche_version: SUCHE32_VERSION,
      anfrage_3_0: a30.anf.map(([k, w]) => [k, sortiertWenn(k, w)] as SuchkernPaar),
      quittung_3_2: quittung,
      gleichstand_spitze: spitze,
      rueckfragen: rang.rueckfragen,
      hinweis_gleichstand: spitze > 1 ? `Platz 1 teilen sich ${spitze} Methoden; die Reihenfolge unter ihnen ist nicht begründet.` : null
    } as unknown as SuchkernAntwort32;
  }

  return { kern, sucheJson };
}
