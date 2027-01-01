import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterEach, describe, expect, it } from 'vitest';
import { createHintDetector, METHODENHINWEISE } from '../src/mentions.js';
import { createMatcher, schrittwahl } from '../src/zuordnung.js';
import { createValidator } from '../src/validate.js';
import { loadFmtData } from '../src/load-data.js';
import type { AblaufMatchResult, MatchRequest } from '../src/types.js';

const data = loadFmtData(path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../../data'));
const hinweise = createHintDetector(data);
const standard = schrittwahl.hinweisGewicht;
afterEach(() => {
  schrittwahl.hinweisGewicht = standard;
});

describe('ähnliche Ausdrücke als Hinweis auf eine Methode (Jan, 1.1.2027: mittlere Gewichtung statt fester Wunsch)', () => {
  it.each([
    ['Die Gruppen gestalten ein Poster', 'lernplakat', 'Poster'],
    ['Karikaturen untersuchen zur Reichsgründung', 'karikatur-bildanalyse', 'Karikaturen'],
    ['ein Filmausschnitt über Gletscher', 'lehrfilm-rezeption', 'Filmausschnitt'],
    ['im Plenum diskutieren', 'klassendiskussion', 'Plenum diskutieren']
  ])('%s', (text, kennung, ausdruck) => expect(hinweise.detect(text).get(kennung)).toBe(ausdruck));

  it('jede Kennung der Liste steht im Katalog', () => {
    const kennungen = new Set(data.bausteine.map((b) => b.kennung));
    expect(Object.keys(METHODENHINWEISE).filter((k) => !kennungen.has(k))).toEqual([]);
  });

  it('Ausdrücke, mit denen die Methode nicht häufiger verwendet wird, sind kein Hinweis', () => {
    expect([...hinweise.detect('Hypothesen prüfen, ein Dokumentarfilm, ein Parcours, ein Werturteil').keys()]).toEqual([]);
  });

  it('ist mit dem gemessenen Gewicht eingeschaltet', () => expect(standard).toBe(4));

  it('allgemeine Wörter der Methodennamen sind kein Hinweis', () => {
    expect([...hinweise.detect('Die Lernenden arbeiten im Unterricht mit einem Modell und lernen durch Beispiele historische Zusammenhänge').keys()]).toEqual([]);
  });

  it('hebt im Plan den Wert, erzwingt aber nichts: Das Poster kommt erst mit Gewicht, als Hinweis begründet, nicht als genannt', () => {
    const m = createMatcher(data, createValidator(data));
    const anfrage = {
      modus: 'ablauf',
      text: 'Biologie Klasse 8, 90 Minuten: Die Gruppen untersuchen ein Poster zum Blutkreislauf',
      zielart: 'konzepte', ausgangspunkt: 'werk', arbeitsgegenstand: 'quelle-daten', hauptarbeitsform: 'lesen-deuten', stundenfunktion: 'erarbeitung'
    } as unknown as MatchRequest;
    const schritte = (gewicht: number, text = anfrage.text) => {
      schrittwahl.hinweisGewicht = gewicht;
      return (m.zuordnen({ ...anfrage, text }) as AblaufMatchResult).schritte!;
    };
    const plakat = (gewicht: number, text?: string) => schritte(gewicht, text).find((s) => s.baustein === 'lernplakat');
    expect(plakat(0)).toBeUndefined();
    expect(JSON.stringify(plakat(2))).toContain('ähnlicher Ausdruck im Text: „poster“');
    expect(JSON.stringify(plakat(2))).not.toContain('"im Text genannt"');
    expect(plakat(2, 'Biologie Klasse 8, 90 Minuten: Die Gruppen untersuchen den Blutkreislauf, kein Poster')).toBeUndefined();
  });
});
