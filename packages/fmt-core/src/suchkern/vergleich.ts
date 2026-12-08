/**
 * Vergleich der Engine-Antworten vor und nach der Ablösung von data/fmt3 (PR 3): Bild einer Methode, Abweichungen
 * zweier Aufnahmen, Kennzahlen K1–K6. Rein, ohne Dateizugriff; das Messskript scripts/fmt4/vergleich-engines.mts
 * nimmt die Antworten auf und schreibt den Bericht.
 */
import { suchstand } from './anzeige.js';
import type { Methode3, Typisierung3 } from './typen.js';

export type Gruppe = 'suche30' | 'suche32' | 'auftrag' | 'ablauf' | 'differenzierung' | 'teilgruppen';
export const SUCHGRUPPEN: ReadonlySet<Gruppe> = new Set(['suche30', 'suche32']);

export interface MethodeBild {
  suchstand: string;
  typisierung: { klasse: string; zwecke: string[]; ebene: string } | null;
  /** `<F-Code>|<rolle>|<statusklasse>|<kanonisches JSON des Werts>`, sortiert. */
  merkmale: string[];
  varianten: Record<string, { handlungen: string[]; fakten: Record<string, unknown>; bedingungen: string[] }>;
}

export interface Aufnahme {
  stand: string;
  methoden: Record<string, MethodeBild>;
  faelle: Record<string, { gruppe: Gruppe; antwort: unknown }>;
}

export interface Abweichung {
  art: 'methode' | 'fall';
  id: string;
  gruppe?: Gruppe;
  /** Erster abweichender JSON-Pfad (leer: nur auf einer Seite vorhanden). */
  pfad: string;
  alt: unknown;
  neu: unknown;
  /** Nur bei Suchfällen: Vergleich der Folge der `variant_id`. */
  trefferliste?: { weg: string[]; neu: string[]; reihenfolge: boolean };
}

export interface Kennzahlen {
  K1: number;
  K2: number;
  K3: number;
  K4: number;
  K5: number;
  K6: number;
}

/** JSON mit sortierten Schlüsseln (Listen in ihrer Reihenfolge). */
export function kanonisch(x: unknown): string {
  return JSON.stringify(sortiert(x));
}

/** Tiefe Kopie mit sortierten Objektschlüsseln. */
export function sortiert(x: unknown): unknown {
  if (Array.isArray(x)) return x.map(sortiert);
  if (x && typeof x === 'object') {
    return Object.fromEntries(
      Object.keys(x as Record<string, unknown>)
        .sort()
        .filter((k) => (x as Record<string, unknown>)[k] !== undefined)
        .map((k) => [k, sortiert((x as Record<string, unknown>)[k])])
    );
  }
  return x;
}

type Statusklasse = 'setzung' | 'vorlaeufig' | 'vorschlag' | 'uebernommen';
/** Wie `lernhandlungen()`: KI-geprüft oder bestätigter Vorschlag = vorläufig; Pilotsetzung = Setzung; aus 2.1 = übernommen. */
function statusklasse(a: { status: string; ki_bestaetigt?: string }): Statusklasse {
  if (a.status === 'ki_geprueft' || (a.status === 'vorschlag' && a.ki_bestaetigt)) return 'vorlaeufig';
  if (a.status === 'vorschlag') return 'vorschlag';
  if (a.status === 'setzung (Pilot)') return 'setzung';
  return 'uebernommen';
}

/** Das, was die Engines von einer Methode lesen, ohne Quellenangaben. */
export function methodeBild(m: Methode3, typ?: Typisierung3): MethodeBild {
  const varianten: MethodeBild['varianten'] = {};
  for (const v of m.operativ ?? []) {
    const handlungen: string[] = [];
    const fakten: Record<string, unknown> = {};
    for (const f of v.facts) {
      if (f.key === 'actions') {
        for (const a of (f.value as { action: string }[]) ?? []) handlungen.push(a.action);
        continue;
      }
      // Ein Schlüssel kann doppelt vorkommen (ai_use im Katalog 3.0): verschiedene Werte bleiben als Liste sichtbar.
      const wert = sortiert(f.value);
      if (!Object.hasOwn(fakten, f.key)) fakten[f.key] = wert;
      else if (kanonisch(fakten[f.key]) !== kanonisch(wert)) fakten[f.key] = { mehrfach: [fakten[f.key], wert] };
    }
    varianten[v.variant_id] = {
      handlungen: [...new Set(handlungen)].sort(),
      fakten: sortiert(fakten) as Record<string, unknown>,
      bedingungen: v.requirements.map((r) => `${r.key} ${r.operator} ${typeof r.expected === 'string' ? r.expected : kanonisch(r.expected)}`).sort()
    };
  }
  return {
    suchstand: suchstand(m),
    typisierung: typ ? { klasse: typ.klasse, zwecke: [...typ.zwecke], ebene: typ.ebene } : null,
    merkmale: m.merkmale.map((a) => `${a.merkmal}|${a.rolle}|${statusklasse(a)}|${kanonisch(a.wert)}`).sort(),
    varianten
  };
}

/** Erster Pfad, an dem sich a und b unterscheiden; null bei Gleichheit. */
export function ersterUnterschied(a: unknown, b: unknown, pfad = ''): string | null {
  if (Array.isArray(a) && Array.isArray(b)) {
    for (let i = 0; i < Math.max(a.length, b.length); i++) {
      const p = ersterUnterschied(a[i], b[i], `${pfad}[${i}]`);
      if (p !== null) return p;
    }
    return null;
  }
  if (a && b && typeof a === 'object' && typeof b === 'object' && !Array.isArray(a) && !Array.isArray(b)) {
    const ka = a as Record<string, unknown>;
    const kb = b as Record<string, unknown>;
    for (const k of [...new Set([...Object.keys(ka), ...Object.keys(kb)])].sort()) {
      const p = ersterUnterschied(ka[k], kb[k], pfad ? `${pfad}.${k}` : k);
      if (p !== null) return p;
    }
    return null;
  }
  return kanonisch(a) === kanonisch(b) ? null : pfad;
}

