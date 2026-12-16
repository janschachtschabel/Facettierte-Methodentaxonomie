/**
 * Gelernte Kettenwahl (Kettenfix 2026-12-16). Ein lineares Modell (multinomiale logistische Regression) schätzt aus
 * dem Text, aus dem, was der Leser daraus liest, und aus der Kette der Regeln, welche Funktionskette passt. Trainiert
 * an 761 blind gelabelten Szenarien (300er-Satz und WLO-Pläne, evaluation/kettenfix); das Trainingsskript steht unter
 * scripts/kettenmodell/. Es gilt nur, wo die Kette aus dem Text erschlossen wird, nie gegen eine genannte Kette oder
 * Zielart, und es überstimmt die Regeln nur mit Vorsprung (delta).
 */

export interface Kettenmodell {
  version: string;
  /** Merkmalsnamen in der Reihenfolge der Gewichtsspalten. */
  merkmale: string[];
  /** Ketten-IDs in der Reihenfolge der Gewichtszeilen. */
  klassen: string[];
  /** Gewichte je Klasse und Merkmal, als Zeilen in der Reihenfolge von klassen. */
  gewichte: number[][];
  achsen: number[];
  /** Vorsprung der Modellwahrscheinlichkeit vor der Regelkette, ab dem das Modell die Kette wählt. */
  delta: number;
  /** Gründe der Regelkette, die das Modell überstimmen darf (zielart-signal, ansatz, handlung, standard). */
  schwach?: string[];
  /** Regelketten, bei denen es auch eine vom Leser gelesene Zielart überstimmen darf. */
  leserSchwach?: string[];
  /**
   * Paare „Grund:Regelkette“, die das Modell nie überstimmt, z. B. ansatz:direkte-instruktion: ein genannter
   * Lehrervortrag bleibt direkte Instruktion.
   */
  geschuetzt?: string[];
  /** Kurzbeschreibung von Training und Messung. */
  herkunft?: string;
}

/** Felder des Lesers, die nicht als Merkmal zählen (Rangfolgen, Steuerung, Zahlen mit eigener Stufung). */
const OHNE = new Set(['bevorzugt', 'modus', 'zeitMin', 'gruppe', 'thema', 'einheit', 'zieltyp']);

/** Merkmale eines Szenarios: Regelkette, gelesene Werte, Zeitstufe und Wortanfänge (7 Zeichen, Wörter ab 4 Buchstaben). */
export function kettenMerkmale(text: string, gelesen: Record<string, unknown>, regelKette: string | undefined): Set<string> {
  const f = new Set<string>();
  f.add(`regel=${regelKette ?? 'None'}`);
  for (const [k, v] of Object.entries(gelesen)) {
    if (OHNE.has(k) || v == null) continue;
    for (const x of Array.isArray(v) ? v : [v]) f.add(`${k}=${pyStr(x)}`);
  }
  const z = gelesen.zeitMin;
  if (typeof z === 'number' && z > 0) f.add(`zeit=${z <= 50 ? '<=50' : z <= 100 ? '<=100' : '>100'}`);
  for (const w of text.toLowerCase().match(/[a-zäöüß]{4,}/g) || []) f.add(`w:${w.slice(0, 7)}`);
  return f;
}

/** Werte wie Python sie schreibt (das Training läuft in Python): true → True. */
function pyStr(x: unknown): string {
  if (x === true) return 'True';
  if (x === false) return 'False';
  return String(x);
}

/**
 * Ob das Modell die Regelkette überstimmen darf: nur bei schwachen Gründen. Eine genannte oder aus dem Text gelesene
 * Kette (Projekt, Experiment …), Sport, Übung, Urteilsfach, Praxisraum, Verb und PS-I-Regel bleiben; eine vom Leser
 * gelesene Zielart nur bei den Ketten, bei denen das Modell in der Kreuzvalidierung vorn lag.
 */
export function modellDarf(m: Kettenmodell, grund: string, regelKette: string | undefined): boolean {
  if (regelKette && (m.geschuetzt ?? []).includes(`${grund}:${regelKette}`)) return false;
  if ((m.schwach ?? []).includes(grund)) return true;
  return grund === 'zielart-leser' && !!regelKette && (m.leserSchwach ?? []).includes(regelKette);
}

/** Wahrscheinlichkeit je Kette. */
export function kettenWahrscheinlichkeiten(m: Kettenmodell, merkmale: Set<string>): Map<string, number> {
  const idx = m.merkmale.map((n, i) => (merkmale.has(n) ? i : -1)).filter((i) => i >= 0);
  const z = m.klassen.map((_, c) => idx.reduce((s, i) => s + m.gewichte[c][i], m.achsen[c]));
  const max = Math.max(...z);
  const e = z.map((x) => Math.exp(x - max));
  const sum = e.reduce((a, b) => a + b, 0);
  return new Map(m.klassen.map((k, c) => [k, e[c] / sum]));
}

/**
 * Die Kette des Modells, wenn sie die Regelkette mit Vorsprung delta schlägt; sonst null (die Regel bleibt).
 */
export function modellKette(
  m: Kettenmodell,
  text: string,
  gelesen: Record<string, unknown>,
  regelKette: string | undefined
): { kette: string; p: number; pRegel: number } | null {
  const p = kettenWahrscheinlichkeiten(m, kettenMerkmale(text, gelesen, regelKette));
  let best = '';
  let pb = -1;
  for (const [k, v] of p) if (v > pb) [best, pb] = [k, v];
  const pRegel = regelKette ? p.get(regelKette) ?? 0 : 0;
  if (!best || best === regelKette || pb - pRegel < m.delta) return null;
  return { kette: best, p: pb, pRegel };
}
