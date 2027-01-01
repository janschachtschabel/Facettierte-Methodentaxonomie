/**
 * Schrittwerte der Methodenwahl (2027-01-01): eine feste Tabelle, gelernt an Lehrlisten über den ganzen Katalog. Für 3.000
 * künstliche Trainingsabläufe nannte ein Sprachmodell einmalig je Schritt bis zu fünf gut passende Methoden; daraus sind die
 * Gewichte gelernt (scripts/methodenwahl/schrittwahl/lernen_lehrlisten.py). Zur Laufzeit rechnet nur diese Tabelle.
 *
 * Wert = β · Stundenwert + γ · Phasenwert + Grundgewicht der Methode + Σ Gewicht der Zeile × Wert der Zeile für die Methode.
 * Eine Zeile ist ein Merkmal des Schritts („rolle=haupt“) oder der Stunde („S:fach=…“, „E:…“ für Elementangaben).
 * Die Gewichte sind Merkmal × Merkmal der Methode gelernt und hier je Methode zusammengezählt
 * (scripts/methodenwahl/schrittwahl/schrittwerte_bauen.mts). Rechenweise: evaluation/methodenwahl/schrittwahl/lehrdaten/RECHENWEISE.md.
 */
import { methodenmerkmaleFuerWerte, type StundenEintrag } from './methodenwerte.js';
import type { Baustein } from './types.js';
import { stelleImPlan } from './phasenteil.js';
import type { Stundenwerte } from './elementgewichte.js';

export interface Schrittwerte {
  version: number;
  variante: string;
  hinweis?: string;
  beta: number;
  gamma: number;
  /** Die Zahlen in `grund` und `zeilen` sind ganze Zahlen; geteilt durch diesen Wert ergeben sie das Gewicht. */
  teiler: number;
  /** Reihenfolge der Methoden in `grund` und in jeder Zeile. */
  methoden: string[];
  grund: number[];
  /** Zeile (Merkmal des Schritts oder der Stunde) → Wert je Methode. */
  zeilen: Record<string, number[]>;
}

export type Zeile = readonly [string, number];

const DAUERBAENDER = [5, 10, 20, 45];
const dauerband = (min: number | undefined) =>
  min == null ? 'unbekannt' : (DAUERBAENDER.find((g) => min <= g) == null ? 'lang' : `bis${DAUERBAENDER.find((g) => min <= g)}`);

/**
 * Zeilen eines Schritts mit ihrem Gewicht; jeder Wert eines Feldes zählt ganz. Stundenmerkmale tragen „S:“, Elementangaben „E:“:
 * Kette, Rolle und Wissensart gibt es an Schritt und Stunde, und beide sind getrennt gelernt.
 */
export function schrittZeilen(
  step: { funktion: readonly string[]; ziel?: string; rolle?: string; aufgabentyp?: readonly string[]; wissensart?: readonly string[] },
  lage: { kette: string; index: number; anzahl: number; zeit?: number; stunde: readonly StundenEintrag[]; elemente: Stundenwerte }
): Zeile[] {
  const out: Zeile[] = step.funktion.map((f): Zeile => [`funktion=${f}`, 1]);
  if (step.ziel) out.push([`ziel=${step.ziel}`, 1]);
  if (step.rolle) out.push([`rolle=${step.rolle}`, 1]);
  out.push([`kette=${lage.kette}`, 1], [`stelle=${stelleImPlan(lage.index, lage.anzahl)}`, 1], [`dauer=${dauerband(lage.zeit)}`, 1]);
  for (const x of step.aufgabentyp ?? []) out.push([`aufgabentyp=${x}`, 1]);
  for (const x of step.wissensart ?? []) out.push([`wissensart=${x}`, 1]);
  for (const x of lage.stunde) out.push(typeof x === 'string' ? [`S:${x}`, 1] : [`S:${x[0]}`, x[1]]);
  for (const [feld, werte] of Object.entries(lage.elemente)) for (const [w, g] of Object.entries(werte)) out.push([`E:${feld}=${w}`, g]);
  return out;
}

const platzJe = new WeakMap<Schrittwerte, Map<string, number>>();

/**
 * Gewicht des Phasenwerts (wie häufig die Methode in den Lernphasen des Schritts steht) am Schrittwert, als Faktor auf gamma
 * (FMT_PHASENWERT_FAKTOR, Standard 1 = unverändert). Gemessen in evaluation/methodenwahl/schrittwahl/gewichte/g4/.
 */
const PHASENWERT_FAKTOR = Number((typeof process !== 'undefined' && process.env?.FMT_PHASENWERT_FAKTOR) || 1);

/** Wert einer Methode am Schritt; null, wenn die Tabelle die Methode nicht kennt. */
export function schrittwert(t: Schrittwerte, zeilen: readonly Zeile[], kennung: string, stundenwert: number, phasenwert: number): number | null {
  let platz = platzJe.get(t);
  if (!platz) platzJe.set(t, (platz = new Map(t.methoden.map((k, i) => [k, i]))));
  const i = platz.get(kennung);
  if (i == null) return null;
  let s = t.grund[i];
  for (const [x, g] of zeilen) s += g * (t.zeilen[x]?.[i] ?? 0);
  return t.beta * stundenwert + t.gamma * PHASENWERT_FAKTOR * phasenwert + s / t.teiler;
}

/** Gelernte Gewichte Merkmal des Schritts oder der Stunde × Merkmal der Methode (Ausgabe von lernen_lehrlisten.py). */
export interface Schrittgewichte {
  version: number;
  variante: string;
  hinweis?: string;
  beta: number;
  gamma: number;
  grund: Record<string, number>;
  gewichte: Record<string, Record<string, number>>;
}

/** Merkmale einer Methode für die Gewichte: ihre Felder und ihr Elementprofil (Kern „el:“, möglich „el+:“, eher nicht „el-:“). */
export function merkmaleDerMethode(b: Baustein, profile?: Record<string, Record<string, string[]>>): string[] {
  const out = new Set(methodenmerkmaleFuerWerte(b));
  for (const [m, werte] of Object.entries(profile?.[b.kennung] ?? {}))
    for (const w of werte) out.add(w[0] === '+' ? `el+:${m}=${w.slice(1)}` : w[0] === '-' ? `el-:${m}=${w.slice(1)}` : `el:${m}=${w}`);
  return [...out];
}

/** Zählt die Gewichte je Methode zusammen: kleiner und schneller als die Merkmalstabelle. Neue Methoden bekommen so Werte aus ihren Merkmalen. */
export function baueSchrittwerte(g: Schrittgewichte, bausteine: readonly Baustein[], profile?: Record<string, Record<string, string[]>>): Schrittwerte {
  const TEILER = 1000;
  const methoden = bausteine.filter((b) => b.eintragsart !== 'hilfe');
  const merkmale = methoden.map((b) => merkmaleDerMethode(b, profile));
  const zeilen: Schrittwerte['zeilen'] = {};
  for (const [x, w] of Object.entries(g.gewichte))
    zeilen[x] = merkmale.map((fs) => Math.round(fs.reduce((s, f) => s + (w[f] ?? 0), 0) * TEILER));
  return {
    version: g.version,
    variante: g.variante,
    beta: g.beta,
    gamma: g.gamma,
    teiler: TEILER,
    methoden: methoden.map((b) => b.kennung),
    grund: methoden.map((b) => Math.round((g.grund[b.kennung] ?? 0) * TEILER)),
    zeilen
  };
}
