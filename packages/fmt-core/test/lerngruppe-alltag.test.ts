/** Teilgruppen und Differenzierungsangaben in Alltagssprache (2026-12-26): „einige sind schneller fertig“ statt nur „LRS“. */
import { readFileSync } from 'node:fs';
import { describe, it, expect } from 'vitest';
import { detectLearnerGroupsFromText, frageNachUnterschied, leseDifferenzierung, teilgruppenAusText } from '../src/index.js';

const lies = (t: string) => {
  const { groups } = detectLearnerGroupsFromText(t);
  return Object.fromEntries(groups.map((g) => [g.id, g.count ?? null]));
};

describe('Teilgruppen in Alltagssprache', () => {
  it.each([
    ['Einige beherrschen das Verfahren, andere kennen es noch nicht.', { vertiefung: null, 'vorwissen-gering': null }],
    ['Manche sind nach fünf Minuten fertig.', { 'tempo-schnell': null }],
    ['Ein Teil scheitert an der Aufgabenstellung.', { lesen: null }],
    ['Mehrere Schüler verstehen die Fachbegriffe kaum.', { sprache: null }],
    ['Einige benötigen Schritt-für-Schritt-Hilfen.', { struktur: null }],
    ['Einige können sich nur kurz konzentrieren.', { konzentration: null }],
    ['Ein Teil der Klasse ist kaum zu motivieren.', { 'motivation-gering': null }],
    ['Einige brauchen mehr Zeit für dieselben Aufgaben.', { 'tempo-langsam': null }],
    ['Einige können Texte kaum selbstständig erschließen.', { lesen: null }],
    ['Einige können nur schwer in Gruppen arbeiten.', { zusammenarbeit: null }],
    ['Fünf brauchen intensive Hilfe, zehn sind weit voraus.', { struktur: 5, vertiefung: 10 }]
  ])('%s', (text, erwartet) => {
    expect(lies(text)).toEqual(erwartet);
  });

  it('liest drei Teilgruppen mit Zahlwörtern aus einer Klassenbeschreibung', () => {
    expect(
      lies(
        'Von meinen 28 Schülern haben sechs noch Schwierigkeiten mit den Grundlagen. Vier sind sehr leistungsstark und meistens früh fertig. Drei Schüler haben vor allem Schwierigkeiten mit der deutschen Fachsprache.'
      )
    ).toEqual({ vertiefung: 4, 'vorwissen-gering': 6, sprache: 3 });
  });

  it('nennt die Textstelle zu jeder Gruppe', () => {
    const g = detectLearnerGroupsFromText('Mathe Klasse 6, 27 Kinder. Vier Kinder brauchen deutlich mehr Zeit.').groups[0];
    expect(g).toMatchObject({ id: 'tempo-langsam', count: 4, beleg: 'Vier Kinder brauchen deutlich mehr Zeit' });
  });

  it('Zahlwörter gelten auch vor den bekannten Stichwörtern', () => {
    expect(lies('Deutsch Klasse 4, 24 Kinder, drei schüchterne Kinder, zwei Kinder mit LRS')).toEqual({ schuechtern: 3, lrs: 2 });
  });

  it('Konzentration ist keine ADHS-Diagnose', () => {
    expect(lies('Mathe Klasse 5, zwei Kinder mit Konzentrationsproblemen')).toEqual({ konzentration: 2 });
  });

  it.each([
    'Mathe Klasse 6, 24 SuS, keine DaZ-Kinder',
    'Die Wörter dazu führen wir mit Bildkarten ein, dazwischen zeichnen die Kinder.',
    'Jedes Team prüft das Modell eines anderen auf fehlende Beziehungen.',
    '12 Azubis, Anfänger im zweiten Halbjahr',
    'Deutsch Klasse 9: Viele Jugendliche im Roman haben Angst vor Fehlern.',
    'Einige Schüler haben ein Tablet, andere nicht.',
    'Mathe Klasse 6, zwei Kinder brauchen keine Hilfe.',
    'Zwei Schüler haben keine Probleme mit den Grundlagen.',
    'Vier Kinder sind nicht leistungsstark.',
    'Keine besonderen Förderbedarfe, Klasse ohne LRS',
    'Fortbildung für Lehrkräfte: Umgang mit unmotivierten Schülern',
    'Biologie Klasse 9: Einige Erreger verbreiten sich schneller als andere.',
    'Alle 24 Kinder können den Text noch nicht lesen.'
  ])('keine Teilgruppe: %s', (text) => {
    expect(lies(text)).toEqual({});
  });

  it('eine Aussage über die ganze Klasse ist als solche gekennzeichnet', () => {
    expect(detectLearnerGroupsFromText('Klasse mit geringem Vorwissen').klassenweit).toEqual(['vorwissen-gering']);
    expect(detectLearnerGroupsFromText('Die Klasse ist leistungsstark und homogen.').klassenweit).toEqual(['vertiefung']);
    expect(teilgruppenAusText('Die Klasse ist leistungsstark und homogen.')).toEqual([]);
    expect(detectLearnerGroupsFromText('Einige mit geringem Vorwissen').klassenweit).toEqual([]);
  });
});

