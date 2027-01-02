import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { kontextMalus, regelWerte, type MalusKontext } from '../src/kontextmalus.js';
import { inSchlussphase, schrittwahl } from '../src/zuordnung.js';
import { loadFmtData } from '../src/load-data.js';

const data = loadFmtData(path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../../data'));
const exit = data.bausteine.find((x) => x.kennung === 'exit-ticket')!;
const kontext = (mehr: Partial<MalusKontext>) =>
  ({
    bildungsstufe: 'sek1', ohneInternet: false, idx: 3, schritte: 5, verwendet: new Set(), genannt: new Set(),
    bausteine: new Map(data.bausteine.map((x) => [x.kennung, x])), signale: { gilt: () => false }, budget: 90, bereich: '',
    darbietung: () => false, werte: regelWerte(data.schemes), ...mehr
  }) as unknown as MalusKontext;

describe('Schlussphase statt letzter Schritt', () => {
  it('umfasst die zusammenhängenden Schritte nach dem letzten Hauptschritt', () => {
    const rollen = ['rand', 'haupt', 'sicherung', 'haupt', 'sicherung', 'rand'].map((rolle) => ({ rolle }));
    expect(rollen.map((_, i) => inSchlussphase(rollen, i))).toEqual([false, false, false, false, true, true]);
  });

  it('ist im Standard an', () => expect(schrittwahl.schlussphase).toBe(true));

  it('lässt Abschlussmethoden in der Schlussphase zu, davor nicht', () => {
    expect(kontextMalus(exit, kontext({}))).toBeGreaterThanOrEqual(3);
    expect(kontextMalus(exit, kontext({ schlussphase: true }))).toBe(0);
    expect(kontextMalus(exit, kontext({ idx: 4 }))).toBe(0);
  });
});
