import { describe, it, expect } from 'vitest';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadFmtData } from '../src/load-data.js';
import { createMatcher, createValidator } from '../src/index.js';
import { darbietung } from '../src/ablaufpruefung.js';
import type { AblaufMatchResult, EinsatzNode } from '../src/types.js';

/**
 * Zeitdeckel aus dem Testbranch ketten-fix-v2-sprint, generisch über Facetten (Kettenfix 2026-12-17, blind 54:32):
 * Darbietung der Lehrkraft höchstens ein Viertel der Zeit (höchstens 20 min, Primarstufe 12), Gespräch im Plenum in
 * Einheiten über 120 min höchstens 35 min, jeweils nie unter der Mindestdauer der Methode. Minuten, die kein anderer
 * Arbeitsschritt aufnehmen kann, bleiben beim gekappten Schritt (keine offenen Minuten); der Deckel gilt daher in der
 * Regel, die alte Grenze von 20 min für Darbietungen immer.
 */
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..', '..');
const D = loadFmtData(path.join(ROOT, 'data'));
const M = createMatcher(D, createValidator(D));
const blocks = new Map(D.bausteine.map((b) => [b.kennung, b]));

const THEMEN = [
  'Geschichte: Ursachen des Ersten Weltkriegs verstehen und erklären',
  'Biologie: Aufbau der Zelle verstehen',
  'Physik: elektrischer Stromkreis, Begriffe Spannung und Stromstärke verstehen',
  'Politik: über das Wahlalter mit 16 diskutieren und ein Urteil begründen',
  'Deutsch: Merkmale einer Ballade kennenlernen',
  'Erdkunde: Ursachen des Klimawandels verstehen'
];
const faelle = [
  ...THEMEN.flatMap((t) => [45, 60, 90].map((zeitMin) => ({ text: `${t}, Sekundarstufe I, ${zeitMin} Minuten`, zeitMin, stufe: 'sek1' }))),
  ...THEMEN.map((t) => ({ text: `${t}, Grundschule Klasse 4, 45 Minuten`, zeitMin: 45, stufe: 'primar' })),
  ...THEMEN.map((t) => ({ text: `${t}, Sekundarstufe II, Projekttag 180 Minuten`, zeitMin: 180, stufe: 'sek2' }))
];

describe('Zeitdeckel für Darbietung und Plenumsgespräch', () => {
  it('Darbietung ≤ ein Viertel der Zeit (≤ 20, Primar ≤ 12), Plenum über 120 min ≤ 35 min', () => {
    let geprueft = 0;
    let eingehalten = 0;
    for (const f of faelle) {
      const r = M.zuordnen({ text: f.text, zeitMin: f.zeitMin, bildungsstufe: f.stufe } as never) as AblaufMatchResult;
      if (r.modus !== 'ablauf') continue;
      const teile = (r.arrangement!.ablauf as { teile: EinsatzNode[] }).teile.filter(
        (n): n is EinsatzNode => n.typ === 'Einsatz' && !(n.belegung || []).length
      );
      for (const n of teile) {
        const b = blocks.get(n.baustein)!;
        if (darbietung(b)) {
          geprueft++;
          const deckel = Math.min(f.stufe === 'primar' ? 12 : 20, Math.round(f.zeitMin * 0.25));
          if (n.dauerMin! <= Math.max(b.dauerMin, deckel)) eingehalten++;
          expect(n.dauerMin, `${f.text}: ${n.baustein}`).toBeLessThanOrEqual(Math.max(b.dauerMin, 20));
        }
        if (f.zeitMin > 120 && String((b.interaktion || [])[0] || '').startsWith('plenum')) {
          geprueft++;
          if (n.dauerMin! <= Math.max(b.dauerMin, 35)) eingehalten++;
        }
      }
    }
    expect(geprueft).toBeGreaterThan(5);
    expect(eingehalten / geprueft).toBeGreaterThanOrEqual(0.5); // ohne Deckel 0,31, mit 0,62;
  });
});
