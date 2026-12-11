/**
 * Ablaufform und Zuteilung (Literaturprüfung 11.12.2026, P15 und P19), regelbasiert abgeleitet und ungeprüft, nur Anzeige.
 *  - Zuteilung bei Differenzierung: wer wählt die Variante (Vokabular choice_holders), aus Modus und Entscheidungsrecht.
 *  - Gruppenbildung (grouping_rules) aus Wörtern in Beschreibung und Schritten.
 *  - Ablaufoperatoren (workflow_operators) aus Wörtern in Schritten und Kernkomponenten; ohne Treffer Sequenz.
 */
import type { Profil } from './typen.js';

export type Zuteilung = 'holder.lehrkraft' | 'holder.lernende' | 'holder.gemeinsam';
export type Gruppenbildung = 'grouping.zufaellig' | 'grouping.heterogen' | 'grouping.homogen' | 'grouping.frei';
export type Ablaufoperator = 'flow.sequence' | 'flow.repeat' | 'flow.any_order' | 'flow.parallel' | 'flow.select';

export const ZUTEILUNG_TEXT: Record<Zuteilung, string> = {
  'holder.lehrkraft': 'Lehrkraft teilt zu',
  'holder.lernende': 'Lernende wählen selbst',
  'holder.gemeinsam': 'Lehrkraft und Lernende gemeinsam'
};
export const GRUPPEN_TEXT: Record<Gruppenbildung, string> = {
  'grouping.zufaellig': 'zufällig',
  'grouping.heterogen': 'gemischt nach einem Merkmal',
  'grouping.homogen': 'ähnlich nach einem Merkmal',
  'grouping.frei': 'frei gewählt'
};
export const OPERATOR_TEXT: Record<Ablaufoperator, string> = {
  'flow.sequence': 'Schritte nacheinander',
  'flow.repeat': 'mit Wiederholungsschleife',
  'flow.any_order': 'Teile in freier Reihenfolge',
  'flow.parallel': 'Teile laufen parallel',
  'flow.select': 'Auswahl unter mehreren Wegen'
};

/** Gegenstand der Differenzierung → Bereich des Entscheidungsrechts. */
const BEREICH: Record<string, string> = { 'diff-inhalt': 'inhalt', 'diff-prozess': 'lernweg', 'diff-produkt': 'lernweg', 'diff-tempo': 'organisation' };
const TRAEGER: Record<string, Zuteilung> = { lehrkraft: 'holder.lehrkraft', lernende: 'holder.lernende', geteilt: 'holder.gemeinsam' };

const aktiv = (p: Profil, f: string) => (p.aussagen ?? []).filter((a) => a.facette === f && (a.stand ?? 'aktiv') === 'aktiv').map((a) => a.wert);

/** Wer die Variante wählt; null ohne Differenzierungsgegenstand. Uniform mit Gegenstand heißt: Lernende wählen selbst. */
export function zuteilung(p: Profil): Zuteilung | null {
  const gegenstand = aktiv(p, 'differentiation.object').map(String);
  if (!gegenstand.length) return null;
  const modus = aktiv(p, 'differentiation.mode').map(String);
  if (modus.includes('uniform') && !modus.some((m) => m === 'makro' || m === 'mikro')) return 'holder.lernende';
  const recht = new Map((aktiv(p, 'decision.authority') as Array<{ bereich?: string; traeger?: string }>).map((r) => [r.bereich, r.traeger]));
  const t = gegenstand.map((g) => TRAEGER[recht.get(BEREICH[g]) ?? ''] ).filter(Boolean) as Zuteilung[];
  if (t.includes('holder.lernende') && !t.includes('holder.lehrkraft')) return 'holder.lernende';
  if (t.includes('holder.gemeinsam') || (t.includes('holder.lernende') && t.includes('holder.lehrkraft'))) return 'holder.gemeinsam';
  return 'holder.lehrkraft';
}

const texte = (p: Profil): string => {
  const b = (p.beschreibung ?? {}) as { kurz?: string; durchfuehrung?: string[] };
  const k = (p.komposition ?? {}) as { schritte?: Array<{ text?: string }>; kernkomponenten?: Array<{ name?: string }> };
  return [b.kurz, ...(b.durchfuehrung ?? []), ...(k.schritte ?? []).map((s) => s.text), ...(k.kernkomponenten ?? []).map((x) => x.name)].filter(Boolean).join(' \n ');
};

const GRUPPEN: Array<[Gruppenbildung, RegExp]> = [
  ['grouping.zufaellig', /zufall|zufäll|losen|ausgelost|abzählen|durchzähl|zugelost/i],
  ['grouping.homogen', /homogen|leistungsgleich|gleiche[ms]? niveau|nach niveau|niveaugruppe/i],
  ['grouping.heterogen', /heterogen|gemischte[n]? gruppe|leistungsgemischt|stark hilft schwach/i],
  ['grouping.frei', /gruppen frei|frei wählbare? (?:gruppe|partner)|partner(?:in)? frei|selbst gewählte[n]? (?:gruppe|partner)|partnerwahl|wählen (?:ihre[n]? )?(?:partner|gruppe)/i]
];
const OPERATOREN: Array<[Ablaufoperator, RegExp]> = [
  // Schleife der Methode selbst; ein einzelner Überarbeitungsschritt oder „statt Wiederholung“ zählt nicht.
  ['flow.repeat', /schleife|iterativ|zyklisch|mehrere runden|runde 2|überarbeitungsrunde|(?:vorgang|zyklus|ablauf|schritte?|runden?)(?:\s+[\wäöüß-]+){0,4}\s+wiederhol|bis zum ende[^|\n]{0,40}wiederhol|abständen wiederhol|tagen[^|\n]{0,20}wiederhol/i],
  ['flow.any_order', /station|beliebige[rn]? reihenfolge|freie[rn]? reihenfolge|reihenfolge (?:selbst|eigenständig|frei)|rotation/i],
  // Parallele Stränge (Sessions, Gruppen, Paare); gleichzeitiges Antworten aller zählt nicht.
  ['flow.parallel', /(?:^|\n)\s*parallele?|parallel(?:e[nr]?)? (?:arbeit|session|gruppe|strä|laufen)|(?:arbeiten|spielen|laufen)(?:\s+[\wäöüß-]+){0,3}\s+parallel/i],
  ['flow.select', /wahlaufgabe|wahlangebot|wählen (?:aus|zwischen)|auswahl (?:aus|zwischen)|pflicht- und wahl/i]
];

/** Gruppenbildung aus dem Text; null ohne Treffer. */
export function gruppenbildung(p: Profil): Gruppenbildung | null {
  const t = texte(p);
  return GRUPPEN.find(([, re]) => re.test(t))?.[0] ?? null;
}

/** Ablaufoperatoren der Methode; ohne besonderen Treffer nur Sequenz. */
export function ablaufoperatoren(p: Profil): Ablaufoperator[] {
  const t = texte(p);
  const treffer = OPERATOREN.filter(([, re]) => re.test(t)).map(([o]) => o);
  return treffer.length ? treffer : ['flow.sequence'];
}
