/**
 * Eingabevertrag FMT 3.0 (regeln/eingabevertrag_3.0.json): geschlossen, typisiert, fail closed.
 * Portierung von `pruefe_struktur` und `pruefe_wert` aus dem Referenzkern kern30.py; die Meldungen sind wörtlich dieselben
 * (Werte in Python-repr). Nichts wird repariert: Eine unzulässige Angabe ist ein Eingabefehler.
 *
 * Eingabeformen:
 * - App/Schema (`eingabe_3.0.schema.json`): `{ id, text?, absicht?, angaben: { kategorie: wert, … } }`; die Reihenfolge der
 *   Schlüssel in `angaben` ist die Reihenfolge der Paare.
 * - Paarform (intern, Goldtests): `angaben: [[kategorie, wert], …]`; nur so lässt sich „Kategorie mehrfach“ ausdrücken.
 *   Sie ist die Form des Referenzkerns (kern30.beantworten nimmt Paare), aber nicht Teil des Schemas: Von außen (REST, MCP)
 *   gilt nur die Objektform; die Paarform nimmt die Prüfung nur mit der Option `paarform: true` an.
 */
import { kuerzeMeldung, MAX_TIEFE, pyGleich, pyIstInt, pyRepr, pyStr, pyTypname, pyVergleich, zuTief } from './pythonform.js';

export interface SuchkernKategorie {
  typ: string;
  werte?: string | string[];
  min?: number;
  max?: number;
  min_elemente?: number;
  muster?: string;
  kraft?: string;
  benoetigt?: string[];
  [weiteres: string]: unknown;
}

export interface SuchkernEingabevertrag {
  version: string;
  absicht: { werte: string[]; standard: string; [weiteres: string]: unknown };
  kategorien: Record<string, SuchkernKategorie>;
  [weiteres: string]: unknown;
}

export type SuchkernPaar = [string, unknown];

/** Eingabe nach Schema (Objektform) oder, nur mit der Option `paarform`, in Paarform. */
export interface SuchkernEingabe {
  id: string;
  text?: string;
  absicht?: string;
  angaben: Record<string, unknown> | SuchkernPaar[];
}

/** Geprüfte Eingabe in Paarform; `absicht` ist die ausdrücklich genannte (oder undefined). */
export interface SuchkernGepruefteEingabe {
  id: string;
  text: string;
  absicht: string;
  paare: SuchkernPaar[];
}

export class SuchkernEingabeFehler extends Error {
  readonly kategorie?: string;
  constructor(meldung: string, kategorie?: string) {
    super(kuerzeMeldung(meldung));
    this.name = 'SuchkernEingabeFehler';
    if (kategorie !== undefined) this.kategorie = kategorie;
  }
}

/** Fehlerobjekt nach `fehler_3.0.schema.json`. Andere Fehler als Eingabefehler werden weitergeworfen. */
export function fehlerAntwort(e: unknown, _eingabe?: unknown): { fehler: 'EingabeFehler'; meldung: string; kategorie?: string } {
  if (!(e instanceof SuchkernEingabeFehler)) throw e;
  return e.kategorie !== undefined ? { fehler: 'EingabeFehler', meldung: e.message, kategorie: e.kategorie } : { fehler: 'EingabeFehler', meldung: e.message };
}

const NULL_ERLAUBT = new Set(['geraete', 'netz']); // ausdrückliches null heißt hier „unbekannt“
const OBERSTE_FELDER = new Set(['id', 'text', 'absicht', 'angaben']);
const ID_MUSTER = /^[A-Za-z0-9._:-]{1,80}$/;

const istObjekt = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);

/** Optionen der Eingabeprüfung. */
export interface SuchkernPruefOptionen {
  /** Paarform `angaben: [[kategorie, wert], …]` zulassen (intern, Goldtests); ohne sie gilt nur die Objektform des Schemas. */
  paarform?: boolean;
  /**
   * Antwort nennt auf oberster Ebene `vorlaeufig_verletzt`: je Methode die Merkmale harter Pflichten, die mit den
   * ungeprüften Daten vorläufig nicht erfüllt wären (Musterszenarien 2026-12-03, M3). Ändert weder Klasse noch Rang.
   */
  vorlaeufig?: boolean;
}

