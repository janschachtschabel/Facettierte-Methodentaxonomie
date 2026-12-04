/**
 * Lesetest (Jan, 2026-12-04): Wie gut liest die App aus dem Freitext die Werte der Taxonomie?
 *
 * Grundlage ist der Goldsatz 3.2 des Entwicklerpakets (freitext/goldsatz_3.2.json, 199 Texte mit den Angaben, die im
 * Text stehen, wörtlichem Beleg und den kritischen Kategorien). Die App hat keinen eigenen Leser nach dem
 * Eingabevertrag; `leseAngaben` bildet ihre Lesart (`lesen`, Fach wie im Feld „Fach“) auf die Kategorien des
 * Vertrags ab, ohne etwas dazuzulesen. Die Bewertung folgt `pruefe_leser_32.py` der Referenz:
 *
 *   E  nichts erfunden: jede Angabe steht unter angaben oder erlaubt, mit gleichem Wert
 *   K  nichts Kritisches verloren (Lernhandlung, Absicht, Fähigkeiten, Teilgruppen, Risiko …)
 *   T  Anteil der verlangten Angaben, die gefunden wurden
 *
 * Zusätzlich je Kategorie Treffer, falsch gelesen und übersehen, damit sichtbar wird, wo der Leser schwach ist.
 */
import type { FmtMatcher } from '../../../src/zuordnung.js';
import { extractSubjectAndTopic } from '../../../src/thema.js';

export type Angabe = [kategorie: string, wert: unknown];

export interface GoldFall {
  id: string;
  satz: string;
  text: string;
  erwartet: {
    absicht: string;
    angaben: Array<{ kategorie: string; wert: unknown; beleg?: string }>;
    erlaubt: Array<{ kategorie: string; wert: unknown }>;
  };
  kritisch: string[];
}

export interface Goldsatz {
  version: string;
  faelle: GoldFall[];
}

const fold = (s: string) =>
  s
    .toLowerCase()
    .replace(/ä/g, 'ae')
    .replace(/ö/g, 'oe')
    .replace(/ü/g, 'ue')
    .replace(/ß/g, 'ss')
    .replace(/[^a-z0-9]+/g, '');

/**
 * Fachname der App (OEH-Label) → Kennung des Vertrags. Nur Schreibweisen derselben Sache; ein Fach, das der Vertrag
 * anders schneidet, wird nicht umgedeutet.
 */
