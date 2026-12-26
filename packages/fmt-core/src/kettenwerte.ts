/**
 * Wertebasierte Kettenwahl (Kettenfix 2026-12-17, Bericht 3.10/3.11). Eine feste Gewichtstabelle (multinomiale logistische
 * Regression, data/kettenwerte.json, trainiert mit scripts/kettenmodell/trainiere_werte.py an blind gelabelten Szenarien)
 * verrechnet Zielart, Lernhandlung und die sieben Stundenmerkmale. Viele, unterschiedlich gewichtete Werte dämpfen eine
 * einzelne Fehlerkennung: Bei falsch gelesener Zielart wählte das Modell noch 70 % akzeptable Ketten, Zielart und Handlung
 * allein 34 %. Jeder Wert trägt einen festen Betrag bei; die tragenden Werte werden als Begründung genannt.
 *
 * Liest der Stundenleser die Merkmale, zählt jeder Wert mit seiner Wahrscheinlichkeit: Ein unsicher gelesenes Merkmal
 * wiegt weniger. Die Kette, die der Leser direkt aus dem Text schätzt, zählt nicht mit, weil sie keinen Grund nennt.
 */

/** Die sieben Stundenmerkmale (Anfragefelder, Schemas gleichen Namens in data/vocab.json). */
export const STUNDENMERKMALE = ['ausgangspunkt', 'arbeitsgegenstand', 'hauptarbeitsform', 'stundenprodukt', 'stundenfunktion', 'sozialform', 'vorlauf'] as const;

/**
 * Weitere Merkmale, die mitzählen, sobald die Tabelle Gewichte für sie hat; ein Text kann mehrere Werte tragen. Sie zählen
 * nicht zur Schwelle STUNDENMERKMALE_MIN.
 */
export const ZUSATZMERKMALE = [
  'ansatz',
  'lernprozess',
  'wissensart',
  'kompetenzbereich',
  'facharbeitsweise',
  'strittigkeit',
  'diskurs',
  'praxis',
  'verfahren'
] as const;

/** Mindestzahl gesetzter Stundenmerkmale, ab der die Tabelle die Kette wählt. */
export const STUNDENMERKMALE_MIN = 3;

export interface Kettenwerte {
  version: number;
  hinweis?: string;
  faelle?: number;
  /** Ketten-IDs in der Reihenfolge der Gewichtsspalten. */
  ketten: string[];
  /** Achsenabschnitt je Kette. */
  achsen: number[];
  /** Gewicht je Merkmal „feld=wert“ und Kette. */
  gewichte: Record<string, number[]>;
}

export interface WerteGrund {
  feld: string;
  wert: string;
  /** Gewicht des Werts für die gewählte Kette. */
  beitrag: number;
}

/**
 * Unter diesem Vorsprung (Summe der Gewichte) gilt die Wahl als knapp. Außerhalb des Testsatzes passt dann nur in rund zwei
 * Dritteln der Fälle die erste Kette, in acht bis neun Zehnteln die erste oder zweite (PROTOKOLL.md, 26.12.2026).
 */
export const KNAPPER_VORSPRUNG = 1;

/** Zahl der nächstbesten Ketten, die zur Wahl mitgehen. */
const WEITERE = 2;

export interface WerteKette {
  kette: string;
  /** Wahrscheinlichkeit der Kette unter den erlaubten. */
  p: number;
  /** Bis zu drei Werte mit dem größten positiven Beitrag zu dieser Kette. */
  gruende: WerteGrund[];
}

export interface WerteWahl extends WerteKette {
  /** Die nächstbesten Ketten, beste zuerst. */
  weitere: WerteKette[];
  /** Die zweite Kette liegt fast gleichauf (KNAPPER_VORSPRUNG). */
  knapp: boolean;
}

/** Je Merkmal die gelesenen Werte mit ihrer Wahrscheinlichkeit. */
export type Merkmalsverteilung = Record<string, Record<string, number>>;

