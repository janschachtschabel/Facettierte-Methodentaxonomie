/**
 * FMT-Komposition 3.1: Referenzregeln für modulare, verschachtelte und binnendifferenzierte Abläufe (K1–K16),
 * portiert aus der Python-Referenz `baukasten/komposition31.py`. D1–D7 kommen unverändert aus `differenzierung.ts`
 * und werden je Verwendung über die ganze Komposition angewendet.
 *
 * Grundsätze (aus FMT 3.0 übernommen)
 *   fehlend ist nie erfüllt und nie widerlegt            -> "offen"
 *   ungeprüfte Katalogbedingungen verletzen nie          -> "offen"; lokale Angaben der Lehrkraft gelten als festgelegt
 *   Teil-Ganzes läuft über Verwendungen (F46)            -> ein Baustein wird referenziert, nie kopiert
 *   nichts wird still repariert                          -> Eingabefehler
 *
 * Zustandslos und ohne Dateizugriff: die Vokabulare (actions, capabilities, legacy_learning_functions) kommen bei der
 * Konstruktion herein; Plan und Katalog werden nie verändert. Meldungen, Reihenfolgen und Zahlen sind wortgleich mit der
 * Referenz (json.dumps-Form über `pythonJson`). Die Test-Mutationen (MUT) der Referenz gibt es hier nicht.
 * Keine Aussage über Lernwirksamkeit, Materialqualität oder Eignung für einzelne Lernende.
 */
/* eslint-disable @typescript-eslint/no-explicit-any */
import { erstelleDifferenzierungspruefung, SuchkernDifferenzierungFehler, type Differenzierungspruefung } from './differenzierung.js';
import { pyGleich, pyRepr, pyStr, pyVergleich } from './pythonform.js';

/** Eingabefehler der Komposition: dieselbe Klasse wie in D1–D7 (Referenz: Eingabefehler = diff.Eingabefehler). */
export const SuchkernKompositionFehler = SuchkernDifferenzierungFehler;
export type SuchkernKompositionFehler = SuchkernDifferenzierungFehler;
const Fehler = SuchkernDifferenzierungFehler;

export const KOMPOSITION31_VERSION = '3.1.0';
export const MAX_PFADE = 256;
const OPERATOREN = ['flow.sequence', 'flow.parallel', 'flow.choice', 'flow.select', 'flow.any_order', 'flow.repeat'];
const GRANULARITAET = ['activity', 'sequence', 'programme'];
const ENTSCHEIDET = ['lehrkraft', 'lernende', 'gemeinsam'];
const KONSTITUTIV_IMMER = new Set(['id', 'version', 'handlungen', 'produziert', 'konsumiert', 'ablauf', 'konstitutiv', 'variante_von']);
const BINDBAR = new Set(['dauer', 'gruppierung', 'ressourcen', 'sozialform', 'material', 'gruppe']);
const BAUSTEINFELDER = new Set(['id', 'version', 'name', 'handlungen', 'braucht', 'gruppe', 'dauer', 'ressourcen', 'konsumiert', 'produziert',
  'gruppierung', 'sozialform', 'material', 'konstitutiv', 'review', 'herkunft', 'granularitaet', 'ablauf', 'variante_von', 'delta']);
const KNOTENFELDER: Record<string, Set<string>> = {
  verwendung: new Set(['baustein', 'version', 'bindung', 'beteiligung', 'lernfunktion', 'belegung', 'phasen']),
  platz: new Set(['name', 'lernfunktion', 'granularitaet', 'pflicht']),
  'flow.sequence': new Set(['kinder']), 'flow.parallel': new Set(['kinder', 'modus', 'zuweisung']),
  'flow.choice': new Set(['kinder', 'entscheidet', 'bedingung']),
  'flow.select': new Set(['kinder', 'min', 'max', 'entscheidet', 'bedingung']),
  'flow.any_order': new Set(['kinder', 'entscheidet']),
  'flow.repeat': new Set(['kinder', 'anzahl', 'entscheidet', 'abstand_tage'])
};
const REGELN = ['zufaellig', 'heterogen', 'homogen', 'frei', 'neu_mischen', 'zurueck_zu'];
export const ZUSAGEGRENZE_KOMPOSITION =
  'Geprüft wird nur der angegebene Umfang. Keine Aussage über Lernwirksamkeit, Qualität von Material und Produkten ' +
  'oder Eignung für einzelne Lernende.';
export const STAND = ['gestützt', 'zu klären', 'nicht gedeckt'];

// ---------------------------------------------------------------- Typen (JSON-kompatibel, bewusst offen)

export type Baustein31 = Record<string, any>;
export type Katalog31 = Record<string, Baustein31>;
export type Plan31 = Record<string, any>;
export interface Befund31 { regel: string; ergebnis: 'erfuellt' | 'offen' | 'konflikt'; ort: string; text: string }
export interface Ergebnis31 {
  regelversion: string;
  status: 'konflikt' | 'bedingt' | 'im geprüften Umfang durchführbar';
  full_plan_validated: boolean;
  befunde: Befund31[];
  teilgruppen: Record<string, { stand: string; verwendungen: { ort: string; stand: string; gruende: string[]; vorrang: string[] }[] }>;
  wege: number;
  wege_vollstaendig: boolean;
  ungepruefte_bausteine: string[];
  ableitung: Record<string, any>;
  zusagegrenze: string;
  /** erster konfliktfreier Weg (sonst der erste): intern für den Export, `oeffentlich` entfernt ihn */
  _erster_pfad?: unknown;
}
export interface Komposition31Daten {
  /** Kennungen aus vokabulare/actions_3.0.json */
  aktionen: Iterable<string>;
  /** Kennungen aus vokabulare/capabilities_3.0.json */
  faehigkeiten: Iterable<string>;
  /** Kennungen aus vokabulare/legacy_learning_functions_3.0.json */
  lernfunktionen: Iterable<string>;
  /** IDs des Facettenregisters (data/fmt4/facetten.json) für `kontext.facette` im Planungsauftrag; ohne Liste gilt die Form `bereich.name`. */
  facetten?: Iterable<string>;
}
export interface Komposition31 {
  pruefePlan(plan: Plan31, katalog: Katalog31): Ergebnis31;
  oeffentlich(erg: Ergebnis31): Ergebnis31;
  materialisiere(bid: string, katalog: Katalog31): Baustein31;
  variantenwirkung(bid: string, katalog: Katalog31): 'muster' | 'neues Muster' | 'konstitutive Änderung' | 'variante';
  bausteinAusDatenbank(methode: Record<string, any>): Baustein31;
  bausteineAusDatenbank(db: Record<string, any>): Katalog31;
  exportiere30(plan: Plan31, katalog: Katalog31): Record<string, any>;
  aenderungswirkung(alt: Plan31, neu: Plan31, katalog: Katalog31): Record<string, any>;
  ableitung(wurzel: any, ev: any[]): Record<string, any>;
}

// ---------------------------------------------------------------- Python-Semantik

/** @internal */
export const hatK = (o: any, k: unknown): boolean =>
  typeof o === 'object' && o !== null && !Array.isArray(o) && typeof k === 'string' && Object.prototype.hasOwnProperty.call(o, k);
/** dict.get(k, standard): ein vorhandener Schlüssel mit null liefert null (None). @internal */
export const hole = (o: any, k: string, standard: any = null): any => (hatK(o, k) && o[k] !== undefined ? o[k] : standard);
/** isinstance(x, dict) @internal */
export const istDict = (x: unknown): x is Record<string, any> => typeof x === 'object' && x !== null && !Array.isArray(x) && !(x instanceof Set);
/** Wahrheitswert wie in Python. @internal */
export function wahr(x: unknown): boolean {
  if (Array.isArray(x)) return x.length > 0;
  if (x instanceof Set || x instanceof Map) return x.size > 0;
  if (istDict(x)) return Object.keys(x).length > 0;
  return Boolean(x);
}
/** a or b @internal */
export const oder = <T>(a: any, b: T): any => (wahr(a) ? a : b);
/** _ganzzahl der Referenz @internal */
/**
 * Grenzen der App (keine Regel der Referenz): sie schützen den Server vor Eingaben, die Speicher oder Rechenzeit
 * sprengen (Review PR 2). Die Referenz rechnet jede endliche Zahl; reale Lerngruppen und Wiederholungen liegen weit darunter.
 */
export const KOMPOSITION_GRENZEN = { anzahl: 500, wiederholungen: 50 } as const;

export const ganzzahl = (w: unknown, mindestens = 1): w is number => typeof w === 'number' && Number.isInteger(w) && w >= mindestens;
/** sorted() über Texte @internal */
export const sortiere = (xs: Iterable<string>): string[] => [...xs].sort(pyVergleich);
/** Dict mit beliebigen Schlüsseln (auch '__proto__') @internal */
export const dict = (): Record<string, any> => Object.create(null);
/** -(-a // b) @internal */
export const aufrunden = (a: number, b: number): number => -Math.floor(-a / b);
/** str(x)[:n] in Codepoints @internal */
export const kopf = (s: string, n: number): string => Array.from(s).slice(0, n).join('');
/** Schlüssel einer Menge (set(dict) oder set(list)) @internal */
export const schluessel = (x: unknown): string[] => (Array.isArray(x) ? x : istDict(x) ? Object.keys(x) : typeof x === 'string' ? Array.from(x) : []);
/** Liste aus einem iterierbaren Wert (Liste, Text) @internal */
const liste = (x: unknown): any[] => (Array.isArray(x) ? x : typeof x === 'string' ? Array.from(x) : istDict(x) ? Object.keys(x) : []);
/** Tupelvergleich für sorted() über Listen aus Texten und Zahlen @internal */
export function tupelVergleich(a: readonly unknown[], b: readonly unknown[]): number {
  for (let i = 0; i < Math.min(a.length, b.length); i++) {
    const x = a[i], y = b[i];
    let c = 0;
    if (typeof x === 'number' && typeof y === 'number') c = x < y ? -1 : x > y ? 1 : 0;
    else if (Array.isArray(x) && Array.isArray(y)) c = tupelVergleich(x, y);
    else c = pyVergleich(String(x), String(y));
    if (c) return c;
  }
  return a.length - b.length;
}
const max = (xs: number[]): number => xs.reduce((m, x) => (x > m ? x : m));
const summe = (xs: number[]): number => xs.reduce((s, x) => s + x, 0);
/** max(xs, key=...) : erstes Element mit größtem Schlüssel */
function maxNach<T>(xs: T[], key: (x: T) => number): T {
  let best = xs[0], bk = key(best);
  for (const x of xs.slice(1)) {
    const k = key(x);
    if (k > bk) { best = x; bk = k; }
  }
  return best;
}
const vereinigung = <T>(...mengen: Iterable<T>[]): Set<T> => { const s = new Set<T>(); for (const m of mengen) for (const x of m) s.add(x); return s; };
const schnitt = <T>(a: Iterable<T>, b: Set<T>): Set<T> => new Set([...a].filter((x) => b.has(x)));
const ohne = <T>(a: Iterable<T>, b: Set<T>): Set<T> => new Set([...a].filter((x) => !b.has(x)));

