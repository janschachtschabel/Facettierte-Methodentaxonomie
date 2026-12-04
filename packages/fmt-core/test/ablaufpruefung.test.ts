import { describe, it, expect } from 'vitest';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadFmtData } from '../src/load-data.js';
import {
  brauchtVorprodukt,
  erzeugtVorprodukt,
  pruefeAblauf,
  textdauer,
  wiederholungUeberAblaeufe,
  type AblaufBefund
} from '../src/ablaufpruefung.js';
import type { Arrangement, ArrangementNode } from '../src/types.js';

/**
 * Prüfung der Abläufe nach Jans Rückmeldung vom 2026-12-04. Die sieben Abläufe unten sind genau die, die die App am
 * 2026-12-04 für Jans Szenarien vorgeschlagen hat (Kette, Methode, Minuten); Jans Urteil steht je Fall dabei.
 */
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..', '..');
const D = loadFmtData(path.join(ROOT, 'data'));
const blocks = new Map(D.bausteine.map((b) => [b.kennung, b]));

type Zeile = [schritt: string, baustein: string, dauer: number];
function ablauf(kette: string, fachbereich: string, zeilen: Zeile[], wiederkehr?: string): Arrangement {
  const teile: ArrangementNode[] = zeilen.map(([kettenschritt, baustein, dauerMin]) => ({ typ: 'Einsatz', baustein, dauerMin, kettenschritt }));
  if (wiederkehr) teile.push({ typ: 'Wiederkehr', baustein: wiederkehr, anzahl: 3, abstand: 'P2D', ausserhalbBudget: true });
  return { typ: 'Arrangement', name: 'Jan', reichweite: 'r3', zieltyp: kette, kontext: { fachbereich }, ablauf: { typ: 'Sequenz', teile } };
}

export const JAN_ABLAEUFE = {
  deutschMaerchen: ablauf('konzeptaufbau', 'sprachen', [
    ['k1', 'ampelspiel', 5],
    ['k2', 'vortrag-prompts', 15],
    ['k3', 'abrufquiz', 8],
    ['k4', 'blitz-anwendung', 12],
    ['k5', 'zielscheiben-feedback', 5]
  ], 'eselsbruecken-mnemonik'),
  biologieMikroskop: ablauf('fertigkeit-bewegung', 'nawi-technik', [
    ['b1', 'demonstrationsexperiment', 11],
    ['b2', 'demonstration-nachmachen', 15],
    ['b3', 'transferauftrag-variation', 20],
    ['b4', 'freispiel-primar', 35],
    ['b5', 'zielscheiben-feedback', 9]
  ]),
  englischShopping: ablauf('produktion', 'sprachen', [
    ['pd1', 'stummer-impuls', 5],
    ['pd2', 'vorlesen-lesung', 5],
    ['pd3', 'rollenspiel', 30],
    ['pd4', 'one-minute-paper', 5]
  ]),
  geschichteRom: ablauf('konzeptaufbau', 'gesellschaft', [
    ['k1', 'ampelspiel', 11],
    ['k2', 'vortrag-prompts', 32],
    ['k3', 'abrufquiz', 10],
    ['k4', 'textlupe', 28],
    ['k5', 'zielscheiben-feedback', 9]
  ], 'zickzack-dialog'),
  physikStrom: ablauf('konzeptaufbau', 'nawi-technik', [
    ['k1', 'vorhersage-aufgabe', 5],
    ['k2', 'vortrag-prompts', 16],
    ['k3', 'abrufquiz', 7],
    ['k4', 'blitz-anwendung', 12],
    ['k5', 'votum-ei', 5]
  ], 'abrufquiz'),
  kunstFarben: ablauf('fuenf-e', 'aesthetik', [
    ['e1', 'positionslinie', 9],
    ['e2', 'entdeckendes-lernen', 30],
    ['e3', 'vergleichende-instruktion', 21],
    ['e4', 'peer-feedback-rubric', 22],
    ['e5', 'ampelspiel', 8]
  ]),
  erdkundeWetter: ablauf('kooperatives-lernen', 'gesellschaft', [
    ['ko1', 'cocktail-party', 5],
    ['ko2', 'kooperatives-skript', 23],
    ['ko3', 'brain-dump', 10],
    ['ko4', 'exit-ticket', 7]
  ], 'zickzack-dialog')
};