const FACH_KENNUNG: Record<string, string> = {
  geografie: 'geographie',
  erdkunde: 'geographie',
  gesellschaftskunde: 'politik',
  sozialkunde: 'politik',
  politischebildung: 'politik',
  deutschalszweitsprache: 'daz',
  evangelischereligion: 'religion',
  katholischereligion: 'religion',
  wirtschaftskunde: 'wirtschaft',
  darstellendesspiel: 'theater',
  paedagogik: 'paedagogik',
  kunsterziehung: 'kunst',
  rechtswissenschaft: 'jura'
};
/** Hochschulfächer (Destatis) tragen eine Unterteilung („Medizin (Allgemein-Medizin)“, „Germanistik/Deutsch“): es zählt der erste Teil. */
export const fachKennung = (label: string) => {
  const f = fold(label.split(/[,(/]/)[0]);
  return FACH_KENNUNG[f] ?? f;
};

const BEREICH_STUFE: Record<string, string> = {
  berufsbildung: 'beruf',
  hochschule: 'hochschule',
  erwachsenenbildung: 'erwachsene',
  elementar: 'elementar'
};
const KLASSEN: Record<string, [number, number]> = { primar: [1, 4], sek1: [5, 10], sek2: [11, 13] };

/**
 * Die Lesart der App als Angaben nach dem Eingabevertrag. Die Klassenstufe kommt aus dem Beleg, den die App für die
 * Bildungsstufe selbst nennt („Klasse 9“ → sek1-9); passt die Zahl nicht zur gelesenen Stufe, bleibt die Stufe offen.
 */
export function leseAngaben(text: string, M: Pick<FmtMatcher, 'lesen'>): Angabe[] {
  const r = M.lesen(text);
  const k = r.kriterien as Record<string, unknown>;
  const out: Angabe[] = [];
  const stufe = typeof k.bildungsstufe === 'string' ? k.bildungsstufe : undefined;
  if (stufe && BEREICH_STUFE[stufe]) out.push(['stufe', BEREICH_STUFE[stufe]]);
  else if (stufe && KLASSEN[stufe]) {
    const beleg = r.erkannt.find((e) => e.feld === 'bildungsstufe')?.beleg || '';
    const n = Number(/(\d{1,2})/.exec(beleg)?.[1]);
    const [lo, hi] = KLASSEN[stufe];
    if (n >= lo && n <= hi) out.push(['stufe', `${stufe}-${n}`]);
  }
  // Das Fach wie im Feld „Fach“ des Baukastens: aus den OEH-Vokabularen, sonst aus dem Titel.
  const fach = r.fach?.label || extractSubjectAndTopic(text).fach;
  if (fach) out.push(['fach', fachKennung(fach)]);
  if (typeof k.handlung === 'string') out.push(['handlung', k.handlung]);
  if (typeof k.handlung2 === 'string') out.push(['handlung2', k.handlung2]);
  if (typeof k.gruppe === 'number') out.push(['anzahl', k.gruppe]);
  if (typeof k.zeitMin === 'number') out.push(['zeit', k.zeitMin]);
  if (typeof k.termine === 'number') out.push(['termine', k.termine]);
  if (typeof k.lehrende === 'number') out.push(['lehrende', k.lehrende]);
  if (k.vorwissen === 'gering') out.push(['vorwissen', 'keins']);
  if (k.vorwissen === 'hoch') out.push(['vorwissen', 'solide']);
  if (k.ohneInternet === true) out.push(['netz', false]);
  // Geräte: keine, eines je Person oder geteilt (die Zahl steht dann im Beleg, „6 Tablets“).
  if (k.maxTechnik === 't-keine') out.push(['geraete', 0]);
  if (k.maxTechnik === 't-einzeln') out.push(['geraete', 'je_person']);
  if (k.maxTechnik === 't-geteilt') {
    const n = Number(/(\d{1,3})/.exec(r.erkannt.find((e) => e.feld === 'maxTechnik')?.beleg || '')?.[1]);
    if (n) out.push(['geraete', n]);
  }
  // Austausch unter Lernenden ist im ICAP-Modell der App „interaktiv“.
  if (Array.isArray(k.engagement) && k.engagement.includes('interaktiv')) out.push(['austausch', 'exchange']);
  if (k.ohneKI === true) out.push(['ki', false]);
  const ohneSchrift = Array.isArray(k.ohneSchrift) ? (k.ohneSchrift as string[]) : [];
  if (ohneSchrift.some((x) => /lesen/.test(x))) out.push(['faehigkeit_lesen', false]);
  if (ohneSchrift.some((x) => /schreib/.test(x))) out.push(['faehigkeit_schreiben', false]);
  if (k.raum === 'fachraum') out.push(['raum', ['fachausstattung']]);
  if (typeof k.sprachniveau === 'string' && /^[ABC][12]$/.test(k.sprachniveau)) out.push(['sprachniveau', k.sprachniveau]);
  return out;
}

const norm = (w: unknown) => (Array.isArray(w) ? [...w].sort() : w);
const gleich = (a: unknown, b: unknown) => JSON.stringify(norm(a)) === JSON.stringify(norm(b));

export interface KategorieStand {
  verlangt: number;
  treffer: number;
  /** gelesen, aber mit anderem Wert */
  falsch: number;
  /** nicht gelesen */
  uebersehen: number;
  /** gelesen, obwohl der Text die Kategorie nicht nennt */
  erfunden: number;
}

export interface LeseBefund {
  id: string;
  text: string;
  art: 'erfunden' | 'falsch' | 'uebersehen' | 'kritisch_verloren';
  kategorie: string;
  soll?: unknown;
  ist?: unknown;
}

export interface LeseErgebnis {
  faelle: number;
  verlangt: number;
  gefunden: number;
  /** T: gefunden / verlangt */
  trefferquote: number;
  /** gelesen, obwohl der Text die Kategorie nicht nennt (oder mit anderem Wert als erlaubt) */
  erfunden: number;
  /** E nach pruefe_leser_32.py: jede gelesene Angabe ohne gleichen Wert unter angaben oder erlaubt (erfunden + falsch) */
  eReferenz: number;
  kritischVerloren: number;
  /** Fälle ohne erfundene, falsche und kritisch verlorene Angabe (Übersehenes zählt nur, wenn es kritisch ist) */
  faelleSauber: number;
  kategorien: Record<string, KategorieStand>;
  befunde: LeseBefund[];
  /** je Fall die gelesenen Angaben (für den Taxonomietest und die Zuordnung der Ursache) */
  gelesen: Record<string, Angabe[]>;
}

/** Bewertet die Lesart nach pruefe_leser_32.py (E, K, T), ergänzt um Zahlen je Kategorie. */
export function bewerteLesen(gold: Goldsatz, lies: (text: string) => Angabe[]): LeseErgebnis {
  const kategorien: Record<string, KategorieStand> = {};
  const kat = (k: string) => (kategorien[k] ??= { verlangt: 0, treffer: 0, falsch: 0, uebersehen: 0, erfunden: 0 });
  const befunde: LeseBefund[] = [];
  const gelesen: Record<string, Angabe[]> = {};
  let verlangt = 0;
  let gefunden = 0;
  let sauber = 0;
  for (const f of gold.faelle) {
    const ist = lies(f.text);
    gelesen[f.id] = ist;
    const istMap = new Map(ist);
    const soll = new Map(f.erwartet.angaben.map((a) => [a.kategorie, a.wert] as const));
    const darf = new Map([...f.erwartet.erlaubt.map((a) => [a.kategorie, a.wert] as const), ...soll]);
    const vorher = befunde.length;
    for (const [k, w] of ist) {
      if (!darf.has(k)) {
        kat(k).erfunden++;
        befunde.push({ id: f.id, text: f.text, art: 'erfunden', kategorie: k, ist: w });
      } else if (!gleich(darf.get(k), w) && !soll.has(k)) {
        kat(k).erfunden++;
        befunde.push({ id: f.id, text: f.text, art: 'erfunden', kategorie: k, soll: darf.get(k), ist: w });
      }
    }
    for (const [k, w] of soll) {
      const s = kat(k);
      s.verlangt++;
      verlangt++;
      if (!istMap.has(k)) {
        s.uebersehen++;
        befunde.push({ id: f.id, text: f.text, art: 'uebersehen', kategorie: k, soll: w });
      } else if (gleich(istMap.get(k), w)) {
        s.treffer++;
        gefunden++;
      } else {
        s.falsch++;
        befunde.push({ id: f.id, text: f.text, art: 'falsch', kategorie: k, soll: w, ist: istMap.get(k) });
      }
    }
    for (const k of f.kritisch) {
      // Die App kennt keine Absicht; wie in der Referenz gilt dann zielpassung.
      const ok = k === 'absicht' ? f.erwartet.absicht === 'zielpassung' : istMap.has(k) && gleich(istMap.get(k), soll.get(k));
      if (!ok) befunde.push({ id: f.id, text: f.text, art: 'kritisch_verloren', kategorie: k, soll: k === 'absicht' ? f.erwartet.absicht : soll.get(k) });
    }
    if (!befunde.slice(vorher).some((b) => b.art !== 'uebersehen')) sauber++;
  }
  return {
    faelle: gold.faelle.length,
    verlangt,
    gefunden,
    trefferquote: verlangt ? gefunden / verlangt : 0,
    erfunden: befunde.filter((b) => b.art === 'erfunden').length,
    eReferenz: befunde.filter((b) => b.art === 'erfunden' || b.art === 'falsch').length,
    kritischVerloren: befunde.filter((b) => b.art === 'kritisch_verloren').length,
    faelleSauber: sauber,
    kategorien,
    befunde,
    gelesen
  };
}
