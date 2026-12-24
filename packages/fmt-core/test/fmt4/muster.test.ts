/**
 * Ablaufmuster und didaktische Ansätze als Ansicht für Seite, REST und MCP (keine Datenänderung).
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, it, expect } from 'vitest';
import { ladeMusterRegister } from '../../src/fmt4/laden.js';
import { musterAnsicht, type MusterKontext } from '../../src/fmt4/muster.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..', '..', '..');
const DATA = path.join(ROOT, 'data');
const vocab = JSON.parse(fs.readFileSync(path.join(DATA, 'vocab.json'), 'utf8'));
const label = (schema: string, code: string): string | undefined => {
  const s = vocab.schemes.find((x: any) => x.id === schema);
  const w = (s?.werte || (s?.gruppen || []).flatMap((g: any) => g.werte)).find((x: any) => x.id === code);
  return w?.label;
};
const methodeName = (k: string) => {
  const f = path.join(DATA, 'fmt4', 'methoden', `${k}.json`);
  return fs.existsSync(f) ? (JSON.parse(fs.readFileSync(f, 'utf8')).name as string) : undefined;
};
const KONTEXT: MusterKontext = { label, methodeName };
const REG = ladeMusterRegister(DATA);
const A = musterAnsicht(REG, KONTEXT);

describe('Ablaufmuster und Ansätze', () => {
  it('41 Muster: 37 im Baukasten mit Kette (Entwürfe 2026-12-12, 2026-12-16 und 2026-12-17), 4 Entwurf ohne Kette', () => {
    expect(A.muster.length).toBe(41);
    const aktiv = A.muster.filter((m) => m.imBaukasten);
    expect(aktiv.length).toBe(37);
    expect(aktiv.every((m) => typeof m.kette === 'string')).toBe(true);
    expect(A.muster.filter((m) => !m.imBaukasten).every((m) => m.kette === undefined && m.status === 'entwurf')).toBe(true);
  });

  it('Schritte tragen Klartext: Lernfunktion, Lernzustand, Rolle, Wissensart; Zeitanteile summieren sich', () => {
    const k = A.muster.find((m) => m.id === 'sequence.concept_building')!;
    expect(k.label).toBe('Konzept aufbauen und vernetzen');
    expect(k.zielarten).toEqual([{ id: 'konzepte', label: label('zielart', 'konzepte') }]);
    const s = k.schritte[0];
    expect(s.label).toBe('Vorwissen und Fehlvorstellungen sichtbar machen');
    expect(s.funktionen[0]).toEqual({ id: 'orientierung', label: label('lernfunktion', 'orientierung') });
    expect(s.erzeugt).toEqual({ id: 'fehlvorstellungen-sichtbar', label: label('lernzustand', 'fehlvorstellungen-sichtbar') });
    expect(s.rolle).toBe('Randschritt');
    expect(s.pflicht).toBe(true);
    expect(k.schritte[1].wissensarten).toEqual(['Konzepte']);
    expect(k.schritte.reduce((n, x) => n + x.zeitanteil, 0)).toBe(100);
  });

  it('Nachweis: Schritt markiert oder Lücke benannt', () => {
    const e = A.muster.find((m) => m.id === 'sequence.inquiry_5e')!;
    expect(e.schritte.find((s) => s.id === 'e5')!.nachweis).toBe(true);
    expect(e.nachweisLuecke).toBe(false);
    // Literaturprüfung 11.12.2026: alle aktiven Muster nennen ein Nachweisereignis (Konsistenzregel K4).
    const k = A.muster.find((m) => m.id === 'sequence.concept_building')!;
    expect(k.nachweisLuecke).toBe(false);
    expect(k.schritte.find((s) => s.id === 'k4')!.nachweis).toBe(true);
    expect(A.muster.filter((m) => m.nachweisLuecke).length).toBe(0);
  });

  it('Beispielmethoden je Schritt mit Namen; Varianten und geplante Änderungen', () => {
    const x = A.muster.find((m) => m.id === 'sequence.scientific_inquiry')!;
    const mitMethoden = x.schritte.flatMap((s) => s.beispielmethoden);
    expect(mitMethoden.length).toBeGreaterThan(0);
    expect(mitMethoden[0]).toEqual({ kennung: 'freihandexperiment', name: methodeName('freihandexperiment') });
    expect(A.muster.find((m) => m.id === 'sequence.concept_building')!.varianten).toContain('genetisch');
    expect(A.muster.find((m) => m.id === 'sequence.concept_building')!.geplant).toEqual(['Beispiele und Gegenbeispiele als Pflichtereignis']);
  });

  it('Katalog-Ansätze (Filterwerte) und Register-Ansätze am Muster', () => {
    const di = A.muster.find((m) => m.id === 'sequence.explicit_instruction')!;
    expect(di.katalogAnsaetze).toEqual([{ id: 'instruktion', label: label('ansatz', 'instruktion') }]);
    expect(di.ansaetze.map((a) => a.id)).toContain('approach.deduktiv');
  });

  it('71 Ansätze mit Art im Klartext, aufgelösten Mustern und Methoden; unbekannte Methoden fallen weg', () => {
    expect(A.ansaetze.length).toBe(71);
    expect(A.arten.map((a) => a.id)).toEqual(['approach_family', 'principle', 'education_task', 'frame']);
    const sp = A.ansaetze.find((a) => a.id === 'approach.spielbasiert')!;
    expect(sp.artLabel).toBe('Ansatzfamilie');
    expect(sp.muster).toEqual([{ id: 'sequence.play_based', label: 'Spielbasiert lernen', imBaukasten: true }]);
    expect(sp.methoden.map((m) => m.kennung)).toEqual(['freispiel-primar', 'rollenspiel']);
    const ohne = musterAnsicht(REG, { label, methodeName: (k) => (k === 'rollenspiel' ? undefined : methodeName(k)) });
    expect(ohne.ansaetze.find((a) => a.id === 'approach.spielbasiert')!.methoden.map((m) => m.kennung)).toEqual(['freispiel-primar']);
  });

  it('allgemeine Regeln der Muster als Sätze', () => {
    expect(A.regeln.length).toBe(3);
    expect(A.regeln.join(' ')).toContain('nie gestrichen');
  });

  it('jeder Ansatz hat eine Kurzbeschreibung und drei Kennzeichen, ohne Eignungswörter', () => {
    for (const a of A.ansaetze) {
      expect(a.beschreibung, a.id).toBeTruthy();
      expect(a.beschreibung!.length, a.id).toBeLessThan(260);
      expect(a.kennzeichen.length, a.id).toBe(3);
      expect(`${a.beschreibung} ${a.kennzeichen.join(' ')}`, a.id).not.toMatch(/\b(passend|geeignet|empfohlen)/i);
    }
    const ohne = musterAnsicht({ ...REG, ansaetze: REG.ansaetze.map(({ beschreibung, kennzeichen, ...r }) => r) }, KONTEXT);
    expect(ohne.ansaetze[0].beschreibung).toBeUndefined();
    expect(ohne.ansaetze[0].kennzeichen).toEqual([]);
  });
});
