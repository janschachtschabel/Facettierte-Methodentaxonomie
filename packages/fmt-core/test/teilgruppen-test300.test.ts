/** Test 300 (2026-12-05), Paket D: weitere Teilgruppen aus dem Text, als Merkmal der Gruppe an die Matrix. */
import { describe, it, expect } from 'vitest';
import { detectLearnerGroupsFromText } from '../src/adaptScenario.js';

const ids = (t: string) => detectLearnerGroupsFromText(t).groups.map((g) => g.id);

describe('Teilgruppen aus dem Text (Test 300)', () => {
  it.each([
    ['Mathe 4. Kl., schriftliche Multiplikation, 2x45 Min, 26 SuS, davon 3 mit Dyskalkulie', 'dyskalkulie'],
    ['Kunst 1. Klasse, Farbmischen, 90 Minuten, 20 Kinder, 2 Kinder mit feinmotorischen Schwierigkeiten', 'motorik'],
    ['Biologie GK 11: Enzymatik, 90 min, 25 SuS, 1 Schüler mit Sehbehinderung', 'sehen'],
    ['Deutsch Klasse 5, 45 Minuten, ein Kind mit Hörbehinderung', 'hoeren'],
    ['Förderschule Geistige Entwicklung: Einkaufen mit Bargeld, 45 Minuten, 8 Schüler, 2 arbeiten mit UK (Talker)', 'unterstuetzte-kommunikation'],
    ['Förderschule Geistige Entwicklung: Einkaufen mit Bargeld, 45 Minuten, 8 Schüler', 'geistige-entwicklung'],
    ['Förderschule Emotionale und soziale Entwicklung (Kl. 6): Wut erkennen, 45 min, 9 Jungen', 'emotional-sozial']
  ])('%s → %s', (text, id) => {
    expect(ids(text)).toContain(id);
  });
  it('eine Fallvignette „zu einem Kind mit Förderbedarf …“ im Studium ist ein Inhalt, keine Gruppe', () => {
    expect(ids('Universität Lehramt: Fallvignette zu einem Kind mit Förderbedarf emotional-soziale Entwicklung analysieren, 90 Minuten')).not.toContain('emotional-sozial');
  });
  it('die Anzahl aus dem Text geht mit', () => {
    const g = detectLearnerGroupsFromText('Mathe Klasse 4, 26 SuS, davon 3 mit Dyskalkulie').groups.find((x) => x.id === 'dyskalkulie');
    expect(g?.count).toBe(3);
  });
});
