import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterEach, describe, expect, it } from 'vitest';
import { kontextMalus, kontextSperre, regelWerte, type MalusKontext } from '../src/kontextmalus.js';
import { createMatcher, schrittwahl } from '../src/zuordnung.js';
import { createValidator } from '../src/validate.js';
import { loadFmtData } from '../src/load-data.js';
import type { AblaufMatchResult, MatchRequest } from '../src/types.js';

const data = loadFmtData(path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../../data'));
const b = (k: string) => data.bausteine.find((x) => x.kennung === k)!;
const kontext = (mehr: Partial<MalusKontext> = {}) =>
  ({
    bildungsstufe: 'sek1', ohneInternet: false, idx: 1, schritte: 4, verwendet: new Set(), genannt: new Set(),
    bausteine: new Map(data.bausteine.map((x) => [x.kennung, x])), signale: { gilt: () => false }, budget: 90, bereich: '',
    darbietung: () => false, werte: regelWerte(data.schemes), ...mehr
  }) as unknown as MalusKontext;

afterEach(() => {
  schrittwahl.abzugImWert = 0;
  schrittwahl.preisStattSperre = false;
});

describe('Abzüge im Wert', () => {
  it('unterscheidet Sperren (Sicherheit, Stufe, Technik, Zeit) von Abzügen mit Preis (Anlass, Stellung im Ablauf, Vielfalt)', () => {
    const brainstorming = b('brainstorming');
    expect(brainstorming.anlass).toContain('kreativ');
    expect(kontextMalus(brainstorming, kontext())).toBeGreaterThanOrEqual(3);
    expect(kontextSperre(brainstorming, kontext())).toBe(0);
    const gefahr = data.bausteine.find((x) => (x.anlass || []).includes('gefahrstoff') || (x.anlassUnpassend || []).includes('gefahrstoff'))!;
    const mitGefahr = kontext({ signale: { gilt: (s: string) => s === 'gefahrstoff' && (gefahr.anlassUnpassend || []).includes('gefahrstoff') } as never });
    expect(kontextSperre(gefahr, mitGefahr)).toBeGreaterThanOrEqual(3);
    const klassen = data.bausteine.find((x) => (x.mindestKlasse ?? 0) >= 8)!;
    expect(kontextSperre(klassen, kontext({ signale: { gilt: () => false, klasse: 5 } as never }))).toBeGreaterThanOrEqual(3);
  });

  it('sperrt weiter bei Schutz und Schriftsprache und wo Gegenstand oder Fach fehlen; nur Arbeitsweisen haben einen Preis', () => {
    const gilt = (...an: string[]) => kontext({ signale: { gilt: (s: string) => an.includes(s) } as never });
    for (const s of ['schrift-gering', 'gefahrstoff', 'theorie-wirtschaft-ethik']) {
      const unpassend = data.bausteine.find((x) => x.anlassUnpassend?.includes(s))!;
      expect(kontextSperre(unpassend, gilt(s)), s).toBeGreaterThanOrEqual(3);
    }
    for (const s of ['theater', 'karikatur', 'beratungskontext']) {
      const gebunden = data.bausteine.find((x) => x.anlass?.length === 1 && x.anlass[0] === s)!;
      expect(kontextSperre(gebunden, kontext()), s).toBeGreaterThanOrEqual(3);
    }
    for (const s of ['kreativ', 'kontroverse', 'debatte']) {
      const arbeitsweise = data.bausteine.find((x) => x.anlass?.length === 1 && x.anlass[0] === s)!;
      expect(kontextMalus(arbeitsweise, kontext()) - kontextSperre(arbeitsweise, kontext()), s).toBeGreaterThan(0);
    }
  });

  it('sperrt Bewegungsmethoden ohne Bewegungskontext weiter: Ihnen fehlt der Gegenstand', () => {
    const bewegung = b('teil-ganz-ueben');
    expect(bewegung.aufgabe).toContain('psychomotorik');
    expect(kontextSperre(bewegung, kontext())).toBeGreaterThanOrEqual(3);
    expect(kontextSperre(bewegung, kontext({ signale: { gilt: (s: string) => s === 'praktisch-motorisch' } as never }))).toBe(0);
  });

  it('sperrt benotende Methoden weiter, wenn keine Leistungsüberprüfung gefragt ist', () => {
    const benotend = data.bausteine.find((x) => x.feedback?.includes('summativ'))!;
    expect(kontextSperre(benotend, kontext())).toBeGreaterThanOrEqual(3);
  });

  it('wertet jeden Anlass, den eine Methode als unpassend nennt (Teilhabe, Hören, Schutz)', () => {
    const gilt = (an: string) => kontext({ signale: { gilt: (s: string) => s === an } as never });
    for (const s of new Set(data.bausteine.flatMap((x) => x.anlassUnpassend ?? []))) {
      for (const x of data.bausteine.filter((y) => y.anlassUnpassend?.includes(s))) expect(kontextSperre(x, gilt(s)), `${x.kennung} bei ${s}`).toBeGreaterThanOrEqual(3);
    }
  });

  it('zieht Abzüge auf Wunsch vom Wert ab und lässt Anlassmethoden mit Preis zu; im Standard ändert sich nichts', () => {
    const m = createMatcher(data, createValidator(data));
    const a = {
      modus: 'ablauf', text: 'Chemie Klasse 9, Schülerversuch zu Säuren und Basen', zieltyp: 'experiment', ausgangspunkt: 'sachfrage',
      sozialform: 'gruppen-gleich', vorlauf: 'keiner'
    } as unknown as MatchRequest;
    const brueche = {
      modus: 'ablauf', text: 'Mathematik Klasse 6, 45 Minuten: Brüche addieren mit ungleichem Nenner', zielart: 'prozeduren', ausgangspunkt: 'sachfrage',
      merkmale: { arbeitsgegenstand: 'aufgaben', material: 'aufgaben' }
    } as unknown as MatchRequest;
    const kand = (r = a) => (m.zuordnen(r) as AblaufMatchResult).schritte!.map((s) => [s.baustein, ...(s.alternativen ?? [])]);
    const vorher = kand();
    schrittwahl.abzugImWert = 4;
    const mitAbzug = kand();
    expect(mitAbzug).not.toEqual(vorher);
    // Gegen hohe Abzüge kommt keine gesperrte Methode an, gegen kleine schon.
    schrittwahl.abzugImWert = 0.1;
    const kleinerPreis = kand(brueche);
    schrittwahl.preisStattSperre = true;
    expect(kand(brueche)).not.toEqual(kleinerPreis);
    schrittwahl.abzugImWert = 0;
    schrittwahl.preisStattSperre = false;
    expect(kand()).toEqual(vorher);
  });
});
