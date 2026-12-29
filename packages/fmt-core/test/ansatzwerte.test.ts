import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { ansatzVorschlaege, createMatcher, createValidator } from '../src/index.js';
import type { Ansatzwerte } from '../src/index.js';
import { loadFmtData } from '../src/load-data.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..', '..');
const D = loadFmtData(path.join(ROOT, 'data'));
const M = createMatcher(D, createValidator(D));

const klein: Ansatzwerte = {
  version: 1,
  ansaetze: [{ id: 'approach.forschend', label: 'Forschend' }, { id: 'approach.uebend', label: 'Übend' }, { id: 'keiner', label: 'Kein Ansatz' }],
  achsen: [0, 0, 0],
  gewichte: { 'hauptarbeitsform=experimentieren': [3, 0, 0], 'stundenfunktion=ueben': [0, 2, 0], 'ansatz=uebung': [0, 2, 0], 'sozialform=plenum': [0, 0, 5] }
};
const sieben = { hauptarbeitsform: 'experimentieren', stundenfunktion: 'ueben', vorlauf: 'keiner', ausgangspunkt: 'sachfrage', arbeitsgegenstand: 'versuch', zielart: 'konzepte', handlung: 'act.investigate' };

describe('Vorschlag didaktischer Ansätze', () => {
  it('nennt die zwei wahrscheinlichsten mit ihren tragenden Merkmalen', () => {
    const r = ansatzVorschlaege(klein, sieben);
    expect(r.map((x) => x.id)).toEqual(['approach.forschend', 'approach.uebend']);
    expect(r[0].gruende).toEqual([{ feld: 'hauptarbeitsform', wert: 'experimentieren', beitrag: 3 }]);
    expect(r[0].p).toBeGreaterThan(r[1].p);
    expect(ansatzVorschlaege(klein, { ...sieben, ansatz: ['uebung'] })[0].id).toBe('approach.uebend');
  });

  it('ein Zusatz je Ansatz (Merkmale am Element) ordnet mit und nennt seine Gründe', () => {
    const zusatz = (id: string) => (id === 'approach.uebend' ? { wert: 4, gruende: [{ feld: 'begleitziel', wert: 'ausdauer', beitrag: 4 }] } : { wert: 0, gruende: [] });
    const r = ansatzVorschlaege(klein, sieben, {}, [], [], zusatz);
    expect(r[0].id).toBe('approach.uebend');
    expect(r[0].gruende[0]).toEqual({ feld: 'begleitziel', wert: 'ausdauer', beitrag: 4 });
    expect(r[0].gruende.map((g) => g.feld)).toContain('stundenfunktion');
    expect(ansatzVorschlaege(klein, sieben, {}, [], [], () => ({ wert: 0, gruende: [] }))).toEqual(ansatzVorschlaege(klein, sieben));
  });

  it('schlägt nichts vor, wenn am ehesten kein Ansatz passt oder zu wenige Merkmale bekannt sind', () => {
    expect(ansatzVorschlaege(klein, { ...sieben, sozialform: 'plenum' })).toEqual([]);
    const { vorlauf: _, ...sechs } = sieben;
    expect(ansatzVorschlaege(klein, sechs)).toEqual([]);
    expect(ansatzVorschlaege(klein, sechs, { sozialform: { partner: 0.4 } })).toHaveLength(2);
  });

  it('„kein Ansatz“ an zweiter Stelle fällt weg', () => {
    const zweiter: Ansatzwerte = { ...klein, achsen: [0, -9, 1] };
    expect(ansatzVorschlaege(zweiter, sieben).map((x) => x.id)).toEqual(['approach.forschend']);
  });
});

describe('Direkt genannter Ansatz (Sprachmodell oder Anfrage)', () => {
  const familien = [{ id: 'approach.uebend', label: 'Übend' }, { id: 'approach.montessori', label: 'Montessori' }];
  const { vorlauf: _, ...sechs } = sieben;

  it('zählt je zur Hälfte mit den Merkmalen und ist gekennzeichnet', () => {
    const ohne = ansatzVorschlaege(klein, sieben);
    const r = ansatzVorschlaege(klein, sieben, {}, ['approach.uebend'], familien);
    expect(r.map((x) => [x.id, x.genannt])).toEqual([['approach.uebend', true], ['approach.forschend', undefined]]);
    expect(r[0].p).toBeCloseTo(0.5 + ohne[1].p / 2);
    expect(r[1].p).toBeCloseTo(ohne[0].p / 2);
    expect(r[0].gruende[0]).toMatchObject({ feld: 'stundenfunktion', wert: 'ueben' });
  });

  it('zwei Nennungen teilen sich die Hälfte', () => {
    const r = ansatzVorschlaege(klein, sieben, {}, ['approach.uebend', 'approach.forschend'], familien);
    expect(r.map((x) => x.id)).toEqual(['approach.forschend', 'approach.uebend']);
    expect(r[0].p + r[1].p).toBeGreaterThan(0.9);
  });

  it('gilt allein, wenn zu wenige Merkmale bekannt sind, in der Reihenfolge der Nennung', () => {
    const r = ansatzVorschlaege(klein, sechs, {}, ['approach.montessori', 'approach.uebend'], familien);
    expect(r).toEqual([
      { id: 'approach.montessori', label: 'Montessori', p: 0.5, gruende: [], genannt: true },
      { id: 'approach.uebend', label: 'Übend', p: 0.5, gruende: [], genannt: true }
    ]);
  });

  it('„keiner“ als Nennung zählt mit, allein schlägt sie nichts vor', () => {
    expect(ansatzVorschlaege(klein, sechs, {}, ['keiner'], familien)).toEqual([]);
    expect(ansatzVorschlaege(klein, sieben, {}, ['keiner'], familien)).toEqual([]);
  });
});

