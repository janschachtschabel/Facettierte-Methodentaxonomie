import { describe, it, expect } from 'vitest';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadFmtData } from '../src/load-data.js';
import { createMatcher, createValidator, teilgruppenStichworte } from '../src/index.js';
import type { MatchResult } from '../src/types.js';

/**
 * Befunde aus dem Szenariotest über POST /api/v1/plan (Zero-LLM-Planung aus Freitext), Kernseite.
 * B1 ohne Schrift, B2 Raumwörter, B4 Fehllesungen des Ziels, B5 Teilgruppen im Text.
 */
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..', '..');
const D = loadFmtData(path.join(ROOT, 'data'));
const M = createMatcher(D, createValidator(D));
const blocks = new Map(D.bausteine.map((b) => [b.kennung, b]));

/** Methoden der Antwort: Vorschläge einer Phase oder die Einsätze des Ablaufs. */
function methodenDer(r: MatchResult): string[] {
  if (r.modus === 'phase') return r.vorschlaege.map((v) => v.baustein);
  const out: string[] = [];
  const walk = (n: unknown) => {
    if (!n || typeof n !== 'object') return;
    const o = n as Record<string, unknown>;
    if (typeof o.baustein === 'string') out.push(o.baustein);
    for (const k of ['teile', 'begleitend', 'optionen']) if (Array.isArray(o[k])) (o[k] as unknown[]).forEach(walk);
    if (Array.isArray(o.belegung)) (o.belegung as Array<{ inhalt?: unknown }>).forEach((x) => walk(x.inhalt));
    if (o.haupt) walk(o.haupt);
  };
  walk(r.arrangement?.ablauf);
  return out;
}

describe('B1: ohne Schrift für die ganze Lerngruppe', () => {
  const PHASE = 'Deutsch Klasse 1, 22 Kinder, 20 Minuten, Bildergeschichte beschreiben, die Kinder können noch nicht lesen und schreiben';
  const ABLAUF = 'Deutsch Klasse 1, 22 Kinder, 45 Minuten, Bildergeschichte beschreiben, die Kinder können noch nicht lesen und schreiben';
  const OHNE_ANGABE = /Für die übrigen Methoden ist kein Schriftbedarf angegeben/;

  it('keine Methode mit Schriftbedarf Lesen oder Schreiben, weder als Phasenvorschlag noch im Ablauf', () => {
    for (const text of [PHASE, ABLAUF]) {
      const r = M.zuordnen({ text });
      expect(r.kriterien.ohneSchrift, text).toEqual(['lesen', 'schreiben']);
      const ids = methodenDer(r);
      expect(ids.length, text).toBeGreaterThan(0);
      for (const id of ids) expect(blocks.get(id)?.schriftbedarf || [], `${text}: ${id}`).toEqual([]);
    }
  });

  it('sagt in hinweise, dass für die übrigen Methoden kein Schriftbedarf angegeben ist und die Lehrkraft prüfen muss', () => {
    for (const text of [PHASE, ABLAUF]) {
      const h = (M.zuordnen({ text }).hinweise || []).find((x) => OHNE_ANGABE.test(x));
      expect(h, text).toBeTruthy();
      expect(h).toMatch(/Lesen oder Schreiben/);
      expect(h).toMatch(/prüfe/);
      expect(h).not.toMatch(/geeignet|empfohlen|wirksam/);
    }
    // Nur Schreiben fehlt: der Satz nennt nur Schreiben.
    const nurSchreiben = M.zuordnen({ text: 'Kunst Klasse 1, die Kinder können noch nicht schreiben, 45 Minuten' });
    const h = (nurSchreiben.hinweise || []).find((x) => OHNE_ANGABE.test(x));
    expect(h).toBeTruthy();
    expect(h).not.toMatch(/Lesen/);
  });

  it('ohne ohneSchrift kein solcher Satz', () => {
    const r = M.zuordnen({ text: 'Deutsch Klasse 1, 22 Kinder, 45 Minuten, Bildergeschichte beschreiben' });
    expect((r.hinweise || []).some((x) => OHNE_ANGABE.test(x))).toBe(false);
  });

  it('bleibt durch den Filter nichts übrig, sagt die Antwort es klar', () => {
    const anfrage = { modus: 'phase' as const, liefert: ['lernen-reflektiert', 'wissen-konsolidiert'] };
    expect(M.zuordnen(anfrage).modus === 'phase' && (M.zuordnen(anfrage) as { vorschlaege: unknown[] }).vorschlaege.length).toBeGreaterThan(0);
    const r = M.zuordnen({ ...anfrage, ohneSchrift: ['lesen', 'schreiben'] });
    expect(r.modus).toBe('phase');
    if (r.modus !== 'phase') return;
    expect(r.vorschlaege).toEqual([]);
    expect(r.hinweise).toContainEqual(expect.stringMatching(/^Keine Methode übrig: \d+ Methoden? scheide[nt] aus, weil sie Lesen oder Schreiben verlang/));
  });
});

