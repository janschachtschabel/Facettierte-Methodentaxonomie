/**
 * Referenzregeln der Binnendifferenzierung in FMT 3.0 (Stufe 2, Regeln D1–D7 und E50/F50 aus
 * regeln/baukasten_regeln_3.1.json), portiert aus der Python-Referenz baukasten/differenzierung30.py.
 *
 * Zweck: Die App schlägt Anpassungen für Teilgruppen vor; dieses Modul sagt, ausführbar und prüfbar, was eine Anpassung
 * erfüllen muss, bevor die App sie zeigen darf. Je Anpassung und je Teilgruppe gibt es drei getrennte Befunde und eine
 * Zusage nur, wenn alle drei gelten:
 *   1 Zielerhaltung      die verlangte Handlung bleibt erhalten (F50, D6), die Hilfe übernimmt nichts, was Ziel ist (F22)
 *   2 Durchführbarkeit   kein Ressourcen- oder Zeitkonflikt (D5); ein Konflikt setzt die Teilgruppe auf 'zu klären'
 *   3 fachliche Eignung  nur mit geprüftem Beleg; die Angabe 'deckt' der App allein bleibt 'unbelegt'
 *
 * Reine Funktionen ohne Dateizugriff: die Kennungen der Vokabulare (actions, capabilities) werden hineingereicht.
 * Jede Eingabe wird streng geprüft und als Ganzes abgewiesen (fail closed, alle Fehler gesammelt). Meldungen, Statuswerte
 * und Begründungen sind wortgleich mit der Referenz, einschließlich der Python-repr-Formen ('act.x', True, None, [...]).
 * Zusätzlich typfest gegen JSON aus fremder Hand: falsch typisierte Felder führen zu einem Eingabefehler, nie zu einem
 * TypeError; fehlende Felder erhalten die Standardwerte der Referenz (leere Liste).
 * Nichts hier beurteilt Lernwirksamkeit oder Eignung für einzelne Lernende.
 */

import { kuerzeMeldung, MAX_TIEFE, zuTief } from './pythonform.js';

export const E50 = ['zugang', 'unterstuetzung', 'rolle', 'methodenwechsel'] as const;
export type DiffArt = (typeof E50)[number];

export class SuchkernDifferenzierungFehler extends Error {
  constructor(meldung: string) {
    super(kuerzeMeldung(meldung));
    this.name = 'SuchkernDifferenzierungFehler';
  }
}

// ---------------------------------------------------------------- Eingabetypen (JSON-kompatibel)

export interface DiffTeilgruppe {
  id: string;
  anzahl: number;
  bedarf?: string[];
}
export interface DiffUeberlappung {
  teilgruppen: string[];
  anzahl: number;
}
export interface DiffAnfrage {
  anzahl: number;
  handlungen?: string[];
  pruefbezug?: string[];
  teilgruppen?: DiffTeilgruppe[];
  ueberlappungen?: DiffUeberlappung[];
}
export interface DiffVariante {
  variant_id?: string;
  handlungen?: string[];
  braucht?: string[];
}
export interface DiffBeleg {
  review: 'reviewed' | 'unreviewed';
  quelle: string;
}
export interface DiffRessource {
  id: string;
  phase: string;
  von: number;
  bis: number;
}
export interface DiffAnpassung {
  id: string;
  teilgruppe: string;
  art: DiffArt;
  deckt: string;
  mittel?: string;
  uebernimmt?: string[];
  handlung_nachher?: string[] | null;
  zustimmung_lehrkraft?: boolean;
  beleg?: DiffBeleg;
  ressourcen?: DiffRessource[];
}
/** Kapazität je Ressource (ganze Zahl ≥ 0); eine nicht genannte Ressource hat Kapazität 1. */
export type DiffVerfuegbar = Record<string, number>;

// ---------------------------------------------------------------- Ergebnistypen

