/** Die Vorschau im Baukasten nutzt dieselbe Sofort-Ausarbeitung wie API und MCP (gestaltePhase im Kern). */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { gestaltePhase, phasenVorlage, type Baustein, type CatalogBundle } from '@fmt/core';
import { describe, expect, it } from 'vitest';
import { buildDefaultThematicRows, buildScenarioRows, mitAktuellemMaterial, STANDARD_LEARNER_GROUPS } from '../src/planner/scenarioModel.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..', '..');
const bundle = JSON.parse(fs.readFileSync(path.join(ROOT, 'dist-data', 'catalog.bundle.json'), 'utf8')) as CatalogBundle;
const blocks = new Map<string, Baustein>(bundle.bausteine.map((b) => [b.kennung, b]));
const arrangement = {
  typ: 'Arrangement',
  name: 'Test',
  ablauf: { typ: 'Sequenz', teile: [{ typ: 'Einsatz', baustein: 'partnerpuzzle', dauerMin: 30 }] }
} as unknown as Parameters<typeof buildScenarioRows>[0];

describe('Sofort-Ausarbeitung im Baukasten', () => {
  const rows = buildScenarioRows(arrangement, bundle, blocks, (_s, c) => c, STANDARD_LEARNER_GROUPS, {}, {}, '', {}, [], 'Fotosynthese');
  it('gibt je Phase den Text des Kerns aus, bezogen auf das Thema', () => {
    const [zeile] = buildDefaultThematicRows(rows, [], 'Biologie', 'Fotosynthese');
    const kern = gestaltePhase(blocks.get('partnerpuzzle')!, { thema: 'Fotosynthese', dauerMin: 30 }, phasenVorlage(bundle, 'partnerpuzzle'));
    expect(kern.ausSchritttexten).toBe(true);
    expect(zeile.methodProcedure).toBe(kern.methodProcedure);
    expect(zeile.teacherAction).toBe(kern.teacherAction);
    expect(zeile.learnerAction).toBe(kern.learnerAction);
    expect(zeile.materialsAndOer).toBe(kern.material);
  });
  it('zeigt dieselben Tätigkeiten schon in der Plantabelle', () => {
    const kern = gestaltePhase(blocks.get('partnerpuzzle')!, { thema: 'Fotosynthese', dauerMin: 30 }, phasenVorlage(bundle, 'partnerpuzzle'));
    expect(rows[0].teacherRole).toBe(kern.teacherAction);
    expect(rows[0].learnerRole).toBe(kern.learnerAction);
  });
  it('nennt zugeordnetes Material in Plantabelle und Ausarbeitung bei der Lehrkraft', () => {
    const oer = { [rows[0].key]: [{ id: '1', title: 'Blatt und Licht', wwwurl: 'https://example.org/1' }] } as unknown as Parameters<typeof buildScenarioRows>[6];
    const mit = buildScenarioRows(arrangement, bundle, blocks, (_s, c) => c, STANDARD_LEARNER_GROUPS, {}, oer, '', {}, [], 'Fotosynthese');
    const text = `${rows[0].teacherRole} Setzt dafür „Blatt und Licht“ ein.`;
    expect(mit[0].teacherRole).toBe(text);
    expect(buildDefaultThematicRows(mit, [], 'Biologie', 'Fotosynthese')[0].teacherAction).toBe(text);
  });
  it('nennt nach dem Tauschen auch in gespeicherten Zeilen das neue Material', () => {
    const mit = (title: string) => buildScenarioRows(arrangement, bundle, blocks, (_s, c) => c, STANDARD_LEARNER_GROUPS, {}, { [rows[0].key]: [{ id: title, title, wwwurl: `https://example.org/${title}` }] } as never, '', {}, [], 'Fotosynthese');
    const gespeichert = buildDefaultThematicRows(mit('Alt'), [], '', 'Fotosynthese');
    const [zeile] = mitAktuellemMaterial(gespeichert, mit('Neu'));
    expect(zeile.teacherAction).toMatch(/Setzt dafür „Neu“ ein\.$/);
    expect(zeile.teacherAction).not.toContain('„Alt“');
  });
  it('kommt mit einer Methode ohne Katalogeintrag zurecht', () => {
    const [zeile] = buildDefaultThematicRows([{ ...rows[0], block: undefined, vorlage: undefined }], [], '', '');
    expect(zeile.teacherAction).toContain('Leitet');
  });
});
