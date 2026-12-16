import { describe, it, expect } from 'vitest';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadFmtData } from '../../src/load-data.js';
import { createMatcher, createValidator } from '../../src/index.js';
import type { ArrangementNode, MatchResult } from '../../src/types.js';
import { THEMEN, szenarioText } from '../golden-szenarien.js';
import { QUALITAETSFAELLE } from '../qualitaet/faelle.js';
import { REIHE2 } from '../qualitaet/faelle-reihe2.js';
import { REIHE3 } from '../qualitaet/faelle-reihe3.js';
import { REIHE4 } from '../qualitaet/faelle-reihe4.js';
import { REIHE5 } from '../qualitaet/faelle-reihe5.js';

/**
 * Decision 3 (Jan, 2026-12-07): the budget clamp shortens a method at most to its minimum duration and otherwise picks
 * another one; this holds for every plan.
 */
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..', '..', '..');
const D = loadFmtData(path.join(ROOT, 'data'));
const M = createMatcher(D, createValidator(D));
const byId = new Map(D.bausteine.map((b) => [b.kennung, b]));

/** Every timed use of a method in a plan: Einsatz (with slot fillings) and Wiederkehr. */
function zeitEinsaetze(node: ArrangementNode | undefined, out: Array<{ baustein: string; dauerMin: number }> = []) {
  if (!node) return out;
  if (node.typ === 'Einsatz') {
    if (typeof node.dauerMin === 'number') out.push({ baustein: node.baustein, dauerMin: node.dauerMin });
    (node.belegung || []).forEach((x) => zeitEinsaetze(x.inhalt, out));
  } else if (node.typ === 'Wiederkehr') {
    if (typeof node.dauerMin === 'number') out.push({ baustein: node.baustein, dauerMin: node.dauerMin });
  } else if (node.typ === 'Sequenz') {
    node.teile.forEach((t) => zeitEinsaetze(t, out));
  } else if (node.typ === 'Parallel') {
    zeitEinsaetze(node.haupt, out);
    node.begleitend.forEach((t) => zeitEinsaetze(t, out));
  } else if (node.typ === 'Alternative') {
    node.optionen.forEach((t) => zeitEinsaetze(t, out));
  }
  return out;
}

function unterMindestdauer(r: MatchResult): string[] {
  if (r.modus !== 'ablauf' || !r.arrangement) return [];
  return zeitEinsaetze(r.arrangement.ablauf)
    .filter((e) => e.dauerMin < (byId.get(e.baustein)?.dauerMin ?? 0))
    .map((e) => `${e.baustein} ${e.dauerMin} < ${byId.get(e.baustein)!.dauerMin} min`);
}

describe('Entscheidung 3: keine Methode unter ihrer Mindestdauer', () => {
  it('keine Methode unter ihrer Mindestdauer', { timeout: 60000 }, () => {
    const befunde: string[] = [];
    for (const zeit of [45, 90]) {
      for (const [f, t] of THEMEN) {
        const text = szenarioText(f, t, zeit);
        const u = unterMindestdauer(M.zuordnen({ text }));
        if (u.length) befunde.push(`${text}: ${u.join(', ')}`);
      }
    }
    for (const fall of [...QUALITAETSFAELLE, ...REIHE2, ...REIHE3, ...REIHE4, ...REIHE5]) {
      const u = unterMindestdauer(M.zuordnen({ text: fall.text, ...fall.anfrage }));
      if (u.length) befunde.push(`${fall.id}: ${u.join(', ')}`);
    }
    expect(befunde).toEqual([]);
  });

  it('s2-bio-genetik-digital: VBE nicht unter 20 min', () => {
    const r = M.zuordnen({
      text: 'Proteinbiosynthese: Transkription und Translation',
      fachbereich: 'nawi-technik',
      bildungsstufe: 'sek2',
      zeitMin: 45,
      gruppe: 22,
      raum: 'digital',
      raumzeit: ['distanz', 'synchron'],
      zielart: 'konzepte'
    });
    expect(r.modus).toBe('ablauf');
    expect(unterMindestdauer(r)).toEqual([]);
  });

  it('der Zeitgrund eines offenen Schritts nennt keine Restminuten und behauptet nicht „jede Methode“', () => {
    // Experimentieren in 25 min: the opening x1 stays open because the time is taken by the minimum durations of the rest.
    // (Konzeptaufbau in 25 min fits since the short enactive material work joined the catalogue, 2026-12-16.)
    const r = M.zuordnen({ zieltyp: 'experiment', zeitMin: 25 });
    const grund = (r.offenGruende || []).find((o) => o.schritt === 'x1')?.grund ?? '';
    expect(grund).toMatch(/^Zeit reicht nicht/);
    expect(grund).toMatch(/Mindestdauer/);
    expect(grund).not.toMatch(/\d+ min/);
    expect(grund).not.toMatch(/jede Methode/i);
  });
});