describe('B4: Fehllesungen des Ziels', () => {
  const zielGeraten = (text: string) => {
    const r = M.zuordnen({ text });
    return { r, k: M.lesen(text).kriterien };
  };

  it('(a) „experimentell untersuchen“ ist keine Diagnose; dann lieber kein Ziel', () => {
    const { r, k } = zielGeraten('Chemie Klasse 9, 24 Lernende, 90 Minuten, Säuren und Basen experimentell untersuchen, Gefahrstoffe, Fachraum');
    expect(k.lernfunktion || []).not.toContain('diagnose');
    expect(k.ansatz || []).not.toContain('diagnose-feedback');
    // Test 300 (2026-12-05): „experimentell untersuchen“ nennt die Aufgabe, die Kette Experimentieren ist das Ziel.
    expect(r.modus === 'ablauf' && r.kette?.id).toBe('experiment');
    expect((r.pflichtangaben?.angenommen || []).some((x) => x.wert === 'diagnose')).toBe(false);
  });

  it('(b) „eigenes Produkt planen und gestalten“ ist keine Metakognition und kein Ansatz Reflexion', () => {
    const { r, k } = zielGeraten('Projekttag Klasse 10, 300 Minuten, 25 Lernende, Nachhaltigkeit, eigenes Produkt planen und gestalten');
    expect(k.lernfunktion || []).not.toContain('metakognition');
    expect(k.ansatz || []).not.toContain('reflexion');
    expect(k.engagement).toEqual(['konstruktiv']);
    expect((r.pflichtangaben?.angenommen || []).some((x) => x.wert === 'metakognition')).toBe(false);
  });

  it('(c) „beobachten und beschreiben“ ist keine Orientierung', () => {
    const { r, k } = zielGeraten(
      'Sachunterricht Klasse 3, 24 Kinder, 45 Minuten, Thema Wasserkreislauf, die Kinder sollen beobachten und beschreiben, Klassenraum ohne Geräte'
    );
    expect(k.lernfunktion || []).not.toContain('orientierung');
    expect(r.pflichtangaben?.fehlt).toContain('ziel');
  });

  it('wo der Text das Ziel trägt, bleibt es', () => {
    expect(M.lesen('Irgendwas Aktivierendes zum Thema Klimawandel').kriterien.lernfunktion).toEqual(['orientierung']);
    expect(M.lesen('Mathe Klasse 8, 45 Minuten, Lernstand zu linearen Funktionen feststellen').kriterien.lernfunktion).toContain('diagnose');
    expect(M.lesen('Klasse 9, 45 Minuten, das eigene Lernen planen und reflektieren').kriterien.lernfunktion).toContain('metakognition');
  });
});