/** Vorprüfung nach dem Eingabeschema (oberste Ebene) und Umformung in Paare. */
function formPruefen(eingabe: unknown, optionen: SuchkernPruefOptionen): { id: string; text: string; absicht: unknown; absichtGenannt: boolean; paare: SuchkernPaar[] } {
  if (!istObjekt(eingabe)) throw new SuchkernEingabeFehler('Eingabe: Anfrage muss ein Objekt sein');
  const id = eingabe.id;
  if (typeof id !== 'string' || !ID_MUSTER.test(id)) throw new SuchkernEingabeFehler('Eingabe: id fehlt oder ist ungültig', 'id');
  const fremd = Object.keys(eingabe).filter((k) => !OBERSTE_FELDER.has(k)).sort(pyVergleich);
  if (fremd.length) throw new SuchkernEingabeFehler(`${id}: unbekannte Felder ${pyRepr(fremd)}; der Vertrag ist geschlossen`);
  if ('text' in eingabe && eingabe.text !== undefined && (typeof eingabe.text !== 'string' || eingabe.text.length > 4000)) {
    throw new SuchkernEingabeFehler(`${id}: text muss eine Zeichenkette mit höchstens 4000 Zeichen sein`, 'text');
  }
  if (!('angaben' in eingabe) || eingabe.angaben === undefined) throw new SuchkernEingabeFehler(`${id}: angaben fehlt`);
  const angaben = eingabe.angaben;
  let paare: SuchkernPaar[];
  if (Array.isArray(angaben) && optionen.paarform === true) {
    paare = angaben.map((p, i) => {
      if (!Array.isArray(p) || p.length !== 2 || typeof p[0] !== 'string') {
        throw new SuchkernEingabeFehler(`${id}: angaben[${i}] ist kein Paar [kategorie, wert]`);
      }
      return [p[0], p[1]] as SuchkernPaar;
    });
  } else if (istObjekt(angaben)) {
    paare = Object.entries(angaben);
  } else {
    throw new SuchkernEingabeFehler(`${id}: angaben muss ein Objekt sein`);
  }
  if (!paare.length) throw new SuchkernEingabeFehler(`${id}: angaben enthält keine Angabe`);
  const absichtGenannt = 'absicht' in eingabe && eingabe.absicht !== undefined;
  return { id, text: typeof eingabe.text === 'string' ? eingabe.text : '', absicht: eingabe.absicht, absichtGenannt, paare };
}

function zahl(sid: string, kategorie: string, w: unknown, lo: number, hi: number): void {
  if (typeof w === 'boolean' || !pyIstInt(w) || !(lo <= Number(w) && Number(w) <= hi)) {
    throw new SuchkernEingabeFehler(`${sid}: ${kategorie} = ${pyRepr(w)} liegt nicht im zulässigen Bereich ${lo}…${hi} (Ganzzahl)`, kategorie);
  }
}

/**
 * Musterprüfung wie im Eingabeschema: verankert am Anfang, `$` nur am Ende des Textes.
 * Bewusste Abweichung von der Referenz: Pythons `$` ließe einen abschließenden Zeilenumbruch durch ("mathe\n").
 */
function pyMatch(muster: string, w: string): boolean {
  const re = new RegExp(muster);
  return re.test(w) && w.search(re) === 0;
}

/** Prüft einen genannten Wert gegen den Vertrag (Referenz `pruefe_wert`). Wirft; repariert nie. */
export function pruefeWert(sid: string, k: string, w: unknown, spec: SuchkernKategorie, aktionen: ReadonlySet<string>): void {
  if (w === null && NULL_ERLAUBT.has(k)) return;
  const typ = spec.typ;
  if (typ === 'aufzaehlung') {
    const werte = spec.werte === 'vokabular:actions' ? aktionen : new Set(spec.werte as string[]);
    if (typeof w !== 'string' || !werte.has(w)) throw new SuchkernEingabeFehler(`${sid}: ${k} = ${pyRepr(w)} ist kein zulässiger Wert`, k);
  } else if (typ === 'ganzzahl') {
    zahl(sid, k, w, spec.min!, spec.max!);
  } else if (typ === 'ganzzahl_oder_wert') {
    if (!(typeof w === 'string' && (spec.werte as string[]).includes(w))) zahl(sid, k, w, spec.min!, spec.max!);
  } else if (typ === 'wahrheitswert') {
    if (typeof w !== 'boolean') throw new SuchkernEingabeFehler(`${sid}: ${k} = ${pyRepr(w)} ist kein Wahrheitswert`, k);
  } else if (typ === 'menge') {
    if (!Array.isArray(w)) throw new SuchkernEingabeFehler(`${sid}: ${k} muss eine Menge sein, nicht ${pyTypname(w)}`, k);
    const erlaubt = spec.werte as string[];
    const doppelt = new Set(w.map((e) => (typeof e === 'string' ? 's:' + e : 'x:' + JSON.stringify(e)))).size !== w.length;
    if (w.length < (spec.min_elemente ?? 0) || doppelt || w.some((e) => typeof e !== 'string' || !erlaubt.includes(e))) {
      throw new SuchkernEingabeFehler(`${sid}: ${k} = ${pyRepr(w)} enthält unzulässige, doppelte oder zu wenige Elemente`, k);
    }
  } else if (typ === 'kennung') {
    if (typeof w !== 'string' || !pyMatch(spec.muster!, w)) throw new SuchkernEingabeFehler(`${sid}: ${k} = ${pyRepr(w)} entspricht nicht dem Muster`, k);
  } else {
    throw new SuchkernEingabeFehler(`${sid}: Vertragstyp ${typ} unbekannt`, k);
  }
}