export type DiffZielwirkung = 'erhalten' | 'verändert' | 'unbekannt';
export type DiffEignung = 'belegt' | 'unbelegt';
export interface DiffAnpassungsbefund {
  art: DiffArt;
  teilgruppe: string;
  deckt: string;
  zulaessig: boolean;
  zielwirkung: DiffZielwirkung;
  durchfuehrbar: boolean;
  fachliche_eignung: DiffEignung;
  gruende: string[];
}
export type DiffBedarfsstatus = 'gedeckt' | 'gedeckt mit Zieländerung (Zustimmung)' | 'offen' | 'nicht gedeckt';
export interface DiffBedarfsbefund {
  vorrang: string | null;
  status: DiffBedarfsstatus;
  hinweise: string[];
  durchfuehrbar: boolean;
  fachliche_eignung: DiffEignung | null;
}
export type DiffStand = 'gestützt' | 'zu klären' | 'nicht gedeckt';
export interface DiffTeilgruppenbefund {
  bedarfe: Record<string, DiffBedarfsbefund>;
  zielerhaltung: boolean;
  durchfuehrbarkeit: 'ok' | 'konflikt' | 'offen';
  fachliche_eignung: DiffEignung | 'nicht nötig';
  zusage: boolean;
  stand: DiffStand;
  gruende: string[];
  hinweis: string | null;
}
export interface DiffRessourcenkonflikt {
  ressource: string;
  phase: string;
  anpassungen: string[];
  kapazitaet: number;
}
export interface DiffErgebnis {
  personen_mit_bedarf: number;
  zaehlung: 'exakt' | 'untere Schranke';
  anpassungen: Record<string, DiffAnpassungsbefund>;
  teilgruppen: Record<string, DiffTeilgruppenbefund>;
  ressourcenkonflikte: DiffRessourcenkonflikt[];
  zusagegrenze: string;
}

export interface Differenzierungspruefung {
  pruefe(anfrage: DiffAnfrage, variante: DiffVariante, anpassungen: DiffAnpassung[], verfuegbar?: DiffVerfuegbar | null): DiffErgebnis;
  /** validiere() der Referenz: strenge Eingabeprüfung ohne Ergebnis; wirft SuchkernDifferenzierungFehler (für Komposition 3.1). */
  validiere(anfrage: unknown, variante: unknown, anpassungen: unknown, verfuegbar?: unknown): void;
  /** pruefe_teilgruppen() der Referenz (D1): Fehlermeldungen als Liste; setzt eine gültige Anfrage voraus. */
  pruefeTeilgruppen(anfrage: unknown): string[];
}

export const ZUSAGEGRENZE =
  'Keine Aussage über Lernwirksamkeit und keine Eignung für einzelne Lernende. Zielerhaltung und ' +
  'Durchführbarkeit werden geprüft; fachliche Eignung gilt nur mit geprüftem Beleg.';

// ---------------------------------------------------------------- Python-Semantik (repr, str, ==, Wahrheitswert, sorted)

type Obj = Record<string, unknown>;
const istObjekt = (x: unknown): x is Obj => typeof x === 'object' && x !== null && !Array.isArray(x);
const hat = (o: Obj, k: string): boolean => Object.prototype.hasOwnProperty.call(o, k) && o[k] !== undefined;
/** dict.get(k, standard) */
const hole = (o: Obj, k: string, standard: unknown = undefined): unknown => (hat(o, k) ? o[k] : standard);

/** Setzt einen Schlüssel ohne Setter von Object.prototype (Kennung '__proto__' bleibt ein gewöhnlicher Schlüssel). */
function setze<T>(o: Record<string, T>, k: string, v: T): void {
  Object.defineProperty(o, k, { value: v, enumerable: true, writable: true, configurable: true });
}

function reprText(s: string): string {
  const quote = s.includes("'") && !s.includes('"') ? '"' : "'";
  let out = quote;
  for (const ch of s) {
    const cp = ch.codePointAt(0)!;
    if (ch === '\\') out += '\\\\';
    else if (ch === quote) out += '\\' + quote;
    else if (ch === '\n') out += '\\n';
    else if (ch === '\r') out += '\\r';
    else if (ch === '\t') out += '\\t';
    else if (cp < 0x20 || cp === 0x7f) out += '\\x' + cp.toString(16).padStart(2, '0');
    else if (cp >= 0x80 && ch !== ' ' && /[\p{C}\p{Zl}\p{Zp}\p{Zs}]/u.test(ch)) {
      // nicht druckbar im Sinne von str.isprintable
      if (cp < 0x100) out += '\\x' + cp.toString(16).padStart(2, '0');
      else if (cp < 0x10000) out += '\\u' + cp.toString(16).padStart(4, '0');
      else out += '\\U' + cp.toString(16).padStart(8, '0');
    } else out += ch;
  }
  return out + quote;
}

function reprZahl(x: number): string {
  if (Number.isInteger(x)) return BigInt(x).toString(); // JSON-Ganzzahl → int-repr
  if (!Number.isFinite(x)) return Number.isNaN(x) ? 'nan' : x > 0 ? 'inf' : '-inf';
  const a = Math.abs(x);
  let s = a < 1e-4 ? x.toExponential() : String(x); // Python wechselt unter 1e-4 in die Exponentialform
  s = s.replace(/e([+-])(\d)$/, 'e$10$2'); // Exponent mindestens zweistellig: 1e-05
  return s;
}

