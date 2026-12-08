/**
 * Abnahme der Komposition 3.1 (K1–K16) gegen die Python-Referenz baukasten/komposition31.py:
 * 1. die 33 Abnahmefälle aus test/fixtures/fmt3/abnahmefaelle-komposition.json und die 10 Beispielpläne byteidentisch
 *    (json.dumps-Form; Goldantworten mit python -I aus der Referenz erzeugt, nie von Hand),
 * 2. Plan und Katalog bleiben unverändert, Antworten gültig nach baukasten_antwort_3.1.schema.json,
 * 3. ausgewählte Unit-Tests aus tests/test_komposition31.py (Randfälle und Eingabefehler).
 */
import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { fileURLToPath } from 'node:url';
import Ajv2020 from 'ajv/dist/2020.js';
import { erstelleKomposition31, SuchkernKompositionFehler, type Katalog31, type Plan31 } from '../../src/suchkern/komposition31.js';
import { pythonJson } from '../../src/suchkern/pythonform.js';
import { FIX } from '../fixtures/fmt3/pfad.js';

const HIER = path.dirname(fileURLToPath(import.meta.url));
const DATA = path.resolve(HIER, '..', '..', '..', '..', 'data');
const lies = (p: string) => JSON.parse(fs.readFileSync(p, 'utf-8'));
const gz = (f: string) => JSON.parse(zlib.gunzipSync(fs.readFileSync(path.join(HIER, 'komposition', f))).toString('utf8'));
const begriffe = (vid: string): string[] => lies(path.join(DATA, 'fmt4', 'vokabulare', `${vid}.json`)).terms.map((t: { id: string }) => t.id);

const K = erstelleKomposition31({ aktionen: begriffe('actions'), faehigkeiten: begriffe('capabilities'), lernfunktionen: begriffe('legacy_learning_functions') });
const ajv = new Ajv2020({ strict: false, allErrors: true });
const SCHEMA = ajv.compile(lies(FIX('schemas/baukasten-antwort.schema.json')));

type Gold = { id: string; ok?: unknown; fehler?: string };
function lauf(plan: Plan31, katalog: Katalog31): Gold {
  try {
    return { id: '', ok: K.oeffentlich(K.pruefePlan(plan, katalog)) };
  } catch (e) {
    if (e instanceof SuchkernKompositionFehler) return { id: '', fehler: e.message };
    throw e;
  }
}
function pruefeFall(id: string, plan: Plan31, katalog: Katalog31, soll: Gold) {
  const vorher = JSON.stringify([plan, katalog]);
  const ist = lauf(plan, katalog);
  expect(JSON.stringify([plan, katalog]), `${id}: Eingabe verändert`).toBe(vorher);
  if (soll.fehler !== undefined) {
    expect(ist.fehler, id).toBe(soll.fehler);
  } else {
    expect(ist.fehler, id).toBeUndefined();
    expect(pythonJson(ist.ok), id).toBe(pythonJson(soll.ok));
    expect(SCHEMA(JSON.parse(JSON.stringify(ist.ok))), `${id} ${JSON.stringify(SCHEMA.errors?.slice(0, 3))}`).toBe(true);
  }
}

describe('Komposition 3.1: Abnahmefälle byteidentisch zur Referenz', () => {
  const faelle = lies(FIX('abnahmefaelle-komposition.json')).faelle as { id: string; plan: Plan31; bausteine: { id: string }[] }[];
  const gold: Gold[] = gz('komposition_abnahme.json.gz');
  it('33 Fälle', () => expect(faelle.length).toBe(33));
  faelle.forEach((fall, i) => {
    it(fall.id, () => {
      expect(gold[i].id).toBe(fall.id);
      const kat: Katalog31 = {};
      for (const b of fall.bausteine) kat[b.id] = b;
      pruefeFall(fall.id, fall.plan, kat, gold[i]);
    });
  });
});

describe('Komposition 3.1: Beispielpläne byteidentisch zur Referenz', () => {
  const ordner = path.join(HIER, 'komposition', 'beispiele');
  const kat: Katalog31 = {};
  for (const b of lies(path.join(ordner, 'bausteine.json')).bausteine) kat[b.id] = b;
  const dateien = fs.readdirSync(ordner).filter((f) => /^[01].*\.json$/.test(f)).sort();
  const gold: Gold[] = gz('komposition_beispiele.json.gz');
  it('10 Beispiele', () => expect(dateien).toEqual(gold.map((g) => g.id)));
  dateien.forEach((f, i) => it(f, () => pruefeFall(f, lies(path.join(ordner, f)), kat, gold[i])));
});

