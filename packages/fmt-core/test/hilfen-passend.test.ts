/** Hilfen, die zum Bedarf und zur Methode passen (Binnendifferenzierung 2026-12-26). */
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, it, expect } from 'vitest';
import { loadFmtData } from '../src/load-data.js';
import { detectLearnerGroupsFromText, QUICK_LEARNER_GROUP_PROFILES, schnellprofilGruppe, teilgruppenAntworten, teilgruppenAusText } from '../src/index.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..', '..');
const D = loadFmtData(path.join(ROOT, 'data'));
const regelsatz = { teilgruppen: D.teilgruppen, regeln: D.regeln, schemes: D.schemes };
const hilfen = (preset: string, methode: string, durationMin = 20) => {
  const p = QUICK_LEARNER_GROUP_PROFILES.find((x) => x.id === preset)!;
  const g = { ...schnellprofilGruppe(p), id: p.id, label: p.label };
  const block = D.bausteine.find((x) => x.kennung === methode)!;
  return teilgruppenAntworten(D.bausteine, [{ key: 's', block, durationMin }], [g], {}, regelsatz)[0];
};
const namen = (preset: string, methode: string, min?: number) => hilfen(preset, methode, min).hilfen.map((h) => h.name).join(' | ');
const UEBEN = 'einzelarbeit-uebung';

describe('Hilfen passen zum Bedarf der Gruppe', () => {
  it('geringes Vorwissen: in einer Übungsphase Lösungsbeispiel und Tippkarten statt „wie alle“', () => {
    expect(namen('vorwissen-gering', UEBEN)).toMatch(/Lösungsbeispiel/);
    expect(hilfen('vorwissen-gering', 'lehrervortrag', 10).antwort).toBe('passt');
  });
  it('schnell fertig: weiterführende Aufgabe, nicht mehr vom Gleichen', () => {
    expect(namen('tempo-schnell', UEBEN)).toMatch(/Weiterführende Aufgabe/);
  });
  it('schnell fertig: beim Zuhören wie alle, und nie „zusätzliche Aufgaben“ als Hilfe', () => {
    expect(hilfen('tempo-schnell', 'lehrervortrag', 10).antwort).toBe('passt');
    expect(namen('tempo-schnell', UEBEN)).not.toMatch(/zusätzliche/);
  });
  it('arbeitet langsamer: Kern der Aufgabe kennzeichnen, nicht nur mehr Zeit', () => {
    expect(namen('tempo-langsam', UEBEN)).toMatch(/Pflichtkern/);
  });
  it('braucht klare Schritte und ADHS: Schrittkarte zum Abhaken in der Arbeitsphase', () => {
    expect(namen('struktur', UEBEN)).toMatch(/Schrittkarte/);
    expect(namen('adhs', UEBEN)).toMatch(/Schrittkarte/);
  });
  it('Motorik: angepasstes Werkzeug oder mehr Zeit beim Schreiben und Hantieren', () => {
    expect(namen('motorik', UEBEN)).toMatch(/Werkzeug|digital/);
  });
  it('nichtssagende Maßnahmen der Matrix stehen in keiner Hilfenliste', () => {
    for (const p of QUICK_LEARNER_GROUP_PROFILES) for (const m of [UEBEN, 'lehrervortrag', 'partnerabgleich']) {
      expect(namen(p.id, m), `${p.id}/${m}`).not.toMatch(/Kontinuierliche Evaluation|Moderate individuelle|Mittlere Komplexität|Schrittweise Reduktion|Textbasierte Materialien|Digitale Lernplattformen|Audiovisuelle Medien/);
      if (p.id !== 'sehen') expect(namen(p.id, m), `${p.id}/${m}`).not.toMatch(/Haptische/);
    }
  });
});

describe('Braucht Anschauung (Jan, 2026-12-26)', () => {
  it('in einer Arbeitsphase: Material oder Modell zum Anfassen, danach zurück zur abstrakten Form', () => {
    expect(hilfen('anschauung', UEBEN).antwort).toBe('hilfe');
    expect(namen('anschauung', UEBEN)).toMatch(/Material zum Anfassen/);
  });
  it('beim Zuhören: Bild, Skizze oder Modell mitzeigen', () => {
    expect(namen('anschauung', 'lehrervortrag', 10)).toMatch(/Bild, Skizze oder Modell/);
    expect(namen('anschauung', 'lehrervortrag', 10)).not.toMatch(/zum Anfassen in/);
  });
  it('Plenum mit eigener Arbeit dazwischen: Bild mitzeigen statt Material für jeden Platz', () => {
    const b = D.bausteine.find((x) => x.kennung === 'daily-review') ?? D.bausteine.find((x) => /Daily Review/.test(x.name))!;
    expect(b.interaktion.some((i) => i.startsWith('plenum'))).toBe(true);
    expect(namen('anschauung', b.kennung, 5)).toMatch(/Bild, Skizze oder Modell/);
  });
  it('Methode mit Handeln am Gegenstand: kein weiteres Material, sondern der Schritt zu Skizze und Begriff', () => {
    expect(namen('anschauung', 'experiment')).toMatch(/in eine Skizze und dann in Begriff/);
    expect(namen('anschauung', 'experiment')).not.toMatch(/zum Anfassen/);
  });
  it('nennt dieselbe Hilfe nicht ein zweites Mal als Medienformat und nichts zur Barrierefreiheit', () => {
    for (const m of [UEBEN, 'lehrervortrag', 'experiment', 'partnerabgleich']) expect(namen('anschauung', m), m).not.toMatch(/Haptische|Visuelle Medien|Barrierefrei|Großdruck/);
  });
  it('jede Methode bekommt eine eigene Hilfe, keine einen Tausch', () => {
    for (const b of D.bausteine) {
      const a = hilfen('anschauung', b.kennung);
      expect(a.antwort, b.kennung).toBe('hilfe');
      expect(a.hilfen.some((h) => h.bezug === 'methode'), b.kennung).toBe(true);
    }
  });
  it('wird aus freiem Text nicht gelesen', () => {
    expect(teilgruppenAusText('Einige brauchen Anschauung, vier arbeiten gern mit Modellen.')).toEqual([]);
  });
});

describe('Vorlagen im Textfeld', () => {
  it('der Textbaustein jeder Vorlage wird als genau diese Gruppe gelesen, auch neben anderen', () => {
    for (const p of QUICK_LEARNER_GROUP_PROFILES) {
      const g = detectLearnerGroupsFromText(p.snippet).groups;
      expect(g.map((x) => x.id), p.snippet).toEqual([p.id]);
      // Motorik ohne nähere Angabe liest der Text seit FMT 3.2 vorsichtiger als die Vorlage (deutlich statt leicht).
      if (p.id !== 'motorik') expect(g[0].genannt, p.id).toEqual(p.kern);
      // Das Textfeld trennt die Bausteine mit Kommas.
      expect(p.snippet).not.toMatch(/,/);
    }
    const alle = detectLearnerGroupsFromText(QUICK_LEARNER_GROUP_PROFILES.map((p) => p.snippet).join(', ')).groups.map((g) => g.id);
    expect(alle.sort()).toEqual(QUICK_LEARNER_GROUP_PROFILES.map((p) => p.id).sort());
  });
});
