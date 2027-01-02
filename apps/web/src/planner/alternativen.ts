/**
 * Anderer Vorschlag für dieselben Angaben. Zuerst der zweite Plan des Kerns: Er nimmt für ein Merkmal, das die Anfrage offen
 * lässt, einen Wert an (zweiter-plan.ts). Gibt es keinen, liefert der Kern je Variantennummer einen Ablauf; hier werden daraus bis zu drei verschiedene gesammelt, Doppelte und der aktuelle Ablauf fallen
 * weg. Nichts wird übernommen, bis die Lehrkraft eine Zusammenstellung wählt.
 */
import type { Arrangement, ArrangementNode, Baustein, MatchResult, ZweiterPlan } from '@fmt/core';
import { getMainSequence } from './arrangementOps.js';

export interface Zusammenstellung {
  variante: number;
  result: MatchResult;
  arrangement: Arrangement;
  /** Angenommenes Merkmal, das die Anfrage offen lässt: der Grund für diesen zweiten Plan (Kern, zweiter-plan.ts). */
  annahme?: { merkmal: string; wert: string };
}

/** Der zweite Plan des Kerns als Zusammenstellung; leer, wenn es keinen gibt oder er schon der aktuelle Ablauf ist. */
export function alsZusammenstellung(z: ZweiterPlan | null, aktuell: Arrangement): Zusammenstellung[] {
  if (!z || z.ergebnis.modus !== 'ablauf' || !z.ergebnis.arrangement || ablaufSchluessel(z.ergebnis.arrangement) === ablaufSchluessel(aktuell)) return [];
  return [{ variante: 0, result: z.ergebnis, arrangement: z.ergebnis.arrangement, annahme: { merkmal: z.merkmalName, wert: z.wertName } }];
}

/** Führt eine Suche in Schritten aus und lässt dazwischen die Oberfläche arbeiten; null, sobald `abgebrochen` gilt. */
export async function inSchritten<T>(lauf: Generator<void, T>, abgebrochen: () => boolean = () => false): Promise<T | null> {
  for (;;) {
    await new Promise((r) => setTimeout(r, 0));
    if (abgebrochen()) return null;
    const r = lauf.next();
    if (r.done) return r.value;
  }
}

/** Vergleichsschlüssel eines Ablaufs: die Knoten des Ablaufs ohne Namen und Kontext. */
export const ablaufSchluessel = (a: Arrangement) => JSON.stringify(a.ablauf);

/** Bis zu `max` verschiedene Abläufe außer dem aktuellen, in der Reihenfolge der Varianten des Kerns. */
export function alternativeZusammenstellungen(
  zuordnen: (variante: number) => MatchResult,
  aktuell: Arrangement,
  opts: { max?: number; versuche?: number } = {}
): Zusammenstellung[] {
  const max = opts.max ?? 3;
  const versuche = opts.versuche ?? 12;
  const gesehen = new Set([ablaufSchluessel(aktuell)]);
  const out: Zusammenstellung[] = [];
  for (let v = 0; v < versuche && out.length < max; v++) {
    const result = zuordnen(v);
    if (result.modus !== 'ablauf' || !result.arrangement) continue;
    const k = ablaufSchluessel(result.arrangement);
    if (gesehen.has(k)) continue;
    gesehen.add(k);
    out.push({ variante: v, result, arrangement: result.arrangement });
  }
  return out;
}

export interface AblaufSchritt {
  kennung: string;
  minuten: number;
}

/** Die Methoden des Hauptablaufs in Reihenfolge (Verzweigungen mit ihrem ersten Zweig, Wiederkehr am Ende). */
export function ablaufSchritte(a: Arrangement): AblaufSchritt[] {
  const { seq } = getMainSequence(a);
  const out: AblaufSchritt[] = [];
  const von = (n: ArrangementNode | undefined) => {
    if (!n) return;
    if (n.typ === 'Einsatz' || n.typ === 'Wiederkehr') out.push({ kennung: n.baustein, minuten: n.dauerMin ?? 0 });
    else if (n.typ === 'Alternative') von(n.optionen[0]);
  };
  for (const t of seq.teile.filter((x) => x && x.typ !== 'Wiederkehr')) von(t);
  return out;
}

/** Was eine Zusammenstellung anders macht als der aktuelle Ablauf, in kurzen Sätzen. */
export function unterschiede(aktuell: AblaufSchritt[], andere: AblaufSchritt[], name: (k: string) => string): string[] {
  const out: string[] = [];
  const n = Math.max(aktuell.length, andere.length);
  for (let i = 0; i < n; i++) {
    const a = aktuell[i];
    const b = andere[i];
    if (a && b && a.kennung !== b.kennung) out.push(`Phase ${i + 1}: ${name(b.kennung)} statt ${name(a.kennung)}`);
    else if (a && b && a.minuten !== b.minuten) out.push(`Phase ${i + 1}: ${b.minuten} statt ${a.minuten} Minuten`);
    else if (!a && b) out.push(`Zusätzlich Phase ${i + 1}: ${name(b.kennung)}`);
    else if (a && !b) out.push(`Ohne Phase ${i + 1}: ${name(a.kennung)}`);
  }
  return out;
}

export const nameVon = (blocksById: Map<string, Baustein>) => (k: string) => blocksById.get(k)?.name ?? k;
