/**
 * Herkunftsfelder des Datenkerns (frühere Fassungen, Migration, Kuration): `legacy`, `provenienz`, `$schema`, `fmt3`,
 * Schlüssel, die eine frühere Fassung nennen (`fmt3_…`, `…_fmt3`, `fmt21`), und eine `quelle`, die nur die Fassung
 * nennt, aus der eine Aussage übernommen wurde („fmt3:…“, „fmt2.1“). REST (/api/facets, /api/profiles) liefert sie nur
 * auf Wunsch (`?herkunft=1`), MCP (fmt://facets, get_methods) nie; nach außen zählen Facette, Wert und Prüfstand.
 */
import type { fmt4 } from '@fmt/core';

const HERKUNFT = new Set(['legacy', 'provenienz', '$schema']);
const istHerkunft = (schluessel: string) => HERKUNFT.has(schluessel) || /fmt\d/.test(schluessel);

/** Kopie ohne Herkunftsfelder; ein Objekt, das dadurch leer wird (z. B. kuration nur mit fmt3), entfällt ganz. */
export function ohneHerkunft<T>(x: T): T {
  if (Array.isArray(x)) return x.map(ohneHerkunft) as T;
  if (!x || typeof x !== 'object') return x;
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(x)) {
    if (istHerkunft(k) || (k === 'quelle' && typeof v === 'string' && /^fmt\d/.test(v))) continue;
    const neu = ohneHerkunft(v);
    const leer = neu && typeof neu === 'object' && !Array.isArray(neu) && !Object.keys(neu).length && Object.keys(v as object).length;
    if (!leer) out[k] = neu;
  }
  return out as T;
}

/** Ob eine Abfrage die Herkunftsfelder will (`herkunft=1` oder `herkunft=true`). */
export const mitHerkunft = (q: unknown): boolean => {
  const h = (q as { herkunft?: unknown } | undefined)?.herkunft;
  return h === '1' || h === 'true';
};

/**
 * Facetten ohne Herkunftsfelder; `vokabular` nennt statt des Verweises auf eine Datei die Vokabular-ID, unter der die
 * Werte stehen (GET /api/vocabularies/:id, describe_vocabulary), oder null.
 */
export function facettenNeutral(facetten: readonly fmt4.Facette[], vokabularVon: Record<string, string>) {
  return facetten.map((f) => ({ ...ohneHerkunft(f), vokabular: f.vokabular ? (vokabularVon[f.id] ?? null) : null }));
}
