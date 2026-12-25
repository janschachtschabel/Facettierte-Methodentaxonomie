/**
 * Methodenwahl aus Merkmalen (2026-12-25, docs/qualitaet/2026-12-25-methodenwahl-aus-merkmalen.md). Eine feste Tabelle
 * (data/methodenwerte.json, trainiert mit scripts/methodenwahl/trainiere.py an ausgewerteten WLO-Unterrichtsbeispielen)
 * enthält ein Gewicht je Paar aus Stundenmerkmal und Methodenmerkmal, z. B. „Sozialform einzeln × Interaktion einzel“.
 * Der Wert einer Methode ist die Summe ihrer Paare und eines Grundgewichts. Jeder Beitrag lässt sich nennen, und auch eine
 * neue Methode bekommt über ihre Merkmale einen Wert.
 */
import { STUNDENMERKMALE, STUNDENMERKMALE_MIN, stundenmerkmaleGesetzt } from './kettenwerte.js';
import type { Baustein } from './types.js';

export interface Methodenwerte {
  version: number;
  hinweis?: string;
  faelle?: number;
  /** Grundgewicht je Methode: wie oft sie in den Beispielen vorkommt, unabhängig von der Stunde. */
  grund: Record<string, number>;
  /** Grundgewicht einer Methode, die beim Training nicht im Katalog stand. */
  grundNeu: number;
  /** Stundenmerkmal „feld=wert“ → Methodenmerkmal „feld=wert“ → Gewicht. */
  gewichte: Record<string, Record<string, number>>;
  /** In welcher Lernphase eine Methode steht, gezählt an den synthetischen Abläufen: Anteile je Lernfunktion. */
  phasen?: {
    basis: Record<string, number>;
    methoden: Record<string, Record<string, number>>;
    /** Zahl der Beobachtungen je Methode; ohne Eintrag stammt die Verteilung nur aus den Lernfunktionen im Katalog. */
    beobachtet?: Record<string, number>;
  };
}

export interface MethodenwertGrund {
  /** Merkmal der Stunde. */
  feld: string;
  wert: string;
  /** Summe der Gewichte, die dieses Merkmal zu der Methode beiträgt. */
  beitrag: number;
  /** Methodenmerkmal „feld=wert“ mit dem größten Anteil daran. */
  methodenmerkmal: string;
}

/** Stundenmerkmale, die die Tabelle kennt; dazu kommt die Kette. */
export const METHODENWERTE_FELDER = [...STUNDENMERKMALE, 'zielart', 'handlung', 'bildungsstufe', 'fachbereich', 'planungsprofil'] as const;

const METHODENFELDER = [
  'lernfunktion', 'interaktion', 'engagement', 'repraesentation', 'weltbezug', 'feedback', 'rolle', 'anleitung', 'aufgabe',
  'fachbereich', 'ansatz', 'kategorie', 'lernzielniveau', 'handlung', 'handlungNeben', 'aufgabentyp'
] as const;

const DAUERSTUFEN = [5, 10, 20, 45];

/** Merkmale einer Methode als „feld=wert“. Training und Laufzeit nutzen diese Funktion. */
export function methodenmerkmaleFuerWerte(b: Baustein): string[] {
  const r = b as unknown as Record<string, unknown>;
  const out: string[] = [];
  for (const k of METHODENFELDER) for (const v of (r[k] as string[] | undefined) || []) out.push(`${k}=${v}`);
  out.push(`reichweite=${b.reichweite}`, `dauer=${DAUERSTUFEN.find((g) => b.dauerMin <= g) ?? 'lang'}`);
  if (r.technik) out.push(`technik=${r.technik}`);
  if (b.spezialisiert) out.push('spezialisiert=ja');
  return out;
}

