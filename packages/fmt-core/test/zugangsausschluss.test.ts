/**
 * Zugangsausschluss (FMT 3.2.4, Design 2026-12-04 E10): Bewertet ein gewählter Matrixwert mit Zugangsbedarf eine Maßnahme
 * mit -2, ist sie ausgeschlossen. Punkte und Normierung bleiben. Abnahme: die 30 Fälle des Entwicklerpakets
 * (app/zugangsausschluss_faelle_3.2.4.json).
 */
import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { scoreDifferentiationMatrix, ZUGANGSWERTE } from '../src/differentiationMatrix.js';

const HERE = path.dirname(fileURLToPath(import.meta.url));
type Erwartet = { relevanz: string; ausgeschlossen_durch: string[]; normiert: number; relevanz_ohne_regel: string };
const F = JSON.parse(fs.readFileSync(path.join(HERE, 'fixtures', 'zugangsausschluss_faelle_3.2.4.json'), 'utf8')) as {
  zugangswerte: Record<string, string[]>;
  faelle: { id: string; auswahl: Record<string, string>; erwartet: Record<string, Erwartet> }[];
};
const BEDARF = JSON.parse(fs.readFileSync(path.resolve(HERE, '..', '..', '..', 'data', 'fmt3', 'regeln', 'teilgruppen_bedarf.json'), 'utf8')) as {
  bedarf: { werte: Record<string, { bedarf?: string[] }> };
};

describe('Zugangsausschluss in der Binnendifferenzierungsmatrix', () => {
  it('Zugangswerte wie im Paket und wie teilgruppen_bedarf.json (Werte mit bedarf)', () => {
    expect(ZUGANGSWERTE).toEqual(F.zugangswerte);
    const ausBedarf = Object.fromEntries(Object.entries(BEDARF.bedarf.werte).filter(([, v]) => v.bedarf).map(([k, v]) => [k, v.bedarf]));
    expect(ZUGANGSWERTE).toEqual(ausBedarf);
  });

  for (const fall of F.faelle) {
    it(fall.id, () => {
      const r = scoreDifferentiationMatrix({ selectedValues: fall.auswahl, limit: 50 });
      const aus = r.ausgeschlossen;
      expect(aus.every((m) => m.relevanz === 'ausgeschlossen')).toBe(true);
      expect(aus.map((m) => m.id).sort()).toEqual(Object.keys(fall.erwartet).sort());
      for (const m of aus) {
        const e = fall.erwartet[m.id];
        expect(m.ausgeschlossenDurch).toEqual(e.ausgeschlossen_durch);
        expect(m.normalizedScore).toBe(e.normiert);
        expect(m.relevanzOhneRegel).toBe(e.relevanz_ohne_regel);
      }
      // Ausgeschlossene Maßnahmen stehen nie unter den Empfehlungen, aber unter den zu vermeidenden.
      const empfohlen = new Set(r.topRecommendations.map((m) => m.id));
      for (const m of aus) expect(empfohlen.has(m.id), m.id).toBe(false);
      for (const m of aus) expect(r.avoidMeasures.map((x) => x.id)).toContain(m.id);
    });
  }
});

describe('Zugangsausschluss in der Synthese mehrerer Teilgruppen', () => {
  it('eine für eine Gruppe ausgeschlossene Maßnahme ist nie Basis für alle; sie steht bei der Gruppe unter „vermeiden“', async () => {
    const { computeMultiGroupSynthesis } = await import('../src/adaptScenario.js');
    const taub = F.faelle.find((f) => f.id === 'average+foerderbedarf-hoeren-taub')!;
    const r = computeMultiGroupSynthesis([
      { id: 'a', label: 'Regelgruppe', personaId: 'average' },
      { id: 'b', label: 'Hören', selectedValues: taub.auswahl }
    ] as never);
    const aus = Object.keys(taub.erwartet);
    expect(aus.length).toBeGreaterThan(0);
    for (const id of aus) expect(r.udlBasis.map((u) => u.id)).not.toContain(id);
    const b = r.teilgruppen.find((t) => t.id === 'b')!;
    for (const id of aus) expect(b.spezifischeMassnahmen.map((m) => m.id)).not.toContain(id);
    expect(b.vermeiden.map((m) => m.id)).toEqual(expect.arrayContaining(aus.slice(0, 4)));
  });
});
