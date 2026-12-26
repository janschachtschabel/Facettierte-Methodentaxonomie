import { describe, it, expect } from 'vitest';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import fs from 'node:fs';
import { loadFmtData } from '../src/load-data.js';
import { createMatcher, createValidator, ZUSATZMERKMALE } from '../src/index.js';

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

describe('Lernmerkmale der Stunde (Parameterlisten 2026-12-26)', () => {
  const LERNMERKMALE = ZUSATZMERKMALE.filter((m) => m !== 'ansatz');
  const register = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/fmt4/facetten.json'), 'utf8'));

  it('jedes ist ein Code-Feld mit Vokabular, Definitionen und einer Facette', () => {
    expect(LERNMERKMALE).toHaveLength(8);
    const felder = new Map(M.felder().map((f) => [f.feld, f]));
    for (const m of LERNMERKMALE) {
      const schema = SCHEMES.find((s: any) => s.id === m) as any;
      expect(schema, m).toBeDefined();
      expect(felder.get(m)?.typ, m).toBe('code');
      expect(felder.get(m)!.werte!.map((w) => w.code)).toEqual(schema.werte.map((w: any) => w.id));
      for (const w of schema.werte) expect(w.label && w.definition, `${m}/${w.id}`).toBeTruthy();
      const facette = register.anfragevertrag.find((x: any) => x.feld === m)?.facette;
      expect(register.szenario_facetten.find((x: any) => x.id === facette)?.vokabular?.schema, m).toBe(m);
    }
  });

  it('ein Wert mit Gewicht wird im Satz zur Kettenwahl mit seiner Bezeichnung genannt', () => {
    const kw = D.kettenwerte!;
    const gewichte = { ...kw.gewichte, 'lernprozess=urteilen': kw.ketten.map((k) => (k === 'diagnostizieren-foerdern' ? 9 : 0)) };
    const mitGewicht = createMatcher({ ...D, kettenwerte: { ...kw, gewichte } }, createValidator(D));
    const r: any = mitGewicht.zuordnen({ text: TEXT, modus: 'ablauf', ...DIAGNOSE, lernprozess: 'urteilen' } as any);
    const label = SCHEMES.find((s: any) => s.id === 'lernprozess')!.werte.find((w: any) => w.id === 'urteilen').label;
    expect(r.pflichtangaben.angenommen.find((x: any) => x.feld === 'zieltyp').grund).toContain(`Lernprozess „${label}“`);
    expect(() => M.zuordnen({ text: TEXT, praxis: 'mondbasis' } as any)).toThrow(/praxis/);
  });
});
