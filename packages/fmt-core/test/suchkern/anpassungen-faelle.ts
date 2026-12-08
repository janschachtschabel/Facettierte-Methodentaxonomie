/**
 * Fälle der Teilgruppenprüfung (Adapter anpassungen.ts) als Tabelle: anpassungen.test.ts prüft sie einzeln, das
 * Messskript scripts/fmt4/vergleich-engines.mts nimmt ihre Antworten vor und nach der Ablösung von data/fmt3 auf.
 * Kein Testcode (kein describe/it), damit das Skript die Datei laden kann.
 */
import { teilgruppenAntworten, type FmtData, type MethodAdjustmentGroup, type Baustein } from '../../src/index.js';
import { baueDifferenzierungspruefungFuerPlan, type PlanPhase, type PlanPruefung, type PlanTeilgruppe } from '../../src/suchkern/anpassungen.js';
import type { DiffBeleg } from '../../src/suchkern/differenzierung.js';
import type { SuchkernData, Methode3 } from '../../src/suchkern/typen.js';

export const G = {
  bewegung: { id: 'bewegung', label: 'Kann sich nicht frei bewegen', selectedValues: { 'foerderbedarf-koerperlich': 'foerderbedarf-koerperlich-deutlich' }, anzahl: 2 },
  ohneBewegung: { id: 'ohne-bewegung', label: 'Ohne Bewegung', ohneBewegung: true, anzahl: 2 },
  ohneBewegung2: { id: 'ohne-bewegung-2', label: 'Ohne Bewegung (zweite Gruppe)', ohneBewegung: true, anzahl: 2 },
  lesen: { id: 'lesen', label: 'Kann nicht lesen', ohneSchrift: ['lesen'], anzahl: 3 },
  sehen: { id: 'sehen', label: 'Sehbeeinträchtigung', selectedValues: { 'foerderbedarf-sehen': 'foerderbedarf-sehen-deutlich' }, anzahl: 1 },
  hoeren: { id: 'hoeren', label: 'Hörbeeinträchtigung', selectedValues: { 'foerderbedarf-hoeren': 'foerderbedarf-hoeren-beeintraechtigung' }, anzahl: 2 },
  vorwissen: { id: 'vorwissen', label: 'Geringes Vorwissen', selectedValues: { vorwissen: 'vorwissen-gering' }, anzahl: 5 }
} satisfies Record<string, PlanTeilgruppe>;

export interface Lauf {
  gruppen: PlanTeilgruppe[];
  handlungen?: string[];
  anzahl?: number;
  lehrende?: number;
  zustimmungen?: Set<string>;
  beleg?: (a: { id: string }, standard: DiffBeleg) => DiffBeleg;
  tabelle?: SuchkernData['regeln']['teilgruppenBedarf'];
  /** Replace the helps of every 'hilfe' answer by these entries of the table (to test one help on its own). */
  nurHilfen?: string[];
}

export interface TeilgruppenKontext {
  D: Pick<FmtData, 'bausteine' | 'teilgruppen' | 'regeln' | 'schemes'>;
  F3: Pick<SuchkernData, 'regeln' | 'uiTexte' | 'vokabulare' | 'methoden'>;
}

const MAIN: MethodAdjustmentGroup = { id: 'alle', label: 'Alle', isMain: true };

/** Ein Plan mit einer Phase (Erarbeitung, 20 Minuten) mit der Methode `kennung`, geprüft wie in der App. */
export function pruefeTeilgruppen(k: TeilgruppenKontext, kennung: string, lauf: Lauf): PlanPruefung {
  const { D, F3 } = k;
  const B = new Map<string, Baustein>(D.bausteine.map((b) => [b.kennung, b]));
  const M3 = new Map<string, Methode3>(F3.methoden.map((m) => [m.kennung, m]));
  const block = B.get(kennung);
  if (!block) throw new Error(`Baustein ${kennung} fehlt`);
  const T = F3.regeln.teilgruppenBedarf;
  const R = { teilgruppen: D.teilgruppen, regeln: D.regeln, schemes: D.schemes };
  const phasen: PlanPhase[] = [{ key: 's1', label: 'Erarbeitung', block, durationMin: 20 }];
  const alle = teilgruppenAntworten(D.bausteine, phasen, [MAIN, ...lauf.gruppen], lauf.lehrende ? { lehrende: lauf.lehrende } : {}, R);
  const nur = lauf.nurHilfen;
  const antworten = nur
    ? alle.map((a) => (a.antwort === 'hilfe' ? { ...a, hilfen: nur.map((id) => ({ id, name: T.hilfen.eintraege[id].name, abbau: '' })) } : a))
    : alle;
  return baueDifferenzierungspruefungFuerPlan({
    tabelle: lauf.tabelle ?? T,
    uiTexte: F3.uiTexte,
    vokabulare: F3.vokabulare,
    regelsatz: D.teilgruppen,
    anzahl: 'anzahl' in lauf ? lauf.anzahl : 24,
    handlungen: lauf.handlungen,
    teilgruppen: lauf.gruppen,
    phasen,
    antworten,
    methode3: (x) => M3.get(x),
    baustein: (x) => B.get(x),
    lehrende: lauf.lehrende,
    zustimmungen: lauf.zustimmungen,
    beleg: lauf.beleg
  });
}

