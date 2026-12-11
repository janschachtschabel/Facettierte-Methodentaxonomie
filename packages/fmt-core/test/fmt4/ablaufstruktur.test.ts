/**
 * Zuteilung bei Differenzierung (P15) und Ablaufform (P19), regelbasiert aus Daten und Texten.
 */
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, it, expect } from 'vitest';
import { loadFmt4Data } from '../../src/fmt4/laden.js';
import { zuteilung, ablaufoperatoren, gruppenbildung } from '../../src/fmt4/ablaufstruktur.js';

const DATA = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..', '..', '..', 'data');
const D = loadFmt4Data(DATA);
const profil = (k: string) => D.methoden.find((p) => p.kennung === k)!;
const mit = (aussagen: Array<[string, unknown]>, schritte: string[] = []) => ({
  kennung: 'x',
  name: 'X',
  aussagen: aussagen.map(([facette, wert]) => ({ facette, wert, stand: 'aktiv' })),
  komposition: { schritte: schritte.map((text, i) => ({ nr: i + 1, akteur: 'lernende', text })) }
}) as never;

describe('Zuteilung', () => {
  it('ohne Differenzierungsgegenstand keine Aussage', () => {
    expect(zuteilung(mit([]))).toBeNull();
  });
  it('einheitliches Angebot mit Gegenstand heißt: Lernende wählen selbst', () => {
    expect(zuteilung(mit([['differentiation.object', 'diff-inhalt'], ['differentiation.mode', 'uniform']]))).toBe('holder.lernende');
  });
  it('folgt dem Entscheidungsrecht im passenden Bereich', () => {
    const recht = (traeger: string) => ['decision.authority', { bereich: 'inhalt', traeger }] as [string, unknown];
    expect(zuteilung(mit([['differentiation.object', 'diff-inhalt'], ['differentiation.mode', 'makro'], recht('lehrkraft')]))).toBe('holder.lehrkraft');
    expect(zuteilung(mit([['differentiation.object', 'diff-inhalt'], ['differentiation.mode', 'makro'], recht('lernende')]))).toBe('holder.lernende');
    expect(zuteilung(mit([['differentiation.object', 'diff-inhalt'], ['differentiation.mode', 'makro'], recht('geteilt')]))).toBe('holder.gemeinsam');
  });
  it('ohne Entscheidungsrecht teilt die Lehrkraft zu', () => {
    expect(zuteilung(mit([['differentiation.object', 'diff-tempo'], ['differentiation.mode', 'mikro']]))).toBe('holder.lehrkraft');
  });
  it('Wochenplan: Lernende wählen', () => {
    expect(zuteilung(profil('wochenplanarbeit'))).toBe('holder.lernende');
  });
});

describe('Ablaufform', () => {
  it('ohne Treffer nur Sequenz', () => {
    expect(ablaufoperatoren(mit([], ['Text lesen', 'Fragen beantworten']))).toEqual(['flow.sequence']);
  });
  it('erkennt Schleife, aber nicht einen einzelnen Überarbeitungsschritt oder „statt Wiederholung“', () => {
    expect(ablaufoperatoren(mit([], ['Vorgang wiederholen, bis alle Sätze stehen']))).toContain('flow.repeat');
    expect(ablaufoperatoren(mit([], ['Text überarbeiten']))).toEqual(['flow.sequence']);
    expect(ablaufoperatoren(mit([], ['Systematische Variation statt reinem Wiederholen']))).toEqual(['flow.sequence']);
  });
  it('gleichzeitiges Antworten aller ist kein paralleler Ablauf', () => {
    expect(ablaufoperatoren(mit([], ['Alle zeigen gleichzeitig ihre Karte']))).toEqual(['flow.sequence']);
    expect(ablaufoperatoren(mit([], ['Paare spielen den Dialog parallel']))).toContain('flow.parallel');
  });
  it('Stationenlernen: freie Reihenfolge; Open Space: parallele Sessions', () => {
    expect(ablaufoperatoren(profil('stationenlernen'))).toContain('flow.any_order');
    expect(ablaufoperatoren(profil('open-space'))).toContain('flow.parallel');
    expect(ablaufoperatoren(profil('karteikarten-leitner'))).toContain('flow.repeat');
  });
  it('Gruppenbildung nur bei klarem Wort im Text', () => {
    expect(gruppenbildung(mit([], ['Gruppen werden ausgelost']))).toBe('grouping.zufaellig');
    expect(gruppenbildung(mit([], ['Text lesen']))).toBeNull();
  });
});