describe('Differenzierungsangaben aus dem Text', () => {
  it('„sehr heterogen“ ohne Merkmal bleibt offen: verschieden, keine Dimension', () => {
    expect(leseDifferenzierung('Die Klasse ist sehr heterogen.').spannweite).toMatchObject({ wert: 'verschieden', dimensionen: [] });
  });
  it.each([
    ['Sehr unterschiedliche Vorkenntnisse', ['vorwissen']],
    ['8 Teilnehmende, sehr unterschiedliches Tempo', ['tempo']],
    ['Sprachniveau sehr unterschiedlich', ['sprache']],
    ['sehr große Schere zwischen Leseanfängern und flüssigen Lesern', ['lesen']],
    ['Die Leistungsunterschiede sind sehr groß', ['leistung']]
  ])('%s → %j', (text, dimensionen) => {
    expect(leseDifferenzierung(text).spannweite).toMatchObject({ wert: 'verschieden', dimensionen });
  });
  it('„alle sollen zu Wort kommen“ ist kein gemeinsames Lernziel', () => {
    expect(leseDifferenzierung('Wichtig: alle sollen zu Wort kommen.').ziel).toBeUndefined();
    expect(leseDifferenzierung('Die Lernenden sollen alle Länder zuordnen können.').ziel).toBeUndefined();
  });
  it('fehlende Angaben bleiben leer', () => {
    expect(leseDifferenzierung('Mathe Klasse 6, Brüche addieren, 45 Minuten')).toEqual({ formen: [] });
  });
  it.each([
    ['Alle sollen mindestens die Grundaufgaben schaffen, einige zusätzlich Sachaufgaben.', 'mindestziel'],
    ['Nicht alle müssen dasselbe Niveau erreichen.', 'mindestziel'],
    ['Ich möchte, dass am Ende alle Brüche addieren können.', 'gemeinsam'],
    ['Zwei Kinder werden zieldifferent unterrichtet.', 'zieldifferent']
  ])('Ziel: %s → %s', (text, wert) => {
    expect(leseDifferenzierung(text).ziel?.wert).toBe(wert);
  });
  it.each([
    ['Lesetexte in drei Niveaus', 'niveaus'],
    ['Tippkarten liegen am Pult', 'hilfen'],
    ['Wer fertig ist, macht Zusatzaufgaben', 'umfang'],
    ['Stationen mit Pflicht- und Wahlaufgaben', 'wahl'],
    ['danach Fördergruppen bilden', 'gruppen']
  ])('Form: %s → %s', (text, id) => {
    expect(leseDifferenzierung(text).formen.map((f) => f.id)).toContain(id);
  });
  it('Steuerung und Grundlage der Einschätzung', () => {
    expect(leseDifferenzierung('Ich teile die Gruppen nach dem Eingangstest ein.')).toMatchObject({ steuerung: { wert: 'lehrkraft' }, grundlage: { wert: 'test' } });
    expect(leseDifferenzierung('Die Kinder wählen selbst, welche Aufgabe sie bearbeiten.').steuerung?.wert).toBe('lernende');
    expect(leseDifferenzierung('Ich weiß noch nicht, wer was kann.').grundlage?.wert).toBe('unbekannt');
  });
});