interface Merkmal {
  feld: string;
  wert: string;
  name: string;
  /** 1 für eine Angabe, sonst die Wahrscheinlichkeit der Lesung. */
  p: number;
}

/** Merkmale „feld=wert“ der Angaben: Stundenmerkmale, Zielart, beide Lernhandlungen (als handlung) und Zusatzmerkmale. */
function merkmale(angaben: Record<string, unknown>, verteilung: Merkmalsverteilung): Merkmal[] {
  const out: Merkmal[] = [];
  const nimm = (feld: string, name: string, wert: unknown) => {
    if (verteilung[feld]) {
      for (const [w, p] of Object.entries(verteilung[feld])) out.push({ feld, wert: w, name: `${name}=${w}`, p });
    } else if (typeof wert === 'string' && wert) out.push({ feld, wert, name: `${name}=${wert}`, p: 1 });
  };
  for (const m of STUNDENMERKMALE) nimm(m, m, angaben[m]);
  nimm('zielart', 'zielart', angaben.zielart);
  nimm('handlung', 'handlung', angaben.handlung);
  if (!verteilung.handlung && angaben.handlung2 !== angaben.handlung) nimm('handlung2', 'handlung', angaben.handlung2);
  for (const m of ZUSATZMERKMALE) {
    if (verteilung[m]) nimm(m, m, undefined);
    else for (const wert of [angaben[m]].flat()) nimm(m, m, wert);
  }
  return out;
}

/** Zahl der gesetzten Stundenmerkmale. */
export function stundenmerkmaleGesetzt(angaben: Record<string, unknown>, verteilung: Merkmalsverteilung = {}): number {
  return STUNDENMERKMALE.filter((m) => verteilung[m] || (typeof angaben[m] === 'string' && angaben[m])).length;
}

/**
 * Kette aus den Werten, oder null, wenn weniger als drei Stundenmerkmale gesetzt sind oder keine Kette erlaubt ist.
 * @param verteilung gelesene Merkmale; sie gehen dem einzelnen Wert in `angaben` vor.
 * @param erlaubt schließt Ketten aus (z. B. nicht im Katalog); ihre Wahrscheinlichkeit wird unter den übrigen verteilt.
 */
export function werteKette(
  m: Kettenwerte,
  angaben: Record<string, unknown>,
  erlaubt: (id: string) => boolean = () => true,
  verteilung: Merkmalsverteilung = {}
): WerteWahl | null {
  if (stundenmerkmaleGesetzt(angaben, verteilung) < STUNDENMERKMALE_MIN) return null;
  const ms = merkmale(angaben, verteilung);
  const idx = m.ketten.map((_, i) => i).filter((i) => erlaubt(m.ketten[i]));
  if (!idx.length) return null;
  const summe = (i: number) => ms.reduce((s, x) => s + x.p * (m.gewichte[x.name]?.[i] ?? 0), m.achsen[i]);
  const rang = idx.map((i) => ({ i, z: summe(i) })).sort((a, b) => b.z - a.z);
  const max = rang[0].z;
  const total = rang.reduce((s, x) => s + Math.exp(x.z - max), 0);
  const ergebnis = ({ i, z }: { i: number; z: number }): WerteKette => ({
    kette: m.ketten[i],
    p: Math.exp(z - max) / total,
    gruende: ms
      .map((x) => ({ feld: x.feld, wert: x.wert, beitrag: x.p * (m.gewichte[x.name]?.[i] ?? 0) }))
      .filter((g) => g.beitrag > 0)
      .sort((a, b) => b.beitrag - a.beitrag)
      .filter((g, n, alle) => alle.findIndex((x) => x.feld === g.feld) === n)
      .slice(0, 3)
  });
  return {
    ...ergebnis(rang[0]),
    weitere: rang.slice(1, 1 + WEITERE).map(ergebnis),
    knapp: rang.length > 1 && max - rang[1].z < KNAPPER_VORSPRUNG
  };
}
