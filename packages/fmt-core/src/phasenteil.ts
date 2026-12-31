/**
 * Phasenteil der Methodenwahl (Merkmale je Phase, Variante B-ohne, 2026-12-31): gelernte Gewichte von Lernfunktion und Stelle
 * des Schritts × Merkmal der Methode (data/phasenteil.json, gelernt mit scripts/methodenwahl/verbesserung/phasen_b.py an den
 * Phasen der Trainingsabläufe und ihren Urteilen „passt“). Rechenweg und Prüfwerte: evaluation/methodenwahl/verbesserung/PHASENTEIL.md.
 */
import { methodenmerkmaleFuerWerte } from './methodenwerte.js';
import type { Baustein } from './types.js';

export interface Phasenteil {
  stand: string;
  variante: string;
  /** Gewicht des Stundenwerts (methodenwert + Elementteil). */
  beta_stundenwert: number;
  /** Gewicht des Phasenwerts (phasenwert der Methodentabelle). */
  gamma_phasenwert: number;
  /** Angabe des Schritts („funktion=…“, „stelle=…“) → Merkmal der Methode → Gewicht. */
  angaben: Record<string, Record<string, number>>;
  /** Merkmale je Methode, wie beim Lernen (methodenmerkmaleFuerWerte, nur Merkmale bei mindestens fünf Methoden). */
  methodenmerkmale: Record<string, string[]>;
}

export type Stelle = 'erste' | 'mitte' | 'letzte';

/** Stelle des Schritts im Plan wie die Stelle einer Phase im Ablauf; ein einzelner Schritt ist der erste. */
export function stelleImPlan(index: number, anzahl: number): Stelle {
  return index === 0 ? 'erste' : index === anzahl - 1 ? 'letzte' : 'mitte';
}

/**
 * Gelernter Teil für eine Methode in einem Schritt. Jede Lernfunktion zählt mit 1/n (beim Lernen hatte jede Phase genau eine),
 * die Stelle mit 1, weitere Angaben des Schritts (etwa „sf=partner“ für eine gewählte Sozialform) je mit 1. Eine Methode ohne
 * Eintrag nimmt ihre Merkmale für die Werte.
 */
export function phasenteilWert(pt: Phasenteil, funktionen: readonly string[], stelle: string, b: Baustein, weitere: readonly string[] = []): number {
  const merkmale = pt.methodenmerkmale[b.kennung] ?? methodenmerkmaleFuerWerte(b);
  const zeile = (angabe: string) => {
    const z = pt.angaben[angabe];
    return z ? merkmale.reduce((s, m) => s + (z[m] ?? 0), 0) : 0;
  };
  const f = funktionen.length ? funktionen.reduce((s, x) => s + zeile(`funktion=${x}`), 0) / funktionen.length : 0;
  return f + zeile(`stelle=${stelle}`) + weitere.reduce((s, x) => s + zeile(x), 0);
}

/** Wert einer Methode mit Phasenteil: β · Stundenwert + γ · Phasenwert + gelernter Teil. */
export function wertMitPhase(
  pt: Phasenteil,
  stundenwert: number,
  phasenwert: number,
  funktionen: readonly string[],
  stelle: string,
  b: Baustein,
  weitere: readonly string[] = []
): number {
  return pt.beta_stundenwert * stundenwert + pt.gamma_phasenwert * phasenwert + phasenteilWert(pt, funktionen, stelle, b, weitere);
}