describe('Ansatzvorschlag im Plan', () => {
  const versuch = {
    text: 'Biologie, Klasse 7, 45 Minuten. Thema: Keimung.',
    modus: 'ablauf',
    ausgangspunkt: 'sachfrage',
    arbeitsgegenstand: 'versuch',
    hauptarbeitsform: 'experimentieren',
    stundenprodukt: 'ergebnissicherung',
    stundenfunktion: 'erarbeitung',
    sozialform: 'gruppen-gleich',
    vorlauf: 'keiner',
    zielart: 'konzepte',
    handlung: 'act.investigate'
  } as const;

  it('nennt zwei Ansätze des Registers mit Gründen in Klartext', () => {
    const r: any = M.zuordnen({ ...versuch });
    expect(r.ansatzVorschlaege.map((x: any) => x.id)).toEqual(expect.arrayContaining(['approach.forschend', 'approach.entdeckend']));
    expect(r.ansatzVorschlaege).toHaveLength(2);
    expect(r.ansatzVorschlaege[0].gruende.join(' ')).toMatch(/„/);
    expect(r.ansatzVorschlaege[0].gruende.join(' ')).not.toMatch(/act\./);
  });

  it('ändert den Ablauf nicht und gilt auch bei gewählter Kette', () => {
    const O = createMatcher({ ...D, ansatzwerte: undefined }, createValidator(D));
    const mit: any = M.zuordnen({ ...versuch });
    const ohne: any = O.zuordnen({ ...versuch });
    expect(ohne.ansatzVorschlaege).toBeUndefined();
    const { ansatzVorschlaege: _, ...rest } = mit;
    expect(rest).toEqual(ohne);
    expect((M.zuordnen({ ...versuch, zieltyp: 'prozedur' }) as any).ansatzVorschlaege).toHaveLength(2);
  });

  it('nimmt den genannten Ansatz als Anfragefeld; der Ablauf bleibt gleich', () => {
    const ohne: any = M.zuordnen({ ...versuch });
    const mit: any = M.zuordnen({ ...versuch, ansatzfamilie: ['approach.montessori'] });
    expect(mit.ansatzVorschlaege[0]).toMatchObject({ id: 'approach.montessori', genannt: true });
    const frei = ({ ansatzVorschlaege: _a, kriterien: _k, ...rest }: any) => rest;
    expect(frei(mit)).toEqual(frei(ohne));
    expect((M.zuordnen({ text: 'Mathe Klasse 7, 45 Minuten, Brüche', modus: 'ablauf', ansatzfamilie: 'approach.uebend' }) as any).ansatzVorschlaege).toHaveLength(1);
    expect(() => M.zuordnen({ ...versuch, ansatzfamilie: ['approach.erfunden'] })).toThrow(/ansatzfamilie/);
  });

  it('das Anfragefeld nimmt genau die Ansatzfamilien des Registers und „keiner“', () => {
    const register = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/fmt4/ansatzregister.json'), 'utf8')).ansaetze as Array<{ id: string; art: string }>;
    const f = M.felder().find((x) => x.feld === 'ansatzfamilie')!;
    expect(f.werte!.map((w) => w.code)).toEqual([...register.filter((a) => a.art === 'approach_family').map((a) => a.id), 'keiner']);
  });

  it('jeder Ansatz der Tabelle steht mit gleichem Namen im Register', () => {
    const register = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/fmt4/ansatzregister.json'), 'utf8')).ansaetze as Array<{ id: string; name: string }>;
    for (const a of D.ansatzwerte!.ansaetze) {
      if (a.id !== 'keiner') expect(register.find((x) => x.id === a.id)?.name, a.id).toBe(a.label);
    }
  });
});
