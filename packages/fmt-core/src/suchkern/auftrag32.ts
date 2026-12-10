/**
 * FMT 3.2: Planungsaufträge, die unterschiedlich vollständig angegeben sind; portiert aus der Python-Referenz
 * `baukasten/auftrag32.py`. Liegt über der Komposition 3.1 (`komposition31.ts`) und ändert dort nichts. Ein Auftrag
 * besteht aus Angaben mit Herkunft und einem Ablauf, der auch fehlen darf. Regeln AU1–AU13, K17 (Wechselzeit),
 * K18 (Abstand), K19 (Abschnitte) und Hinweise H1–H5 stehen in regeln/auftragsregeln_3.2.json.
 *
 *   Was nicht genannt ist, wird nie ergänzt                  -> "offen" mit Ursache
 *   Was angenommen ist, wirkt nur in der Vorschau            -> der gesicherte Stand kennt keine Annahme
 *   Zahlen mit Spanne oder ohne Angabe                       -> jeder Wert wird geprüft, nur Übereinstimmendes gilt
 *   Hinweise ändern nie einen Befund und nie den Status
 *
 * Zustandslos: Auftrag und Katalog werden nie verändert. Wo die Referenz Knoten eines Katalogbausteins umschreibt (K19,
 * Abschnitt in einem belegten Platz), arbeitet dieser Port auf einer Kopie des Katalogs je Aufruf.
 * Keine Aussage über Lernwirksamkeit, Materialqualität oder Eignung für einzelne Lernende.
 */
/* eslint-disable @typescript-eslint/no-explicit-any */
import {
  blaetter, dict, erstelleKomposition31Intern, SuchkernKompositionFehler, ganzzahl, hatK, hole, istDict, MAX_PFADE, oder, pfadeVon,
  plaetze, schluessel, sortiere, STAND, tupelVergleich, vertrauen, wahlInWiederholung, wahr, Zeitplan, zusammenfassen,
  KOMPOSITION_GRENZEN, ZUSAGEGRENZE_KOMPOSITION, type Katalog31, type Komposition31Daten
} from './komposition31.js';
import { pyFloatRepr, pyGleich, pyRepr, pyStr, pyVergleich } from './pythonform.js';

const Fehler = SuchkernKompositionFehler;
export const AUFTRAG32_VERSION = '3.2.0';
const PRUEFBEREICH: [number, number] = [1, 60]; // technischer Bereich bei fehlender Anzahl, keine Annahme über die Lerngruppe
const MAX_WERTE = 100; // so viele Anzahlen werden höchstens einzeln geprüft
const STAENDE = ['genannt', 'abgeleitet', 'angenommen', 'egal', 'unbekannt'];
const EINZELN = new Set(['anzahl', 'zeit', 'phasen', 'handlungen', 'teilgruppen', 'ueberlappungen', 'pruefbezug', 'wechselzeit', 'abstaende',
  'vorwissen', 'angebotsgroesse', 'startartefakte']);
const MEHRFACH = ['ausschluss', 'frei', 'kontext', 'ressource', 'wunsch']; // sortiert wie sorted(MEHRFACH)
const ABLEITUNG = ['stunden_in_minuten', 'summe', 'produkt'];
const VORWISSEN = ['keins', 'solide', 'gemischt'];
const URSACHEN = ['widerspruch', 'angabe', 'entscheidung', 'entwurf', 'katalog'];
const ERFASST = ['cap.read_content', 'cap.create_text']; // nur diese Bedarfe erfasst der Katalog je Baustein (F15)
const KAPAZITAET = ['je_person', 'vorhanden']; // statt einer Zahl: genug für alle; mindestens einmal da
const ZAHLWORT: Record<string, number> = dict();
'null ein zwei drei vier fünf sechs sieben acht neun zehn elf zwölf'.split(' ').forEach((w, i) => (ZAHLWORT[w] = i));
for (const w of 'kein keine keinen keiner keinem ohne'.split(' ')) ZAHLWORT[w] = 0;
for (const w of 'eine einen einer einem eins'.split(' ')) ZAHLWORT[w] = 1;
const FRAGE: Record<string, string> = {
  handlungen: 'Was sollen die Lernenden am Ende selbst tun können?', zeit: 'Wie viel Zeit steht zur Verfügung?',
  anzahl: 'Wie viele Lernende nehmen teil?', ressource: 'Ist das vorhanden, und wie oft: {was}?',
  teilgruppen: 'Wie viele Lernende gehören zu {was}?', abstaende: 'An welchen Tagen liegen die Phasen?',
  phasen: 'Wie verteilen sich die Schritte und die Zeit auf die Phasen?', widerspruch: 'Zu {was} stehen verschiedene Angaben. Welche gilt?',
  entscheidung: 'Wie soll hier entschieden werden: {was}?'
};
const RANG = ['widerspruch', 'handlungen', 'zeit', 'anzahl', 'ressource', 'teilgruppen', 'entscheidung', 'phasen', 'abstaende'];

export type Auftrag32 = Record<string, any>;
export interface Auftrag32Pruefung {
  pruefeAuftrag(auftrag: Auftrag32, katalog: Katalog31): Record<string, any>;
}

// ---------------------------------------------------------------- Python-Hilfen

/** str.casefold() für deutsche Texte */
const casefold = (s: string): string => s.toLowerCase().replace(/ß/g, 'ss');
const norm = (s: string): string => casefold(s.replace(/\s+/gu, ' ').trim());
const summe = (xs: number[]): number => xs.reduce((s, x) => s + x, 0);
const max = (xs: number[]): number => xs.reduce((m, x) => (x > m ? x : m));
const kopie = <T>(x: T): T => (x === undefined ? x : structuredClone(x));
/** x in container (Liste: ==, dict: Schlüssel) */
const enthaelt = (c: unknown, x: unknown): boolean =>
  Array.isArray(c) ? c.some((y) => pyGleich(y, x)) : istDict(c) ? hatK(c, x) : typeof c === 'string' && typeof x === 'string' && c.includes(x);
/** format(x, 'g') */
function formatG(x: number): string {
  if (Number.isInteger(x) && Math.abs(x) < 1e6) return String(x);
  if (x === 0) return '0';
  const e = Math.floor(Math.log10(Math.abs(x)));
  if (e < -4 || e >= 6) {
    const [m, ex] = x.toExponential(5).split('e');
    const mm = m.includes('.') ? m.replace(/0+$/, '').replace(/\.$/, '') : m;
    const n = Number(ex);
    return `${mm}e${n < 0 ? '-' : '+'}${String(Math.abs(n)).padStart(2, '0')}`;
  }
  const s = x.toPrecision(6);
  return s.includes('.') ? s.replace(/0+$/, '').replace(/\.$/, '') : s;
}

// ---------------------------------------------------------------- Angaben: Form, Herkunft, Beleg (AU1, AU2, AU6)

/** Zahlen in einem Beleg: Ziffern (auch 1,5) und kleine Zahlwörter. */
function zahlen(s: string): number[] {
  const out = [...s.matchAll(/\d+(?:[.,]\d+)?/g)].map((m) => Number(m[0].replace(',', '.')));
  return out.concat([...casefold(s).matchAll(/[a-zäöüß]+/g)].map((m) => m[0]).filter((w) => hatK(ZAHLWORT, w)).map((w) => ZAHLWORT[w]));
}

/** Alle ganzen Zahlen eines Werts, ohne Tage (die nennt der Plan, nicht der Text). */
function* ganze(o: unknown): Generator<number> {
  if (istDict(o)) {
    for (const [k, v] of Object.entries(o)) if (k !== 'tag') yield* ganze(v);
  } else if (Array.isArray(o)) {
    for (const v of o) yield* ganze(v);
  } else if (typeof o === 'number' && Number.isInteger(o)) yield o;
}

/** Ganze Zahl oder {min, max} -> (min, max). */
function spanne(w: any, ort: string): [number, number] {
  let mi: any, ma: any;
  if (istDict(w) && Object.keys(w).length === 2 && hatK(w, 'min') && hatK(w, 'max')) [mi, ma] = [w.min, w.max];
  else mi = ma = w;
  if (!ganzzahl(mi) || !ganzzahl(ma) || mi > ma) throw new Fehler(`${ort}: ganze Zahl ≥ 1 oder {min, max} (AU5)`);
  return [mi, ma];
}

