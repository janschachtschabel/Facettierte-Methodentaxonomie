/**
 * Herkunftsvermerk je Aussage (Literaturprüfung 11.12.2026, Nachtrag): automatisch aus quelle und review, nie von Hand.
 */
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, it, expect } from 'vitest';
import { loadFmt4Data } from '../../src/fmt4/laden.js';
import { vermerk, vermerkId, HERKUNFT_GRUPPEN } from '../../src/fmt4/vermerk.js';

const DATA = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..', '..', '..', 'data');

describe('Herkunftsvermerk', () => {
  const v = (quelle: string | undefined, review?: string, extra: Record<string, unknown> = {}) =>
    vermerk('m', { facette: 'f', wert: 'w', quelle, review, ...extra });

  it('ordnet die Herkunftsgruppen zu', () => {
    expect(v('fmt2.1', 'entwurf')).toMatchObject({ herkunft: 'ki-ersterfassung', art: 'ki' });
    expect(v('fmt2.1', 'kuratiert')).toMatchObject({ herkunft: 'kuratiert', art: 'person' });
    expect(v('fmt3:ki_kuration_merkmale', 'unreviewed')).toMatchObject({ herkunft: 'ki-vorschlag', art: 'ki' });
    expect(v('fmt3:typisierung_3.2.9', 'freigegeben')).toMatchObject({ herkunft: 'typisierung', art: 'kuration' });
    expect(v('fmt3:vorschlag:2.3-handlungsart', 'freigegeben')).toMatchObject({ herkunft: 'durchsicht', art: 'kuration' });
    expect(v('freigabe:K41-FN021', 'freigegeben')).toMatchObject({ herkunft: 'freigabeliste', art: 'kuration' });
    expect(v('regel:e3-e8', 'aus_code_uebernommen')).toMatchObject({ herkunft: 'regel', art: 'regel' });
    expect(v('entscheidung:claude-2026-12-11', 'unreviewed')).toMatchObject({ herkunft: 'claude-entscheidung', art: 'kuration' });
    expect(v('fmt3:typisierung_3.2.9', 'freigegeben', { entschieden_von: 'claude' })).toMatchObject({ herkunft: 'claude-entscheidung' });
    expect(v('etwas-neues', 'unreviewed')).toMatchObject({ herkunft: 'unbekannt', art: 'unbekannt' });
    expect(v(undefined)).toMatchObject({ herkunft: 'unbekannt' });
  });

  it('beleg nur bei echter Fundstelle', () => {
    expect(v('fmt2.1', 'entwurf').beleg).toBe(false);
    expect(v('fmt3:typisierung', 'freigegeben', { beleg: 'Lehrbuch S. 12' }).beleg).toBe(true);
  });

  it('ID ist stabil und hängt an Methode, Facette und Wert', () => {
    expect(vermerkId('a', 'f', 'w')).toBe(vermerkId('a', 'f', 'w'));
    expect(vermerkId('a', 'f', 'w')).not.toBe(vermerkId('b', 'f', 'w'));
    expect(vermerkId('a', 'f', { x: 1 })).toMatch(/^[0-9a-f]{10}$/);
  });

  it('jede Aussage des Katalogs hat eine bekannte Herkunft; IDs je Methode eindeutig', () => {
    const d = loadFmt4Data(DATA);
    const unbekannt = d.methoden.flatMap((p) => p.aussagen.filter((a) => vermerk(p.kennung, a).herkunft === 'unbekannt').map((a) => `${p.kennung}:${a.quelle}`));
    expect(unbekannt).toEqual([]);
    for (const p of d.methoden) {
      const ids = p.aussagen.map((a) => vermerk(p.kennung, a).id);
      expect(new Set(ids).size, p.kennung).toBe(ids.length);
    }
    expect(Object.keys(HERKUNFT_GRUPPEN)).toHaveLength(9);
  });
});