const { anzahl: _anzahl, ...bewegungOhneAnzahl } = G.bewegung;

/** Die Läufe aus anpassungen.test.ts, die nur aus Daten bestehen (ohne Beleg- oder Tabellenersatz). */
export const TEILGRUPPEN_FAELLE: { id: string; kennung: string; lauf: Lauf }[] = [
  { id: 'schreiben-ersatz-vorschlag', kennung: 'ki-simulationsdialog', lauf: { gruppen: [{ id: 'schreiben', label: 'Kann nicht schreiben', ohneSchrift: ['schreiben'], anzahl: 2 }], handlungen: ['act.create'] } },
  { id: 'lesen-abc-liste', kennung: 'abc-liste', lauf: { gruppen: [G.lesen], handlungen: ['act.explain'] } },
  { id: 'bewegung-gruppenpuzzle', kennung: 'gruppenpuzzle', lauf: { gruppen: [G.bewegung], handlungen: ['act.explain'] } },
  { id: 'ohne-bewegung-gruppenpuzzle', kennung: 'gruppenpuzzle', lauf: { gruppen: [G.ohneBewegung], handlungen: ['act.explain'] } },
  { id: 'lesen-reziprokes-lesen', kennung: 'reziprokes-lesen', lauf: { gruppen: [G.lesen], handlungen: ['act.read'] } },
  { id: 'sehen-lesen-assistiv', kennung: 'reziprokes-lesen', lauf: { gruppen: [G.sehen], handlungen: ['act.read'], nurHilfen: ['lernwerkzeuge-assistiv'] } },
  { id: 'sehen-erklaeren-assistiv', kennung: 'reziprokes-lesen', lauf: { gruppen: [G.sehen], handlungen: ['act.explain'], nurHilfen: ['lernwerkzeuge-assistiv'] } },
  { id: 'hoeren-tps', kennung: 'tps', lauf: { gruppen: [G.hoeren], handlungen: ['act.explain'] } },
  { id: 'ohne-bewegung-sq3r', kennung: 'sq3r-lesemethode', lauf: { gruppen: [G.ohneBewegung], handlungen: ['act.analyse'] } },
  { id: 'hoeren-bewegung-gruppenpuzzle', kennung: 'gruppenpuzzle', lauf: { gruppen: [{ ...G.hoeren, id: 'hoeren-bewegung', ohneBewegung: true }], handlungen: ['act.explain'] } },
  { id: 'vorwissen-erfindungsaufgabe', kennung: 'erfindungsaufgabe', lauf: { gruppen: [G.vorwissen], handlungen: ['act.create'] } },
  { id: 'ohne-anzahl-teilgruppe', kennung: 'gruppenpuzzle', lauf: { gruppen: [bewegungOhneAnzahl], handlungen: ['act.explain'] } },
  { id: 'ohne-anzahl-lerngruppe', kennung: 'gruppenpuzzle', lauf: { gruppen: [G.bewegung], handlungen: ['act.explain'], anzahl: undefined } },
  { id: 'teilgruppe-zu-gross', kennung: 'gruppenpuzzle', lauf: { gruppen: [{ ...G.bewegung, anzahl: 30 }], handlungen: ['act.explain'] } },
  { id: 'ohne-handlung', kennung: 'gruppenpuzzle', lauf: { gruppen: [G.bewegung] } },
  { id: 'kugellager-eine-lehrkraft', kennung: 'kugellager', lauf: { gruppen: [G.ohneBewegung, G.ohneBewegung2], handlungen: ['act.explain'], lehrende: 1 } },
  { id: 'kugellager-zwei-lehrkraefte', kennung: 'kugellager', lauf: { gruppen: [G.ohneBewegung, G.ohneBewegung2], handlungen: ['act.explain'], lehrende: 2 } },
  { id: 'zustimmung', kennung: 'reziprokes-lesen', lauf: { gruppen: [G.sehen], handlungen: ['act.explain'], zustimmungen: new Set(['s1:sehen:lernwerkzeuge-assistiv']) } },
  { id: 'drei-gruppen', kennung: 'gruppenpuzzle', lauf: { gruppen: [G.bewegung, G.vorwissen, G.hoeren], handlungen: ['act.explain'] } }
];
