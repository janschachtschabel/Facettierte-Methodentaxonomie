/**
 * Wertebasierte Kettenwahl (Kettenfix 2026-12-17, Bericht 3.10/3.11). Eine feste Gewichtstabelle (multinomiale logistische
 * Regression, data/kettenwerte.json, trainiert mit scripts/kettenmodell/trainiere_werte.py an blind gelabelten Szenarien)
 * verrechnet Zielart, Lernhandlung und die sieben Stundenmerkmale. Viele, unterschiedlich gewichtete Werte dämpfen eine
 * einzelne Fehlerkennung: Bei falsch gelesener Zielart wählte das Modell noch 70 % akzeptable Ketten, Zielart und Handlung
 * allein 34 %. Jeder Wert trägt einen festen Betrag bei; die tragenden Werte werden als Begründung genannt.
 *
 * Schätzt der Stundenleser dazu selbst je Kette eine Wahrscheinlichkeit, zählen Tabelle und Schätzung gleich viel
 * (Produkt der Wahrscheinlichkeiten). Gemessen 2026-12-25 an 704 Testfällen mit drei Läufen, siehe PROTOKOLL.md.
 */

/** Die sieben Stundenmerkmale (Anfragefelder, Schemas gleichen Namens in data/vocab.json). */
export const STUNDENMERKMALE = ['ausgangspunkt', 'arbeitsgegenstand', 'hauptarbeitsform', 'stundenprodukt', 'stundenfunktion', 'sozialform', 'vorlauf'] as const;

/** Mindestzahl gesetzter Stundenmerkmale, ab der die Tabelle die Kette wählt. */
export const STUNDENMERKMALE_MIN = 3;

/** Mit weniger Stundenmerkmalen zählt die Kettenschätzung des Lesers nur ab dieser Wahrscheinlichkeit. */
export const KETTENSCHAETZUNG_MIN = 0.5;

/** Untergrenzen, damit keine Seite allein eine Kette ausschließt; die Tabelle kennt nicht jede Kette des Katalogs. */
const TABELLE_UNTERGRENZE = 1e-4;
const TABELLE_UNBEKANNT = 1e-3;
const SCHAETZUNG_UNTERGRENZE = 1e-4;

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

export interface WerteWahl {
  kette: string;
  /** Wahrscheinlichkeit der gewählten Kette unter den erlaubten. */
  p: number;
  /** Bis zu drei Werte mit dem größten positiven Beitrag zur gewählten Kette. */
  gruende: WerteGrund[];
  /** Die Kettenschätzung des Stundenlesers hat mitgezählt. */
  mitLeser?: true;
}

/** Merkmale „feld=wert“ der Angaben: Stundenmerkmale, Zielart und beide Lernhandlungen (als handlung). */
function merkmale(angaben: Record<string, unknown>): Array<{ feld: string; wert: string; name: string }> {
  const out: Array<{ feld: string; wert: string; name: string }> = [];
  const nimm = (feld: string, name: string, wert: unknown) => {
    if (typeof wert === 'string' && wert) out.push({ feld, wert, name: `${name}=${wert}` });
  };
  for (const m of STUNDENMERKMALE) nimm(m, m, angaben[m]);
  nimm('zielart', 'zielart', angaben.zielart);
  nimm('handlung', 'handlung', angaben.handlung);
  if (angaben.handlung2 !== angaben.handlung) nimm('handlung2', 'handlung', angaben.handlung2);
  return out;
}

/** Zahl der gesetzten Stundenmerkmale. */
export function stundenmerkmaleGesetzt(angaben: Record<string, unknown>): number {
  return STUNDENMERKMALE.filter((m) => typeof angaben[m] === 'string' && angaben[m]).length;
}

/**
 * Kette aus den Werten, oder null, wenn weniger als drei Stundenmerkmale gesetzt sind oder keine Kette erlaubt ist.
 * @param schaetzung Wahrscheinlichkeit je Kette vom Stundenleser; ohne sie zählt nur die Tabelle.
 * @param erlaubt schließt Ketten aus (z. B. nicht im Katalog); ihre Wahrscheinlichkeit wird unter den übrigen verteilt.
 */
export function werteKette(
  m: Kettenwerte,
  angaben: Record<string, unknown>,
  erlaubt: (id: string) => boolean = () => true,
  schaetzung?: Record<string, number>
): WerteWahl | null {
  const leser = Object.entries(schaetzung ?? {}).filter(([, p]) => typeof p === 'number' && p > 0);
  const sicher = leser.some(([, p]) => p >= KETTENSCHAETZUNG_MIN);
  if (stundenmerkmaleGesetzt(angaben) < STUNDENMERKMALE_MIN && !sicher) return null;
  const ms = merkmale(angaben);
  const z = m.ketten.map((_, i) => ms.reduce((s, x) => s + (m.gewichte[x.name]?.[i] ?? 0), m.achsen[i]));
  const nurTabelle = anteile(z);
  let ketten = m.ketten;
  let punkte = z;
  if (leser.length) {
    const p = new Map(leser);
    const tabelle = new Map(m.ketten.map((k, i) => [k, Math.max(nurTabelle[i], TABELLE_UNTERGRENZE)]));
    ketten = [...new Set([...m.ketten, ...p.keys()])];
    punkte = ketten.map((k) => Math.log(tabelle.get(k) ?? TABELLE_UNBEKANNT) + Math.log(Math.max(p.get(k) ?? 0, SCHAETZUNG_UNTERGRENZE)));
  }
  const idx = ketten.map((_, i) => i).filter((i) => erlaubt(ketten[i]));
  if (!idx.length) return null;
  const e = anteile(idx.map((i) => punkte[i]));
  const best = e.indexOf(Math.max(...e));
  const kette = ketten[idx[best]];
  const spalte = m.ketten.indexOf(kette);
  const gruende = ms
    .map((x) => ({ feld: x.feld, wert: x.wert, beitrag: m.gewichte[x.name]?.[spalte] ?? 0 }))
    .filter((g) => g.beitrag > 0)
    .sort((a, b) => b.beitrag - a.beitrag)
    .slice(0, 3);
  return { kette, p: e[best], gruende, ...(leser.length ? { mitLeser: true as const } : {}) };
}

/** Softmax. */
function anteile(z: number[]): number[] {
  const max = Math.max(...z);
  const e = z.map((x) => Math.exp(x - max));
  const summe = e.reduce((a, b) => a + b, 0);
  return e.map((x) => x / summe);
}
