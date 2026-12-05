/**
 * Suchdaten der Methodensuche FMT 3.0 aus bereits geladenen Daten (ohne node:fs, browsertauglich).
 * Der Server baut die Suche damit aus dist-data (fmt3.data.json und den Bausteinen des Katalogbündels), der Node-Lader
 * `ladeSuchdaten` aus data/. So kommen beide aus derselben Funktion.
 * - Vertrag: `eingabevertrag`; Aktionen: Vokabular `actions`
 * - Katalog: Feld `operativ` der Methoden in ihrer Reihenfolge
 * - Textnähe: Label der operativen Variante + Kurzbeschreibung + Durchführung des Bausteins `basis(variant_id)`; im
 *   produktiven Aufbau dazu Name und Alternativnamen der in die Methode aufgegangenen Methoden (`aufgegangenIn`), damit die
 *   Suche die behaltene Methode auch unter dem alten Namen findet. Nicht mit `mitAufgegangenen` (Goldtest): Dort stehen die
 *   aufgegangenen Methoden selbst im Katalog, und die Dokumente bleiben genau die der Referenz.
 * - Kuration (Modus kuratiert): `kuratiert`, falls vorhanden
 */
import { basis, dokumentText, type Fmt3Kuration, type Fmt3Suchdaten, type Fmt3Variante } from './suche.js';
import type { Fmt3Eingabevertrag } from './vertrag.js';

export interface Fmt3SuchdatenQuelle {
  eingabevertrag: unknown;
  vokabulare: { id: string; terms: { id: string }[] }[];
  methoden: { kennung: string; name?: string; alternativnamen?: string[]; operativ?: unknown[]; aufgegangenIn?: string; ergaenzung?: unknown }[];
  kuratiert?: Partial<Fmt3Kuration> | null;
}

export interface Fmt3SuchdatenOptionen {
  /**
   * Auch die Varianten aufgegangener Methoden (Zusammenführung, `aufgegangenIn`) aufnehmen. Nur für die Abnahme gegen
   * den vollständigen gelieferten Katalog (Goldtest); die App führt aufgegangene Methoden nicht mehr. Ergänzungen der App
   * (`ergaenzung`) gehören nicht zur Lieferung und fehlen dann.
   */
  mitAufgegangenen?: boolean;
}

type BausteinText = { kurzbeschreibung?: unknown; durchfuehrung?: unknown };

/** Baut die Suchdaten; `baustein(kennung)` liefert Kurzbeschreibung und Durchführung des Bausteins. */
export function suchdatenAusFmt3(
  quelle: Fmt3SuchdatenQuelle,
  baustein: (kennung: string) => BausteinText | undefined,
  optionen: Fmt3SuchdatenOptionen = {}
): Fmt3Suchdaten {
  const aktionen = quelle.vokabulare.find((v) => v.id === 'actions');
  if (!aktionen) throw new Error('FMT 3.0: Vokabular actions fehlt');
  const katalog: Fmt3Variante[] = [];
  /** Je behaltener Methode die Namen der in sie aufgegangenen (nur im produktiven Aufbau). */
  const alteNamen = new Map<string, string[]>();
  for (const m of quelle.methoden) {
    if (m.ergaenzung && optionen.mitAufgegangenen) continue;
    if (m.aufgegangenIn && !optionen.mitAufgegangenen) {
      const namen = [m.name, ...(m.alternativnamen ?? [])].filter((n): n is string => typeof n === 'string' && n.length > 0);
      alteNamen.set(m.aufgegangenIn, [...(alteNamen.get(m.aufgegangenIn) ?? []), ...namen]);
      continue;
    }
    katalog.push(...((m.operativ ?? []) as Fmt3Variante[]));
  }
  const dokumente: Record<string, string> = {};
  for (const c of katalog) {
    const b = baustein(basis(c.variant_id));
    if (!b) throw new Error(`FMT 3.0: Baustein ${basis(c.variant_id)} zur Variante ${c.variant_id} fehlt`);
    const namen = alteNamen.get(basis(c.variant_id));
    dokumente[c.variant_id] = namen?.length ? `${dokumentText(c.label, b)} ${namen.join(' ')}` : dokumentText(c.label, b);
  }
  const k = quelle.kuratiert;
  return {
    vertrag: quelle.eingabevertrag as Fmt3Eingabevertrag,
    aktionen,
    katalog,
    dokumente,
    ...(k ? { kuratiert: { katalogrevision: k.katalogrevision ?? null, assertions: k.assertions ?? [] } } : {})
  };
}

/** true, wenn die Kuration mindestens eine geprüfte Aussage enthält (dann ist `kuratiert` der Standardmodus). */
export function hatGepruefteAussagen(kuratiert: Partial<Fmt3Kuration> | null | undefined): boolean {
  return (kuratiert?.assertions ?? []).some((a) => a.review?.status === 'reviewed');
}
