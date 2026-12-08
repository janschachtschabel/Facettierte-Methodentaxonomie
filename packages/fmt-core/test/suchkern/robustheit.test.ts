import { describe, it, expect, beforeAll } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { ladeSuche } from '../../src/suchkern/suche-laden.js';
import { SuchkernEingabeFehler } from '../../src/suchkern/vertrag.js';
import { SuchkernKurationFehler, kurationAnwenden, type SuchkernAussage, type SuchkernSuche } from '../../src/suchkern/suche.js';
import { SuchkernDifferenzierungFehler, erstelleDifferenzierungspruefung } from '../../src/suchkern/differenzierung.js';
import { MAX_MELDUNG, zuTief } from '../../src/suchkern/pythonform.js';

// Befunde des unabhängigen Reviews der Pakete 1 bis 3 (W1 bis W4, K1, K4, K5): fremde Eingaben führen immer zu
// einem benannten Fehler, nie zu einem Absturz, einer langen Rechenzeit oder einer still umgedeuteten Aussage.

const HIER = path.dirname(fileURLToPath(import.meta.url));
const DATA = path.resolve(HIER, '..', '..', '..', '..', 'data');
const begriffe = (vid: string): string[] =>
  JSON.parse(fs.readFileSync(path.join(DATA, 'fmt4', 'vokabulare', `${vid}.json`), 'utf-8')).terms.map((t: { id: string }) => t.id);

const tief = (n: number): unknown => {
  let v: unknown = 1;
  for (let i = 0; i < n; i++) v = [v];
  return v;
};

let suche: SuchkernSuche;
beforeAll(() => {
  suche = ladeSuche(DATA);
});

describe('FMT 3.0 Robustheit: Suche', () => {
  it('zuTief erkennt die Schachtelung ohne Rekursion', () => {
    expect(zuTief(tief(32))).toBe(false);
    expect(zuTief(tief(33))).toBe(true);
    expect(zuTief(tief(200000))).toBe(true);
    expect(zuTief({ a: [1, 2, { b: 'x' }] })).toBe(false);
  });

  it('W2: tief geschachtelte Werte sind ein Eingabefehler, kein Stapelüberlauf', () => {
    expect(() => suche.beantworten({ id: 'a', angaben: { anzahl: tief(20000) } } as never)).toThrow(SuchkernEingabeFehler);
    expect(() => suche.beantworten({ id: 'a', angaben: { raum: [tief(20000)] } } as never)).toThrow(SuchkernEingabeFehler);
  });

  it('W4: ein nicht angebotener Modus ist ein Eingabefehler mit Kategorie modus', () => {
    for (const modus of ['pilot', '__proto__', 'toString']) {
      let fehler: unknown;
      try {
        suche.beantworten({ id: 'a', angaben: { handlung: 'act.read' } }, modus as never);
      } catch (e) {
        fehler = e;
      }
      expect(fehler).toBeInstanceOf(SuchkernEingabeFehler);
      expect((fehler as SuchkernEingabeFehler).kategorie).toBe('modus');
    }
  });

  it('K1: eine Kennung mit Zeilenumbruch am Ende wird abgewiesen (streng nach Schema)', () => {
    expect(() => suche.beantworten({ id: 'a', angaben: { handlung: 'act.read', fach: 'mathe\n' } })).toThrow(SuchkernEingabeFehler);
    expect(() => suche.beantworten({ id: 'a', angaben: { handlung: 'act.read', fach: 'mathe' } })).not.toThrow();
  });

  it('K4: Meldungen geben große Eingaben nur gekürzt wieder', () => {
    const angaben = Object.fromEntries(Array.from({ length: 20000 }, (_, i) => [`fremd${i}`, 1]));
    let fehler: unknown;
    try {
      suche.beantworten({ id: 'a', angaben } as never);
    } catch (e) {
      fehler = e;
    }
    expect(fehler).toBeInstanceOf(SuchkernEingabeFehler);
    expect((fehler as Error).message.length).toBeLessThanOrEqual(MAX_MELDUNG + 20);
  });
});

describe('FMT 3.0 Robustheit: Kuration (W3)', () => {
  const aussage = (teil: Partial<SuchkernAussage>): SuchkernAussage =>
    ({
      attribute_id: 'F15',
      value: { capability: 'cap.create_text' },
      scope: { variant_ref: 'variant:cornell-methode:grundform' },
      review: { status: 'reviewed' },
      ...teil
    }) as SuchkernAussage;

  it.each([
    ['F15 mit Text statt Objekt', aussage({ value: 'cap.create_text' })],
    ['variant_ref ohne zwei Doppelpunkte', aussage({ scope: { variant_ref: 'cornell-methode' } })],
    ['fehlender scope', aussage({ scope: undefined as never })],
    ['F05 ohne Doppelpunkt', aussage({ attribute_id: 'F05', value: 'learners' })],
    ['F40 mit Zahl', aussage({ attribute_id: 'F40', value: 7 })],
    ['F40 mit unbekanntem Raumbegriff', aussage({ attribute_id: 'F40', value: 'cap.unbekannt' })],
    ['F44 zu F14 ohne right', aussage({ attribute_id: 'F44', value: { left: { attribute_id: 'F14' }, op: 'le' } })]
  ])('geprüfte Aussage in falscher Form bricht ab: %s', (_name, a) => {
    expect(() => kurationAnwenden([], [a])).toThrow(SuchkernKurationFehler);
  });

  it('ungeprüfte Aussagen werden nicht geprüft und wirken nicht', () => {
    const a = aussage({ value: 'cap.create_text', review: { status: 'draft' } as never });
    expect(kurationAnwenden([], [a]).kuratiertIds.size).toBe(0);
  });

  it('eine wohlgeformte Aussage wird angenommen', () => {
    expect(() => kurationAnwenden([], [aussage({})])).not.toThrow();
  });
});

describe('FMT 3.0 Robustheit: Differenzierung', () => {
  const P = erstelleDifferenzierungspruefung({ aktionen: new Set(begriffe('actions')), faehigkeiten: begriffe('capabilities') });

  it('W1: 20000 gleiche Teilgruppenkennungen werden schnell abgewiesen', () => {
    const teilgruppen = Array.from({ length: 20000 }, () => ({ id: 't', anzahl: 1 }));
    const start = Date.now();
    expect(() => P.pruefe({ anzahl: 3, teilgruppen } as never, {} as never, [])).toThrow(SuchkernDifferenzierungFehler);
    expect(Date.now() - start).toBeLessThan(2000);
  });

  it('mehrfache Kennungen werden weiter je einmal gemeldet, True und 1 gelten als gleich', () => {
    let meldung = '';
    try {
      P.pruefe({ anzahl: 3, teilgruppen: [{ id: 'a', anzahl: 1 }, { id: 'a', anzahl: 1 }, { id: 'a', anzahl: 1 }] } as never, {} as never, []);
    } catch (e) {
      meldung = (e as Error).message;
    }
    expect(meldung.split("Teilgruppenkennung 'a' mehrfach").length - 1).toBe(1);
  });

  it('W2: tief geschachtelte Listen sind ein Eingabefehler', () => {
    expect(() => P.pruefe({ anzahl: 3, teilgruppen: [tief(20000)] } as never, {} as never, [])).toThrow(SuchkernDifferenzierungFehler);
    expect(() => P.pruefe({ anzahl: 3, handlungen: [tief(20000)] } as never, {} as never, [])).toThrow(SuchkernDifferenzierungFehler);
  });
});
