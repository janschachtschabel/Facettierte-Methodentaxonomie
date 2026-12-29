/**
 * Ziele und Wünsche der Lehrkraft („Mindestziel“, „Tippkarten“, „ohne Wahlaufgaben“) im Differenzierungsvorschlag
 * (Binnendifferenzierung 2026-12-26). Ob eine Methode passt, eine Hilfe braucht oder getauscht wird, entscheidet weiter die
 * Tabelle in teilgruppen.json; der Wunsch bestimmt nur, welche der vorhandenen Hilfen vorn steht, dazukommt oder entfällt.
 * Welcher Wunsch zu welchem Bedarf und welcher Hilfe gehört, ist eine Setzung der App.
 */
import { DIFF_MATRIX_MEASURES } from './differentiationMatrix.js';
import { leseDifferenzierung, type Differenzierungsform, type GeleseneMerkmale } from './lerngruppe.js';
import type { Hilfe, PhasenAntwort } from './methodAdjustments.js';
import { bedarfeAus, lernendeArbeiten, methodenHilfen, TIPPKARTEN, type Bedarf } from './methodenHilfen.js';
import type { Baustein } from './types.js';

export type Wunsch = 'mindestziel' | Differenzierungsform;

export interface Differenzierungswunsch {
  gewuenscht: Wunsch[];
  ausgeschlossen: Differenzierungsform[];
}

/** So nennt die App einen Wunsch. */
export const WUNSCH_LABEL: Readonly<Record<Wunsch, string>> = {
  mindestziel: 'ein Mindestziel für alle',
  niveaus: 'Aufgaben in mehreren Niveaus',
  hilfen: 'Tipp- oder Hilfekarten',
  sprachhilfen: 'Satzanfänge oder Wortlisten',
  zusatz: 'Zusatzaufgaben',
  umfang: 'weniger Aufgaben',
  zeit: 'mehr Zeit oder eigenes Tempo',
  wahl: 'Wahlaufgaben',
  gruppen: 'Fördergruppen',
  material: 'vereinfachtes Material'
};

/** Was der Text verlangt oder ausschließt; undefined, wenn er dazu nichts sagt. */
export function wunschAusText(text: string, gelesen?: GeleseneMerkmale): Differenzierungswunsch | undefined {
  const a = leseDifferenzierung(text, gelesen);
  const gewuenscht: Wunsch[] = [...(a.ziel?.wert === 'mindestziel' ? ['mindestziel' as const] : []), ...a.formen.map((f) => f.id)];
  const ausgeschlossen = (a.ausgeschlossen ?? []).map((f) => f.id);
  return gewuenscht.length || ausgeschlossen.length ? { gewuenscht, ausgeschlossen } : undefined;
}

/** Hilfen, die einen Wunsch erfüllen: je Methode (`methode:…`) und Maßnahmen der Matrix. */
const HILFEN: Readonly<Record<Wunsch, readonly string[]>> = {
  mindestziel: ['methode:pflichtkern'],
  niveaus: ['komplexitaet-gestuft', 'zielniveau-gestuft'],
  hilfen: ['methode:loesungsbeispiel', 'modifikation-hilfe'],
  sprachhilfen: ['methode:schreibhilfe', 'methode:redemittel', 'methode:wortspeicher', 'sprachliche-unterstuetzung-wortschatz'],
  zusatz: ['methode:weiterfuehrend', 'umfang-erweitert'],
  umfang: ['methode:pflichtkern', 'umfang-reduziert'],
  zeit: ['bearbeitungszeit-langsam', 'bearbeitungszeit-individuell'],
  wahl: ['offenheit-halboffen', 'interessengeleitet-persoenlich'],
  gruppen: ['unterstuetzungsintensitaet-temporaer'],
  material: ['komplexitaet-struktur-einfach', 'authentizitaet-vereinfacht']
};

