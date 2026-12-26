import { describe, it, expect } from 'vitest';
import { subgroupsFromText, teilgruppenHinweise } from '../src/llm/briefings.js';

describe('Fix wave C, 1: im Text genannte Gruppen tragen ihre Kernwerte', () => {
  it('subgroupsFromText: Alltagssprache ergibt Teilgruppen, Aussagen über die ganze Klasse nicht', () => {
    expect(subgroupsFromText('Mathe Klasse 6, 27 Kinder. Vier Kinder brauchen mehr Zeit.', 27).map((g) => [g.id, g.count])).toEqual([['tempo-langsam', 4], ['regel', 23]]);
    expect(subgroupsFromText('Einige haben geringes Vorwissen.').map((g) => g.id)).toEqual(['vorwissen-gering', 'regel']);
    expect(subgroupsFromText('Klasse mit geringem Vorwissen', 24)).toEqual([]);
  });

  it('teilgruppenHinweise: „heterogen“ ohne Angabe worin wird zur Rückfrage', () => {
    const h = teilgruppenHinweise({ text: 'Mathe Klasse 7, 28 Kinder. Die Klasse ist sehr heterogen.' });
    expect(h.join(' ')).toMatch(/nicht, worin/);
    expect(teilgruppenHinweise({ text: 'Mathe Klasse 7, 28 Kinder' })).toEqual([]);
  });

  it('teilgruppenHinweise: Wunsch ohne Teilgruppe wird zur Rückfrage, für wen', () => {
    const h = teilgruppenHinweise({ text: 'Mathe Klasse 7, Brüche. Tippkarten liegen bereit.' }).join(' ');
    expect(h).toMatch(/„Tippkarten liegen bereit“.*nicht, für welche Teilgruppe/);
    expect(h).not.toMatch(/Unterschiede in der Lerngruppe/);
  });

  it('subgroupsFromText gibt die genannten Werte weiter', () => {
    const [g] = subgroupsFromText('Mathe Klasse 8, 6 Lernende mit geringem Vorwissen', 24);
    expect(g.id).toBe('vorwissen-gering');
    expect(g.genannt).toEqual(['vorwissen-gering', 'leistungsniveau-gering']);
  });
});
