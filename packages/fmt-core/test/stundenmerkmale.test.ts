import { describe, it, expect } from 'vitest';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import fs from 'node:fs';
import { loadFmtData } from '../src/load-data.js';
import { createMatcher, createValidator } from '../src/index.js';

/**
 * Stundenmerkmale (Kettenfix 2026-12-17, Bericht 3.10): sieben Szenario-Merkmale der Stunde als Anfragefelder.
 */
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..', '..');
const D = loadFmtData(path.join(ROOT, 'data'));
const M = createMatcher(D, createValidator(D));
const SCHEMES: any[] = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/vocab.json'), 'utf8')).schemes;
export const STUNDENMERKMALE = ['ausgangspunkt', 'arbeitsgegenstand', 'hauptarbeitsform', 'stundenprodukt', 'stundenfunktion', 'sozialform', 'vorlauf'];

describe('Stundenmerkmale: Felder', () => {
  it('jedes Merkmal ist ein Code-Feld mit den Werten seines Schemas', () => {
    const felder = new Map(M.felder().map((f) => [f.feld, f]));
    for (const m of STUNDENMERKMALE) {
      const f = felder.get(m);
      expect(f?.typ, m).toBe('code');
      const schema = SCHEMES.find((s: any) => s.id === m) as any;
      expect(f!.werte!.map((w) => w.code)).toEqual(schema.werte.map((w: any) => w.id));
    }
  });

  it('gültige Werte werden angenommen, unbekannte abgelehnt', () => {
    expect(() => M.zuordnen({ text: 'Mathematik, Klasse 7, 45 Minuten', sozialform: 'stationen', vorlauf: 'keiner' })).not.toThrow();
    expect(() => M.zuordnen({ text: 'Mathematik, Klasse 7, 45 Minuten', sozialform: 'mondbasis' })).toThrow(/sozialform/);
  });
});

const kette = (r: any) => (r.modus === 'ablauf' ? r.kette?.id : undefined);
const TEXT = 'Mathematik, Klasse 7, 45 Minuten. Thema: Bruchrechnung.';
const DIAGNOSE = { ausgangspunkt: 'lernstand', stundenfunktion: 'diagnose', sozialform: 'einzeln', arbeitsgegenstand: 'aufgaben' };

describe('Stundenmerkmale: Kettenwahl', () => {
  it('ab drei Merkmalen wählt die Gewichtstabelle die Kette und nennt die tragenden Werte', () => {
    const r: any = M.zuordnen({ text: TEXT, modus: 'ablauf', ...DIAGNOSE });
    expect(kette(r)).toBe('diagnostizieren-foerdern');
    expect(r.kettenGrund).toBe('werte');
    const annahme = (r.annahmen || []).concat(r.pflichtangaben?.angenommen || []).find((x: any) => x.feld === 'zieltyp');
    expect(annahme?.grund).toMatch(/Stundenmerkmal/);
    expect(annahme?.grund).toMatch(/Diagnose|Lernstand/);
  });

  it('ein genannter Zieltyp bleibt', () => {
    const r = M.zuordnen({ text: TEXT, modus: 'ablauf', zieltyp: 'prozedur', ...DIAGNOSE });
    expect(kette(r)).toBe('prozedur');
  });

  it('mit zwei Merkmalen wählt die Tabelle nicht', () => {
    const ohne = M.zuordnen({ text: TEXT, modus: 'ablauf' });
    const zwei: any = M.zuordnen({ text: TEXT, modus: 'ablauf', ausgangspunkt: 'lernstand', stundenfunktion: 'diagnose' });
    expect(kette(zwei)).toBe(kette(ohne));
    expect(zwei.kettenGrund).not.toBe('werte');
  });

  it('ohne Gewichtstabelle bleibt die Regelwahl', () => {
    const O = createMatcher({ ...D, kettenwerte: undefined }, createValidator(D));
    const r: any = O.zuordnen({ text: TEXT, modus: 'ablauf', ...DIAGNOSE });
    expect(r.kettenGrund).not.toBe('werte');
  });
});

describe('Stundenmerkmale: Begründung mit Lernhandlung', () => {
  it('eine tragende Lernhandlung bricht die Begründung nicht', () => {
    const r: any = M.zuordnen({
      text: 'Sport, Klasse 8, 45 Minuten. Thema: Ausdauer.',
      modus: 'ablauf',
      handlung: 'act.perform_movement',
      hauptarbeitsform: 'trainieren',
      arbeitsgegenstand: 'koerper',
      stundenprodukt: 'keines'
    });
    expect(r.kettenGrund).toBe('werte');
  });
});
