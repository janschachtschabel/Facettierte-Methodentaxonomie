/** Sofort-Ausarbeitung ohne LLM: Daten der Schritttexte und Ausgestaltung einer Phase. */
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, it, expect } from 'vitest';
import { loadFmtData } from '../src/load-data.js';
import { DIFF_MATRIX_PERSONAS, scoreDifferentiationMatrix } from '../src/differentiationMatrix.js';
import { differenzierungOhneKi, gestaltePhase, mitMaterialEinsatz, lernendenSchritte, phasenVorlage, schrittBasis, verteileMinuten } from '../src/ausgestaltung.js';

const D = loadFmtData(path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..', '..', 'data'));
const methode = (k: string) => D.bausteine.find((b) => b.kennung === k)!;

describe('Schritttexte', () => {
  const eintraege = Object.entries(D.schrittTexte!.methoden);

  it('sind vollständig und enthalten nur den Platzhalter {zumThema}', () => {
    for (const [k, e] of eintraege) {
      for (const s of e.schritte) {
        expect([0, 1, 2, 3, 4, 5], k).toContain(s.gewicht);
        expect(s.lehrkraft || s.lernende, k).not.toBe('');
        expect((s.lehrkraft + s.lernende).replace(/\{zumThema\}/g, ''), k).not.toMatch(/[{}]/);
      }
    }
  });

  it('gelten für mindestens 95 % des Katalogs', () => {
    const gueltig = D.bausteine.filter((b) => {
      const e = D.schrittTexte!.methoden[b.kennung];
      return e?.basis === schrittBasis(b.durchfuehrung) && e.schritte.length === b.durchfuehrung.length;
    });
    expect(gueltig.length / D.bausteine.length).toBeGreaterThanOrEqual(0.95);
  });
});

describe('verteileMinuten', () => {
  it('geht genau in der Dauer auf und gibt jedem Schritt mindestens eine Minute', () => {
    for (const dauer of [4, 5, 7, 20, 45, 90]) {
      const m = verteileMinuten([1, 5, 2, 1], dauer)!;
      expect(m.reduce((a, b) => a + b, 0)).toBe(dauer);
      expect(Math.min(...m)).toBeGreaterThanOrEqual(1);
    }
    expect(verteileMinuten([1, 5, 2, 1], 45)![1]).toBeGreaterThan(20);
  });

  it('gibt keine Zeiten, wenn die Phase kürzer ist als die Zahl der Schritte', () => {
    expect(verteileMinuten([1, 2, 3], 2)).toBeNull();
    expect(verteileMinuten([1], 0)).toBeNull();
    expect(verteileMinuten([], 10)).toBeNull();
  });
});

describe('gestaltePhase', () => {
  it('trennt Lehrkraft und Lernende, bezieht das Thema ein und nennt alle Schritte', () => {
    const b = methode('partnerpuzzle');
    const p = gestaltePhase(b, { thema: 'Weimarer Republik', dauerMin: 27 }, phasenVorlage(D, 'partnerpuzzle'));
    expect(p.ausSchritttexten).toBe(true);
    expect(p.teacherAction + p.learnerAction).toContain('zum Thema „Weimarer Republik“');
    expect(p.teacherAction).not.toBe(p.learnerAction);
    b.durchfuehrung.forEach((_, i) => expect(p.methodProcedure).toContain(`${i + 1}. `));
    const minuten = [...p.methodProcedure.matchAll(/\(ca\. (\d+) min\)/g)].map((m) => Number(m[1]));
    expect(minuten).toHaveLength(b.durchfuehrung.length);
    expect(minuten.reduce((x, y) => x + y, 0)).toBe(27);
    expect(p.material).toContain('Zum Thema vorbereiten:');
  });

  it('nennt zugeordnetes Material bei der Lehrkraft, ohne Material keinen Satz', () => {
    const p = (eingesetzt?: string[]) => gestaltePhase(methode('partnerpuzzle'), { thema: 'X', dauerMin: 27, eingesetzt }, phasenVorlage(D, 'partnerpuzzle')).teacherAction;
    expect(p(['Karte „A“', 'Text\nB'])).toBe(`${p()} Setzt dafür „Karte A“ und „Text B“ ein.`);
    expect(p(['A'])).toBe(`${p()} Setzt dafür „A“ ein.`);
    expect(p([' '])).toBe(p());
  });

  it('erneuert in einem gespeicherten Text nur den Satz zum Material', () => {
    const alt = 'Erklärt kurz. Setzt dafür „A“ und „B“ ein.';
    expect(mitMaterialEinsatz(alt, ['C'])).toBe('Erklärt kurz. Setzt dafür „C“ ein.');
    expect(mitMaterialEinsatz(alt, [])).toBe('Erklärt kurz.');
    expect(mitMaterialEinsatz('Eigener Text.', ['C'])).toBe('Eigener Text.');
  });

  it('schreibt ohne Thema „zum Stundenthema“ und nie leere Anführungszeichen', () => {
    for (const thema of [undefined, '', '  ']) {
      const p = gestaltePhase(methode('partnerpuzzle'), { thema, dauerMin: 27 }, phasenVorlage(D, 'partnerpuzzle'));
      expect(p.teacherAction + p.learnerAction).toContain('zum Stundenthema');
      expect(JSON.stringify(p)).not.toContain('„“');
    }
  });

  it('übernimmt Sonderzeichen im Thema wörtlich', () => {
    const p = gestaltePhase(methode('partnerpuzzle'), { thema: "a $& $1 {zumThema} | b\nc", dauerMin: 27 }, phasenVorlage(D, 'partnerpuzzle'));
    expect(p.teacherAction + p.learnerAction).toContain('zum Thema „a $& $1 {zumThema} | b c“');
  });

  it('fällt bei geänderten Schritten und neuen Methoden auf den Katalogtext zurück, vollständig und ohne Zeiten', () => {
    const b = { ...methode('partnerpuzzle'), durchfuehrung: ['Erstens tun', 'Zweitens tun', 'Drittens tun', 'Viertens tun'] };
    for (const x of [b, { ...b, kennung: 'ganz-neu' }]) {
      const p = gestaltePhase(x, { thema: 'Brüche', dauerMin: 20 }, phasenVorlage(D, x.kennung));
      expect(p.ausSchritttexten).toBe(false);
      expect(p.methodProcedure).toContain('4. Viertens tun');
      expect(p.methodProcedure).not.toContain('ca.');
      expect(p.teacherAction).toContain('zum Thema „Brüche“');
    }
  });

  it('lässt sich für jede Methode des Katalogs bilden', () => {
    for (const b of D.bausteine) {
      const p = gestaltePhase(b, { thema: 'X', dauerMin: b.dauerMin }, phasenVorlage(D, b.kennung));
      expect(p.teacherAction && p.learnerAction && p.methodProcedure, b.kennung).toBeTruthy();
      expect(JSON.stringify(p), b.kennung).not.toMatch(/undefined|\{zumThema\}/);
    }
  });
});

describe('Zeiten je Schritt', () => {
  const ablauf = (k: string, dauerMin: number) => gestaltePhase(methode(k), { dauerMin }, phasenVorlage(D, k));
  it('Schritte nach der Stunde zählen nicht mit und stehen als „später“', () => {
    const p = ablauf('abrufquiz', 10);
    expect(p.methodProcedure).toContain('wiederholen (später)');
    expect([...p.methodProcedure.matchAll(/ca\. (\d+) min/g)].reduce((s, m) => s + Number(m[1]), 0)).toBe(10);
    expect(p.teacherAction).toContain('Später: Wiederholt nach einigen Tagen');
  });
  it('Vorbereitung und Hausaufgabe verbrauchen keine Stundenzeit', () => {
    const p = ablauf('flipped', 45);
    expect(p.methodProcedure).toContain('vorbereiten (vorher)');
    expect([...p.methodProcedure.matchAll(/ca\. (\d+) min/g)].reduce((s, m) => s + Number(m[1]), 0)).toBe(45);
    expect(ablauf('heimexperiment', 30).learnerAction).toContain('Zu Hause: Führen den Versuch');
  });
  it('nennt der Katalog selbst Minuten, kommen keine verteilten Zeiten dazu', () => {
    expect(ablauf('blitz-anwendung', 9).methodProcedure).not.toContain('(ca.');
    expect(ablauf('peer-tutoring', 15).methodProcedure).not.toContain('(ca.');
  });
  it('eigene Nummern der Katalogschritte erscheinen nicht doppelt', () => {
    expect(ablauf('sq3r-lesemethode', 27).methodProcedure).toMatch(/^1\. Text überfliegen/);
  });
});

describe('lernendenSchritte', () => {
  it('lässt reine Lehrkraftschritte weg und behält ohne Schritttexte alle', () => {
    const b = methode('partnerpuzzle');
    const texte = phasenVorlage(D, 'partnerpuzzle').texte!;
    const nurLehrkraft = { ...texte, schritte: texte.schritte.map((s, i) => (i === 0 ? { ...s, lernende: '' } : s)) };
    expect(lernendenSchritte(b.durchfuehrung, { texte: nurLehrkraft })).toEqual(b.durchfuehrung.slice(1));
    expect(lernendenSchritte(b.durchfuehrung)).toEqual(b.durchfuehrung);
  });
});

describe('differenzierungOhneKi', () => {
  it('nennt bei einem reinen Profil zuerst, was eigens dafür gedacht ist', () => {
    const text = differenzierungOhneKi(methode('partnerpuzzle'), { profile: 'DaZ, wenig Deutsch' });
    expect(text).toMatch(/Sprachliche Förderung|Mehrsprachige/);
    expect(text).not.toBe(differenzierungOhneKi(methode('partnerpuzzle'), { profile: 'geringes Vorwissen' }));
  });
  const b = methode('loesungsbeispiele');

  it('macht aus Maßnahmen der Matrix Sätze mit Umsetzungsimpuls, höchstens zwei, ohne Punkte', () => {
    const top = scoreDifferentiationMatrix({ personaId: DIFF_MATRIX_PERSONAS[0].id, limit: 5 }).topRecommendations;
    const text = differenzierungOhneKi(b, { matrixMeasures: top.map((r) => `${r.name} (+${r.score})`) });
    expect(top.filter((r) => text.includes(`${r.name}: `))).toHaveLength(2);
    expect(text).not.toMatch(/\(\+\d/);
  });

  it('liest das Profil, wenn keine Maßnahmen angegeben sind, und bleibt ohne Anhalt leer', () => {
    expect(differenzierungOhneKi(b, { profile: 'geringes Vorwissen, braucht sprachliche Unterstützung' })).not.toBe('');
    expect(differenzierungOhneKi(b, { profile: 'xyz' })).toBe('');
    expect(differenzierungOhneKi(undefined, {})).toBe('');
  });

  it('übernimmt eigene Maßnahmen, die die Matrix nicht kennt', () => {
    expect(differenzierungOhneKi(b, { matrixMeasures: ['Arbeit mit Lupe'] })).toBe('Arbeit mit Lupe.');
  });
});