/** itertools.combinations(xs, k) */
function* kombinationen<T>(xs: T[], k: number): Generator<T[]> {
  const n = xs.length;
  if (k > n) return;
  const idx = Array.from({ length: k }, (_, i) => i);
  yield idx.map((i) => xs[i]);
  for (;;) {
    let i = k - 1;
    while (i >= 0 && idx[i] === i + n - k) i--;
    if (i < 0) return;
    idx[i]++;
    for (let j = i + 1; j < k; j++) idx[j] = idx[j - 1] + 1;
    yield idx.map((i2) => xs[i2]);
  }
}
/** itertools.product(*listen) */
function* produkt<T>(listen: T[][]): Generator<T[]> {
  if (listen.some((l) => l.length === 0)) return;
  const idx = listen.map(() => 0);
  for (;;) {
    yield idx.map((i, j) => listen[j][i]);
    let j = listen.length - 1;
    while (j >= 0 && ++idx[j] === listen[j].length) idx[j--] = 0;
    if (j < 0) return;
  }
}
function nimm<T>(gen: Iterable<T>, n: number): T[] {
  const out: T[] = [];
  if (n <= 0) return out;
  for (const x of gen) {
    out.push(x);
    if (out.length >= n) break;
  }
  return out;
}

// ---------------------------------------------------------------- Bäume (entfaltet und aufgelöst)

/** @internal */
export function* blaetter(n: any): Generator<any> {
  if (n.art === 'blatt') yield n;
  for (const k of n.kinder ?? []) yield* blaetter(k);
}
/** @internal */
export function* plaetze(n: any): Generator<any> {
  if (n.art === 'platz') yield n;
  for (const k of n.kinder ?? []) yield* plaetze(k);
}
/** Die obersten Verwendungen unter einem Knoten (ohne deren Teile). @internal */
export function* verwendungen(n: any): Generator<any> {
  if (n.art === 'blatt' || n.art === 'zusammengesetzt') yield n;
  else for (const k of n.kinder ?? []) yield* verwendungen(k);
}

type Entscheidung = [string, string, string[] | number];
type Pfad = [any, Entscheidung[]];

const begrenzt = (n: any): Pfad[] => nimm(pfadeVon(n), MAX_PFADE + 1);

/** Alle Auflösungen eines Knotens als (aufgelöster Knoten, Entscheidungen). @internal */
export function* pfadeVon(n: any): Generator<Pfad> {
  if (n.art === 'blatt') {
    yield [n, []];
    return;
  }
  if (n.art === 'flow.choice' || n.art === 'flow.select') {
    for (let k = n.min; k <= n.max; k++) {
      for (const wahl of kombinationen<any>(n.kinder, k)) {
        for (const teile of produkt(wahl.map(begrenzt))) {
          const e: Entscheidung = [n.pfad, n.entscheidet, wahl.map((c) => c.pfad)];
          yield [{ art: 'flow.sequence', pfad: n.pfad, phase: n.phase, kinder: teile.map((t) => t[0]) }, [e, ...teile.flatMap((t) => t[1])]];
        }
      }
    }
    return;
  }
  if (n.art === 'flow.repeat') {
    for (const k of [...new Set([n.anzahl.min, n.anzahl.max])].sort((a, b) => a - b)) {
      for (const [kind, e] of pfadeVon(n.kinder[0])) {
        yield [{ art: 'flow.sequence', pfad: n.pfad, phase: n.phase, kinder: Array(k).fill(kind) }, [[n.pfad, n.entscheidet, k], ...e]];
      }
    }
    return;
  }
  for (const teile of produkt((n.kinder as any[]).map(begrenzt))) {
    yield [{ ...n, kinder: teile.map((t) => t[0]) }, teile.flatMap((t) => t[1])];
  }
}

/** Je Wiederholung anders getroffene Wahlen werden nicht einzeln aufgelöst; das wird ausgewiesen, nie verschwiegen. @internal */
export function wahlInWiederholung(n: any, innen = false): boolean {
  if (innen && (n.art === 'flow.choice' || n.art === 'flow.select')) return true;
  innen = innen || (n.art === 'flow.repeat' && n.anzahl.max > 1);
  return (n.kinder ?? []).some((k: any) => wahlInWiederholung(k, innen));
}

// ---------------------------------------------------------------- Zeitplan eines Pfads

type Uhr = Map<any, number>;
type Befundtupel = [string, string, string, string];

/** Zeitplan eines aufgelösten Wegs; `wechsel` ist die feste Wechselzeit von 3.2 (K17), sonst 0. @internal */
export class Zeitplan {
  ereignisse: any[] = [];
  befunde: Befundtupel[] = [];
  frei: [string, number, string][] = [];
  constructor(readonly mengen: Record<string, Set<number>>, readonly folge: any[], readonly typisch = false, readonly wechsel = 0) {}

  dauer(b: any): number | null {
    const d = oder(hole(b.werte, 'dauer'), {});
    return this.typisch || b.lokal.has('dauer') ? hole(d, 'typisch', hole(d, 'min')) : hole(d, 'min');
  }

  lauf(n: any, uhr: Uhr, personen: Set<number>): Uhr {
    if (n.art === 'blatt' && (uhr.get(n.phase) ?? 0) > 0 && this.wechsel) {
      uhr = new Map(uhr).set(n.phase, uhr.get(n.phase)! + this.wechsel);
    }
    if (n.art === 'blatt') {
      const ph = n.phase, d = this.dauer(n);
      if (ph === null || ph === undefined) return uhr;
      const idx = this.folge.indexOf(ph);
      if ([...uhr].some(([p, t]) => this.folge.indexOf(p) > idx && t > 0)) {
        this.befunde.push(['K1', 'konflikt', n.pfad, `Phase ${pyStr(ph)} liegt vor einer bereits begonnenen Phase.`]);
      }
      const s = uhr.get(ph) ?? 0;
      const e = s + (d || 0);
      this.ereignisse.push({ blatt: n, phase: ph, idx, von: s, bis: e, personen: new Set(personen), dauer_bekannt: d !== null && d !== undefined,
        nr: this.ereignisse.length, frei: this.frei });
      return new Map(uhr).set(ph, e);
    }
    if (n.art === 'zusammengesetzt') {
      const vorher = summe([...uhr.values()]);
      const neu = this.lauf(n.kinder[0], uhr, personen);
      const budget = n.lokal.has('dauer') ? oder(hole(n.werte, 'dauer'), {}) : {};
      const grenze = hole(budget, 'typisch', hole(budget, 'min'));
      const jetzt = summe([...neu.values()]);
      if (grenze !== null && jetzt - vorher > grenze) {
        this.befunde.push(['K2', 'konflikt', n.pfad, `Teile brauchen ${jetzt - vorher} min, gebunden sind ${pyStr(grenze)} min.`]);
      }
      return neu;
    }
    if (n.art === 'flow.sequence' || n.art === 'platz') {
      for (const k of n.kinder) uhr = this.lauf(k, uhr, personen);
      return uhr;
    }
    if (n.art === 'flow.any_order') { // Zeit wie nacheinander; was vorher kommt, steht nicht fest (K4, K12, K3)
      const aussen = this.frei, anfang = this.ereignisse.length;
      n.kinder.forEach((k: any, j: number) => {
        this.frei = [...aussen, [n.pfad, j, n.entscheidet]];
        uhr = this.lauf(k, uhr, personen);
      });
      this.frei = aussen;
      if (!aussen.length) {
        const teil = this.ereignisse.slice(anfang);
        for (const e of teil) e.spanne = [Math.min(...teil.map((x) => x.von)), Math.max(...teil.map((x) => x.bis))];
      }
      return uhr;
    }
    const kinder: any[] = n.kinder;
    let uhren: Uhr[] = [];
    if (n.modus === 'rotation') {
      const gruppen = Zeitplan.teile(personen, kinder.length);
      for (let runde = 0; runde < kinder.length; runde++) {
        uhren = [];
        kinder.forEach((k, j) => {
          const g = gruppen[(j + runde) % kinder.length];
          if (g.length) uhren.push(this.lauf(k, uhr, new Set(g)));
        });
        uhr = this.zusammen(uhren, n);
      }
      return uhr;
    }
    if (n.modus === 'aufteilung') {
      const gruppen = Zeitplan.teile(personen, kinder.length);
      kinder.forEach((k, j) => { if (gruppen[j].length) uhren.push(this.lauf(k, uhr, new Set(gruppen[j]))); });
      return this.zusammen(uhren, n);
    }
    let belegt = new Set<number>(), alle = new Set<number>();
    for (const k of kinder) {
      const g = schnitt(vereinigung(...(n.zuweisung[k.pfad] as string[]).map((t) => this.mengen[t])), personen);
      const doppelt = schnitt(g, belegt);
      if (doppelt.size) this.befunde.push(['K3', 'konflikt', n.pfad, `${doppelt.size} Person(en) gleichzeitig in mehreren Wegen.`]);
      if (!g.size) this.befunde.push(['K14', 'offen', k.pfad, 'Diesem Weg ist hier keine Person zugeordnet.']);
      belegt = vereinigung(belegt, g);
      alle = vereinigung(alle, g);
      if (g.size) uhren.push(this.lauf(k, uhr, g));
    }
    const ohneWeg = ohne(personen, alle);
    if (ohneWeg.size) this.befunde.push(['K14', 'offen', n.pfad, `${ohneWeg.size} Person(en) ohne Weg; 'rest' zuweisen.`]);
    return uhren.length ? this.zusammen(uhren, n) : uhr;
  }

  static teile(personen: Set<number>, k: number): number[][] {
    const p = [...personen].sort((a, b) => a - b);
    return Array.from({ length: k }, (_, i) => p.filter((_x, j) => j % k === i));
  }

  /** K15: alle Wege abwarten; Unterschiede der Enden sind Wartezeit. */
  zusammen(uhren: Uhr[], n: any): Uhr {
    const ende = uhren.map((u) => summe([...u.values()]));
    if (max(ende) > Math.min(...ende)) {
      this.befunde.push(['K15', 'erfuellt', n.pfad, `Wartet auf alle Wege, längste Wartezeit ${max(ende) - Math.min(...ende)} min.`]);
    }
    const out: Uhr = new Map();
    for (const u0 of uhren) for (const p of u0.keys()) out.set(p, max(uhren.map((u) => u.get(p) ?? 0)));
    return out;
  }
}

// ---------------------------------------------------------------- Prüfungen je Pfad

