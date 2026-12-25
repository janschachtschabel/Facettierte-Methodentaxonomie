import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import type { FmtMatcher, MatchRequest } from '../src/index.js';
import { createMatcher, createValidator, mitTextsignalen, planeAblauf } from '../src/index.js';
import { loadFmtData } from '../src/load-data.js';

const D = loadFmtData(fileURLToPath(new URL('../../../data', import.meta.url)));
const matcher: FmtMatcher = createMatcher(D, createValidator(D));
const plane = (text: string, extra: Partial<MatchRequest> = {}) => planeAblauf(matcher, { text, ...extra });

describe('planeAblauf: ein Ablauf oder Methoden für eine Phase (App, API und MCP gleich)', () => {
  it('ein Raum- oder Kursname mit „Übung“ macht aus 90 Minuten keine Einzelphase', () => {
    for (const t of [
      'Berufsschule Medizinische Fachangestellte (MFA): Blutentnahme vorbereiten und Patienten aufklären, 90 min, Übungsraum, 20 Azubis.',
      'Jura-Übung Zivilrecht (BGB AT), 90 min, 45 Studierende: Gutachtenstil am Fallbeispiel Anfechtung wegen Irrtums anwenden.'
    ]) {
      const p = plane(t);
      expect(p.ergebnis.modus, t).toBe('ablauf');
      expect(p.phase).toBeUndefined();
    }
  });

  it('zu wenig Zeit für einen Ablauf: Methoden für eine Phase, mit dem kürzesten Ablauf als Grund', () => {
    const p = plane('Abschlussreflexion Klasse 7, 10 Minuten');
    expect(p.ergebnis.modus).toBe('phase');
    expect(p.phase).toMatchObject({ grund: 'zeit', budget: 10, zeitAngenommen: false });
    expect(p.phase!.kuerzesterMin).toBeGreaterThan(10);
  });

  it('ein Phasenwort am Anfang fragt nach dieser Phase', () => {
    expect(plane('Einstieg: Fotosynthese, Klasse 7, 45 Minuten').phase).toMatchObject({ grund: 'wort', wort: 'Einstieg' });
  });

  it('die ausdrückliche Suche nach einer Phase fragt nach dieser Phase, ein Einstieg im Thema nicht', () => {
    expect(plane('Ich suche eine Methode für den Einstieg in die Fotosynthese, Klasse 7').phase).toMatchObject({ grund: 'wort' });
    expect(plane('Brauche Ideen für einen kurzen Einstieg, Biologie Klasse 7').phase).toMatchObject({ grund: 'wort' });
    expect(plane('Einstieg für Ethik Klasse 10, Gerechtigkeit, 30 Lernende').phase).toMatchObject({ wort: 'Einstieg' });
    expect(plane('eine Methode für Mathe Klasse 7 Brüche').phase).toMatchObject({ wort: 'eine Methode' });
    expect(plane('Einstieg ins Programmieren mit Scratch, Klasse 5, 90 Minuten').ergebnis.modus).toBe('ablauf');
    expect(plane('Sicherung der Stromversorgung, Berufsschule, 90 Minuten').ergebnis.modus).toBe('ablauf');
    expect(plane('Sachunterricht: Einstieg ins Fotografieren. Eigene Erfahrungen mit dem Fotografieren beschreiben.').ergebnis.modus).toBe('ablauf');
    expect(plane('Methoden für Klasse 7, 90 Minuten Fotosynthese mit Einstieg und Sicherung').ergebnis.modus).toBe('ablauf');
  });

  it('ein in der Anfrage gesetzter Modus „phase“ bleibt', () => {
    expect(plane('Fotosynthese, Klasse 7, 45 Minuten', { modus: 'phase', lernfunktion: 'orientierung' }).ergebnis.modus).toBe('phase');
  });
});

describe('mitTextsignalen: Signale des Servers in der Anfrage', () => {
  it('eine aus dem Text gelesene Zielart zählt als erschlossen, nicht als genannt', () => {
    expect(mitTextsignalen({ text: 'T' }, { text: 'T', zielart: 'urteilen' }, {})).toEqual({ text: 'T', zielart: 'urteilen', zielartAusText: true });
  });

  it('die Zielart des Stundenlesers geht vor und zählt wie genannt', () => {
    expect(mitTextsignalen({ text: 'T' }, { text: 'T', zielart: 'urteilen', felder: { zielart: 'konzepte' } }, {})).toEqual({ text: 'T', zielart: 'konzepte' });
  });

  it('eine Wahl in der Anfrage bleibt, auch gegen den Stundenleser', () => {
    const sig = { text: 'T', zielart: 'urteilen', felder: { zielart: 'konzepte', sozialform: 'einzeln' }, bevorzugt: ['a'] };
    expect(mitTextsignalen({ text: 'T', zieltyp: 'prozedur', bevorzugt: ['b'] }, sig, {})).toEqual({ text: 'T', zieltyp: 'prozedur', bevorzugt: ['b'], sozialform: 'einzeln' });
    expect(mitTextsignalen({ text: 'T', zielart: 'fakten' }, sig, {}).zielart).toBe('fakten');
  });

  it('passende Methoden zur Lernhandlung ordnen die Vorschläge, wenn die Anfrage keine nennt', () => {
    expect(mitTextsignalen({ text: 'T' }, { text: 'T', bevorzugt: ['a'] }, {}).bevorzugt).toEqual(['a']);
  });
});

describe('Kettenwahl mit der Lesung des lokalen Modells (kettenleser)', () => {
  const text = 'Biologie, Klasse 7, 45 Minuten. Thema: Fotosynthese.';
  const werte = { ausgangspunkt: 'streitfrage', arbeitsgegenstand: 'positionen', hauptarbeitsform: 'diskutieren-abwaegen', zielart: 'urteilen' };
  const leser = { werte, ketten: { urteilsbildung: 0.9, konzeptaufbau: 0.1 } };

  it('wählt die Kette aus Werten und Schätzung, ohne andere Angaben der Anfrage zu setzen', () => {
    const r = matcher.zuordnen({ text, modus: 'ablauf', kettenleser: leser });
    expect(r.modus === 'ablauf' && r.kette?.id).toBe('urteilsbildung');
    expect(r.kriterien).not.toHaveProperty('ausgangspunkt');
  });

  it('eine vorgegebene Kette bleibt', () => {
    const r = matcher.zuordnen({ text, modus: 'ablauf', zieltyp: 'konzeptaufbau', kettenleser: leser });
    expect(r.modus === 'ablauf' && r.kette?.id).toBe('konzeptaufbau');
  });

  it('mitTextsignalen reicht die Lesung weiter, eine gesetzte bleibt', () => {
    expect(mitTextsignalen({ text }, { text, kettenleser: leser }, {}).kettenleser).toEqual(leser);
    const eigen = { werte: {}, ketten: { prozedur: 1 } };
    expect(mitTextsignalen({ text, kettenleser: eigen }, { text, kettenleser: leser }, {}).kettenleser).toEqual(eigen);
  });
});