/** Strukturregeln (Referenz `pruefe_struktur`): geschlossene Kategorien, jede einmal, Abhängigkeiten, Widersprüche, Absicht. */
export function pruefeStruktur(sid: string, paare: SuchkernPaar[], absicht: unknown, vertrag: SuchkernEingabevertrag): void {
  const absichten = vertrag.absicht.werte;
  if (typeof absicht !== 'string' || !absichten.includes(absicht)) {
    throw new SuchkernEingabeFehler(`${sid}: Arbeitsabsicht ${pyRepr(absicht)} unbekannt (zulässig: ${pyRepr([...absichten].sort(pyVergleich))})`, 'absicht');
  }
  const kategorien = vertrag.kategorien;
  const unbekannt = [...new Set(paare.map(([k]) => k))].filter((k) => !Object.prototype.hasOwnProperty.call(kategorien, k)).sort(pyVergleich);
  if (unbekannt.length) throw new SuchkernEingabeFehler(`${sid}: unbekannte Kategorien ${pyRepr(unbekannt)}; der Vertrag ist geschlossen`);
  const gesehen = new Map<string, unknown>();
  for (const [k, w] of paare) {
    if (gesehen.has(k)) {
      throw new SuchkernEingabeFehler(`${sid}: Kategorie ${k} mehrfach angegeben; mehrere Lernhandlungen über handlung2 oder handlung_zuhause`, k);
    }
    gesehen.set(k, w);
  }
  for (const [k, spec] of Object.entries(kategorien)) {
    for (const b of spec.benoetigt ?? []) {
      if (gesehen.has(k) && !gesehen.has(b)) throw new SuchkernEingabeFehler(`${sid}: ${k} verlangt ${b}`, k);
    }
  }
  if (gesehen.has('handlung2') && pyGleich(gesehen.get('handlung2'), gesehen.has('handlung') ? gesehen.get('handlung') : null)) {
    throw new SuchkernEingabeFehler(`${sid}: handlung2 wiederholt handlung`, 'handlung2');
  }
  const n = gesehen.get('anzahl');
  for (const k of ['teilgruppe_bewegung', 'teilgruppe_hoeren']) {
    const t = gesehen.get(k);
    if (gesehen.has(k) && pyIstInt(n) && pyIstInt(t) && Number(t) > Number(n)) {
      throw new SuchkernEingabeFehler(`${sid}: Teilgruppe ${k} = ${pyStr(t)} größer als die Lerngruppe (${pyStr(n)})`, k);
    }
  }
}

/**
 * Vollständige Prüfung einer Eingabe gegen den geschlossenen Vertrag: Form (Schema, oberste Ebene), Struktur, Werte.
 * Liefert die Paare in genannter Reihenfolge; wirft `SuchkernEingabeFehler`.
 */
export function pruefeEingabe(
  eingabe: unknown,
  vertrag: SuchkernEingabevertrag,
  aktionen: ReadonlySet<string>,
  optionen: SuchkernPruefOptionen = {}
): SuchkernGepruefteEingabe {
  if (zuTief(eingabe)) throw new SuchkernEingabeFehler(`Eingabe ist tiefer als ${MAX_TIEFE} Ebenen geschachtelt; der Vertrag kennt nur einfache Werte und flache Listen`);
  const form = formPruefen(eingabe, optionen);
  const absicht = form.absichtGenannt ? form.absicht : vertrag.absicht.standard;
  pruefeStruktur(form.id, form.paare, absicht, vertrag);
  for (const [k, w] of form.paare) pruefeWert(form.id, k, w, vertrag.kategorien[k], aktionen);
  return { id: form.id, text: form.text, absicht: absicht as string, paare: form.paare };
}
