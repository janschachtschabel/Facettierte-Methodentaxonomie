/**
 * Reine Vergleichsfunktionen des Messskripts scripts/fmt4/vergleich-engines.mts (Ablösung von data/fmt3, PR 3):
 * Bild einer Methode, Abweichungen zweier Aufnahmen, Kennzahlen K1–K6.
 */
import { describe, it, expect } from 'vitest';
import { kennzahlen, methodeBild, vergleiche, type Aufnahme } from '../../src/suchkern/vergleich.js';
import type { Methode3 } from '../../src/suchkern/typen.js';

const methode = (x: Partial<Methode3> = {}): Methode3 => ({
  kennung: 'm',
  name: 'M',
  alternativnamen: [],
  kurzbeschreibung: '',
  status_2_1: 'kuratiert',
  suchfaehig: 'nein',
  korrekturen: [],
  zusammenfuehrung: null,
  merkmale: [],
  vorschlaege_2_2: null,
  evidenz: [],
  operativ: [],
  kuration_offen: [],
  ...x
});

const treffer = (...ids: string[]) => ({ ergebnis: 'treffer', liste: ids.map((variant_id) => ({ variant_id, status: 'passt', klasse: 'a', rang: { r: 1 } })) });
const aufnahme = (faelle: Aufnahme['faelle'], methoden: Aufnahme['methoden'] = {}): Aufnahme => ({ stand: 't', methoden, faelle });

describe('methodeBild', () => {
  it('Quelle und Hinweis gehören nicht ins Bild', () => {
    const a = { merkmal: 'F18', wert: 'paar', rolle: 'angebot' as const, review: 'unreviewed' as const, status: 'migriert' as const, quelle: 'x' };
    const b1 = methodeBild(methode({ merkmale: [a] }));
    const b2 = methodeBild(methode({ merkmale: [{ ...a, quelle: 'y', hinweis: 'anders' }] }));
    expect(b1).toEqual(b2);
    expect(b1.merkmale).toEqual(['F18|angebot|uebernommen|"paar"']);
  });

  it('F03 als Vorschlag mit ki_bestaetigt: Statusklasse vorlaeufig, Suchstand vorlaeufig', () => {
    const b = methodeBild(
      methode({ merkmale: [{ merkmal: 'F03', wert: 'act.explain', rolle: 'angebot', review: 'unreviewed', status: 'vorschlag', quelle: 'q', ki_bestaetigt: 'k' }] })
    );
    expect(b.merkmale).toEqual(['F03|angebot|vorlaeufig|"act.explain"']);
    expect(b.suchstand).toBe('vorlaeufig');
  });

  it('Statusklassen: Setzung, Vorschlag, vorläufig (KI geprüft), übernommen', () => {
    const s = (status: Methode3['merkmale'][number]['status']) =>
      methodeBild(methode({ merkmale: [{ merkmal: 'F30', wert: 'w', rolle: 'angebot', review: 'unreviewed', status, quelle: 'q' }] })).merkmale[0].split('|')[2];
    expect([s('setzung (Pilot)'), s('vorschlag'), s('ki_geprueft'), s('migriert'), s('korrigiert'), s('abgeleitet')]).toEqual([
      'setzung',
      'vorschlag',
      'vorlaeufig',
      'uebernommen',
      'uebernommen',
      'uebernommen'
    ]);
  });

  it('Werte kanonisch (Schlüssel sortiert), Varianten mit Handlungen, Fakten und Bedingungen', () => {
    const b = methodeBild(
      methode({
        merkmale: [{ merkmal: 'F17', wert: { modus: 'm', bereich: 'b' }, rolle: 'angebot', review: 'unreviewed', status: 'migriert', quelle: 'q' }],
        operativ: [
          {
            variant_id: 'm',
            pattern_id: 'm',
            granularity: 'activity',
            source_refs: ['a'],
            label: 'M',
            facts: [
              { key: 'actions', value: [{ actor: 'learners', action: 'act.b', object: 'o' }, { actor: 'learners', action: 'act.a', object: 'o' }], scope: {}, state: 'known', review: 'unreviewed', source_refs: ['x'], coverage: 'complete' },
              { key: 'grouping', value: ['paar'], scope: {}, state: 'known', review: 'unreviewed', source_refs: ['y'], coverage: 'complete' }
            ],
            requirements: [{ id: 'm:zeit', key: 'available_time_seconds', operator: 'ge', expected: 600, force: 'hard', scope: {}, subject: 'context', source_refs: [] }],
            coverage: { key: 'scope_complete', value: true, scope: {}, state: 'known', review: 'unreviewed', source_refs: [], coverage: 'complete' }
          }
        ]
      }),
      { kennung: 'm', name: 'M', klasse: 'klasse.methode', zwecke: ['zweck.a'], zweck_quelle: 'x', zweck_gruende: {}, ebene: 'ebene.stunde', dauer_typisch_min: null, ansatz: null, pattern: false, probleme: [], review: 'unreviewed', status: 'ki_vorschlag' }
    );
    expect(b.merkmale).toEqual(['F17|angebot|uebernommen|{"bereich":"b","modus":"m"}']);
    expect(b.varianten).toEqual({ m: { handlungen: ['act.a', 'act.b'], fakten: { grouping: ['paar'] }, bedingungen: ['available_time_seconds ge 600'] } });
    expect(b.typisierung).toEqual({ klasse: 'klasse.methode', zwecke: ['zweck.a'], ebene: 'ebene.stunde' });
    expect(methodeBild(methode()).typisierung).toBeNull();
  });
});