function pruefeBeleg(a: any, text: any): void {
  const ort = `Angabe ${pyStr(a.feld)}`, beleg = hole(a, 'beleg');
  if (hole(a, 'quelle') === 'formular') return;
  if (text === null) throw new Fehler(`${ort}: ohne Text nur Angaben mit quelle 'formular' (AU2)`);
  if (typeof beleg !== 'string' || !beleg.trim() || !norm(text).includes(norm(beleg))) throw new Fehler(`${ort}: Beleg ${pyRepr(beleg)} steht nicht im Text (AU2)`);
  const da = zahlen(beleg), soll = [...ganze(a.wert)];
  if (a.stand === 'genannt') {
    const fehlt = soll.filter((z) => !da.includes(z));
    if (fehlt.length) throw new Fehler(`${ort}: Zahl ${pyRepr(fehlt)} steht nicht im Beleg ${pyRepr(beleg)} (AU2)`);
    return;
  }
  const r = oder(hole(a, 'regel'), {});
  const werte: any[] = oder(hole(r, 'werte'), []);
  if (!ABLEITUNG.includes(hole(r, 'art')) || !werte.length || werte.some((x) => !da.some((z) => pyGleich(z, x)))) {
    throw new Fehler(`${ort}: abgeleitet braucht regel (${ABLEITUNG.join(' | ')}) mit Werten aus dem Beleg; alles andere ist eine Annahme (AU2)`);
  }
  const genutzt = r.art === 'stunden_in_minuten' ? [werte[0]] : r.art === 'summe' ? werte : [werte[0], werte[werte.length - 1]];
  const erg = r.art === 'stunden_in_minuten' ? werte[0] * 60 : r.art === 'summe' ? summe(werte) : werte[0] * werte[werte.length - 1];
  const istFloat = genutzt.some((x) => typeof x === 'number' && !Number.isInteger(x)); // Python: float bleibt float
  const n = ({ stunden_in_minuten: 1, produkt: 2 } as Record<string, number>)[r.art] ?? werte.length;
  if (werte.length !== n || soll.length !== 1 || soll[0] !== erg) {
    throw new Fehler(`${ort}: ${r.art} ergibt ${istFloat ? pyFloatRepr(erg) : pyStr(erg)}, angegeben ist ${pyRepr(soll)} (AU2)`);
  }
}

function pruefeWert(a: any, facetten?: ReadonlySet<string>): void {
  const f = a.feld, w = a.wert, ort = `Angabe ${pyStr(a.feld)}`;
  if (f === 'anzahl' || f === 'zeit') {
    const [mi, ma] = spanne(w, ort);
    if (f === 'anzahl' && ma - mi >= MAX_WERTE) throw new Fehler(`${ort}: Spanne größer als ${MAX_WERTE} Werte (AU5)`);
  } else if (f === 'wechselzeit') spanne(w, ort);
  else if (f === 'vorwissen' && !VORWISSEN.includes(w)) throw new Fehler(`${ort}: ${VORWISSEN.join(' | ')}`);
  else if (f === 'ressource' && (!istDict(w) || Object.keys(w).some((k) => !['id', 'kapazitaet', 'phase'].includes(k)) || typeof hole(w, 'id') !== 'string'
    || !(KAPAZITAET.includes(hole(w, 'kapazitaet')) || ganzzahl(hole(w, 'kapazitaet'), 0)))) {
    throw new Fehler(`${ort}: id und kapazitaet (Zahl ≥ 0, ${KAPAZITAET.join(' | ')}), optional phase`);
  } else if ((f === 'ausschluss' || f === 'wunsch') && (!istDict(w) || Object.keys(w).length !== 2 || !hatK(w, 'art') || !hatK(w, 'wert')
    || !(f === 'ausschluss' ? ['baustein', 'sozialform', 'ressource'] : ['baustein']).includes(w.art))) {
    throw new Fehler(`${ort}: art und wert (AU7)`);
  } else if (f === 'kontext' && istDict(w) && hatK(w, 'facette')) {
    // Facetten-ID aus dem Register (seit 4.1); der frühere F-Code unter `merkmal` bleibt gültig.
    if (Object.keys(w).length !== 2 || !hatK(w, 'wert') || typeof w.facette !== 'string' || !(facetten?.has(w.facette) ?? /^[a-z_]+\.[a-z_]+$/.test(w.facette))) {
      throw new Fehler(`${ort}: facette (ID aus dem Facettenregister, GET /api/facets) und wert; früher merkmal F01–F55 (AU8)`);
    }
  } else if (f === 'kontext' && (!istDict(w) || Object.keys(w).length !== 2 || !hatK(w, 'merkmal') || !hatK(w, 'wert')
    || !/^F(0[1-9]|[1-4]\d|5[0-5])$/.test(pyStr(hole(w, 'merkmal'))))) {
    throw new Fehler(`${ort}: merkmal F01–F55 und wert (AU8)`);
  } else if (f === 'frei' && (typeof w !== 'string' || !w.trim())) throw new Fehler(`${ort}: Text (AU8)`);
  else if (f === 'abstaende') {
    for (const x of Array.isArray(w) && w.length ? w : [null]) {
      if (!istDict(x) || Object.keys(x).some((k) => !['von', 'bis', 'min_tage', 'max_tage'].includes(k)) || !hatK(x, 'von') || !hatK(x, 'bis')
        || Object.keys(x).length < 3 || ['min_tage', 'max_tage'].some((t) => hatK(x, t) && !ganzzahl(x[t], 0))) {
        throw new Fehler(`${ort}: je Eintrag von, bis und min_tage und/oder max_tage (K18)`);
      }
    }
  } else if (f === 'teilgruppen') {
    const ids = Array.isArray(w) ? w.filter(istDict).map((t) => hole(t, 'id')) : [];
    if (!ids.length || ids.length !== w.length || ids.length !== new Set(ids).size) throw new Fehler(`${ort}: Liste von Teilgruppen mit eindeutiger id`);
  } else if (['handlungen', 'phasen', 'ueberlappungen', 'pruefbezug', 'startartefakte'].includes(f) && (!Array.isArray(w) || !w.length)) {
    throw new Fehler(`${ort}: nicht leere Liste`);
  }
}

interface Angaben {
  sicher: Record<string, any>;
  annahme: Record<string, any>;
  mehr: Record<string, any[]>;
  mehr_annahme: Record<string, any[]>;
  egal: string[];
  unbekannt: string[];
  widerspruch: Record<string, any[]>;
}

/** Geprüfte Angaben nach Stand. Widersprüchliche Nennungen gelten als nicht gesichert (AU6). */
function angaben(auftrag: any, facetten?: ReadonlySet<string>): Angaben {
  const erlaubt = ['id', 'version', 'text', 'angaben', 'ablauf', 'anpassungen', 'annahmen_bindung'];
  if (!istDict(auftrag) || Object.keys(auftrag).some((k) => !erlaubt.includes(k))) {
    if (auftrag === null || auftrag === undefined || typeof auftrag === 'number' || typeof auftrag === 'boolean') {
      throw new TypeError(`'${auftrag === null || auftrag === undefined ? 'NoneType' : typeof auftrag}' object is not iterable`);
    }
    throw new Fehler(`Auftrag: unbekannte Felder ${pyRepr(sortiere(new Set(schluessel(auftrag).filter((k) => !erlaubt.includes(k)))))}`);
  }
  const text = hole(auftrag, 'text');
  const sicher = dict(), annahme = dict() as Record<string, any[]>, frei: Record<string, string[]> = { egal: [], unbekannt: [] };
  const mehr = dict() as Record<string, any[]>, mehrAnnahme = dict() as Record<string, any[]>, widerspruch = dict() as Record<string, any[]>;
  for (const f of MEHRFACH) {
    mehr[f] = [];
    mehrAnnahme[f] = [];
  }
  const felder = (f: unknown) => typeof f === 'string' && (EINZELN.has(f) || MEHRFACH.includes(f));
  for (const a of hole(auftrag, 'angaben', [])) {
    if (!istDict(a) || !felder(hole(a, 'feld'))) throw new Fehler(`unbekanntes Feld ${pyRepr(istDict(a) ? hole(a, 'feld') : a)} (AU1)`);
    if (Object.keys(a).some((k) => !['feld', 'wert', 'stand', 'beleg', 'regel', 'quelle', 'begruendung'].includes(k)) || !STAENDE.includes(hole(a, 'stand'))) {
      throw new Fehler(`Angabe ${a.feld}: stand muss ${STAENDE.join(' | ')} sein (AU1)`);
    }
    if (a.stand === 'egal' || a.stand === 'unbekannt') {
      if (hatK(a, 'wert')) throw new Fehler(`Angabe ${a.feld}: ${a.stand} hat keinen Wert (AU1)`);
      frei[a.stand].push(a.feld);
      continue;
    }
    if (!hatK(a, 'wert')) throw new Fehler(`Angabe ${a.feld}: Wert fehlt (AU1)`);
    pruefeWert(a, facetten);
    if (a.stand === 'angenommen') {
      if (!wahr(hole(a, 'begruendung'))) throw new Fehler(`Angabe ${a.feld}: Annahme ohne Begründung (AU4)`);
      if (MEHRFACH.includes(a.feld)) mehrAnnahme[a.feld].push(a.wert);
      else (annahme[a.feld] ??= []).push(a.wert);
      continue;
    }
    pruefeBeleg(a, text);
    if (MEHRFACH.includes(a.feld)) mehr[a.feld].push(a.wert);
    else if ((a.feld in sicher && !pyGleich(sicher[a.feld], a.wert)) || a.feld in widerspruch) {
      const alt = a.feld in sicher ? sicher[a.feld] : null;
      delete sicher[a.feld];
      if (!(a.feld in widerspruch)) widerspruch[a.feld] = [alt];
      widerspruch[a.feld] = [...widerspruch[a.feld], a.wert].filter((x) => x !== null && x !== undefined);
    } else sicher[a.feld] = a.wert;
  }
  for (const [f, ws] of Object.entries(annahme)) if (ws.length > 1) throw new Fehler(`Angabe ${f}: mehrere Annahmen (AU4)`);
  const ph = sicher.phasen;
  if (wahr(ph) && 'zeit' in sicher && (ph as any[]).every((p) => istDict(p) && ganzzahl(hole(p, 'minuten')))) {
    const [mi, ma] = spanne(sicher.zeit, 'Angabe zeit');
    const s = summe(ph.map((p: any) => p.minuten));
    if (!(mi <= s && s <= ma)) {
      widerspruch.zeit = [sicher.zeit, s];
      delete sicher.zeit;
      delete sicher.phasen;
    }
  }
  const kap = new Map<string, any>();
  const s = (r: any) => JSON.stringify([r.id, hole(r, 'phase')]);
  const genauer = new Set(mehr.ressource.filter((r) => r.kapazitaet !== 'vorhanden').map(s));
  mehr.ressource = mehr.ressource.filter((r) => r.kapazitaet !== 'vorhanden' || !genauer.has(s(r)));
  for (const r of [...mehr.ressource]) { // zwei Kapazitäten für dieselbe Ressource und Phase
    const k = s(r);
    if (kap.has(k) && !pyGleich(kap.get(k), r.kapazitaet)) {
      widerspruch[`ressource:${r.id}`] = [kap.get(k), r.kapazitaet];
      mehr.ressource = mehr.ressource.filter((x) => s(x) !== k);
    }
    if (!kap.has(k)) kap.set(k, r.kapazitaet);
  }
  const offenLassen = new Set([...frei.egal, ...frei.unbekannt]);
  const beides = [...offenLassen].filter((f) => f in sicher || f in widerspruch);
  if (beides.length) throw new Fehler(`${pyRepr(sortiere(beides))}: zugleich genannt und offen gelassen (AU1)`);
  const ann = dict();
  for (const [f, ws] of Object.entries(annahme)) ann[f] = ws[0];
  return { sicher, annahme: ann, mehr, mehr_annahme: mehrAnnahme, egal: sortiere(new Set(frei.egal)), unbekannt: sortiere(new Set(frei.unbekannt)), widerspruch };
}