const wertBei = (x: unknown, pfad: string): unknown => {
  if (!pfad) return x;
  let cur: unknown = x;
  for (const teil of pfad.match(/[^.[\]]+/g) ?? []) {
    if (cur == null || typeof cur !== 'object') return undefined;
    cur = (cur as Record<string, unknown>)[teil];
  }
  return cur;
};

const variantIds = (antwort: unknown): string[] | null => {
  const liste = (antwort as { liste?: unknown } | null)?.liste;
  return Array.isArray(liste) ? liste.map((e) => String((e as { variant_id?: unknown }).variant_id)) : null;
};

/** Weggefallene, neue Treffer und ob die gemeinsamen ihre Reihenfolge geändert haben. */
export function trefferlisteVergleich(alt: string[], neu: string[]): { weg: string[]; neu: string[]; reihenfolge: boolean } {
  const a = new Set(alt);
  const n = new Set(neu);
  const gemeinsamAlt = alt.filter((x) => n.has(x));
  const gemeinsamNeu = neu.filter((x) => a.has(x));
  return { weg: alt.filter((x) => !n.has(x)), neu: neu.filter((x) => !a.has(x)), reihenfolge: gemeinsamAlt.join('\n') !== gemeinsamNeu.join('\n') };
}

/** Abweichungen: je Methode und Teil des Bilds (suchstand, typisierung, merkmale, varianten) eine, je Fall eine. */
export function vergleiche(alt: Aufnahme, neu: Aufnahme): Abweichung[] {
  const out: Abweichung[] = [];
  const ids = (a: Record<string, unknown>, b: Record<string, unknown>) => [...new Set([...Object.keys(a), ...Object.keys(b)])].sort();
  for (const id of ids(alt.methoden, neu.methoden)) {
    const a = alt.methoden[id];
    const n = neu.methoden[id];
    if (!a || !n) {
      out.push({ art: 'methode', id, pfad: '', alt: a, neu: n });
      continue;
    }
    for (const teil of ['suchstand', 'typisierung', 'merkmale', 'varianten'] as const) {
      const p = ersterUnterschied(a[teil], n[teil], teil);
      if (p !== null) out.push({ art: 'methode', id, pfad: p, alt: wertBei(a, p), neu: wertBei(n, p) });
    }
  }
  for (const id of ids(alt.faelle, neu.faelle)) {
    const a = alt.faelle[id];
    const n = neu.faelle[id];
    const gruppe = (a ?? n).gruppe;
    if (!a || !n) {
      out.push({ art: 'fall', id, gruppe, pfad: '', alt: a?.antwort, neu: n?.antwort });
      continue;
    }
    const p = ersterUnterschied(a.antwort, n.antwort);
    if (p === null) continue;
    const e: Abweichung = { art: 'fall', id, gruppe, pfad: p, alt: wertBei(a.antwort, p), neu: wertBei(n.antwort, p) };
    if (SUCHGRUPPEN.has(gruppe)) {
      const la = variantIds(a.antwort) ?? [];
      const ln = variantIds(n.antwort) ?? [];
      e.trefferliste = trefferlisteVergleich(la, ln);
    }
    out.push(e);
  }
  return out;
}

const trefferKern = (antwort: unknown) =>
  ((antwort as { liste?: Record<string, unknown>[] } | null)?.liste ?? []).map((e) => kanonisch({ status: e.status, klasse: e.klasse, rang: e.rang }));

/**
 * K1 Suchstand, K2 Typisierung (Klasse, Zwecke, Ebene), K3 Katalogvariante (Handlungen, Fakten, Bedingungen) je Methode;
 * K4 Suchfälle mit geänderter Trefferliste (Menge oder Reihenfolge), K5 Suchfälle mit gleicher Liste, aber geändertem
 * Status, Klasse oder Rang eines Treffers; K6 Prüf-Fälle mit geänderter Antwort. Methoden nur auf einer Seite zählen in K1–K3.
 */
export function kennzahlen(abw: Abweichung[], alt: Aufnahme, neu: Aufnahme): Kennzahlen {
  const methoden = (teil: string) =>
    new Set(abw.filter((a) => a.art === 'methode' && (a.pfad === '' || a.pfad === teil || a.pfad.startsWith(`${teil}.`) || a.pfad.startsWith(`${teil}[`))).map((a) => a.id)).size;
  const faelle = abw.filter((a) => a.art === 'fall');
  const such = faelle.filter((a) => a.gruppe && SUCHGRUPPEN.has(a.gruppe));
  const listeGeaendert = (a: Abweichung) => !!a.trefferliste && (a.trefferliste.weg.length > 0 || a.trefferliste.neu.length > 0 || a.trefferliste.reihenfolge);
  return {
    K1: methoden('suchstand'),
    K2: methoden('typisierung'),
    K3: methoden('varianten'),
    K4: such.filter(listeGeaendert).length,
    K5: such.filter((a) => !listeGeaendert(a) && kanonisch(trefferKern(alt.faelle[a.id]?.antwort)) !== kanonisch(trefferKern(neu.faelle[a.id]?.antwort))).length,
    K6: faelle.filter((a) => !a.gruppe || !SUCHGRUPPEN.has(a.gruppe)).length
  };
}
