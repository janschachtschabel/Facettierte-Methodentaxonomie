/**
 * Freiwillige Sozialform je Phase im Baukasten (Jan, 2026-12-31): Die Lehrkraft wählt für eine Phase eine Sozialform, der
 * Kern plant mit `sozialformSchritt` neu, und nur diese Phase bekommt die Methode, die er für den Schritt vorschlägt.
 * So bleiben eigene Änderungen an den übrigen Phasen stehen.
 */
import { passtSozialform, planeAblauf, type Baustein, type FmtMatcher, type MatchRequest, type MatchResult } from '@fmt/core';

/** Bezeichnungen der Sozialformen im Baukasten; Werte wie im Kern (SOZIALFORMEN_SCHRITT). */
export const SOZIALFORM_LABEL: Record<string, string> = {
  einzeln: 'Einzelarbeit',
  partner: 'Partnerarbeit',
  'gruppen-gleich': 'Gruppenarbeit',
  'gruppen-arbeitsteilig': 'Gruppen arbeitsteilig',
  stationen: 'Stationen',
  plenum: 'Plenum'
};

/** Kettenschritt der Phase `index`; null, wenn der Ablauf nicht mehr so viele Phasen hat wie der Vorschlag. */
export function schrittIdFuer(ergebnis: MatchResult | null, index: number, phasenImAblauf: number): string | null {
  if (!ergebnis || ergebnis.modus !== 'ablauf' || !ergebnis.schritte || ergebnis.schritte.length !== phasenImAblauf) return null;
  return ergebnis.schritte[index]?.schritt ?? null;
}

/** Methode, die der Kern dem Schritt mit der gewählten Sozialform gibt; null, wenn keine in dieser Form passt. */
export function methodeFuerSozialform(
  matcher: FmtMatcher,
  request: MatchRequest,
  wahl: Record<string, string>,
  schrittId: string,
  blocksById: Map<string, Baustein>
): Baustein | null {
  const sozialform = wahl[schrittId];
  if (!sozialform) return null;
  const r = planeAblauf(matcher, { ...request, sozialformSchritt: wahl }).ergebnis;
  const s = r.modus === 'ablauf' ? r.schritte?.find((x) => x.schritt === schrittId) : undefined;
  const b = s ? blocksById.get(s.baustein) : undefined;
  return b && passtSozialform(b, sozialform) ? b : null;
}
