import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterEach, describe, expect, it } from 'vitest';
import { baueSchrittwerte, merkmaleDerMethode, schrittwert, schrittZeilen, type Schrittwerte } from '../src/schrittwerte.js';
import { createMatcher, leseRollenFaktoren, schrittwahl } from '../src/zuordnung.js';
import { createValidator } from '../src/validate.js';
import { loadFmtData } from '../src/load-data.js';
import type { AblaufMatchResult, MatchRequest } from '../src/types.js';

const data = loadFmtData(path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../../data'));
const standard = schrittwahl.schrittwerte;
const standardPhase = schrittwahl.phasenwertFaktor;
const standardRollen = schrittwahl.rollenFaktoren;
afterEach(() => {
  schrittwahl.schrittwerte = standard;
  schrittwahl.phasenwertFaktor = standardPhase;
  schrittwahl.rollenFaktoren = standardRollen;
});

const t: Schrittwerte = {
  version: 1,
  variante: 'T2',
  beta: 0.5,
  gamma: 2,
  teiler: 1000,
  methoden: ['a', 'b'],
  grund: [100, -200],
  zeilen: { 'rolle=haupt': [1000, 0], 'funktion=erwerb': [0, 500], 'E:sozialform=partner': [0, 2000] }
};

describe('Schrittwerte (gelernt an Lehrlisten, evaluation/methodenwahl/schrittwahl/lehrdaten/RECHENWEISE.md)', () => {
  it('rechnet β · Stundenwert + γ · Phasenwert + Grundgewicht + Zeilen mit ihrem Gewicht', () => {
    const zeilen: Array<[string, number]> = [['rolle=haupt', 1], ['funktion=erwerb', 1], ['E:sozialform=partner', 0.5], ['unbekannt=x', 1]];
    expect(schrittwert(t, zeilen, 'a', 2, 1)).toBeCloseTo(0.5 * 2 + 2 * 1 + 0.1 + 1);
    expect(schrittwert(t, zeilen, 'b', 0, 0)).toBeCloseTo(-0.2 + 0.5 + 1);
    // Eine Methode, die beim Bauen der Tabelle fehlte, hat keinen Wert.
    expect(schrittwert(t, zeilen, 'neu', 0, 0)).toBeNull();
  });

  it('bildet die Zeilen des Schritts: jeder Wert zählt ganz, Stelle und Dauerband aus dem Plan, Stundenmerkmale getrennt (S:)', () => {
    const z = schrittZeilen(
      { funktion: ['erwerb', 'aktivierung'], ziel: 'erstwissen-gesichert', rolle: 'haupt', aufgabentyp: ['uebung'], wissensart: ['konzept'] },
      { kette: 'k', index: 1, anzahl: 3, zeit: 12, stunde: ['fach=Mathe', ['stufe=sek1', 0.4], 'kette=k'], elemente: { sozialform: { partner: 0.7 } } }
    );
    expect(z).toEqual([
      ['funktion=erwerb', 1], ['funktion=aktivierung', 1], ['ziel=erstwissen-gesichert', 1], ['rolle=haupt', 1], ['kette=k', 1],
      ['stelle=mitte', 1], ['dauer=bis20', 1], ['aufgabentyp=uebung', 1], ['wissensart=konzept', 1],
      ['S:fach=Mathe', 1], ['S:stufe=sek1', 0.4], ['S:kette=k', 1], ['E:sozialform=partner', 0.7]
    ]);
    const ohneZeit = schrittZeilen({ funktion: [] }, { kette: 'k', index: 0, anzahl: 1, stunde: [], elemente: {} });
    expect(ohneZeit).toEqual([['kette=k', 1], ['stelle=erste', 1], ['dauer=unbekannt', 1]]);
  });

  it('ordnet im Plan die freien Kandidaten, gesperrte und genannte bleiben an ihrem Platz', () => {
    const liebling = 'fishbowl';
    const methoden = data.bausteine.filter((b) => b.eintragsart !== 'hilfe').map((b) => b.kennung);
    const eigene: Schrittwerte = { version: 1, variante: 'T1', beta: 1, gamma: 1, teiler: 1, methoden, grund: methoden.map((k) => (k === liebling ? 50 : 0)), zeilen: {} };
    const d = { ...data, schrittwerte: eigene };
    const m = createMatcher(d, createValidator(d));
    const a = {
      modus: 'ablauf', text: 'Politik, Klasse 9, 90 Minuten: Die Lernenden beurteilen, ob ein Tempolimit sinnvoll ist.',
      ausgangspunkt: 'sachfrage', arbeitsgegenstand: 'positionen', hauptarbeitsform: 'diskutieren-abwaegen'
    } as unknown as MatchRequest;
    const ids = () => (m.zuordnen(a) as AblaufMatchResult).schritte!.map((s) => s.baustein);
    schrittwahl.schrittwerte = false;
    expect(ids()).not.toContain(liebling);
    schrittwahl.schrittwerte = true;
    expect(ids()).toContain(liebling);
  });
});

describe('Phasenwert zählt halb', () => {
  // Nur der Phasenwert zählt (beta 0), ein Liebling mit festem Vorsprung tritt gegen die in der Phase häufigen Methoden an.
  const liebling = 'fishbowl';
  const methoden = data.bausteine.filter((b) => b.eintragsart !== 'hilfe').map((b) => b.kennung);
  const plan = (gamma: number, vorsprung: number) => {
    const eigene: Schrittwerte = { version: 1, variante: 'T1', beta: 0, gamma, teiler: 1, methoden, grund: methoden.map((k) => (k === liebling ? vorsprung : 0)), zeilen: {} };
    const d = { ...data, schrittwerte: eigene };
    return (createMatcher(d, createValidator(d)).zuordnen({
      modus: 'ablauf', text: 'Politik, Klasse 9, 90 Minuten: Die Lernenden beurteilen, ob ein Tempolimit sinnvoll ist.',
      ausgangspunkt: 'sachfrage', arbeitsgegenstand: 'positionen', hauptarbeitsform: 'diskutieren-abwaegen'
    } as unknown as MatchRequest) as AblaufMatchResult).schritte!.map((s) => s.baustein);
  };

  it('ist der Standard', () => expect(schrittwahl.phasenwertFaktor).toBe(0.5));

  it('wirkt wie ein halb so großes Gewicht in der Tabelle', () => {
    const halb = plan(1, 0.25);
    schrittwahl.phasenwertFaktor = 1;
    expect(halb).toEqual(plan(0.5, 0.25));
    expect(halb).not.toEqual(plan(1, 0.25));
  }, 20000);
});

describe('Gewicht von Stunde und Schritt je Rolle des Schritts', () => {
  const liebling = 'fishbowl';
  const methoden = data.bausteine.filter((b) => b.eintragsart !== 'hilfe').map((b) => b.kennung);
  const plan = (beta: number, vorsprung: number) => {
    const eigene: Schrittwerte = { version: 1, variante: 'T1', beta, gamma: 1, teiler: 1, methoden, grund: methoden.map((k) => (k === liebling ? vorsprung : 0)), zeilen: {} };
    const d = { ...data, schrittwerte: eigene };
    return (createMatcher(d, createValidator(d)).zuordnen({
      modus: 'ablauf', text: 'Politik, Klasse 9, 90 Minuten: Die Lernenden beurteilen, ob ein Tempolimit sinnvoll ist.',
      ausgangspunkt: 'sachfrage', arbeitsgegenstand: 'positionen', hauptarbeitsform: 'diskutieren-abwaegen'
    } as unknown as MatchRequest) as AblaufMatchResult).schritte!.map((s) => s.baustein);
  };

  it('liest „rolle:stunde/schritt“; Fehlendes zählt 1, Unlesbares ist ein Fehler', () => {
    expect(leseRollenFaktoren('haupt:0.5/2,sicherung:0.25/1')).toEqual({ haupt: { stunde: 0.5, schritt: 2 }, sicherung: { stunde: 0.25, schritt: 1 } });
    expect(leseRollenFaktoren(undefined)).toEqual({});
    expect(() => leseRollenFaktoren('haupt:viel')).toThrow(/FMT_ROLLENFAKTOREN/);
  });

  it('wirkt wie andere Gewichte in der Tabelle, in jeder genannten Rolle', () => {
    const alle = (stunde: number, schritt: number) => ({ haupt: { stunde, schritt }, rand: { stunde, schritt }, sicherung: { stunde, schritt } });
    schrittwahl.rollenFaktoren = {};
    const halbeStunde = plan(0.5, 1);
    const doppelterSchritt = plan(1, 2);
    schrittwahl.rollenFaktoren = alle(0.5, 1);
    expect(plan(1, 1)).toEqual(halbeStunde);
    schrittwahl.rollenFaktoren = alle(1, 2);
    expect(plan(1, 1)).toEqual(doppelterSchritt);
    schrittwahl.rollenFaktoren = {};
    expect(plan(1, 1)).not.toEqual(halbeStunde);
    expect(plan(1, 1)).not.toEqual(doppelterSchritt);
  }, 30000);
});

describe('Tabelle bauen', () => {
  it('zählt Merkmal × Merkmal je Methode zusammen, kennt alle wählbaren Bausteine und rechnet wie die Merkmalstabelle', () => {
    const merkmale = merkmaleDerMethode(data.bausteine.find((b) => b.kennung === 'fishbowl')!, data.elementwahl?.profile);
    expect(new Set(merkmale).size).toBe(merkmale.length);
    const [f1, f2] = [merkmale[0], merkmale.find((m) => m.startsWith('el'))!];
    const t = baueSchrittwerte(
      { version: 1, variante: 'T1', beta: 1, gamma: 0.5, grund: { fishbowl: 0.25 }, gewichte: { 'rolle=haupt': { [f1]: 0.5, [f2]: 0.125, 'gibt=esnicht': 9 } } },
      data.bausteine,
      data.elementwahl?.profile
    );
    expect(t.methoden).toEqual(data.bausteine.filter((b) => b.eintragsart !== 'hilfe').map((b) => b.kennung));
    expect(schrittwert(t, [['rolle=haupt', 1]], 'fishbowl', 2, 1)).toBeCloseTo(2 + 0.5 + 0.25 + 0.625, 2);
  });
});

describe('ausgelieferte Tabelle (data/schrittwerte.json)', () => {
  it('ist eingeschaltet, kennt jede wählbare Methode und rechnet den heutigen Wert unverändert mit', () => {
    expect(standard).toBe(true);
    const t = data.schrittwerte!;
    expect(data.bausteine.filter((b) => b.eintragsart !== 'hilfe').map((b) => b.kennung).filter((k) => !t.methoden.includes(k))).toEqual([]);
    expect([t.beta, t.gamma]).toEqual([1, 1]);
    for (const z of [t.grund, ...Object.values(t.zeilen)]) expect(z.length).toBe(t.methoden.length);
    expect(Object.keys(t.zeilen)).toEqual(expect.arrayContaining(['rolle=haupt', 'stelle=erste', 'dauer=bis20']));
  });
});
