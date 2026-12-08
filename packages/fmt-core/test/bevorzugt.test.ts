import { describe, it, expect } from 'vitest';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadFmtData } from '../src/load-data.js';
import { createMatcher, createValidator, suchkern } from '../src/index.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..', '..');

/** Musterszenarien 2026-12-03, M1: eine Rangfolge von außen (z. B. FMT 3.0 nach Lernhandlung) ordnet gleich geeignete Methoden. */
describe('bevorzugt: Methoden einer äußeren Rangfolge stehen bei gleicher Eignung vorn', () => {
  const D = loadFmtData(path.join(ROOT, 'data'));
  const M = createMatcher(D, createValidator(D));
  const anfrage = { text: 'Biologie Klasse 8: Fotosynthese verstehen', modus: 'ablauf' as const, bildungsstufe: 'sek1', zeitMin: 45, gruppe: 26 };
  const ids = (r: ReturnType<typeof M.zuordnen>) => (r.modus === 'ablauf' ? (r.schritte || []).map((s) => s.baustein) : []);

  it('eine Alternative aus Variante 1 wird mit bevorzugt zur ersten Wahl', () => {
    const a = ids(M.zuordnen(anfrage));
    const b = ids(M.zuordnen({ ...anfrage, variante: 1 }));
    const k = a.findIndex((x, i) => b[i] && b[i] !== x);
    expect(k).toBeGreaterThanOrEqual(0);
    const c = ids(M.zuordnen({ ...anfrage, bevorzugt: [b[k]] }));
    expect(c).toContain(b[k]);
  });

  it('ohne bevorzugt bleibt alles gleich; unbekannte Kennungen sind kein Fehler', () => {
    expect(ids(M.zuordnen({ ...anfrage, bevorzugt: ['gibt-es-nicht'] }))).toEqual(ids(M.zuordnen(anfrage)));
  });

  it('bevorzugtAusSuche nimmt nur Methoden mit passender Lernhandlung, in der Reihenfolge der Antwort', () => {
    const antwort = {
      liste: [
        { variant_id: 'a:1', achsen: { zielpassung: 'offen' }, rang: { vorlaeufig_erfuellte_pflichten_negativ: -1 } },
        { variant_id: 'b', achsen: { zielpassung: 'offen' }, rang: { vorlaeufig_erfuellte_pflichten_negativ: 0 } },
        { variant_id: 'c', achsen: { zielpassung: 'erfüllt' }, rang: {} },
        { variant_id: 'a:2', achsen: { zielpassung: 'erfüllt' }, rang: {} }
      ]
    };
    expect(suchkern.bevorzugtAusSuche(antwort)).toEqual(['a', 'c']);
    expect(suchkern.bevorzugtAusSuche({ ergebnis: 'rueckfrage' })).toEqual([]);
  });
});

