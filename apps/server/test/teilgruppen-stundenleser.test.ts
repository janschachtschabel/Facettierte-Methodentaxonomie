import { describe, expect, it } from 'vitest';
import { teilgruppenHinweise } from '../src/llm/briefings.js';

describe('Hinweise zur Binnendifferenzierung aus den gelesenen Merkmalen', () => {
  const text = 'Wir behandeln heute die Fotosynthese in Klasse 7.';
  it('ohne gelesene Merkmale kein Hinweis', () => {
    expect(teilgruppenHinweise({ text })).toEqual([]);
  });
  it('liest der Stundenleser Unterschiede, fragt der Plan nach, ohne ein Zitat zu erfinden', () => {
    const h = teilgruppenHinweise({ text }, new Set(), new Set(), { heterogenitaet: { verschieden: 0.8 }, unterschied: { 'tempo-langsam': 0.9 } });
    expect(h).toHaveLength(1);
    expect(h[0]).toContain('(vom Stundenleser gelesen)');
    expect(h[0]).not.toContain('„');
  });
});
