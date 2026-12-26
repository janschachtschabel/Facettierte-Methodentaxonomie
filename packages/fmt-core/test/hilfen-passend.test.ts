/** Hilfen, die zum Bedarf und zur Methode passen (Binnendifferenzierung 2026-12-26). */
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, it, expect } from 'vitest';
import { loadFmtData } from '../src/load-data.js';
import { QUICK_LEARNER_GROUP_PROFILES, schnellprofilGruppe, teilgruppenAntworten } from '../src/index.js';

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