const hat = (bs: AblaufBefund[], art: AblaufBefund['art'], baustein?: string) =>
  bs.some((b) => b.art === art && (baustein === undefined || b.baustein === baustein));

describe('Textdauer und Vorprodukt aus der Beschreibung der Methode', () => {
  it('liest Minuten und Runden aus der Durchführung', () => {
    expect(textdauer(blocks.get('rollenspiel')!)).toEqual({ min: 12, typisch: 29 });
    expect(textdauer(blocks.get('cocktail-party')!)).toEqual({ min: 6, typisch: 14 });
    expect(textdauer(blocks.get('blitz-anwendung')!)).toEqual({ min: 7, typisch: 9 });
    expect(textdauer(blocks.get('ampelspiel')!)).toBeNull();
    expect(textdauer({ durchfuehrung: ['Gesamtdauer insgesamt 20–30 Minuten', 'Auswerten'] })).toEqual({ min: 20, typisch: 30 });
    // Review PR 2: eine Minute, Dezimalzahlen, Stunden, „insgesamt“ nur direkt vor der Dauer.
    expect(textdauer({ durchfuehrung: ['1 Minute nachdenken'] })).toEqual({ min: 1, typisch: 1 });
    expect(textdauer({ durchfuehrung: ['1,5 min vorstellen'] })).toEqual({ min: 2, typisch: 2 });
    expect(textdauer({ durchfuehrung: ['Gruppenarbeit (1 Stunde)'] })).toEqual({ min: 60, typisch: 60 });
    expect(textdauer({ durchfuehrung: ['Arbeiten (20 min)', 'Insgesamt drei Gruppen, danach 3 min Feedback'] })).toEqual({ min: 23, typisch: 23 });
  });

  it('erkennt Methoden, die einen Textentwurf oder Produkte voraussetzen', () => {
    expect(brauchtVorprodukt(blocks.get('textlupe')!)).toBe('text');
    expect(brauchtVorprodukt(blocks.get('schreibkonferenz')!)).toBe('text');
    expect(brauchtVorprodukt(blocks.get('peer-feedback-rubric')!)).toBe('produkt');
    expect(brauchtVorprodukt(blocks.get('museumsgang')!)).toBe('produkt');
    // Verfasst ihren Entwurf selbst.
    expect(brauchtVorprodukt(blocks.get('ki-textfeedback')!)).toBeNull();
    expect(brauchtVorprodukt(blocks.get('ampelspiel')!)).toBeNull();
    // Review PR 2: wer selbst schreibt, braucht keinen Entwurf; „eigene Texte“ ist ein Entwurf.
    expect(brauchtVorprodukt({ durchfuehrung: ['Die Lernenden schreiben einen eigenen Text'] })).toBeNull();
    expect(brauchtVorprodukt({ durchfuehrung: ['Lesen', 'Die Lernenden tauschen ihre eigenen Texte'] })).toBe('text');
  });

  it('erkennt, was eine Methode erzeugt', () => {
    expect(erzeugtVorprodukt(blocks.get('ki-textfeedback')!).has('text')).toBe(true);
    expect(erzeugtVorprodukt(blocks.get('gestaltungsaufgabe-gruppen')!).has('produkt')).toBe(true);
    expect(erzeugtVorprodukt(blocks.get('entdeckendes-lernen')!).size).toBe(0);
    expect(erzeugtVorprodukt(blocks.get('vortrag-prompts')!).size).toBe(0);
    // Review PR 2: bezeichnen, kennzeichnen und die Verfassung erzeugen nichts.
    expect(erzeugtVorprodukt({ durchfuehrung: ['Die Lernenden bezeichnen die Teile', 'Sie kennzeichnen Fehler'] }).size).toBe(0);
    expect(erzeugtVorprodukt({ durchfuehrung: ['Artikel der Verfassung lesen'] }).size).toBe(0);
    expect(erzeugtVorprodukt({ durchfuehrung: ['Sie zeichnen eine Skizze'] }).has('produkt')).toBe(true);
  });
});

