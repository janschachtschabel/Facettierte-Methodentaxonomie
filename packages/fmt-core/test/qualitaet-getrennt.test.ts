/**
 * Lesen und Zuordnung getrennt geprüft (Jan, 2026-12-04). Der Bericht entsteht mit `npm run qualitaet:getrennt`; dieser
 * Test hält die Untergrenzen des Stands vom 2026-12-04, damit eine Änderung am Leser oder an der Zuordnung sie nicht
 * unbemerkt unterschreitet. Steigt ein Wert, die Grenze im selben Commit anheben.
 */
import { describe, it, expect, beforeAll } from 'vitest';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadFmtData } from '../src/load-data.js';
import { createMatcher, createValidator } from '../src/index.js';
import { ladeGetrennt, pruefeGetrennt } from './qualitaet/getrennt/lauf.js';
import { bewerteLesen, leseAngaben, type Goldsatz } from './qualitaet/getrennt/lesetest.js';
import { anfrageAusAngaben, beurteile } from './qualitaet/getrennt/taxonomietest.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..', '..');
const D = loadFmtData(path.join(ROOT, 'data'));
const M = createMatcher(D, createValidator(D));
const G = ladeGetrennt(ROOT);

describe('Bewertung nach pruefe_leser_32.py', () => {
  const gold: Goldsatz = {
    version: 't',
    faelle: [
      {
        id: 'a',
        satz: 't',
        text: 'x',
        erwartet: { absicht: 'zielpassung', angaben: [{ kategorie: 'zeit', wert: 45 }, { kategorie: 'handlung', wert: 'act.recall' }], erlaubt: [{ kategorie: 'fach', wert: 'mathematik' }] },
        kritisch: ['handlung', 'absicht']
      }
    ]
  };
  it('zählt Treffer, falsch Gelesenes, Übersehenes, Erfundenes und kritisch Verlorenes', () => {
    const r = bewerteLesen(gold, () => [['zeit', 45], ['fach', 'mathematik'], ['anzahl', 20]]);
    expect([r.verlangt, r.gefunden, r.erfunden, r.kritischVerloren]).toEqual([2, 1, 1, 1]);
    expect(r.kategorien.handlung.uebersehen).toBe(1);
    const f = bewerteLesen(gold, () => [['zeit', 90], ['handlung', 'act.recall']]);
    expect([f.gefunden, f.kategorien.zeit.falsch, f.eReferenz, f.faelleSauber]).toEqual([1, 1, 1, 0]);
    // Ein erlaubter Schluss mit anderem Wert ist erfunden.
    expect(bewerteLesen(gold, () => [['fach', 'physik']]).erfunden).toBe(1);
  });

  it('liest die Klassenstufe aus dem Beleg und das Fach wie das Feld „Fach“', () => {
    expect(leseAngaben('Mathe Klasse 7, 25 Lernende, 45 Minuten', M)).toEqual(
      expect.arrayContaining([['stufe', 'sek1-7'], ['fach', 'mathematik'], ['anzahl', 25], ['zeit', 45]])
    );
  });

  it('Werte als feste Felder; ab 30 Minuten zählt nur ein Ablauf', () => {
    const { anfrage, ohneFeld } = anfrageAusAngaben([['stufe', 'sek1-7'], ['fach', 'geographie'], ['handlung', 'act.recall'], ['zeit', 45], ['austausch', 'exchange'], ['risiko', 'gefahrstoffe']]);
    expect(anfrage).toMatchObject({ bildungsstufe: 'sek1', fachbereich: 'gesellschaft', handlung: 'act.recall', zeitMin: 45, engagement: ['interaktiv'] });
    expect(ohneFeld).toEqual(['risiko']);
    const u = beurteile({ modus: 'phase', vorschlaege: [{ baustein: 'abrufquiz', dauerMin: 5 }] } as never, { zeit: 45 }, () => []);
    expect(u.kriterien.form).toBe(false);
    expect(beurteile({ modus: 'phase', vorschlaege: [{ baustein: 'abrufquiz', dauerMin: 5 }] } as never, { zeit: 15 }, () => []).gut).toBe(true);
  });
});

describe('Untergrenzen (Stand 2026-12-04)', () => {
  let e: ReturnType<typeof pruefeGetrennt>;
  beforeAll(() => {
    e = pruefeGetrennt(M, G);
  }, 120000);
  it('Lesen', () => {
    expect(e.lesen.faelle).toBe(199);
    expect(e.lesen.gefunden).toBeGreaterThanOrEqual(UNTERGRENZEN.gefunden);
    expect(e.lesen.eReferenz).toBeLessThanOrEqual(UNTERGRENZEN.erfundenHoechstens);
    expect(e.fachnamen.treffer).toBeGreaterThanOrEqual(UNTERGRENZEN.fachnamen);
  });
  it('Zuordnung', () => {
    expect(e.zuordnung.ausWerten.gut).toBeGreaterThanOrEqual(UNTERGRENZEN.ausWerten);
    expect(e.zuordnung.ausText.gut).toBeGreaterThanOrEqual(UNTERGRENZEN.ausText);
  });
});

// ausText 159 → 158 (2026-12-04, 35 neue Methoden): Ein Fall wird schlechter. T034 („Bio Klasse 6, Zwiebelzellen untersuchen,
// 45 Minuten, 8 Mikroskope“) füllt den Schritt Explore (Problemlösen, etwa 14 min) jetzt mit dem Gedankenexperiment (15 min)
// statt der Computersimulation (20 min): Es überschreitet die Zeit weniger, und keine Methode mit act.investigate passt in die
// Zeit dieses Schritts. Beide passen nicht zu einer Mikroskopierstunde; die Lücke liegt beim Lesen der Ausstattung („Mikroskope“)
// und bei kurzen Untersuchungsmethoden, nicht bei den Daten des Gedankenexperiments. ausWerten bleibt bei 147.
// erfundenHoechstens 33 → 37 (2026-12-05, Test 300): Die Themenerkennung nennt für Berufe ein grobes Fach (Elektroniker →
// Technik, Fachinformatiker → Informatik, Maschinenbau → Technik, Erzieher → Pädagogik, Kochkurs → Ernährung), wo der Goldsatz
// ein feineres erwartet; vorher blieb das Fach dort ungelesen.
// ausText 158 → 157 (Schrittpassung 2026-12-12): W06 („Texte der anderen lesen und Rückmeldung geben“) traf act.give_feedback
// nur über das Kooperative Skript im Konsolidierungsschritt; der Plan hat keinen Rückmeldeschritt, vorher wie nachher.
// ausText 157 → 156 (act.communicate, 2026-12-17): Der Goldsatz erwartet jetzt die neue Lernhandlung „sich sprachlich
// verständigen“ in entwicklung:S05 („Sprechen üben“) und neu:T078 („Gespräch spielen“). Vorher erwartete er dort keine
// Handlung. S05 plant Partnerarbeit/Chorsprechen/Peer-Tutoring ohne Methode mit act.communicate; strengeres Gold, kein Planrückschritt.
const UNTERGRENZEN = { gefunden: 765, erfundenHoechstens: 37, fachnamen: 77, ausWerten: 147, ausText: 156 };
