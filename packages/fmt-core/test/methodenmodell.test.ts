import { describe, it, expect } from 'vitest';
import path from 'node:path';
import { loadFmtData } from '../src/load-data.js';
import { methodenMerkmale, methodenScore, modellUmordnen, type Methodenmodell } from '../src/methodenmodell.js';
import type { Baustein } from '../src/types.js';

const D = loadFmtData(path.resolve(__dirname, '../../../data'));
const b = (k: string) => D.bausteine.find((x) => x.kennung === k) as Baustein;

describe('Methodenmodell (Messweg, Kettenfix 2026-12-17)', () => {
  it('liest die Passung der Lernhandlung zum Schritt als kern, neben, fremd oder unbekannt', () => {
    const m = b(D.bausteine[0].kennung);
    const kern = m.handlung?.[0];
    expect(kern).toBeTruthy();
    expect(methodenMerkmale(m, { handlung: [kern!] })).toContain('passt:handlung=kern');
    expect(methodenMerkmale(m, { handlung: ['act.gibt-es-nicht'] })).toContain('passt:handlung=fremd');
    expect(methodenMerkmale(m, {})).toContain('passt:handlung=?');
  });

  it('ordnet nur die ersten k Kandidaten nach Rangsumme aus Ranking und Modell um', () => {
    const [x, y, z] = D.bausteine.slice(0, 3) as Baustein[];
    const modell: Methodenmodell = { version: 1, gewichte: {} };
    // Ohne Gewichte bleibt die Reihenfolge des Rankings.
    expect(modellUmordnen(modell, {}, [x, y, z], 3).map((m) => m.kennung)).toEqual([x, y, z].map((m) => m.kennung));
    // Ein Merkmal nur von z mit hohem Gewicht hebt z unter den ersten drei, nicht jenseits von k.
    const nurZ = methodenMerkmale(z, {}).find((f) => !methodenMerkmale(x, {}).includes(f) && !methodenMerkmale(y, {}).includes(f));
    expect(nurZ).toBeTruthy();
    const stark: Methodenmodell = { version: 1, gewichte: { [nurZ!]: 10 } };
    expect(methodenScore(stark, z, {})).toBe(10);
    expect(modellUmordnen(stark, {}, [x, y, z], 3, 3)[0].kennung).toBe(z.kennung);
    expect(modellUmordnen(stark, {}, [x, y, z], 2).map((m) => m.kennung)).toEqual([x, y, z].map((m) => m.kennung));
  });
});
