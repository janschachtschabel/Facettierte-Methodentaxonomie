import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import {
  methodenmerkmaleFuerWerte,
  methodenwert,
  methodenwertGruende,
  mittlereBeitraege,
  nachMethodenwert,
  phasenwert,
  stundeFuerWerte,
  type Methodenwerte
} from '../src/methodenwerte.js';
import { createMatcher } from '../src/zuordnung.js';
import { createValidator } from '../src/validate.js';
import { loadFmtData } from '../src/load-data.js';
import type { AblaufMatchResult, Baustein, MatchRequest } from '../src/types.js';

const b = (kennung: string, rest: Partial<Baustein> = {}) =>
  ({ kennung, name: kennung, reichweite: 'r2', dauerMin: 10, dauerMax: 20, interaktion: ['partner'], ...rest }) as unknown as Baustein;
const T: Methodenwerte = {
  version: 1,
  grund: { a: 0, b: 0.5, c: 0 },
  grundNeu: -1,
  gewichte: { 'sozialform=partner': { 'interaktion=partner': 2, 'dauer=10': 0.05 }, 'kette=k': { 'interaktion=einzel': 1 } },
  phasen: { basis: { aktivierung: 0.2, anwendung: 0.8 }, methoden: { a: { aktivierung: 0.8, anwendung: 0.2 } } }
};

describe('Methodenwerte: Tabelle', () => {
  it('Merkmale einer Methode mit Reichweite und Dauerstufe', () => {
    expect(methodenmerkmaleFuerWerte(b('a'))).toEqual(['interaktion=partner', 'reichweite=r2', 'dauer=10']);
    expect(methodenmerkmaleFuerWerte(b('a', { dauerMin: 90 }))).toContain('dauer=lang');
  });

  it('braucht drei Stundenmerkmale', () => {
    expect(stundeFuerWerte({ sozialform: 'partner', vorlauf: 'keiner', zielart: 'konzepte' }, 'k')).toBeNull();
    expect(stundeFuerWerte({ sozialform: 'partner', vorlauf: 'keiner', ausgangspunkt: 'phaenomen' }, 'k')).toEqual([
      'ausgangspunkt=phaenomen',
      'sozialform=partner',
      'vorlauf=keiner',
      'kette=k'
    ]);
  });

  it('Wert ist Grundgewicht plus Summe der Paare; eine neue Methode bekommt ihn über ihre Merkmale', () => {
    expect(methodenwert(T, ['sozialform=partner'], b('b'))).toBeCloseTo(2.55);
    expect(methodenwert(T, ['sozialform=partner'], b('neu'))).toBeCloseTo(1.05);
    expect(methodenwert(T, ['unbekannt=x'], b('a'))).toBe(0);
  });

  it('nennt nur Merkmale, die für die Methode sprechen, mit dem stärksten Methodenmerkmal', () => {
    expect(methodenwertGruende(T, ['kette=k', 'sozialform=partner'], b('a'))).toEqual([
      { feld: 'sozialform', wert: 'partner', beitrag: 2.05, methodenmerkmal: 'interaktion=partner' }
    ]);
  });

  it('ein Merkmal, das alle Methoden gleich hebt, ist kein Grund', () => {
    const alle = [b('a'), b('b')];
    expect(mittlereBeitraege(T, alle)['sozialform=partner']).toBeCloseTo(2.05);
    expect(methodenwertGruende(T, ['sozialform=partner'], b('a'), mittlereBeitraege(T, alle))).toEqual([]);
  });

  it('Phasenwert: positiv in der typischen Lernphase, null ohne Angabe', () => {
    expect(phasenwert(T, ['aktivierung'], 'a')).toBeCloseTo(Math.log(4));
    expect(phasenwert(T, ['anwendung'], 'a')).toBeLessThan(0);
    expect(phasenwert(T, ['aktivierung'], 'b')).toBe(0);
    expect(phasenwert(T, ['fremd'], 'a')).toBe(0);
  });

  it('ordnet nach Rangsumme; feste Methoden behalten ihren Platz', () => {
    const einzel = { interaktion: ['einzel'] } as unknown as Partial<Baustein>;
    const liste = [b('c', einzel), b('d', einzel), b('b')];
    const ids = (fest?: Set<string>) => nachMethodenwert(T, ['sozialform=partner'], ['x'], liste, fest).map((x) => x.kennung);
    expect(ids()).toEqual(['c', 'b', 'd']);
    expect(ids(new Set(['b']))).toEqual(['c', 'd', 'b']);
  });
});

