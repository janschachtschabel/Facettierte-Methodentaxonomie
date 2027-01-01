import { describe, expect, it } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import type { CatalogBundle } from '@fmt/core';
import { importScenarioProjectJson } from '../src/planner/scenarioStorage.js';
import { createChainPreset } from './kettenVorlage.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..', '..');
const BUNDLE = JSON.parse(fs.readFileSync(path.join(ROOT, 'dist-data', 'catalog.bundle.json'), 'utf8')) as CatalogBundle;

describe('Code-Audit 1.1.2027: fremde Projektdateien', () => {
  it('Gruppen und Phasenzeilen aus der Datei haben nur Text, wo die Oberfläche Text zeigt', () => {
    const arr = createChainPreset(BUNDLE.ketten[0].id, BUNDLE);
    const res = importScenarioProjectJson(
      JSON.stringify({
        arrangement: arr,
        groups: [{ id: 'g1', label: { x: 1 }, profile: 5, focus: 'basis', active: true }, 'kaputt', null, { label: 'DaZ' }],
        thematicRows: [
          { key: 'step-0', orderLabel: '1', phaseLabel: 'Einstieg', durationMin: 10, methodId: 'a', methodName: 'A', methodProcedure: { x: 1 }, teacherAction: '', learnerAction: '', groupAdaptations: { g1: 3, g2: 'ok' }, materialsAndOer: '' },
          'kaputt',
          { key: 7 }
        ]
      })
    );
    expect(res.ok).toBe(true);
    if (!res.ok) return;
    const groups = res.project.groups!;
    expect(groups).toHaveLength(2);
    for (const g of groups) {
      expect(typeof g.id).toBe('string');
      expect(typeof g.label).toBe('string');
      expect(typeof g.profile).toBe('string');
    }
    expect(groups[1].label).toBe('DaZ');
    const rows = res.project.thematicRows!;
    expect(rows).toHaveLength(1);
    expect(rows[0].methodProcedure).toBe('');
    expect(rows[0].groupAdaptations).toEqual({ g2: 'ok' });
  });
});
