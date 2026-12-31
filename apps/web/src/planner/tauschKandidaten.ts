/**
 * „Methode tauschen“ in der Seitenleiste (Paket 7): aus den Ersatzkandidaten des Kerns (search.ersatz: nur Methoden,
 * Bindung des Kettenschritts, Bedarf in Raum und Technik gedeckt, Ablauf bleibt gültig) nur die, die auch in den Rahmen
 * dieser Phase gehen: gleiche Lernfunktion, Dauer ohne große Verschiebung, Gruppengröße. Methoden mit der Klasse
 * „Konflikt“ der Methodensuche entfallen. Sortiert nach der Rangfolge, in der der Plan den Schritt gewählt hat
 * (Methodenwerte, Sozialform; seit 31.12.), der Rest nach Zusageklasse. Was nicht in den Rahmen geht, wird nicht gezeigt.
 */
import type { Baustein, MatchResult, ReplacementCandidate } from '@fmt/core';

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
    /** Kandidaten des Schritts in der Ordnung, in der der Plan gewählt hat (AblaufSchrittResult.rangfolge). */
    rangfolge?: readonly string[];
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
  const platz = new Map((opts.rangfolge ?? []).map((k, i) => [k, i]));
  const imPlan = (k: string) => platz.get(k) ?? Infinity;
  return out
    .sort((x, y) => imPlan(x.baustein) - imPlan(y.baustein) || rang(x.klasse) - rang(y.klasse) || x.warnungen.length - y.warnungen.length || x.name.localeCompare(y.name, 'de'))
    .slice(0, opts.max ?? 6);
}

/** Rangfolge des Plans für die Phase `index`; leer, wenn der Ablauf nicht mehr so viele Phasen hat wie der Vorschlag. */
export function rangfolgeFuer(ergebnis: MatchResult | null, index: number, phasenImAblauf: number): string[] {
  if (!ergebnis || ergebnis.modus !== 'ablauf' || !ergebnis.schritte || ergebnis.schritte.length !== phasenImAblauf) return [];
  return ergebnis.schritte[index]?.rangfolge ?? [];
}

/**
 * Sozialformen, die Anzahl und Raum für diese Phase zulassen; undefined, wenn der Ablauf nicht mehr zum Vorschlag passt
 * oder die Lehrkraft weder Anzahl noch Raum selbst angegeben hat (aus dem Text gelesen ist es zu unsicher für einen Hinweis:
 * ob die Gruppengröße genannt ist, lesen zwei Läufe oft verschieden, Messung 31.12.).
 */
export function sozialformenFuer(
  ergebnis: MatchResult | null,
  index: number,
  phasenImAblauf: number,
  { eingegeben = true }: { eingegeben?: boolean } = {}
): string[] | undefined {
  if (!eingegeben || !ergebnis || ergebnis.modus !== 'ablauf' || !ergebnis.schritte || ergebnis.schritte.length !== phasenImAblauf) return undefined;
  return ergebnis.schritte[index]?.sozialformen;
}
