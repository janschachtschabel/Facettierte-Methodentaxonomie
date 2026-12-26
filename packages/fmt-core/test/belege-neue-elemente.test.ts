import { describe, expect, it } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..', '..');
const DIR = path.join(ROOT, 'data', 'fmt4', 'methoden');

interface Methode {
  kennung: string;
  provenienz?: { quelle?: string };
  evidenz: Array<{ grad: string; evidenzBezug?: string; befund: string; quelle: string; geltung: string; fmt3?: { review?: string } }>;
  quellen: Array<{ titel: string; url?: string }>;
}
const SYNTHETISCH = /^Synthetic German Lesson Plan/;

const neue = fs
  .readdirSync(DIR)
  .filter((f) => f.endsWith('.json'))
  .map((f) => JSON.parse(fs.readFileSync(path.join(DIR, f), 'utf8')) as Methode)
  // WLO-Auswertung vom 25.12.2026: echtes Material zeigt ebenfalls nur den Bedarf, deshalb gilt dieselbe Regel.
  .filter((m) => m.quellen.some((q) => SYNTHETISCH.test(q.titel)) || m.provenienz?.quelle === 'ki_wlo_auswertung');

const ansaetze = (
  JSON.parse(fs.readFileSync(path.join(ROOT, 'data', 'fmt4', 'ansatzregister.json'), 'utf8')) as { ansaetze: Array<{ id: string; quelle?: string }> }
).ansaetze.filter((a) => /Anlass: (Synthetische|WLO-Auswertung|Messung)/.test(a.quelle ?? ''));

const muster = (
  JSON.parse(fs.readFileSync(path.join(ROOT, 'data', 'fmt4', 'ablaufmuster.json'), 'utf8')) as {
    muster: Array<{ id: string; kette_2_1?: string; quelle?: string }>;
  }
).muster;
const ketten = JSON.parse(fs.readFileSync(path.join(ROOT, 'data', 'ketten.json'), 'utf8')) as Array<{ id: string; quelle?: string }>;
const NEUE_MUSTER = ['application_consolidation_transfer', 'comparison_individual_check', 'diagnosis_follow_up', 'consolidate_before_practice', 'under_three_group_time'];

/**
 * Synthetic lesson plans show a need, not a use. Since 2026-12-25 (Jan) an element may enter the catalogue without a
 * source of its own, but then it must say so: a method carries no finding (the app shows "keine Evidenz erfasst"), an
 * approach or pattern starts its source with "Fachquelle fehlt".
 */
const belegtOderOffen = (quelle: string) => /\b(19|20)\d\d\b/.test(quelle.split(/Anlass: (?:Synthetische|WLO-Auswertung|Messung)/)[0]) || quelle.startsWith('Fachquelle fehlt');

describe('Belege für Elemente aus synthetischen Unterrichtsplanungen', () => {
  it('findet die Elemente', () => {
    expect(neue.length).toBeGreaterThan(0);
    expect(ansaetze.length).toBeGreaterThan(0);
  });

  it.each(neue.map((m) => [m.kennung, m] as const))('%s: eigene Quelle mit eingeordnetem Befund oder erkennbar ohne Beleg', (_k, m) => {
    const eigene = m.quellen.filter((q) => !SYNTHETISCH.test(q.titel));
    if (!eigene.length) {
      expect(m.evidenz).toEqual([]);
      return;
    }
    for (const q of eigene) expect(q.url).toMatch(/^https:\/\//);
    expect(m.evidenz.length).toBeGreaterThan(0);
    for (const e of m.evidenz) {
      expect(e.evidenzBezug).toBeTruthy();
      expect(e.geltung).toBeTruthy();
      expect(e.fmt3?.review).toBe('unreviewed');
    }
  });

  it.each(ansaetze.map((a) => [a.id, a.quelle ?? ''] as const))('%s: Fachquelle vor dem Anlass oder als fehlend benannt', (_id, quelle) => {
    expect(belegtOderOffen(quelle), quelle).toBe(true);
  });

  it.each(NEUE_MUSTER)('sequence.%s: Fachquelle, gleichlautend an Muster und Kette', (id) => {
    const m = muster.find((x) => x.id === `sequence.${id}`);
    expect(belegtOderOffen(m?.quelle ?? ''), m?.quelle).toBe(true);
    expect(ketten.find((k) => k.id === m?.kette_2_1)?.quelle).toBe(m?.quelle);
  });
});
