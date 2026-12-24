import type { CatalogBundle } from '@fmt/core';
import { EVIDENZBEZUG_KURZ } from '../planner/evidenz.js';

export type Grad = 'A' | 'B' | 'C';
export type Bezug = 'methode' | 'prinzip' | 'programm' | 'ohne';
export type Quelltyp = 'wikipedia' | 'fachliteratur' | 'institution' | 'oer';

export const GRADE: readonly Grad[] = ['A', 'B', 'C'];
export const BEZUEGE: readonly Bezug[] = ['methode', 'prinzip', 'programm', 'ohne'];
export const QUELLTYPEN: readonly Quelltyp[] = ['wikipedia', 'fachliteratur', 'institution', 'oer'];

export const BEZUG_TEXT: Record<Bezug, string> = { ...EVIDENZBEZUG_KURZ, ohne: 'ohne Angabe' };
export const QUELLTYP_TEXT: Record<Quelltyp, string> = {
  wikipedia: 'Wikipedia',
  fachliteratur: 'Fachliteratur',
  institution: 'Institution',
  oer: 'OER'
};

export interface BelegAussage {
  id: string;
  kennung: string;
  methode: string;
  grad: Grad;
  bezug: Bezug;
  befund: string;
  quelle: string;
  geltung: string;
  umstritten?: string;
}

export interface BelegQuelle {
  id: string;
  titel: string;
  url?: string;
  quelltyp: Quelltyp;
  lizenz?: string;
  methoden: Array<{ kennung: string; name: string }>;
}

export interface BelegZahlen {
  aussagen: number;
  eintraegeMitAussage: number;
  jeGrad: Record<Grad, number>;
  jeBezug: Record<Bezug, number>;
  gradBezug: Record<Grad, Record<Bezug, number>>;
  /** Quellenangaben an Einträgen (eine Quelle kann mehrfach genannt sein). */
  nennungen: number;
  /** Verschiedene Quellen (gleich nach Titel und Adresse). */
  quellen: number;
  /** Nennungen je Typ; Summe = nennungen. */
  jeQuelltyp: Record<Quelltyp, number>;
}

type Quelle = Pick<CatalogBundle, 'bausteine'> | null;

const zaehler = <K extends string, V = number>(schluessel: readonly K[], start: () => V = () => 0 as V): Record<K, V> =>
  Object.fromEntries(schluessel.map((k) => [k, start()])) as Record<K, V>;

/** Alle Evidenzaussagen aller Einträge (Methoden und Hilfen): Grad A zuerst, dann nach Name der Methode. */
export function belegAussagen(bundle: Quelle): BelegAussage[] {
  const liste = (bundle?.bausteine ?? []).flatMap((b) =>
    (b.evidenz ?? []).map((e, i): BelegAussage => ({
      id: `${b.kennung}#${i}`,
      kennung: b.kennung,
      methode: b.name,
      grad: e.grad,
      bezug: e.evidenzBezug ?? 'ohne',
      befund: e.befund,
      quelle: e.quelle,
      geltung: e.geltung,
      ...(e.umstritten ? { umstritten: e.umstritten } : {})
    }))
  );
  return liste.sort((a, b) => GRADE.indexOf(a.grad) - GRADE.indexOf(b.grad) || a.methode.localeCompare(b.methode, 'de'));
}

/** Kurze feste Kennung aus einem Text (FNV-1a, 32 Bit). */
const kurzHash = (t: string) => {
  let h = 0x811c9dc5;
  for (let i = 0; i < t.length; i++) h = Math.imul(h ^ t.charCodeAt(i), 0x01000193);
  return (h >>> 0).toString(36);
};

/** Alle Quellen, nach Titel; je Titel und Adresse ein Eintrag mit den Methoden, die sie nennen. */
export function belegQuellen(bundle: Quelle): BelegQuelle[] {
  const gefunden = new Map<string, BelegQuelle>();
  for (const b of bundle?.bausteine ?? []) {
    for (const q of b.quellen ?? []) {
      const schluessel = `${q.titel}\u0000${q.url ?? ''}`;
      let eintrag = gefunden.get(schluessel);
      if (!eintrag) {
        eintrag = { id: '', titel: q.titel, url: q.url, quelltyp: q.quelltyp, lizenz: q.lizenz, methoden: [] };
        gefunden.set(schluessel, eintrag);
      }
      eintrag.methoden.push({ kennung: b.kennung, name: b.name });
    }
  }
  const sortiert = [...gefunden.values()].sort((a, b) => a.titel.localeCompare(b.titel, 'de') || (a.url ?? '').localeCompare(b.url ?? ''));
  // Die Kennung steht in der Adresse des Seitenpanels: aus Titel und Adresse gebildet, bleibt sie bei neuen Quellen gleich.
  return sortiert.map((q) => ({ ...q, id: `quelle-${kurzHash(`${q.titel}\u0000${q.url ?? ''}`)}` }));
}

export function belegZahlen(bundle: Quelle): BelegZahlen {
  const aussagen = belegAussagen(bundle);
  const jeGrad = zaehler(GRADE);
  const jeBezug = zaehler(BEZUEGE);
  const gradBezug = zaehler(GRADE, () => zaehler(BEZUEGE));
  for (const a of aussagen) {
    if (!(a.grad in jeGrad)) continue;
    jeGrad[a.grad] += 1;
    if (a.bezug in jeBezug) {
      jeBezug[a.bezug] += 1;
      gradBezug[a.grad][a.bezug] += 1;
    }
  }
  const jeQuelltyp = zaehler(QUELLTYPEN);
  let nennungen = 0;
  for (const b of bundle?.bausteine ?? []) {
    for (const q of b.quellen ?? []) {
      if (q.quelltyp in jeQuelltyp) jeQuelltyp[q.quelltyp] += 1;
      nennungen += 1;
    }
  }
  return {
    aussagen: aussagen.length,
    eintraegeMitAussage: (bundle?.bausteine ?? []).filter((b) => (b.evidenz?.length ?? 0) > 0).length,
    jeGrad,
    jeBezug,
    gradBezug,
    nennungen,
    quellen: belegQuellen(bundle).length,
    jeQuelltyp
  };
}

/** „36 A · 90 B · 233 C“ */
export function gradZeile(z: Pick<BelegZahlen, 'jeGrad'>): string {
  return `${z.jeGrad.A} A · ${z.jeGrad.B} B · ${z.jeGrad.C} C`;
}