describe('B5: Teilgruppen im Text', () => {
  it('„zwei/einige Kinder können nicht lesen“ ist eine Teilgruppe, nicht die ganze Lerngruppe', () => {
    for (const text of [
      'Deutsch Klasse 1, 22 Kinder, 45 Minuten, Bildergeschichte, zwei Kinder können noch nicht lesen',
      'Deutsch Klasse 1, 22 Kinder, 45 Minuten, Bildergeschichte, einige können noch nicht schreiben',
      'Kunst Klasse 1, 20 Kinder, 45 Minuten, ein Kind kann noch nicht lesen',
      'Deutsch Klasse 1, 22 Kinder, 45 Minuten, Bildergeschichte, 3 Kinder können noch nicht lesen'
    ]) {
      expect(M.lesen(text).kriterien.ohneSchrift, text).toBeUndefined();
    }
    for (const text of [
      'Deutsch Klasse 1, 22 Kinder, 20 Minuten, Bildergeschichte beschreiben, die Kinder können noch nicht lesen und schreiben',
      'Klasse 1 Sachunterricht Pflanzen, 20 Kinder können noch nicht lesen, 45 Minuten',
      'Sachunterricht Klasse 1, Jahreszeiten, Kinder können noch nicht lesen'
    ]) {
      expect(M.lesen(text).kriterien.ohneSchrift, text).toEqual(['lesen', 'schreiben']);
    }
  });

  it('teilgruppenStichworte nennt nur das Stichwort aus dem Text, mit der Gruppe, wenn der Text sie anlegt', () => {
    expect(
      teilgruppenStichworte('Mathematik Klasse 8, 28 Lernende, Doppelstunde 90 Minuten, lineare Funktionen erklären und anwenden, zwei Lernende mit Hörbeeinträchtigung')
    ).toEqual([{ stichwort: 'Hörbeeinträchtigung', gruppe: 'hoeren' }]);
    expect(teilgruppenStichworte('Englisch Klasse 6, 26 Lernende, 45 Minuten, Vokabeln wiederholen und sichern, eine Schülerin im Rollstuhl')).toEqual([
      { stichwort: 'im Rollstuhl', gruppe: 'motorik' }
    ]);
    expect(teilgruppenStichworte('Mathe Klasse 7, 45 Minuten Bruchrechnen, 26 Kinder, davon 5 DaZ-Kinder')).toEqual([{ stichwort: 'DaZ', gruppe: 'daz' }]);
    expect(teilgruppenStichworte('Deutsch Klasse 1, 22 Kinder, 45 Minuten, zwei Kinder können noch nicht lesen')).toEqual([{ stichwort: 'können noch nicht lesen' }]);
    expect(teilgruppenStichworte('Biologie Klasse 7, 45 Minuten, drei Lernende mit Förderbedarf')).toEqual([{ stichwort: 'Förderbedarf' }]);
    expect(teilgruppenStichworte('Geschichte Klasse 8, 45 Minuten, einige mit geringem Sprachstand')).toEqual([{ stichwort: 'Sprachstand' }]);
    expect(teilgruppenStichworte('Sport Klasse 6, 45 Minuten, ein Kind mit eingeschränkter Mobilität')).toEqual([{ stichwort: 'Mobilität' }]);
    for (const text of [
      'Mathe Klasse 7, 45 Minuten Brüche',
      'Pflegeausbildung 2. Lehrjahr: Transfer vom Bett in den Rollstuhl üben, Skills Lab, 90 Minuten, 16 Auszubildende',
      'Deutsch Klasse 1, 22 Kinder, die Kinder können noch nicht lesen'
    ]) {
      expect(teilgruppenStichworte(text), text).toEqual([]);
    }
  });
});

