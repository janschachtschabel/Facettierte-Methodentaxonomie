/**
 * Typisierung der didaktischen Planungsinstrumente (FMT 3.2.9): Klasse, Einsatzzweck, Handlungsebene, Ansatz.
 *
 * Ein KI-Vorschlag ohne Prüfung durch Fachpersonen (review unreviewed). Die App zeigt und filtert damit, nie ändert sie
 * die Rangfolge der Suche (UEBERGABE_APP.md, Schritt 8). Ein Zweckfilter trifft eine Methode, wenn der Zweck in ihren
 * Zwecken steht, nicht nur als Hauptzweck.
 */
import type { TypBegriff, Typisierung3, TypisierungDaten } from './typen.js';

/** Die vier Vokabulare der Filter und Anzeige (das fünfte, design_problems, ist der Methode noch nicht zugeordnet). */
export const TYP_VOKABULAR = {
  klasse: 'instrument_classes',
  zweck: 'instrument_purposes',
  ebene: 'action_levels',
  ansatz: 'sequence_approaches',
  problem: 'design_problems'
} as const;

export type TypFilterFeld = 'klasse' | 'zweck' | 'ebene';
export type TypFilter = Partial<Record<TypFilterFeld, string>>;

const begriffe = (t: Pick<TypisierungDaten, 'vokabulare'>, vok: string): TypBegriff[] => t.vokabulare.find((v) => v.id === vok)?.terms ?? [];

/** Begriff einer Typisierung nach Kennung, aus allen fünf Vokabularen. */
export function typBegriff(t: Pick<TypisierungDaten, 'vokabulare'> | undefined, id: string): TypBegriff | undefined {
  for (const v of t?.vokabulare ?? []) {
    const b = v.terms.find((x) => x.id === id);
    if (b) return b;
  }
  return undefined;
}

export const typLabel = (t: Pick<TypisierungDaten, 'vokabulare'> | undefined, id: string): string => typBegriff(t, id)?.pref_label_de ?? id;

/**
 * Die Werte eines Filters: für den Zweck nur die Oberzwecke (Methoden tragen nur sie), sonst alle Begriffe, in der
 * Reihenfolge des Vokabulars.
 */
export function typWerte(t: Pick<TypisierungDaten, 'vokabulare'> | undefined, feld: TypFilterFeld): TypBegriff[] {
  if (!t) return [];
  const alle = begriffe(t, TYP_VOKABULAR[feld]);
  return feld === 'zweck' ? alle.filter((b) => !b.broader) : alle;
}

/** Ob eine Typisierung zu den Filtern passt; ohne Typisierung passt sie nur, wenn kein Filter gesetzt ist. */
export function passtZuTypFilter(t: Typisierung3 | undefined, f: TypFilter): boolean {
  if (!f.klasse && !f.zweck && !f.ebene) return true;
  if (!t) return false;
  if (f.klasse && t.klasse !== f.klasse) return false;
  if (f.ebene && t.ebene !== f.ebene) return false;
  if (f.zweck && !t.zwecke.includes(f.zweck)) return false;
  return true;
}

/** Wie oft jeder Wert eines Filters in den Methoden vorkommt (Zweck: in irgendeiner Position). */
export function typAnzahlen(methoden: Iterable<Typisierung3>, feld: TypFilterFeld): Map<string, number> {
  const z = new Map<string, number>();
  for (const t of methoden) for (const w of feld === 'zweck' ? t.zwecke : [feld === 'klasse' ? t.klasse : t.ebene]) z.set(w, (z.get(w) ?? 0) + 1);
  return z;
}

/**
 * Herkunft eines Zwecks in Klartext: aus Merkmalen abgeleitet, von der KI mit Grund korrigiert, an der Beschreibung
 * nachgeprüft oder bei der Aufnahme einer neuen Methode (Ergänzung der App) festgelegt.
 */
export const zweckQuelleKlartext = (q: string): string =>
  q === 'korrigiert'
    ? 'von einer KI nachgebessert'
    : q === 'abgeleitet'
      ? 'aus den Merkmalen der Methode abgeleitet'
      : q === 'nachgeprueft'
        ? 'von einer KI an der Methodenbeschreibung nachgeprüft und korrigiert'
        : q === 'ergaenzung'
          ? 'von einer KI bei der Aufnahme der Methode festgelegt'
          : q;
