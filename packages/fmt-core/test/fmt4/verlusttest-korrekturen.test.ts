/**
 * Verlusttest (scripts/fmt4/verlusttest.mjs): a documented correction takes only the corrected facet out of the
 * round trip. Where several facets share one FMT 2.1 field, the values of the other facets stay in the comparison.
 */
import { describe, it, expect } from 'vitest';
import { korrigierteFelder } from '../../../../scripts/fmt4/verlusttest.mjs';

const aktiv = (facette: string, wert: string) => ({ facette, wert, stand: 'aktiv' });
const profil = (aussagen: object[], korrektur: object) => ({
  kennung: 'test',
  aussagen,
  provenienz: { korrekturen_4_0: [{ id: 'K-T', angewendet: '2026-12-07', ...korrektur }] }
});

describe('Verlusttest: dokumentierte Korrekturen', () => {
  it('ein Feld, das es im Ausgangsstand noch nicht gab (4.1), vergleicht „vorher“ nicht mit dem Ausgang', () => {
    const p = profil([aktiv('selection.excluded_occasion', 'gefahrstoff-ungeschuetzt'), aktiv('selection.excluded_occasion', 'rechnerraum')], {
      facette: 'selection.excluded_occasion',
      vorher: ['gefahrstoff-ungeschuetzt'],
      nachher: ['gefahrstoff-ungeschuetzt', 'rechnerraum']
    });
    const alt: Record<string, unknown> = {};
    const neu: Record<string, unknown> = { anlassUnpassend: ['gefahrstoff-ungeschuetzt', 'rechnerraum'] };
    expect(korrigierteFelder(p, alt, neu)).toEqual([]);
    expect(neu.anlassUnpassend).toBeUndefined();
  });

  it('nimmt bei einem geteilten Feld nur die Werte der korrigierten Facette aus', () => {
    const p = profil([aktiv('feedback.source', 'fb-lehrkraft'), aktiv('feedback.timing', 'unmittelbar')], {
      facette: 'feedback.source',
      vorher: ['peer'],
      nachher: ['fb-lehrkraft']
    });
    const alt: Record<string, unknown> = { feedback: ['peer', 'unmittelbar'] };
    const neu: Record<string, unknown> = { feedback: ['fb-lehrkraft', 'unmittelbar'] };
    expect(korrigierteFelder(p, alt, neu)).toEqual([]);
    expect(alt.feedback).toEqual(['unmittelbar']);
    expect(neu.feedback).toEqual(['unmittelbar']);
  });

  it('lässt einen Verlust bei einer anderen Facette desselben Felds sichtbar', () => {
    const p = profil([aktiv('feedback.source', 'fb-lehrkraft')], {
      facette: 'feedback.source',
      vorher: ['peer'],
      nachher: ['fb-lehrkraft']
    });
    const alt: Record<string, unknown> = { feedback: ['peer', 'unmittelbar'] };
    const neu: Record<string, unknown> = { feedback: ['fb-lehrkraft'] };
    expect(korrigierteFelder(p, alt, neu)).toEqual([]);
    expect(alt.feedback).toEqual(['unmittelbar']);
    expect(neu.feedback ?? []).toEqual([]);
  });

  it('bricht mit klarer Meldung ab, wenn „vorher“ nicht alle Werte der Facette im geteilten Feld nennt', () => {
    const p = profil([aktiv('feedback.source', 'fb-lehrkraft')], {
      facette: 'feedback.source',
      vorher: ['peer'],
      nachher: ['fb-lehrkraft']
    });
    const fehl = korrigierteFelder(p, { feedback: ['peer', 'selbstkontrolle'] }, { feedback: ['fb-lehrkraft'] });
    expect(fehl).toHaveLength(1);
    expect(fehl[0]).toMatch(/geteiltes Feld feedback/);
    expect(fehl[0]).toMatch(/selbstkontrolle/);
  });

  it('nimmt ein ungeteiltes Feld weiter ganz aus', () => {
    const uri = 'http://w3id.org/openeduhub/vocabs/didacticPlanningTools/36';
    const p = profil([aktiv('classification.oeh_planning_tool', uri)], {
      facette: 'classification.oeh_planning_tool',
      vorher: ['handlungsorientiert', 'projekt'],
      nachher: [uri]
    });
    const alt: Record<string, unknown> = { kategorie: ['handlungsorientiert', 'projekt'] };
    const neu: Record<string, unknown> = { kategorie: [uri] };
    expect(korrigierteFelder(p, alt, neu)).toEqual([]);
    expect(alt).toEqual({});
    expect(neu).toEqual({});
  });
});