/** repr() der Referenz für JSON-Werte. */
export function pyRepr(x: unknown): string {
  if (x === null || x === undefined) return 'None';
  if (typeof x === 'boolean') return x ? 'True' : 'False';
  if (typeof x === 'number') return reprZahl(x);
  if (typeof x === 'string') return reprText(x);
  if (Array.isArray(x)) return '[' + x.map(pyRepr).join(', ') + ']';
  if (typeof x === 'object') {
    return '{' + Object.entries(x as Obj).map(([k, v]) => `${reprText(k)}: ${pyRepr(v)}`).join(', ') + '}';
  }
  return String(x);
}
/** str() der Referenz: Text unverändert, sonst repr. */
const pyStr = (x: unknown): string => (typeof x === 'string' ? x : pyRepr(x));

/** == der Referenz für JSON-Werte (True == 1, Listen und Dicts tief). */
function pyEq(a: unknown, b: unknown): boolean {
  const n = (v: unknown) => (typeof v === 'boolean' ? Number(v) : v);
  const x = n(a), y = n(b);
  if (x === undefined || x === null) return y === undefined || y === null;
  if (typeof x !== 'object' || typeof y !== 'object' || y === null) return x === y;
  if (Array.isArray(x) || Array.isArray(y)) {
    return Array.isArray(x) && Array.isArray(y) && x.length === y.length && x.every((v, i) => pyEq(v, y[i]));
  }
  const kx = Object.keys(x as Obj), ky = Object.keys(y as Obj);
  return kx.length === ky.length && kx.every((k) => Object.prototype.hasOwnProperty.call(y, k) && pyEq((x as Obj)[k], (y as Obj)[k]));
}

/** Wahrheitswert der Referenz (leere Liste, leeres Dict, 0 und '' sind falsch). */
function pyWahr(x: unknown): boolean {
  if (Array.isArray(x)) return x.length > 0;
  if (istObjekt(x)) return Object.keys(x).length > 0;
  return Boolean(x);
}

/** Vergleich nach Codepoints wie sorted() für str (nicht localeCompare, nicht UTF-16). */
function vergleicheText(a: string, b: string): number {
  let i = 0, j = 0;
  while (i < a.length && j < b.length) {
    const x = a.codePointAt(i)!, y = b.codePointAt(j)!;
    if (x !== y) return x < y ? -1 : 1;
    i += x > 0xffff ? 2 : 1;
    j += y > 0xffff ? 2 : 1;
  }
  return Math.sign(a.length - i - (b.length - j));
}
const sortiert = (xs: Iterable<string>): string[] => [...new Set(xs)].sort(vergleicheText);

/** Elemente, die mehrfach vorkommen, je einmal, nach str sortiert (wie sorted({...}, key=str)). */
function mehrfache(xs: unknown[]): unknown[] {
  // Zählung über Schlüssel statt paarweisem Vergleich (linear). Der Schlüssel folgt == der Referenz:
  // True == 1 und 1.0 == 1 fallen zusammen, Objekte sind unabhängig von der Schlüsselreihenfolge gleich.
  const schluessel = (x: unknown): string => {
    if (typeof x === 'boolean' || typeof x === 'number') return 'n' + Number(x);
    if (typeof x === 'string') return 's' + x;
    if (Array.isArray(x)) return '[' + x.map(schluessel).join('\u0001') + ']';
    if (typeof x === 'object' && x !== null) {
      return '{' + Object.keys(x).sort().map((k) => k + '\u0002' + schluessel((x as Obj)[k])).join('\u0001') + '}';
    }
    return 'N';
  };
  const zahl = new Map<string, number>();
  const ks = xs.map(schluessel);
  for (const k of ks) zahl.set(k, (zahl.get(k) ?? 0) + 1);
  const gemeldet = new Set<string>();
  const doppelt: unknown[] = [];
  xs.forEach((x, i) => {
    if (zahl.get(ks[i])! > 1 && !gemeldet.has(ks[i])) {
      gemeldet.add(ks[i]);
      doppelt.push(x);
    }
  });
  return doppelt.sort((a, b) => vergleicheText(pyStr(a), pyStr(b)));
}

const ganzzahl = (w: unknown, mindestens = 1): w is number => typeof w === 'number' && Number.isInteger(w) && w >= mindestens;
const zahl = (w: unknown): w is number => typeof w === 'number';

/**
 * Hilfsfunktion der Abnahmefälle: jeder Schlüssel von soll muss in ist mit gleichem Wert vorhanden sein (rekursiv);
 * liefert die abweichenden Pfade.
 */
