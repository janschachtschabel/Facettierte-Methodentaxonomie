import { describe, it, expect } from 'vitest';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadFmtData } from '../src/load-data.js';
import { createMatcher, createValidator } from '../src/index.js';

/**
 * Werte, die die Berechnung braucht und die der Lesetest 2026-12-04 als ungelesen fand. Eigene Sätze, nicht aus dem
 * Goldsatz.
 */
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..', '..');
const D = loadFmtData(path.join(ROOT, 'data'));
const M = createMatcher(D, createValidator(D));
const k = (t: string) => M.lesen(t).kriterien as Record<string, unknown>;

describe('Zeit und Termine', () => {
  it('Stunden sind Zeitstunden, Unterrichtsstunden 45 Minuten', () => {
    expect(k('Exkursion Klasse 9, 3 Stunden').zeitMin).toBe(180);
    expect(k('Klasse 9, 2 Unterrichtsstunden').zeitMin).toBe(90);
    expect(k('Klasse 9, eine Doppelstunde').zeitMin).toBe(90);
  });
  it('„N mal M Minuten“ ist das ganze Budget und N Termine', () => {
    expect(k('Klasse 8, 5 mal 45 Minuten, Projekt')).toMatchObject({ zeitMin: 225, termine: 5 });
    expect(k('Klasse 8, drei mal 90 Minuten')).toMatchObject({ zeitMin: 270, termine: 3 });
  });
  it('Tage eines Projekts sind Termine, eine Frist nicht', () => {
    expect(k('Projekt Klasse 6 über fünf Tage').termine).toBe(5);
    expect(k('Klasse 6, Abgabe in drei Tagen, 45 Minuten').termine).toBeUndefined();
    expect(k('Klasse 6, zwei Tage je 3 Stunden')).toMatchObject({ zeitMin: 360, termine: 2 });
  });
  it('ein Wechsel ist kein Zeitbudget', () => {
    expect(k('Stationen, 2 Minuten Wechsel, 50 Minuten, Klasse 5').zeitMin).toBe(50);
  });
});

describe('Gruppengröße und Stufe', () => {
  it('liest die Zahl am Ende einer Liste, Zahlwörter und Kurse mit Größe', () => {
    expect(k('Physik Klasse 8, Hebel, 45 min, 27').gruppe).toBe(27);
    expect(k('Werkstatt, zwei Azubis, Bohren, 30 min').gruppe).toBe(2);
    expect(k('Seminar 35, Fallanalyse, 90 min').gruppe).toBe(35);
    expect(k('Kochkurs mit 9 Erwachsenen, 2 Stunden').gruppe).toBe(9);
  });
  it('eine Teilgruppe ist keine Gruppengröße', () => {
    expect(k('Klasse 5, ein Schüler mit Förderbedarf, 45 Minuten').gruppe).toBeUndefined();
  });
  it('liest Klassennamen und Schularten', () => {
    expect(k('Vertretung 6c, 45 Minuten').bildungsstufe).toBe('sek1');
    expect(k('Fachschule Sozialpädagogik, 20 Studierende').bildungsstufe).toBe('berufsbildung');
    expect(k('Firmenschulung, 10 Personen, Excel').bildungsstufe).toBe('erwachsenenbildung');
  });
});

describe('Geräte, Netz, KI, Schrift, Austausch', () => {
  it('Geräte je Person, geteilt oder keine', () => {
    expect(k('Klasse 7, 25 Lernende, eigene Geräte, 45 Minuten').maxTechnik).toBe('t-einzeln');
    expect(k('Klasse 7, 25 Lernende, nur 8 Tablets, 45 Minuten').maxTechnik).toBe('t-geteilt');
    expect(k('Klasse 7, 25 Lernende, ohne digitale Geräte').maxTechnik).toBe('t-keine');
  });
  it('kein Internet zu Hause ist kein Unterricht ohne Internet', () => {
    expect(k('Klasse 9, einige haben kein Internet zu Hause, 45 Minuten').ohneInternet).toBeUndefined();
    expect(k('Klasse 9, kein WLAN im Raum, 45 Minuten').ohneInternet).toBe(true);
  });
  it('ein KI-Verbot schließt KI aus', () => {
    expect(k('Klasse 11, KI ist nicht erlaubt, 90 Minuten').ohneKI).toBe(true);
    expect(k('Klasse 11, KI-Nutzung verboten').ohneKI).toBe(true);
  });
  it('die ganze Gruppe schreibt noch nicht', () => {
    expect(k('Klasse 1, die Kinder schreiben noch nicht, 20 Minuten').ohneSchrift).toEqual(['schreiben']);
    expect(k('Klasse 1, ohne Lesen und Schreiben, 20 Minuten').ohneSchrift).toEqual(['lesen', 'schreiben']);
  });
  it('Austausch unter Lernenden ist interaktiv', () => {
    expect(k('Klasse 8, die Lernenden erklären einander die Begriffe, 15 Minuten').engagement).toEqual(['interaktiv']);
    expect(k('Hochschule, mit dem Sitznachbarn besprechen, 10 Minuten').engagement).toEqual(['interaktiv']);
  });
});

describe('Review 2026-12-04: keine Fehllesungen', () => {
  it('Teilzeiten, Pausen und „zweimal“ sind kein Budget', () => {
    expect(k('Klasse 10, 45 min, darin 3 mal 10 Minuten Übung')).toMatchObject({ zeitMin: 45 });
    expect(k('Klasse 10, 45 min, darin 3 mal 10 Minuten Übung').termine).toBeUndefined();
    expect(k('Klasse 7, 45 Minuten, die Kinder sollen zweimal 3 Minuten laut lesen').zeitMin).toBe(45);
    expect(k('Klasse 7, Doppelstunde, 2x 5 Minuten Pause').zeitMin).toBe(90);
    expect(k('Klasse 7, Doppelstunde, 2 Stunden Mathe').zeitMin).toBe(90);
  });
  it('eine Bitte an die App und eine Lehrkraft als Subjekt sind keine Lernhandlung', () => {
    expect(k('Kannst du eine Einheit zum Thema Bruchrechnung planen? Klasse 6').handlung).toBeUndefined();
    expect(k('Hilf mir, eine Doppelstunde zu planen').handlung).toBeUndefined();
    expect(k('Die Lehrerin stellt die Aufgabe vor, Klasse 8, Bruchrechnung').handlung).toBeUndefined();
  });
  it('Raum, Aufgabe, Seitenzahlen, Jahre und Fristen sind weder Stufe noch Gruppe noch Termine', () => {
    expect(k('Gymnasium, Raum 2b, Lyrik').bildungsstufe).toBeUndefined();
    expect(k('Klasse 9, 45 min, Buch S. 45, Nr. 3, 4').gruppe).toBeUndefined();
    expect(k('Mathe Klasse 6, Kapitel 1, 2, 3').gruppe).toBeUndefined();
    expect(k('Seminar 2, Hochschule 2025, 90 min').gruppe).toBeUndefined();
    expect(k('Klasse 7, 45 min, Lehrerin war 3 Tage krank').termine).toBeUndefined();
    expect(k('die letzten 3 Tage waren Projekttage').termine).toBeUndefined();
  });
  it('„Fr 3. Stunde“ ist kein Französisch', () => {
    expect(k('Vertretung, Fr 3. Stunde, Klasse 8, Bruchrechnung').fachbereich).toBe('mathe-informatik');
  });
});