/** 'fest' (lokale Angabe oder geprüfter Katalogwert) oder 'ungeprueft'. @internal */
export const vertrauen = (blatt: any, feld: string): string =>
  blatt.lokal.has(feld) || hole(blatt.baustein, 'review') === 'reviewed' ? 'fest' : 'ungeprueft';

/** False, wenn v und e verschiedene Teile derselben freien Reihenfolge sind. */
function vorherSicher(v: any, e: any): boolean {
  const teil = new Map<string, number>(e.frei.map(([p, j]: [string, number]) => [p, j]));
  return v.frei.every(([p, j]: [string, number]) => (teil.has(p) ? teil.get(p) : j) === j);
}

type Belegung = [string, any, number, string, string | null];

/** Obergrenze gleichzeitiger Belegung, wenn Teile freier Reihenfolgen jede Lage in ihrer Spanne einnehmen können. */
function hoechstens(eig: Belegung[], t: number): number {
  let s = 0;
  const frei = new Map<string, Belegung[]>();
  for (const x of eig) {
    const [von, bis] = x[1].spanne ?? [x[1].von, x[1].bis];
    if (von <= t && t < bis) {
      if (x[1].frei.length) {
        const k = x[1].frei[0][0];
        if (!frei.has(k)) frei.set(k, []);
        frei.get(k)!.push(x);
      } else s += x[2];
    }
  }
  for (const xs of frei.values()) {
    const personen = vereinigung(...xs.map((x) => x[1].personen as Set<number>));
    const jeTeil = new Map<number, number[]>();
    for (const x of xs) {
      const k = x[1].frei[0][1];
      if (!jeTeil.has(k)) jeTeil.set(k, []);
      jeTeil.get(k)!.push(x[2]);
    }
    if (xs.every((x) => x[4] === null && x[1].blatt.werte.ressourcen[x[0]].je === 'person')) {
      s += personen.size * max(xs.map((x) => x[1].blatt.werte.ressourcen[x[0]].menge));
    } else s += summe([...jeTeil.values()].map(summe));
  }
  return s;
}

/** @internal */
export function menge(e: any, r: any, g: any): number | null {
  if (r.je === 'person') return r.menge * e.personen.size;
  if (r.je === 'gruppe') return wahr(g) ? r.menge * aufrunden(e.personen.size, g.groesse.max) : null;
  return r.menge;
}

/** K14: eine Anpassung gilt an ihrem Knoten und allen Verwendungen darunter, für die ihr Bedarf besteht. */
function wirksameAnpassungen(plan: any, blatt: any, personen: Set<number>, mengen: Record<string, Set<number>>): any[] {
  const out: any[] = [];
  for (const a of hole(plan, 'anpassungen', [])) {
    const ort = hole(a, 'gilt_fuer');
    const unter = ort === null || blatt.pfad === ort || blatt.pfad.startsWith(ort + '/');
    const aus = (hole(a, 'ausgenommen', []) as string[]).some((x) => blatt.pfad === x || blatt.pfad.startsWith(x + '/'));
    if (unter && !aus && (hole(blatt.werte, 'braucht', []) as unknown[]).includes(a.deckt) && schnitt(mengen[a.teilgruppe], personen).size) out.push(a);
  }
  return out;
}

/** Zusammenfassung über die Wege: Konflikt auf einem von der Lehrkraft vermeidbaren Weg ist 'offen'. @internal */
export function zusammenfassen(jePfad: [Entscheidung[], Befundtupel[]][]): Befund31[] {
  const lehr = (e: Entscheidung[]) => JSON.stringify(e.filter((d) => d[1] !== 'lernende'));
  const schlecht = new Set(jePfad.filter(([, b]) => b.some((x) => x[1] === 'konflikt')).map(([e]) => lehr(e)));
  const vermeidbar = jePfad.some(([e]) => !schlecht.has(lehr(e)));
  const rang: Record<string, number> = { erfuellt: 0, offen: 1, konflikt: 2 };
  // je Weg der härteste Befund je (Regel, Ort); bei Gleichstand der erste
  const jeWeg = jePfad.map(([e, b]) => {
    const m = new Map<string, Befundtupel>();
    for (const x of b) {
      const k = x[0] + '\u0000' + x[2];
      const alt = m.get(k);
      if (!alt || rang[x[1]] > rang[alt[1]]) m.set(k, x);
    }
    return [e, m] as const;
  });
  const schl = new Map<string, [string, string]>();
  for (const [, b] of jePfad) for (const x of b) schl.set(x[0] + '\u0000' + x[2], [x[0], x[2]]);
  const out: Befund31[] = [];
  for (const [k, [r, o]] of [...schl].sort((a, b) => tupelVergleich(a[1], b[1]))) {
    const erg: [string, string][] = [];
    for (const [, m] of jeWeg) {
      const s = m.get(k);
      if (s) erg.push([s[1], s[3]]);
    }
    const hart = maxNach(erg, (x) => rang[x[0]]);
    let [status, text] = hart;
    if (status === 'konflikt' && vermeidbar) {
      status = 'offen';
      text = text + ' Vermeidbar: nur bei bestimmten Entscheidungen.';
    }
    out.push({ regel: r, ergebnis: status as Befund31['ergebnis'], ort: o, text });
  }
  return out;
}

// ---------------------------------------------------------------- Fabrik

/** Interne Bausteine der Komposition, die die Auftragsschicht 3.2 wiederverwendet. @internal */
export interface Komposition31Intern extends Komposition31 {
  diff: Differenzierungspruefung;
  entfalte(plan: Plan31, katalog: Katalog31): { wurzel: any; pfade: Set<string> };
  personen(anfrage: any): Record<string, Set<number>>;
}

export function erstelleKomposition31(daten: Komposition31Daten): Komposition31 {
  const k = erstelleKomposition31Intern(daten);
  return {
    pruefePlan: k.pruefePlan, oeffentlich: k.oeffentlich, materialisiere: k.materialisiere, variantenwirkung: k.variantenwirkung,
    bausteinAusDatenbank: k.bausteinAusDatenbank, bausteineAusDatenbank: k.bausteineAusDatenbank, exportiere30: k.exportiere30,
    aenderungswirkung: k.aenderungswirkung, ableitung: k.ableitung
  };
}

