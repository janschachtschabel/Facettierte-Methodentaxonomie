import { describe, it, expect } from 'vitest';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadFmtData } from '../src/load-data.js';
import { createMatcher, createValidator } from '../src/index.js';

/**
 * Einsatzzweck und Handlungsebene (Typisierung 3.2.9) aus dem Freitext. Eigene Sätze. Das Gelesene steht neben den
 * Kriterien, nie in ihnen: es filtert oder weist hin, die Rangfolge der Suche ändert es nicht.
 */
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..', '..');
const D = loadFmtData(path.join(ROOT, 'data'));
const M = createMatcher(D, createValidator(D));
const typ = (t: string) => M.lesen(t).typisierung;
const zwecke = (t: string) => (typ(t)?.zwecke ?? []).map((z) => z.id);
const ebene = (t: string) => typ(t)?.ebene?.id;

describe('Einsatzzweck aus dem Text', () => {
  it('liest den genannten Zweck', () => {
    expect(zwecke('Mathematik Klasse 7, ein Einstieg ins Bruchrechnen, 10 Minuten')[0]).toBe('zweck.einstieg');
    expect(zwecke('Englisch Klasse 6, Vokabeln wiederholen und üben, 20 Minuten')[0]).toBe('zweck.uebung');
    expect(zwecke('Politik Klasse 10, Doppelstunde, die Lernenden diskutieren kontrovers über das Wahlrecht ab 16')[0]).toBe('zweck.diskurs');
    expect(zwecke('Biologie Klasse 8, am Ende der Stunde den Lernstand überprüfen, 10 Minuten')[0]).toBe('zweck.lernstand');
    expect(zwecke('Kunst Klasse 6, ein Plakat gestalten, 90 Minuten')[0]).toBe('zweck.gestaltung');
    expect(zwecke('Klasse 9, Gruppenarbeit zum Klimawandel, 45 Minuten')).toContain('zweck.kooperation');
  });

  it('höchstens drei Zwecke, jeder mit Beleg', () => {
    const t = typ('Klasse 8, Einstieg mit Brainstorming, dann Gruppenarbeit und Diskussion, zum Schluss Reflexion, 90 Minuten');
    expect(t!.zwecke.length).toBeLessThanOrEqual(3);
    for (const z of t!.zwecke) expect(z.beleg.length).toBeGreaterThan(0);
  });

  it('Verneintes zählt nicht', () => {
    expect(zwecke('Klasse 9, keine Diskussion, Gruppenarbeit zum Klimawandel, 45 Minuten')).not.toContain('zweck.diskurs');
  });

  it('ohne Hinweis im Text kein Zweck', () => {
    expect(zwecke('Mathematik Klasse 5, 45 Minuten')).toEqual([]);
  });

  it('steht nicht in den Kriterien', () => {
    const k = M.lesen('Mathematik Klasse 7, ein Einstieg ins Bruchrechnen, 10 Minuten').kriterien;
    expect(k).not.toHaveProperty('zweck');
    expect(k).not.toHaveProperty('ebene');
  });
});

describe('Handlungsebene aus dem Text', () => {
  it('aus der genannten Planungsgröße', () => {
    expect(ebene('Unterrichtsreihe über vier Wochen zur Ökologie, Klasse 9')).toBe('ebene.einheit');
    expect(ebene('Hochschule, ein Seminar über das ganze Semester zur Statistik')).toBe('ebene.modul');
    expect(ebene('Projekttag Klasse 8 zum Thema Wasser')).toBe('ebene.block');
    expect(ebene('Deutsch Klasse 7, Doppelstunde zur Kurzgeschichte')).toBe('ebene.stunde');
  });

  it('sonst aus der Dauer, mit den Grenzen der Typisierung', () => {
    expect(ebene('Mathematik Klasse 5, 45 Minuten')).toBe('ebene.stunde');
    expect(ebene('Englisch Klasse 6, Vokabeln üben, 20 Minuten')).toBe('ebene.phase');
    expect(ebene('Klasse 4, ein kurzes Spiel, 5 Minuten')).toBe('ebene.aufgabe');
    expect(ebene('Berufsschule, Workshop, 4 Stunden')).toBe('ebene.block');
  });

  it('mehrere Termine sind eine Einheit', () => {
    expect(ebene('Klasse 8, 6 x 45 Minuten zum Thema Energie')).toBe('ebene.einheit');
  });

  it('ohne Angabe keine Ebene', () => {
    expect(ebene('Klasse 8, Thema Energie')).toBeUndefined();
  });
});

describe('Zuordnung nennt das Gelesene', () => {
  it('mit Hinweis, dass es nur filtert', () => {
    const r = M.zuordnen({ text: 'Mathematik Klasse 7, 28 Lernende, ein Einstieg ins Bruchrechnen, 10 Minuten' });
    expect(r.typisierung?.zwecke[0]?.id).toBe('zweck.einstieg');
    expect(r.typisierung?.hinweis).toMatch(/Rangfolge/);
  });
});
