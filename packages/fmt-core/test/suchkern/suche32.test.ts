/**
 * Abnahme der Suche 3.2.8 (Design 2026-12-04, E3/E4): Die sechs Beispiele des Entwicklerpakets (test/fixtures/fmt3/suche-beispiele) liefern
 * byteidentisch die gelieferte Antwort (json.dumps-Form). Dafür baut der Test die Suche wie die Referenz: alle 314 Methoden
 * der Datenbank 3.2.7 (Testgut fixtures/fmt3/katalog_3.2.7.suche.json.gz) (auch die in Z1–Z3 aufgegangenen) und Profil und Texte aus dem Referenzstand 2.1.
 * Dazu: Eingabe und Antwort gegen die Schemas 3.2.8, Nebenläufigkeit ohne gemeinsamen Zustand, Fehler bei falscher Eingabe.
 */
import { describe, it, expect, beforeAll } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { fileURLToPath } from 'node:url';
import Ajv2020 from 'ajv/dist/2020.js';
import { loadSuchkernData } from '../../src/suchkern/laden.js';
import { erstelleSuche32, SUCHE32_VERSION, type Baustein32, type SuchkernSuche32 } from '../../src/suchkern/suche32.js';
import { SuchkernEingabeFehler } from '../../src/suchkern/vertrag.js';
import { pythonJson } from '../../src/suchkern/pythonform.js';
import { FIX } from '../fixtures/fmt3/pfad.js';
import { KATALOG } from '../neuaufnahmen.js';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const DATA = path.resolve(HERE, '..', '..', '..', '..', 'data');
const gz = <T>(f: string): T => JSON.parse(zlib.gunzipSync(fs.readFileSync(path.join(HERE, 'suche32', f))).toString('utf8')) as T;
const roh = <T>(rel: string): T => JSON.parse(fs.readFileSync(path.join(DATA, rel), 'utf8')) as T;
const fix = <T>(rel: string): T => JSON.parse(fs.readFileSync(FIX(rel), 'utf8')) as T;

const BEISPIELE = ['01_sportplatz_leistung', '02_text_schreiben', '03_online_seminar', '04_wiederholen', '05_hoeren_gleichstand', '06_verbindlichkeit'];
const REF = gz<{ bausteine: Record<string, Baustein32> }>('referenzstand_2_1.json.gz').bausteine;

/** Katalog der gelieferten Datenbank 3.2.7 (314 Methoden, auch die aufgegangenen; aus dem Archiv data/fmt3). */
const KATALOG_327 = (JSON.parse(zlib.gunzipSync(fs.readFileSync(FIX('katalog_3.2.7.suche.json.gz'))).toString('utf8')) as {
  methoden: Parameters<typeof erstelleSuche32>[0]['methoden'];
}).methoden;

let suche: SuchkernSuche32;
beforeAll(() => {
  // Vertrag, Vokabulare und Regeln aus data/fmt4 (in 3.2 byteidentisch), der Katalog aus der Lieferung.
  suche = erstelleSuche32({ ...loadSuchkernData(DATA), methoden: KATALOG_327 }, (k) => REF[k], { mitAufgegangenen: true });
});

describe('Suche 3.2.8: Beispiele des Entwicklerpakets', () => {
  for (const name of BEISPIELE) {
    it(`${name}: Antwort byteidentisch`, () => {
      const eingabe = fix<Record<string, unknown>>(`suche-beispiele/${name}.eingabe.json`);
      const soll = gz<Record<string, unknown>>(`${name}.antwort.json.gz`);
      const ist = suche.sucheJson(eingabe as never);
      expect(ist.suche_version).toBe(SUCHE32_VERSION);
      const kopf = (a: Record<string, unknown>) => Object.fromEntries(Object.entries(a).filter(([k]) => k !== 'liste'));
      expect(kopf(ist as never)).toEqual(kopf(soll));
      const li = (ist as unknown as { liste: { variant_id: string }[] }).liste;
      const ls = soll.liste as { variant_id: string }[];
      expect(li.map((e) => e.variant_id)).toEqual(ls.map((e) => e.variant_id));
      li.forEach((e, i) => expect(e, `${name} #${i} ${e.variant_id}`).toEqual(ls[i]));
      expect(pythonJson(ist)).toBe(pythonJson(soll));
    });
  }

  it('Eingaben und Antworten gültig nach den Schemas 3.2.8', () => {
    const ajv = new Ajv2020({ strict: false, allErrors: true });
    const ein = ajv.compile(roh('fmt4/suche/schemas/suche-eingabe.schema.json'));
    const aus = ajv.compile(roh('fmt4/suche/schemas/suche-antwort.schema.json'));
    for (const name of BEISPIELE) {
      const eingabe = fix<Record<string, unknown>>(`suche-beispiele/${name}.eingabe.json`);
      expect(ein(eingabe), `${name} ${JSON.stringify(ein.errors)}`).toBe(true);
      expect(aus(JSON.parse(JSON.stringify(suche.sucheJson(eingabe as never)))), `${name} ${JSON.stringify(aus.errors?.slice(0, 3))}`).toBe(true);
    }
  });
});

