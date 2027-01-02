import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { KONTEXT_GEWICHT, kontextMalus, regelWerte, type MalusKontext } from '../src/kontextmalus.js';
import { loadFmtData } from '../src/load-data.js';

const data = loadFmtData(path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../../data'));
const b = (k: string) => data.bausteine.find((x) => x.kennung === k)!;

describe('zweite Darbietung der Lehrkraft im Plan', () => {
  const kontext = (verwendet: string[], gewicht?: number) =>
    ({
      bildungsstufe: 'sek1', ohneInternet: false, idx: 1, schritte: 4, verwendet: new Set(verwendet), genannt: new Set(),
      bausteine: new Map(data.bausteine.map((x) => [x.kennung, x])), signale: { gilt: () => false }, budget: 90, bereich: '',
      darbietung: (x: { kennung: string }) => ['impulsreferat', 'lehrervortrag'].includes(x.kennung),
      werte: regelWerte(data.schemes), doppelteInstruktion: gewicht
    }) as unknown as MalusKontext;
  const abzug = (gewicht?: number) => kontextMalus(b('impulsreferat'), kontext(['lehrervortrag'], gewicht)) - kontextMalus(b('impulsreferat'), kontext([], gewicht));

  it('kostet das Regelgewicht, oder das im Kontext genannte', () => {
    expect(b('impulsreferat') && b('lehrervortrag')).toBeTruthy();
    expect(abzug()).toBeCloseTo(KONTEXT_GEWICHT.doppelteInstruktion);
    expect(abzug(1)).toBeCloseTo(1);
    expect(abzug(0)).toBe(0);
  });
});