/** @internal */
export function erstelleKomposition31Intern(daten: Komposition31Daten): Komposition31Intern {
  const akt = new Set(daten.aktionen), cap = new Set(daten.faehigkeiten), lf = new Set(daten.lernfunktionen);
  const diff = erstelleDifferenzierungspruefung({ aktionen: akt, faehigkeiten: cap });

  // ---------------------------------------------------------------- Bausteine, Varianten

  /** Variante = Basis + Delta. Gibt eine Kopie zurück; der Katalog bleibt unverändert. */
  function materialisiere(bid: any, katalog: Katalog31, spur: string[] = []): Baustein31 {
    if (!hatK(katalog, bid)) throw new Fehler(`unbekannter Baustein ${pyRepr(bid)} (K10)`);
    if (spur.includes(bid)) throw new Fehler(`Variantenkette enthält einen Zyklus: ${[...spur, bid].join(' → ')} (K10)`);
    const b = katalog[bid];
    if (!pyGleich(hole(b, 'id'), bid)) throw new Fehler(`Baustein ${pyRepr(bid)}: Kennung stimmt nicht überein`);
    const fremd = Object.keys(b).filter((x) => !BAUSTEINFELDER.has(x));
    if (fremd.length) throw new Fehler(`Baustein ${pyRepr(bid)}: unbekannte Felder ${pyRepr(sortiere(fremd))}`);
    if (!wahr(hole(b, 'variante_von'))) return { ...b };
    const basis = materialisiere(b.variante_von, katalog, [...spur, bid]);
    const delta = oder(hole(b, 'delta'), {});
    if (!wahr(delta)) throw new Fehler(`Variante ${pyRepr(bid)} ändert nichts`);
    const dk = schluessel(delta);
    if (dk.some((x) => !BAUSTEINFELDER.has(x)) || dk.some((x) => ['id', 'version', 'variante_von', 'delta', 'review'].includes(x))) {
      throw new Fehler(`Variante ${pyRepr(bid)}: unzulässiges Delta`);
    }
    return { ...basis, ...delta, id: bid, version: hole(b, 'version', hole(basis, 'version')), name: hole(b, 'name', hole(basis, 'name')),
      review: hole(b, 'review', 'unreviewed'), variante_von: b.variante_von };
  }

  function variantenwirkung(bid: string, katalog: Katalog31): 'muster' | 'neues Muster' | 'konstitutive Änderung' | 'variante' {
    const v = katalog[bid];
    if (!wahr(hole(v, 'variante_von'))) return 'muster';
    const basis = materialisiere(v.variante_von, katalog), voll = materialisiere(bid, katalog);
    const vh = new Set(liste(hole(voll, 'handlungen', [])));
    if (!liste(hole(basis, 'handlungen', [])).every((h) => vh.has(h))) return 'neues Muster';
    const kk = new Set([...liste(hole(basis, 'konstitutiv', [])), 'ablauf', 'produziert', 'konsumiert']);
    return schluessel(v.delta).some((x) => kk.has(x)) ? 'konstitutive Änderung' : 'variante';
  }

  /** Adapter: Datensatz der Methodendatenbank 3.0 oder 3.1 -> Baustein. Nichts wird ergänzt, alles bleibt ungeprüft. */
  function bausteinAusDatenbank(methode: Record<string, any>): Baustein31 {
    const m: any[] = methode.merkmale;
    const werte = (f: string) => m.filter((a) => a.merkmal === f).map((a) => a.wert);
    const b: Baustein31 = { id: methode.kennung, version: hatK(methode, 'komposition') ? '3.1.0' : '3.0.0', name: methode.name, review: 'unreviewed',
      herkunft: 'methodendatenbank', handlungen: werte('F03').filter((w) => typeof w === 'string'),
      braucht: werte('F15').filter((w) => typeof w === 'string'), sozialform: werte('F18').filter((w) => typeof w === 'string') };
    for (const w of werte('F14')) b.gruppe = { min: w.min, max: w.max };
    for (const w of werte('F37')) b.dauer = { min: aufrunden(w.min_s, 60), typisch: aufrunden(w.max_s, 60) };
    const res = dict();
    for (const w of werte('F40')) if (typeof w === 'string') res[w] = { menge: 1, je: 'plan' };
    for (const w of werte('F41')) res[w.ressource] = { menge: 1, je: w.je.includes('person') || w.je.includes('lernende') ? 'person' : 'gruppe' };
    if (Object.keys(res).length) b.ressourcen = { ...res };
    for (const w of werte('F46')) b.granularitaet = w.granularitaet;
    for (const w of werte('F18')) if (istDict(w) && wahr(hole(w, 'groesse'))) b.gruppierung = { groesse: { ...w.groesse } };
    return b;
  }

  function bausteineAusDatenbank(db: Record<string, any>): Katalog31 {
    const k = dict();
    for (const m of db.methoden) k[m.kennung] = bausteinAusDatenbank(m);
    for (const x of hole(db, 'rahmen', [])) k[x.id] = { ...x };
    return { ...k };
  }

  // ---------------------------------------------------------------- Eingabeprüfung

  function pruefeDauer(d: any, ort: string): void {
    if (d === null || d === undefined) return;
    if (!istDict(d) || !wahr(d) || Object.keys(d).some((x) => x !== 'min' && x !== 'typisch') || Object.values(d).some((v) => !ganzzahl(v))) {
      throw new Fehler(`${ort}: dauer braucht min und/oder typisch als ganze Minuten ≥ 1`);
    }
    if (hatK(d, 'min') && hatK(d, 'typisch') && d.min > d.typisch) throw new Fehler(`${ort}: dauer.min größer als dauer.typisch`);
  }

  function pruefeBaustein(b: Baustein31): void {
    const ort = `Baustein ${pyStr(b.id)}`;
    if (!['reviewed', 'unreviewed'].includes(hole(b, 'review', 'unreviewed'))) throw new Fehler(`${ort}: review muss reviewed oder unreviewed sein`);
    for (const x of liste(hole(b, 'handlungen', []))) if (!akt.has(x)) throw new Fehler(`${ort}: unbekannte Handlung ${pyRepr(x)}`);
    for (const x of liste(hole(b, 'braucht', []))) if (!cap.has(x)) throw new Fehler(`${ort}: unbekannter Bedarf ${pyRepr(x)}`);
    pruefeDauer(hole(b, 'dauer'), ort);
    const g = hole(b, 'gruppe');
    if (g !== null && (!ganzzahl(hole(g, 'min')) || (hole(g, 'max') !== null && (!ganzzahl(g.max) || g.max < g.min)))) {
      throw new Fehler(`${ort}: gruppe ungültig`);
    }
    pruefeGruppierung(hole(b, 'gruppierung'), ort);
    pruefeRessourcen(hole(b, 'ressourcen'), ort);
    for (const p of liste(hole(b, 'produziert', []))) {
      if (!istDict(p) || !wahr(hole(p, 'id')) || !['eigen', 'gemeinsam'].includes(hole(p, 'reichweite'))) {
        throw new Fehler(`${ort}: produziert braucht id und reichweite (eigen | gemeinsam)`);
      }
    }
  }

  function pruefeRessourcen(res: any, ort: string): void {
    for (const [rid, r] of Object.entries(oder(res, {}))) {
      if (!istDict(r) || !ganzzahl(hole(r, 'menge')) || !['plan', 'person', 'gruppe'].includes(hole(r, 'je'))) {
        throw new Fehler(`${ort}: Ressource ${rid} braucht menge ≥ 1 und je (plan | person | gruppe)`);
      }
    }
  }

  function pruefeGruppierung(g: any, ort: string): void {
    if (g === null || g === undefined) return;
    const gr = istDict(g) ? hole(g, 'groesse') : null;
    if (!istDict(gr) || !ganzzahl(hole(gr, 'min')) || !ganzzahl(hole(gr, 'max')) || gr.min > gr.max) {
      throw new Fehler(`${ort}: gruppierung.groesse braucht min ≤ max`);
    }
    if (!REGELN.includes(hole(g, 'regel', 'frei'))) throw new Fehler(`${ort}: unbekannte Gruppenbildungsregel ${pyRepr(hole(g, 'regel'))} (K12)`);
    if (['neu_mischen', 'zurueck_zu'].includes(hole(g, 'regel')) && !wahr(hole(g, 'bezug'))) throw new Fehler(`${ort}: Regel ${g.regel} braucht bezug (K12)`);
  }

  // ---------------------------------------------------------------- Entfaltung

  /** Entfaltet den Ablauf rekursiv. Jede Verwendung bekommt einen eindeutigen Pfad; der Baustein selbst bleibt unverändert. */
  function entfalte(plan: Plan31, katalog: Katalog31): { wurzel: any; pfade: Set<string> } {
    const pfade = new Set<string>();
    const phasen = new Set(liste(plan.anfrage.phasen).map((p: any) => hole(p, 'id')));
    const tg = new Set(liste(hole(plan.anfrage, 'teilgruppen', [])).map((t: any) => hole(t, 'id')));

    function knoten(n: any, praefix = '', phase: any = null, spur: string[] = [], rahmen: any = null): any {
      if (!istDict(n) || typeof n.id !== 'string' || !n.id || n.id.includes('/')) {
        throw new Fehler(`Knoten ohne gültige Kennung: ${kopf(pyStr(n), 80)}`);
      }
      const pfad = praefix ? `${praefix}/${n.id}` : n.id;
      if (pfade.has(pfad)) throw new Fehler(`Knotenkennung ${pyRepr(pfad)} mehrfach`);
      pfade.add(pfad);
      if (hatK(n, 'phase')) {
        const np = n.phase ?? null;
        if (!phasen.has(np)) throw new Fehler(`${pfad}: unbekannte Phase ${pyRepr(np)} (K1)`);
        if (wahr(phase) && !pyGleich(np, phase)) throw new Fehler(`${pfad}: Phase ${pyStr(np)} widerspricht der umgebenden Phase ${pyStr(phase)} (K1)`);
        phase = np;
      }
      if (rahmen !== null && hatK(rahmen.phasen, n.id)) { // die Verwendung ordnet einen Teil einer Phase zu (K1)
        const neu = rahmen.phasen[n.id];
        if (!phasen.has(neu) || (wahr(phase) && !pyGleich(neu, phase)) || rahmen.zugeordnet.has(n.id)) {
          throw new Fehler(`${pfad}: Phase ${pyRepr(neu)} unbekannt, widersprüchlich oder Teil nicht eindeutig (K1)`);
        }
        rahmen.zugeordnet.add(n.id);
        phase = neu;
      }
      const art = hole(n, 'art');
      const erlaubt = typeof art === 'string' && Object.prototype.hasOwnProperty.call(KNOTENFELDER, art) ? KNOTENFELDER[art] : null;
      const fremd = erlaubt ? Object.keys(n).filter((x) => !['id', 'art', 'phase'].includes(x) && !erlaubt.has(x)) : [];
      if (fremd.length) throw new Fehler(`${pfad}: unbekannte Felder ${pyRepr(sortiere(fremd))}`);
      if (art === 'verwendung') return verwendung(n, pfad, phase, spur, rahmen);
      if (art === 'platz') return platz(n, pfad, phase, rahmen);
      if (!OPERATOREN.includes(art)) throw new Fehler(`${pfad}: unbekannte Art ${pyRepr(art)}`);
      const kinder: any[] = liste(hole(n, 'kinder', []));
      if (art === 'flow.repeat') {
        if (kinder.length !== 1) throw new Fehler(`${pfad}: Wiederholung hat genau ein Kind`);
        const a = oder(hole(n, 'anzahl'), {});
        if (!ganzzahl(hole(a, 'min')) || !ganzzahl(hole(a, 'max')) || a.min > a.max) {
          throw new Fehler(`${pfad}: Wiederholung braucht anzahl.min ≤ anzahl.max (F39, endlich)`);
        }
        if (a.max > KOMPOSITION_GRENZEN.wiederholungen) {
          throw new Fehler(`${pfad}: höchstens ${KOMPOSITION_GRENZEN.wiederholungen} Wiederholungen (Grenze der App)`);
        }
      } else if (kinder.length < (['flow.parallel', 'flow.choice', 'flow.any_order'].includes(art) ? 2 : 1)) {
        throw new Fehler(`${pfad}: zu wenige Kinder`);
      }
      const out: any = { pfad, art, phase };
      if (art === 'flow.choice' || art === 'flow.select') { // flow.choice: genau ein Weg (3.0); flow.select: k aus n (3.1)
        if (art === 'flow.select' && !(hatK(n, 'min') && hatK(n, 'max'))) throw new Fehler(`${pfad}: flow.select braucht min und max (K11)`);
        const mi = hole(n, 'min', 1), ma = hole(n, 'max', 1);
        if (!ENTSCHEIDET.includes(hole(n, 'entscheidet'))) throw new Fehler(`${pfad}: Auswahl ohne Entscheidungsrecht (F17, K11)`);
        if (!(ganzzahl(mi, 0) && ganzzahl(ma) && mi <= ma && ma <= kinder.length)) {
          throw new Fehler(`${pfad}: Auswahl braucht 0 ≤ min ≤ max ≤ Anzahl der Wege (K11)`);
        }
        Object.assign(out, { min: mi, max: ma, entscheidet: n.entscheidet, bedingung: hole(n, 'bedingung') });
      }
      if (art === 'flow.any_order') {
        if (!ENTSCHEIDET.includes(hole(n, 'entscheidet'))) throw new Fehler(`${pfad}: freie Reihenfolge ohne Entscheidungsrecht (F17, K11)`);
        out.entscheidet = n.entscheidet;
      }
      if (art === 'flow.repeat') {
        if (!ENTSCHEIDET.includes(hole(n, 'entscheidet', 'lehrkraft'))) throw new Fehler(`${pfad}: unbekanntes Entscheidungsrecht (F17, K11)`);
        Object.assign(out, { anzahl: n.anzahl, entscheidet: hole(n, 'entscheidet', 'lehrkraft'), abstand_tage: hole(n, 'abstand_tage') });
      }
      if (art === 'flow.parallel') {
        const modus = hole(n, 'modus');
        if (!['teilgruppen', 'aufteilung', 'rotation'].includes(modus)) {
          throw new Fehler(`${pfad}: Parallelität braucht modus (teilgruppen | aufteilung | rotation)`);
        }
        out.modus = modus;
        if (modus === 'teilgruppen') {
          const zu = oder(hole(n, 'zuweisung'), {});
          const zk = new Set(schluessel(zu)), ki = new Set(kinder.map((k) => hole(k, 'id')));
          if (zk.size !== ki.size || [...zk].some((x) => !ki.has(x))) {
            throw new Fehler(`${pfad}: zuweisung muss jedem Weg Teilgruppen oder 'rest' geben`);
          }
          const alle = Object.values(zu).flatMap((v) => liste(v));
          for (const t of alle) if (t !== 'rest' && !tg.has(t)) throw new Fehler(`${pfad}: unbekannte Teilgruppe ${pyRepr(t)}`);
          if (alle.length !== new Set(alle).size || Object.values(zu).some((v) => !wahr(v))) {
            throw new Fehler(`${pfad}: jede Teilgruppe genau einem Weg zuweisen`);
          }
          const z = dict();
          for (const [k, v] of Object.entries(zu)) z[`${pfad}/${k}`] = v;
          out.zuweisung = z;
        }
      }
      out.kinder = kinder.map((k) => knoten(k, pfad, phase, spur, rahmen));
      if (art === 'flow.any_order' && new Set([...blaetter(out)].map((b) => b.phase)).size > 1) {
        throw new Fehler(`${pfad}: freie Reihenfolge nur innerhalb einer Phase (K1)`);
      }
      return out;
    }

    /** K16: ein Platz nennt, was an dieser Stelle gebraucht wird; die Verwendung des Bausteins belegt ihn. */
    function platz(n: any, pfad: string, phase: any, rahmen: any): any {
      const fkt = oder(hole(n, 'lernfunktion'), []);
      if (!Array.isArray(fkt) || fkt.some((x) => !lf.has(x))) {
        throw new Fehler(`${pfad}: lernfunktion des Platzes muss eine Liste bekannter Lernfunktionen sein (K16)`);
      }
      const gran = hole(n, 'granularitaet');
      if (!(gran === null || GRANULARITAET.includes(gran)) || typeof hole(n, 'pflicht', true) !== 'boolean') {
        throw new Fehler(`${pfad}: granularitaet oder pflicht des Platzes ungültig (K16)`);
      }
      const out: any = { pfad, art: 'platz', phase, pflicht: hole(n, 'pflicht', true), kinder: [], k16: [] };
      if (rahmen !== null) {
        if (rahmen.plaetze.has(n.id)) throw new Fehler(`${pfad}: Platz ${pyRepr(n.id)} mehrfach im selben Baustein (K16)`);
        rahmen.plaetze.add(n.id);
      }
      const inhalt = rahmen ? hole(rahmen.belegung, n.id) : null;
      if (inhalt === null) {
        if (out.pflicht) out.k16.push(['K16', 'offen', pfad, 'Pflichtplatz ist nicht belegt.']);
        return out;
      }
      const kind = knoten(inhalt, pfad, phase, rahmen.spur, rahmen.aussen);
      out.kinder = [kind];
      const fest = hole(rahmen.baustein, 'review') === 'reviewed';
      const einheiten = [...verwendungen(kind)];
      const genannt = new Set(einheiten.map((e) => e.lernfunktion).filter((x) => x !== null && x !== undefined));
      if (fkt.length && !genannt.size) out.k16.push(['K16', 'offen', pfad, 'Belegung nennt keine Lernfunktion.']);
      else if (fkt.length && !fkt.some((x: string) => genannt.has(x))) {
        out.k16.push(['K16', fest ? 'konflikt' : 'offen', pfad,
          `Lernfunktion ${pyRepr(sortiere(genannt))} passt nicht zum Platz ${pyRepr(sortiere(fkt))}.`]);
      } else out.k16.push(['K16', 'erfuellt', pfad, 'Platz belegt.']);
      const grenze = gran;
      if (wahr(grenze) && einheiten.some((e) => GRANULARITAET.includes(hole(e.baustein, 'granularitaet'))
        && GRANULARITAET.indexOf(e.baustein.granularitaet) > GRANULARITAET.indexOf(grenze))) {
        out.k16.push(['K16', 'offen', `${pfad}:granularitaet`, `Belegung ist größer als vorgesehen (${pyStr(grenze)}).`]);
      }
      return out;
    }

    function verwendung(n: any, pfad: string, phase: any, spur: string[], aussen: any): any {
      const bid = hole(n, 'baustein');
      const b = materialisiere(bid, katalog);
      if (wahr(hole(n, 'version')) && !pyGleich(n.version, hole(b, 'version'))) {
        throw new Fehler(`${pfad}: Version ${pyStr(n.version)} von ${pyStr(bid)} nicht im Katalog (K10)`);
      }
      if (spur.includes(bid)) throw new Fehler(`Verwendungszyklus ${[...spur, bid].join(' → ')}; Wiederholung nur über flow.repeat (K10)`);
      pruefeBaustein(b);
      const bindung = oder(hole(n, 'bindung'), {});
      const bk = schluessel(bindung);
      const konst = new Set([...KONSTITUTIV_IMMER, ...liste(hole(b, 'konstitutiv', []))]);
      const verboten = bk.filter((x) => konst.has(x));
      if (verboten.length) throw new Fehler(`${pfad}: ${pyRepr(sortiere(verboten))} gehört zur Identität von ${pyStr(bid)}; neue Variante anlegen (K13)`);
      const nicht = bk.filter((x) => !BINDBAR.has(x));
      if (nicht.length) throw new Fehler(`${pfad}: nicht bindbare Felder ${pyRepr(sortiere(nicht))} (K13)`);
      pruefeDauer(hole(bindung, 'dauer'), pfad);
      pruefeGruppierung(hole(bindung, 'gruppierung'), pfad);
      pruefeRessourcen(hole(bindung, 'ressourcen'), pfad);
      if (!['ausfuehren', 'beobachten'].includes(hole(n, 'beteiligung', 'ausfuehren'))) throw new Fehler(`${pfad}: beteiligung muss ausfuehren oder beobachten sein`);
      if (hole(n, 'lernfunktion') !== null && !lf.has(n.lernfunktion)) throw new Fehler(`${pfad}: unbekannte Lernfunktion ${pyRepr(n.lernfunktion)}`);
      const voll = { ...b, ...bindung };
      const out: any = { pfad, phase, baustein: b, werte: voll, lokal: new Set(bk), lernfunktion: hole(n, 'lernfunktion'),
        beteiligung: hole(n, 'beteiligung', 'ausfuehren') };
      const belegung = oder(hole(n, 'belegung'), {}), teilphasen = oder(hole(n, 'phasen'), {});
      if ((wahr(belegung) || wahr(teilphasen)) && !wahr(hole(b, 'ablauf'))) {
        throw new Fehler(`${pfad}: ${pyStr(bid)} hat keine Plätze und keine Teile (K16, K1)`);
      }
      if (wahr(hole(b, 'ablauf'))) {
        if (bk.some((x) => x !== 'dauer')) throw new Fehler(`${pfad}: am zusammengesetzten Baustein ist nur dauer bindbar; übrige Felder an den Teilen (K13)`);
        const rahmen = { baustein: b, belegung, plaetze: new Set<string>(), spur, aussen, phasen: teilphasen, zugeordnet: new Set<string>() };
        const kind = knoten(b.ablauf, pfad, phase, [...spur, bid], rahmen);
        const unbekannt = schluessel(belegung).filter((x) => !rahmen.plaetze.has(x));
        if (unbekannt.length) throw new Fehler(`${pfad}: unbekannte Plätze ${pyRepr(sortiere(unbekannt))} (K16)`);
        const teile = schluessel(teilphasen).filter((x) => !rahmen.zugeordnet.has(x));
        if (teile.length) throw new Fehler(`${pfad}: unbekannte Teile ${pyRepr(sortiere(teile))} (K1)`);
        for (const t of blaetter(kind)) t.lernfunktion = wahr(t.lernfunktion) ? t.lernfunktion : out.lernfunktion;
        return { ...out, art: 'zusammengesetzt', kinder: [kind] };
      }
      out.art = 'blatt';
      return out;
    }

    const wurzel = knoten(hole(plan, 'ablauf', undefined));
    return { wurzel, pfade };
  }

  function validiereAnfrage(a: any): void {
    if (typeof hole(a, 'anzahl') === 'number' && a.anzahl > KOMPOSITION_GRENZEN.anzahl) {
      throw new Fehler(`anzahl: höchstens ${KOMPOSITION_GRENZEN.anzahl} Lernende (Grenze der App)`);
    }
    const ids = liste(hole(a, 'phasen', [])).map((p: any) => hole(p, 'id'));
    if (!ids.length || ids.length !== new Set(ids).size) throw new Fehler('phasen: mindestens eine, Kennungen eindeutig (K1)');
    for (const p of a.phasen) {
      if (hole(p, 'minuten') !== null && !ganzzahl(p.minuten)) throw new Fehler(`Phase ${pyStr(p.id)}: minuten muss eine ganze Zahl ≥ 1 oder null sein`);
      for (const [rid, kap] of Object.entries(oder(hole(p, 'ressourcen'), {}))) {
        if (!ganzzahl(kap, 0)) throw new Fehler(`Phase ${pyStr(p.id)}: Kapazität ${rid} muss eine ganze Zahl ≥ 0 sein`);
      }
    }
    const teil: Record<string, any> = {};
    for (const [k, v] of Object.entries(a)) if (['anzahl', 'handlungen', 'pruefbezug', 'teilgruppen', 'ueberlappungen'].includes(k)) teil[k] = v;
    diff.validiere(teil, { handlungen: [], braucht: [] }, [], null);
    if (!wahr(hole(a, 'handlungen'))) throw new Fehler('handlungen: mindestens eine verlangte Zielhandlung (F03)');
    const f = diff.pruefeTeilgruppen(a);
    if (f.length) throw new Fehler(f.join('; '));
  }

  /** Anonyme Personenmenge, verträglich mit den angegebenen Teilgruppen und paarweisen Überlappungen (F13, D2). */
  function personen(a: any): Record<string, Set<number>> {
    let naechste = 1;
    const frei = () => {
      if (naechste > a.anzahl) return null;
      return naechste++;
    };
    const mengen = dict() as Record<string, Set<number>>;
    for (const t of hole(a, 'teilgruppen', [])) mengen[t.id] = new Set();
    for (const u of hole(a, 'ueberlappungen', [])) {
      for (let i = 0; i < u.anzahl; i++) {
        const p = frei();
        if (p === null) throw new Error('StopIteration');
        for (const t of u.teilgruppen) mengen[t].add(p);
      }
    }
    for (const t of hole(a, 'teilgruppen', [])) {
      if (mengen[t.id].size > t.anzahl) {
        throw new Fehler(`Teilgruppe ${pyStr(t.id)}: Überlappungen mehrfach gezählt; Dreifachüberlappung nicht darstellbar (D2)`);
      }
      while (mengen[t.id].size < t.anzahl) {
        const p = frei();
        if (p === null) throw new Fehler('Teilgruppen und Überlappungen passen nicht in die Lerngruppe (D1, D2)');
        mengen[t.id].add(p);
      }
    }
    const alle = Array.from({ length: a.anzahl }, (_, i) => i + 1);
    mengen.rest = ohne(alle, vereinigung(...Object.values(mengen)));
    return mengen;
  }

  // ---------------------------------------------------------------- Prüfungen je Pfad

  /** D1–D7 unverändert aus der Differenzierung, angewendet auf genau diese Verwendung. */
  function dPruefung(plan: any, e: any, mengen: Record<string, Set<number>>): [any, any[]] {
    const a = plan.anfrage, blatt = e.blatt;
    const tgs = (hole(a, 'teilgruppen', []) as any[]).filter((t) => schnitt(mengen[t.id], e.personen).size);
    if (!tgs.length) return [null, []];
    const w = blatt.werte;
    const wh: any[] = hole(w, 'handlungen', []);
    let ziel = (a.handlungen as any[]).filter((h) => wh.includes(h));
    if (!ziel.length) ziel = wh.length ? [...wh] : [...a.handlungen];
    const wirksam = wirksameAnpassungen(plan, blatt, e.personen, mengen);
    const lokal = wirksam.map((x) => {
      const y: any = {};
      for (const [k, v] of Object.entries(x)) if (!['gilt_fuer', 'ausgenommen', 'ressourcen'].includes(k)) y[k] = v;
      if (hole(y, 'handlung_nachher') === 'wie_baustein') y.handlung_nachher = wh.length ? [...wh] : null;
      return y;
    });
    const ids = new Set(tgs.map((t) => t.id));
    const anf = { anzahl: a.anzahl, handlungen: ziel, pruefbezug: hole(a, 'pruefbezug', []), teilgruppen: tgs,
      ueberlappungen: (hole(a, 'ueberlappungen', []) as any[]).filter((u) => u.teilgruppen.every((t: string) => ids.has(t))) };
    return [diff.pruefe(anf as any, { handlungen: wh, braucht: hole(w, 'braucht', []) }, lokal, null), wirksam];
  }

  function pruefePfad(plan: any, wurzel: any, mengen: Record<string, Set<number>>) {
    const a = plan.anfrage;
    const folge = a.phasen.map((p: any) => p.id);
    const z = new Zeitplan(mengen, folge);
    const alle = new Set(Array.from({ length: a.anzahl }, (_, i) => i + 1));
    z.lauf(wurzel, new Map(), alle);
    const t = new Zeitplan(mengen, folge, true);
    t.lauf(wurzel, new Map(), alle);
    const bef: Befundtupel[] = [...z.befunde], ev = z.ereignisse;
    const add = (r: string, erg: string, ort: string, text: string) => bef.push([r, erg, ort, text]);
    for (const b of blaetter(wurzel)) if (b.phase === null || b.phase === undefined) add('K1', 'offen', b.pfad, 'Keine Phase angegeben.');
    for (const n of plaetze(wurzel)) { // K16
      bef.push(...n.k16);
      if (n.pflicht && !n.kinder.length) add('K2', 'offen', wahr(n.phase) ? n.phase : n.pfad, 'Ein nicht belegter Pflichtplatz braucht noch Zeit.');
    }
    // K2 Zeit je Phase: Mindestdauern binden, typische Dauern sind Hinweis
    for (const p of a.phasen) {
      const eig = ev.filter((e) => e.phase === p.id);
      if (!eig.length) continue;
      if (eig.some((e) => !e.dauer_bekannt)) add('K2', 'offen', p.id, 'Mindestens eine Dauer ist nicht angegeben.');
      const ende = max(eig.map((e) => e.bis));
      const minuten = hole(p, 'minuten');
      if (minuten === null) add('K2', 'offen', p.id, `Verfügbare Zeit unbekannt; gebraucht werden mindestens ${ende} min.`);
      else if (ende > minuten) {
        const fest = eig.every((e) => vertrauen(e.blatt, 'dauer') === 'fest');
        add('K2', fest ? 'konflikt' : 'offen', p.id, `${ende} min gebraucht, ${minuten} min verfügbar` + (fest ? '.' : '; beruht auf ungeprüften Katalogdauern.'));
      } else if (eig.every((e) => e.dauer_bekannt)) {
        const typ = max(t.ereignisse.filter((e) => e.phase === p.id).map((e) => e.bis));
        add('K2', 'erfuellt', p.id, `Mindestens ${ende} von ${minuten} min, typisch ${typ} min` + (typ > minuten ? ' (Hinweis: typische Dauer reicht nicht).' : '.'));
      }
    }
    for (const e of ev) {
      const kat = e.blatt.baustein;
      const kmin = hole(oder(hole(kat, 'dauer'), {}), 'min');
      if (e.blatt.lokal.has('dauer') && wahr(kmin) && e.dauer_bekannt && e.bis - e.von < kat.dauer.min) {
        add('K2', hole(kat, 'review') === 'reviewed' ? 'konflikt' : 'offen', e.blatt.pfad, `Gebundene Dauer unter der Mindestdauer ${kat.dauer.min} min.`);
      }
    }
    // K3 Ressourcen, gemeinsam mit den Anpassungen (D5)
    const dErg: [any, any][] = [], belegung: Belegung[] = [];
    for (const e of ev) {
      const [erg, wirksam] = dPruefung(plan, e, mengen);
      dErg.push([e, erg]);
      for (const [rid, r] of Object.entries(oder(hole(e.blatt.werte, 'ressourcen'), {}))) {
        const m = menge(e, r, hole(e.blatt.werte, 'gruppierung'));
        if (m === null) add('K3', 'offen', `${e.blatt.pfad}:${rid}`, `${rid}: Bedarf je Gruppe, aber keine Gruppengröße angegeben.`);
        else belegung.push([rid, e, m, vertrauen(e.blatt, 'ressourcen'), null]);
      }
      for (const x of wirksam) for (const r of hole(x, 'ressourcen', [])) belegung.push([r.id, e, 1, 'fest', x.id]);
    }
    const konfliktAnp = new Set<string>();
    const phase = new Map<any, any>(a.phasen.map((p: any) => [p.id, p]));
    const paare = new Map<string, [string, string]>();
    for (const [rid, e] of belegung) paare.set(JSON.stringify([e.phase, rid]), [e.phase, rid]);
    for (const [ph, rid] of [...paare.values()].sort(tupelVergleich)) {
      const eig = belegung.filter((x) => x[0] === rid && x[1].phase === ph);
      let kap = hole(oder(hole(phase.get(ph), 'ressourcen'), {}), rid);
      if (kap === null && eig.every((x) => wahr(x[4]))) kap = 1; // wie D5: nicht angegebene Anpassungsressource hat Kapazität 1
      if (kap === null) {
        add('K3', 'offen', `${ph}:${rid}`, 'Verfügbarkeit nicht angegeben.');
        continue;
      }
      let schlimm = 'erfuellt';
      for (const t0 of [...new Set(eig.map((x) => x[1].von as number))].sort((x, y) => x - y)) {
        const akt = eig.filter((x) => x[1].von <= t0 && t0 < x[1].bis);
        const fest = akt.filter((x) => x[3] === 'fest');
        const sf = summe(fest.map((x) => x[2]));
        if (sf > kap && new Set(fest.map((x) => x[1].nr)).size > 1 && fest.some((x) => x[1].frei.length)) {
          schlimm = schlimm !== 'konflikt' ? 'offen' : schlimm; // eine andere Reihenfolge kann gehen
        } else if (sf > kap) {
          schlimm = 'konflikt';
          for (const x of akt) if (wahr(x[4])) konfliktAnp.add(`${x[1].nr}\u0000${x[4]}`);
        } else if (summe(akt.map((x) => x[2])) > kap && schlimm !== 'konflikt') schlimm = 'offen';
      }
      if (schlimm === 'erfuellt' && eig.some((x) => x[1].frei.some((f: any) => f[2] !== 'lehrkraft'))
        && [...new Set(eig.map((x) => (x[1].spanne ?? [x[1].von])[0]))].some((t0) => hoechstens(eig, t0) > kap)) {
        schlimm = 'offen'; // die Lehrkraft legt die Reihenfolge nicht fest
      }
      add('K3', schlimm, `${ph}:${rid}`, `Kapazität ${pyStr(kap)}` + (schlimm === 'erfuellt' ? '.' : schlimm === 'konflikt' ? ' wird gleichzeitig überschritten.'
        : ' kann gleichzeitig überschritten werden.'));
    }
    // K4 Anschlüsse je Person
    const start = new Set(hole(a, 'startartefakte', []));
    const kanten: [any, any, string][] = [];
    for (const e of ev) {
      for (const art of hole(e.blatt.werte, 'konsumiert', [])) {
        if (start.has(art)) continue;
        const erz: [any, any][] = [];
        for (const v of ev) {
          for (const p of hole(v.blatt.werte, 'produziert', [])) {
            if (p.id === art && tupelVergleich([v.idx, v.bis], [e.idx, e.von]) <= 0 && v.nr < e.nr && vorherSicher(v, e)) erz.push([v, p]);
          }
        }
        let gedeckt = new Set<number>();
        for (const [v, p] of erz) gedeckt = vereinigung(gedeckt, p.reichweite === 'gemeinsam' ? e.personen : schnitt(v.personen, e.personen));
        if ([...e.personen].every((x) => gedeckt.has(x as number))) {
          add('K4', 'erfuellt', `${e.blatt.pfad}:${art}`, `Anschluss ${art}.`);
          for (const [v] of erz) kanten.push([v, e, art]);
        } else {
          add('K4', 'offen', `${e.blatt.pfad}:${art}`, `Offener Anschluss: ${art} fehlt für ${ohne(e.personen, gedeckt).size} Person(en).`);
        }
      }
    }
    // K14 Teilgruppen über die Komposition
    const stand: Record<string, any[]> = dict();
    for (const t0 of hole(a, 'teilgruppen', [])) stand[t0.id] = [];
    const geaendert = new Map<string, Set<string>>();
    for (const [e, erg] of dErg) {
      if (!erg) continue;
      for (const [tid, s] of Object.entries<any>(erg.teilgruppen)) {
        let st = s.stand, gruende = [...s.gruende];
        const vorr = new Set<string>(Object.values<any>(s.bedarfe).map((b) => b.vorrang).filter((v) => wahr(v)));
        if (st === 'gestützt' && (hole(e.blatt.baustein, 'review') !== 'reviewed' || !hatK(e.blatt.werte, 'braucht'))) {
          st = 'zu klären';
          gruende = [...gruende, 'Bedarfe des Bausteins nicht geprüft oder nicht angegeben (F15).'];
        }
        if ([...vorr].some((v) => konfliktAnp.has(`${e.nr}\u0000${v}`))) {
          st = 'zu klären';
          gruende = [...gruende, 'Ressourcenkonflikt im Gesamtplan (D5, K3).'];
        }
        stand[tid].push({ ort: e.blatt.pfad, stand: st, gruende, vorrang: sortiere(vorr) });
        if (st === 'nicht gedeckt') geaendert.set(`${e.nr}\u0000${tid}`, new Set());
        for (const v of sortiere(vorr)) {
          if (erg.anpassungen[v].zielwirkung === 'verändert') {
            const x = plan.anpassungen.find((y: any) => y.id === v);
            geaendert.set(`${e.nr}\u0000${tid}`, Array.isArray(x.handlung_nachher) ? new Set(x.handlung_nachher) : new Set());
          }
        }
      }
    }
    // K5 Zielhandlung je Person (nicht nur irgendwo im Plan)
    const signaturen = new Map<string, { sig: string[]; pers: Set<number> }>();
    for (let p = 1; p <= a.anzahl; p++) {
      const sig = Object.keys(mengen).filter((t0) => t0 !== 'rest' && mengen[t0].has(p));
      const k = JSON.stringify(sortiere(sig));
      if (!signaturen.has(k)) signaturen.set(k, { sig, pers: new Set() });
      signaturen.get(k)!.pers.add(p);
    }
    const nrJeBlatt = new Map<any, any[]>();
    for (const e of ev) {
      if (!nrJeBlatt.has(e.blatt)) nrJeBlatt.set(e.blatt, []);
      nrJeBlatt.get(e.blatt)!.push(e);
    }

    /** (sicher geprüft, möglich, widerlegbar) für eine Person dieser Signatur. Fehlende oder ungeprüfte F03 widerlegt nichts. */
    function handlungen(n: any, sig: string[], pers: Set<number>): [Set<string>, Set<string>, boolean] {
      if (n.art === 'blatt') {
        const es = (nrJeBlatt.get(n) ?? []).filter((e) => schnitt(pers, e.personen).size);
        if (n.beteiligung === 'beobachten') return [new Set(), new Set(), true];
        const h = new Set<string>(hole(n.werte, 'handlungen', []));
        const geprueft = hole(n.baustein, 'review') === 'reviewed';
        let sicher = geprueft ? new Set(h) : new Set<string>();
        for (const e of es) {
          for (const t0 of sig) {
            const g = geaendert.get(`${e.nr}\u0000${t0}`);
            sicher = schnitt(sicher, g ?? sicher);
          }
        }
        return [sicher, h, geprueft && h.size > 0];
      }
      if (n.art === 'platz' && n.pflicht && !n.kinder.length) return [new Set(), new Set(), false]; // noch nicht bestimmt
      let teile: [Set<string>, Set<string>, boolean][];
      if (n.art === 'flow.parallel' && n.modus === 'teilgruppen') {
        const wer = new Set(sig.length ? sig : ['rest']);
        teile = n.kinder.filter((k: any) => (n.zuweisung[k.pfad] as string[]).some((x) => wer.has(x))).map((k: any) => handlungen(k, sig, pers));
        if (!teile.length) return [new Set(), new Set(), true];
      } else if (n.art === 'flow.parallel' && n.modus === 'aufteilung') { // Zuteilung offen: nur was jeder Weg enthält
        teile = n.kinder.map((k: any) => handlungen(k, sig, pers));
        return [teile.map((x) => x[0]).reduce((s, x) => schnitt(s, x)), teile.map((x) => x[1]).reduce((s, x) => schnitt(s, x)), teile.every((x) => x[2])];
      } else teile = n.kinder.map((k: any) => handlungen(k, sig, pers));
      return [vereinigung(...teile.map((x) => x[0])), vereinigung(...teile.map((x) => x[1])), teile.every((x) => x[2])];
    }

    for (const { sig, pers } of [...signaturen.values()].sort((x, y) => tupelVergleich(sortiere(x.sig), sortiere(y.sig)))) {
      const [sicher, moeglich, widerlegbar] = handlungen(wurzel, sig, pers);
      const wer = sortiere(sig).join('+') || 'rest';
      for (const h of a.handlungen) {
        if (sicher.has(h)) add('K5', 'erfuellt', `${wer}:${h}`, `${h} wird selbst ausgeführt.`);
        else if (moeglich.has(h)) {
          add('K5', 'offen', `${wer}:${h}`, `${h} ist vorgesehen, aber nicht gesichert (ungeprüfter Baustein, offene Anpassung oder zugestimmte Zieländerung).`);
        } else if (!widerlegbar) add('K5', 'offen', `${wer}:${h}`, `${h} ist nicht angegeben; mindestens ein Baustein ohne geprüfte Handlungen (F03).`);
        else add('K5', 'konflikt', `${wer}:${h}`, `${h} wird von ${pers.size} Person(en) in keinem Modul selbst ausgeführt.`);
      }
    }
    // K6 Gruppengröße nach der Modulwahl, K12 Gruppenbildung
    const gesehen = new Map<string, any>();
    for (const e of ev) {
      const w = e.blatt.werte, n = e.personen.size, pfad = e.blatt.pfad;
      const g = hole(w, 'gruppe');
      if (g === null) add('K6', 'offen', pfad, 'Gruppengröße des Bausteins unbekannt.');
      else if (n < g.min || (hole(g, 'max') !== null && n > g.max)) {
        add('K6', vertrauen(e.blatt, 'gruppe') === 'fest' ? 'konflikt' : 'offen', pfad,
          `${n} Person(en), Baustein sieht ${pyStr(g.min)}–${hole(g, 'max') !== null ? pyStr(g.max) : '∞'} vor.`);
      } else add('K6', 'erfuellt', pfad, `${n} Person(en).`);
      const gr = hole(w, 'gruppierung');
      if (wahr(gr)) {
        const mi = gr.groesse.min, ma = gr.groesse.max;
        const fest = vertrauen(e.blatt, 'gruppierung') === 'fest';
        const geht = aufrunden(n, ma) * mi <= n;
        if (!geht) add('K12', fest ? 'konflikt' : 'offen', pfad, `${n} Person(en) lassen sich nicht in Gruppen zu ${mi}–${ma} teilen.`);
        else if (wahr(hole(gr, 'themen')) && gr.themen > mi) {
          add('K12', fest ? 'konflikt' : 'offen', pfad, `${pyStr(gr.themen)} Themen brauchen Gruppen mit mindestens ${pyStr(gr.themen)} Personen, erlaubt sind ab ${mi}.`);
        } else if (wahr(hole(gr, 'bezug')) && ![...gesehen].some(([k, v]) => (k === gr.bezug || k.endsWith('/' + gr.bezug)) && vorherSicher(v, e))) {
          add('K12', 'offen', pfad, `Bezugsgruppierung ${pyStr(gr.bezug)} kommt vorher nicht vor.`);
        } else add('K12', 'erfuellt', pfad, 'Gruppenbildung möglich.');
        gesehen.set(pfad, e);
      }
    }
    // K10 Mehrfachverwendung nur mit Lernfunktion (E47 der App 2.3)
    const jePfadBlatt = new Map<string, any>();
    for (const e of ev) jePfadBlatt.set(e.blatt.pfad, e.blatt);
    const jeBaustein = new Map<string, any[]>();
    for (const b of jePfadBlatt.values()) {
      if (!jeBaustein.has(b.baustein.id)) jeBaustein.set(b.baustein.id, []);
      jeBaustein.get(b.baustein.id)!.push(b);
    }
    for (const [bid, bs] of [...jeBaustein].sort((x, y) => pyVergleich(x[0], y[0]))) {
      const ohneF = bs.filter((b) => !wahr(b.lernfunktion)).map((b) => b.pfad);
      if (bs.length > 1 && ohneF.length) add('K10', 'offen', bid, `${bs.length}-mal verwendet, davon ${ohneF.length} ohne Lernfunktion.`);
    }
    // K8 Angebotsgröße
    const gr = oder(hole(a, 'angebotsgroesse'), {});
    const bl = [...jePfadBlatt.values()];
    if ((oder(hole(gr, 'minuten_je_termin'), 0) as number) >= 180) {
      const gran = bl.map((b) => hole(b.baustein, 'granularitaet'));
      const ok = bl.length > 1 || gran.some((x) => x === 'sequence' || x === 'programme');
      add('K8', ok ? 'erfuellt' : gran.length === 1 && gran[0] === null ? 'offen' : 'konflikt', 'plan', 'Block ab 180 min verlangt sequence oder programme.');
    }
    return { bef, stand, ev, kanten };
  }

  function validiereAnpassungen(plan: any, pfade: Set<string>): void {
    const tg = hole(plan.anfrage, 'teilgruppen', []);
    const ids = tg.map((t: any) => t.id);
    const roh: any[] = [];
    for (const a of hole(plan, 'anpassungen', [])) {
      for (const ort of [hole(a, 'gilt_fuer'), ...hole(a, 'ausgenommen', [])]) {
        if (ort !== null && !pfade.has(ort)) throw new Fehler(`Anpassung ${pyStr(hole(a, 'id'))}: unbekannter Ort ${pyRepr(ort)} (K14)`);
      }
      if (!ids.some((i: unknown) => pyGleich(i, hole(a, 'teilgruppe')))) throw new Fehler(`Anpassung ${pyStr(hole(a, 'id'))}: unbekannte Teilgruppe (D3)`);
      for (const r of hole(a, 'ressourcen', [])) {
        if (typeof hole(r, 'id') !== 'string') throw new Fehler(`Anpassung ${pyStr(hole(a, 'id'))}: Ressource ohne Kennung`);
      }
      const y: any = {};
      for (const [k, v] of Object.entries(a)) if (!['gilt_fuer', 'ausgenommen', 'ressourcen'].includes(k)) y[k] = v;
      if (hole(y, 'handlung_nachher') === 'wie_baustein') y.handlung_nachher = [];
      roh.push(y);
    }
    diff.validiere({ anzahl: plan.anfrage.anzahl, teilgruppen: tg }, { handlungen: [], braucht: [] }, roh, null);
  }

  /** Sichten auf einen Weg (den ersten konfliktfreien): Granularität, Zeitanteile. Abgeleitet, nie gespeichert. */
  function ableitung(wurzel: any, ev: any[]): Record<string, any> {
    const tiefe = (n: any): number =>
      (n.art === 'zusammengesetzt' || n.art === 'blatt' ? 1 : 0) + (n.kinder ?? []).reduce((m: number, k: any) => Math.max(m, tiefe(k)), 0);
    const phasen = new Set(ev.map((e) => e.phase));
    const bl = new Set(ev.map((e) => e.blatt.pfad));
    const art = bl.size === 1 ? 'activity' : phasen.size >= 3 ? 'programme' : 'sequence';
    const zeit = dict(), funktion = dict();
    for (const e of ev) {
      const d = e.bis - e.von;
      const s = (oder(hole(e.blatt.werte, 'sozialform'), ['ohne Angabe']) as string[]).join('+');
      zeit[s] = (zeit[s] ?? 0) + d;
      const f = wahr(e.blatt.lernfunktion) ? e.blatt.lernfunktion : 'ohne Angabe';
      funktion[f] = (funktion[f] ?? 0) + d;
    }
    const jePhase = dict();
    for (const p of sortiere(phasen)) jePhase[p] = max(ev.filter((e) => e.phase === p).map((e) => e.bis));
    return { angebotsgroesse: art, einbettungstiefe: tiefe(wurzel), verwendungen: bl.size, minuten_je_phase: { ...jePhase },
      minuten_je_sozialform: { ...zeit }, minuten_je_lernfunktion: { ...funktion },
      hinweis: 'abgeleitete Sicht; eine kooperative Teilaktivität macht das Ganze nicht kooperativ (F20 braucht eine eigene Aussage)' };
  }

  /** Prüft einen Plan nach K1–K16. katalog: Kennung -> Baustein. */
  function pruefePlan(plan: Plan31, katalog: Katalog31): Ergebnis31 {
    const a = hole(plan, 'anfrage');
    if (!istDict(a)) throw new Fehler('anfrage fehlt');
    validiereAnfrage(a);
    const mengen = personen(a);
    const { wurzel, pfade: knotenpfade } = entfalte(plan, katalog);
    validiereAnpassungen(plan, knotenpfade);
    let pfade = nimm(pfadeVon(wurzel), MAX_PFADE + 1);
    const vollstaendig = pfade.length <= MAX_PFADE && !wahlInWiederholung(wurzel);
    pfade = pfade.slice(0, MAX_PFADE);
    const jePfad: [Entscheidung[], Befundtupel[]][] = [];
    const staende: Record<string, Record<string, any>> = dict();
    for (const t of Object.keys(mengen)) if (t !== 'rest') staende[t] = dict();
    let erste: [any, any[], any[], boolean] | null = null;
    for (const [w, e] of pfade) {
      const { bef, stand, ev, kanten } = pruefePfad(plan, w, mengen);
      jePfad.push([e, bef]);
      const gut = !bef.some((x) => x[1] === 'konflikt');
      if (erste === null || (gut && !erste[3])) erste = [w, ev, kanten, gut];
      for (const [t, l] of Object.entries(stand)) {
        for (const x of l) {
          const alt = staende[t][x.ort];
          if (alt === undefined || STAND.indexOf(x.stand) > STAND.indexOf(alt.stand)) staende[t][x.ort] = x;
        }
      }
    }
    const befunde = zusammenfassen(jePfad);
    if (!vollstaendig) {
      befunde.push({ regel: 'K11', ergebnis: 'offen', ort: 'plan', text: `Nicht alle Wege geprüft (mehr als ${MAX_PFADE} oder Auswahl innerhalb einer Wiederholung).` });
    }
    const teilgruppen = dict();
    for (const [t, jeOrt] of Object.entries(staende)) {
      const ws = Object.values(jeOrt).map((x) => x.stand);
      const st = ws.length ? maxNach(ws, (x) => STAND.indexOf(x)) : 'zu klären';
      teilgruppen[t] = { stand: st, verwendungen: sortiere(Object.keys(jeOrt)).map((k) => jeOrt[k]) };
      if (st !== 'gestützt') befunde.push({ regel: 'K14', ergebnis: 'offen', ort: t, text: `Keine Zusage für diese Teilgruppe: ${st} (D7).` });
      else if (Object.keys(jeOrt).length) befunde.push({ regel: 'K14', ergebnis: 'erfuellt', ort: t, text: 'Anpassungen an jeder Verwendung gestützt.' });
    }
    const alle = new Map<string, any>();
    for (const [w] of pfade) for (const b of blaetter(w)) alle.set(b.pfad, b);
    const ungeprueft = sortiere([...alle].filter(([, b]) => hole(b.baustein, 'review') !== 'reviewed').map(([p]) => p));
    const erg = new Set(befunde.map((b) => b.ergebnis));
    let status: Ergebnis31['status'] = erg.has('konflikt') ? 'konflikt' : erg.has('offen') || ungeprueft.length ? 'bedingt' : 'im geprüften Umfang durchführbar';
    if (hole(plan, 'herkunft') === 'vorlage_2_1') {
      const kern = befunde.filter((b) => ['K1', 'K2', 'K3', 'K4', 'K5', 'K6', 'K7', 'K8'].includes(b.regel));
      if (kern.some((b) => b.ergebnis !== 'erfuellt') || ungeprueft.length) {
        befunde.push({ regel: 'K9', ergebnis: 'offen', ort: 'plan', text: 'Ungeprüfte Vorlage: K1–K8 nicht vollständig bestanden.' });
        status = status !== 'konflikt' ? 'bedingt' : status;
      }
    }
    return {
      regelversion: KOMPOSITION31_VERSION, status, full_plan_validated: status === 'im geprüften Umfang durchführbar' && vollstaendig,
      befunde: befunde.sort((x, y) => Number(x.regel.slice(1)) - Number(y.regel.slice(1)) || pyVergleich(x.ort, y.ort)),
      teilgruppen: { ...teilgruppen }, wege: pfade.length, wege_vollstaendig: vollstaendig, ungepruefte_bausteine: ungeprueft,
      ableitung: ableitung(wurzel, erste![1]), zusagegrenze: ZUSAGEGRENZE_KOMPOSITION, _erster_pfad: erste
    };
  }

  /** Erster konfliktfreier Weg (sonst der erste) als flacher Plan nach composition_3.0.schema.json (Sekunden, anonyme Personen). */
  function exportiere30(plan: Plan31, katalog: Katalog31): Record<string, any> {
    const [w, ev, kanten] = pruefePlan(plan, katalog)._erster_pfad as [any, any[], [any, any, string][], boolean];
    if ([...plaetze(w)].some((n) => n.pflicht && !n.kinder.length)) throw new Fehler('Export verlangt belegte Pflichtplätze (K16)');
    const a = plan.anfrage;
    if (ev.some((e) => !e.dauer_bekannt)) throw new Fehler('Export verlangt eine Dauer je Verwendung');
    const offset = new Map<any, number>(), fenster: any[] = [];
    let t = 0;
    for (const p of a.phasen) {
      const bis = ev.filter((e) => e.phase === p.id).map((e) => e.bis as number);
      const laenge = oder(hole(p, 'minuten'), bis.length ? max(bis) : 1);
      offset.set(p.id, t);
      fenster.push({ id: p.id, start: t * 60, end: (t + laenge) * 60, location: hole(p, 'ort', p.id) });
      t += laenge;
    }
    const ort = new Map<any, any>(a.phasen.map((p: any) => [p.id, hole(p, 'ort', p.id)]));
    const aid = (e: any) => `${e.blatt.pfad}#${e.nr}`;
    const res = dict(), akt: any[] = [];
    for (const e of ev) {
      const bedarf = dict();
      for (const [rid, r] of Object.entries(oder(hole(e.blatt.werte, 'ressourcen'), {}))) {
        const m = menge(e, r, hole(e.blatt.werte, 'gruppierung'));
        if (wahr(m)) bedarf[`${rid}@${e.phase}`] = m;
      }
      for (const rid of Object.keys(bedarf)) {
        const ph = a.phasen.find((p: any) => p.id === e.phase);
        res[rid] = { id: rid, capacity: hole(oder(hole(ph, 'ressourcen'), {}), rid.slice(0, rid.lastIndexOf('@'))), location: ort.get(e.phase) };
      }
      akt.push({ id: aid(e), window_ref: e.phase, location: ort.get(e.phase), start: (offset.get(e.phase)! + e.von) * 60,
        end: (offset.get(e.phase)! + e.bis) * 60, participant_ids: [...e.personen].sort((x: number, y: number) => x - y).map((p) => `person:${p}`),
        resource_demands: { ...bedarf }, participation: e.blatt.beteiligung === 'ausfuehren' ? 'perform' : 'observe' });
    }
    const artefakt = (x: string) => ({ artifact_ref: x, version: '1', contract_ref: `contract:${x}` });
    const quelle = [hole(plan, 'id', 'plan') + '@' + hole(plan, 'version', '1')];
    return {
      id: hole(plan, 'id', 'plan'), revision: hole(plan, 'version', '1'),
      schedule: { id: 'schedule:1', windows: fenster, resources: Object.values(res), activities: akt,
        participant_ids: Array.from({ length: a.anzahl }, (_, i) => `person:${i + 1}`), required_active_seconds: 60, source_refs: quelle },
      artifacts: ev.map((e) => ({ activity_ref: aid(e), inputs: hole(e.blatt.werte, 'konsumiert', []).map(artefakt),
        outputs: hole(e.blatt.werte, 'produziert', []).map((p: any) => artefakt(p.id)), outputs_complete: true })),
      dependencies: kanten.map(([v, e, x]) => ({ producer: aid(v), consumer: aid(e), ...artefakt(x) })),
      occurrences: ev.map((e) => ({ occurrence_ref: `occ:${aid(e)}`, pattern_ref: e.blatt.baustein.id,
        variant_ref: `${e.blatt.baustein.id}@${pyStr(hole(e.blatt.baustein, 'version', '1'))}`, activity_refs: [aid(e)],
        required_core_roles: ['role.learner'], role_bindings: { 'role.learner': aid(e) } })),
      source_refs: quelle
    };
  }

  /** Führt eine Planänderung auf die geänderten Befunde und zurückgezogenen Zusagen zurück (Q-P08). */
  function aenderungswirkung(alt: Plan31, neu: Plan31, katalog: Katalog31): Record<string, any> {
    const a = pruefePlan(alt, katalog), b = pruefePlan(neu, katalog);
    const bef = (r: Ergebnis31) => new Map(r.befunde.map((x) => [JSON.stringify([x.regel, x.ort]), x.ergebnis as string]));
    const tg = (r: Ergebnis31) => new Map(Object.entries(r.teilgruppen).map(([t, x]) => [t, x.stand]));
    const unterschied = (v: Map<string, string>, n: Map<string, string>, ordne: (x: string, y: string) => number) =>
      [...new Set([...v.keys(), ...n.keys()])].sort(ordne).filter((k) => v.get(k) !== n.get(k)).map((k) => [k, v.get(k) ?? null, n.get(k) ?? null] as const);
    const ta = tg(a), tb = tg(b);
    const tgOut = dict();
    for (const [t, v, n] of unterschied(ta, tb, pyVergleich)) tgOut[t] = { vorher: v, nachher: n };
    return {
      status: [a.status, b.status], full_plan_validated: [a.full_plan_validated, b.full_plan_validated],
      befunde: unterschied(bef(a), bef(b), (x, y) => tupelVergleich(JSON.parse(x), JSON.parse(y))).map(([k, v, n]) => {
        const [regel, ort] = JSON.parse(k);
        return { regel, ort, vorher: v, nachher: n };
      }),
      teilgruppen: { ...tgOut },
      zurueckgezogen: [...sortiere([...ta].filter(([t, st]) => st === 'gestützt' && tb.get(t) !== 'gestützt').map(([t]) => t)),
        ...(a.full_plan_validated && !b.full_plan_validated ? ['plan'] : [])]
    };
  }

  function oeffentlich(erg: Ergebnis31): Ergebnis31 {
    const out: any = {};
    for (const [k, v] of Object.entries(erg)) if (!k.startsWith('_')) out[k] = v;
    return out;
  }

  return {
    pruefePlan, oeffentlich, materialisiere: (bid, katalog) => materialisiere(bid, katalog), variantenwirkung, bausteinAusDatenbank,
    bausteineAusDatenbank, exportiere30, aenderungswirkung, ableitung, diff, entfalte, personen
  };
}
