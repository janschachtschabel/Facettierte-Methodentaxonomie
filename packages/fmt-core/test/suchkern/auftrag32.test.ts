/**
 * Abnahme der Auftragsschicht 3.2 (AU1–AU13, K17–K19, H1–H5) gegen die Python-Referenz baukasten/auftrag32.py:
 * 1. die 52 Szenarien aus test/fixtures/fmt3/szenarien.json und die 100 aus szenarien100.json byteidentisch
 *    (json.dumps-Form; Goldantworten mit python -I aus der Referenz erzeugt, nie von Hand),
 * 2. Auftrag und Katalog bleiben unverändert, Antworten gültig nach auftrag_antwort_3.2.schema.json,
 * 3. ausgewählte Unit-Tests aus tests/test_auftrag32.py (Randfälle und Eingabefehler).
 */
import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { fileURLToPath } from 'node:url';
import Ajv2020 from 'ajv/dist/2020.js';
import { erstelleAuftrag32, type Auftrag32 } from '../../src/suchkern/auftrag32.js';
import { SuchkernKompositionFehler, type Katalog31 } from '../../src/suchkern/komposition31.js';
import { pythonJson } from '../../src/suchkern/pythonform.js';
import { FIX } from '../fixtures/fmt3/pfad.js';

const HIER = path.dirname(fileURLToPath(import.meta.url));
const DATA = path.resolve(HIER, '..', '..', '..', '..', 'data');
const lies = (p: string) => JSON.parse(fs.readFileSync(p, 'utf-8'));
const gz = (f: string) => JSON.parse(zlib.gunzipSync(fs.readFileSync(path.join(HIER, 'komposition', f))).toString('utf8'));
const begriffe = (vid: string): string[] => lies(path.join(DATA, 'fmt4', 'vokabulare', `${vid}.json`)).terms.map((t: { id: string }) => t.id);

const A = erstelleAuftrag32({ aktionen: begriffe('actions'), faehigkeiten: begriffe('capabilities'), lernfunktionen: begriffe('legacy_learning_functions') });
const ajv = new Ajv2020({ strict: false, allErrors: true });
const SCHEMA = ajv.compile(lies(FIX('schemas/auftrag-antwort.schema.json')));

type Gold = { id: string; ok?: unknown; fehler?: string };
type Datei = { bausteine: { id: string }[]; szenarien: { id: string; auftrag: Auftrag32 }[] };
const katalogAus = (d: Datei): Katalog31 => Object.fromEntries(d.bausteine.map((b) => [b.id, b]));

function lauf(auftrag: Auftrag32, katalog: Katalog31): Omit<Gold, 'id'> {
  try {
    return { ok: A.pruefeAuftrag(auftrag, katalog) };
  } catch (e) {
    if (e instanceof SuchkernKompositionFehler) return { fehler: e.message };
    throw e;
  }
}

for (const [datei, goldDatei, anzahl] of [['szenarien.json', 'auftrag_szenarien_3.2.json.gz', 52], ['szenarien100.json', 'auftrag_szenarien100_3.2.json.gz', 100]] as const) {
  describe(`Auftrag 3.2: ${datei} byteidentisch zur Referenz`, () => {
    const d: Datei = lies(FIX(datei));
    const kat = katalogAus(d);
    const gold: Gold[] = gz(goldDatei);
    it(`${anzahl} Szenarien`, () => expect([d.szenarien.length, gold.length]).toEqual([anzahl, anzahl]));
    d.szenarien.forEach((s, i) => {
      it(s.id, () => {
        expect(gold[i].id).toBe(s.id);
        const vorher = JSON.stringify([s.auftrag, kat]);
        const ist = lauf(s.auftrag, kat);
        expect(JSON.stringify([s.auftrag, kat]), `${s.id}: Eingabe verändert`).toBe(vorher);
        if (gold[i].fehler !== undefined) expect(ist.fehler).toBe(gold[i].fehler);
        else {
          expect(ist.fehler).toBeUndefined();
          expect(pythonJson(ist.ok)).toBe(pythonJson(gold[i].ok));
          expect(SCHEMA(JSON.parse(JSON.stringify(ist.ok))), `${s.id} ${JSON.stringify(SCHEMA.errors?.slice(0, 3))}`).toBe(true);
        }
      });
    });
  });
}

// ---------------------------------------------------------------- Unit-Tests aus tests/test_auftrag32.py

