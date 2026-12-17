import { describe, it, expect } from 'vitest';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadCatalogStore } from '../src/catalog-store.js';
import { buildScenarioPlanZeroLlm } from '../src/llm/briefings.js';

/** Stundenmerkmale (Kettenfix 2026-12-17): der Plan reicht sie an die Kettenwahl durch und nennt die tragenden Werte. */
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..', '..');
const store = loadCatalogStore(path.join(ROOT, 'dist-data'));
store.e5 = null;

describe('Plan mit Stundenmerkmalen', () => {
  it('wählt den Ablauf aus den Merkmalen und nennt sie als Annahme', async () => {
    const plan: any = await buildScenarioPlanZeroLlm(store, {
      text: 'Mathematik, Klasse 7, 45 Minuten. Thema: Bruchrechnung.',
      umfang: 'kompakt',
      ausgangspunkt: 'lernstand',
      stundenfunktion: 'diagnose',
      sozialform: 'einzeln',
      arbeitsgegenstand: 'aufgaben'
    } as any);
    const texte = JSON.stringify(plan);
    expect(texte).toMatch(/aus den Stundenmerkmalen gewählt/);
    expect(texte).toMatch(/Diagnostizieren/i);
  });

  it('lehnt einen unbekannten Wert ab', async () => {
    await expect(
      buildScenarioPlanZeroLlm(store, { text: 'Mathematik, Klasse 7, 45 Minuten.', umfang: 'kompakt', sozialform: 'mondbasis' } as any)
    ).rejects.toThrow(/sozialform/);
  });
});
