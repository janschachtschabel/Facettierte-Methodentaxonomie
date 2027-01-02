/**
 * Methodenwahl aus Merkmalen (2026-12-25, docs/qualitaet/2026-12-25-methodenwahl-aus-merkmalen.md). Eine feste Tabelle
 * (data/methodenwerte.json, trainiert mit scripts/methodenwahl/trainiere.py an ausgewerteten WLO-Unterrichtsbeispielen)
 * enthält ein Gewicht je Paar aus Stundenmerkmal und Methodenmerkmal, z. B. „Sozialform einzeln × Interaktion einzel“.
 * Der Wert einer Methode ist die Summe ihrer Paare und eines Grundgewichts. Jeder Beitrag lässt sich nennen, und auch eine
 * neue Methode bekommt über ihre Merkmale einen Wert.
 */
import { wertMitPhase, type Phasenteil } from './phasenteil.js';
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
  /** Faktor je Stundenmerkmal (Feld) auf seinen Beitrag (data/merkmalfaktoren.json, G6); ohne Eintrag 1. FMT_MERKMALFAKTOREN=aus schaltet sie ab. */
  merkmalFaktoren?: Record<string, number>;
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
  /** Summe der Gewichte, die dieses Merkmal zu der Methode beiträgt, über dem Mittel aller Methoden. */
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
  out.push(`reichweite=${b.reichweite}`, `dauer=${DAUERSTUFEN.find((g) => (b.dauerMinKatalog ?? b.dauerMin) <= g) ?? 'lang'}`);
  if (r.technik) out.push(`technik=${r.technik}`);
  if (b.spezialisiert) out.push('spezialisiert=ja');
  return out;
}

/** Ein Merkmal der Stunde „feld=wert“; gelesen mit seiner Wahrscheinlichkeit als Gewicht, sonst mit Gewicht 1. */
export type StundenEintrag = string | readonly [string, number];

const eintrag = (x: StundenEintrag): readonly [string, number] => (typeof x === 'string' ? [x, 1] : x);

/**
 * Stundenmerkmale der Anfrage als „feld=wert“, oder null, wenn weniger als drei der sieben Stundenmerkmale gesetzt sind.
 * `weitere`: Merkmale unter den Namen der Elementangaben (elementgewichte.ts, stundenwerte) mit Gewicht; die Felder der
 * Tabelle kommen nur aus den Angaben. `gelesen`: gelesene Verteilung der Stundenmerkmale; sie zählt für die Mindestzahl mit
 * und füllt fehlende Felder der Tabelle mit Gewicht (leer: nur Angaben, wie bisher).
 */
export function stundeFuerWerte(
  angaben: Record<string, unknown>,
  kette: string,
  weitere: Record<string, Record<string, number>> = {},
  gelesen: Record<string, Record<string, number>> = {}
): StundenEintrag[] | null {
  if (stundenmerkmaleGesetzt(angaben, gelesen) < STUNDENMERKMALE_MIN) return null;
  const angegeben = (f: string) => typeof angaben[f] === 'string' && angaben[f];
  const out: StundenEintrag[] = METHODENWERTE_FELDER.filter(angegeben).map((f) => `${f}=${angaben[f]}`);
  // Gelesene Stundenmerkmale (nur auf Wunsch): ein fehlendes Feld zählt mit der Wahrscheinlichkeit jedes gelesenen Werts.
  for (const f of METHODENWERTE_FELDER) {
    if (angegeben(f) || !gelesen[f]) continue;
    for (const [w, g] of Object.entries(gelesen[f])) if (g > 0) out.push(g >= 1 ? `${f}=${w}` : [`${f}=${w}`, g]);
  }
  out.push(`kette=${kette}`);
  const fest = new Set<string>([...METHODENWERTE_FELDER, 'kette']);
  for (const [feld, werte] of Object.entries(weitere)) {
    if (fest.has(feld)) continue;
    for (const [w, g] of Object.entries(werte)) if (g > 0) out.push(g >= 1 ? `${feld}=${w}` : [`${feld}=${w}`, g]);
  }
  return out;
}

/** Gewicht eines Stundenmerkmals „feld=wert“; gilt für den Wert und für die Begründung. */
const faktor = (t: Methodenwerte, merkmal: string) => t.merkmalFaktoren?.[merkmal.slice(0, merkmal.indexOf('='))] ?? 1;

