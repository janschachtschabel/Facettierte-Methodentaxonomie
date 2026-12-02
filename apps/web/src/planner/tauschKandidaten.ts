/**
 * „Methode tauschen“ in der Seitenleiste (Paket 7): aus den Ersatzkandidaten des Kerns (search.ersatz: nur Methoden,
 * Bindung des Kettenschritts, Bedarf in Raum und Technik gedeckt, Ablauf bleibt gültig) nur die, die auch in den Rahmen
 * dieser Phase gehen: gleiche Lernfunktion, Dauer ohne große Verschiebung, Gruppengröße. Methoden mit der Klasse
 * „Konflikt“ der Methodensuche entfallen; sortiert nach Zusageklasse. Was nicht in den Rahmen geht, wird nicht gezeigt.
 */
import type { Baustein, ReplacementCandidate } from '@fmt/core';

export interface TauschKandidat {
  baustein: string;
  name: string;
  /** Eingepasste Dauer (innerhalb der Spanne der Methode, möglichst die Dauer der Phase). */
  dauerMin: number;
  klasse?: string;
  warnungen: string[];
}

/** Reihenfolge der Zusageklassen der Methodensuche (ui_texte.klassen). */
export const KLASSEN_RANG: Record<string, number> = { gestützt: 0, 'gestützt mit Vorbehalt': 1, 'zu klären': 2, Idee: 3, Konflikt: 9 };

export function tauschKandidaten(
  kandidaten: ReplacementCandidate[],
  opts: {
    aktuell: Baustein;
    blocksById: Map<string, Baustein>;
    dauerMin: number;
    klassengroesse?: number;
    /** Zusageklasse der Methode aus der letzten Methodensuche; ohne Suche unbekannt. */
    klasseVon?: (kennung: string) => string | undefined;
    max?: number;
  }
): TauschKandidat[] {
  const { aktuell, blocksById, dauerMin, klassengroesse, klasseVon } = opts;
  const funktionen = new Set(aktuell.lernfunktion || []);
  const spiel = Math.max(5, Math.round(dauerMin * 0.25));
  const out: TauschKandidat[] = [];
  for (const c of kandidaten) {
    const b = blocksById.get(c.baustein);
    if (!b || b.kennung === aktuell.kennung) continue;
    if (funktionen.size && !b.lernfunktion.some((f) => funktionen.has(f))) continue;
    if (klassengroesse && (klassengroesse < (b.gruppeMin || 1) || (b.gruppeMax != null && klassengroesse > b.gruppeMax))) continue;
    const eingepasst = Math.max(b.dauerMin, Math.min(b.dauerMax, dauerMin));
    if (Math.abs(eingepasst - dauerMin) > spiel) continue;
    const klasse = klasseVon?.(b.kennung);
    if (klasse === 'Konflikt') continue;
    out.push({ baustein: b.kennung, name: b.name, dauerMin: eingepasst, ...(klasse ? { klasse } : {}), warnungen: c.warnungen });
  }
  const rang = (k?: string) => (k === undefined ? 5 : (KLASSEN_RANG[k] ?? 5));
  return out
    .sort((x, y) => rang(x.klasse) - rang(y.klasse) || x.warnungen.length - y.warnungen.length || x.name.localeCompare(y.name, 'de'))
    .slice(0, opts.max ?? 6);
}