describe('Suche 3.2.8: ohne gemeinsamen Zustand (Prüfbericht externe Berichte, Empfehlung 1)', () => {
  it('gleichzeitige und verschachtelte Aufrufe liefern dieselben Antworten wie serielle', async () => {
    const eingaben = BEISPIELE.map((n) => fix<Record<string, unknown>>(`suche-beispiele/${n}.eingabe.json`));
    const seriell = eingaben.map((e) => pythonJson(suche.sucheJson(e as never)));
    const reihe = [...eingaben, ...eingaben.slice().reverse()];
    const gleichzeitig = await Promise.all(reihe.map((e) => Promise.resolve().then(() => pythonJson(suche.sucheJson(e as never)))));
    reihe.forEach((e, i) => expect(gleichzeitig[i]).toBe(seriell[eingaben.indexOf(e)]));
    // Zwei Suchen über denselben Daten stören sich nicht: die zweite mit anderem Profil ändert die erste nicht.
    const zweite = erstelleSuche32(loadSuchkernData(DATA), () => ({}), { mitAufgegangenen: true });
    zweite.sucheJson(eingaben[0] as never);
    expect(pythonJson(suche.sucheJson(eingaben[0] as never))).toBe(seriell[0]);
  });

  it('Aufrufe verändern weder Katalog noch Vertrag der Daten', () => {
    const daten = loadSuchkernData(DATA);
    const vorher = JSON.stringify([daten.eingabevertrag, daten.methoden.map((m) => m.operativ)]);
    const s = erstelleSuche32(daten, (k) => REF[k], { mitAufgegangenen: true });
    for (const n of BEISPIELE) s.sucheJson(fix(`suche-beispiele/${n}.eingabe.json`));
    expect(JSON.stringify([daten.eingabevertrag, daten.methoden.map((m) => m.operativ)])).toBe(vorher);
  });
});

