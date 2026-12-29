import { resolveKennung } from './kennung.js';

/**
 * Merkmale der Elemente (data/elementmerkmale.json, gebaut von evaluation/merkmale-elemente/einbau.py): je Methode, Großmethode,
 * Ansatz, Ablauf, Hilfe und Teilgruppe die Werte, die zum Kern gehören, möglich sind (+) oder nicht passen (-).
 * Von Sprachmodellen bestimmt, nicht von Menschen geprüft. Die der Methoden ordnen auch die Wahl (elementgewichte.ts).
 */
export interface Elementmerkmal {
  id: string;
  name: string;
  frage: string;
  gruppe: string;
  /** Facette der Taxonomie mit derselben Frage, falls es eine gibt. */
  facette?: string;
  werte: Record<string, string>;
}

export interface Elementmerkmale {
  hinweis: string;
  merkmale: Elementmerkmal[];
  elemente: Record<string, Record<string, string[]>>;
}

export interface ElementWert {
  code: string;
  label: string;
}

export interface ElementAngabe extends Omit<Elementmerkmal, 'werte'> {
  kern: ElementWert[];
  moeglich: ElementWert[];
  nicht: ElementWert[];
}

/** Angaben zu einem Element im Klartext, in der Reihenfolge des Merkmalskatalogs. */
export function elementAngaben(daten: Elementmerkmale, element: string): ElementAngabe[] | undefined {
  if (!Object.hasOwn(daten.elemente, element)) return undefined;
  const angaben = daten.elemente[element];
  return daten.merkmale.flatMap(({ werte, ...merkmal }) => {
    const liste = angaben[merkmal.id];
    if (!liste) return [];
    const mit = (zeichen: string) =>
      liste
        .filter((w) => (zeichen ? w.startsWith(zeichen) : !/^[+-]/.test(w)))
        .map((w) => w.slice(zeichen.length))
        .map((code) => ({ code, label: werte[code] ?? code }));
    return [{ ...merkmal, kern: mit(''), moeglich: mit('+'), nicht: mit('-') }];
  });
}

/** Kennung eines Ansatzes des Registers (approach.spielbasiert) als Element mit Merkmalen. */
export const ansatzElement = (id: string) => `ansatz:${id.replace(/^approach\./, '')}`;

/** Kennung eines Elements mit Angaben. Bei Methoden geht es auch ohne Vorsilbe und mit früherer Kennung, bei Ansätzen mit der Kennung des Registers. */
export function elementKennung(daten: Elementmerkmale, eingabe: string, weiterleitungen?: Record<string, string>): string | undefined {
  if (Object.hasOwn(daten.elemente, eingabe)) return eingabe;
  if (eingabe.startsWith('approach.')) return Object.hasOwn(daten.elemente, ansatzElement(eingabe)) ? ansatzElement(eingabe) : undefined;
  const [, vorsilbe, rest] = eingabe.match(/^(?:([^:]+):)?(.+)$/) ?? [];
  if (!rest || (vorsilbe && vorsilbe !== 'methode' && vorsilbe !== 'grossmethode')) return undefined;
  const kennung = resolveKennung(rest, weiterleitungen);
  return [`methode:${kennung}`, `grossmethode:${kennung}`].find((e) => Object.hasOwn(daten.elemente, e));
}
