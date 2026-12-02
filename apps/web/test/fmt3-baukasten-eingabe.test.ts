/**
 * Abbildung der Baukasten-Rahmenbedingungen (Schritt 1) auf den Eingabevertrag FMT 3.0 (D8): nur ausdrücklich Genanntes,
 * nichts erfinden, keine Lernhandlung aus dem Freitext. Was der Vertrag nicht kennt, wird nicht übertragen und als
 * „nicht Teil der 3.0-Prüfung“ geführt; Widersprüche zwischen zwei Feldern werden genannt und nicht still aufgelöst.
 * Jede erzeugte Eingabe muss die Prüfung des Vertrags bestehen (dieselbe Prüfung wie POST /api/v3/suche).
 */
import { describe, it, expect } from 'vitest';
import { fmt3 } from '@fmt/core';
import { FMT3 } from './katalogMock.js';
import { abbildungFmt3, SPRUNGZIEL, STUFEN_3, stufeLabel, type Fmt3Rahmen } from '../src/planner/fmt3Eingabe.js';

const aktionen = new Map(FMT3.vokabulare.find((v) => v.id === 'actions')!.terms.map((t) => [t.id, t.pref_label_de]));
const K = { aktionen };
const bilde = (r: Fmt3Rahmen) => abbildungFmt3(r, K);
const AKTIONEN = new Set(aktionen.keys());

/**
 * Die Eingabe besteht die Vertragsprüfung des Kerns (wirft sonst Fmt3EingabeFehler). Ohne jede Angabe ist sie laut
 * Vertrag ein Eingabefehler („angaben enthält keine Angabe“); dann ruft der Baukasten die Suche nicht auf.
 */
const gueltig = (r: Fmt3Rahmen) => {
  const a = bilde(r);
  if (Object.keys(a.eingabe.angaben).length) expect(() => fmt3.pruefeEingabe(a.eingabe, FMT3.eingabevertrag as never, AKTIONEN)).not.toThrow();
  else expect(() => fmt3.pruefeEingabe(a.eingabe, FMT3.eingabevertrag as never, AKTIONEN)).toThrow(/keine Angabe/);
  return a;
};

describe('abbildungFmt3: leerer Baukasten', () => {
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

describe('abbildungFmt3: Lernhandlung', () => {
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

describe('abbildungFmt3: Rahmen aus Schritt 1', () => {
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

  it('Raum: die angezeigten Eigenschaften, soweit der Vertrag sie kennt; der Rest ist nicht Teil der Prüfung', () => {
    const a = gueltig({ raum: 'klassenraum', raumBietet: ['wandflaeche', 'stellflaeche', 'schreibplatz'] });
    expect(a.eingabe.angaben).toEqual({ raum: ['schreibplatz', 'stellflaeche'] });
    expect(a.nichtTeil).toEqual([expect.objectContaining({ feld: 'Raum: Wand oder Tafel' })]);
    // Ohne gewählten Raum gibt es keine Raumangabe.
    expect(gueltig({ raumBietet: ['schreibplatz'] }).eingabe.angaben).toEqual({});
    // Ein Raum ohne bekannte Eigenschaft: keine Angabe (der Vertrag kennt keine leere Menge).
    const leer = gueltig({ raum: 'draussen', raumBietet: ['aussenort'] });
    expect(leer.eingabe.angaben).toEqual({});
    expect(leer.nichtTeil.map((n) => n.feld)).toContain('Raum: draußen');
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
    expect(a.nichtTeil.map((n) => n.feld)).toEqual(['Vorwissen (FMT 2.x)']);
  });

  it('weitere Angaben ohne Gegenstück im Vertrag werden genannt, nicht übertragen', () => {
    const a = gueltig({ sonstige: [{ feld: 'Thema', wert: 'Brüche' }, { feld: 'Didaktischer Ansatz', wert: 'Projektlernen' }] });
    expect(a.eingabe.angaben).toEqual({});
    expect(a.nichtTeil.map((n) => n.feld)).toEqual(['Thema', 'Didaktischer Ansatz']);
    expect(a.nichtTeil.every((n) => n.grund === 'nicht Teil der 3.0-Prüfung')).toBe(true);
  });
});

describe('abbildungFmt3: Angaben für die Prüfung nach FMT 3.0', () => {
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
    expect(STUFEN_3).toEqual((FMT3.eingabevertrag.kategorien.stufe.werte as string[]));
    expect(STUFEN_3.map(stufeLabel).every((l) => !l.includes('-'))).toBe(true);
    expect(stufeLabel('primar-3')).toBe('Primarstufe, Klasse 3');
  });
});

describe('Sprungziele der Rückfragen', () => {
  it('jede Rückfrage der Oberflächentexte hat ein Feld in Schritt 1, außer den Sicherheitsvoraussetzungen', () => {
    const fragen = Object.keys(FMT3.uiTexte.rueckfragen);
    const ohne = fragen.filter((m) => !SPRUNGZIEL[m]);
    expect(ohne).toEqual(['safety_cleared']);
  });
});
