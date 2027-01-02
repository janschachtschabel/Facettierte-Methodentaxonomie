/**
 * Gelerntes Methodenmodell (Kettenfix 2026-12-17): bedingtes Logit je Kettenschritt über die Facetten einer Methode
 * und ihre Passung zum Schritt (Lernhandlung, Aufgabentyp, Lernfunktion). Trainiert am Methoden-Gold
 * (evaluation/method-selection/gold) mit scripts/modell-messung/methoden_parameter.py --modell=data/methodenmodell.json.
 *
 * Die Merkmale hier müssen denen in methoden_parameter.py (Funktion merkmale) genau entsprechen.
 */
import type { Baustein } from './types.js';

export interface Methodenmodell {
  version: number;
  gewichte: Record<string, number>;
}

/** Schrittangaben, die das Modell liest (Teil eines Kettenschritts). */
export interface ModellSchritt {
  handlung?: readonly string[];
  aufgabentyp?: readonly string[];
  funktion?: readonly string[];
}

const LISTEN = [
  'lernfunktion', 'interaktion', 'engagement', 'repraesentation', 'weltbezug', 'feedback', 'sequenz', 'rolle',
  'anleitung', 'aufgabe', 'fachbereich', 'ansatz', 'kategorie', 'raumzeit', 'lernzielniveau', 'schrittklasse',
] as const;
const EINZEL = ['technik', 'status', 'reichweite'] as const;

const stufe = (v: number, grenzen: number[]): string => {
  for (const g of grenzen) if (v <= g) return `≤${g}`;
  return `>${grenzen[grenzen.length - 1]}`;
};
const py = (b: boolean) => (b ? 'True' : 'False');

/** Merkmale einer Methode in einem Kettenschritt, als „merkmal=wert“. */
export function methodenMerkmale(b: Baustein, schritt: ModellSchritt): string[] {
  const r = b as unknown as Record<string, unknown>;
  const f: string[] = [];
  for (const k of LISTEN) for (const v of (r[k] as string[] | undefined) || []) f.push(`${k}=${v}`);
  for (const k of EINZEL) if (r[k]) f.push(`${k}=${r[k]}`);
  for (const [k, v] of Object.entries(b.steuerung || {})) f.push(`steuerung.${k}=${v}`);
  const grade = (b.evidenz || []).map((e) => (e as { grad?: string }).grad).filter((g): g is string => !!g).sort();
  f.push('evidenz=' + (grade[0] ?? 'keine'));
  f.push('dauerMin=' + stufe((b.dauerMinKatalog ?? b.dauerMin) || 0, [5, 10, 20, 45]));
  f.push('vorbereitung=' + stufe(b.vorbereitungMin || 0, [0, 15, 45]));
  f.push('internet=' + py(!!b.internet));
  f.push('spezialisiert=' + py(!!b.spezialisiert));
  const sh = new Set(schritt.handlung || []);
  const sa = new Set(schritt.aufgabentyp || []);
  const h = b.handlung || [];
  const neben = b.handlungNeben || [];
  f.push(
    'passt:handlung=' +
      (h.some((x) => sh.has(x)) ? 'kern' : neben.some((x) => sh.has(x)) ? 'neben' : sh.size && h.length ? 'fremd' : '?')
  );
  const at = b.aufgabentyp || [];
  f.push('passt:aufgabentyp=' + (at.some((x) => sa.has(x)) ? 'ja' : sa.size && at.length ? 'nein' : '?'));
  f.push('passt:funktion1=' + py((schritt.funktion || []).includes((b.lernfunktion || [''])[0] ?? '')));
  return f;
}

export function methodenScore(modell: Methodenmodell, b: Baustein, schritt: ModellSchritt): number {
  let s = 0;
  for (const m of methodenMerkmale(b, schritt)) s += modell.gewichte[m] ?? 0;
  return s;
}

/**
 * Ordnet die ersten k Kandidaten nach Rangsumme: Rang der Engine + gewicht × Rang im Modell. Der Rest bleibt, wie er ist.
 */
export function modellUmordnen<T extends Baustein>(
  modell: Methodenmodell,
  schritt: ModellSchritt,
  kandidaten: readonly T[],
  k = 10,
  gewicht = 1
): T[] {
  const kopf = kandidaten.slice(0, k).map((b, r) => ({ b, r, s: methodenScore(modell, b, schritt) }));
  const mRang = new Map([...kopf].sort((a, c) => c.s - a.s).map((x, i) => [x.b.kennung, i]));
  kopf.sort((a, c) => a.r + gewicht * mRang.get(a.b.kennung)! - (c.r + gewicht * mRang.get(c.b.kennung)!) || a.r - c.r);
  return [...kopf.map((x) => x.b), ...kandidaten.slice(k)];
}
