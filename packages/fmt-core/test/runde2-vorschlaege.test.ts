import { describe, it, expect } from 'vitest';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadFmtData } from '../src/load-data.js';
import { createMatcher, createValidator, ZIELART_NACH_HANDLUNG, type MatchResult } from '../src/index.js';

/**
 * Vorschläge 1–6 aus dem Szenariotest Runde 2 (2026-12-03, /mnt/project-files/suchkern/musterszenarien/runde2/):
 * 1 Lernhandlung wählt die Kette, 2 Kreativtechniken nur bei Problemlösen/Gestalten, 3 Gruppengröße aus dem Text,
 * 4 genannte Methode mit ganzem Zeitbudget wird Hauptphase, 5 Bildungsstufe (Schreiben Kl. 1–2, kurze Vorträge).
 */
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..', '..');
const D = loadFmtData(path.join(ROOT, 'data'));
const M = createMatcher(D, createValidator(D));
const block = (k: string) => D.bausteine.find((b) => b.kennung === k)!;
const ids = (r: MatchResult) => (r.schritte || []).map((s) => s.baustein);
const plan = (a: Record<string, unknown>) => M.zuordnen({ modus: 'ablauf', ...a });

describe('Runde 2, Vorschlag 1: Lernhandlung wählt die Kette', () => {
  it('ordnet Lernhandlungen einer Zielart zu', () => {
    expect(ZIELART_NACH_HANDLUNG['act.execute_procedure']).toMatchObject({ zielart: 'prozeduren' });
    expect(ZIELART_NACH_HANDLUNG['act.investigate']).toMatchObject({ zielart: 'konzepte', ansatz: ['forschend'] });
    expect(ZIELART_NACH_HANDLUNG['act.judge']).toMatchObject({ zielart: 'urteilen' });
    expect(ZIELART_NACH_HANDLUNG['act.perform_movement']).toMatchObject({ zielart: 'bewegung' });
    expect(ZIELART_NACH_HANDLUNG['act.ask']).toBeUndefined();
    // Begründen heißt in Mathematik Beweisen und im Recht Gutachten: keine Kette.
    expect(ZIELART_NACH_HANDLUNG['act.justify']).toBeUndefined();
  });

  it('ohne Zielart bestimmt die Lernhandlung die Kette und sagt es', () => {
    const r = plan({ text: 'Zahlen bis 10 mit Plättchen legen und zeigen', bildungsstufe: 'primar', zeitMin: 45, gruppe: 22, handlung: 'act.execute_procedure' });
    expect(r.modus).toBe('ablauf');
    if (r.modus !== 'ablauf') return;
    expect(r.kette?.id).toBe('prozedur');
    const a = r.pflichtangaben?.angenommen.find((x) => x.feld === 'zielart');
    expect(a?.wert).toBe('prozeduren');
    expect(a?.grund).toMatch(/Lernhandlung „Verfahren ausführen“/);
  });

  it('eine angegebene Zielart bleibt; die Lernhandlung ergänzt nur den Ansatz', () => {
    const r = plan({ text: 'Hebelgesetz mit Waagebalken erarbeiten', bildungsstufe: 'sek1', zeitMin: 45, gruppe: 25, zielart: 'konzepte', handlung: 'act.investigate' });
    if (r.modus !== 'ablauf') throw new Error('kein Ablauf');
    expect(r.kette?.id).toBe('fuenf-e');
  });

  it('ein Zieltyp aus dem Text (Projekt) bleibt vor der Lernhandlung', () => {
    const r = plan({ text: 'Projektarbeit zum Klimawandel', bildungsstufe: 'sek1', zeitMin: 270, gruppe: 25, handlung: 'act.recall' });
    if (r.modus !== 'ablauf') throw new Error('kein Ablauf');
    expect(r.kette?.id).toBe('projektlernen');
  });

  it('Berufsbildung im Praxisraum behält die vollständige Handlung', () => {
    const r = plan({ text: 'Schlitz-und-Zapfen-Verbindung von Hand fertigen', bildungsstufe: 'berufsbildung', zeitMin: 90, gruppe: 12, raum: 'werkraum', handlung: 'act.execute_procedure' });
    if (r.modus !== 'ablauf') throw new Error('kein Ablauf');
    expect(r.kette?.id).toBe('vollstaendige-handlung');
  });

  it('eine Methode mit der Lernhandlung kommt in den Hauptschritt, wenn sie dort passt', () => {
    const bevorzugt = ['demonstration-nachmachen', 'loesungsbeispiele', 'direkte-instruktion', 'praxisauftrag-arbeitsplatz', 'vier-stufen-methode'];
    const r = plan({ text: 'Schriftliches Addieren mit Übertrag', bildungsstufe: 'primar', zeitMin: 45, gruppe: 24, handlung: 'act.execute_procedure', bevorzugt });
    expect(ids(r).some((k) => bevorzugt.includes(k))).toBe(true);
  });
});

describe('Runde 2, Vorschlag 2: Lückenfüller', () => {
  const KREATIV = ['bisoziation', 'osborn-checkliste', 'provokationstechnik'];
  it('Kreativtechniken stehen nur in Abläufen zum Problemlösen oder Gestalten', () => {
    for (const a of [
      { text: 'Wetter beobachten: Temperatur, Wolken und Wind auf dem Schulhof messen und festhalten', bildungsstufe: 'primar', zeitMin: 90, gruppe: 24, raum: 'draussen' },
      { text: 'Ohmsches Gesetz im Schülerversuch messen', bildungsstufe: 'sek1', zeitMin: 90, gruppe: 26, raum: 'klassenraum' },
      { text: 'Fallstudie nach der Harvard-Methode zu einer Unternehmensübernahme, 90 Minuten, 35 Studierende', bildungsstufe: 'hochschule' }
    ]) {
      const r = plan(a);
      expect(ids(r).filter((k) => KREATIV.includes(k)), a.text).toEqual([]);
    }
  });
});