describe('vergleiche', () => {
  it('gleiche Aufnahmen: keine Abweichung', () => {
    const a = aufnahme({ f1: { gruppe: 'suche30', antwort: treffer('x', 'y') } }, { m: methodeBild(methode()) });
    expect(vergleiche(a, structuredClone(a))).toEqual([]);
  });

  it('geänderter Rang zweier Treffer: eine Abweichung, Reihenfolge geändert, nichts weg oder neu', () => {
    const abw = vergleiche(aufnahme({ f1: { gruppe: 'suche30', antwort: treffer('x', 'y') } }), aufnahme({ f1: { gruppe: 'suche30', antwort: treffer('y', 'x') } }));
    expect(abw).toHaveLength(1);
    expect(abw[0]).toMatchObject({ art: 'fall', id: 'f1', gruppe: 'suche30', trefferliste: { weg: [], neu: [], reihenfolge: true } });
    expect(abw[0].pfad).toBe('liste[0].variant_id');
  });

  it('fehlender Treffer: weg nennt ihn', () => {
    const abw = vergleiche(aufnahme({ f1: { gruppe: 'suche32', antwort: treffer('x', 'y') } }), aufnahme({ f1: { gruppe: 'suche32', antwort: treffer('y') } }));
    expect(abw).toHaveLength(1);
    expect(abw[0].trefferliste).toEqual({ weg: ['x'], neu: [], reihenfolge: false });
  });

  it('Prüf-Fälle ohne Trefferliste; Methoden je Teil des Bilds', () => {
    const m1 = methodeBild(methode());
    const m2 = { ...m1, suchstand: 'pilot' };
    const abw = vergleiche(
      aufnahme({ a: { gruppe: 'auftrag', antwort: { ok: 1 } } }, { m: m1 }),
      aufnahme({ a: { gruppe: 'auftrag', antwort: { ok: 2 } } }, { m: m2 })
    );
    expect(abw).toEqual([
      { art: 'methode', id: 'm', pfad: 'suchstand', alt: 'nein', neu: 'pilot' },
      { art: 'fall', id: 'a', gruppe: 'auftrag', pfad: 'ok', alt: 1, neu: 2 }
    ]);
  });

  it('Methode oder Fall nur auf einer Seite: Abweichung mit leerem Pfad', () => {
    const m = methodeBild(methode());
    const abw = vergleiche(aufnahme({}, { m }), aufnahme({}, {}));
    expect(abw).toEqual([{ art: 'methode', id: 'm', pfad: '', alt: m, neu: undefined }]);
  });
});

describe('kennzahlen', () => {
  it('K1–K6 aus den Abweichungen', () => {
    const m = methodeBild(methode());
    const alt = aufnahme(
      {
        s1: { gruppe: 'suche30', antwort: treffer('x', 'y') },
        s2: { gruppe: 'suche32', antwort: treffer('x') },
        p1: { gruppe: 'ablauf', antwort: { ok: 1 } }
      },
      { a: m, b: m, c: m }
    );
    const neu = aufnahme(
      {
        s1: { gruppe: 'suche30', antwort: treffer('y', 'x') },
        s2: { gruppe: 'suche32', antwort: { ...treffer('x'), liste: [{ variant_id: 'x', status: 'offen', klasse: 'a', rang: { r: 1 } }] } },
        p1: { gruppe: 'ablauf', antwort: { ok: 2 } }
      },
      {
        a: { ...m, suchstand: 'pilot' },
        b: { ...m, typisierung: { klasse: 'k', zwecke: [], ebene: 'e' } },
        c: { ...m, varianten: { c: { handlungen: ['act.x'], fakten: {}, bedingungen: [] } } }
      }
    );
    expect(kennzahlen(vergleiche(alt, neu), alt, neu)).toEqual({ K1: 1, K2: 1, K3: 1, K4: 1, K5: 1, K6: 1 });
  });
});