/** Wert einer Methode für die Stunde; größer ist passender. */
export function methodenwert(t: Methodenwerte, stunde: readonly StundenEintrag[], b: Baustein): number {
  const mm = methodenmerkmaleFuerWerte(b);
  let s = t.grund[b.kennung] ?? t.grundNeu;
  for (const x of stunde) {
    const [k, g] = eintrag(x);
    const zeile = t.gewichte[k];
    if (!zeile) continue;
    const f = faktor(t, k) * g;
    for (const m of mm) s += f * (zeile[m] ?? 0);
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

/** Ab diesem Beitrag wird ein Merkmal als Grund genannt; darunter trägt es die Wahl nicht. */
export const METHODENWERT_GRUND_MIN = 0.1;

/** Mittlerer Beitrag jedes Stundenmerkmals über alle `methoden`: So viel hebt es jede Methode, ohne zu unterscheiden. */
export function mittlereBeitraege(t: Methodenwerte, methoden: readonly Baustein[]): Record<string, number> {
  const mm = methoden.map(methodenmerkmaleFuerWerte);
  return Object.fromEntries(
    Object.entries(t.gewichte).map(([x, zeile]) => [x, (faktor(t, x) * mm.reduce((s, m) => s + m.reduce((r, k) => r + (zeile[k] ?? 0), 0), 0)) / (mm.length || 1)])
  );
}

/** Bis zu `n` Stundenmerkmale, die für diese Methode stärker sprechen als für die anderen (`mittel`). */
export function methodenwertGruende(
  t: Methodenwerte,
  stunde: readonly StundenEintrag[],
  b: Baustein,
  mittel: Record<string, number> = {},
  n = 3
): MethodenwertGrund[] {
  const mm = methodenmerkmaleFuerWerte(b);
  const out: MethodenwertGrund[] = [];
  for (const e of stunde) {
    const [x, g] = eintrag(e);
    const zeile = t.gewichte[x];
    if (!zeile) continue;
    const teile = mm.map((m) => ({ m, w: zeile[m] ?? 0 })).sort((a, c) => c.w - a.w);
    const beitrag = g * (faktor(t, x) * teile.reduce((s, y) => s + y.w, 0) - (mittel[x] ?? 0));
    const i = x.indexOf('=');
    if (beitrag > 0) out.push({ feld: x.slice(0, i), wert: x.slice(i + 1), beitrag, methodenmerkmal: teile[0].m });
  }
  return out.sort((a, c) => c.beitrag - a.beitrag).slice(0, n);
}

/** Gelernter Phasenteil mit der Stelle des Schritts (phasenteil.ts). */
export interface PhaseFuerWert {
  teil: Phasenteil;
  stelle: string;
  weitere?: readonly string[];
}

/** Wert einer Methode an einem Schritt: Stundenwert, `zusatz` (Merkmale der Elemente) und Phasenwert. */
export function wertAmSchritt<T extends Baustein>(
  t: Methodenwerte,
  stunde: readonly StundenEintrag[],
  funktionen: readonly string[],
  b: T,
  zusatz: (b: T) => number = () => 0,
  phase?: PhaseFuerWert
): number {
  const stundenwert = methodenwert(t, stunde, b) + zusatz(b);
  const pw = phasenwert(t, funktionen, b.kennung);
  return phase ? wertMitPhase(phase.teil, stundenwert, pw, funktionen, phase.stelle, b, phase.weitere) : stundenwert + pw;
}

/**
 * Ordnet die Kandidaten nach der Summe aus ihrem Rang im Ranking und ihrem Rang nach Methodenwert plus Phasenwert
 * (`art` „rangsumme“) oder nur nach diesem Wert, bei Gleichstand nach dem Ranking (`art` „wert“). Methoden in `fest`
 * behalten ihren Platz.
 */
export function nachMethodenwert<T extends Baustein>(
  t: Methodenwerte,
  stunde: readonly StundenEintrag[],
  funktionen: readonly string[],
  kandidaten: readonly T[],
  fest: ReadonlySet<string> = new Set(),
  /** Weiterer Teil des Werts, etwa aus den Merkmalen der Elemente (elementgewichte.ts). */
  zusatz: (b: T) => number = () => 0,
  art: 'rangsumme' | 'wert' = 'rangsumme',
  /** Gelernter Phasenteil mit der Stelle des Schritts (phasenteil.ts); ohne ihn Stundenwert + Phasenwert wie bisher. */
  phase?: PhaseFuerWert,
  /** Andere Rechnung des Werts am Schritt (schrittwerte.ts); ohne sie wertAmSchritt. */
  wert: (b: T) => number = (b) => wertAmSchritt(t, stunde, funktionen, b, zusatz, phase),
  /** Davon zurückgestellt: kommt hinter alle übrigen, statt den Platz zu behalten (schrittwahl.zurueckHinten). */
  hinten: ReadonlySet<string> = new Set()
): T[] {
  if (hinten.size) {
    const vorn = kandidaten.filter((b) => !hinten.has(b.kennung));
    return [...nachMethodenwert(t, stunde, funktionen, vorn, fest, zusatz, art, phase, wert), ...kandidaten.filter((b) => hinten.has(b.kennung))];
  }
  const frei = kandidaten.filter((b) => !fest.has(b.kennung)).map((b, r) => ({ b, r, w: wert(b) }));
  const rang = new Map([...frei].sort((a, c) => c.w - a.w || a.r - c.r).map((x, i) => [x.b.kennung, i]));
  if (art === 'wert') frei.sort((a, c) => rang.get(a.b.kennung)! - rang.get(c.b.kennung)!);
  else frei.sort((a, c) => a.r + rang.get(a.b.kennung)! - (c.r + rang.get(c.b.kennung)!) || a.r - c.r);
  let j = 0;
  return kandidaten.map((b) => (fest.has(b.kennung) ? b : frei[j++].b));
}