describe('Suche 3.2.8: Eingabe', () => {
  const basis = { id: 'T1', angaben: { handlung: 'act.recall', anzahl: 20, zeit: 30 } };
  const fehler = (e: unknown) => {
    try {
      suche.sucheJson(e as never);
    } catch (x) {
      return x;
    }
    return null;
  };

  it('unbekannte Verbindlichkeit, unbekannter Lernort oder Zweck: Eingabefehler mit Kategorie', () => {
    const v = fehler({ ...basis, verbindlichkeit: { zeit: 'vielleicht' } });
    expect(v).toBeInstanceOf(SuchkernEingabeFehler);
    expect((v as Error).message).toBe("T1: Verbindlichkeit unbekannt {'zeit': 'vielleicht'} (zulässig: ['bedingung', 'wunsch', 'kontext', 'rueckfrage'])");
    const o = fehler({ ...basis, angaben: { ...basis.angaben, lernort: 'mond' } });
    expect(o).toBeInstanceOf(SuchkernEingabeFehler);
    expect((o as SuchkernEingabeFehler).kategorie).toBe('lernort');
    const z = fehler({ ...basis, angaben: { ...basis.angaben, zweck: 'spass' } });
    expect((z as SuchkernEingabeFehler).kategorie).toBe('zweck');
    const k = fehler({ ...basis, verbindlichkeit: { gibtsnicht: 'wunsch' } });
    expect((k as SuchkernEingabeFehler).kategorie).toBe('verbindlichkeit');
  });

  it('Werte werden auch bei Wunsch, Kontext und Rückfrage nach dem Vertrag geprüft; Prototyp-Schlüssel und Nicht-Zeichenketten werfen keinen TypeError', () => {
    for (const e of [
      { ...basis, angaben: { ...basis.angaben, raum: ['schreibplatz', 1] } },
      { ...basis, angaben: { ...basis.angaben, raum: [1, 2] } },
      { ...basis, angaben: { ...basis.angaben, funktion: 'quatsch' } },
      { ...basis, angaben: { ...basis.angaben, geraete_nutzung: 'quatsch' } },
      { ...basis, angaben: { ...basis.angaben, netz: 'vielleicht' }, verbindlichkeit: { netz: 'rueckfrage' } },
      { ...basis, angaben: { ...basis.angaben, handlung: 'constructor' } }
    ])
      expect(fehler(e), JSON.stringify(e)).toBeInstanceOf(SuchkernEingabeFehler);
    expect(fehler({ ...basis, angaben: { ...basis.angaben, fach: 'constructor' } })).toBeNull();
    expect(fehler({ ...basis, angaben: { ...basis.angaben, handlung: 'act.write', raum: ['wandflaeche'] } })).toBeNull();
  });

  it('Rückfrage ohne Lernhandlung: leere Liste, kein Gleichstand', () => {
    const a = suche.sucheJson({ id: 'T2', angaben: { anzahl: 20, lernort: 'klassenraum' } } as never) as unknown as Record<string, unknown>;
    expect(a.ergebnis).toBe('rueckfrage');
    expect(a.gleichstand_spitze).toBe(0);
    expect(a.hinweis_gleichstand).toBeNull();
  });

  it('Gerätenutzung ist voreingestellt Kontext, Funktion neben einem Zweck zählt nicht', () => {
    const a = suche.sucheJson({ id: 'T3', angaben: { handlung: 'act.recall', geraete_nutzung: 'pflicht', funktion: 'erarbeitung', zweck: 'ueben' } } as never) as unknown as {
      quittung_3_2: { kategorie: string; wirkung: string }[];
      anfrage_3_0: [string, unknown][];
    };
    expect(a.quittung_3_2.find((q) => q.kategorie === 'geraete_nutzung')!.wirkung).toBe('Kontext: weitergegeben, nicht geprüft');
    expect(a.quittung_3_2.find((q) => q.kategorie === 'funktion')!.wirkung).toMatch(/^nicht gezählt: Zweck der Einheit ist genannt/);
    expect(a.anfrage_3_0.map(([k]) => k)).toEqual(['handlung']);
  });
});

describe('Suche 3.2.8 im Aufbau der App (Profile aus data/fmt4, ohne aufgegangene)', () => {
  // Eine Variante je Profil: die Pilotvarianten experiment:labor/:alltag sind seit der Migration eine (PR 3, Grund d).
  it('345 Varianten (eine je Profil), keine aufgegangene Methode in der Liste; Beispiel 01 mit gleichem Kopf wie die Referenz bis auf den Katalogstand', async () => {
    const { ladeSuche32 } = await import('../../src/suchkern/suche-laden.js');
    const app = ladeSuche32(DATA);
    const eingabe = fix<Record<string, unknown>>('suche-beispiele/01_sportplatz_leistung.eingabe.json');
    const a = app.sucheJson(eingabe as never) as unknown as { katalogstand: { varianten: number }; liste: { variant_id: string; platz: number }[]; quittung_3_2: unknown };
    expect(a.katalogstand.varianten).toBe(KATALOG);
    const ids = a.liste.map((e) => e.variant_id.split(':')[0]);
    for (const k of ['partnerinterview', 'quellenkritik-check', 'kopfstandmethode', 'simulationsspiel-digital']) expect(ids).not.toContain(k);
    expect(a.quittung_3_2).toEqual(gz<{ quittung_3_2: unknown }>('01_sportplatz_leistung.antwort.json.gz').quittung_3_2);
    expect(a.liste[0].platz).toBe(1);
  });
});
