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

  it('jeder Ansatz der Tabelle steht mit gleichem Namen im Register', () => {
    const register = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/fmt4/ansatzregister.json'), 'utf8')).ansaetze as Array<{ id: string; name: string }>;
    for (const a of D.ansatzwerte!.ansaetze) {
      if (a.id !== 'keiner') expect(register.find((x) => x.id === a.id)?.name, a.id).toBe(a.label);
    }
  });
});
