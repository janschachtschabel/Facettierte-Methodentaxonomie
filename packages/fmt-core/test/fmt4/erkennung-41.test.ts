/**
 * FMT 4.1, B1 – Erkennung aus dem Anfragetext: Verneinungen und gefaltete Wörter.
 */
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, it, expect } from 'vitest';
import { loadFmtData } from '../../src/load-data.js';
import { createMatcher, createValidator } from '../../src/index.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..', '..', '..');
const D = loadFmtData(path.join(ROOT, 'data'));
const M = createMatcher(D, createValidator(D));
const technik = (text: string) => M.zuordnen({ text }).kriterien.maxTechnik;

describe('FMT 4.1 Erkennung', () => {
  it('ein verneinter Beamer nennt keine Projektion', () => {
    expect(technik('Mathe Klasse 7, Bruchrechnung, 45 Minuten, mit Beamer')).toBe('t-projektion');
    expect(technik('Mathe Klasse 7, Bruchrechnung, 45 Minuten, kein Beamer')).not.toBe('t-projektion');
    expect(technik('Mathe Klasse 7, Bruchrechnung, 45 Minuten, ohne Beamer und Smartboard')).not.toBe('t-projektion');
    expect(technik('Mathe Klasse 7, Bruchrechnung, 45 Minuten, keine digitale Tafel')).not.toBe('t-projektion');
  });

  it('der Hinweis zur Altersangemessenheit liest „Erörterung“ im gefalteten Text', () => {
    const r = M.zuordnen({ text: 'Deutsch Klasse 3: Erörterung zum Thema Haustiere, 45 Minuten', bildungsstufe: 'primar' });
    expect(JSON.stringify(r)).toContain('Hinweis zur Altersangemessenheit');
  });
});
