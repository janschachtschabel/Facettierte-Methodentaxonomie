import { describe, it, expect } from 'vitest';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadFmtData } from '../src/load-data.js';
import { createMatcher, createValidator } from '../src/index.js';

/** Schreibweisen aus realen WLO-Unterrichtsplänen (Testsatz 2026-12-11), die die Stufe nicht lasen. Eigene Sätze. */
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..', '..');
const D = loadFmtData(path.join(ROOT, 'data'));
const M = createMatcher(D, createValidator(D));
const k = (t: string) => M.lesen(t).kriterien as Record<string, unknown>;

describe('Stufe aus Angaben realer Unterrichtspläne', () => {
  it('„Klasse ab 9“ und „ab Klasse 7“ nennen die Jahrgangsstufe', () => {
    expect(k('Geschichte, Klasse ab 9, 90 Minuten').bildungsstufe).toBe('sek1');
    expect(k('Politik, ab Klasse 7, 45 Minuten').bildungsstufe).toBe('sek1');
    expect(k('Medienbildung, Klasse ab 3, 45 Minuten').bildungsstufe).toBe('primar');
  });
  it('Schulformen der beruflichen Bildung', () => {
    expect(k('Wirtschaftslehre, Höhere Handelsschule, 45 Minuten').bildungsstufe).toBe('berufsbildung');
    expect(k('Informatik, zweijährige Berufsfachschule, 90 Minuten').bildungsstufe).toBe('berufsbildung');
  });
  it('die ausdrückliche Stufe im ersten Satz schlägt spätere Erwähnungen', () => {
    expect(k('Sport, Erwachsenenbildung, 120 Minuten. Vorwissen: aus der Sek I bekannt.').bildungsstufe).toBe('erwachsenenbildung');
    expect(k('Deutsch, Grundschule, 90 Minuten. Die Lernenden sollen wie in Klasse 6 lesen.').bildungsstufe).toBe('primar');
    expect(k('Biologie, Sekundarstufe II, 90 Minuten. Vorwissen: Zellbau aus Sek I.').bildungsstufe).toBe('sek2');
    expect(k('Informatik, Erwachsenenbildung, 90 Minuten. Viele haben ein Studium begonnen.').bildungsstufe).toBe('erwachsenenbildung');
  });
  it('„Klasse 1. Ausbildungsjahr“ ist Berufsbildung, keine Grundschule', () => {
    expect(k('Metalltechnik, Klasse 1. Ausbildungsjahr, 90 Minuten.').bildungsstufe).toBe('berufsbildung');
  });
});