const D: Datei = lies(FIX('szenarien.json'));
const KAT = katalogAus(D);
const SZ = Object.fromEntries(D.szenarien.map((s) => [s.id, s]));
const auftrag = (nr: string): Auftrag32 => structuredClone(SZ[nr].auftrag);
const pruefe = (a: Auftrag32) => A.pruefeAuftrag(a, KAT);
const befund = (r: Record<string, any>, regel: string) => (r.befunde as { regel: string; ergebnis: string; text: string }[]).filter((b) => b.regel === regel);
const form = (feld: string, wert: unknown) => ({ feld, wert, stand: 'genannt', quelle: 'formular' });
const fehler = (f: () => unknown): string => {
  try {
    f();
  } catch (e) {
    expect(e).toBeInstanceOf(SuchkernKompositionFehler);
    return (e as Error).message;
  }
  throw new Error('kein Eingabefehler');
};

describe('Auftrag 3.2: Regeln (aus test_auftrag32.py)', () => {
  const abgewiesen: [Record<string, unknown>, string][] = [
    [{ feld: 'klassenklima', wert: 1, stand: 'genannt' }, "unbekanntes Feld 'klassenklima' (AU1)"],
    [{ feld: 'anzahl', wert: 24, stand: 'vermutet' }, 'Angabe anzahl: stand muss genannt | abgeleitet | angenommen | egal | unbekannt sein (AU1)'],
    [{ feld: 'anzahl', wert: 24, stand: 'egal' }, 'Angabe anzahl: egal hat keinen Wert (AU1)'],
    [{ feld: 'anzahl', stand: 'genannt', beleg: '24' }, 'Angabe anzahl: Wert fehlt (AU1)'],
    [{ feld: 'anzahl', wert: 24, stand: 'genannt' }, 'Angabe anzahl: Beleg None steht nicht im Text (AU2)'],
    [{ feld: 'anzahl', wert: 24, stand: 'genannt', beleg: '24 Kinder' }, "Angabe anzahl: Beleg '24 Kinder' steht nicht im Text (AU2)"],
    [{ feld: 'anzahl', wert: 30, stand: 'genannt', beleg: '25 Leute' }, "Angabe anzahl: Zahl [30] steht nicht im Beleg '25 Leute' (AU2)"],
    [{ feld: 'anzahl', wert: { min: 30, max: 25 }, stand: 'genannt', beleg: '25 Leute' }, 'Angabe anzahl: ganze Zahl ≥ 1 oder {min, max} (AU5)'],
    [{ feld: 'zeit', wert: 100, stand: 'abgeleitet', beleg: '1,5 Stunden', regel: { art: 'stunden_in_minuten', werte: [1.5] } },
      'Angabe zeit: stunden_in_minuten ergibt 90.0, angegeben ist [100] (AU2)'],
    [{ feld: 'zeit', wert: 90, stand: 'abgeleitet', beleg: '1,5 Stunden', regel: { art: 'schaetzung', werte: [1.5] } },
      'Angabe zeit: abgeleitet braucht regel (stunden_in_minuten | summe | produkt) mit Werten aus dem Beleg; alles andere ist eine Annahme (AU2)'],
    [{ feld: 'zeit', wert: 90, stand: 'angenommen' }, 'Angabe zeit: Annahme ohne Begründung (AU4)'],
    [{ feld: 'kontext', wert: { merkmal: 'F99', wert: 1 }, stand: 'genannt', beleg: '25' }, 'Angabe kontext: merkmal F01–F55 und wert (AU8)'],
    [{ feld: 'anzahl', wert: { min: 1, max: 200 }, stand: 'genannt', quelle: 'formular' }, 'Angabe anzahl: Spanne größer als 100 Werte (AU5)'],
    [{ feld: 'abstaende', wert: [{ von: 'a', bis: 'b' }], stand: 'genannt', quelle: 'formular' }, 'Angabe abstaende: je Eintrag von, bis und min_tage und/oder max_tage (K18)']
  ];
  for (const [angabe, meldung] of abgewiesen) {
    it(`Angabe abgewiesen: ${meldung.slice(0, 60)}`, () => {
      const a = { text: '25 Leute, 1,5 Stunden', angaben: [angabe] };
      const vorher = JSON.stringify(a);
      expect(fehler(() => pruefe(a))).toBe(meldung);
      expect(JSON.stringify(a)).toBe(vorher);
    });
  }

  it('Auftrag mit unbekanntem Feld und Abschnitt ohne einsatz', () => {
    expect(fehler(() => pruefe({ angaben: [], notiz: 1 }))).toBe("Auftrag: unbekannte Felder ['notiz']");
    expect(fehler(() => pruefe({ angaben: [], ablauf: { id: 'v', art: 'verwendung', baustein: 'x', abschnitt: 'a' } })))
      .toBe('v: ein Abschnitt braucht einsatz und abschnitt (K19)');
  });

  it('Ableitung rechnet nach; Zahlwort und „keine“ sind Belege', () => {
    const r = pruefe({ text: '25 Leute, 1,5 Stunden', angaben: [{ feld: 'zeit', wert: 90, stand: 'abgeleitet', beleg: '1,5 Stunden',
      regel: { art: 'stunden_in_minuten', werte: [1.5] } }] });
    expect(r.angaben.gesichert).toEqual(['zeit']);
    const z = pruefe({ text: 'zwölf Leute, keine Tablets', angaben: [{ feld: 'anzahl', wert: 12, stand: 'genannt', beleg: 'zwölf Leute' },
      { feld: 'ressource', wert: { id: 'tablet', kapazitaet: 0 }, stand: 'genannt', beleg: 'keine Tablets' }] });
    expect(z.angaben.gesichert).toEqual(['anzahl', 'ressource']);
  });

  it('leerer Auftrag ist Idee und nie Zusage', () => {
    const r = pruefe({ angaben: [] });
    expect([r.stufe, r.status, r.full_plan_validated, r.naechste_frage.feld]).toEqual(['idee', 'bedingt', false, 'handlungen']);
    expect(r.pruefbereich).toEqual({ anzahl: [1, 60], genannt: false, ohne_konflikt: [[1, 60]] });
  });

  it('ohne Anzahl, Handlungen oder Phasen keine Zusage', () => {
    for (const feld of ['anzahl', 'handlungen', 'phasen']) {
      const a = auftrag('S35');
      a.angaben = a.angaben.filter((x: { feld: string }) => x.feld !== feld);
      const r = pruefe(a);
      expect(r.status, feld).not.toBe('im geprüften Umfang durchführbar');
      expect(r.full_plan_validated).toBe(false);
    }
  });

  it('der Platzhalter act.recall erscheint nie', () => {
    const r = pruefe(auftrag('S03'));
    expect(JSON.stringify(r)).not.toContain('act.recall');
    expect(befund(r, 'K5')[0].text).toBe('Zielhandlung nicht genannt.');
  });

  it('Annahme wirkt nur in der Vorschau; genannt schlägt Annahme', () => {
    const a = auftrag('S09');
    a.angaben = a.angaben.filter((x: { feld: string }) => x.feld !== 'zeit');
    a.angaben.push({ feld: 'zeit', wert: 90, stand: 'angenommen', begruendung: 'übliche Dauer' });
    const r = pruefe(a);
    expect([r.status, r.vorschau.status, r.full_plan_validated]).toEqual(['bedingt', 'im geprüften Umfang durchführbar', false]);
    expect(befund(r, 'AU4').length).toBeGreaterThan(0);
    expect(r.naechste_frage.feld).toBe('zeit');
    const b = auftrag('S09');
    b.angaben.push({ feld: 'zeit', wert: 5, stand: 'angenommen', begruendung: 'geraten' });
    expect(befund(pruefe(b), 'K2')[0].ergebnis).toBe('erfuellt');
  });

  it('angenommene Bindung muss gebunden sein (AU4)', () => {
    const a = auftrag('S23');
    a.annahmen_bindung = [{ ort: 'exit', feld: 'material' }];
    expect(fehler(() => pruefe(a))).toBe("annahmen_bindung {'ort': 'exit', 'feld': 'material'}: Knoten nicht eindeutig oder Feld nicht gebunden (AU4)");
  });

  it('Spanne prüft jeden Wert, nicht nur die Ränder', () => {
    const r = pruefe(auftrag('S10'));
    expect(r.pruefbereich.ohne_konflikt).toEqual([[9, 36]]);
    expect(befund(r, 'K6').filter((b) => b.ergebnis === 'offen').length).toBe(2);
    const kat = { ...KAT, vier: { id: 'vier', version: '1', review: 'reviewed', handlungen: ['act.compare'], braucht: [], gruppe: { min: 1, max: null },
      dauer: { min: 5, typisch: 5 }, gruppierung: { groesse: { min: 4, max: 4 } } } };
    const s = A.pruefeAuftrag({ angaben: [form('anzahl', { min: 4, max: 8 }), form('zeit', 20), form('handlungen', ['act.compare'])],
      ablauf: { id: 'v', art: 'verwendung', baustein: 'vier' } }, kat);
    expect(s.pruefbereich.ohne_konflikt).toEqual([[4, 4], [8, 8]]);
    expect(befund(s, 'K12')[0].ergebnis).toBe('offen');
    expect(befund(s, 'K12')[0].text).toBe('hängt von der Anzahl ab; ohne Konflikt für 4, 8.');
  });

  it('genannte Zahlen, die nicht passen, sind ein Eingabefehler', () => {
    const a = auftrag('S14');
    Object.assign(a.angaben.find((x: { feld: string }) => x.feld === 'teilgruppen'), { wert: [{ id: 'lesen', anzahl: 23, bedarf: ['cap.read_content'] }], quelle: 'formular' });
    expect(fehler(() => pruefe(a))).toContain('größer als die Lerngruppe');
  });

  it('Teilgruppe unbekannter Größe auf eigenem Weg: weder erfüllt noch Konflikt', () => {
    const a = auftrag('S34');
    Object.assign(a.angaben.find((x: { feld: string }) => x.feld === 'teilgruppen'), { wert: [{ id: 'A', bedarf: [] }], quelle: 'formular' });
    const r = pruefe(a);
    expect(new Set(befund(r, 'K6').map((b) => b.ergebnis))).toEqual(new Set(['offen']));
    expect(r.full_plan_validated).toBe(false);
    expect([r.naechste_frage.feld, r.naechste_frage.gegenstand]).toEqual(['teilgruppen', 'A']);
  });

  it('Widerspruch wird gefragt, nicht entschieden; Gesamtzeit gegen Phasen', () => {
    const r = pruefe(auftrag('S11'));
    expect(r.angaben.widerspruch).toEqual(['zeit']);
    expect(r.angaben.gesichert).not.toContain('zeit');
    expect([r.naechste_frage, ...r.naechste_frage.weitere].every((x: { feld: string }) => x.feld !== 'zeit')).toBe(true);
    const a = auftrag('S20');
    a.angaben.push(form('zeit', 45));
    expect(pruefe(a).angaben.widerspruch).toEqual(['zeit']);
  });

  it('K19: ein Einsatz mit mehreren Bausteinen und eine Methode mit eigenen Teilen sind Eingabefehler', () => {
    expect(fehler(() => pruefe(SZ.S48.auftrag))).toBe('Einsatz p: gruppenpuzzle hat eigene Teile; deren Phasen am Baustein zuordnen (K19)');
    expect(fehler(() => pruefe(SZ.S49.auftrag))).toBe('Einsatz galerie: ein Baustein, jeder Abschnitt einmal (K19)');
  });

  it('Katalog und Auftrag bleiben unverändert, auch bei Abschnitten (K19)', () => {
    const vorher = JSON.stringify(KAT);
    for (const s of D.szenarien) {
      const a = structuredClone(s.auftrag);
      try {
        pruefe(a);
      } catch {
        /* Eingabefehler zählen hier nicht */
      }
      expect(a).toEqual(s.auftrag);
    }
    expect(JSON.stringify(KAT)).toBe(vorher);
  });
});