describe('Review W1: ganze Lerngruppe mit Zahlwort ist keine Teilgruppe', () => {
  const GANZE_GRUPPE = [
    'Förderschule, meine sechs Schüler können noch nicht lesen, 45 Minuten Sachunterricht Haustiere',
    'Alphabetisierungskurs, die acht Teilnehmenden können nicht lesen und schreiben, 60 Minuten, Thema Einkaufen',
    'Alle zehn Kinder können nicht lesen, Klasse 1, 45 Minuten, Thema Herbst'
  ];

  it('Artikel, Possessiv oder „alle“ vor dem Zahlwort: ohneSchrift bleibt, kein Teilgruppen-Stichwort', () => {
    for (const text of GANZE_GRUPPE) {
      expect(M.lesen(text).kriterien.ohneSchrift, text).toEqual(['lesen', 'schreiben']);
      expect(teilgruppenStichworte(text), text).toEqual([]);
    }
  });

  it('ein Zahlwort ohne größere Kopfzahl im Text ist die ganze Gruppe', () => {
    const text = 'Förderschule, sechs Schüler können noch nicht lesen, 45 Minuten Sachunterricht Haustiere';
    expect(M.lesen(text).kriterien.ohneSchrift).toEqual(['lesen', 'schreiben']);
    expect(teilgruppenStichworte(text)).toEqual([]);
  });

  it('Gegenproben: Zahlwort oder Ziffer mit größerer Kopfzahl bleibt Teilgruppe', () => {
    for (const text of [
      'Deutsch Klasse 1, 22 Kinder, 45 Minuten, Bildergeschichte, 3 Kinder können nicht lesen',
      'Klasse 3, 24 Kinder, zwei können noch nicht lesen',
      'Klasse 3, 24 Kinder, 45 Minuten, davon zwei können noch nicht lesen'
    ]) {
      expect(M.lesen(text).kriterien.ohneSchrift, text).toBeUndefined();
      expect(teilgruppenStichworte(text).length, text).toBe(1);
    }
    for (const text of [
      'Klasse 1, 22 Kinder können noch nicht lesen, 45 Minuten',
      'Klasse 1, 45 Minuten, die Kinder können noch nicht lesen',
      'Klasse 1, 45 Minuten, die Hälfte der Klasse kann noch nicht lesen'
    ]) {
      expect(M.lesen(text).kriterien.ohneSchrift, text).toEqual(['lesen', 'schreiben']);
    }
  });
});

describe('Review W5: weitere Wendungen für ohne Schrift', () => {
  it('„niemand/keiner/kein Kind kann lesen“ setzt ohneSchrift', () => {
    for (const text of [
      'Klasse 1, 45 Minuten, Thema Herbst, niemand kann lesen',
      'Klasse 1, 45 Minuten, Thema Herbst, keiner kann lesen oder schreiben',
      'Klasse 1, 45 Minuten, Thema Herbst, keines der Kinder kann lesen',
      'Klasse 1, 45 Minuten, Thema Herbst, kein Kind kann lesen'
    ]) {
      expect(M.lesen(text).kriterien.ohneSchrift, text).toEqual(['lesen', 'schreiben']);
    }
    expect(M.lesen('Kunst Klasse 1, 45 Minuten, keiner kann schreiben').kriterien.ohneSchrift).toEqual(['schreiben']);
  });

  it('„Alphabetisierung(skurs)“ setzt ohneSchrift', () => {
    for (const text of ['Alphabetisierungskurs, 60 Minuten, Thema Einkaufen', 'Erwachsenenbildung, Alphabetisierung, 90 Minuten, Thema Arztbesuch']) {
      expect(M.lesen(text).kriterien.ohneSchrift, text).toEqual(['lesen', 'schreiben']);
    }
  });

  it('„nicht gut/sicher/flüssig lesen“ setzt kein ohneSchrift, aber einen Hinweis', () => {
    for (const text of [
      'Deutsch Klasse 3, 24 Kinder, 45 Minuten, Thema Herbst, die Kinder können noch nicht gut lesen',
      'Deutsch Klasse 3, 24 Kinder, 45 Minuten, Thema Herbst, viele können nicht sicher lesen',
      'Deutsch Klasse 3, 24 Kinder, 45 Minuten, Thema Herbst, die Kinder lesen nicht flüssig'
    ]) {
      expect(M.lesen(text).kriterien.ohneSchrift, text).toBeUndefined();
      const h = (M.zuordnen({ text }).hinweise || []).find((x) => /Lesen ist laut Text noch unsicher/.test(x));
      expect(h, text).toBeTruthy();
      expect(h).toMatch(/prüfe/);
      expect(h).not.toMatch(/geeignet|empfohlen|wirksam/);
    }
    // Ohne solche Wendung kein Hinweis.
    const ohne = M.zuordnen({ text: 'Deutsch Klasse 3, 24 Kinder, 45 Minuten, Thema Herbst' });
    expect((ohne.hinweise || []).some((x) => /Lesen ist laut Text noch unsicher/.test(x))).toBe(false);
  });

  it('„kann keine Noten lesen“ bleibt ohne ohneSchrift', () => {
    expect(M.lesen('Musik Klasse 5, 45 Minuten, die Klasse kann keine Noten lesen').kriterien.ohneSchrift).toBeUndefined();
  });
});

