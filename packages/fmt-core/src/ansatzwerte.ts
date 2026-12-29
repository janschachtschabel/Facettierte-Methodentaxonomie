/**
 * Welcher didaktische Ansatz passt zur Stunde? Eine Gewichtstabelle (data/ansatzwerte.json, scripts/kettenmodell/
 * trainiere_ansatzwerte.py, seit 2026-12-29 mit den Gewichten aller übrigen Merkmale aus aufsatz.py, evaluation/elementwahl/ALLE-MERKMALE.md)
 * verrechnet alle Merkmale, wie bei der Kette. Gemessen am
 * 26.12.2026 (evaluation/ansaetze/ERGEBNIS.md): Der erste Vorschlag passt in rund drei Vierteln der Fälle, einer von zweien
 * in 86 %. Deshalb nennt die App zwei.
 * Nennt ein Sprachmodell den Ansatz zusätzlich direkt (Anfragefeld ansatzfamilie), zählen Nennung und Merkmale je zur Hälfte:
 * der erste passt dann in 81 bis 87 %, einer von zweien in 93 bis 95 %.
 * Ohne Nennung gilt das, wenn alle neun Merkmale bekannt sind; mit sieben sind es noch 77 %, mit fünf 67 % (fehlende-merkmale.json). Der Vorschlag ändert weder Ablauf noch Methoden.
 */
import { merkmale, rangNachWerten, stundenmerkmaleGesetzt } from './kettenwerte.js';
import type { Merkmalsverteilung, WerteGrund, Zusatz } from './kettenwerte.js';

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
  /** In der Anfrage direkt genannt (ansatzfamilie), etwa vom Sprachmodell aus dem Text gelesen. */
  genannt?: true;
}

/** Ansatzfamilie des Registers (data/fmt4/ansatzregister.json), als Wert des Anfragefelds ansatzfamilie. */
export interface Ansatzfamilie {
  id: string;
  label: string;
}

const VORSCHLAEGE = 2;
/** Kein Ansatz des Registers passt. */
export const KEINER = 'keiner';
/** So viele der neun Merkmale der Kettenwahl müssen bekannt oder gelesen sein. */
export const ANSATZ_MERKMALE_MIN = 7;

/**
 * Die zwei wahrscheinlichsten Ansätze; leer, wenn am ehesten keiner passt. Aus den Merkmalen allein nur, wenn genug davon
 * bekannt sind; `genannt` (höchstens zwei, der wichtigere zuerst) zählt daneben zur Hälfte, ohne genug Merkmale allein.
 */
export function ansatzVorschlaege(
  m: Ansatzwerte,
  angaben: Record<string, unknown>,
  verteilung: Merkmalsverteilung = {},
  genannt: readonly string[] = [],
  familien: readonly Ansatzfamilie[] = [],
  zusatz?: (id: string) => Zusatz
): AnsatzWahl[] {
  const bekannt = stundenmerkmaleGesetzt(angaben, verteilung) + ['zielart', 'handlung'].filter((f) => verteilung[f] || angaben[f]).length;
  const ausMerkmalen: AnsatzWahl[] =
    bekannt < ANSATZ_MERKMALE_MIN ? [] : rangNachWerten(m, merkmale(angaben, verteilung), undefined, zusatz && ((i) => zusatz(m.ansaetze[i].id))).map(({ i, p, gruende }) => ({ ...m.ansaetze[i], p, gruende }));
  const direkt = [...new Set(genannt)].slice(0, VORSCHLAEGE);
  const anteil = direkt.length && ausMerkmalen.length ? 0.5 : 1;
  const nachId = new Map<string, AnsatzWahl>();
  for (const id of direkt) nachId.set(id, { id, label: familien.find((f) => f.id === id)?.label ?? id, p: anteil / direkt.length, gruende: [], genannt: true });
  for (const x of ausMerkmalen) {
    const d = nachId.get(x.id);
    nachId.set(x.id, { ...x, p: x.p * anteil + (d?.p ?? 0), ...(d ? { genannt: true } : {}) });
  }
  const rang = [...nachId.values()].sort((a, b) => b.p - a.p);
  return rang[0]?.id === KEINER ? [] : rang.slice(0, VORSCHLAEGE).filter((x) => x.id !== KEINER);
}
