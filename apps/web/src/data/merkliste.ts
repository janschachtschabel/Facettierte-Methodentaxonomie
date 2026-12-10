import { useCallback, useMemo, useSyncExternalStore } from 'react';
import { resolveKennung } from '@fmt/core';
import { useCatalog } from './CatalogContext.js';

export const SCHLUESSEL = 'fmt_merkliste';

/**
 * Die Merkliste liegt als Liste von Kennungen in `localStorage`. Mehrere Stellen (Kacheln, Leiste) lesen denselben
 * Speicher; ein kleiner Zwischenspeicher im Arbeitsspeicher hält die Liste auch dann, wenn der Browser den Speicher sperrt.
 */
let arbeitsspeicher = '[]';
const hoerer = new Set<() => void>();

function lies(): string {
  try {
    return localStorage.getItem(SCHLUESSEL) ?? '[]';
  } catch {
    return arbeitsspeicher;
  }
}

function schreibe(liste: string[]) {
  const roh = JSON.stringify(liste);
  try {
    localStorage.setItem(SCHLUESSEL, roh);
  } catch {
    // Speicher gesperrt: Die Liste gilt nur bis zum Neuladen.
    arbeitsspeicher = roh;
  }
  hoerer.forEach((h) => h());
}

function abonniere(h: () => void) {
  hoerer.add(h);
  return () => void hoerer.delete(h);
}

/** Gelesene Kennungen laufen über die Weiterleitungen; unbekannte und doppelte fallen weg. */
function bereinige(roh: string, weiterleitungen: Record<string, string> | undefined, bekannt: ReadonlySet<string>): string[] {
  let gelesen: unknown;
  try {
    gelesen = JSON.parse(roh);
  } catch {
    return [];
  }
  if (!Array.isArray(gelesen)) return [];
  const aus: string[] = [];
  for (const k of gelesen) {
    if (typeof k !== 'string') continue;
    const neu = resolveKennung(k, weiterleitungen);
    if (bekannt.has(neu) && !aus.includes(neu)) aus.push(neu);
  }
  return aus;
}

export function useMerkliste(): { kennungen: string[]; umschalten(k: string): void; leeren(): void } {
  const { bundle } = useCatalog();
  const roh = useSyncExternalStore(abonniere, lies, () => '[]');
  const kennungen = useMemo(() => {
    if (!bundle) return [];
    return bereinige(roh, bundle.weiterleitungen, new Set(bundle.bausteine.map((b) => b.kennung)));
  }, [roh, bundle]);
  const umschalten = useCallback(
    (k: string) => schreibe(kennungen.includes(k) ? kennungen.filter((x) => x !== k) : [...kennungen, k]),
    [kennungen]
  );
  const leeren = useCallback(() => schreibe([]), []);
  return { kennungen, umschalten, leeren };
}