/** Stundenmerkmale der Anfrage als „feld=wert“, oder null, wenn weniger als drei der sieben Stundenmerkmale gesetzt sind. */
export function stundeFuerWerte(angaben: Record<string, unknown>, kette: string): string[] | null {
  if (stundenmerkmaleGesetzt(angaben) < STUNDENMERKMALE_MIN) return null;
  const out = METHODENWERTE_FELDER.filter((f) => typeof angaben[f] === 'string' && angaben[f]).map((f) => `${f}=${angaben[f]}`);
  return [...out, `kette=${kette}`];
}

/** Wert einer Methode für die Stunde; größer ist passender. */
export function methodenwert(t: Methodenwerte, stunde: readonly string[], b: Baustein): number {
  const mm = methodenmerkmaleFuerWerte(b);
  let s = t.grund[b.kennung] ?? t.grundNeu;
  for (const x of stunde) {
    const zeile = t.gewichte[x];
    if (zeile) for (const m of mm) s += zeile[m] ?? 0;
  }
  return s;
}

/** Wie viel häufiger als im Mittel die Methode in den Lernphasen des Schritts steht (Logarithmus); 0 ohne Angabe. */
export function phasenwert(t: Methodenwerte, funktionen: readonly string[], kennung: string): number {
  const p = t.phasen?.methoden[kennung];
  const bekannt = t.phasen ? funktionen.filter((f) => t.phasen!.basis[f]) : [];
  if (!p || !bekannt.length) return 0;
  const summe = (r: Record<string, number>) => bekannt.reduce((s, f) => s + (r[f] ?? 0), 0);
  return Math.log(Math.max(summe(p), 0.01) / summe(t.phasen!.basis));
}

/** Bis zu `n` Stundenmerkmale, die am stärksten für die Methode sprechen. */
export function methodenwertGruende(t: Methodenwerte, stunde: readonly string[], b: Baustein, n = 3): MethodenwertGrund[] {
  const mm = methodenmerkmaleFuerWerte(b);
  const out: MethodenwertGrund[] = [];
  for (const x of stunde) {
    const zeile = t.gewichte[x];
    if (!zeile) continue;
    const teile = mm.map((m) => ({ m, w: zeile[m] ?? 0 })).sort((a, c) => c.w - a.w);
    const beitrag = teile.reduce((s, y) => s + y.w, 0);
    const i = x.indexOf('=');
    if (beitrag > 0) out.push({ feld: x.slice(0, i), wert: x.slice(i + 1), beitrag, methodenmerkmal: teile[0].m });
  }
  return out.sort((a, c) => c.beitrag - a.beitrag).slice(0, n);
}

/** Kandidaten, die in Rand- und Sicherungsschritten umgeordnet werden; in Hauptschritten sind es alle. */
export const METHODENWERTE_K = 10;

/**
 * Ordnet die ersten k Kandidaten nach der Summe aus ihrem Rang im Ranking und ihrem Rang nach Methodenwert plus Phasenwert. Methoden in
 * `fest` (von der Lehrkraft genannt) behalten ihren Platz.
 */
export function nachMethodenwert<T extends Baustein>(
  t: Methodenwerte,
  stunde: readonly string[],
  funktionen: readonly string[],
  kandidaten: readonly T[],
  k: number,
  fest: ReadonlySet<string> = new Set()
): T[] {
  const kopf = kandidaten.slice(0, k);
  const frei = kopf.filter((b) => !fest.has(b.kennung)).map((b, r) => ({ b, r, w: methodenwert(t, stunde, b) + phasenwert(t, funktionen, b.kennung) }));
  const rang = new Map([...frei].sort((a, c) => c.w - a.w || a.r - c.r).map((x, i) => [x.b.kennung, i]));
  frei.sort((a, c) => a.r + rang.get(a.b.kennung)! - (c.r + rang.get(c.b.kennung)!) || a.r - c.r);
  let j = 0;
  return [...kopf.map((b) => (fest.has(b.kennung) ? b : frei[j++].b)), ...kandidaten.slice(k)];
}