describe('Grenzen der App (Review PR 2)', () => {
  it('eine riesige Anzahl oder Spanne ist ein Eingabefehler, kein endloser Prüflauf', () => {
    const a = (anzahl: unknown) => ({ angaben: [form('anzahl', anzahl), form('zeit', 20), form('handlungen', ['act.compare'])], ablauf: auftrag('S10').ablauf });
    expect(fehler(() => pruefe(a(1_000_000_000) as Auftrag32))).toContain('Grenze der App');
    expect(fehler(() => pruefe(a({ min: 450, max: 540 }) as Auftrag32))).toContain('Grenze der App');
  });
});

describe('Auftrag: kontext mit Facetten-ID statt F-Code', () => {
  const facetten = lies(path.join(DATA, 'fmt4', 'facetten.json'));
  const ids = [...facetten.methoden_facetten, ...facetten.szenario_facetten, ...facetten.szenario_vorgesehen].map((f: { id: string }) => f.id)
    .concat(facetten.anfragevertrag.map((f: { facette: string }) => f.facette));
  const AF = erstelleAuftrag32({ aktionen: begriffe('actions'), faehigkeiten: begriffe('capabilities'), lernfunktionen: begriffe('legacy_learning_functions'), facetten: ids });
  const mitKontext = (wert: unknown) => ({ text: 'Idee für Bruchrechnung', angaben: [{ feld: 'kontext', wert, stand: 'genannt', beleg: 'Bruchrechnung' }] });

  it('nimmt eine Facetten-ID aus dem Register an und reicht sie ungeprüft weiter', () => {
    const r = AF.pruefeAuftrag(mitKontext({ facette: 'scenario.topic', wert: 'Bruchrechnung' }), KAT) as Record<string, any>;
    expect(r.angaben.nicht_geprueft).toContain('scenario.topic: Bruchrechnung');
  });

  it('weist eine unbekannte Facetten-ID ab', () => {
    expect(fehler(() => AF.pruefeAuftrag(mitKontext({ facette: 'scenario.gibtsnicht', wert: 1 }), KAT)))
      .toBe('Angabe kontext: facette (ID aus dem Facettenregister, GET /api/facets) und wert; früher merkmal F01–F55 (AU8)');
  });

  it('nimmt den früheren F-Code weiter an', () => {
    const r = AF.pruefeAuftrag(mitKontext({ merkmal: 'F52', wert: 'Bruchrechnung' }), KAT) as Record<string, any>;
    expect(r.angaben.nicht_geprueft).toContain('F52: Bruchrechnung');
  });
});