export function teilmenge(ist: unknown, soll: unknown): string[] {
  if (istObjekt(soll)) {
    if (!istObjekt(ist)) return ['$'];
    return Object.entries(soll).flatMap(([k, v]) => teilmenge(hole(ist, k), v).map((p) => (p !== '$' ? `${k}.${p}` : k)));
  }
  return pyEq(ist, soll) ? [] : ['$'];
}

// ---------------------------------------------------------------- Prüfung

interface NTeilgruppe { id: string; anzahl: number; bedarf: string[] }
interface NUeberlappung { teilgruppen: unknown; anzahl: number }
interface NAnpassung {
  id: string;
  teilgruppe: string;
  art: DiffArt;
  deckt: string;
  uebernimmt: string[];
  handlung_nachher: string[] | null;
  zustimmung_lehrkraft: boolean;
  belegt: boolean;
  ressourcen: DiffRessource[];
}
interface Normiert {
  anzahl: number;
  handlungen: string[];
  pruefbezug: string[];
  teilgruppen: NTeilgruppe[];
  ueberlappungen: NUeberlappung[];
  braucht: string[];
  anpassungen: NAnpassung[];
  verfuegbar: Map<string, number>;
}

export function erstelleDifferenzierungspruefung(vokabular: {
  aktionen: Set<string> | string[];
  faehigkeiten: Set<string> | string[];
}): Differenzierungspruefung {
  const akt = new Set(vokabular.aktionen);
  const cap = new Set(vokabular.faehigkeiten);
  const istAkt = (x: unknown) => typeof x === 'string' && akt.has(x);
  const istCap = (x: unknown) => typeof x === 'string' && cap.has(x);
  const istBegriff = (x: unknown) => istAkt(x) || istCap(x);

  /** Strenge Eingabeprüfung wie validiere() der Referenz; liefert die geprüften Daten in fester Form. */
  function validiere(anfrageRoh: unknown, varianteRoh: unknown, anpassungenRoh: unknown, verfuegbarRoh: unknown): Normiert {
    if ([anfrageRoh, varianteRoh, anpassungenRoh, verfuegbarRoh].some((v) => zuTief(v))) {
      throw new SuchkernDifferenzierungFehler(`Eingabe ist tiefer als ${MAX_TIEFE} Ebenen geschachtelt`);
    }
    const f: string[] = [];
    /** Listenfeld mit Standardwert [] wie dict.get(k, []); ein anderer Typ ist ein Eingabefehler. */
    const liste = (o: Obj, k: string, name: string): unknown[] => {
      const v = hole(o, k, []);
      if (Array.isArray(v)) return v;
      f.push(`${name} muss eine Liste sein`);
      return [];
    };

    let anfrage: Obj = {};
    if (istObjekt(anfrageRoh)) anfrage = anfrageRoh;
    else f.push('anfrage muss ein Objekt sein');
    if (!ganzzahl(hole(anfrage, 'anzahl'))) f.push('anzahl muss eine ganze Zahl ≥ 1 sein');
    const handlungen = liste(anfrage, 'handlungen', 'handlungen');
    f.push(...handlungen.filter((x) => !istAkt(x)).map((x) => `unbekannte Handlung ${pyRepr(x)}`));
    const pruefbezug = liste(anfrage, 'pruefbezug', 'pruefbezug');
    f.push(...pruefbezug.filter((x) => !istBegriff(x)).map((x) => `unbekannter Prüfbezug ${pyRepr(x)}`));
    const teilgruppen = liste(anfrage, 'teilgruppen', 'teilgruppen');
    const ids = teilgruppen.filter(istObjekt).map((t) => hole(t, 'id'));
    f.push(...mehrfache(ids).map((i) => `Teilgruppenkennung ${pyRepr(i)} mehrfach`));
    const nTeilgruppen: NTeilgruppe[] = [];
    for (const t of teilgruppen) {
      if (!istObjekt(t)) {
        f.push(`Teilgruppe muss ein Objekt sein: ${pyRepr(t)}`);
        continue;
      }
      const tid = hole(t, 'id');
      if (typeof tid !== 'string' || !tid) f.push(`Teilgruppe ohne Kennung: ${pyRepr(t)}`);
      if (!ganzzahl(hole(t, 'anzahl'))) f.push(`Teilgruppe ${pyStr(tid)}: anzahl muss eine ganze Zahl ≥ 1 sein`);
      const bedarf = liste(t, 'bedarf', `Teilgruppe ${pyStr(tid)}: bedarf`);
      f.push(...bedarf.filter((x) => !istCap(x)).map((x) => `Teilgruppe ${pyStr(tid)}: unbekannter Bedarf ${pyRepr(x)}`));
      nTeilgruppen.push({ id: tid as string, anzahl: hole(t, 'anzahl') as number, bedarf: bedarf as string[] });
    }
    const nUeberlappungen: NUeberlappung[] = [];
    for (const u of liste(anfrage, 'ueberlappungen', 'ueberlappungen')) {
      if (!istObjekt(u)) {
        f.push(`Überlappung muss ein Objekt sein: ${pyRepr(u)}`);
        continue;
      }
      if (!ganzzahl(hole(u, 'anzahl'))) f.push(`Überlappung ${pyStr(hole(u, 'teilgruppen'))}: anzahl muss eine ganze Zahl ≥ 1 sein`);
      nUeberlappungen.push({ teilgruppen: hole(u, 'teilgruppen'), anzahl: hole(u, 'anzahl') as number });
    }

    let variante: Obj = {};
    if (istObjekt(varianteRoh)) variante = varianteRoh;
    else f.push('variante muss ein Objekt sein');
    const vHandlungen = liste(variante, 'handlungen', 'Variante: handlungen');
    f.push(...vHandlungen.filter((x) => !istAkt(x)).map((x) => `Variante: unbekannte Handlung ${pyRepr(x)}`));
    const braucht = liste(variante, 'braucht', 'Variante: braucht');
    f.push(...braucht.filter((x) => !istCap(x)).map((x) => `Variante: unbekannter Bedarf ${pyRepr(x)}`));

    let anpassungen: unknown[] = [];
    if (Array.isArray(anpassungenRoh)) anpassungen = anpassungenRoh;
    else f.push('anpassungen muss eine Liste sein');
    const aids = anpassungen.filter(istObjekt).map((a) => hole(a, 'id'));
    f.push(...mehrfache(aids).map((i) => `Anpassungskennung ${pyRepr(i)} mehrfach`));
    const nAnpassungen: NAnpassung[] = [];
    for (const a of anpassungen) {
      if (!istObjekt(a)) {
        f.push(`Anpassung muss ein Objekt sein: ${pyRepr(a)}`);
        continue;
      }
      const aidRoh = hole(a, 'id');
      const aid = pyStr(aidRoh);
      if (typeof aidRoh !== 'string' || !aidRoh) f.push(`Anpassung ohne Kennung: ${pyRepr(a)}`);
      const art = hole(a, 'art');
      if (!(E50 as readonly unknown[]).includes(art)) f.push(`${aid}: Art muss eine von ${pyRepr(E50)} sein (D3)`);
      if (!ids.some((i) => pyEq(i, hole(a, 'teilgruppe')))) f.push(`${aid}: unbekannte Teilgruppe (D3)`);
      if (!istCap(hole(a, 'deckt'))) f.push(`${aid}: deckt ${pyRepr(hole(a, 'deckt'))} ist kein Bedarf aus dem Vokabular`);
      const uebernimmt = liste(a, 'uebernimmt', `${aid}: uebernimmt`);
      f.push(...uebernimmt.filter((x) => !istBegriff(x)).map((x) => `${aid}: übernimmt unbekannten Begriff ${pyRepr(x)}`));
      const nachher = hole(a, 'handlung_nachher', null);
      if (nachher !== null) {
        if (!Array.isArray(nachher)) f.push(`${aid}: handlung_nachher muss eine Liste oder null sein`);
        else f.push(...nachher.filter((x) => !istAkt(x)).map((x) => `${aid}: unbekannte Handlung ${pyRepr(x)}`));
      }
      // Ein vorhandener Schlüssel mit null ist wie in der Referenz ein Fehler ("x" in a).
      const vorhanden = (k: string) => Object.prototype.hasOwnProperty.call(a, k);
      if (vorhanden('zustimmung_lehrkraft') && typeof a.zustimmung_lehrkraft !== 'boolean') {
        f.push(`${aid}: zustimmung_lehrkraft muss wahr oder falsch sein`);
      }
      const beleg = a.beleg;
      if (vorhanden('beleg') && (!istObjekt(beleg) || !['reviewed', 'unreviewed'].includes(hole(beleg, 'review') as string)
        || typeof hole(beleg, 'review') !== 'string' || !pyWahr(hole(beleg, 'quelle')))) {
        f.push(`${aid}: beleg braucht review (reviewed | unreviewed) und quelle`);
      }
      for (const r of liste(a, 'ressourcen', `${aid}: ressourcen`)) {
        if (!istObjekt(r) || typeof hole(r, 'id') !== 'string' || typeof hole(r, 'phase') !== 'string') {
          f.push(`${aid}: Ressource ohne Kennung oder Phase`);
        } else if (!(zahl(hole(r, 'von')) && zahl(hole(r, 'bis')) && (r.von as number) < (r.bis as number))) {
          f.push(`${aid}: Zeitintervall der Ressource ${pyStr(hole(r, 'id'))} ungültig (von < bis verlangt)`);
        }
      }
      nAnpassungen.push({
        id: aidRoh as string,
        teilgruppe: hole(a, 'teilgruppe') as string,
        art: art as DiffArt,
        deckt: hole(a, 'deckt') as string,
        uebernimmt: uebernimmt as string[],
        handlung_nachher: Array.isArray(nachher) ? (nachher as string[]) : null,
        zustimmung_lehrkraft: a.zustimmung_lehrkraft === true,
        belegt: istObjekt(beleg) && hole(beleg, 'review') === 'reviewed' && pyWahr(hole(beleg, 'quelle')),
        ressourcen: (Array.isArray(hole(a, 'ressourcen')) ? hole(a, 'ressourcen') : []) as DiffRessource[]
      });
    }

    const verfuegbar = new Map<string, number>();
    if (verfuegbarRoh !== undefined && verfuegbarRoh !== null) {
      if (!istObjekt(verfuegbarRoh)) f.push('verfuegbar muss ein Objekt sein');
      else {
        for (const [rid, kap] of Object.entries(verfuegbarRoh)) {
          if (!ganzzahl(kap, 0)) f.push(`verfuegbar ${rid}: Kapazität muss eine ganze Zahl ≥ 0 sein`);
          verfuegbar.set(rid, kap as number);
        }
      }
    }
    if (f.length) throw new SuchkernDifferenzierungFehler(f.join('; '));
    return {
      anzahl: anfrage.anzahl as number,
      handlungen: handlungen as string[],
      pruefbezug: pruefbezug as string[],
      teilgruppen: nTeilgruppen,
      ueberlappungen: nUeberlappungen,
      braucht: braucht as string[],
      anpassungen: nAnpassungen,
      verfuegbar
    };
  }

  /** D2: Lernende mit mindestens einem Bedarf, Überlappungen einmal gezählt (Inklusion–Exklusion über die Paare). */
  function personenMitBedarf(n: Normiert): number {
    const tg = new Map(n.teilgruppen.map((t) => [t.id, t]));
    let summe = n.teilgruppen.reduce((s, t) => s + t.anzahl, 0);
    for (const u of n.ueberlappungen) {
      const paar = u.teilgruppen;
      if (!Array.isArray(paar) || paar.length !== 2 || !paar.every((i) => typeof i === 'string' && tg.has(i))) {
        throw new SuchkernDifferenzierungFehler(`Überlappung ${pyStr(paar)}: genau zwei bekannte Teilgruppen nötig`);
      }
      if (u.anzahl > Math.min(...(paar as string[]).map((i) => tg.get(i)!.anzahl))) {
        throw new SuchkernDifferenzierungFehler(`Überlappung ${pyStr(paar)} größer als eine ihrer Teilgruppen`);
      }
      summe -= u.anzahl;
    }
    return summe;
  }

  /** Exakt, wenn keine Teilgruppe an mehr als einer Überlappung beteiligt ist; sonst untere Schranke. */
  function zaehlungExakt(n: Normiert): boolean {
    const z = new Map<string, number>();
    for (const u of n.ueberlappungen) for (const i of u.teilgruppen as string[]) z.set(i, (z.get(i) ?? 0) + 1);
    return [...z.values()].every((v) => v <= 1);
  }

  /** D1: keine Teilgruppe größer als die Lerngruppe; zusammen nicht mehr Personen mit Bedarf als Lernende. */
  function pruefeTeilgruppen(n: Normiert): string[] {
    const f = n.teilgruppen.filter((t) => t.anzahl > n.anzahl).map((t) => `Teilgruppe ${t.id} größer als die Lerngruppe`);
    if (!f.length && personenMitBedarf(n) > n.anzahl) f.push('Mehr Personen mit Bedarf als Lernende');
    return f;
  }

  /** F50 und D6: 'erhalten' nur, wenn die Teilgruppe jede verlangte Handlung selbst ausführt. */
  function zielwirkung(n: Normiert, a: NAnpassung): [DiffZielwirkung, string] {
    if (a.handlung_nachher === null) return ['unbekannt', 'Was die Teilgruppe nach der Anpassung selbst tut, ist nicht angegeben.'];
    const nachher = new Set(a.handlung_nachher);
    const fehlt = sortiert(n.handlungen.filter((h) => !nachher.has(h)));
    if (fehlt.length) {
      const passiv = a.art === 'rolle';
      return ['verändert', (passiv ? 'Passive oder andere Rolle: ' : '') + `verlangte Handlung ${pyRepr(fehlt)} wird nicht selbst ausgeführt.`];
    }
    return ['erhalten', 'Gleiche Handlung, anderer Zugang oder Hilfe.'];
  }

  /** D4 (F22): nicht zulässig, wenn Lernziel oder Prüfgegenstand übernommen wird. D6: Zieländerung nur mit Zustimmung. */
  function zulaessig(n: Normiert, a: NAnpassung): [boolean, string] {
    const ziel = new Set([...n.handlungen, ...n.pruefbezug]);
    const beides = sortiert(a.uebernimmt.filter((x) => ziel.has(x)));
    if (beides.length) return [false, `Übernimmt ${pyRepr(beides)}, das selbst Lernziel oder Prüfgegenstand ist (F22).`];
    const [wirkung, grund] = zielwirkung(n, a);
    if (wirkung === 'verändert' && !a.zustimmung_lehrkraft) {
      return [false, grund + ' Nur mit ausdrücklicher Zustimmung der Lehrkraft (F50, D6).'];
    }
    return [true, ''];
  }

  /** D5/K3: gleichzeitige Anpassungen nutzen dieselbe Ressource in derselben Phase nicht über ihre Kapazität. */
  function ressourcenkonflikte(n: Normiert): DiffRessourcenkonflikt[] {
    const belegung = n.anpassungen.flatMap((a) => a.ressourcen.map((r) => [a.id, r] as const));
    const konflikte: DiffRessourcenkonflikt[] = [];
    for (const rid of sortiert(belegung.map(([, r]) => r.id))) {
      const nutzungen = belegung.filter(([, r]) => r.id === rid);
      const kap = n.verfuegbar.has(rid) ? n.verfuegbar.get(rid)! : 1;
      const punkte = [...new Set(nutzungen.flatMap(([, r]) => [r.von, r.bis]))].sort((x, y) => x - y);
      for (const phase of sortiert(nutzungen.map(([, r]) => r.phase))) {
        for (const t of punkte) {
          const gleichzeitig = nutzungen
            .filter(([, r]) => r.phase === phase && r.von <= t && t < r.bis)
            .map(([aid]) => aid)
            .sort(vergleicheText);
          if (gleichzeitig.length > kap) {
            const k = { ressource: rid, phase, anpassungen: gleichzeitig, kapazitaet: kap };
            if (!konflikte.some((x) => pyEq(x, k))) konflikte.push(k);
          }
        }
      }
    }
    return konflikte;
  }

  function pruefe(anfrage: DiffAnfrage, variante: DiffVariante, anpassungen: DiffAnpassung[], verfuegbar?: DiffVerfuegbar | null): DiffErgebnis {
    const n = validiere(anfrage, variante, anpassungen, verfuegbar);
    const fehler = pruefeTeilgruppen(n);
    if (fehler.length) throw new SuchkernDifferenzierungFehler(fehler.join('; '));
    const konflikte = ressourcenkonflikte(n);
    const imKonflikt = new Set(konflikte.flatMap((k) => k.anpassungen));
    const jeAnpassung: Record<string, DiffAnpassungsbefund> = {};
    const befund = new Map<string, DiffAnpassungsbefund>();
    for (const a of n.anpassungen) {
      const [ok, grund] = zulaessig(n, a);
      const [wirkung, wgrund] = zielwirkung(n, a);
      const b: DiffAnpassungsbefund = {
        art: a.art,
        teilgruppe: a.teilgruppe,
        deckt: a.deckt,
        zulaessig: ok,
        zielwirkung: wirkung,
        durchfuehrbar: !imKonflikt.has(a.id),
        fachliche_eignung: a.belegt ? 'belegt' : 'unbelegt',
        gruende: [grund, wgrund].filter((g) => g).concat(imKonflikt.has(a.id) ? ['Ressourcenkonflikt mit einer gleichzeitigen Anpassung (D5).'] : [])
      };
      setze(jeAnpassung, a.id, b);
      befund.set(a.id, b);
    }
    const braucht = new Set(n.braucht);
    const jeTeilgruppe: Record<string, DiffTeilgruppenbefund> = {};
    for (const t of n.teilgruppen) {
      const tid = t.id;
      const ergebnis = new Map<string, DiffBedarfsbefund>();
      for (const b of t.bedarf.filter((x) => braucht.has(x))) {
        const kandidaten = n.anpassungen
          .filter((a) => a.teilgruppe === tid && a.deckt === b && befund.get(a.id)!.zulaessig)
          .map((a) => ({ a, schluessel: [E50.indexOf(a.art), befund.get(a.id)!.zielwirkung !== 'erhalten' ? 1 : 0] as const }))
          .sort((x, y) => x.schluessel[0] - y.schluessel[0] || x.schluessel[1] - y.schluessel[1] || vergleicheText(x.a.id, y.a.id))
          .map((x) => x.a);
        const vorrang = kandidaten[0];
        const vb = vorrang ? befund.get(vorrang.id)! : undefined;
        const hinweise: string[] = [];
        if (vorrang && vorrang.art === 'methodenwechsel'
          && n.anpassungen.some((a) => a.teilgruppe === tid && a.deckt === b && a.art !== 'methodenwechsel')) {
          hinweise.push('Methodenwechsel nur, weil keine zulässige Anpassung 1–3 vorliegt.');
        }
        let status: DiffBedarfsstatus;
        if (!vb) status = 'nicht gedeckt';
        else if (vb.zielwirkung === 'erhalten') status = 'gedeckt';
        else if (vb.zielwirkung === 'verändert') status = 'gedeckt mit Zieländerung (Zustimmung)';
        else status = 'offen';
        ergebnis.set(b, {
          vorrang: vorrang ? vorrang.id : null,
          status,
          hinweise,
          durchfuehrbar: vb ? vb.durchfuehrbar : false,
          fachliche_eignung: vb ? vb.fachliche_eignung : null
        });
      }
      const werte = [...ergebnis.values()];
      const leer = werte.length === 0;
      const zielerhaltung = werte.every((e) => e.status === 'gedeckt');
      let durchfuehrbarkeit: 'ok' | 'konflikt' | 'offen';
      if (werte.some((e) => e.vorrang && !e.durchfuehrbar)) durchfuehrbarkeit = 'konflikt';
      else if (werte.every((e) => e.vorrang)) durchfuehrbarkeit = 'ok';
      else durchfuehrbarkeit = 'offen';
      const fach: DiffTeilgruppenbefund['fachliche_eignung'] = leer
        ? 'nicht nötig'
        : werte.every((e) => e.fachliche_eignung === 'belegt') ? 'belegt' : 'unbelegt';
      const zusage = leer ? true : zielerhaltung && durchfuehrbarkeit === 'ok' && (fach === 'belegt' || fach === 'nicht nötig');
      let stand: DiffStand;
      if (zusage) stand = 'gestützt';
      else if (werte.some((e) => e.status === 'nicht gedeckt')) stand = 'nicht gedeckt';
      else stand = 'zu klären';
      const gruende: string[] = [];
      if (!zielerhaltung && !leer) gruende.push('Zielerhaltung nicht für alle Bedarfe gegeben.');
      if (durchfuehrbarkeit === 'konflikt') gruende.push('Ressourcenkonflikt: Durchführbarkeit nicht gegeben (D5).');
      if (fach === 'unbelegt') {
        gruende.push("Fachliche Eignung der Anpassung nicht belegt; die Angabe 'deckt' der App allein reicht nicht.");
      }
      const bedarfe: Record<string, DiffBedarfsbefund> = {};
      for (const [k, v] of ergebnis) setze(bedarfe, k, v);
      setze(jeTeilgruppe, tid, {
        bedarfe,
        zielerhaltung: leer ? true : zielerhaltung,
        durchfuehrbarkeit: leer ? 'ok' : durchfuehrbarkeit,
        fachliche_eignung: fach,
        zusage,
        stand,
        gruende,
        hinweis: zusage ? null : 'Für diese Teilgruppe gibt es keine Zusage (D7).'
      });
    }
    return {
      personen_mit_bedarf: personenMitBedarf(n),
      zaehlung: zaehlungExakt(n) ? 'exakt' : 'untere Schranke',
      anpassungen: jeAnpassung,
      teilgruppen: jeTeilgruppe,
      ressourcenkonflikte: konflikte,
      zusagegrenze: ZUSAGEGRENZE
    };
  }

  return {
    pruefe,
    validiere: (anfrage, variante, anpassungen, verfuegbar) => void validiere(anfrage, variante, anpassungen, verfuegbar),
    pruefeTeilgruppen: (anfrage) => pruefeTeilgruppen(validiere(anfrage, {}, [], null))
  };
}