// ---------------------------------------------------------------- Unit-Tests aus tests/test_komposition31.py

const bau = (id: string, x: Record<string, unknown> = {}, h: string[] = ['act.explain'], mi = 5) => {
  const { braucht = [], review = 'reviewed', ...rest } = x;
  return { id, version: '1', name: id, handlungen: h, braucht, gruppe: { min: 1, max: null }, dauer: { min: mi, typisch: mi }, review, granularitaet: 'activity', ...rest };
};
const u = (id: string, b?: string | null, x: Record<string, unknown> = {}) => ({ id, art: 'verwendung', baustein: b ?? id, ...x });
const seq = (...kinder: unknown[]) => ({ id: 's', art: 'flow.sequence', kinder, phase: 'p' });
const plan = (ablauf: unknown, o: { anzahl?: number; h?: string[]; minuten?: number | null; res?: Record<string, number>; [k: string]: unknown } = {}): Plan31 => {
  const { anzahl = 10, h = ['act.explain'], minuten = 45, res = {}, ...x } = o;
  const anf: Record<string, unknown> = { anzahl, handlungen: h, phasen: [{ id: 'p', minuten, ressourcen: res }] };
  for (const f of ['teilgruppen', 'ueberlappungen', 'pruefbezug', 'angebotsgroesse', 'startartefakte', 'phasen']) {
    if (f in x) {
      anf[f] = x[f];
      delete x[f];
    }
  }
  return { id: 't', version: '1', anfrage: anf, ablauf, ...x };
};
const kat = (...bs: { id: string }[]): Katalog31 => Object.fromEntries(bs.map((b) => [b.id, b]));
const erg = (p: Plan31, c: Katalog31, regel: string, ort?: string) =>
  [...new Set(K.pruefePlan(p, c).befunde.filter((b) => b.regel === regel && (ort === undefined || b.ort === ort)).map((b) => b.ergebnis))].sort();
const wahl = (entscheidet: string, x: Record<string, unknown> = {}) => ({ id: 'w', art: 'flow.choice', entscheidet, phase: 'p', kinder: [u('a'), u('b')], ...x });
const frei = (kinder: unknown[], wer = 'lernende') => ({ id: 'f', art: 'flow.any_order', entscheidet: wer, phase: 'p', kinder });
const tg = (id: string, n: number, ...bedarf: string[]) => ({ id, anzahl: n, bedarf });
const anp = (x: Record<string, unknown> = {}) => ({ id: 'A', teilgruppe: 't', art: 'zugang', deckt: 'cap.read_content', mittel: 'Hilfe', uebernimmt: [],
  handlung_nachher: 'wie_baustein', beleg: { review: 'reviewed', quelle: 'Beispiel' }, ...x });
const LESEN = kat(bau('a', { braucht: ['cap.read_content'] }), bau('b', { braucht: ['cap.read_content'] }), bau('c'),
  bau('ab', { ablauf: { id: 'x', art: 'flow.sequence', kinder: [u('a'), u('b')] } }, undefined, 10));
const stand = (p: Plan31, c = LESEN) => K.pruefePlan(p, c).teilgruppen.t.stand;

