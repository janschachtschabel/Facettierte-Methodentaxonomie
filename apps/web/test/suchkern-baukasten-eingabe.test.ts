/**
 * Abbildung der Baukasten-Rahmenbedingungen (Schritt 1) auf den Eingabevertrag FMT 3.0 (D8): nur ausdrücklich Genanntes,
 * nichts erfinden, keine Lernhandlung aus dem Freitext. Was der Vertrag nicht kennt, wird nicht übertragen und als
 * „nicht Teil der Prüfung“ geführt; Widersprüche zwischen zwei Feldern werden genannt und nicht still aufgelöst.
 * Jede erzeugte Eingabe muss die Prüfung des Vertrags bestehen (dieselbe Prüfung wie POST /api/search).
 */
import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import Ajv2020 from 'ajv/dist/2020.js';
import { suchkern } from '@fmt/core';
import { SUCHKERN } from './katalogMock.js';
import { abbildungSuchkern, SPRUNGZIEL, STUFEN_3, stufeLabel, type SuchkernRahmen } from '../src/planner/suchkernEingabe.js';

const SCHEMA_32 = JSON.parse(
  fs.readFileSync(path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..', '..', 'data', 'fmt4', 'suche', 'schemas', 'suche-eingabe.schema.json'), 'utf8')
);
const schema32 = new Ajv2020({ strict: false, allErrors: true }).compile(SCHEMA_32);
/** Vertrag 3.0 mit den Raumwerten der Ergänzung 3.2 (wie die Suche 3.2.8 ihn dem Kern gibt). */
const V32 = JSON.parse(JSON.stringify(SUCHKERN.eingabevertrag)) as { kategorien: Record<string, { werte?: string[] }> };
V32.kategorien.raum.werte = [...new Set([...(V32.kategorien.raum.werte ?? []), 'bewegungsflaeche', 'aussenort', 'wandflaeche'])];

const aktionen = new Map(SUCHKERN.vokabulare.find((v) => v.id === 'actions')!.terms.map((t) => [t.id, t.pref_label_de]));
const K = { aktionen };
const bilde = (r: SuchkernRahmen) => abbildungSuchkern(r, K);
const AKTIONEN = new Set(aktionen.keys());

/**
 * Die Eingabe besteht die Vertragsprüfung des Kerns (wirft sonst SuchkernEingabeFehler). Ohne jede Angabe ist sie laut
 * Vertrag ein Eingabefehler („angaben enthält keine Angabe“); dann ruft der Baukasten die Suche nicht auf.
 */
const gueltig = (r: SuchkernRahmen) => {
  const a = bilde(r);
  if (Object.keys(a.eingabe.angaben).length) {
    expect(schema32(a.eingabe), JSON.stringify(schema32.errors)).toBe(true);
    // Der Kern sieht die Angaben ohne zweck (wirkt nur auf die Rangfolge) und ohne verbindlichkeit.
    const { zweck: _z, ...rest } = a.eingabe.angaben;
    if (Object.keys(rest).length) expect(() => suchkern.pruefeEingabe({ id: a.eingabe.id, text: a.eingabe.text, angaben: rest }, V32 as never, AKTIONEN)).not.toThrow();
  } else expect(() => suchkern.pruefeEingabe(a.eingabe, SUCHKERN.eingabevertrag as never, AKTIONEN)).toThrow(/keine Angabe/);
  return a;
};

describe('abbildungSuchkern: leerer Baukasten', () => {
  it('ohne Angaben entsteht eine leere Eingabe ohne Lernhandlung und ohne Text', () => {
    const a = gueltig({});
    expect(a.eingabe).toEqual({ id: 'baukasten', angaben: {} });
    expect(a.uebertragen).toEqual([]);
    expect(a.nichtTeil).toEqual([]);
    expect(a.hatHandlung).toBe(false);
  });

  it('der Freitext geht wörtlich als text mit; eine Lernhandlung wird nie daraus abgeleitet', () => {
    const a = gueltig({ text: 'Die Lernenden sollen sich gegenseitig neue Wörter erklären, 26 Lernende, 15 Minuten.' });
    expect(a.eingabe.text).toBe('Die Lernenden sollen sich gegenseitig neue Wörter erklären, 26 Lernende, 15 Minuten.');
    expect(a.eingabe.angaben).toEqual({});
    expect(a.hatHandlung).toBe(false);
  });

  it('ein Freitext über 4000 Zeichen wird nicht gekürzt, sondern nicht übertragen und genannt', () => {
    const a = gueltig({ text: 'x'.repeat(4001) });
    expect(a.eingabe.text).toBeUndefined();
    expect(a.nichtTeil).toEqual([expect.objectContaining({ feld: 'Beschreibung' })]);
  });
});

describe('abbildungSuchkern: Lernhandlung', () => {
  it('überträgt die gewählte Lernhandlung und eine zweite, mit Klartext-Label', () => {
    const a = gueltig({ handlung: 'act.explain', handlung2: 'act.compare' });
    expect(a.eingabe.angaben).toEqual({ handlung: 'act.explain', handlung2: 'act.compare' });
    expect(a.hatHandlung).toBe(true);
    expect(a.uebertragen.map((u) => u.klartext)).toEqual(['Erklären', 'Vergleichen']);
    expect(a.uebertragen.map((u) => u.kategorie)).toEqual(['handlung', 'handlung2']);
  });

  it('eine unbekannte Lernhandlung wird nicht übertragen und genannt', () => {
    const a = gueltig({ handlung: 'act.zaubern' });
    expect(a.eingabe.angaben).toEqual({});
    expect(a.hatHandlung).toBe(false);
    expect(a.nichtTeil[0].feld).toBe('Lernhandlung');
  });

  it('eine zweite Lernhandlung ohne erste oder gleich der ersten wird nicht übertragen', () => {
    expect(gueltig({ handlung2: 'act.compare' }).eingabe.angaben).toEqual({});
    const gleich = gueltig({ handlung: 'act.explain', handlung2: 'act.explain' });
    expect(gleich.eingabe.angaben).toEqual({ handlung: 'act.explain' });
    expect(gleich.nichtTeil.map((n) => n.feld)).toEqual(['Zweite Lernhandlung']);
  });
});

describe('abbildungSuchkern: Rahmen aus Schritt 1', () => {
  it('Zahlen gehen nur als ganze Zahlen im Bereich des Vertrags mit; nichts wird gerundet', () => {
    const a = gueltig({ klassengroesse: '26', zeitMin: 45, termine: '3', lehrende: 2 });
    expect(a.eingabe.angaben).toEqual({ anzahl: 26, zeit: 45, termine: 3, lehrende: 2 });
    const b = gueltig({ klassengroesse: '25.5', termine: '0' });
    expect(b.eingabe.angaben).toEqual({});
    expect(b.nichtTeil.map((n) => n.feld)).toEqual(['Klassengröße', 'Termine']);
  });

  it('eine leere Klassengröße wird nicht aus dem Text gelesen', () => {
    expect(gueltig({ text: '26 Lernende', klassengroesse: '' }).eingabe.angaben).toEqual({});
  });

  it('zwei verschiedene Zeitangaben sind ein Widerspruch: keine wird übertragen', () => {
    const a = gueltig({ zeitMin: 45, zeitErgaenzt: '90' });
    expect(a.eingabe.angaben).toEqual({});
    expect(a.nichtTeil[0].grund).toMatch(/Widerspruch/);
    expect(gueltig({ zeitMin: 45, zeitErgaenzt: '45' }).eingabe.angaben).toEqual({ zeit: 45 });
    expect(gueltig({ zeitErgaenzt: '30' }).eingabe.angaben).toEqual({ zeit: 30 });
  });

  it('Raum: die angezeigten Eigenschaften, soweit der Vertrag 3.2 sie kennt (alle sechs); Unbekanntes ist nicht Teil der Prüfung', () => {
    const a = gueltig({ raum: 'klassenraum', raumBietet: ['wandflaeche', 'stellflaeche', 'schreibplatz'] });
    expect(a.eingabe.angaben).toEqual({ raum: ['schreibplatz', 'stellflaeche', 'wandflaeche'] });
    expect(a.nichtTeil).toEqual([]);
    // Ohne gewählten Raum gibt es keine Raumangabe.
    expect(gueltig({ raumBietet: ['schreibplatz'] }).eingabe.angaben).toEqual({});
    // Draußen und Bewegungsfläche gehen seit 3.2 mit.
    expect(gueltig({ raum: 'draussen', raumBietet: ['aussenort', 'bewegungsflaeche'] }).eingabe.angaben).toEqual({ raum: ['bewegungsflaeche', 'aussenort'] });
    // Ein Raum ohne bekannte Eigenschaft: keine Angabe (der Vertrag kennt keine leere Menge).
    const leer = gueltig({ raum: 'x', raumBietet: [] });
    expect(leer.eingabe.angaben).toEqual({});
    expect(leer.nichtTeil.map((n) => n.feld)).toContain('Raum');
  });

  it('Zweck der Einheit (3.2.8) geht als zweck mit; ein unbekannter Wert nicht', () => {
    const a = gueltig({ handlung: 'act.recall', pruef: { zweck: 'wiederholen' } });
    expect(a.eingabe.angaben).toEqual({ handlung: 'act.recall', zweck: 'wiederholen' });
    expect(a.uebertragen.find((u) => u.kategorie === 'zweck')?.klartext).toBe('Wiederholen');
    const b = gueltig({ handlung: 'act.recall', pruef: { zweck: 'spass' } });
    expect(b.eingabe.angaben).toEqual({ handlung: 'act.recall' });
    expect(b.nichtTeil.map((n) => n.feld)).toEqual(['Zweck der Einheit']);
  });

  it('„noch nicht sicher“ bei Geräten oder Internet: Verbindlichkeit rueckfrage, nur für übertragene Angaben', () => {
    const a = gueltig({ handlung: 'act.recall', pruef: { geraete: 'je_person', netz: 'ja', unsicher: ['netz'] } });
    expect(a.eingabe.verbindlichkeit).toEqual({ netz: 'rueckfrage' });
    expect(a.uebertragen.find((u) => u.kategorie === 'netz')?.klartext).toMatch(/noch nicht sicher/);
    // Ohne Angabe oder für andere Kategorien: keine Verbindlichkeit.
    expect(gueltig({ handlung: 'act.recall', pruef: { unsicher: ['netz', 'geraete', 'stufe'] } }).eingabe.verbindlichkeit).toBeUndefined();
    // Stammt der Wert aus einem anderen Feld (Häkchen „Ohne Internet“, Verfügbare Technik), gilt der Haken nicht.
    expect(gueltig({ handlung: 'act.recall', ohneInternet: true, technik: 't-einzeln', pruef: { unsicher: ['netz', 'geraete'] } }).eingabe.verbindlichkeit).toBeUndefined();
  });

  it('Häkchen „ohne“ werden zu ausdrücklichen Nein-Angaben; ohne Häkchen bleibt alles offen', () => {
    const a = gueltig({ ohneInternet: true, ohneKI: true, ohneSchrift: ['lesen', 'schreiben'] });
    expect(a.eingabe.angaben).toEqual({ netz: false, ki: false, faehigkeit_lesen: false, faehigkeit_schreiben: false });
    expect(gueltig({ ohneInternet: false, ohneKI: false, ohneSchrift: [] }).eingabe.angaben).toEqual({});
  });

  it('Technik: nur „Gerät je Person“ und „keine Geräte“ sind eindeutig; die übrigen Stufen nicht', () => {
    expect(gueltig({ technik: 't-einzeln' }).eingabe.angaben).toEqual({ geraete: 'je_person' });
    expect(gueltig({ technik: 't-keine' }).eingabe.angaben).toEqual({ geraete: 0 });
    const g = gueltig({ technik: 't-geteilt' });
    expect(g.eingabe.angaben).toEqual({});
    expect(g.nichtTeil[0].feld).toBe('Verfügbare Technik');
  });

  it('Bildungsstufe: eindeutige Bereiche gehen mit, Schulstufen ohne Klasse nicht', () => {
    expect(gueltig({ bildungsstufe: 'hochschule' }).eingabe.angaben).toEqual({ stufe: 'hochschule' });
    expect(gueltig({ bildungsstufe: 'berufsbildung' }).eingabe.angaben).toEqual({ stufe: 'beruf' });
    expect(gueltig({ bildungsstufe: 'erwachsenenbildung' }).eingabe.angaben).toEqual({ stufe: 'erwachsene' });
    const s = gueltig({ bildungsstufe: 'sek1' });
    expect(s.eingabe.angaben).toEqual({});
    expect(s.nichtTeil[0].grund).toMatch(/Klassenstufe/);
  });

  it('Sprachniveau geht mit; Vorwissen aus FMT 2.x hat eine andere Skala und geht nicht mit', () => {
    const a = gueltig({ sprachniveau: 'b1', vorwissen: 'gering' });
    expect(a.eingabe.angaben).toEqual({ sprachniveau: 'B1' });
    expect(a.nichtTeil.map((n) => n.feld)).toEqual(['Vorwissen (Planung)']);
  });

  it('weitere Angaben ohne Gegenstück im Vertrag werden genannt, nicht übertragen', () => {
    const a = gueltig({ sonstige: [{ feld: 'Thema', wert: 'Brüche' }, { feld: 'Didaktischer Ansatz', wert: 'Projektlernen' }] });
    expect(a.eingabe.angaben).toEqual({});
    expect(a.nichtTeil.map((n) => n.feld)).toEqual(['Thema', 'Didaktischer Ansatz']);
    expect(a.nichtTeil.every((n) => n.grund === 'nicht Teil der Prüfung')).toBe(true);
  });
});

describe('abbildungSuchkern: Angaben für die Prüfung', () => {
  it('Klassenstufe, Vorwissen, Geräte, Internet, Lesen und Schreiben', () => {
    const a = gueltig({
      pruef: { stufe: 'sek1-7', vorwissen: 'keins', geraete: '12', netz: 'ja', lesen: 'ja', schreiben: 'nein' }
    });
    expect(a.eingabe.angaben).toEqual({ stufe: 'sek1-7', vorwissen: 'keins', geraete: 12, netz: true, faehigkeit_lesen: true, faehigkeit_schreiben: false });
    expect(a.uebertragen.find((u) => u.kategorie === 'stufe')!.klartext).toBe('Sekundarstufe I, Klasse 7');
  });

  it('passt die Klassenstufe zur Bildungsstufe, gilt sie; widerspricht sie, geht keine mit', () => {
    expect(gueltig({ bildungsstufe: 'sek1', pruef: { stufe: 'sek1-7' } }).eingabe.angaben).toEqual({ stufe: 'sek1-7' });
    const w = gueltig({ bildungsstufe: 'primar', pruef: { stufe: 'sek1-7' } });
    expect(w.eingabe.angaben).toEqual({});
    expect(w.nichtTeil[0].grund).toMatch(/Widerspruch/);
  });

  it('ein Häkchen „ohne Internet“ und „Internet: ja“ widersprechen sich', () => {
    const a = gueltig({ ohneInternet: true, pruef: { netz: 'ja' } });
    expect(a.eingabe.angaben).toEqual({});
    expect(a.nichtTeil[0].grund).toMatch(/Widerspruch/);
    expect(gueltig({ ohneInternet: true, pruef: { netz: 'nein' } }).eingabe.angaben).toEqual({ netz: false });
    const l = gueltig({ ohneSchrift: ['lesen'], pruef: { lesen: 'ja' } });
    expect(l.eingabe.angaben).toEqual({});
  });

  it('Geräte: ungültige Anzahl und Widerspruch zur Technik werden genannt', () => {
    expect(gueltig({ pruef: { geraete: 'je_person' } }).eingabe.angaben).toEqual({ geraete: 'je_person' });
    expect(gueltig({ pruef: { geraete: '-1' } }).eingabe.angaben).toEqual({});
    expect(gueltig({ technik: 't-keine', pruef: { geraete: '5' } }).eingabe.angaben).toEqual({});
    expect(gueltig({ technik: 't-einzeln', pruef: { geraete: 'je_person' } }).eingabe.angaben).toEqual({ geraete: 'je_person' });
  });

  it('Klassenstufen: alle Werte des Vertrags mit Klartext', () => {
    expect(STUFEN_3).toEqual((SUCHKERN.eingabevertrag.kategorien.stufe.werte as string[]));
    expect(STUFEN_3.map(stufeLabel).every((l) => !l.includes('-'))).toBe(true);
    expect(stufeLabel('primar-3')).toBe('Primarstufe, Klasse 3');
  });
});

describe('abbildungSuchkern: Befunde K10 (Zeit, Prototyp-Schlüssel, unbekannte Ja/Nein-Werte)', () => {
  it('ungültiges Zeitbudget (0 oder keine ganze Zahl) und gültige ergänzte Zeit: die gültige Zeit geht mit, das Budget wird genannt', () => {
    for (const zeitMin of [0, 12.5, -3]) {
      const a = gueltig({ zeitMin, zeitErgaenzt: '30' });
      expect(a.eingabe.angaben, String(zeitMin)).toEqual({ zeit: 30 });
      expect(a.uebertragen.find((u) => u.kategorie === 'zeit')!.feld).toBe('Zeit');
      expect(a.nichtTeil).toEqual([expect.objectContaining({ feld: 'Zeitbudget' })]);
    }
  });

  it('gültiges Zeitbudget und ungültige ergänzte Zeit: das Budget geht mit, die ergänzte Zeit wird genannt (nicht still verworfen)', () => {
    const a = gueltig({ zeitMin: 45, zeitErgaenzt: 'abc' });
    expect(a.eingabe.angaben).toEqual({ zeit: 45 });
    expect(a.nichtTeil).toEqual([expect.objectContaining({ feld: 'Zeit' })]);
  });

  it('Schlüssel aus dem Prototyp (constructor, toString, __proto__) gelten nicht als bekannte Werte', () => {
    for (const x of ['constructor', 'toString', '__proto__', 'hasOwnProperty']) {
      const a = gueltig({ technik: x, bildungsstufe: x, pruef: { vorwissen: x } });
      expect(a.eingabe.angaben, x).toEqual({});
      const gruende = Object.fromEntries(a.nichtTeil.map((n) => [n.feld, n.grund]));
      expect(gruende['Verfügbare Technik'], x).toMatch(/ohne Anzahl der Geräte/);
      expect(gruende['Bildungsstufe'], x).toBe('nicht Teil der Prüfung');
      expect(gruende['Vorwissen'], x).toMatch(/unbekannter Wert/);
      // Mit Klassenstufe: kein angeblicher Widerspruch zur unbekannten Bildungsstufe.
      expect(gueltig({ bildungsstufe: x, pruef: { stufe: 'sek1-7' } }).eingabe.angaben, x).toEqual({ stufe: 'sek1-7' });
      // Raum: eine unbekannte Eigenschaft heißt wie ihr Code, nicht wie eine Funktion des Prototyps.
      const r = gueltig({ raum: 'klassenraum', raumBietet: [x, 'schreibplatz'] });
      expect(r.nichtTeil.map((n) => n.feld), x).toEqual([`Raum: ${x}`]);
    }
  });

  it('unbekannte Ja/Nein-Werte (JA, yes, 1) fallen nicht still weg, sondern stehen in nichtTeil', () => {
    const a = gueltig({ pruef: { netz: 'JA', lesen: 'yes', schreiben: '1' } });
    expect(a.eingabe.angaben).toEqual({});
    expect(a.nichtTeil.map((n) => n.feld)).toEqual(['Internetzugang', 'Alle können lesen', 'Alle können schreiben']);
    expect(a.nichtTeil.every((n) => /unbekannter Wert/.test(n.grund))).toBe(true);
    // Mit Häkchen „ohne Internet“ gilt das Häkchen; der unbekannte Wert wird trotzdem genannt.
    const h = gueltig({ ohneInternet: true, pruef: { netz: 'JA' } });
    expect(h.eingabe.angaben).toEqual({ netz: false });
    expect(h.nichtTeil.map((n) => n.feld)).toEqual(['Internetzugang']);
  });
});

describe('Sprungziele der Rückfragen', () => {
  it('jede Rückfrage der Oberflächentexte hat ein Feld in Schritt 1, außer den Sicherheitsvoraussetzungen', () => {
    const fragen = Object.keys(SUCHKERN.uiTexte.rueckfragen);
    const ohne = fragen.filter((m) => !SPRUNGZIEL[m]);
    expect(ohne).toEqual(['safety_cleared']);
  });
});

describe('abbildungSuchkern: Zahlen aus dem Text (M8, Musterszenarien 2026-12-03)', () => {
  it('Teilnehmerzahl und Zeit, die der Vorschlag im Text las, gehen mit leeren Feldern in die Prüfung, mit „aus deinem Text“', () => {
    const a = gueltig({ text: '26 Lernende, 15 Minuten', ausText: { gruppe: 26, zeitMin: 15 } });
    expect(a.eingabe.angaben).toEqual({ anzahl: 26, zeit: 15 });
    expect(a.uebertragen).toEqual([
      { kategorie: 'anzahl', wert: 26, feld: 'Aus deinem Text', klartext: '26 Lernende (aus deinem Text)' },
      { kategorie: 'zeit', wert: 15, feld: 'Aus deinem Text', klartext: '15 Minuten (aus deinem Text)' }
    ]);
  });

  it('ein Feld geht vor; auch ein ungültiges Feld wird nicht still durch den Text ersetzt', () => {
    const a = gueltig({ klassengroesse: 30, zeitMin: 90, ausText: { gruppe: 26, zeitMin: 15 } });
    expect(a.eingabe.angaben).toEqual({ anzahl: 30, zeit: 90 });
    const b = gueltig({ klassengroesse: 'viele', zeitErgaenzt: 'x', ausText: { gruppe: 26, zeitMin: 15 } });
    expect(b.eingabe.angaben).toEqual({});
  });
});
