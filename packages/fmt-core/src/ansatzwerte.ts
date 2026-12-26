/**
 * Welcher didaktische Ansatz passt zur Stunde? Eine Gewichtstabelle (data/ansatzwerte.json, scripts/kettenmodell/
 * trainiere_ansatzwerte.py) verrechnet die neun Merkmale der Kettenwahl und das Ansatzfeld, wie bei der Kette. Gemessen am
 * 26.12.2026 (evaluation/ansaetze/ERGEBNIS.md): Der erste Vorschlag passt in rund drei Vierteln der Fälle, einer von zweien
 * in 86 %. Deshalb nennt die App zwei. Der Vorschlag ändert weder Ablauf noch Methoden.
 */
import { merkmale, rangNachWerten, stundenmerkmaleGesetzt, STUNDENMERKMALE_MIN } from './kettenwerte.js';
import type { Merkmalsverteilung, WerteGrund } from './kettenwerte.js';

export interface Ansatzwerte {
  version: number;
  hinweis?: string;
  faelle?: number;
  /** Ansätze des Registers (data/fmt4/ansatzregister.json) in der Reihenfolge der Gewichtsspalten, dazu „keiner“. */
  ansaetze: Array<{ id: string; label: string }>;
  achsen: number[];
  /** Gewicht je Merkmal „feld=wert“ und Ansatz. */
  gewichte: Record<string, number[]>;
}

export interface AnsatzWahl {
  id: string;
  label: string;
  p: number;
  gruende: WerteGrund[];
}

const VORSCHLAEGE = 2;
const KEINER = 'keiner';

/** Die zwei wahrscheinlichsten Ansätze; leer unter drei Stundenmerkmalen oder wenn am ehesten keiner passt. */
export function ansatzVorschlaege(m: Ansatzwerte, angaben: Record<string, unknown>, verteilung: Merkmalsverteilung = {}): AnsatzWahl[] {
  if (stundenmerkmaleGesetzt(angaben, verteilung) < STUNDENMERKMALE_MIN) return [];
  const rang = rangNachWerten(m, merkmale(angaben, verteilung)).map(({ i, p, gruende }) => ({ ...m.ansaetze[i], p, gruende }));
  return rang[0]?.id === KEINER ? [] : rang.slice(0, VORSCHLAEGE).filter((x) => x.id !== KEINER);
}