describe('Review a: Gesamtdauer vor Teilzeiten', () => {
  it('„insgesamt/gesamt/zusammen N Minuten“ hat Vorrang vor einer früheren Minutenangabe', () => {
    const faelle: Array<[string, number]> = [
      ['Mathe Klasse 5, Brüche, nach 20 Minuten Wiederholung, insgesamt 45 Minuten', 45],
      ['Einstieg 10 Minuten, dann Erarbeitung, insgesamt 45 Minuten', 45],
      ['Englisch Klasse 7, Einstieg 5 Minuten, Gesamtdauer 90 Minuten', 90],
      ['Deutsch Klasse 6, Lesen 15 Minuten und Schreiben 30 Minuten, zusammen 45 Minuten', 45]
    ];
    for (const [text, min] of faelle) expect(M.lesen(text).kriterien.zeitMin, text).toBe(min);
    // Ohne Gesamtangabe gilt weiter die erste Minutenangabe.
    expect(M.lesen('Mathe Klasse 5, 45 Minuten, Brüche').kriterien.zeitMin).toBe(45);
  });
});

describe('Review b/c: Teilgruppen-Stichworte', () => {
  it('b) „der blinde Fleck“ und „Sprachförderung als Thema“ sind keine Teilgruppe', () => {
    for (const text of [
      'Biologie Klasse 9, 45 Minuten, Auge, der blinde Fleck',
      'Biologie Klasse 9, 45 Minuten, Versuch zum blinden Fleck',
      'Deutsch Klasse 11, 90 Minuten, Erörterung, Sprachförderung als Thema einer Erörterung',
      'Deutsch Klasse 11, 90 Minuten, Erörterung zum Thema Sprachförderung',
      'Politik Klasse 10, 45 Minuten, Debatte über Sprachförderung in Kitas'
    ]) {
      expect(teilgruppenStichworte(text), text).toEqual([]);
    }
    // Gegenproben: die Teilgruppe bleibt.
    expect(teilgruppenStichworte('Englisch Klasse 6, 26 Lernende, 45 Minuten, ein blinder Schüler')).toEqual([{ stichwort: 'blinder', gruppe: 'sehen' }]);
    expect(teilgruppenStichworte('Mathe Klasse 5, 24 Kinder, 45 Minuten, drei Kinder mit Sprachförderung')).toEqual([
      { stichwort: 'Sprachförderung', gruppe: 'daz' }
    ]);
  });

  it('c) „Hörgerät“ und „ohne Deutschkenntnisse“ nach einem Zahlwort werden als Stichwort genannt', () => {
    expect(teilgruppenStichworte('Englisch Klasse 6, 25 Lernende, ein Kind mit Hörgerät, 45 Minuten Vokabeln')).toEqual([{ stichwort: 'Hörgerät' }]);
    expect(teilgruppenStichworte('Englisch Klasse 6, 25 Lernende, zwei Kinder ohne Deutschkenntnisse, 45 Minuten Vokabeln')).toEqual([
      { stichwort: 'ohne Deutschkenntnisse' }
    ]);
  });
});

