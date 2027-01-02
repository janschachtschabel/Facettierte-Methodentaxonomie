/**
 * Zweiter Plan („Anderer Vorschlag“, 2.1.2027, docs/qualitaet/2027-01-02-schlusszahlen-methodenwahl.md): Eine Kurzanfrage lässt
 * viele Merkmale offen. Hier nimmt die App probeweise einen Wert für ein offenes Merkmal an und zeigt den Plan, an dem sich
 * dadurch am meisten ändert, mit der Annahme als Begründung. Der erste Plan bleibt ohne Annahme.
 *
 * Woher die Werte kommen: data/offene-merkmale.json zählt, welche Werte ein Merkmal hat, wenn die Kurzanfrage es nicht nennt.
 * Je Merkmal kommen die zwei häufigsten in Frage. Gerechnet werden nur die Annahmen, die unter den Kandidaten der Schritte am
 * stärksten unterscheiden (Gewichte der Methodenwerte), höchstens MAX_LAEUFE.
 */
import { merkmalAmElement, stundenwerte, wertAmElement } from './elementgewichte.js';
import { methodenwert } from './methodenwerte.js';
import { planeAblauf } from './planung.js';
import type { FmtData, MatchRequest, MatchResult } from './types.js';
import type { FmtMatcher } from './zuordnung.js';

export interface OffeneMerkmale {
  zweck?: string;
  /** Je Merkmal des Stundenlesers die Häufigkeit seiner Werte unter den Anfragen, die es offen lassen. */
  merkmale: Record<string, { werte: Record<string, number> }>;
}

export interface ZweiterPlan {
  ergebnis: MatchResult;
  /** Das angenommene Merkmal und sein Wert, als Kennung und mit Namen. */
  merkmal: string;
  wert: string;
  merkmalName: string;
  wertName: string;
  /** Zahl der Methoden, die der erste Plan nicht hat. */
  geaendert: number;
}

const MAX_LAEUFE = 10;
const WERTE_JE_MERKMAL = 2;
const KANDIDATEN_JE_SCHRITT = 5;
/** Rahmen der Stunde: Ihn nennt die Anfrage oder die App leitet ihn ab; eine andere Annahme wäre eine andere Stunde. */
const RAHMEN = new Set(['kette', 'bildungsstufe', 'fachbereich', 'fach', 'planungsprofil']);

/** Was die Suche aus den Katalogdaten braucht; das Datenpaket der App genügt. */
type Daten = Pick<FmtData, 'bausteine' | 'methodenwerte' | 'elementwahl' | 'offeneMerkmale'>;
type Ablauf = Extract<MatchResult, { modus: 'ablauf' }>;
const methodenVon = (r: Ablauf) => new Set((r.schritte ?? []).map((s) => s.baustein).filter((k): k is string => Boolean(k)));

/** Streuung des Beitrags einer Annahme unter den ersten Kandidaten jedes Schritts: Wo sie alle gleich hebt, ändert sie nichts. */
function wirkung(data: Daten, r: Ablauf, merkmal: string, wert: string): number {
  const t = data.methodenwerte;
  const zeile = `${merkmal}=${wert}`;
  if (!t?.gewichte[zeile]) return 0;
  const je = new Map(data.bausteine.map((b) => [b.kennung, b]));
  const streuungen = (r.schritte ?? []).flatMap((s) => {
    const k = [...new Set([s.baustein, ...(s.rangfolge ?? [])])].slice(0, KANDIDATEN_JE_SCHRITT).flatMap((x) => (x && je.get(x)) || []);
    if (k.length < 2) return [];
    const beitraege = k.map((b) => methodenwert(t, [zeile], b) - methodenwert(t, [], b));
    const m = beitraege.reduce((x, y) => x + y, 0) / k.length;
    return [Math.sqrt(beitraege.reduce((x, y) => x + (y - m) ** 2, 0) / k.length)];
  });
  return streuungen.length ? streuungen.reduce((x, y) => x + y, 0) / streuungen.length : 0;
}

/**
 * Sucht den zweiten Plan zu `erster` (Ergebnis von planeAblauf für dieselbe `anfrage`). Gibt nach jedem Planungslauf ab, damit
 * eine Oberfläche dazwischen bedienbar bleibt. Der Ablauf bleibt derselbe; null, wenn keine Annahme eine Methode ändert.
 */
export function* sucheZweitenPlan(matcher: FmtMatcher, data: Daten, anfrage: MatchRequest, erster: MatchResult): Generator<void, ZweiterPlan | null> {
  const tafel = data.offeneMerkmale?.merkmale;
  if (!tafel || erster.modus !== 'ablauf' || !erster.kette?.id) return null;
  const gesetzt = stundenwerte({ ...erster.kriterien, ...anfrage, ...anfrage.merkmale }, anfrage.merkmalsverteilung);
  const annahmen = Object.entries(tafel)
    .filter(([k]) => !RAHMEN.has(k) && !Object.hasOwn(gesetzt, merkmalAmElement(k)))
    .flatMap(([merkmal, { werte }]) => {
      const summe = Object.values(werte).reduce((x, y) => x + y, 0);
      return Object.entries(werte)
        .sort((x, y) => y[1] - x[1])
        .slice(0, WERTE_JE_MERKMAL)
        .map(([wert, n]) => ({ merkmal, wert, anteil: n / summe, wirkung: wirkung(data, erster, merkmal, wert) }));
    })
    .filter((x) => x.wirkung > 0)
    .sort((x, y) => y.wirkung - x.wirkung)
    .slice(0, MAX_LAEUFE);

  const jetzt = methodenVon(erster);
  let bester: (ZweiterPlan & { anteil: number }) | null = null;
  for (const { merkmal, wert, anteil } of annahmen) {
    const ergebnis = planeAblauf(matcher, {
      ...anfrage,
      zieltyp: erster.kette.id,
      merkmalsverteilung: { ...anfrage.merkmalsverteilung, [merkmal]: { [wert]: 1 } }
    }).ergebnis;
    if (ergebnis.modus === 'ablauf' && ergebnis.arrangement) {
      const geaendert = [...methodenVon(ergebnis)].filter((k) => !jetzt.has(k)).length;
      if (geaendert > (bester?.geaendert ?? 0) || (bester && geaendert === bester.geaendert && anteil > bester.anteil)) {
        const name = data.elementwahl?.merkmale[merkmalAmElement(merkmal)];
        bester = { ergebnis, merkmal, wert, merkmalName: name?.name ?? merkmal, wertName: name?.werte[wertAmElement(merkmal, wert)] ?? wert, geaendert, anteil };
      }
    }
    yield;
  }
  if (!bester) return null;
  const { anteil: _, ...plan } = bester;
  return plan;
}

/** Wie sucheZweitenPlan, in einem Zug. */
export function zweiterPlan(matcher: FmtMatcher, data: Daten, anfrage: MatchRequest, erster: MatchResult): ZweiterPlan | null {
  const lauf = sucheZweitenPlan(matcher, data, anfrage, erster);
  for (;;) {
    const r = lauf.next();
    if (r.done) return r.value;
  }
}