describe('Komposition 3.1: Regeln (aus test_komposition31.py)', () => {
  it('P1 Zeit: zwei Bausteine zu je 30 min in 45 min sind ein Konflikt', () => {
    expect(erg(plan(seq(u('a'), u('b'))), kat(bau('a', {}, undefined, 30), bau('b', {}, undefined, 30)), 'K2')).toEqual(['konflikt']);
  });

  it('P2 gleichzeitige Ressource: Konflikt bei Aufteilung, erfüllt nacheinander, offen ohne Verfügbarkeit', () => {
    const r = { ressourcen: { stellflaeche: { menge: 1, je: 'plan' } } };
    const c = kat(bau('a', r), bau('b', r));
    const par = { id: 'x', art: 'flow.parallel', modus: 'aufteilung', phase: 'p', kinder: [u('a'), u('b')] };
    expect(erg(plan(par, { res: { stellflaeche: 1 } }), c, 'K3')).toEqual(['konflikt']);
    expect(erg(plan(seq(u('a'), u('b')), { res: { stellflaeche: 1 } }), c, 'K3')).toEqual(['erfuellt']);
    expect(erg(plan(par), c, 'K3')).toEqual(['offen']);
  });

  it('P3 Anschluss: falsche Reihenfolge lässt ihn offen', () => {
    const c = kat(bau('a', { konsumiert: ['plakat'] }), bau('b', { produziert: [{ id: 'plakat', reichweite: 'gemeinsam' }] }));
    const r = K.pruefePlan(plan(u('a', null, { phase: 'p' })), c);
    expect(r.status).toBe('bedingt');
    expect(r.full_plan_validated).toBe(false);
    expect(erg(plan(seq(u('b'), u('a'))), c, 'K4')).toEqual(['erfuellt']);
    expect(erg(plan(seq(u('a'), u('b'))), c, 'K4')).toEqual(['offen']);
  });

  it('P4 Zielhandlung: Zuschauen zählt nicht (D6)', () => {
    const c = kat(bau('a'));
    expect(erg(plan(u('a', null, { phase: 'p' }), { h: ['act.justify'] }), c, 'K5')).toEqual(['konflikt']);
    expect(erg(plan(u('a', null, { phase: 'p', beteiligung: 'beobachten' })), c, 'K5')).toEqual(['konflikt']);
  });

  it('P5/P6 Gruppengröße und Block ab 180 min', () => {
    expect(erg(plan(u('a', null, { phase: 'p' })), kat(bau('a', { gruppe: { min: 1, max: 4 } })), 'K6')).toEqual(['konflikt']);
    const block = { minuten: 200, angebotsgroesse: { termine: 1, minuten_je_termin: 200 } };
    expect(erg(plan(u('a', null, { phase: 'p' }), block), kat(bau('a')), 'K8')).toEqual(['konflikt']);
    expect(erg(plan(seq(u('a'), u('b', 'a', { lernfunktion: 'function.reflection' })), block), kat(bau('a')), 'K8')).toEqual(['erfuellt']);
  });

  it('Anpassung bleibt in tiefer Verschachtelung; nur an einem Teil reicht nicht', () => {
    const c = { ...LESEN, aussen: bau('aussen', { ablauf: { id: 'y', art: 'flow.sequence', kinder: [u('innen', 'ab')] } }, undefined, 10) };
    const p = plan(u('o', 'aussen', { phase: 'p' }), { teilgruppen: [tg('t', 3, 'cap.read_content')], anpassungen: [anp({ gilt_fuer: 'o' })] });
    expect(stand(p, c)).toBe('gestützt');
    expect(K.pruefePlan(p, c).teilgruppen.t.verwendungen.length).toBe(2);
    const grund = { teilgruppen: [tg('t', 3, 'cap.read_content')] };
    expect(stand(plan(u('o', 'ab', { phase: 'p' }), { anpassungen: [anp({ gilt_fuer: 'o/x/a' })], ...grund }))).toBe('nicht gedeckt');
    expect(stand(plan(u('o', 'ab', { phase: 'p' }), { anpassungen: [anp({ ausgenommen: ['o/x/b'] })], ...grund }))).toBe('nicht gedeckt');
  });

  it('B8 zwei Anpassungen teilen eine Aufsicht: Konflikt, beide Teilgruppen zu klären', () => {
    const p = plan(u('a', null, { phase: 'p' }), { teilgruppen: [tg('t', 2, 'cap.read_content'), tg('v', 2, 'cap.read_content')],
      anpassungen: [anp({ ressourcen: [{ id: 'aufsicht' }] }), anp({ id: 'B', teilgruppe: 'v', ressourcen: [{ id: 'aufsicht' }] })] });
    const r = K.pruefePlan(p, LESEN);
    expect(r.status).toBe('konflikt');
    expect([r.teilgruppen.t.stand, r.teilgruppen.v.stand]).toEqual(['zu klären', 'zu klären']);
  });

  it('B9 Zieländerung nur mit Zustimmung und nie Zusage', () => {
    const f = (z: boolean) => plan(u('a', null, { phase: 'p' }), { teilgruppen: [tg('t', 3, 'cap.read_content')],
      anpassungen: [anp({ handlung_nachher: ['act.describe'], zustimmung_lehrkraft: z })] });
    expect(stand(f(false))).toBe('nicht gedeckt');
    expect(stand(f(true))).toBe('zu klären');
    expect(erg(f(true), LESEN, 'K5', 't:act.explain')).toEqual(['offen']);
    expect(erg(f(true), LESEN, 'K5', 'rest:act.explain')).toEqual(['erfuellt']);
  });

  it('Auswahl: Lehrkraft vermeidbar, Lernende nicht; k aus n zählt die Wege', () => {
    const c = kat(bau('a', {}, undefined, 10), bau('b', {}, undefined, 90));
    expect(K.pruefePlan(plan(wahl('lehrkraft')), c).status).toBe('bedingt');
    expect(K.pruefePlan(plan(wahl('lernende')), c).status).toBe('konflikt');
    const d = kat(bau('a'), bau('b'));
    expect(K.pruefePlan(plan(wahl('lehrkraft', { art: 'flow.select', min: 1, max: 2 })), d).wege).toBe(3);
    expect(K.pruefePlan(plan(wahl('lehrkraft', { art: 'flow.select', min: 0, max: 1 })), d).wege).toBe(3);
    expect(K.pruefePlan(plan(wahl('lehrkraft')), d).wege).toBe(2);
  });

  it('freie Reihenfolge: Zeit wie nacheinander, Ressource offen, nur in einer Phase', () => {
    const r = { ressourcen: { x: { menge: 1, je: 'plan' } } };
    const c = kat(bau('a', r, undefined, 20), bau('b', r, undefined, 20));
    expect(erg(plan(frei([u('a'), u('b')]), { minuten: 30 }), c, 'K2')).toEqual(['konflikt']);
    expect(erg(plan(frei([u('a'), u('b')], 'lehrkraft'), { res: { x: 1 } }), c, 'K3')).toEqual(['erfuellt']);
    expect(erg(plan(frei([u('a'), u('b')]), { res: { x: 1 } }), c, 'K3')).toEqual(['offen']);
    expect(erg(plan(frei([u('a'), u('b')]), { res: { x: 2 } }), c, 'K3')).toEqual(['erfuellt']);
    const { phase: _p, ...f } = frei([u('a', null, { phase: 'p' }), u('b', null, { phase: 'q' })]);
    expect(() => K.pruefePlan(plan(f, { phasen: [{ id: 'p', minuten: 45 }, { id: 'q', minuten: 45 }] }), kat(bau('a'), bau('b')))).toThrow(/K1/);
  });

  it('Wiederholung prüft die Obergrenze; Wahl in Wiederholung und zu viele Wege werden ausgewiesen', () => {
    const c = kat(bau('a', {}, undefined, 20));
    const r = (m: number) => plan({ id: 'r', art: 'flow.repeat', anzahl: { min: 1, max: m }, entscheidet: 'lernende', phase: 'p', kinder: [u('a')] });
    expect(K.pruefePlan(r(2), c).status).not.toBe('konflikt');
    expect(K.pruefePlan(r(3), c).status).toBe('konflikt');
    const { phase: _p, ...w } = wahl('lehrkraft');
    const d = kat(bau('a'), bau('b'));
    const x = K.pruefePlan(plan({ id: 'r', art: 'flow.repeat', anzahl: { min: 1, max: 2 }, phase: 'p', kinder: [w] }), d);
    expect([x.wege_vollstaendig, x.status]).toEqual([false, 'bedingt']);
    const viele = K.pruefePlan(plan(seq(...Array.from({ length: 10 }, (_, i) => ({ ...w, id: `w${i}` }))), { minuten: 100 }), d);
    expect([viele.wege, viele.wege_vollstaendig, viele.full_plan_validated]).toEqual([256, false, false]);
    expect(viele.befunde.some((b) => b.regel === 'K11')).toBe(true);
  });

  it('Gruppenbildung (K12)', () => {
    const f = (n: number, a: number, z: number, x: Record<string, unknown> = {}) =>
      erg(plan(u('a', null, { phase: 'p', bindung: { gruppierung: { groesse: { min: a, max: z }, ...x } } }), { anzahl: n }), kat(bau('a')), 'K12');
    expect(f(10, 2, 3)).toEqual(['erfuellt']);
    expect(f(5, 3, 4)).toEqual(['konflikt']);
    expect(f(7, 4, 4)).toEqual(['konflikt']);
    expect(f(12, 3, 4, { themen: 4 })).toEqual(['konflikt']);
    expect(f(12, 3, 4, { regel: 'zurueck_zu', bezug: 'fehlt' })).toEqual(['offen']);
  });

  it('K16 Platz: offen, belegt, unpassend, ungeprüfter Rahmen verletzt nicht', () => {
    const platz = (x: Record<string, unknown> = {}) => ({ id: 'pl', art: 'platz', lernfunktion: ['function.reflection'], ...x });
    const rahmen = (review = 'reviewed', x: Record<string, unknown> = {}) =>
      bau('r', { review, ablauf: { id: 'x', art: 'flow.sequence', kinder: [u('a'), platz(x)] } });
    const belegt = (b: string, fkt: string | null = 'function.reflection') =>
      plan(u('o', 'r', { phase: 'p', belegung: { pl: u('b', b, fkt ? { lernfunktion: fkt } : {}) } }));
    const c = kat(bau('a'), bau('b', {}, ['act.justify']), rahmen());
    const leer = plan(u('o', 'r', { phase: 'p' }), { h: ['act.justify'] });
    expect(K.pruefePlan(leer, c).status).toBe('bedingt');
    expect(erg(leer, c, 'K16')).toEqual(['offen']);
    expect(erg(leer, c, 'K5')).toEqual(['offen']);
    expect(K.pruefePlan(belegt('b'), c).status).toBe('im geprüften Umfang durchführbar');
    expect(erg(belegt('b', 'function.diagnosis'), c, 'K16')).toEqual(['konflikt']);
    expect(erg(belegt('b', null), c, 'K16')).toEqual(['offen']);
    expect(erg(belegt('b', 'function.diagnosis'), { ...c, r: rahmen('unreviewed') }, 'K16')).toEqual(['offen']);
    expect(() => K.exportiere30(plan(seq(u('a'), platz())), kat(bau('a')))).toThrow('Export verlangt belegte Pflichtplätze (K16)');
  });

  it('Planänderung zieht die Zusage zurück (Q-P08)', () => {
    const alt = plan(u('a', null, { phase: 'p' }), { teilgruppen: [tg('t', 3, 'cap.read_content')], anpassungen: [anp()] });
    const w = K.aenderungswirkung(alt, { ...alt, anpassungen: [] }, LESEN);
    expect(w.zurueckgezogen).toEqual(['t', 'plan']);
    expect(w.teilgruppen.t).toEqual({ vorher: 'gestützt', nachher: 'nicht gedeckt' });
    expect(w.befunde).toContainEqual({ regel: 'K14', ort: 't', vorher: 'erfuellt', nachher: 'offen' });
    const gleich = K.aenderungswirkung(alt, structuredClone(alt), LESEN);
    expect([gleich.befunde, gleich.zurueckgezogen]).toEqual([[], []]);
  });

  it('Varianten: Identität, neues Muster, Prüfung geht nicht auf die Variante über', () => {
    const KAT: Katalog31 = Object.fromEntries(lies(path.join(HIER, 'komposition', 'beispiele', 'bausteine.json')).bausteine.map((b: { id: string }) => [b.id, b]));
    expect(K.materialisiere('tps-quartett', KAT).handlungen).toEqual(KAT.tps.handlungen);
    expect(K.variantenwirkung('tps-quartett', KAT)).toBe('konstitutive Änderung');
    expect(K.variantenwirkung('tps', KAT)).toBe('muster');
    const c = { ...KAT, x: { id: 'x', variante_von: 'gruppenpuzzle', delta: { handlungen: ['act.analyse'] } }, y: { id: 'y', variante_von: 'denken', delta: { dauer: { min: 1 } } } };
    expect(K.variantenwirkung('x', c)).toBe('neues Muster');
    expect(K.variantenwirkung('y', c)).toBe('variante');
    expect(K.materialisiere('y', c).review).toBe('unreviewed');
    const p = plan(u('e', 'expertenarbeit', { phase: 'p', bindung: { gruppierung: { groesse: { min: 2, max: 2 } } } }));
    expect(() => K.pruefePlan(p, KAT)).toThrow(/K13/);
  });

  it('Beispiele: Export nach composition 3.0 ist ein Plan mit Sekunden und anonymen Personen', () => {
    const ordner = path.join(HIER, 'komposition', 'beispiele');
    const KAT: Katalog31 = Object.fromEntries(lies(path.join(ordner, 'bausteine.json')).bausteine.map((b: { id: string }) => [b.id, b]));
    const e = K.exportiere30(lies(path.join(ordner, '01-think-pair-share.json')), KAT);
    expect(e.schedule.activities.length).toBeGreaterThan(0);
    expect(e.schedule.windows[0].start).toBe(0);
    expect(e.schedule.participant_ids[0]).toBe('person:1');
  });

  it('Zyklen in Verwendung und Variantenkette sind Eingabefehler (K10)', () => {
    expect(() => K.pruefePlan(plan(u('a', null, { phase: 'p' })), kat(bau('a', { ablauf: u('x', 'b') }), bau('b', { ablauf: u('y', 'a') }))))
      .toThrow('Verwendungszyklus a → b → a; Wiederholung nur über flow.repeat (K10)');
    expect(() => K.pruefePlan(plan(u('a', null, { phase: 'p' })), { a: { id: 'a', variante_von: 'b', delta: { dauer: { min: 1 } } },
      b: { id: 'b', variante_von: 'a', delta: { dauer: { min: 1 } } } })).toThrow('Variantenkette enthält einen Zyklus: a → b → a (K10)');
  });

  const ungueltig: [string, unknown, string][] = [
    ['unbekannte Phase', u('a', null, { phase: 'fehlt' }), "a: unbekannte Phase 'fehlt' (K1)"],
    ['unbekannter Baustein', u('a', 'unbekannt', { phase: 'p' }), "unbekannter Baustein 'unbekannt' (K10)"],
    ['Version', u('a', null, { phase: 'p', version: '9' }), 'a: Version 9 von a nicht im Katalog (K10)'],
    ['Tippfehler', u('a', null, { phase: 'p', tippfehler: 1 }), "a: unbekannte Felder ['tippfehler']"],
    ['Entscheidungsrecht', wahl('niemand'), 'w: Auswahl ohne Entscheidungsrecht (F17, K11)'],
    ['flow.select ohne min', wahl('lehrkraft', { art: 'flow.select' }), 'w: flow.select braucht min und max (K11)'],
    ['select max > Wege', wahl('lehrkraft', { art: 'flow.select', min: 1, max: 3 }), 'w: Auswahl braucht 0 ≤ min ≤ max ≤ Anzahl der Wege (K11)'],
    ['Knoten doppelt', seq(u('a'), u('a')), "Knotenkennung 's/a' mehrfach"],
    ['Wiederholung unendlich', { id: 'r', art: 'flow.repeat', anzahl: { min: 1, max: null }, phase: 'p', kinder: [u('a')] },
      'r: Wiederholung braucht anzahl.min ≤ anzahl.max (F39, endlich)'],
    ['fremde Teilgruppe', { id: 'g', art: 'flow.parallel', modus: 'teilgruppen', phase: 'p', zuweisung: { a: ['fremd'], j: ['rest'] }, kinder: [u('a'), u('j')] },
      "g: unbekannte Teilgruppe 'fremd'"],
    ['Dauer min > typisch', u('a', null, { phase: 'p', bindung: { dauer: { min: 5, typisch: 3 } } }), 'a: dauer.min größer als dauer.typisch'],
    ['unbekannte Lernfunktion', u('a', null, { phase: 'p', lernfunktion: 'function.unsinn' }), "a: unbekannte Lernfunktion 'function.unsinn'"],
    ['konstitutiv gebunden', u('a', null, { phase: 'p', bindung: { handlungen: ['act.read'] } }), "a: ['handlungen'] gehört zur Identität von a; neue Variante anlegen (K13)"],
    ['Knoten ohne Kennung', { art: 'verwendung', baustein: 'a', phase: 'p', notiz: 'x'.repeat(100) },
      "Knoten ohne gültige Kennung: {'art': 'verwendung', 'baustein': 'a', 'phase': 'p', 'notiz': 'xxxxxxxxxxxxxxxxx"]
  ];
  for (const [name, ablauf, meldung] of ungueltig) {
    it(`Eingabefehler: ${name}`, () => {
      const p = plan(ablauf);
      const c = kat(bau('a'), bau('b'), bau('j'));
      const vorher = JSON.stringify([p, c]);
      let fehler: unknown;
      try {
        K.pruefePlan(p, c);
      } catch (e) {
        fehler = e;
      }
      expect(fehler).toBeInstanceOf(SuchkernKompositionFehler);
      expect((fehler as Error).message).toBe(meldung);
      expect(JSON.stringify([p, c])).toBe(vorher);
    });
  }

  it('Anfrage: fehlend, Phasen doppelt, ohne Zielhandlung', () => {
    expect(() => K.pruefePlan({ ablauf: u('a') }, kat(bau('a')))).toThrow('anfrage fehlt');
    expect(() => K.pruefePlan(plan(u('a'), { phasen: [{ id: 'p' }, { id: 'p' }] }), kat(bau('a')))).toThrow('phasen: mindestens eine, Kennungen eindeutig (K1)');
    expect(() => K.pruefePlan(plan(u('a'), { h: [] }), kat(bau('a')))).toThrow('handlungen: mindestens eine verlangte Zielhandlung (F03)');
    expect(() => K.pruefePlan(plan(u('a'), { anzahl: 2, teilgruppen: [tg('t', 3)] }), kat(bau('a')))).toThrow('Teilgruppe t größer als die Lerngruppe');
  });

  it('Mehrfachverwendung nennt die Funktion (K10), Vorlage 2.1 ist K9 offen', () => {
    const c = kat(bau('a'));
    expect(erg(plan(seq(u('x', 'a'), u('y', 'a'))), c, 'K10')).toEqual(['offen']);
    const f = { lernfunktion: 'function.reflection' };
    expect(erg(plan(seq(u('x', 'a', f), u('y', 'a', f))), c, 'K10')).toEqual([]);
    expect(erg(plan(u('a', null, { phase: 'p' }), { herkunft: 'vorlage_2_1' }), kat(bau('a', { review: 'unreviewed' })), 'K9')).toEqual(['offen']);
  });

  it('ungeprüft verletzt nicht, festgelegt schon; unbekannte Dauer ist offen', () => {
    expect(erg(plan(u('a', null, { phase: 'p' })), kat(bau('a', { review: 'unreviewed' }, undefined, 90)), 'K2')).toEqual(['offen']);
    expect(erg(plan(u('a', null, { phase: 'p' })), kat(bau('a', { review: 'unreviewed', gruppe: { min: 1, max: 2 } })), 'K6')).toEqual(['offen']);
    expect(erg(plan(u('a', null, { phase: 'p', bindung: { dauer: { typisch: 90 } } })), kat(bau('a', { review: 'unreviewed' })), 'K2')).toEqual(['konflikt']);
    const { dauer: _d, ...ohne } = bau('a');
    expect(erg(plan(u('a', null, { phase: 'p' })), kat(ohne), 'K2')).toEqual(['offen']);
  });
});