describe('Review e: technische Diagnose ist keine Lerndiagnose', () => {
  it('„Diagnose am/an …“ ist kein Ansatz Diagnose und keine Lernfunktion Diagnose', () => {
    for (const text of [
      'Berufsschule Kfz, 16 Auszubildende, Fehlerdiagnose am Fahrzeug, 90 Minuten Werkstatt',
      'Berufsschule Kfz, 16 Auszubildende, Diagnose an der Bordelektrik, 90 Minuten'
    ]) {
      const k = M.lesen(text).kriterien;
      expect(k.ansatz || [], text).not.toContain('diagnose-feedback');
      expect(k.lernfunktion || [], text).not.toContain('diagnose');
    }
    // Gegenprobe: Lernstandsdiagnose bleibt.
    expect(M.lesen('Mathe Klasse 8, 45 Minuten, Diagnose des Lernstands zu Brüchen').kriterien.ansatz).toContain('diagnose-feedback');
  });
});

describe('B2: Raumwörter', () => {
  const raum = (text: string) => M.lesen(text).kriterien.raum;

  it('Werkstatt direkt nach der Zeit („90 Minuten Werkstatt“) ist der Raum, nicht „Klassenraum angenommen“', () => {
    const text = 'Berufsschule Kfz-Mechatronik, 16 Auszubildende, 90 Minuten Werkstatt, Fehlersuche an der Bordelektrik';
    expect(raum(text)).toBe('werkraum');
    const r = M.zuordnen({ text });
    expect(r.pflichtangaben?.fehlt).not.toContain('raum');
    expect((r.pflichtangaben?.angenommen || []).some((x) => x.feld === 'raum')).toBe(false);
  });

  it('naheliegende Formen bilden auf die vorhandenen Raumwerte ab', () => {
    const faelle: Array<[string, string]> = [
      ['Kfz-Mechatronik, 90 Minuten in der Lehrwerkstatt', 'werkraum'],
      ['Metalltechnik, 16 Auszubildende, Werkstatt, 90 Minuten', 'werkraum'],
      ['Chemie Klasse 9, 45 Minuten Labor, Titration', 'fachraum-nawi'],
      ['Sport Klasse 5, Turnhalle, 45 Minuten', 'bewegungsraum'],
      ['Sport Klasse 5, 45 Minuten Sporthalle', 'bewegungsraum'],
      ['Musik Klasse 7, Bodypercussion, Aula, 45 Minuten', 'bewegungsraum'],
      ['Musik Klasse 7, Bodypercussion in der Aula, 45 Minuten', 'bewegungsraum'],
      ['Klasse 10, Vortrag zur Berufswahl in der Aula mit fester Bestuhlung, 120 Lernende', 'hoersaal'],
      ['Sachunterricht Klasse 4, Schulhof, 45 Minuten, Schatten messen', 'draussen'],
      ['Sachunterricht Klasse 4, 45 Minuten draußen, Schatten messen', 'draussen'],
      ['Hauswirtschaft Klasse 8, Küche, 90 Minuten, Hefeteig', 'lehrkueche'],
      ['Hauswirtschaft Klasse 8, 90 Minuten Lehrküche, Hefeteig', 'lehrkueche'],
      ['Informatik Klasse 9, 45 Minuten Computerraum, Schleifen', 'computerraum']
    ];
    for (const [text, code] of faelle) expect(raum(text), text).toBe(code);
  });

  it('ein Raumwort im Thema oder als Methode bleibt kein Raum', () => {
    for (const text of [
      'Englisch Klasse 5, Wortschatz in der Küche, 45 Minuten',
      'Deutsch Klasse 6, Schreibwerkstatt zu Fabeln, 45 Minuten',
      'Mathe Klasse 5, Lernwerkstatt Brüche, 90 Minuten',
      'Kunst Klasse 4, unseren Schulhof gestalten, 45 Minuten',
      'Deutsch Klasse 9, 45 Minuten Werkstattunterricht zu Kurzgeschichten'
    ]) {
      expect(raum(text), text).toBeUndefined();
    }
  });
});