describe('Rückfrage nach dem Unterschied', () => {
  it('„sehr heterogen“ ohne Teilgruppe: Frage mit den häufigsten Unterschieden, nichts wird angenommen', () => {
    const f = frageNachUnterschied('Mathe Klasse 7, 28 Kinder. Die Klasse ist sehr heterogen.')!;
    expect(f.beleg).toBe('Die Klasse ist sehr heterogen');
    expect(f.vorschlaege.map((v) => v.id)).toEqual(['vorwissen-gering', 'vertiefung', 'tempo-langsam', 'tempo-schnell', 'sprache', 'lesen', 'struktur']);
    expect(f.vorschlaege[0]).toMatchObject({ label: expect.any(String), genannt: expect.any(Array), selectedValues: expect.any(Object) });
  });
  it('genannte Dimension: nur Bedarfe dazu', () => {
    expect(frageNachUnterschied('Sehr unterschiedliches Tempo')!.vorschlaege.map((v) => v.id)).toEqual(['tempo-langsam', 'tempo-schnell']);
  });
  it('keine Frage, wenn der Text nichts sagt oder schon Teilgruppen nennt', () => {
    expect(frageNachUnterschied('Mathe Klasse 7, Brüche')).toBeNull();
    expect(frageNachUnterschied('Sehr heterogen: vier Kinder brauchen mehr Zeit.')).toBeNull();
  });
});

describe('Prüfsatz (vor den Regeln geschrieben, nicht zum Nachstellen)', () => {
  const { faelle } = JSON.parse(readFileSync(new URL('./fixtures/teilgruppen/pruefsatz.json', import.meta.url), 'utf8')) as {
    faelle: Array<{ id: string; text: string; erwartet: Array<{ id: string; anzahl?: number }> }>;
  };
  it('Trefferquote und Fehlalarme bleiben mindestens auf dem gemessenen Stand', () => {
    let treffer = 0, erwartet = 0, zuviel = 0;
    for (const f of faelle) {
      const ist = new Set(Object.keys(lies(f.text)));
      erwartet += f.erwartet.length;
      for (const e of f.erwartet) if (ist.delete(e.id)) treffer++;
      zuviel += ist.size;
    }
    expect(erwartet).toBe(41);
    // Gemessener Stand 2026-12-26 (vorher 1 Treffer), siehe docs/qualitaet/2026-12-26-binnendifferenzierung.md
    expect(treffer).toBeGreaterThanOrEqual(24);
    expect(zuviel).toBeLessThanOrEqual(3);
  });
});

describe('Stichwörter ohne Mengenwort', () => {
  it.each([
    ['Klasse 7, Bruchrechnung, Schüler mit Konzentrationsproblemen sind dabei.', { konzentration: null }],
    ['Kinder mit Konzentrationsschwierigkeiten, Klasse 3, Lesen', { konzentration: null }],
    ['Drei Kinder mit Konzentrationsproblemen', { konzentration: 3 }],
    ['Kinder mit langsamem Lerntempo, Klasse 4', { 'tempo-langsam': null }],
    ['Konzentrationsberechnung in Chemie, Klasse 10', {}],
    ['Die Schüler haben keine Konzentrationsprobleme.', {}],
    ['Zwei Kinder mit ADHS haben Konzentrationsprobleme.', { adhs: 2 }]
  ])('%s', (text, erwartet) => {
    expect(lies(text)).toEqual(erwartet);
  });
});
