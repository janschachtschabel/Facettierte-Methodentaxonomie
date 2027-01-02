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
import { createMatcher, schrittwahl } from '../src/zuordnung.js';
import { createValidator } from '../src/validate.js';
import { loadFmtData } from '../src/load-data.js';
import { elementwahlAus } from '../src/elementgewichte.js';
import fs from 'node:fs';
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

  it('zählt auf Wunsch gelesene Stundenmerkmale mit, mit ihrem Gewicht, wenn die Angabe fehlt', () => {
    const gelesen = { ausgangspunkt: { phaenomen: 0.6, problem: 0.3 }, vorlauf: { keiner: 0.8 }, sozialform: { einzel: 0.9 } };
    expect(stundeFuerWerte({ sozialform: 'partner' }, 'k', {}, gelesen)).toEqual([
      'sozialform=partner',
      ['ausgangspunkt=phaenomen', 0.6],
      ['ausgangspunkt=problem', 0.3],
      ['vorlauf=keiner', 0.8],
      'kette=k'
    ]);
    expect(stundeFuerWerte({ sozialform: 'partner' }, 'k', {}, { vorlauf: { keiner: 0.8 } })).toBeNull();
  });

  it('nimmt weitere Merkmale der Stunde mit, gelesene mit ihrer Wahrscheinlichkeit; Felder der Tabelle bleiben bei den Angaben', () => {
    const s = stundeFuerWerte({ sozialform: 'partner', vorlauf: 'keiner', ausgangspunkt: 'phaenomen' }, 'k', {
      beurteilung: { selbst: 1 },
      material: { text: 0.6, bild: 0.3 },
      sozialform: { einzel: 0.9 }
    });
    expect(s).toEqual(['ausgangspunkt=phaenomen', 'sozialform=partner', 'vorlauf=keiner', 'kette=k', 'beurteilung=selbst', ['material=text', 0.6], ['material=bild', 0.3]]);
  });

  it('ein gelesener Wert zählt mit seinem Gewicht', () => {
    expect(methodenwert(T, [['sozialform=partner', 0.5]], b('a'))).toBeCloseTo(1.025);
    expect(methodenwertGruende(T, [['sozialform=partner', 0.5]], b('a'))[0]).toMatchObject({ feld: 'sozialform', wert: 'partner' });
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


  it('zurückgestellte Methoden kommen hinter alle freien, auch wenn sie im Ranking vorn standen', () => {
    const liste = [{ kennung: 'a' }, { kennung: 'b' }, { kennung: 'c' }] as Baustein[];
    const ids = (fest: string[], hinten: string[]) =>
      nachMethodenwert(T, [], [], liste, new Set(fest), () => 0, 'wert', undefined, () => 0, new Set(hinten)).map((x) => x.kennung);
    expect(ids(['a'], [])).toEqual(['a', 'b', 'c']);
    expect(ids(['a'], ['a'])).toEqual(['b', 'c', 'a']);
    // Eine feste Methode ohne Rückstellung (etwa eine genannte) bleibt vorn.
    expect(ids(['a', 'b'], ['b'])).toEqual(['a', 'c', 'b']);
  });
  it('ordnet in der Art „wert“ nur nach dem Wert; feste Methoden behalten ihren Platz', () => {
    const einzel = { interaktion: ['einzel'] } as unknown as Partial<Baustein>;
    const liste = [b('c', einzel), b('d', einzel), b('b')];
    const ids = (fest?: Set<string>) => nachMethodenwert(T, ['sozialform=partner'], ['x'], liste, fest, () => 0, 'wert').map((x) => x.kennung);
    expect(ids()).toEqual(['b', 'c', 'd']);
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

  it('Schalter zurueckHinten: eine Methode mit fremder Handlung kommt nicht vor die freien Kandidaten', () => {
    const versuch = { text: 'Chemie Klasse 9, Schülerversuch zu Säuren und Basen', zieltyp: 'experiment', ausgangspunkt: 'sachfrage', sozialform: 'gruppen-gleich', vorlauf: 'keiner' } as MatchRequest;
    const vorher = schrittwahl.zurueckHinten;
    try {
      // „Rollenskript“ verlangt Planen und Begründen, der Schritt Untersuchen und Beobachten.
      schrittwahl.zurueckHinten = true;
      expect(methoden(plan(mit, versuch))).not.toContain('rollenskript-leitfaden');
    } finally {
      schrittwahl.zurueckHinten = vorher;
    }
  });

  it('Schalter handlungFrei: eine Methode mit anderer Lernhandlung gewinnt nur über ihren Wert', () => {
    const versuch = { text: 'Chemie Klasse 9, Schülerversuch zu Säuren und Basen', zieltyp: 'experiment', ausgangspunkt: 'sachfrage', sozialform: 'gruppen-gleich', vorlauf: 'keiner' } as MatchRequest;
    const vorher = schrittwahl.handlungFrei;
    try {
      schrittwahl.handlungFrei = false;
      expect(methoden(plan(mit, versuch))).toContain('rollenskript-leitfaden');
      // „Rollenskript“ verlangt Planen und Begründen, der Schritt Untersuchen und Beobachten; sein Wert ist klein.
      schrittwahl.handlungFrei = true;
      expect(methoden(plan(mit, versuch))).not.toContain('rollenskript-leitfaden');
    } finally {
      schrittwahl.handlungFrei = vorher;
    }
  });

  it('Schalter reflexionMetakognitiv und doppelteInstruktion: aus dem Standard heraus unverändert, eingeschaltet weitere Kandidaten', () => {
    expect(schrittwahl.reflexionMetakognitiv).toBe(false);
    expect(schrittwahl.doppelteInstruktion).toBe(3.5);
    const werk = { text: 'Technik Klasse 8, ein Vogelhaus bauen und über das eigene Lernen nachdenken, 90 Minuten', zieltyp: 'produktion' } as MatchRequest;
    const kandidaten = (r: AblaufMatchResult) => r.schritte!.map((s) => [s.baustein, ...(s.alternativen ?? []).map((x) => x.baustein)]);
    const vorher = kandidaten(plan(mit, werk));
    try {
      schrittwahl.reflexionMetakognitiv = true;
      expect(kandidaten(plan(mit, werk))).not.toEqual(vorher);
    } finally {
      schrittwahl.reflexionMetakognitiv = false;
    }
  });

  it('Textnähe (Beschreibung der Methode ähnelt der Anfrage) zählt auf Wunsch als Zuschlag auf den Wert, im Standard nicht', () => {
    expect(schrittwahl.textnaeheGewicht).toBe(0);
    const nah = { ...anfrage, semanticScores: { fishbowl: 1 } } as MatchRequest;
    const vorher = methoden(plan(mit, anfrage));
    expect(vorher).not.toContain('fishbowl');
    expect(methoden(plan(mit, nah))).toEqual(vorher);
    try {
      schrittwahl.textnaeheGewicht = 20;
      expect(methoden(plan(mit, nah))).toContain('fishbowl');
    } finally {
      schrittwahl.textnaeheGewicht = 0;
    }
  });

  it('Schrittwahl: v3 ist der Standard (Messung 31.12.), die Arten ändern nur die Methoden, nicht die Schritte', () => {
    expect(schrittwahl.art).toBe('v3');
    const v3 = plan(mit, anfrage);
    try {
      schrittwahl.art = 'heute';
      const vorher = plan(mit, anfrage);
      for (const art of ['v1', 'v2', 'v3'] as const) {
        schrittwahl.art = art;
        const r = plan(mit, anfrage);
        expect(r.schritte!.map((s) => s.schrittId ?? s.label)).toEqual(vorher.schritte!.map((s) => s.schrittId ?? s.label));
        expect(r.schritte!.every((s) => s.baustein)).toBe(true);
      }
      expect(methoden(v3)).not.toEqual(methoden(vorher));
    } finally {
      schrittwahl.art = 'v3';
    }
  });

  it('Phasenteil (Merkmale je Phase) wirkt nur auf Wunsch und nur mit Methodenwerten', () => {
    expect(schrittwahl.phasenteil).toBe(false);
    expect(data.phasenteil?.variante).toBe('b-ohne');
    const vorher = plan(mit, anfrage);
    try {
      schrittwahl.phasenteil = true;
      const r = plan(mit, anfrage);
      expect(r.schritte!.map((s) => s.schrittId ?? s.label)).toEqual(vorher.schritte!.map((s) => s.schrittId ?? s.label));
      expect(methoden(r)).not.toEqual(methoden(vorher));
      const ohneMerkmale = { text, zieltyp: 'urteilsbildung' };
      expect(methoden(plan(mit, ohneMerkmale))).toEqual(methoden(plan(ohne, ohneMerkmale)));
    } finally {
      schrittwahl.phasenteil = false;
    }
  });

  it('Schrittwahl zum Messen: gelesene Stundenmerkmale zählen nur auf Wunsch', () => {
    expect(schrittwahl.gelesen).toBe(false);
    const verteilung = Object.fromEntries(Object.entries(merkmale).map(([f, w]) => [f, { [String(w)]: 0.9 }]));
    const a = { text, zieltyp: 'urteilsbildung', merkmalsverteilung: verteilung } as MatchRequest;
    const bisher = plan(mit, a);
    expect(bisher.schritte!.flatMap((s) => s.begruendung?.dafuer ?? []).join()).not.toContain('ausgewerteten');
    try {
      schrittwahl.gelesen = true;
      expect(plan(mit, a).schritte!.flatMap((s) => s.begruendung?.dafuer ?? []).join()).toContain('ausgewerteten');
    } finally {
      schrittwahl.gelesen = false;
    }
  });

  it('nennt die Merkmale, die für eine Methode sprechen', () => {
    const gruende = plan(mit, anfrage).schritte!.flatMap((s) => s.begruendung?.dafuer ?? []);
    expect(gruende.some((g) => /^nach ausgewerteten Unterrichtsbeispielen sprechen dafür: .+ „.+“/.test(g))).toBe(true);
    expect(plan(ohne, anfrage).schritte!.flatMap((s) => s.begruendung?.dafuer ?? []).join()).not.toContain('ausgewerteten');
  });

  it('das gelesene Fach ordnet die Methoden mit, wenn die Tabelle es gewichtet', () => {
    // Fach ist kein Merkmal der Elemente; es geht nur in die Tabelle, so wie der Stundenleser es liefert (OEH-Name).
    const t = data.methodenwerte!;
    const stark = { ...t, gewichte: { ...t.gewichte, 'fach=Testfach': { 'reichweite=r4': 40 } } };
    const d = { ...data, methodenwerte: stark };
    const m = createMatcher(d, createValidator(d));
    const a = { ...anfrage, text: text.replace('90', '45') };
    const ohneFach = plan(m, a).grossformen!.map((g) => g.baustein);
    const mitFach = plan(m, { ...a, merkmalsverteilung: { fach: { Testfach: 1 } } } as MatchRequest).grossformen!;
    expect(mitFach.map((g) => g.baustein)).not.toEqual(ohneFach);
    for (const g of mitFach) expect(data.bausteine.find((x) => x.kennung === g.baustein)!.reichweite).toBe('r4');
    expect(mitFach[0].gruende).toContain('Fach „Testfach“');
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

describe('Merkmale der Elemente in der Planung', () => {
  const dir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../../data');
  const data = loadFmtData(dir);
  const roh = JSON.parse(fs.readFileSync(path.join(dir, 'elementmerkmale.json'), 'utf8'));
  const mitGewicht = (gewichte: Record<string, [number, number]>) => {
    const d = { ...data, elementwahl: elementwahlAus(roh, { version: 1, arten: { methode: gewichte } }) };
    return createMatcher(d, createValidator(d));
  };
  const text = 'Politik, Klasse 9, 90 Minuten: Die Lernenden beurteilen in Gruppen, ob ein Tempolimit sinnvoll ist.';
  const anfrage = {
    modus: 'ablauf',
    text,
    zieltyp: 'urteilsbildung',
    ausgangspunkt: 'streitfrage',
    arbeitsgegenstand: 'positionen',
    hauptarbeitsform: 'diskutieren-abwaegen',
    sozialform: 'gruppen-gleich'
  } as MatchRequest;
  const gross = Object.entries(roh.elemente as Record<string, Record<string, string[]>>).filter(([k]) => k.startsWith('methode:'));
  // A value of the feature that some methods have at their core and others rule out.
  const wert = (gross.find(([, p]) => p.beurteilung?.some((w) => !/^[+-]/.test(w)))![1].beurteilung.find((w) => !/^[+-]/.test(w)))!;

  it('prüft das Feld merkmale gegen die Merkmale der Elemente', () => {
    const m = mitGewicht({ beurteilung: [1, -1] });
    expect(() => m.zuordnen({ ...anfrage, merkmale: { unsinn: 'x' } })).toThrow(/unbekanntes Merkmal „unsinn“/);
    expect(() => m.zuordnen({ ...anfrage, merkmale: { beurteilung: 'gibtesnicht' } })).toThrow(/unbekannter Wert/);
    expect((m.schema() as { properties: Record<string, { type?: string }> }).properties.merkmale.type).toBe('object');
  });

  it('ein Merkmal mit Gewicht ordnet die Großformen um und wird als Grund genannt', () => {
    const ohne = (mitGewicht({}).zuordnen({ ...anfrage, merkmale: { beurteilung: wert } }) as AblaufMatchResult).grossformen!.map((g) => g.baustein);
    const r = mitGewicht({ beurteilung: [8, -8] }).zuordnen({ ...anfrage, merkmale: { beurteilung: wert } }) as AblaufMatchResult;
    expect(r.grossformen!.map((g) => g.baustein)).not.toEqual(ohne);
    const erste = r.grossformen![0];
    expect(roh.elemente[`methode:${erste.baustein}`].beurteilung).toContain(wert);
    expect(erste.gruende.join()).toMatch(/passt zum Merkmal .+ „.+“/);
  });

  it('ohne Angabe zum Merkmal ändert sein Gewicht nichts', () => {
    const a = (m: ReturnType<typeof mitGewicht>) => ({ ...(m.zuordnen(anfrage) as AblaufMatchResult), dauerMs: 0 });
    expect(a(mitGewicht({ beurteilung: [8, -8] }))).toEqual(a(mitGewicht({})));
  });
});

describe('Gewicht je Stundenmerkmal (data/merkmalfaktoren.json)', () => {
  const mit: Methodenwerte = { ...T, merkmalFaktoren: { sozialform: 2, kette: 0.5 } };

  it('hebt den Beitrag des Merkmals im Wert, nicht den Grundwert', () => {
    expect(methodenwert(T, ['sozialform=partner'], b('b'))).toBeCloseTo(0.5 + 2.05);
    expect(methodenwert(mit, ['sozialform=partner'], b('b'))).toBeCloseTo(0.5 + 2 * 2.05);
  });

  it('gilt ebenso für die Begründung: genannte Beiträge ergeben zusammen den Wert', () => {
    const methode = b('b');
    const gruende = methodenwertGruende(mit, ['sozialform=partner'], methode);
    expect(0.5 + gruende.reduce((x, g) => x + g.beitrag, 0)).toBeCloseTo(methodenwert(mit, ['sozialform=partner'], methode));
    const mittel = mittlereBeitraege(mit, [methode]);
    expect(mittel['sozialform=partner']).toBeCloseTo(2 * 2.05);
    // Was jede Methode gleich hebt, ist auch mit Gewicht kein Grund.
    expect(methodenwertGruende(mit, ['sozialform=partner'], methode, mittel)).toEqual([]);
  });

  it('ist Standard, gilt für jedes Stundenmerkmal und bleibt zwischen halb und doppelt', () => {
    const w = loadFmtData(path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../../data')).methodenwerte!;
    const faktoren = w.merkmalFaktoren!;
    expect(Object.values(faktoren).every((f) => f >= 0.5 && f <= 2)).toBe(true);
    const felder = new Set(Object.keys(w.gewichte).map((k) => k.split('=')[0]));
    expect(Object.keys(faktoren).filter((f) => !felder.has(f))).toEqual([]);
  });
});
