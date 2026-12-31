import { describe, it, expect, beforeEach } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import type { CatalogBundle } from '@fmt/core';
import { createChainPreset } from './kettenVorlage.js';
import {
  ACTIVE_PLANNER_DRAFT_KEY,
  bereinigeSozialformSchritt,
  importScenarioProjectJson,
  loadActivePlannerDraft
} from '../src/planner/scenarioStorage.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..', '..');
const BUNDLE = JSON.parse(fs.readFileSync(path.join(ROOT, 'dist-data', 'catalog.bundle.json'), 'utf8')) as CatalogBundle;
const roh = '{"__proto__": "plenum", "s1": "partner", "s2": "tanzen", "s3": 5, "constructor": "einzeln", "s4": "plenum"}';

describe('Sozialform je Phase bleibt im Entwurf (31.12.)', () => {
  beforeEach(() => window.sessionStorage.clear());

  it('behält nur bekannte Formen unter harmlosen Schlüsseln', () => {
    expect(bereinigeSozialformSchritt(JSON.parse(roh))).toEqual({ s1: 'partner', s4: 'plenum' });
    expect(bereinigeSozialformSchritt('partner')).toEqual({});
    expect(bereinigeSozialformSchritt(['partner'])).toEqual({});
  });

  it('der aktive Entwurf liest die Wahl bereinigt zurück', () => {
    const arrangement = createChainPreset(BUNDLE.ketten[0].id, BUNDLE);
    window.sessionStorage.setItem(
      ACTIVE_PLANNER_DRAFT_KEY,
      `{"arrangement": ${JSON.stringify(arrangement)}, "title": "", "fach": "", "thema": "", "scenarioText": "", "maxTechnik": "", "ohneInternet": false, "ohneKI": false, "groups": [], "updatedAt": "", "sozialformSchritt": ${roh}}`
    );
    expect(loadActivePlannerDraft()?.sozialformSchritt).toEqual({ s1: 'partner', s4: 'plenum' });
  });

  it('eine Projektdatei bringt die Wahl mit', () => {
    const arrangement = createChainPreset(BUNDLE.ketten[0].id, BUNDLE);
    const res = importScenarioProjectJson(`{"arrangement": ${JSON.stringify(arrangement)}, "sozialformSchritt": ${roh}}`);
    expect(res.ok).toBe(true);
    if (!res.ok) return;
    expect(res.project.sozialformSchritt).toEqual({ s1: 'partner', s4: 'plenum' });
  });
});
