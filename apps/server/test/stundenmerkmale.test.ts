import { describe, it, expect } from 'vitest';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadCatalogStore } from '../src/catalog-store.js';
import { buildScenarioPlanZeroLlm } from '../src/llm/briefings.js';

/** Stundenmerkmale (Kettenfix 2026-12-17): der Plan reicht sie an die Kettenwahl durch und nennt die tragenden Werte. */
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..', '..');
const store = loadCatalogStore(path.join(ROOT, 'dist-data'));
store.textmodell = null;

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

  it('der lokale Stundenleser füllt ungesetzte Merkmale über der Schwelle, und die Kettenwahl nutzt sie', async () => {
    const lesung = {
      ausgangspunkt: { wert: 'lernstand', p: 0.9 },
      stundenfunktion: { wert: 'diagnose', p: 0.8 },
      sozialform: { wert: 'einzeln', p: 0.7 },
      arbeitsgegenstand: { wert: 'aufgaben', p: 0.6 },
      vorlauf: { wert: 'selbstlernphase', p: 0.2 }
    };
    const gelesen: string[] = [];
    const s2 = loadCatalogStore(path.join(ROOT, 'dist-data'));
    s2.textmodell = null;
    s2.stundenleser = { modelId: 'test', koepfe: { ziele: [], klassen: {}, max_len: 8 }, lies: async (t) => (gelesen.push(t), lesung) };
    const plan: any = await buildScenarioPlanZeroLlm(s2, { text: 'Mathematik, Klasse 7, 45 Minuten. Thema: Bruchrechnung.', umfang: 'kompakt' } as any);
    expect(gelesen).toHaveLength(1);
    const texte = JSON.stringify(plan);
    expect(texte).toMatch(/aus den Stundenmerkmalen gewählt/);
    expect(texte).not.toMatch(/selbstlernphase/i);
  });

  it('der Stundenleser liest auch bei vorgegebener Kette, ändert sie nicht und überschreibt keine gesetzten Felder', async () => {
    const s3 = loadCatalogStore(path.join(ROOT, 'dist-data'));
    s3.textmodell = null;
    let n = 0;
    s3.stundenleser = { modelId: 'test', koepfe: { ziele: [], klassen: {}, max_len: 8 }, lies: async () => (n++, { sozialform: { wert: 'plenum', p: 0.99 } }) };
    // Until 2026-12-26 it did not read here; since the features also choose the methods, a stated chain needs them too.
    const plan: any = await buildScenarioPlanZeroLlm(s3, { text: 'Mathematik, Klasse 7, 45 Minuten.', umfang: 'voll', zieltyp: 'konzeptaufbau' } as any);
    expect(n).toBe(1);
    expect(plan.maschinenlesbar.arrangement.zieltyp).toBe('konzeptaufbau');
    const { textsignale } = await import('../src/llm/textsignale.js');
    const sig = await textsignale(s3, { text: 'Mathematik, Klasse 7.', gelesen: {}, gesetzt: { sozialform: 'einzeln' } });
    expect(sig.felder?.sozialform).toBeUndefined();
  });

  it('Zielart und Lernhandlung des Stundenlesers zählen wie angegebene (gemessene Fassung)', async () => {
    const s4 = loadCatalogStore(path.join(ROOT, 'dist-data'));
    s4.textmodell = null;
    s4.stundenleser = {
      modelId: 'test',
      koepfe: { ziele: [], klassen: {}, max_len: 8 },
      lies: async () => ({ handlung: { wert: 'act.create', p: 0.9 }, zielart: { wert: 'produktion', p: 0.9 }, vorlauf: { wert: 'keiner', p: 0.9 } })
    };
    const { textsignale } = await import('../src/llm/textsignale.js');
    const sig = await textsignale(s4, { text: 'Kunst, Klasse 6, 90 Minuten.', gelesen: {} });
    expect(sig.felder).toMatchObject({ handlung: 'act.create', zielart: 'produktion', vorlauf: 'keiner' });
    s4.stundenleser.lies = async () => ({ handlung: { wert: 'act.gibtsnicht', p: 0.9 } });
    expect((await textsignale(s4, { text: 'Kunst, Klasse 6.', gelesen: {} })).felder?.handlung).toBeUndefined();
  });
});