describe('Runde 2, Vorschlag 3: Gruppengröße aus dem Text', () => {
  it('liest „300 Erstsemester“ und plant keine Methode mit kleinerer Obergrenze', () => {
    const r = plan({ text: 'Einführung in die Volkswirtschaftslehre für 300 Erstsemester, 90 Minuten', bildungsstufe: 'hochschule' });
    expect(r.kriterien.gruppe).toBe(300);
    for (const k of ids(r)) {
      const max = block(k).gruppeMax;
      expect(max == null || max >= 300, k).toBe(true);
    }
  });
  it('liest auch „24 Jugendliche“ und „18 Zuhörende“', () => {
    expect(plan({ text: 'Bewerbungstraining für 24 Jugendliche, 90 Minuten' }).kriterien.gruppe).toBe(24);
    expect(plan({ text: 'Vortrag für 18 Zuhörende, 45 Minuten' }).kriterien.gruppe).toBe(18);
  });
});

describe('Runde 2, Vorschlag 4: genannte Methode mit ganzem Zeitbudget', () => {
  it('Stationenlernen in 90 Minuten wird die Hauptphase', () => {
    const r = plan({ text: 'Stationenlernen zu Formen und Körpern, Klasse 2, 90 Minuten, 24 Kinder' });
    if (r.modus !== 'ablauf') throw new Error('kein Ablauf');
    expect(ids(r)).toContain('stationenlernen');
    expect((r.verankert || []).map((v) => v.baustein)).toContain('stationenlernen');
    expect(r.pruefung?.dauerMin).toBeLessThanOrEqual(90);
    expect(r.pruefung?.gueltig).toBe(true);
    expect(r.annahmen?.join(' ')).toMatch(/Stationenlernen.*ganze Zeit/);
  });
  it('eine genannte Prüfung („Wiederholung zur Klausur“) wird keine Hauptphase', () => {
    const r = plan({ text: 'Wiederholung zur Klausur: Kalter Krieg', bildungsstufe: 'sek2', zeitMin: 45, gruppe: 22, handlung: 'act.recall' });
    expect(ids(r)).not.toEqual(['klassenarbeit-summativ']);
    expect(ids(r).length).toBeGreaterThan(2);
    // Die Wiederholung im Text führt zur Übungskette, nicht die Lernhandlung „Abrufen“ zur Faktenkette.
    if (r.modus === 'ablauf') expect(r.kette?.id).toBe('prozedur');
  });
  it('eine eigene Ablaufform (Stationenlernen) wird nicht über die Lernhandlung in einen Schritt gezogen', () => {
    const bevorzugt = ['demonstration-nachmachen', 'loesungsbeispiele', 'direkte-instruktion', 'praxisauftrag-arbeitsplatz', 'vier-stufen-methode', 'stationenlernen'];
    const r = plan({ text: 'VHS-Kurs: Pivot-Tabellen in Excel', bildungsstufe: 'erwachsenenbildung', zeitMin: 180, gruppe: 14, handlung: 'act.execute_procedure', bevorzugt });
    expect(ids(r)).not.toContain('direkte-instruktion');
    expect(ids(r)).not.toContain('stationenlernen');
  });
  it('eine Fallstudie in 90 Minuten wird die Hauptphase', () => {
    const r = plan({ text: 'Fallstudie nach der Harvard-Methode zu einer Unternehmensübernahme, 90 Minuten, 35 Studierende', bildungsstufe: 'hochschule' });
    expect(ids(r)).toContain('fallstudie');
  });
});

describe('Runde 2, Vorschlag 5: Bildungsstufe', () => {
  it('in Klasse 1 und 2 ohne Schreibziel keine Methode, die Schreiben verlangt, wenn es andere gibt', () => {
    for (const text of ['Klasse 1: Formen in der Umgebung entdecken, 45 Minuten', 'Klasse 2: Haustiere und ihre Bedürfnisse, 45 Minuten']) {
      const r = plan({ text, bildungsstufe: 'primar', gruppe: 22 });
      const schreibend = ids(r).filter((k) => (block(k).schriftbedarf || []).includes('schreibt'));
      expect(schreibend, text).toEqual([]);
    }
  });
  it('in der Primarstufe dauert ein Vortrag höchstens 10 (passiv) oder 15 Minuten', () => {
    let gesehen = 0;
    const r = plan({ text: 'Die Jahreszeiten erklären', bildungsstufe: 'primar', zeitMin: 90, gruppe: 22, zieltyp: 'direkte-instruktion' });
    if (r.modus !== 'ablauf' || !r.arrangement) throw new Error('kein Ablauf');
    const teile = r.arrangement.ablauf.typ === 'Sequenz' ? r.arrangement.ablauf.teile : [];
    for (const t of teile) {
      if (t.typ !== 'Einsatz') continue;
      const b = block(t.baustein);
      if ((b.interaktion || [])[0] !== 'plenum-lehrergeleitet' || !(b.rolle || []).includes('instrukteur')) continue;
      const grenze = (b.engagement || []).includes('passiv') ? 10 : 15;
      expect(t.dauerMin, t.baustein).toBeLessThanOrEqual(Math.max(grenze, b.dauerMin));
      gesehen++;
    }
    expect(gesehen).toBeGreaterThan(0);
  });
});
