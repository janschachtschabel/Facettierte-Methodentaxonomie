import { describe, it, expect } from 'vitest';
import { datenschutzHinweis, ohnePersonenangaben } from '../src/datenschutz.js';

const FALL_299 =
  'Englisch Klasse 8, 90 Minuten, 26 SuS, aber mein Schüler Max Müller hat ADHS und Lena Schmidt hat eine diagnostizierte LRS und Autismus – bitte plane speziell für Max und Lena.';

describe('Datenschutz: Namen mit Gesundheitsangaben (Test 300, Fall 299)', () => {
  it('weist hin, wenn Namen zusammen mit einer Diagnose stehen', () => {
    expect(datenschutzHinweis(FALL_299)).toMatch(/Gesundheitsdaten/);
    expect(datenschutzHinweis('Mathe Klasse 5, Paul hat Dyskalkulie')).toMatch(/Gesundheitsdaten/);
  });
  it('schweigt bei Diagnosen ohne Namen und bei Namen ohne Diagnose', () => {
    expect(datenschutzHinweis('Englisch Klasse 8, zwei Kinder mit ADHS, eines mit LRS')).toBeUndefined();
    expect(datenschutzHinweis('Geschichte Klasse 9: Otto von Bismarck und die Reichsgründung')).toBeUndefined();
    expect(datenschutzHinweis('Deutsch Klasse 6: Max und Moritz lesen, ein Kind mit LRS')).toBeUndefined();
  });
  it('nimmt Namen und Diagnosen aus dem Thema', () => {
    expect(ohnePersonenangaben('aber mein Schüler Max Müller hat ADHS und Lena Schmidt hat eine diagnostizierte LRS und Autismus, plane speziell für Max und Lena')).toBe('');
    expect(ohnePersonenangaben('Bruchrechnen, Paul hat Dyskalkulie')).toBe('Bruchrechnen');
    expect(ohnePersonenangaben('Bruchrechnen mit Pizza')).toBe('Bruchrechnen mit Pizza');
  });
});