describe('Methodenwerte in der Planung', () => {
  const data = loadFmtData(path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../../data'));
  const mit = createMatcher(data, createValidator(data));
  const ohneDaten = { ...data, methodenwerte: undefined };
  const ohne = createMatcher(ohneDaten, createValidator(ohneDaten));
  const plan = (m: typeof mit, a: MatchRequest) => m.zuordnen({ modus: 'ablauf', ...a }) as AblaufMatchResult;
  const text = 'Politik, Klasse 9, 90 Minuten: Die Lernenden beurteilen in Gruppen, ob ein Tempolimit sinnvoll ist.';
  const merkmale = { ausgangspunkt: 'streitfrage', arbeitsgegenstand: 'positionen', hauptarbeitsform: 'diskutieren-abwaegen', sozialform: 'gruppen-gleich' };
  const anfrage = { text, zieltyp: 'urteilsbildung', ...merkmale } as MatchRequest;
  const methoden = (r: AblaufMatchResult) => r.schritte!.map((s) => s.baustein);

  it('ohne Stundenmerkmale bleibt der Plan, wie er war, und es gibt keine Großformen', () => {
    const a = { text, zieltyp: 'urteilsbildung' };
    expect(methoden(plan(mit, a))).toEqual(methoden(plan(ohne, a)));
    expect(plan(mit, a).grossformen).toBeUndefined();
    const zwei = { ...a, sozialform: 'gruppen-gleich', ausgangspunkt: 'streitfrage' } as MatchRequest;
    expect({ ...plan(mit, zwei), dauerMs: 0 }).toEqual({ ...plan(ohne, zwei), dauerMs: 0 });
  });

  it('nennt die Merkmale, die für eine Methode sprechen', () => {
    const gruende = plan(mit, anfrage).schritte!.flatMap((s) => s.begruendung?.dafuer ?? []);
    expect(gruende.some((g) => /^nach ausgewerteten Unterrichtsbeispielen sprechen dafür: .+ „.+“/.test(g))).toBe(true);
    expect(plan(ohne, anfrage).schritte!.flatMap((s) => s.begruendung?.dafuer ?? []).join()).not.toContain('ausgewerteten');
  });

  it('eine genannte Methode bleibt im Plan', () => {
    const a = { ...anfrage, text: `${text} Mit Fishbowl.` };
    expect(methoden(plan(mit, a))).toContain('fishbowl');
  });

  it('schlägt drei Großformen mit Gründen vor, auch länger als die Stunde, keine aus dem Plan und keine genannte', () => {
    const r = plan(mit, { ...anfrage, text: text.replace('90', '45') });
    expect(r.grossformen).toHaveLength(3);
    for (const g of r.grossformen!) {
      expect(['r3', 'r4']).toContain(data.bausteine.find((x) => x.kennung === g.baustein)!.reichweite);
      expect(methoden(r)).not.toContain(g.baustein);
      expect(g.gruende.length).toBeGreaterThan(0);
    }
    expect(r.grossformen!.some((g) => g.dauerMin > 45)).toBe(true);
    const genannt = plan(mit, { ...anfrage, text: `${text} Als Planspiel.` });
    expect(genannt.grossformen!.map((g) => g.baustein)).not.toContain('planspiel');
  });

  it('schlägt keine Großform vor, die der Text ausschließt', () => {
    const a = { ...anfrage, hauptarbeitsform: 'rollenspiel-planspiel', sozialform: 'gruppen-arbeitsteilig' } as MatchRequest;
    const gross = (t: string) => plan(mit, { ...a, text: t }).grossformen!.map((g) => g.baustein);
    expect(gross(text)).toContain('planspiel');
    expect(gross(`${text} Kein Planspiel.`)).not.toContain('planspiel');
  });

  it('holt keine Methode nach vorn, deren einzige Sozialform der Text ausschließt', () => {
    const t = 'Politik, Klasse 9, 90 Minuten: Die Lernenden beurteilen, ob ein Tempolimit sinnvoll ist. Keine Gruppenarbeit.';
    for (const kette of ['urteilsbildung', 'konzeptaufbau', 'problemloesen']) {
      const a = { ...anfrage, text: t, zieltyp: kette, sozialform: undefined } as MatchRequest;
      const nurGruppe = (r: AblaufMatchResult) =>
        methoden(r).filter((k) => data.bausteine.find((x) => x.kennung === k)!.interaktion!.every((i) => i.startsWith('kleingruppe'))).length;
      expect(nurGruppe(plan(mit, a))).toBeLessThanOrEqual(nurGruppe(plan(ohne, a)));
    }
  });
});