describe('Jans sieben Abläufe: die Prüfung findet, was Jan gefunden hat', () => {
  const P = Object.fromEntries(Object.entries(JAN_ABLAEUFE).map(([k, a]) => [k, pruefeAblauf(a, D)])) as Record<
    keyof typeof JAN_ABLAEUFE,
    AblaufBefund[]
  >;

  it('1 Deutsch: Kurztransfer ist länger, als die Beschreibung trägt', () => {
    expect(hat(P.deutschMaerchen, 'zeit', 'blitz-anwendung')).toBe(true);
    expect(hat(P.deutschMaerchen, 'voraussetzung')).toBe(false);
  });

  it('2 Biologie: Vorlage und Methode aus dem Sport', () => {
    const f = P.biologieMikroskop.filter((b) => b.art === 'fachfremd');
    expect(f.some((b) => !b.baustein && /Einstimmen und Bewegungsvorstellung aktivieren/.test(b.text))).toBe(true);
    expect(hat(P.biologieMikroskop, 'fachfremd', 'demonstration-nachmachen')).toBe(true);
  });

  it('3 Englisch: passives Vorlesen in einer Arbeitsphase, Rollenspiel länger als seine Schritte', () => {
    expect(hat(P.englischShopping, 'phasenpassung', 'vorlesen-lesung')).toBe(true);
    expect(hat(P.englischShopping, 'zeit', 'rollenspiel')).toBe(true);
  });

  it('4 Geschichte: Textlupe ohne Textentwurf, gestrecktes Ampelspiel, langer Vortrag', () => {
    expect(P.geschichteRom.find((b) => b.art === 'voraussetzung')).toMatchObject({ baustein: 'textlupe', schwere: 'warnung', kettenschritt: 'k4' });
    expect(hat(P.geschichteRom, 'zeit', 'ampelspiel')).toBe(true);
    expect(hat(P.geschichteRom, 'zeit', 'vortrag-prompts')).toBe(true);
  });

  it('5 Physik: die Wiederkehr wiederholt das Abrufquiz der Stunde', () => {
    expect(hat(P.physikStrom, 'wiederholung', 'abrufquiz')).toBe(true);
  });

  it('6 Kunst: Peer-Feedback ohne Produkte, Ampelspiel ist keine Lernstandsprüfung', () => {
    expect(hat(P.kunstFarben, 'voraussetzung', 'peer-feedback-rubric')).toBe(true);
    expect(hat(P.kunstFarben, 'phasenpassung', 'ampelspiel')).toBe(true);
  });

  it('7 Erdkunde: Cocktail-Party zu kurz für ihre Runden, Titel mit falschem Fach', () => {
    expect(hat(P.erdkundeWetter, 'zeit', 'cocktail-party')).toBe(true);
    const m = pruefeAblauf(JAN_ABLAEUFE.erdkundeWetter, D, { titelFachbereich: 'aesthetik', titelFach: 'Kunst' });
    expect(m.find((b) => b.art === 'metadaten')?.text).toMatch(/„Kunst“/);
    expect(pruefeAblauf(JAN_ABLAEUFE.erdkundeWetter, D, { titelFachbereich: 'gesellschaft' }).some((b) => b.art === 'metadaten')).toBe(false);
  });

  it('über die Abläufe: Ampelspiel in drei, Abrufquiz in drei Abläufen', () => {
    const w = wiederholungUeberAblaeufe(Object.values(JAN_ABLAEUFE));
    expect(w.find((x) => x.baustein === 'ampelspiel')?.ablaeufe).toBe(3);
    expect(w.find((x) => x.baustein === 'abrufquiz')?.ablaeufe).toBe(3);
  });

  it('ein Ablauf ohne die Fehler hat keine Befunde', () => {
    const gut = ablauf('konzeptaufbau', 'sprachen', [
      ['k1', 'ampelspiel', 5],
      ['k2', 'vortrag-prompts', 15],
      ['k3', 'abrufquiz', 8],
      ['k4', 'blitz-anwendung', 9],
      ['k5', 'zielscheiben-feedback', 5]
    ]);
    expect(pruefeAblauf(gut, D)).toEqual([]);
  });

  it('dieselbe Methode zweimal in der Stunde', () => {
    const a = ablauf('konzeptaufbau', 'sprachen', [
      ['k1', 'abrufquiz', 5],
      ['k3', 'abrufquiz', 5]
    ]);
    expect(pruefeAblauf(a, D).filter((b) => b.art === 'wiederholung')).toHaveLength(1);
  });

  it('verändert den Ablauf nicht', () => {
    const vorher = JSON.stringify(JAN_ABLAEUFE.geschichteRom);
    pruefeAblauf(JAN_ABLAEUFE.geschichteRom, D, { titelFachbereich: 'aesthetik' });
    expect(JSON.stringify(JAN_ABLAEUFE.geschichteRom)).toBe(vorher);
  });
});
