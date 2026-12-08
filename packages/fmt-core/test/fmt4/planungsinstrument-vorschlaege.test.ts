/**
 * FMT 4.1, K41-001 (Review PR 1): Zuordnungen zu OEH didacticPlanningTools, die keine eindeutigen Datenfehler sind,
 * stehen als Vorschlag in einer Freigabeliste und wirken nicht, bevor Jan freigibt.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, it, expect } from 'vitest';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..', '..', '..');
const readJson = (rel: string) => JSON.parse(fs.readFileSync(path.join(ROOT, rel), 'utf8'));
const PRAEFIX = 'http://w3id.org/openeduhub/vocabs/didacticPlanningTools/';
const FACETTE = 'classification.oeh_planning_tool';

const konzepte = new Set<string>();
const walk = (n: any) => {
  konzepte.add(n.id);
  for (const c of n.narrower ?? []) walk(c);
};
for (const n of readJson('data/crosswalk/oeh-didacticPlanningTools.json').hasTopConcept) walk(n);
const profil = (kennung: string) => readJson(`data/fmt4/methoden/${kennung}.json`);

describe('Freigabeliste Planungsinstrument (K41-001)', () => {
  const liste = readJson('data/fmt4/freigabe/planungsinstrument-vorschlaege.json');

  it('nennt die zurückgenommenen Abbildungen und die namensgleichen Kandidaten, keiner ist freigegeben', () => {
    const paare = liste.eintraege.map((e: any) => `${e.kennung}|${e.wert.replace(PRAEFIX, '')}`).sort();
    expect(paare).toEqual(
      [
        'kooperatives-skript|34',
        'numbered-heads-together|34',
        'team-based-learning|34',
        'numbered-heads-together|21-2',
        'kooperatives-skript|18-3',
        'station-rotation-blended|311-4',
        'siebensprung-pbl|33-1',
        'mastery-learning-bloom|37-1',
        'eduscrum|35-4',
        'gradual-release|31-4',
        'rosenshine-daily-review|31-5',
        'microlearning-spaced|37-5',
        'case-based-learning|33-4'
      ].sort()
    );
    expect(liste.anzahl).toBe(liste.eintraege.length);
    for (const e of liste.eintraege) {
      expect(e.facette).toBe(FACETTE);
      expect(e.freigegeben).toBeNull();
      expect(konzepte.has(e.wert), e.wert).toBe(true);
      expect(e.begruendung, e.kennung).toBeTruthy();
    }
  });

  it('kein Vorschlag wirkt schon: die Profile tragen ihn nicht und K41-001 bildet ihn nicht ab', () => {
    for (const e of liste.eintraege) {
      const p = profil(e.kennung);
      const aktiv = (p.aussagen ?? []).filter((a: any) => a.facette === FACETTE && a.wert === e.wert);
      expect(aktiv, `${e.kennung} ${e.wert}`).toEqual([]);
      const k = (p.provenienz?.korrekturen_4_0 ?? []).find((x: any) => x.id === 'K41-001');
      if (k) expect(k.nachher, e.kennung).not.toContain(e.wert);
    }
  });
});
