/**
 * FMT 4.1 – Vokabulardienst: Werte je Anfragefeld, Facette oder Vokabular; nächste Treffer für unbekannte Eingaben.
 */
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, it, expect } from 'vitest';
import { loadFmtData } from '../../src/load-data.js';
import { loadFmt4Data } from '../../src/fmt4/laden.js';
import { createBegriffsaufloesung, createMatcher, createValidator, fmt4 } from '../../src/index.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..', '..', '..');
const D = loadFmtData(path.join(ROOT, 'data'));
const M = createMatcher(D, createValidator(D));
const F4 = loadFmt4Data(path.join(ROOT, 'data'));
const V = fmt4.createVokabulardienst(F4, createBegriffsaufloesung(D, M));

describe('FMT 4.1 Vokabulardienst', () => {
  it('Anfragefeld bildungsstufe: die sechs Stufen mit OEH-Verweis', () => {
    const v = V.vokabular('bildungsstufe')!;
    expect(v.werte.map((w) => w.code)).toEqual(['primar', 'sek1', 'sek2', 'berufsbildung', 'hochschule', 'erwachsenenbildung']);
    expect(v.werte.every((w) => w.verweise.some((x) => x.art === 'closeMatch' && x.uri.includes('openeduhub')))).toBe(true);
    expect(v).toMatchObject({ id: 'bildungsstufe', gesamt: 6, seite: 1 });
  });

  it('Facette method.approach = Schema ansatz', () => {
    expect(V.vokabular('method.approach')).toMatchObject({ id: 'ansatz', label: 'Didaktischer Ansatz / Bereich', quelle: 'vocab' });
  });

  it('große Vokabulare seitenweise', () => {
    const s1 = V.vokabular('crosswalk:oeh-faecher', { proSeite: 50 })!;
    expect(s1.werte).toHaveLength(50);
    expect(s1.gesamt).toBe(414);
    const s9 = V.vokabular('crosswalk:oeh-faecher', { proSeite: 50, seite: 9 })!;
    expect(s9.werte).toHaveLength(14);
    expect(s9.seite).toBe(9);
    expect(V.vokabular('subject.discipline')!.gesamt).toBe(414);
  });

  it('Suche filtert auf Code, Bezeichnung, altLabels', () => {
    const v = V.vokabular('crosswalk:oeh-faecher', { suche: 'polytechnik' })!;
    expect(v.werte.map((w) => w.code)).toContain('020');
    expect(v.gesamt).toBe(v.werte.length);
  });

  it('Unbekanntes liefert undefined', () => {
    expect(V.vokabular('gibtsnicht')).toBeUndefined();
  });

  it('nächste Treffer: Begriffsauflösung, sonst Zeichenähnlichkeit', () => {
    expect(V.naechste('bildungsstufe', 'sek 1')[0].code).toBe('sek1');
    expect(V.naechste('bildungsstufe', 'Klasse 7')[0].code).toBe('sek1');
    expect(V.naechste('fachbereich', 'Mathematk')[0].code).toBe('mathe-informatik');
    expect(V.naechste('maxTechnik', 'Projektor')[0].code).toBe('t-projektion');
    expect(V.naechste('bildungsstufe', 'sek 1').length).toBeLessThanOrEqual(3);
    expect(V.naechste('scenario.sector', 'Sekundarstufe 1')[0].code).toBe('sek1');
  });

  it('nächste Treffer: Präfix und Teilwort zählen; ohne Treffer über der Schwelle die drei ähnlichsten, nie leer', () => {
    expect(V.naechste('zieltyp', 'konzept')[0].code).toBe('konzeptaufbau');
    expect(V.naechste('zieltyp', 'Konzept')[0].code).toBe('konzeptaufbau');
    expect(V.naechste('dqr', '4')[0].code).toBe('dqr-4');
    expect(V.naechste('vorhanden', 'aktiviert')[0].code).toBe('vorwissen-aktiviert');
    expect(V.naechste('raum', 'Klassenzimer')[0].code).toBe('klassenraum');
    expect(V.naechste('zielart', 'Wissen')[0].code).toBe('fakten');
    expect(V.naechste('bildungsstufe', 'xyzxyzxyz')).toHaveLength(3);
    expect(V.naechste('gibtsnicht', 'xyz')).toEqual([]);
  });

  it('nächste Vokabulare zu einer unbekannten ID: Anfragefelder, Facetten und Vokabular-IDs, nie leer', () => {
    expect(V.naechsteVokabulare('bildungstufe')[0].code).toBe('bildungsstufe');
    expect(V.naechsteVokabulare('crosswalk:oeh').map((x) => x.code)).toContain('crosswalk:oeh-faecher');
    expect(V.naechsteVokabulare('qqqqqq')).toHaveLength(3);
  });

  it('jede Facette mit Code-Vokabular löst auf ein Vokabular auf', () => {
    const fehlt = [...F4.facetten, ...F4.szenarioFacetten]
      .filter((f) => f.werttyp === 'code' && f.vokabular)
      .filter((f) => !V.vokabular(f.id)?.werte.length)
      .map((f) => f.id);
    expect(fehlt).toEqual([]);
  });

  it('jedes Anfragefeld mit Werten im Matcher hat ein Vokabular, das dessen Codes enthält', () => {
    for (const f of M.felder()) {
      if (!f.werte?.length || f.feld === 'zielart') continue;
      const v = V.vokabular(f.feld, { proSeite: 1000 });
      expect(v, f.feld).toBeDefined();
      const codes = new Set(v!.werte.map((w) => w.code));
      expect(f.werte.filter((w) => !codes.has(w.code)).map((w) => w.code), f.feld).toEqual([]);
    }
  });

  it('Übersicht: alle Anfragefelder und Facetten, klein; Zahlenfelder mit Grenzen', () => {
    const u = V.uebersicht();
    expect(u.anfragefelder).toHaveLength(62);
    expect(u.facetten).toHaveLength(65 + F4.szenarioFacetten.length);
    expect(u.anfragefelder.find((a) => a.feld === 'bildungsstufe')).toMatchObject({ facette: 'scenario.sector', vokabular: 'bildungsstufe', werte: 6 });
    expect(u.anfragefelder.find((a) => a.feld === 'zeitMin')).toMatchObject({ typ: 'zahl', grenzen: { min: 1 } });
    expect(u.anfragefelder.find((a) => a.feld === 'maxTechnik')).toMatchObject({ vokabular: 'technikbedarf', werte: 4 });
    expect(u.facetten.find((f) => f.id === 'teacher.role')).toMatchObject({ vokabular: 'agentenrolle/lehrkraftrolle', werte: 4, traeger: 'methode' });
    expect(u.anfragefelder.every((a) => a.label)).toBe(true);
    // Ohne Werte: je Eintrag höchstens rund 150 Zeichen (MCP kürzt die Übersicht weiter).
    expect(JSON.stringify(u).length).toBeLessThan(150 * (u.anfragefelder.length + u.facetten.length));
  });
});
