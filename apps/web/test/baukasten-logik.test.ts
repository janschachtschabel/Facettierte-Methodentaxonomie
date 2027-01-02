/**
 * Paket 7, Logik hinter der Zeitleiste: Breiten und Lineal, Teilgruppen-Spur (nur Abweichungen), Ablauf nach Rollen,
 * alternative Zusammenstellungen (höchstens drei, verschieden), Tauschkandidaten (nur im Rahmen der Phase), eine Rückfrage.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, it, expect } from 'vitest';
import { createMatcher, createValidator, type CatalogBundle, type FmtData } from '@fmt/core';
import type { Arrangement, Baustein, MatchResult, PhasenAntwort, ReplacementCandidate, ZweiterPlan } from '@fmt/core';
import { linealMarken, naechsterIndex, spaltenVorlage, zeitleistenModell, zeitSummen } from '../src/planner/zeitleiste.js';
import { ablehnSchluessel, teilgruppenSpur, zellenAn } from '../src/planner/teilgruppenSpur.js';
import { ablaufNachRollen, BEGLEITUNG_LEHRKRAFT, rolleVonSchritt, rollenZeilen, schritteNachRollen } from '../src/planner/ablaufRollen.js';
import { ablaufSchritte, alsZusammenstellung, alternativeZusammenstellungen, inSchritten, unterschiede } from '../src/planner/alternativen.js';
import { tauschKandidaten } from '../src/planner/tauschKandidaten.js';
import { angebotStattSprung, ausTextWerte, eineRueckfrage, klassenUebersicht } from '../src/planner/rueckfrage.js';
import type { ScenarioPhaseRow } from '../src/planner/scenarioModel.js';
import { hilfeAlsMaterial } from '../src/planner/differentiationFlow.js';

const zeile = (key: string, min: number, extra: Partial<ScenarioPhaseRow> = {}): ScenarioPhaseRow =>
  ({ key, orderLabel: key.replace('step-', ''), stepIndex: 0, isNestedSlot: false, phaseLabel: `Phase ${key}`, durationMin: min, methodId: `m-${key}`, methodName: `Methode ${key}`, ...extra }) as ScenarioPhaseRow;

describe('Zeitleiste: Strecke, Breiten, Lineal, Tastatur', () => {
  it('Breite proportional zur Dauer, mit Mindestbreite; sehr kurze Phasen bleiben lesbar', () => {
    expect(spaltenVorlage([10, 25, 3])).toBe('minmax(var(--bk-block-min), 10fr) minmax(var(--bk-block-min), 25fr) minmax(var(--bk-block-min), 3fr)');
    expect(spaltenVorlage([0], '80px')).toBe('minmax(80px, 1fr)');
  });

  it('Lineal an den Phasengrenzen', () => {
    expect(linealMarken([10, 25, 30, 15, 10])).toEqual({ starts: [0, 10, 35, 65, 80], ende: 90 });
  });

  it('Wiederkehr und Begleitstrang stehen neben dem Hauptablauf, Slots und weitere Zweige unter ihrer Phase', () => {
    const m = zeitleistenModell([
      zeile('step-0', 10),
      zeile('step-1', 20),
      zeile('step-1-slot-a', 8, { isNestedSlot: true }),
      zeile('step-2-alt-0', 15),
      zeile('step-2-alt-1', 15),
      zeile('parallel-0', 5, { orderLabel: '═' }),
      zeile('wiederkehr', 0, { orderLabel: '◆' })
    ]);
    expect(m.haupt.map((p) => p.key)).toEqual(['step-0', 'step-1', 'step-2-alt-0']);
    expect(m.haupt[1].eingebettet).toEqual(['step-1-slot-a']);
    expect(m.haupt[2].zweige).toEqual(['step-2-alt-1']);
    expect(m.neben.map((n) => n.art)).toEqual(['begleit', 'wiederkehr']);
    expect(m.gesamt).toBe(45);
  });

  it('zwei Zeitsummen: beschriftet, wo Hauptablauf und Gesamtdauer abweichen (Kleinigkeit 8)', () => {
    const mitNeben = zeitleistenModell([zeile('step-0', 100), zeile('step-1', 115), zeile('parallel-0', 20, { orderLabel: '═' }), zeile('wiederkehr', 18, { orderLabel: '◆' })]);
    expect(zeitSummen(mitNeben, 253)).toEqual({
      gleich: false,
      haupt: 215,
      gesamt: 253,
      zusatz: 'Begleitstrang und Wiederkehr',
      text: 'Hauptablauf 215 min, mit Begleitstrang und Wiederkehr 253 min'
    });
    const ohne = zeitleistenModell([zeile('step-0', 10), zeile('step-1', 20)]);
    expect(zeitSummen(ohne, 30)).toMatchObject({ gleich: true, text: '30 min' });
    // Ohne Nebenphase und doch verschieden (etwa Zweige): neutral „insgesamt“.
    expect(zeitSummen(ohne, 40).text).toBe('Hauptablauf 30 min, insgesamt 40 min');
    expect(zeitSummen(zeitleistenModell([zeile('step-0', 10), zeile('wiederkehr', 6, { orderLabel: '◆' })]), 16).zusatz).toBe('Wiederkehr');
  });

  it('Pfeiltasten wandern, am Rand bleibt die Auswahl', () => {
    expect(naechsterIndex(0, 'ArrowRight', 3)).toBe(1);
    expect(naechsterIndex(2, 'ArrowRight', 3)).toBe(2);
    expect(naechsterIndex(0, 'ArrowLeft', 3)).toBe(0);
    expect(naechsterIndex(1, 'End', 3)).toBe(2);
    expect(naechsterIndex(1, 'a', 3)).toBe(1);
  });
});

const antwort = (stepKey: string, art: PhasenAntwort['antwort'], hilfen: string[] = []): PhasenAntwort => ({
  stepKey,
  groupId: 'daz',
  groupLabel: 'DaZ',
  antwort: art,
  grund: 'g',
  hilfen: hilfen.map((h) => ({ id: h, name: h, abbau: 'später' })) as PhasenAntwort['hilfen'],
  alternativen: []
});

describe('Teilgruppen-Spur: nur Abweichungen', () => {
  const pruefung = {
    antworten: [antwort('a', 'passt'), antwort('b', 'hilfe', ['Wortliste']), antwort('c', 'tausch')],
    vorschlaege: [{ stepKey: 'c', groupId: 'daz', vonKennung: 'x', vonName: 'X', zuKennung: 'y', zuName: 'Ypsilon' }],
    hinweise: {}
  } as never;
  const basis = { groupId: 'daz', phasen: ['a', 'b', 'c'], pruefung, subgroupMethods: {}, generatedMaterials: [], abgelehnt: new Set<string>(), methodName: (k: string) => k.toUpperCase() };

  it('„wie alle“ wo nichts anders ist; Hilfe und andere Methode als offene Entscheidung', () => {
    const s = teilgruppenSpur(basis);
    expect(s.zellen.map((z) => z.art)).toEqual(['gleich', 'hilfe', 'tausch']);
    expect(s.zellen[1].text).toBe('Hilfe: Wortliste');
    expect(s.zellen[2].text).toBe('Andere Methode: Ypsilon');
    expect(s.abweichungen).toBe(2);
    expect(s.offen).toBe(2);
  });

  it('übernommen, abgelehnt und von Hand eingetragen', () => {
    const s = teilgruppenSpur({
      ...basis,
      subgroupMethods: { c: { daz: 'y' }, a: { daz: 'z' } },
      generatedMaterials: [],
      abgelehnt: new Set([ablehnSchluessel('b', 'daz')])
    });
    expect(s.zellen.map((z) => z.status)).toEqual(['uebernommen', 'abgelehnt', 'uebernommen']);
    expect(s.zellen[0]).toMatchObject({ art: 'eigen', text: 'Eigene Methode: Z' });
    expect(s.offen).toBe(0);
  });

  it('ohne Prüfung nur, was von Hand eingetragen ist', () => {
    const s = teilgruppenSpur({ ...basis, pruefung: null });
    expect(s.geprueft).toBe(false);
    expect(s.zellen.every((z) => z.art === 'gleich')).toBe(true);
  });

  it('ohne Prüfung bleiben übernommene Hilfen sichtbar, aus dem übernommenen Material (W3)', () => {
    const material = hilfeAlsMaterial({ ...antwort('b', 'hilfe', ['Wortliste', 'Satzanfänge']), groupLabel: 'DaZ: Anfang' }, 'B · Methode');
    const s = teilgruppenSpur({
      ...basis,
      pruefung: null,
      generatedMaterials: [material, { ...material, id: 'x', groupId: 'andere', stepKey: 'a' }],
      subgroupMethods: { c: { daz: 'y' } }
    });
    expect(s.geprueft).toBe(false);
    expect(s.zellen.map((z) => [z.art, z.status])).toEqual([
      ['gleich', 'uebernommen'],
      ['hilfe', 'uebernommen'],
      ['eigen', 'uebernommen']
    ]);
    expect(s.zellen[1].text).toBe('Hilfe: Wortliste, Satzanfänge');
    // Nichts Offenes ohne Prüfung: offen sind nur Vorschläge einer Prüfung.
    expect(s.offen).toBe(0);
  });
});

describe('Teilgruppen-Spur: eingebettete Methoden, Zweige und Phasen außerhalb des Hauptablaufs (W2)', () => {
  const p = (antworten: PhasenAntwort[], vorschlaege: unknown[] = []) => ({ antworten, vorschlaege, hinweise: {} }) as never;
  const basis = {
    groupId: 'daz',
    phasen: ['step-0', 'step-1', 'step-2-alt-0'],
    unter: { 'step-1': ['step-1-slot-sicherung'], 'step-2-alt-0': ['step-2-alt-1'] },
    neben: ['parallel-0', 'wiederkehr'],
    ortName: (k: string) => (k.includes('slot') ? 'Eingebettet: Sicherung' : k.includes('alt-1') ? 'Zweig: Zweite' : undefined),
    subgroupMethods: {},
    generatedMaterials: [],
    abgelehnt: new Set<string>(),
    methodName: (k: string) => k.toUpperCase()
  };

  it('eine Abweichung nur in der eingebetteten Methode steht an der Elternphase; „wie alle“ gilt dann nicht', () => {
    const s = teilgruppenSpur({ ...basis, pruefung: p([antwort('step-0', 'passt'), antwort('step-1', 'passt'), antwort('step-1-slot-sicherung', 'hilfe', ['Wortliste'])]) });
    expect(s.zellen.map((z) => z.stepKey)).toEqual(['step-0', 'step-1', 'step-2-alt-0']);
    expect(s.zellen[1]).toMatchObject({ art: 'hilfe', text: 'Hilfe: Wortliste', status: 'offen' });
    expect(s.zellen[1].teile?.map((t) => t.stepKey)).toEqual(['step-1-slot-sicherung']);
    expect(s.zellen[1].teile?.[0].ort).toBe('Eingebettet: Sicherung');
    expect(s.abweichungen).toBe(1);
    expect(s.offen).toBe(1);
  });

  it('mehrere Abweichungen an einer Stelle: die Zelle nennt die Zahl, alle Teile bleiben einzeln entscheidbar', () => {
    const s = teilgruppenSpur({
      ...basis,
      pruefung: p(
        [antwort('step-2-alt-0', 'hilfe', ['Bildkarten']), antwort('step-2-alt-1', 'tausch')],
        [{ stepKey: 'step-2-alt-1', groupId: 'daz', vonKennung: 'x', vonName: 'X', zuKennung: 'y', zuName: 'Ypsilon' }]
      ),
      abgelehnt: new Set([ablehnSchluessel('step-2-alt-0', 'daz')])
    });
    const z = s.zellen[2];
    expect(z.art).toBe('mehrere');
    expect(z.text).toBe('2 Abweichungen');
    expect(z.status).toBe('offen');
    expect(z.teile?.map((t) => [t.stepKey, t.art, t.status])).toEqual([
      ['step-2-alt-0', 'hilfe', 'abgelehnt'],
      ['step-2-alt-1', 'tausch', 'offen']
    ]);
    expect(zellenAn(s, 'step-2-alt-0').map((t) => t.stepKey)).toEqual(['step-2-alt-0', 'step-2-alt-1']);
    expect(s.abweichungen).toBe(2);
    expect(s.offen).toBe(1);
  });

  it('Begleitstrang und Wiederkehr zählen mit und sind über ihren Schlüssel zu finden', () => {
    const s = teilgruppenSpur({ ...basis, pruefung: p([antwort('step-0', 'passt'), antwort('wiederkehr', 'hilfe', ['Satzanfänge'])]) });
    expect(s.zellen.every((z) => z.art === 'gleich')).toBe(true);
    expect(s.abweichungen).toBe(1);
    expect(s.offen).toBe(1);
    expect(zellenAn(s, 'wiederkehr')).toMatchObject([{ stepKey: 'wiederkehr', art: 'hilfe', status: 'offen' }]);
    // Geprüft, ohne Abweichung: die Nebenphase arbeitet wie alle (nicht „Noch nicht geprüft“).
    expect(zellenAn(s, 'parallel-0')).toMatchObject([{ stepKey: 'parallel-0', art: 'gleich' }]);
  });

  it('„wie alle“ nur, wenn wirklich keine Antwort abweicht', () => {
    const s = teilgruppenSpur({ ...basis, pruefung: p([antwort('step-0', 'passt'), antwort('step-1-slot-sicherung', 'passt'), antwort('wiederkehr', 'passt')]) });
    expect(s.abweichungen).toBe(0);
    expect(zellenAn(s, 'step-1')).toMatchObject([{ stepKey: 'step-1', art: 'gleich' }]);
  });
});

describe('Ablauf nach Rollen', () => {
  it('liest aus dem Wortlaut, wer handelt', () => {
    expect(rolleVonSchritt('Stammgruppen bilden und Teilthemen verteilen')).toBe('lehrkraft');
    expect(rolleVonSchritt('Expertengruppen erarbeiten je ein Teilthema')).toBe('lernende');
    expect(rolleVonSchritt('Lernende füllen ihn in wenigen Minuten aus')).toBe('lernende');
    expect(rolleVonSchritt('Gemeinsame Auswertung und Synthese im Abschlussplenum')).toBe('gemeinsam');
    expect(rolleVonSchritt('3 bis 5 Tische mit Papier-Tischdecken und Leitfragen vorbereiten')).toBe('vorbereitung');
    expect(rolleVonSchritt('Plenumssicherung: Lehrkraft gleicht die Hypothesen ab')).toBe('lehrkraft');
    expect(rolleVonSchritt('Stufe 3: Lernende benennen den Gegenstand')).toBe('lernende');
  });

  it('je Schritt eine Zeile für Lehrkraft und Lernende; Begleitung ist als ergänzt markiert', () => {
    const s = schritteNachRollen(['Stammgruppen bilden und Teilthemen verteilen', 'Expertengruppen erarbeiten je ein Teilthema']);
    expect(s[0]).toMatchObject({ nr: 1, lehrkraft: 'Stammgruppen bilden und Teilthemen verteilen', ergaenzt: 'lernende' });
    expect(s[1]).toMatchObject({ nr: 2, lernende: 'Expertengruppen erarbeiten je ein Teilthema', lehrkraft: BEGLEITUNG_LEHRKRAFT, ergaenzt: 'lehrkraft' });
  });

  it('Druckzeilen nennen Rollen und Teilgruppen', () => {
    const a = ablaufNachRollen(['Expertengruppen erarbeiten je ein Teilthema'], [{ gruppe: 'DaZ', art: 'hilfe', text: 'Wortliste', uebernommen: true }]);
    // Die allgemeine Begleitung der anderen Rolle steht nicht in jeder Zeile.
    expect(rollenZeilen(a)).toEqual(['1. Lernende: Expertengruppen erarbeiten je ein Teilthema', 'DaZ: Wortliste']);
  });
});

const arr = (teile: Array<[string, number]>): Arrangement =>
  ({ typ: 'Arrangement', name: 'x', reichweite: 'r2', ablauf: { typ: 'Sequenz', teile: teile.map(([b, d]) => ({ typ: 'Einsatz', baustein: b, dauerMin: d })) } }) as Arrangement;
const ergebnis = (a: Arrangement) => ({ modus: 'ablauf', arrangement: a }) as MatchResult;

describe('Alternative Zusammenstellungen', () => {
  it('höchstens drei, verschieden, ohne den aktuellen Ablauf', () => {
    const aktuell = arr([['a', 10], ['b', 20]]);
    const folge = [aktuell, arr([['a', 10], ['c', 20]]), arr([['a', 10], ['c', 20]]), arr([['d', 10], ['b', 20]]), arr([['e', 30]]), arr([['f', 30]])];
    const z = alternativeZusammenstellungen((v) => ergebnis(folge[v % folge.length]), aktuell);
    expect(z).toHaveLength(3);
    expect(z.map((x) => x.variante)).toEqual([1, 3, 4]);
    expect(new Set(z.map((x) => JSON.stringify(x.arrangement.ablauf))).size).toBe(3);
  });

  it('weniger, wenn der Kern nicht mehr liefert', () => {
    const aktuell = arr([['a', 10]]);
    expect(alternativeZusammenstellungen(() => ergebnis(aktuell), aktuell)).toEqual([]);
  });

  it('der zweite Plan des Kerns steht mit seiner Annahme da, aber nie als Kopie des aktuellen Ablaufs', () => {
    const neu = arr([['a', 10], ['c', 20]]);
    const z = { ergebnis: ergebnis(neu), merkmal: 'sozialform', wert: 'partner', merkmalName: 'Sozialform', wertName: 'Partnerarbeit', geaendert: 1 } as ZweiterPlan;
    const [eine] = alsZusammenstellung(z, arr([['a', 10], ['b', 20]]));
    expect(eine.annahme).toEqual({ merkmal: 'Sozialform', wert: 'Partnerarbeit' });
    expect(eine.arrangement).toBe(neu);
    expect(alsZusammenstellung(z, neu)).toEqual([]);
    expect(alsZusammenstellung(null, neu)).toEqual([]);
  });

  it('eine Suche in Schritten liefert ihr Ergebnis und hört auf, sobald sie abgebrochen ist', async () => {
    let schritte = 0;
    const suche = function* () {
      for (let i = 0; i < 3; i++) {
        schritte++;
        yield;
      }
      return 'fertig';
    };
    expect(await inSchritten(suche())).toBe('fertig');
    expect(schritte).toBe(3);
    schritte = 0;
    expect(await inSchritten(suche(), () => schritte >= 1)).toBeNull();
    expect(schritte).toBe(1);
  });

  it('Unterschied in Sätzen', () => {
    const name = (k: string) => k.toUpperCase();
    expect(unterschiede(ablaufSchritte(arr([['a', 10], ['b', 20]])), ablaufSchritte(arr([['a', 15], ['c', 20], ['d', 5]])), name)).toEqual([
      'Phase 1: 15 statt 10 Minuten',
      'Phase 2: C statt B',
      'Zusätzlich Phase 3: D'
    ]);
  });
});

const block = (kennung: string, p: Partial<Baustein> = {}): Baustein =>
  ({ kennung, name: kennung.toUpperCase(), lernfunktion: ['erarbeitung'], dauerMin: 10, dauerMax: 30, gruppeMin: 2, gruppeMax: 40, ...p }) as Baustein;
const kand = (b: string, dauerMin = 20): ReplacementCandidate => ({ baustein: b, name: b, dauerMin, warnungen: [], raumbedarf: [], schriftbedarf: [] });

describe('Tauschkandidaten: nur, was in den Rahmen der Phase geht', () => {
  const aktuell = block('jetzt');
  const blocks = new Map(
    [
      aktuell,
      block('gleich'),
      block('anders', { lernfunktion: ['sicherung'] }),
      block('zulang', { dauerMin: 45, dauerMax: 90 }),
      block('klein', { gruppeMax: 6 }),
      block('konflikt'),
      block('gestuetzt'),
      block('ohnemax', { gruppeMax: null })
    ].map((b) => [b.kennung, b])
  );
  const klasse: Record<string, string> = { gleich: 'zu klären', konflikt: 'Konflikt', gestuetzt: 'gestützt', ohnemax: 'zu klären' };

  it('gleiche Lernfunktion, Dauer, Gruppengröße; kein Konflikt; gestützt zuerst', () => {
    const r = tauschKandidaten(['gleich', 'anders', 'zulang', 'klein', 'konflikt', 'gestuetzt', 'ohnemax'].map((k) => kand(k)), {
      aktuell,
      blocksById: blocks,
      dauerMin: 20,
      klassengroesse: 26,
      klasseVon: (k) => klasse[k]
    });
    expect(r.map((x) => x.baustein)).toEqual(['gestuetzt', 'gleich', 'ohnemax']);
    expect(r.every((x) => x.dauerMin === 20)).toBe(true);
  });

  it('mit der Rangfolge des Plans: deren Ordnung zuerst, der Rest nach Zusageklasse (31.12.)', () => {
    const r = tauschKandidaten(['gleich', 'konflikt', 'gestuetzt', 'ohnemax'].map((k) => kand(k)), {
      aktuell,
      blocksById: blocks,
      dauerMin: 20,
      klassengroesse: 26,
      klasseVon: (k) => klasse[k],
      rangfolge: ['ohnemax', 'konflikt', 'gleich']
    });
    expect(r.map((x) => x.baustein)).toEqual(['ohnemax', 'gleich', 'gestuetzt']);
  });

  it('Dauer wird eingepasst; nichts, wenn nichts in den Rahmen geht', () => {
    expect(tauschKandidaten([kand('gleich')], { aktuell, blocksById: blocks, dauerMin: 34 })[0].dauerMin).toBe(30);
    expect(tauschKandidaten([kand('anders'), kand('zulang')], { aktuell, blocksById: blocks, dauerMin: 20 })).toEqual([]);
  });
});

describe('Eine Rückfrage zur Zeit', () => {
  const fehlt = [
    { feld: 'zeit', label: 'Zeit' },
    { feld: 'anzahl', label: 'Anzahl' }
  ];
  it('zuerst die Lernhandlung, dann die Frage der Suche, dann die erste fehlende Angabe', () => {
    const liste = { art: 'liste' as const, antwort: { naechste_frage: { merkmal: 'participants', frage: 'Wie viele Lernende nehmen teil?', haelt_offen: 312 } } };
    expect(eineRueckfrage({ suchkern: true, handlung: '', handlungsFrage: 'Was tun?', suche: liste, fehlt })).toEqual({ art: 'handlung', frage: 'Was tun?' });
    expect(eineRueckfrage({ suchkern: true, handlung: 'act.explain', handlungsFrage: 'Was tun?', suche: liste, fehlt })).toEqual({
      art: 'suche',
      merkmal: 'participants',
      frage: 'Wie viele Lernende nehmen teil?',
      haeltOffen: 312
    });
    expect(eineRueckfrage({ suchkern: true, handlung: 'act.explain', handlungsFrage: 'x', suche: { art: 'liste', antwort: { naechste_frage: null } }, fehlt })).toEqual({
      art: 'pflicht',
      feld: 'zeit',
      frage: 'Fehlt noch: Zeit'
    });
    expect(eineRueckfrage({ suchkern: false, handlung: '', handlungsFrage: 'x', suche: { art: 'aus' }, fehlt: [] })).toBeNull();
  });

  it('Klassen: die häufigste einmal, „alle gleich“ nur wenn jede Methode sie trägt', () => {
    expect(klassenUebersicht(['zu klären', 'zu klären'])).toEqual({ haeufigste: 'zu klären', alleGleich: true, geprueft: 2 });
    expect(klassenUebersicht(['zu klären', 'Konflikt', 'zu klären'])).toMatchObject({ haeufigste: 'zu klären', alleGleich: false });
    expect(klassenUebersicht(['zu klären', undefined]).alleGleich).toBe(false);
    expect(klassenUebersicht([])).toEqual({ alleGleich: false, geprueft: 0 });
  });
});

describe('Aus dem Text übernehmen: nur, was der Text wirklich nennt (W4)', () => {
  const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..', '..');

  it('angenommene oder fehlende Werte werden nicht angeboten', () => {
    const res = {
      kriterien: { gruppe: 26, zeitMin: 45 },
      pflichtangaben: { fehlt: [], angenommen: [{ feld: 'zeit', wert: 45, grund: 'Keine Zeitangabe: 45 Minuten angenommen' }] }
    };
    expect(ausTextWerte(res)).toEqual({ gruppe: 26 });
    expect(ausTextWerte({ kriterien: { gruppe: 26, zeitMin: 90 }, pflichtangaben: { fehlt: ['anzahl'], angenommen: [] } })).toEqual({ zeitMin: 90 });
    expect(ausTextWerte({ kriterien: { gruppe: 26, zeitMin: 90 }, pflichtangaben: { fehlt: [], angenommen: [] } })).toEqual({ gruppe: 26, zeitMin: 90 });
    expect(ausTextWerte({ kriterien: { gruppe: 0, zeitMin: 'x' } })).toEqual({});
    expect(ausTextWerte(null)).toEqual({});
  });

  it('mit dem Kern: „Klasse 9 Mathe Satz des Pythagoras einführen und üben“ bietet keine 45 Minuten an', () => {
    const bundle = JSON.parse(fs.readFileSync(path.join(ROOT, 'dist-data', 'catalog.bundle.json'), 'utf8')) as CatalogBundle;
    const data = { ...bundle, VERSION: bundle.version } as unknown as FmtData;
    const matcher = createMatcher(data, createValidator(data));
    const res = matcher.zuordnen({ text: 'Klasse 9 Mathe Satz des Pythagoras einführen und üben' });
    expect(res.kriterien?.zeitMin).toBe(45);
    expect(ausTextWerte(res).zeitMin).toBeUndefined();
  });

  it('das Angebot ersetzt „Jetzt angeben“ nur bei Rückfragen zu Teilnehmerzahl oder Zeit', () => {
    expect(angebotStattSprung('participants')).toBe(true);
    expect(angebotStattSprung('available_time_seconds')).toBe(true);
    expect(angebotStattSprung('devices')).toBe(false);
    expect(angebotStattSprung('resource_capabilities')).toBe(false);
  });
});