describe('Grenzen der App (Review PR 2): keine Eingabe sprengt Speicher oder Rechenzeit', () => {
  const ordner = path.join(HIER, 'komposition', 'beispiele');
  const KAT: Katalog31 = Object.fromEntries(lies(path.join(ordner, 'bausteine.json')).bausteine.map((b: { id: string }) => [b.id, b]));

  it('höchstens 500 Lernende, 500 gehen noch und schnell', () => {
    const p = lies(path.join(ordner, '03-stationen.json'));
    p.anfrage.anzahl = 20_000_000;
    expect(() => K.pruefePlan(p, KAT)).toThrow(SuchkernKompositionFehler);
    p.anfrage.anzahl = 500;
    const t = Date.now();
    K.pruefePlan(p, KAT);
    expect(Date.now() - t).toBeLessThan(3000);
  });

  it('höchstens 50 Wiederholungen', () => {
    const p = lies(path.join(ordner, '06-adaptiv.json'));
    const suche = (n: any): any => (n?.art === 'flow.repeat' ? n : (n?.kinder || []).map(suche).find(Boolean));
    suche(p.ablauf).anzahl.max = 10_000_000;
    expect(() => K.pruefePlan(p, KAT)).toThrow(/höchstens 50 Wiederholungen/);
  });
});