/** Bei welchem Bedarf ein Wunsch welche Hilfe ergibt; die erste, die es in der Methode gibt, zählt. */
const ZUORDNUNG: Readonly<Record<Wunsch, ReadonlyArray<readonly [readonly Bedarf[], string]>>> = {
  mindestziel: [[['lernen', 'langsam'], 'methode:pflichtkern']],
  niveaus: [[['lernen', 'langsam', 'stark', 'schnell', 'sprache', 'schrift'], 'komplexitaet-gestuft']],
  hilfen: [
    [['lernen'], 'methode:loesungsbeispiel'],
    [['langsam', 'fokus', 'anschauung'], 'modifikation-hilfe']
  ],
  sprachhilfen: [
    [['sprache', 'schrift'], 'methode:schreibhilfe'],
    [['sprache'], 'methode:redemittel'],
    [['sprache'], 'methode:wortspeicher'],
    [['sprache', 'schrift'], 'sprachliche-unterstuetzung-wortschatz']
  ],
  zusatz: [[['schnell', 'stark'], 'methode:weiterfuehrend']],
  umfang: [[['lernen', 'langsam'], 'methode:pflichtkern']],
  zeit: [
    [['langsam', 'schrift', 'sprache', 'lernen', 'koerper', 'sehen'], 'bearbeitungszeit-langsam'],
    [['schnell'], 'bearbeitungszeit-individuell']
  ],
  wahl: [[['motivation', 'stark', 'schnell'], 'offenheit-halboffen']],
  gruppen: [[['lernen', 'langsam', 'sprache', 'fokus'], 'unterstuetzungsintensitaet-temporaer']],
  material: [[['lernen', 'sprache', 'schrift'], 'komplexitaet-struktur-einfach']]
};

/** Ein Wert je Bedarf, mit dem methodenHilfen die zugehörigen Hilfen einer Methode liefert. */
const PROBE = ['denkverarbeitung-langsam', 'denkverarbeitung-schnell', 'vorwissen-gering', 'sprachkompetenz-gering', 'ausdrucksfaehigkeit-eingeschraenkt'];

const MASSNAHMEN = new Map(
  DIFF_MATRIX_MEASURES.flatMap((o) => o.kategorien.flatMap((k) => k.auspraegungen.map((a) => [a.id, { name: a.name, bereich: o.id }] as const)))
);

/** Kennungen der Hilfen, die der Text ausschließt. */
export function ausgeschlosseneHilfen(wunsch?: Differenzierungswunsch): ReadonlySet<string> {
  return new Set((wunsch?.ausgeschlossen ?? []).flatMap((f) => (f === 'hilfen' ? [TIPPKARTEN, 'modifikation-hilfe'] : HILFEN[f])));
}

/** Die Hilfe zu einer Kennung in dieser Methode; undefined, wenn die Methode dafür keinen Platz hat. */
function hilfe(id: string, block: Baustein, abbau: Readonly<Record<string, string>>): Hilfe | undefined {
  if (id.startsWith('methode:')) return methodenHilfen(block, PROBE, block.dauerMin, Infinity).find((h) => h.id === id);
  const m = MASSNAHMEN.get(id);
  return m && lernendeArbeiten(block) ? { id, name: m.name, abbau: abbau[m.bereich] ?? abbau.sonst } : undefined;
}

/** Hilfen auf einer Karte. */
const MAX = 3;

/**
 * Die Antwort für eine Gruppe in einer Phase mit dem Wunsch der Lehrkraft: Die gewünschte Hilfe steht vorn, bei „passt“
 * kommt sie dazu. Ein Methodentausch bleibt; der Wunsch steht dann bei den Hilfen, falls die Methode bleibt.
 */
export function mitWunsch(
  a: PhasenAntwort,
  block: Baustein | undefined,
  werte: Iterable<string>,
  wunsch: Differenzierungswunsch,
  abbau: Readonly<Record<string, string>>
): PhasenAntwort {
  if (!block) return a;
  const bedarf = bedarfeAus(werte);
  const vorhanden = a.antwort === 'tausch' ? a.sonstHilfen ?? [] : a.hilfen;
  const raus = ausgeschlosseneHilfen(wunsch);
  const vorn: Hilfe[] = [];
  const erfuellt: Wunsch[] = [];
  for (const w of wunsch.gewuenscht) {
    const passend = ZUORDNUNG[w].filter(([b, id]) => !raus.has(id) && b.some((x) => bedarf.has(x)));
    if (!passend.length) continue;
    const schonDa = vorhanden.find((h) => HILFEN[w].includes(h.id));
    const h = schonDa ?? passend.map(([, id]) => hilfe(id, block, abbau)).find(Boolean);
    if (!h) continue;
    erfuellt.push(w);
    if (!vorn.some((x) => x.id === h.id)) vorn.push({ ...h, wunsch: true });
  }
  if (!vorn.length) return a;
  const liste = [...vorn, ...vorhanden.filter((h) => !vorn.some((x) => x.id === h.id))].slice(0, Math.max(MAX, vorhanden.length));
  const grund = `${a.grund} Im Text gewünscht: ${erfuellt.map((w) => WUNSCH_LABEL[w]).join(', ')}.`;
  return a.antwort === 'tausch' ? { ...a, grund, sonstHilfen: liste } : { ...a, antwort: 'hilfe', grund, hilfen: liste };
}
