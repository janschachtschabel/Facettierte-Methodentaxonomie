import { useEffect, useState } from 'react';

/** Wert eines Vokabulars wie GET /api/vocabularies/:id ihn liefert. */
export interface VokabularWert {
  code: string;
  label: string;
  definition?: string;
}
export interface Vokabular {
  id: string;
  label: string;
  definition?: string;
  werte: VokabularWert[];
  gesamt: number;
}

/**
 * Zahl der Werte je Facette (GET /api/vocabularies), einmal je Sitzung geladen. Facetten ohne Vokabular oder mit 0 Werten
 * fehlen in der Karte. Ein Fehler wird nicht gemerkt: der nächste Aufruf versucht es neu.
 */
let anzahl: Map<string, number> | null = null;
let laufend: Promise<Map<string, number>> | null = null;
const einzeln = new Map<string, Promise<Vokabular>>();

async function hole(url: string) {
  const r = await fetch(url);
  if (!r.ok) throw new Error(`HTTP ${r.status}`);
  return r.json();
}

export function ladeWerteAnzahl(): Promise<Map<string, number>> {
  if (anzahl) return Promise.resolve(anzahl);
  laufend ??= hole('/api/vocabularies').then(
    (d: { facetten?: Array<{ id: string; vokabular?: string; werte?: number }> }) => {
      anzahl = new Map((d.facetten ?? []).filter((f) => f.vokabular && (f.werte ?? 0) > 0).map((f) => [f.id, f.werte!]));
      return anzahl;
    },
    (e: unknown) => {
      laufend = null;
      throw e;
    }
  );
  return laufend;
}

/** Adresse des Vokabulars einer Facette in der API (auch für den Link „als JSON“). */
export const vokabularAdresse = (facette: string) => `/api/vocabularies/${encodeURIComponent(facette)}`;

export function ladeVokabular(facette: string): Promise<Vokabular> {
  let p = einzeln.get(facette);
  if (!p) {
    p = hole(vokabularAdresse(facette));
    p.catch(() => einzeln.delete(facette));
    einzeln.set(facette, p);
  }
  return p;
}

/** Nur für Tests: vergisst die geladenen Daten. */
export function vergissVokabulare(): void {
  anzahl = null;
  laufend = null;
  einzeln.clear();
}

/** Zahl der Werte je Facette; null, solange sie lädt oder wenn der Abruf scheitert (dann gibt es keine Werte-Knöpfe). */
export function useWerteAnzahl(): Map<string, number> | null {
  const [d, setD] = useState<Map<string, number> | null>(anzahl);
  useEffect(() => {
    if (d) return;
    let aktiv = true;
    ladeWerteAnzahl().then(
      (x) => aktiv && setD(x),
      () => undefined
    );
    return () => {
      aktiv = false;
    };
  }, [d]);
  return d;
}