// ---------------------------------------------------------------- Auftrag -> Plan nach 3.1

function* alleKnoten(n: any): Generator<any> {
  yield n;
  for (const k of oder(hole(n, 'kinder'), [])) yield* alleKnoten(k);
  for (const k of Object.values(oder(hole(n, 'belegung'), {}))) yield* alleKnoten(k);
}

function* aufgeloest(n: any): Generator<any> {
  yield n;
  for (const k of n.kinder ?? []) yield* aufgeloest(k);
}

/** Katalog eines Aufrufs mit den Abschnitten dieses Auftrags (K19); der übergebene Katalog bleibt unverändert. */
interface Kat { katalog: Katalog31; teile: Map<string, any> }
const teil = (k: Kat, bid: unknown) => (typeof bid === 'string' ? k.teile.get(bid) ?? null : null);
const basisVon = (k: Kat, bid: any) => hole(oder(teil(k, bid), {}), 'basis', bid);

export function erstelleAuftrag32(daten: Komposition31Daten): Auftrag32Pruefung {
  const K = erstelleKomposition31Intern(daten);
  const facetten = daten.facetten ? new Set(daten.facetten) : undefined;

  /** Ablauf des Auftrags; ohne Ablauf ein offener Pflichtplatz (K16). Angenommene Bindungen entfallen im gesicherten Stand. */
  function ablaufVon(auftrag: any, ohneAnnahmen: boolean): any {
    const n = oder(kopie(hole(auftrag, 'ablauf')), { id: 'ablauf', art: 'platz', name: 'Ablauf' });
    if (!istDict(n)) throw new Fehler('ablauf muss ein Knoten sein');
    for (const x of hole(auftrag, 'annahmen_bindung', [])) {
      const ziel = [...alleKnoten(n)].filter((k) => istDict(k) && pyGleich(hole(k, 'id'), hole(x, 'ort')));
      if (ziel.length !== 1 || !enthaelt(oder(hole(ziel[0], 'bindung'), {}), hole(x, 'feld'))) {
        throw new Fehler(`annahmen_bindung ${pyRepr(x)}: Knoten nicht eindeutig oder Feld nicht gebunden (AU4)`);
      }
      if (ohneAnnahmen) delete ziel[0].bindung[x.feld];
    }
    return n;
  }

  /**
   * K19: Verwendungen mit demselben einsatz sind Abschnitte eines einzigen Einsatzes. Jeder Abschnitt wird für die Prüfung
   * nach 3.1 zu einem eigenen Baustein mit den Bedingungen der Methode, aber ohne deren Gesamtdauer.
   */
  function abschnitte(auftrag: any, katalog: Katalog31): [any, Kat] {
    if (!istDict(auftrag) || !istDict(hole(auftrag, 'ablauf'))) return [auftrag, { katalog, teile: new Map() }];
    auftrag = kopie(auftrag);
    let geklont = false; // die Referenz schreibt hier Knoten aus Katalogbausteinen um: nur auf einer Kopie
    const gruppen = new Map<string, [any, unknown[]][]>(), stellen: any[] = [];

    function lauf(n: any, spur: unknown[], rahmen: any = null, offen: string[] = []): void {
      if (!istDict(n)) return;
      if (n.art === 'verwendung' && (hatK(n, 'einsatz') || hatK(n, 'abschnitt'))) {
        if (['einsatz', 'abschnitt'].some((x) => typeof hole(n, x) !== 'string' || !n[x])) {
          throw new Fehler(`${pyStr(hole(n, 'id'))}: ein Abschnitt braucht einsatz und abschnitt (K19)`);
        }
        if (!gruppen.has(n.einsatz)) gruppen.set(n.einsatz, []);
        gruppen.get(n.einsatz)!.push([n, [...spur, hole(n, 'beteiligung', 'ausfuehren')]]);
      }
      if (n.art === 'platz' && rahmen) lauf(hole(rahmen[0], hole(n, 'id')), spur, rahmen[1], rahmen[2]);
      const kinder = hole(n, 'kinder');
      stellen.push(n); // eigene Nummer je besuchter Stelle
      const nr = stellen.length;
      (Array.isArray(kinder) ? kinder : []).forEach((k, i) => lauf(k, n.art === 'flow.sequence' ? spur : [...spur, [nr, i]], rahmen, offen));
      const belegung = hole(n, 'belegung');
      if (n.art === 'verwendung' && istDict(belegung) && wahr(belegung) && !offen.includes(hole(n, 'baustein'))) {
        if (!geklont) {
          katalog = structuredClone(katalog);
          geklont = true;
        }
        const b = K.materialisiere(hole(n, 'baustein'), katalog);
        lauf(hole(b, 'ablauf'), hole(n, 'beteiligung') === 'beobachten' ? [...spur, [nr, 'beobachten']] : spur, [belegung, rahmen, offen], [...offen, n.baustein]);
      }
    }
    lauf(auftrag.ablauf, []);
    const teile = new Map<string, any>();
    if (!gruppen.size) return [auftrag, { katalog, teile }];
    const k: Katalog31 = { ...katalog };
    for (const [einsatz, ts] of gruppen) {
      if (new Set(ts.map(([n]) => JSON.stringify(hole(n, 'baustein')))).size > 1 || new Set(ts.map(([n]) => n.abschnitt)).size < ts.length) {
        throw new Fehler(`Einsatz ${einsatz}: ein Baustein, jeder Abschnitt einmal (K19)`);
      }
      const basis = K.materialisiere(hole(ts[0][0], 'baustein'), k);
      if (wahr(hole(basis, 'ablauf'))) throw new Fehler(`Einsatz ${einsatz}: ${pyStr(basis.id)} hat eigene Teile; deren Phasen am Baustein zuordnen (K19)`);
      const gemeinsam = ts.length > 1 && new Set(ts.map(([, weg]) => JSON.stringify(weg))).size === 1;
      ts.forEach(([n], i) => {
        const b: any = {};
        for (const [x, v] of Object.entries(kopie(basis))) if (!['dauer', 'delta', 'variante_von', 'konsumiert', 'produziert'].includes(x)) b[x] = v;
        b.id = `${pyStr(basis.id)}#${einsatz}/${n.abschnitt}`;
        teile.set(b.id, { einsatz, abschnitt: n.abschnitt, basis: basis.id, gemeinsam, dauer_min: hole(oder(hole(basis, 'dauer'), {}), 'min') });
        if (!gemeinsam) b.handlungen = []; // nicht alle durchlaufen den ganzen Einsatz: seine Handlung gilt nicht als ausgeführt
        if (i === 0 && hatK(basis, 'konsumiert')) b.konsumiert = basis.konsumiert;
        if (i === ts.length - 1 && hatK(basis, 'produziert')) b.produziert = basis.produziert;
        if (hatK(k, b.id)) throw new Fehler(`Einsatz ${einsatz}: Kennung ${b.id} gibt es schon im Katalog (K19)`);
        Object.defineProperty(k, b.id, { value: b, enumerable: true, writable: true, configurable: true });
        n.baustein = b.id;
        delete n.einsatz;
        delete n.abschnitt;
      });
    }
    return [auftrag, { katalog: k, teile }];
  }

  /** Befunde und Sicht je Einsatz. Die Aufteilung selbst nennt die Lehrkraft; der Katalog kennt keine Dauer je Schritt. */
  function k19(wurzel: any, kat: Kat): [any[], any[]] {
    const bef: any[] = [], einsaetze = new Map<string, [any, any][]>(), jeBasis = new Map<string, [any, any][]>();
    const add = (erg: string, e: string, text: string) => bef.push({ regel: 'K19', ergebnis: erg, ort: e, text });
    for (const b of blaetter(wurzel)) {
      const x = teil(kat, b.baustein.id);
      const schl = x ? x.basis : b.baustein.id;
      if (!jeBasis.has(schl)) jeBasis.set(schl, []);
      jeBasis.get(schl)!.push([x ? x.einsatz : null, b]);
      if (x) {
        if (!einsaetze.has(x.einsatz)) einsaetze.set(x.einsatz, []);
        einsaetze.get(x.einsatz)!.push([x, b]);
      }
    }
    const sicht: any[] = [];
    for (const [e, ts] of [...einsaetze].sort((p, q) => pyVergleich(p[0], q[0]))) {
      const x = ts[0][0];
      const dauern: (number | null)[] = ts.map(([, b]) => hole(oder(hole(b.werte, 'dauer'), {}), 'min'));
      const offen = dauern.includes(null);
      const zus = offen ? 0 : summe(dauern as number[]);
      sicht.push({ einsatz: e, baustein: x.basis, minuten: offen ? null : zus,
        abschnitte: ts.map(([y, b], i) => ({ ort: b.pfad, abschnitt: y.abschnitt, phase: b.phase, lernfunktion: b.lernfunktion, minuten: dauern[i] })) });
      if (ts.length < 2) add('offen', e, `${x.basis}: nur ein Abschnitt im Ablauf, die Methode ist nicht zu Ende geplant.`);
      else if (!x.gemeinsam) add('offen', e, `${x.basis}: die Abschnitte liegen auf verschiedenen Wegen; nicht alle durchlaufen die ganze Methode.`);
      else if (offen) add('offen', e, `${x.basis}: Dauer je Abschnitt nicht genannt.`);
      else if (x.dauer_min === null) add('offen', e, `${x.basis}: Mindestdauer der Methode unbekannt, Abschnitte zusammen ${zus} min.`);
      else if (zus < x.dauer_min) {
        const fest = hole(ts[0][1].baustein, 'review') === 'reviewed';
        add(fest ? 'konflikt' : 'offen', e, `${x.basis}: Abschnitte zusammen ${zus} min, Mindestdauer der Methode ${x.dauer_min} min`
          + (fest ? '.' : '; beruht auf ungeprüfter Katalogdauer.'));
      } else add('erfuellt', e, `${x.basis}: ${ts.length} Abschnitte, zusammen ${zus} min, Mindestdauer ${x.dauer_min} min.`);
    }
    for (const [bid, ts] of [...jeBasis].sort((p, q) => pyVergleich(p[0], q[0]))) { // K10 über Einsätze hinweg
      const ohneF = ts.filter(([, b]) => !wahr(b.lernfunktion)).map(([, b]) => b.pfad);
      if (ts.some(([e]) => wahr(e)) && new Set(ts.map(([e, b]) => (wahr(e) ? e : b.pfad))).size > 1 && ohneF.length) {
        bef.push({ regel: 'K10', ergebnis: 'offen', ort: bid, text: `Mehrfach eingesetzt, ${ohneF.length} Stelle(n) ohne Lernfunktion.` });
      }
    }
    return [bef, sicht];
  }

  function planVon(auftrag: any, w: any, ressourcen: any[], anzahl: number, zeit: number | null, ablauf: any, unbekannteTg: string[]): any {
    ablauf = kopie(ablauf);
    const benannt: any[] = [];
    for (const k of alleKnoten(ablauf)) {
      for (const p of [hole(k, 'phase'), ...Object.values(oder(hole(k, 'phasen'), {}))]) if (wahr(p) && !benannt.some((q) => pyGleich(q, p))) benannt.push(p);
    }
    let phasen: any[];
    if (wahr(hole(w, 'phasen'))) {
      phasen = kopie(w.phasen).map((p: any) => {
        const q: any = {};
        for (const [k, v] of Object.entries(p)) if (k !== 'tag') q[k] = v;
        return q;
      });
    } else if (benannt.length > 1) phasen = benannt.map((p) => ({ id: p, minuten: null }));
    else phasen = [{ id: benannt.length ? benannt[0] : 'p1', minuten: zeit }];
    if (phasen.length === 1 && !benannt.length) ablauf.phase = phasen[0].id;
    const ids = phasen.map((p) => hole(p, 'id'));
    for (const r of ressourcen) {
      if (hole(r, 'phase') !== null && !ids.some((i) => pyGleich(i, r.phase))) throw new Fehler(`Ressource ${pyStr(r.id)}: unbekannte Phase ${pyRepr(r.phase)}`);
      for (const p of phasen) {
        if (hole(r, 'phase') === null || pyGleich(r.phase, p.id)) {
          if (!hatK(p, 'ressourcen')) p.ressourcen = {};
          p.ressourcen[r.id] = r.kapazitaet === 'je_person' ? anzahl : r.kapazitaet === 'vorhanden' ? 1 : r.kapazitaet;
        }
      }
    }
    const anfrage: any = { anzahl, handlungen: oder(hole(w, 'handlungen'), ['act.recall']), phasen };
    anfrage.teilgruppen = (hole(w, 'teilgruppen', []) as any[]).map((t) => (unbekannteTg.includes(t.id) ? { ...t, anzahl: 1 } : t));
    for (const f of ['ueberlappungen', 'pruefbezug', 'angebotsgroesse', 'startartefakte']) if (f in w) anfrage[f] = w[f];
    return { id: hole(auftrag, 'id', 'auftrag'), version: hole(auftrag, 'version', '1'), anfrage, ablauf, anpassungen: hole(auftrag, 'anpassungen', []) };
  }

  // ---------------------------------------------------------------- Zusätzliche Regeln je Plan (K17, K18) und Sichten

  function wege(plan: any, katalog: Katalog31): [any, [any, any[]][], boolean] {
    const { wurzel } = K.entfalte(plan, katalog);
    const alle: [any, any[]][] = [];
    for (const p of pfadeVon(wurzel)) {
      alle.push(p);
      if (alle.length > MAX_PFADE) break;
    }
    return [wurzel, alle.slice(0, MAX_PFADE), alle.length <= MAX_PFADE && !wahlInWiederholung(wurzel)];
  }

  function ereignisse(plan: any, weg: any, mengen: Record<string, Set<number>>, wechsel = 0): any[] {
    const z = new Zeitplan(mengen, plan.anfrage.phasen.map((p: any) => p.id), false, wechsel);
    z.lauf(weg, new Map(), new Set(Array.from({ length: plan.anfrage.anzahl }, (_, i) => i + 1)));
    return z.ereignisse;
  }

  /** K17 nur mit genannter Wechselzeit, K18 nur mit genannten Abständen; sonst kein Befund. */
  function k17k18(plan: any, w: any, katalog: Katalog31): any[] {
    const [wurzel, pfade] = wege(plan, katalog);
    const mengen = K.personen(plan.anfrage), jePfad: [any[], [string, string, string, string][]][] = [];
    const tage = new Map<any, any>((hole(w, 'phasen', []) as any[]).map((p) => [p.id, hole(p, 'tag')]));
    const alle = new Set<string>();
    for (const [weg, entsch] of pfade) {
      const bef: [string, string, string, string][] = [];
      if ('wechselzeit' in w) {
        const ev = ereignisse(plan, weg, mengen, spanne(w.wechselzeit, 'wechselzeit')[0]);
        for (const p of plan.anfrage.phasen) {
          const eig = ev.filter((e) => e.phase === p.id);
          if (new Set(eig.map((e) => e.blatt.pfad)).size < 2 || hole(p, 'minuten') === null) continue;
          const ende = max(eig.map((e) => e.bis));
          if (ende > p.minuten) {
            const fest = eig.every((e) => vertrauen(e.blatt, 'dauer') === 'fest');
            bef.push(['K17', fest ? 'konflikt' : 'offen', p.id, `Mit der genannten Wechselzeit ${ende} min gebraucht, ${p.minuten} min verfügbar`
              + (fest ? '.' : '; beruht auf ungeprüften Katalogdauern.')]);
          } else if (eig.every((e) => e.dauer_bekannt)) bef.push(['K17', 'erfuellt', p.id, `Mit der genannten Wechselzeit ${ende} von ${p.minuten} min.`]);
        }
      }
      const ev = ereignisse(plan, weg, mengen);
      const ortPhase = new Map<string, any>(ev.map((e) => [e.blatt.pfad, e.phase]));
      for (const k of ortPhase.keys()) alle.add(k);
      for (const x of hole(w, 'abstaende', [])) {
        if (ortPhase.has(x.von) && ortPhase.has(x.bis)) {
          const a = tage.get(ortPhase.get(x.von)) ?? null, b = tage.get(ortPhase.get(x.bis)) ?? null;
          const ort = `${pyStr(x.von)}→${pyStr(x.bis)}`;
          if (a === null || b === null) bef.push(['K18', 'offen', ort, 'Tag der Phase nicht angegeben.']);
          else if (b - a < hole(x, 'min_tage', b - a) || b - a > hole(x, 'max_tage', b - a)) {
            bef.push(['K18', 'konflikt', ort, `Abstand ${b - a} Tag(e), verlangt ${pyStr(hole(x, 'min_tage', 0))} bis ${pyStr(hole(x, 'max_tage', 'beliebig'))}.`]);
          } else bef.push(['K18', 'erfuellt', ort, `Abstand ${b - a} Tag(e).`]);
        }
      }
      jePfad.push([entsch, bef]);
    }
    for (const x of hole(w, 'abstaende', [])) {
      if (!alle.has(x.von) || !alle.has(x.bis)) throw new Fehler(`Abstand ${pyRepr(x)}: unbekannte Verwendung (K18)`);
    }
    const out: any[] = zusammenfassen(jePfad as any);
    const wiederholung = function* (n: any): Generator<string> {
      if (n.art === 'flow.repeat' && (oder(hole(n, 'abstand_tage'), 0) as number) > 0 && n.anzahl.max > 1) yield n.pfad;
      for (const k of n.kinder ?? []) yield* wiederholung(k);
    };
    for (const p of wiederholung(wurzel)) {
      out.push({ regel: 'K18', ergebnis: 'offen', ort: p, text: 'Wiederholung mit Abstand liegt in einer Phase; als getrennte Verwendungen planen.' });
    }
    return out;
  }

  /** Abgeleitete Zahlen ohne Schwelle: Wechsel, gleichzeitige Wege, Reserve. Nie Grundlage eines Befunds. */
  function sichten(plan: any, katalog: Katalog31): Record<string, any> {
    const [, pfade] = wege(plan, katalog);
    const ev = pfade.length ? ereignisse(plan, pfade[0][0], K.personen(plan.anfrage)) : [];
    const out = dict();
    for (const p of plan.anfrage.phasen) {
      const eig = ev.filter((e) => e.phase === p.id);
      if (!eig.length) continue;
      const jePerson = new Map<number, number>();
      for (const e of eig) for (const x of e.personen) jePerson.set(x, (jePerson.get(x) ?? 0) + 1);
      const gleich = max([...new Set(eig.map((e) => e.von as number))].map((t) =>
        new Set(eig.filter((e) => e.von <= t && t < Math.max(e.bis, e.von + 1)).map((e) => e.blatt.pfad)).size));
      out[p.id] = { wechsel: (jePerson.size ? max([...jePerson.values()]) : 1) - 1, gleichzeitige_wege: gleich,
        reserve_minuten: hole(p, 'minuten') === null || eig.some((e) => !e.dauer_bekannt) ? null : p.minuten - max(eig.map((e) => e.bis)) };
    }
    return { ...out };
  }

  // ---------------------------------------------------------------- Ein Stand (gesichert oder Vorschau)

  const URSACHE: [string, RegExp][] = [
    ['entscheidung', /Vermeidbar|Annahme nicht bestätigt|kann gleichzeitig überschritten|Nicht alle Wege/],
    ['angabe', /Verfügbare Zeit unbekannt|Dauer je Abschnitt|Verfügbarkeit nicht angegeben|Keine Phase|Tag der Phase|nicht genannt|Größe der Teilgruppe/],
    ['katalog', new RegExp('ungeprüft|Bausteins unbekannt|der Methode unbekannt|nicht gesichert|ohne geprüfte Handlungen|Dauer ist nicht angegeben|Mindestdauer|'
      + 'Belegung nennt|passt nicht zum Platz|ist größer als vorgesehen|lassen sich nicht in Gruppen|sieht .* vor|Themen brauchen')],
    ['entwurf', /(?:)/]
  ];

  /** AU10: wer den Punkt schließen kann. Eine Frage an die Lehrkraft hilft nur bei angabe, entscheidung und widerspruch. */
  function ursache(b: any, lage: any): string {
    if (b.regel === 'AU6') return 'widerspruch';
    if (b.text.includes('hängt von')) { // fehlt die Anzahl, hilft eine Angabe; ist die Spanne genannt, muss der Ablauf sie tragen
      return !lage.genannt ? 'angabe' : wahr(hole(b, 'grund')) ? ursache({ ...b, text: b.grund }, lage) : 'entwurf';
    }
    if (b.regel === 'K5' && !b.text.includes('nicht genannt')
      && (lage.offen_platz || b.ort.split(':')[0].split('+').some((t: string) => lage.ungedeckt.has(t)))) return 'entwurf';
    return URSACHE.find(([, m]) => m.test(b.text))![0];
  }

  /** Verwendungen, deren Mindestdauer länger ist als ihre Phase (für H5). */
  function zuLang(plan: any, bl: any[], kat: Kat): any[] {
    const minuten = new Map<any, any>(plan.anfrage.phasen.map((p: any) => [p.id, hole(p, 'minuten')]));
    return bl.filter((b) => !teil(kat, b.baustein.id) && wahr(minuten.get(b.phase))
      && (oder(hole(oder(hole(b.baustein, 'dauer'), {}), 'min'), 0) as number) > minuten.get(b.phase))
      .map((b) => [b.baustein.id, b.baustein.dauer.min, b.phase, minuten.get(b.phase)]);
  }

  /** Eine Ressource, die nur als vorhanden genannt ist, reicht einmal; braucht der Plan mehr, fehlt die Zahl (nie ein Konflikt). */
  function ohneZahl(befunde: any[], ressourcen: any[]): any[] {
    const offen = new Set(ressourcen.filter((r) => r.kapazitaet === 'vorhanden').map((r) => r.id));
    return befunde.map((b) => {
      const i = b.ort.indexOf(':');
      const rid = i < 0 ? b.ort : b.ort.slice(i + 1);
      return b.regel === 'K3' && b.ergebnis !== 'erfuellt' && offen.has(rid) && !b.text.includes('keine Gruppengröße')
        ? { ...b, ergebnis: 'offen', text: 'Verfügbarkeit nicht angegeben: vorhanden, aber nicht wie oft.' } : b;
    });
  }

  /** Eine Gesamtzeit aus Terminen ist kein Stück: eine Aktivität, die länger ist als ein Termin, braucht genannte Phasen. */
  function termine(auftrag: any, ang: Angaben, w: any, plan: any, bl: any[], kat: Kat): any[] {
    const a0 = (hole(auftrag, 'angaben', []) as any[]).find((a) => a.feld === 'zeit' && a.stand === 'abgeleitet' && a.regel.art === 'produkt');
    const regel = a0 ? a0.regel : null;
    if (!wahr(regel) || !('zeit' in ang.sicher) || 'phasen' in w || plan.anfrage.phasen.length > 1 || regel.werte[0] < 2) return [];
    const je = regel.werte[1];
    const out: any[] = [];
    for (const b of bl) {
      const d = hole(oder(hole(b.werte, 'dauer'), {}), 'min');
      if (wahr(d) && d > je && [null, 'activity'].includes(hole(b.baustein, 'granularitaet')) && !teil(kat, b.baustein.id)) {
        out.push({ regel: 'K2', ergebnis: 'offen', ort: b.pfad, text: `Braucht mindestens ${d} min, ein Termin hat ${formatG(je)} min. Aufteilung der Zeit auf die Termine nicht genannt.` });
      }
    }
    return out;
  }

  function bereiche(zahlen: Iterable<number>): number[][] {
    const out: number[][] = [];
    for (const z of [...zahlen].sort((a, b) => a - b)) {
      if (out.length && z === out[out.length - 1][1] + 1) out[out.length - 1][1] = z;
      else out.push([z, z]);
    }
    return out;
  }

  function auswerten(auftrag: any, ang: Angaben, kat: Kat, mitAnnahmen: boolean): any {
    const katalog = kat.katalog;
    const w: any = { ...(mitAnnahmen ? ang.annahme : {}), ...ang.sicher };
    if (mitAnnahmen) for (const f of Object.keys(ang.widerspruch)) if (!(f in ang.annahme)) delete w[f];
    const mehr = dict() as Record<string, any[]>;
    for (const f of MEHRFACH) mehr[f] = [...ang.mehr[f], ...(mitAnnahmen ? ang.mehr_annahme[f] : [])];
    const ablauf = ablaufVon(auftrag, !mitAnnahmen);
    const unbekannteTg = (hole(w, 'teilgruppen', []) as any[]).filter((t) => !hatK(t, 'anzahl')).map((t) => t.id);
    const [mi, ma] = 'anzahl' in w ? spanne(w.anzahl, 'anzahl') : PRUEFBEREICH;
    // Grenze der App (Review PR 2); die Spanne begrenzt schon die Referenz.
    if (ma > KOMPOSITION_GRENZEN.anzahl) throw new Fehler(`anzahl: höchstens ${KOMPOSITION_GRENZEN.anzahl} Lernende (Grenze der App)`);
    const zeiten: (number | null)[] = 'zeit' in w ? [...new Set(spanne(w.zeit, 'zeit'))].sort((a, b) => a - b) : [null];
    const laeufe: { n: number; z: number | null; r: any; bs: any[] }[] = [], fehler = new Map<number, string>();
    let plan0: any = null;
    for (let n = mi; n <= ma; n++) {
      for (const z of zeiten) {
        const plan = planVon(auftrag, w, mehr.ressource, n, z, ablauf, unbekannteTg);
        try {
          const r = K.pruefePlan(plan, katalog);
          laeufe.push({ n, z, r, bs: [...ohneZahl(r.befunde, mehr.ressource), ...k17k18(plan, w, katalog)] });
          plan0 = plan0 ?? plan;
        } catch (e) {
          if (!(e instanceof Fehler)) throw e;
          fehler.set(n, e.message);
        }
      }
    }
    if (!laeufe.length || ('anzahl' in w && fehler.size)) throw new Fehler(fehler.values().next().value!); // die genannten Zahlen passen nicht zusammen
    const rang: Record<string, number> = { erfuellt: 0, offen: 1, konflikt: 2 };
    let befunde: any[] = [];
    const schl = new Map<string, [string, string]>();
    for (const l of laeufe) for (const b of l.bs) schl.set(b.regel + '\u0000' + b.ort, [b.regel, b.ort]);
    for (const [k, s] of [...schl].sort((x, y) => tupelVergleich(x[1], y[1]))) {
      const je = laeufe.map((l) => l.bs.filter((b) => b.regel + '\u0000' + b.ort === k));
      const alleB = je.flat();
      let hart = alleB[0];
      for (const b of alleB) if (rang[b.ergebnis] > rang[hart.ergebnis]) hart = b;
      const werte = je.map((bs) => {
        if (!bs.length) return null;
        let m = bs[0].ergebnis;
        for (const b of bs) if (rang[b.ergebnis] > rang[m]) m = b.ergebnis;
        return m;
      });
      const arten = new Set(werte.filter((x) => x !== null));
      if (arten.size === 1) {
        befunde.push({ regel: s[0], ergebnis: hart.ergebnis, ort: s[1], text: hart.text });
        continue;
      }
      const [wort, schlecht] = arten.has('konflikt') ? ['ohne Konflikt', ['konflikt']] : ['erfüllt', ['offen']];
      const sch = new Set(laeufe.filter((_, i) => schlecht.includes(werte[i] as string)).map((l) => l.n));
      const gut = new Set(laeufe.filter((l, i) => !schlecht.includes(werte[i] as string) && !sch.has(l.n)).map((l) => l.n));
      const ersteZeit = new Set(laeufe.map((l, i) => [l, werte[i]] as const).filter(([l]) => l.z === zeiten[0]).map(([, x]) => x));
      const was = new Set(laeufe.map((l) => l.n)).size > 1 && ma > mi && ersteZeit.size > 1 ? 'der Anzahl' : 'der Zeit';
      const text = `hängt von ${was} ab` + (was === 'der Anzahl'
        ? `; ${wort} für ${bereiche(gut).map(([a, b]) => (a !== b ? `${a}–${b}` : String(a))).join(', ') || 'keinen Wert'}.` : '.');
      befunde.push({ regel: s[0], ergebnis: 'offen', ort: s[1], text, grund: arten.has('konflikt') ? null : hart.text });
    }
    if (!wahr(hole(w, 'handlungen'))) { // K5 braucht eine Zielhandlung; der Platzhalter wird verworfen
      befunde = [...befunde.filter((b) => b.regel !== 'K5'), { regel: 'K5', ergebnis: 'offen', ort: 'handlungen', text: 'Zielhandlung nicht genannt.' }];
    }
    let l0 = laeufe[0];
    for (const l of laeufe) if (tupelVergleich([l.n, l.z ?? 0], [l0.n, l0.z ?? 0]) < 0) l0 = l;
    const r0 = l0.r;
    const teilgruppen = dict();
    for (const t of Object.keys(r0.teilgruppen)) {
      let st = laeufe[0].r.teilgruppen[t].stand;
      for (const l of laeufe) if (STAND.indexOf(l.r.teilgruppen[t].stand) > STAND.indexOf(st)) st = l.r.teilgruppen[t].stand;
      if (st === 'gestützt' && (!wahr(hole(w, 'handlungen')) || unbekannteTg.includes(t))) {
        st = 'zu klären';
        befunde = befunde.filter((b) => !(b.regel === 'K14' && b.ort === t));
        befunde.push({ regel: 'K14', ergebnis: 'offen', ort: t,
          text: `Keine Zusage für diese Teilgruppe: ${unbekannteTg.includes(t) ? 'Größe der Teilgruppe unbekannt' : 'Zielhandlung nicht genannt'}.` });
      }
      teilgruppen[t] = st;
    }
    let wurzel0: any = null;
    for (const t of hole(w, 'teilgruppen', []) as any[]) { // Schweigen des Katalogs ist keine Erfüllung
      const orte = new Set(laeufe.flatMap((l) => l.r.teilgruppen[t.id].verwendungen.map((x: any) => x.ort)));
      wurzel0 ??= wege(plan0, katalog)[0];
      const fehlt = new Set<string>();
      for (const b of blaetter(wurzel0)) {
        if (!orte.has(b.pfad)) continue;
        for (const c of hole(t, 'bedarf', [])) if (!ERFASST.includes(c) && !(hole(b.werte, 'braucht', []) as unknown[]).includes(c)) fehlt.add(c);
      }
      if (fehlt.size && teilgruppen[t.id] === 'gestützt') {
        teilgruppen[t.id] = 'zu klären';
        befunde = befunde.filter((b) => !(b.regel === 'K14' && b.ort === t.id));
        befunde.push({ regel: 'K14', ergebnis: 'offen', ort: t.id,
          text: `Keine Zusage für diese Teilgruppe: der Katalog erfasst ${sortiere(fehlt).join(', ')} nicht je Baustein; ungeprüft.` });
      }
    }
    const zugewiesen = new Set<string>();
    for (const k of alleKnoten(ablauf)) for (const ts of Object.values(oder(hole(k, 'zuweisung'), {}))) for (const t of ts as any[]) if (unbekannteTg.includes(t)) zugewiesen.add(t);
    if (zugewiesen.size) { // wie viele auf welchem Weg sind, steht nicht fest
      const z = sortiere(zugewiesen).join(', ');
      for (const b of befunde) {
        if (['K3', 'K6', 'K12'].includes(b.regel)) Object.assign(b, { ergebnis: 'offen', text: `Größe der Teilgruppe unbekannt (${z}); hier nicht feststellbar.`, gegenstand: z });
      }
    }
    for (const t of unbekannteTg) befunde.push({ regel: 'AU3', ergebnis: 'offen', ort: `teilgruppen:${t}`, text: `Größe der Teilgruppe ${t} unbekannt.` });
    if (!('anzahl' in w)) befunde.push({ regel: 'AU3', ergebnis: 'offen', ort: 'anzahl', text: 'Anzahl nicht genannt.' });
    if (!('zeit' in w) && !('phasen' in w) && !befunde.some((b) => b.text.includes('Verfügbare Zeit unbekannt'))) {
      befunde.push({ regel: 'AU3', ergebnis: 'offen', ort: 'zeit', text: 'Verfügbare Zeit unbekannt.' });
    }
    if (!mitAnnahmen) { // eine unbestätigte Annahme verhindert die Zusage, auch wenn der gesicherte Stand ohne sie trägt (AU4)
      const orte = [...sortiere(Object.keys(ang.annahme)), ...MEHRFACH.flatMap((f) => ang.mehr_annahme[f].map(() => f)),
        ...(hole(auftrag, 'annahmen_bindung', []) as any[]).map((x) => `${pyStr(x.ort)}:${pyStr(x.feld)}`)];
      for (const f of orte) befunde.push({ regel: 'AU4', ergebnis: 'offen', ort: f, text: 'Annahme nicht bestätigt.' });
    }
    // Gesamtzeit, wenn der Ablauf mehrere Phasen nennt, der Auftrag aber nur eine Gesamtzeit
    if ('zeit' in w && !('phasen' in w) && plan0.anfrage.phasen.length > 1) {
      const [zmin, zmax] = spanne(w.zeit, 'zeit');
      const s = summe(Object.values(r0.ableitung.minuten_je_phase) as number[]);
      const zuViel = s > zmax;
      const fest = !r0.ungepruefte_bausteine.length && r0.wege === 1;
      befunde.push({ regel: 'K2', ergebnis: zuViel ? (fest ? 'konflikt' : 'offen') : s > zmin ? 'offen' : 'erfuellt', ort: 'gesamt',
        text: `Alle Phasen brauchen mindestens ${s} min, genannt sind ${pyStr(w.zeit)} min`
          + (fest || !zuViel ? '.' : '; beruht auf ungeprüften Katalogdauern oder einem von mehreren Wegen.') });
      befunde = befunde.filter((b) => !(b.regel === 'K2' && b.text.includes('Verfügbare Zeit unbekannt')));
      befunde.push({ regel: 'AU3', ergebnis: 'offen', ort: 'phasen', text: 'Aufteilung der Zeit auf die Phasen nicht genannt.' });
    }
    // AU7 Ausschluss und Wunsch
    const [wurzel] = wege(plan0, katalog);
    const bl = [...blaetter(wurzel)];
    const [k19b, einsaetze] = k19(wurzel, kat);
    befunde.push(...k19b, ...termine(auftrag, ang, w, plan0, bl, kat));
    const benutzt = new Set<string>();
    const sammle = (n: any): void => {
      if (n.art === 'blatt' || n.art === 'zusammengesetzt') {
        let b = basisVon(kat, n.baustein.id);
        while (wahr(b)) {
          benutzt.add(b);
          b = hole(katalog[b], 'variante_von');
        }
      }
      for (const k of n.kinder ?? []) sammle(k);
    };
    sammle(wurzel);
    const offenPlatz = [...plaetze(wurzel)].some((p) => p.pflicht && !p.kinder.length);
    for (const x of mehr.ausschluss) {
      const art = x.art, wert = x.wert;
      let da: boolean, unklar = false;
      if (art === 'baustein') da = benutzt.has(wert);
      else if (art === 'sozialform') {
        da = bl.some((b) => enthaelt(oder(hole(b.werte, 'sozialform'), []), wert));
        unklar = bl.some((b) => !wahr(hole(b.werte, 'sozialform')));
      } else da = bl.some((b) => enthaelt(oder(hole(b.werte, 'ressourcen'), {}), wert));
      if (da) {
        const feld = art === 'sozialform' ? 'sozialform' : 'ressourcen';
        const fest = art === 'baustein' || bl.some((b) => enthaelt(oder(hole(b.werte, feld), {}), wert) && vertrauen(b, feld) === 'fest');
        befunde.push({ regel: 'AU7', ergebnis: fest ? 'konflikt' : 'offen', ort: `ausschluss:${pyStr(wert)}`,
          text: `${pyStr(wert)} ist ausgeschlossen, wird aber verwendet` + (fest ? '.' : '; beruht auf ungeprüftem Katalogwert.') });
      } else {
        befunde.push({ regel: 'AU7', ergebnis: unklar || offenPlatz ? 'offen' : 'erfuellt', ort: `ausschluss:${pyStr(wert)}`,
          text: offenPlatz ? 'Noch nicht entschieden: der Ablauf hat offene Stellen.' : unklar ? 'Nicht entscheidbar: Sozialform eines Bausteins unbekannt.' : 'Ausschluss eingehalten.' });
      }
    }
    for (const x of mehr.wunsch) {
      const da = benutzt.has(x.wert);
      befunde.push({ regel: 'AU7', ergebnis: da ? 'erfuellt' : 'offen', ort: `wunsch:${pyStr(x.wert)}`,
        text: da ? 'Gewünschter Baustein ist im Ablauf.' : 'Gewünschter Baustein fehlt noch im Ablauf.' });
    }
    for (const f of sortiere(Object.keys(ang.widerspruch))) {
      if (!(mitAnnahmen && f in ang.annahme)) befunde.push({ regel: 'AU6', ergebnis: 'offen', ort: f, text: `Zu ${f} stehen verschiedene Angaben: ${pyRepr(ang.widerspruch[f])}.` });
    }
    const waehlbar = sortiere([...aufgeloest(wurzel)].filter((k) => ['flow.choice', 'flow.select', 'flow.repeat'].includes(k.art) && hole(k, 'entscheidet') !== 'lernende').map((k) => k.pfad));
    const lage = { genannt: 'anzahl' in w, offen_platz: offenPlatz, ungedeckt: new Set(Object.keys(teilgruppen).filter((t) => teilgruppen[t] === 'nicht gedeckt')) };
    for (const b of befunde) {
      if (b.ergebnis !== 'offen') continue;
      b.ursache = ursache(b, lage);
      if (b.regel === 'K5' && b.text.includes('Baustein ohne geprüfte') && !wahr(hole(auftrag, 'ablauf'))) {
        const i = b.ort.indexOf(':');
        b.text = `${i < 0 ? b.ort : b.ort.slice(i + 1)} ist noch nicht vorgesehen; es gibt noch keinen Ablauf.`;
      }
      if (b.text.includes('Vermeidbar') && waehlbar.length) b.gegenstand = waehlbar.join(', ');
      delete b.grund;
      const feld = frageFeld(b);
      if (feld && ang.egal.includes(feld[0])) {
        b.text = b.text + ' Von der Lehrkraft freigegeben.';
        b.ursache = 'entscheidung';
      }
    }
    const ungeprueft = r0.ungepruefte_bausteine;
    const erg = new Set(befunde.map((b) => b.ergebnis));
    const status = erg.has('konflikt') ? 'konflikt' : erg.has('offen') || ungeprueft.length ? 'bedingt' : 'im geprüften Umfang durchführbar';
    const vollst = laeufe.every((l) => l.r.wege_vollstaendig);
    const schlecht = new Set(laeufe.filter((l) => l.bs.some((b) => b.ergebnis === 'konflikt')).map((l) => l.n));
    const ordnung = (b: any) => [b.regel.startsWith('AU') ? 0 : 1, Number(b.regel.replace(/\D/g, '')), b.ort];
    return {
      status, full_plan_validated: status === 'im geprüften Umfang durchführbar' && vollst, befunde: befunde.sort((x, y) => tupelVergleich(ordnung(x), ordnung(y))),
      teilgruppen: { ...teilgruppen }, ungepruefte_bausteine: ungeprueft, offen_platz: offenPlatz, werte: w, plan: plan0,
      pruefbereich: { anzahl: [mi, ma], genannt: 'anzahl' in w, ohne_konflikt: bereiche(new Set(laeufe.map((l) => l.n).filter((n) => !schlecht.has(n)))) },
      ableitung: r0.ableitung, sichten: sichten(plan0, katalog), einsaetze, zu_lang: zuLang(plan0, bl, kat)
    };
  }

  // ---------------------------------------------------------------- Rückfrage (AU9), Stufe, Hinweise

  /** Welche Angabe einen offenen Befund schließt: (Feld, Gegenstand) oder null. */
  function frageFeld(b: any): [string, any] | null {
    const t: string = b.text, r: string = b.regel, o: string = b.ort;
    if (r === 'AU6') return ['widerspruch', o];
    if ((r === 'AU3' && o.startsWith('teilgruppen:')) || t.includes('Größe der Teilgruppe')) return ['teilgruppen', hole(b, 'gegenstand', o.split(':').pop())];
    if (t.includes('Zielhandlung nicht genannt')) return ['handlungen', null];
    if (t.includes('Anzahl nicht genannt') || t.includes('hängt von der Anzahl')) return ['anzahl', null];
    if (t.includes('Verfügbare Zeit unbekannt') || t.includes('Aufteilung der Zeit')) return [t.includes('Aufteilung') ? 'phasen' : 'zeit', null];
    if (t.includes('Verfügbarkeit nicht angegeben')) return ['ressource', o.slice(o.indexOf(':') + 1)];
    if (t.includes('Keine Phase') || t.includes('Dauer je Abschnitt')) return ['phasen', null];
    if (t.includes('Tag der Phase')) return ['abstaende', null];
    if (t.includes('Vermeidbar') || (r === 'AU4' && o.includes(':'))) return ['entscheidung', hole(b, 'gegenstand', o)];
    return null;
  }

  /** Die Rückfrage, die am meisten offen hält; höchstens drei weitere. Offenheit aus dem Katalog löst keine Frage aus. */
  function naechsteFrage(stand: any, ang: Angaben): any {
    const ausgeschlossen = ang.mehr.ausschluss.map((x) => x.wert);
    const zaehler = new Map<string, { f: [string, any]; n: number }>();
    for (const b of stand.befunde) {
      const f = b.ergebnis === 'offen' ? frageFeld(b) : null;
      if (f && !ang.egal.includes(f[0]) && !ang.unbekannt.includes(f[0]) && (f[0] !== 'anzahl' || !('anzahl' in stand.werte))
        && !(f[0] in ang.widerspruch) && !ausgeschlossen.some((x) => pyGleich(x, f[1]))) {
        const k = JSON.stringify(f);
        if (!zaehler.has(k)) zaehler.set(k, { f, n: 0 });
        zaehler.get(k)!.n++;
      }
    }
    const ordnung = [...zaehler.values()].sort((x, y) => tupelVergleich(
      [x.f[0] !== 'widerspruch' ? 1 : 0, -x.n, RANG.indexOf(x.f[0]), pyStr(x.f[1])],
      [y.f[0] !== 'widerspruch' ? 1 : 0, -y.n, RANG.indexOf(y.f[0]), pyStr(y.f[1])]));
    const out = ordnung.map(({ f: [f, g], n }) => ({ feld: f, gegenstand: g, frage: FRAGE[f].replace(/\{was\}/g, pyStr(g)), haelt_offen: n }));
    return out.length ? { ...out[0], weitere: out.slice(1, 4) } : null;
  }

  function stufe(auftrag: any, stand: any): string {
    if (!wahr(hole(auftrag, 'ablauf'))) return 'idee';
    if (stand.offen_platz || stand.befunde.some((b: any) => b.text.includes('Keine Phase') || b.text.includes('Dauer ist nicht angegeben'))) return 'skizze';
    return stand.befunde.some((b: any) => b.ergebnis === 'konflikt' || ['angabe', 'entwurf', 'entscheidung', 'widerspruch'].includes(hole(b, 'ursache'))) ? 'teilplan' : 'plan';
  }

  /** H1–H5: sachliche Hinweise ohne Wirkung auf Befunde, Status und Rang. */
  function hinweise(auftrag: any, stand: any, kat: Kat): any[] {
    const out: any[] = [], w = stand.werte, katalog = kat.katalog;
    const knoten = [...alleKnoten(stand.plan.ablauf)];
    const teilK = knoten.filter((k) => hole(k, 'art') === 'flow.parallel' && hole(k, 'modus') === 'teilgruppen');
    const wegeK = knoten.filter((k) => ['flow.choice', 'flow.select'].includes(hole(k, 'art')));
    if (hole(w, 'vorwissen') === 'gemischt' && wahr(hole(auftrag, 'ablauf')) && !teilK.length && !wegeK.length && !wahr(hole(auftrag, 'anpassungen'))) {
      out.push({ id: 'H1', text: 'Gemischtes Vorwissen ist genannt, der Ablauf sieht dafür keinen Unterschied vor.' });
    }
    const partition = teilK.filter((k) => wahr(hole(k, 'zuweisung'))).map((k) =>
      JSON.stringify([...new Set(Object.values<any>(k.zuweisung).map((v) => JSON.stringify(sortiere(new Set(v)))))].sort()));
    if (partition.length > 1 && new Set(partition).size === 1) {
      out.push({ id: 'H2', text: `Dieselbe Aufteilung in Teilgruppen gilt an ${partition.length} Stellen; eine Mischung ist nicht vorgesehen.` });
    }
    for (const k of knoten) {
      const bid = basisVon(kat, hole(k, 'baustein'));
      if (hole(k, 'art') === 'verwendung' && wahr(hole(hatK(katalog, bid) ? katalog[bid] : {}, 'variante_von')) && K.variantenwirkung(bid, katalog) !== 'variante') {
        const h = { id: 'H3', text: `${pyStr(bid)} ändert den Kern der Basis (${K.variantenwirkung(bid, katalog)}).` };
        if (!out.some((x) => x.id === h.id && x.text === h.text)) out.push(h);
      }
    }
    for (const [bid, dauer, phase, minuten] of stand.zu_lang) {
      out.push({ id: 'H5', text: `${pyStr(bid)} braucht mindestens ${pyStr(dauer)} min, ${pyStr(phase)} hat ${pyStr(minuten)} min; die Methode lässt sich als Einsatz mit Abschnitten auf mehrere Phasen verteilen.` });
    }
    if (!('wechselzeit' in w)) {
      for (const [p, s] of Object.entries<any>(stand.sichten)) {
        if (s.reserve_minuten !== null && s.wechsel > 0 && s.reserve_minuten >= 0) {
          out.push({ id: 'H4', text: `${p}: ${s.wechsel} Wechsel ohne Wechselzeit, Reserve ${s.reserve_minuten} min.` });
        }
      }
    }
    return out;
  }

  // ---------------------------------------------------------------- Gesamtergebnis

  /** Prüft einen unterschiedlich vollständigen Auftrag. katalog: Kennung -> Baustein. */
  function pruefeAuftrag(auftragEingabe: Auftrag32, katalogEingabe: Katalog31): Record<string, any> {
    const ang = angaben(auftragEingabe, facetten);
    const [auftrag, kat] = abschnitte(auftragEingabe, katalogEingabe);
    const stand = auswerten(auftrag, ang, kat, false);
    const annahmen: { feld: string; wert: any }[] = [
      ...sortiere(Object.keys(ang.annahme)).map((f) => ({ feld: f, wert: ang.annahme[f] })),
      ...MEHRFACH.flatMap((f) => ang.mehr_annahme[f].map((x) => ({ feld: f, wert: x }))),
      ...(hole(auftrag, 'annahmen_bindung', []) as any[]).map((x) => ({ feld: `${pyStr(x.ort)}:${pyStr(x.feld)}`, wert: null }))
    ];
    let vorschau: any = null;
    if (annahmen.length) {
      const v = auswerten(auftrag, ang, kat, true);
      const schl = (s: any) => new Map<string, string>(s.befunde.map((b: any) => [JSON.stringify([b.regel, b.ort]), b.ergebnis]));
      const a = schl(stand), b = schl(v);
      const keys = [...new Set([...a.keys(), ...b.keys()])].sort((x, y) => tupelVergleich(JSON.parse(x), JSON.parse(y)));
      vorschau = { status: v.status, annahmen, abweichungen: keys.filter((k) => a.get(k) !== b.get(k)).map((k) => {
        const [regel, ort] = JSON.parse(k);
        return { regel, ort, gesichert: a.get(k) ?? null, vorschau: b.get(k) ?? null };
      }) };
    }
    const ursachen: Record<string, number> = {};
    for (const u of URSACHEN) ursachen[u] = stand.befunde.filter((b: any) => hole(b, 'ursache') === u).length;
    const fest = (f: string) => f in ang.sicher || (ang.mehr[f] ?? []).some((x) => wahr(x));
    return {
      regelversion: AUFTRAG32_VERSION, status: stand.status, full_plan_validated: stand.full_plan_validated, stufe: stufe(auftrag, stand),
      befunde: stand.befunde, offen_nach_ursache: ursachen, naechste_frage: naechsteFrage(stand, ang),
      angaben: {
        gesichert: sortiere([...Object.keys(ang.sicher), ...MEHRFACH.filter(fest)]), angenommen: annahmen.map((x) => x.feld),
        egal: ang.egal, unbekannt: ang.unbekannt, widerspruch: sortiere(Object.keys(ang.widerspruch)),
        nicht_geprueft: [...[...ang.mehr.frei, ...ang.mehr.kontext].map((x) => (typeof x === 'string' ? x : `${pyStr(x.facette ?? x.merkmal)}: ${pyStr(x.wert)}`)),
          ...('vorwissen' in ang.sicher ? [`vorwissen: ${pyStr(ang.sicher.vorwissen)}`] : [])]
      },
      vorschau, pruefbereich: stand.pruefbereich, teilgruppen: stand.teilgruppen, ungepruefte_bausteine: stand.ungepruefte_bausteine,
      ableitung: { ...stand.ableitung, je_phase: stand.sichten }, einsaetze: stand.einsaetze, hinweise: hinweise(auftrag, stand, kat),
      zusagegrenze: ZUSAGEGRENZE_KOMPOSITION
    };
  }

  return { pruefeAuftrag };
}
